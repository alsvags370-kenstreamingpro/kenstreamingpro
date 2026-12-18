'use strict';

(() => {
  const PROJECT_URL = 'https://fcwzeewlhxzuagqgvtuz.supabase.co';
  const PUBLISHABLE_KEY = 'sb_publishable_F9vS_BqdqFYCocWU260mMA_2nd7KFNK';
  const TABLE = 'kenstore_workspace_state';
  const vault = window.StreamDeskVault;
  const client = window.supabase?.createClient?.(PROJECT_URL, PUBLISHABLE_KEY, {
    auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: true, storage: window.sessionStorage }
  });
  if (!client || !vault) { console.error('No se pudo iniciar la conexión segura de Supabase.'); return; }

  let binding = null;
  let syncPromise = null;
  let saveTimer = 0;
  let statusText = 'Inicia sesión como administrador';
  let busy = false;
  let ready = false;

  function ensureUi() {
    let button = document.getElementById('ken-cloud-status');
    if (button) return button;
    button = document.createElement('button');
    button.id = 'ken-cloud-status'; button.type = 'button'; button.textContent = statusText;
    button.setAttribute('aria-label', 'Estado de sincronización con Supabase');
    button.className = 'ken-cloud-status'; button.addEventListener('click', openAuthDialog);
    document.body.appendChild(button);
    return button;
  }
  function setStatus(value) {
    statusText = value;
    const button = document.getElementById('ken-cloud-status');
    if (button) button.textContent = value;
  }
  function showMessage(dialog, message, isError = false) {
    const el = dialog?.querySelector('[data-cloud-message]');
    if (!el) return;
    el.textContent = message; el.style.color = isError ? '#b42318' : '#3156a3';
  }
  function openAuthDialog() {
    let dialog = document.getElementById('ken-cloud-dialog');
    if (!dialog) {
      dialog = document.createElement('dialog'); dialog.id = 'ken-cloud-dialog'; dialog.className = 'admin-auth-dialog';
      dialog.innerHTML = '<div class="admin-auth-brand"><img src="img/logo.png" alt="StreamDesk"><span>StreamDesk <small>Panel Admin</small></span></div><h1>Iniciar sesión</h1><p class="admin-auth-description">Ingresa con el correo y contraseña autorizados para administrar este panel.</p><form data-cloud-form><label for="admin-auth-email">Correo electrónico</label><input id="admin-auth-email" name="email" type="email" autocomplete="username" required><label for="admin-auth-password">Contraseña</label><input id="admin-auth-password" name="password" type="password" autocomplete="current-password" required><p data-cloud-message role="status" aria-live="polite"></p><button class="admin-auth-submit" type="submit">Entrar al panel</button></form>';
      document.body.appendChild(dialog);
      const form = dialog.querySelector('[data-cloud-form]');
      form.addEventListener('submit', async (event) => {
        event.preventDefault(); if (busy) return;
        busy = true; const submit = form.querySelector('[type="submit"]'); submit.disabled = true;
        showMessage(dialog, 'Verificando acceso…');
        try {
          const { error } = await client.auth.signInWithPassword({ email: form.elements.email.value.trim(), password: form.elements.password.value });
          if (error) throw error;
          form.reset(); dialog.close();
        } catch {
          showMessage(dialog, 'No se pudo iniciar sesión. Revisa el correo y la contraseña.', true);
        } finally { busy = false; submit.disabled = false; }
      });
    }
    if (!dialog.open) dialog.showModal();
  }

  function markReady() {
    ready = true; setStatus('Supabase: sincronizado'); binding?.onReady?.();
  }
  async function persistForUser(user, plainPayload) {
    const payload = plainPayload;
    const { error } = await client.from(TABLE).upsert({ owner_id: user.id, namespace: binding.namespace, payload, updated_at: new Date().toISOString() }, { onConflict: 'owner_id,namespace' });
    if (error) throw error;
    const licenseAccounts = (Array.isArray(plainPayload.accounts) ? plainPayload.accounts : []).map((account) => ({
      id: account.id, email: account.email, password: account.password, passwordVersion: account.passwordVersion,
      createdAt: account.createdAt, name: account.name, whatsapp: account.whatsapp, plan: account.plan,
      expiresAt: account.expiresAt, suspended: account.suspended
    }));
    const sourceSettings = plainPayload.settings || {};
    const licenseSettings = {
      currency: sourceSettings.currency, adminWhatsapp: sourceSettings.adminWhatsapp,
      diarioPrice: sourceSettings.diarioPrice, semanalPrice: sourceSettings.semanalPrice,
      mensualPrice: sourceSettings.mensualPrice, permanentePrice: sourceSettings.permanentePrice
    };
    const { error: licenseError } = await client.functions.invoke('sync-licenses', { body: { accounts: licenseAccounts, settings: licenseSettings } });
    if (licenseError) throw licenseError;
    binding.clearLegacy?.();
  }

  async function syncFromCloud() {
    if (!binding) return;
    if (syncPromise) return syncPromise;
    syncPromise = (async () => {
      ready = false;
      const { data: { session }, error: sessionError } = await client.auth.getSession();
      if (sessionError) throw sessionError;
      if (!session?.user) { setStatus('Supabase: inicia sesión'); openAuthDialog(); return; }
      const { data: { user }, error: authError } = await client.auth.getUser();
      if (authError) throw authError;
      if (!user) { setStatus('Supabase: inicia sesión'); openAuthDialog(); return; }
      const { data: isAdmin, error: adminCheckError } = await client.rpc('is_kenstore_admin');
      if (adminCheckError || isAdmin !== true || user.app_metadata?.kenstore_owner_id) {
        await client.auth.signOut(); setStatus('Acceso reservado al administrador'); openAuthDialog();
        showMessage(document.getElementById('ken-cloud-dialog'), 'Esta cuenta no está autorizada para el Panel Admin.', true);
        return;
      }
      setStatus('Supabase: leyendo datos…');
      const { data: rows, error } = await client.from(TABLE).select('namespace,payload,updated_at').eq('owner_id', user.id);
      if (error) throw error;
      const encryptedSample = rows.find((row) => vault.isEncrypted(row.payload));
      let plainRows = rows;
      if (encryptedSample) {
        try {
          await vault.requestPassphrase(user.id, encryptedSample);
          // Decrypt every row before writing any of them, so a wrong phrase never causes a partial conversion.
          plainRows = await Promise.all(rows.map(async (row) => ({ ...row, payload: await vault.open(row.payload, user.id, row.namespace) })));
          await Promise.all(rows.filter((row) => vault.isEncrypted(row.payload)).map(async (row) => {
            const plain = plainRows.find((candidate) => candidate.namespace === row.namespace);
            const { error: updateError } = await client.from(TABLE).update({ payload: plain.payload, updated_at: new Date().toISOString() })
              .eq('owner_id', user.id).eq('namespace', row.namespace);
            if (updateError) throw updateError;
          }));
        } finally { vault.clear(); }
      }
      const main = plainRows.find((row) => row.namespace === binding.namespace);

      if (main) {
        const cloudState = await vault.open(main.payload, user.id, main.namespace);
        const localState = binding.getLocal();
        const rawLegacy = binding.getLegacyBackup?.();
        if (rawLegacy || JSON.stringify(localState) !== JSON.stringify(cloudState)) {
          const namespace = 'migration-backup-admin-' + Date.now();
          const backup = { state: localState, legacyRaw: rawLegacy || null };
          const { error: backupError } = await client.from(TABLE).insert({ owner_id: user.id, namespace, payload: backup, updated_at: new Date().toISOString() });
          if (backupError) throw backupError;
        }
        binding.setLocal(cloudState);
        await persistForUser(user, cloudState);
        markReady();
        return;
      }

      const rawLegacy = binding.getLegacyBackup?.();
      if (rawLegacy) {
        const namespace = 'migration-backup-admin-' + Date.now();
        const payload = { legacyRaw: rawLegacy };
        const { error: backupError } = await client.from(TABLE).insert({ owner_id: user.id, namespace, payload, updated_at: new Date().toISOString() });
        if (backupError) throw backupError;
      }
      await persistForUser(user, binding.getLocal());
      markReady();
    })();
    try { await syncPromise; }
    finally { syncPromise = null; }
  }

  async function persist() {
    if (!binding || !ready) return;
    const { data: { user }, error } = await client.auth.getUser();
    if (error) throw error;
    if (!user) { ready = false; setStatus('Supabase: inicia sesión'); openAuthDialog(); return; }
    await persistForUser(user, binding.getLocal());
  }
  function queueSave() {
    if (!ready) return;
    clearTimeout(saveTimer);
    saveTimer = setTimeout(() => persist().catch((error) => {
      console.error('Error al guardar datos:', error); setStatus('Supabase: error al guardar');
    }), 700);
  }
  async function bind(options) {
    binding = options; ensureUi();
    try { await syncFromCloud(); }
    catch (error) { console.error('Error al sincronizar datos:', error); setStatus('No se pudieron cargar los datos'); }
  }
  async function changePassword(currentPassword, newPassword) {
    const { data: { user }, error: userError } = await client.auth.getUser();
    if (userError) throw userError;
    if (!user?.email) throw new Error('Inicia sesión como administrador para cambiar la contraseña.');
    const { data: isAdmin, error: adminError } = await client.rpc('is_kenstore_admin');
    if (adminError) throw adminError;
    if (isAdmin !== true || user.app_metadata?.kenstore_owner_id) throw new Error('Esta cuenta no está autorizada para el Panel Admin.');
    const { error: reauthError } = await client.auth.signInWithPassword({ email: user.email, password: currentPassword });
    if (reauthError) throw new Error('La contraseña actual no es correcta.');
    const { error: updateError } = await client.auth.updateUser({ password: newPassword });
    if (updateError) throw updateError;
  }

  client.auth.onAuthStateChange((event, session) => {
    if (!binding) return;
    if (event === 'SIGNED_OUT' || !session?.user) {
      ready = false; vault.clear(); setStatus('Supabase: iniciar sesión'); setTimeout(openAuthDialog, 0); return;
    }
    if (event === 'SIGNED_IN' || event === 'INITIAL_SESSION' || event === 'TOKEN_REFRESHED') {
      setTimeout(() => syncFromCloud().catch((error) => { console.error('Error al sincronizar datos:', error); setStatus('No se pudieron cargar los datos'); }), 0);
    }
  });

  window.kenCloud = { client, bind, save: queueSave, persist, openAuthDialog, changePassword, isReady: () => ready };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', ensureUi, { once: true });
  else ensureUi();
})();
