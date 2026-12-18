import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.120.1';

const json = (body: unknown, status = 200, corsHeaders: Record<string, string> = {}) => new Response(JSON.stringify(body), {
  status,
  headers: { ...corsHeaders, 'Content-Type': 'application/json', 'Cache-Control': 'no-store' }
});

Deno.serve(async (request) => {
  const origin = request.headers.get('Origin') || '';
  const trustedOrigin = /^https:\/\/(streamdesk\.help|www\.streamdesk\.help|kenstreamingpro\.vercel\.app)$/.test(origin)
    || /^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/.test(origin);
  const corsHeaders: Record<string, string> = {
    ...(trustedOrigin ? { 'Access-Control-Allow-Origin': origin, 'Vary': 'Origin' } : {}),
    'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
    'Access-Control-Allow-Methods': 'POST, OPTIONS'
  };
  if (request.method === 'OPTIONS') return new Response('ok', { headers: corsHeaders });
  if (request.method !== 'POST') return json({ error: 'Método no permitido.' }, 405, corsHeaders);

  const authorization = request.headers.get('Authorization');
  if (!authorization) return json({ error: 'Inicia sesión para sincronizar licencias.' }, 401, corsHeaders);

  const url = Deno.env.get('SUPABASE_URL');
  const anonKey = Deno.env.get('SUPABASE_ANON_KEY');
  const serviceRoleKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY');
  if (!url || !anonKey || !serviceRoleKey) return json({ error: 'Falta configuración segura de Supabase.' }, 500, corsHeaders);

  const caller = createClient(url, anonKey, {
    global: { headers: { Authorization: authorization } },
    auth: { autoRefreshToken: false, persistSession: false }
  });
  const admin = createClient(url, serviceRoleKey, {
    auth: { autoRefreshToken: false, persistSession: false }
  });

  const { data: userData, error: authError } = await caller.auth.getUser();
  if (authError || !userData.user) return json({ error: 'La sesión no es válida.' }, 401, corsHeaders);
  const owner = userData.user;

  const { data: adminAccess, error: adminAccessError } = await admin
    .from('kenstore_admin_users')
    .select('user_id')
    .eq('user_id', owner.id)
    .maybeSingle();
  if (adminAccessError) return json({ error: 'No se pudo verificar el acceso de administrador.' }, 500, corsHeaders);
  if (!adminAccess) return json({ error: 'Esta cuenta no está autorizada para administrar licencias.' }, 403, corsHeaders);

  if (owner.app_metadata?.kenstore_owner_id) {
    return json({ error: 'Esta función está reservada al usuario dueño del Panel Admin.' }, 403, corsHeaders);
  }

  let submitted: unknown;
  try { submitted = await request.json(); }
  catch { return json({ error: 'Solicitud no válida.' }, 400, corsHeaders); }
  const input = submitted && typeof submitted === 'object' ? submitted as Record<string, unknown> : {};
  if (!Array.isArray(input.accounts) || input.accounts.length > 2000) {
    return json({ error: 'La lista de cuentas no es válida.' }, 400, corsHeaders);
  }
  const accounts = input.accounts as Array<Record<string, unknown>>;
  const validAccounts = accounts.every((account) => {
    if (!account || typeof account !== 'object') return false;
    const id = String(account.id || '').trim();
    const email = String(account.email || '').trim();
    const password = String(account.password || '');
    return id.length > 0 && id.length <= 128
      && email.length <= 320 && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)
      && password.length > 0 && password.length <= 128;
  });
  if (!validAccounts) return json({ error: 'Hay una cuenta incompleta. No se aplicaron cambios.' }, 400, corsHeaders);
  const settings = input.settings && typeof input.settings === 'object' ? input.settings as Record<string, unknown> : {};
  const { data: licenses, error: licensesError } = await admin
    .from('kenstore_licenses')
    .select('user_id, account_id, password_version')
    .eq('owner_id', owner.id);
  if (licensesError) return json({ error: 'No se pudieron leer las licencias existentes.' }, 500, corsHeaders);

  const byAccount = new Map((licenses || []).map((license) => [String(license.account_id), license]));
  const activeAccountIds = new Set<string>();
  let synced = 0;

  try {
    for (const account of accounts) {
      const accountId = String(account?.id || '').trim();
      const email = String(account?.email || '').trim().toLowerCase();
      const password = String(account?.password || '');
      if (!accountId || accountId.length > 128 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || email.length > 320 || !password || password.length > 128) continue;

      activeAccountIds.add(accountId);
      const oldLicense = byAccount.get(accountId);
      const passwordVersion = Number.isSafeInteger(Number(account.passwordVersion || account.createdAt)) ? Number(account.passwordVersion || account.createdAt) : 0;
      let authUserId = oldLicense?.user_id as string | undefined;

      if (authUserId) {
        const { data: existingUser, error: getUserError } = await admin.auth.admin.getUserById(authUserId);
        if (getUserError || !existingUser.user) authUserId = undefined;
        else {
          const metadata = existingUser.user.app_metadata || {};
          if (metadata.kenstore_owner_id !== owner.id || metadata.kenstore_account_id !== accountId) {
            return json({ error: 'Una cuenta ya está vinculada a otro panel.' }, 409, corsHeaders);
          }
          const updates: Record<string, unknown> = {
            email,
            email_confirm: true,
            user_metadata: { name: String(account.name || '') },
            app_metadata: { ...metadata, kenstore_owner_id: owner.id, kenstore_account_id: accountId }
          };
          if (Number(oldLicense?.password_version || 0) !== passwordVersion) updates.password = password;
          const { error: updateError } = await admin.auth.admin.updateUserById(authUserId, updates);
          if (updateError) return json({ error: 'No se pudo actualizar una cuenta.' }, 409, corsHeaders);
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
        if (createError || !created.user) return json({ error: 'No se pudo crear una cuenta. Comprueba si el correo ya existe.' }, 409, corsHeaders);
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
      if (upsertError) return json({ error: 'No se pudo guardar una licencia.' }, 500, corsHeaders);
      synced++;
    }

    for (const license of licenses || []) {
      if (activeAccountIds.has(String(license.account_id))) continue;
      const { error } = await admin.from('kenstore_licenses')
        .update({ suspended: true, updated_at: new Date().toISOString() })
        .eq('owner_id', owner.id)
        .eq('account_id', license.account_id);
      if (error) return json({ error: 'No se pudo suspender una licencia retirada del panel.' }, 500, corsHeaders);
    }
  } catch (error) {
    console.error('Error sincronizando licencias:', error);
    return json({ error: 'Ocurrió un error al sincronizar las licencias.' }, 500, corsHeaders);
  }

  return json({ ok: true, synced }, 200, corsHeaders);
});
