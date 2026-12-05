import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS'
};

const json = (body: unknown, status = 200) => new Response(JSON.stringify(body), {
  status,
  headers: { ...corsHeaders, 'Content-Type': 'application/json' }
});

Deno.serve(async (request) => {
  if (request.method === 'OPTIONS') return new Response('ok', { headers: corsHeaders });
  if (request.method !== 'POST') return json({ error: 'Método no permitido.' }, 405);

  const authorization = request.headers.get('Authorization');
  if (!authorization) return json({ error: 'Inicia sesión para sincronizar licencias.' }, 401);

  const url = Deno.env.get('SUPABASE_URL');
  const anonKey = Deno.env.get('SUPABASE_ANON_KEY');
  const serviceRoleKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY');
  if (!url || !anonKey || !serviceRoleKey) return json({ error: 'Falta configuración segura de Supabase.' }, 500);

  const caller = createClient(url, anonKey, {
    global: { headers: { Authorization: authorization } },
    auth: { autoRefreshToken: false, persistSession: false }
  });
  const admin = createClient(url, serviceRoleKey, {
    auth: { autoRefreshToken: false, persistSession: false }
  });

  const { data: userData, error: authError } = await caller.auth.getUser();
  if (authError || !userData.user) return json({ error: 'La sesión no es válida.' }, 401);
  const owner = userData.user;

  const { data: adminAccess, error: adminAccessError } = await admin
    .from('kenstore_admin_users')
    .select('user_id')
    .eq('user_id', owner.id)
    .maybeSingle();
  if (adminAccessError) return json({ error: 'No se pudo verificar el acceso de administrador.' }, 500);
  if (!adminAccess) return json({ error: 'Esta cuenta no está autorizada para administrar licencias.' }, 403);

  if (owner.app_metadata?.kenstore_owner_id) {
    return json({ error: 'Esta función está reservada al usuario dueño del Panel Admin.' }, 403);
  }

  const { data: workspace, error: workspaceError } = await admin
    .from('kenstore_workspace_state')
    .select('payload')
    .eq('owner_id', owner.id)
    .eq('namespace', 'admin')
    .maybeSingle();
  if (workspaceError) return json({ error: 'No se pudo leer el panel administrador.' }, 500);
  if (!workspace) return json({ error: 'Inicia sesión primero en Panel Admin y guarda su estado.' }, 409);

  const accounts = Array.isArray(workspace.payload?.accounts) ? workspace.payload.accounts : [];
  const settings = workspace.payload?.settings || {};
  const { data: licenses, error: licensesError } = await admin
    .from('kenstore_licenses')
    .select('user_id, account_id, password_version')
    .eq('owner_id', owner.id);
  if (licensesError) return json({ error: 'No se pudieron leer las licencias existentes.' }, 500);

  const byAccount = new Map((licenses || []).map((license) => [String(license.account_id), license]));
  const activeAccountIds = new Set<string>();
  let synced = 0;

  try {
    for (const account of accounts) {
      const accountId = String(account?.id || '').trim();
      const email = String(account?.email || '').trim().toLowerCase();
      const password = String(account?.password || '');
      if (!accountId || !email || !password) continue;

      activeAccountIds.add(accountId);
      const oldLicense = byAccount.get(accountId);
      const passwordVersion = Number(account.passwordVersion || account.createdAt || 0);
      let authUserId = oldLicense?.user_id as string | undefined;

      if (authUserId) {
        const { data: existingUser, error: getUserError } = await admin.auth.admin.getUserById(authUserId);
        if (getUserError || !existingUser.user) authUserId = undefined;
        else {
          const metadata = existingUser.user.app_metadata || {};
          if (metadata.kenstore_owner_id !== owner.id || metadata.kenstore_account_id !== accountId) {
            return json({ error: `La cuenta ${email} ya está vinculada a otro panel.` }, 409);
          }
          const updates: Record<string, unknown> = {
            email,
            email_confirm: true,
            user_metadata: { name: String(account.name || '') },
            app_metadata: { ...metadata, kenstore_owner_id: owner.id, kenstore_account_id: accountId }
          };
          if (Number(oldLicense?.password_version || 0) !== passwordVersion) updates.password = password;
          const { error: updateError } = await admin.auth.admin.updateUserById(authUserId, updates);
          if (updateError) return json({ error: `No se pudo actualizar la cuenta ${email}.` }, 409);
        }
      }

      if (!authUserId) {
        const { data: created, error: createError } = await admin.auth.admin.createUser({
          email,
          password,
          email_confirm: true,
          user_metadata: { name: String(account.name || '') },
          app_metadata: { kenstore_owner_id: owner.id, kenstore_account_id: accountId }
        });
        if (createError || !created.user) return json({ error: `No se pudo crear la cuenta ${email}. Revisa si el correo ya está registrado.` }, 409);
        authUserId = created.user.id;
      }

      const { error: upsertError } = await admin.from('kenstore_licenses').upsert({
        user_id: authUserId,
        owner_id: owner.id,
        account_id: accountId,
        email,
        name: String(account.name || ''),
        whatsapp: String(account.whatsapp || ''),
        plan: String(account.plan || ''),
        expires_at: account.expiresAt == null ? null : Number(account.expiresAt),
        suspended: account.suspended === true,
        password_version: passwordVersion,
        settings: {
          currency: String(settings.currency || 'PEN'),
          adminWhatsapp: String(settings.adminWhatsapp || ''),
          diarioPrice: Number(settings.diarioPrice || 0),
          semanalPrice: Number(settings.semanalPrice || 0),
          mensualPrice: Number(settings.mensualPrice || 0),
          permanentePrice: Number(settings.permanentePrice || 0)
        },
        updated_at: new Date().toISOString()
      }, { onConflict: 'user_id' });
      if (upsertError) return json({ error: `No se pudo guardar la licencia ${email}.` }, 500);
      synced++;
    }

    for (const license of licenses || []) {
      if (activeAccountIds.has(String(license.account_id))) continue;
      const { error } = await admin.from('kenstore_licenses')
        .update({ suspended: true, updated_at: new Date().toISOString() })
        .eq('owner_id', owner.id)
        .eq('account_id', license.account_id);
      if (error) return json({ error: 'No se pudo suspender una licencia retirada del panel.' }, 500);
    }
  } catch (error) {
    console.error('Error sincronizando licencias:', error);
    return json({ error: 'Ocurrió un error al sincronizar las licencias.' }, 500);
  }

  return json({ ok: true, synced });
});
