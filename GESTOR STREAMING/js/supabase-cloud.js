'use strict';

(() => {
  const PROJECT_URL = 'https://fcwzeewlhxzuagqgvtuz.supabase.co';
  const PUBLISHABLE_KEY = 'sb_publishable_F9vS_BqdqFYCocWU260mMA_2nd7KFNK';
  const TABLE = 'kenstore_workspace_state';
  const vault = window.StreamDeskVault;
  const client = window.supabase?.createClient?.(PROJECT_URL, PUBLISHABLE_KEY, {
    auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: true, storage: window.sessionStorage }
  });

  if (!client || !vault) { console.error('No se pudo iniciar la conexión segura.'); return; }

  let binding = null;
  let syncPromise = null;
  let saveTimer = 0;
  let busy = false;
  let ready = false;
  function status(value) {
    const state = value.includes('sincronizado') ? 'synced' : value.includes('error') || value.includes('revisa') ? 'error' : 'pending';
    document.documentElement.dataset.cloudSync = state;
  }

  function openAuthDialog() {
    let dialog = document.getElementById('ken-cloud-dialog');
    if (!dialog) {
      dialog = document.createElement('dialog');
      dialog.id = 'ken-cloud-dialog';
      dialog.className = 'admin-auth-dialog';
      dialog.innerHTML = '<form data-cloud-form><h2>Iniciar sesión</h2><p>Ingresa con el correo y contraseña de tu plan.</p><label>Correo electrónico<input name="email" type="email" autocomplete="username" required></label><label>Contraseña<input name="password" type="password" autocomplete="current-password" required></label><p data-cloud-message role="status"></p><button type="submit">Iniciar sesión</button></form>';
      document.body.appendChild(dialog);
      const form = dialog.querySelector('[data-cloud-form]');
      form.addEventListener('submit', async (event) => {
        event.preventDefault(); if (busy) return; busy = true;
        const button = form.querySelector('[type="submit"]'); button.disabled = true;
        try {
          const { error } = await client.auth.signInWithPassword({ email: form.elements.email.value.trim(), password: form.elements.password.value });
          if (error) throw error;
          form.reset(); dialog.close();
        } catch {
          dialog.querySelector('[data-cloud-message]').textContent = 'No se pudo iniciar sesión. Revisa el correo y la contraseña.';
        } finally { busy = false; button.disabled = false; }
      });
    }
    if (!dialog.open) dialog.showModal();
  }

  async function persist() {
    if (!binding) return;
    const { data: { user }, error: authError } = await client.auth.getUser();
    if (authError) throw authError;
    if (!user) { status('Supabase: inicia sesión para guardar'); return; }
    const payload = await vault.seal(binding.getLocal(), user.id, binding.namespace);
    const { error } = await client.from(TABLE).upsert({ owner_id: user.id, namespace: binding.namespace, payload, updated_at: new Date().toISOString() }, { onConflict: 'owner_id,namespace' });
    if (error) throw error;
    binding.clearLegacy?.();
    status('Supabase: sincronizado');
  }

  async function syncOnce() {
    if (!binding) return;
    const { data: { user }, error: authError } = await client.auth.getUser();
    if (authError) throw authError;
    if (!user) { status('Supabase: inicia sesión para guardar'); openAuthDialog(); return; }
    status('Supabase: sincronizando…');
    const { data: rows, error } = await client.from(TABLE).select('namespace,payload,updated_at').eq('owner_id', user.id);
    if (error) throw error;
    const main = rows.find((row) => row.namespace === binding.namespace);
    const encryptedSample = rows.find((row) => vault.isEncrypted(row.payload));
    await vault.requestPassphrase(user.id, encryptedSample || null);

    // Encrypt existing workspace and backup rows in place before loading them into the UI.
    for (const row of rows) {
      if (vault.isEncrypted(row.payload)) continue;
      const payload = await vault.seal(row.payload, user.id, row.namespace);
      const { error: updateError } = await client.from(TABLE).update({ payload, updated_at: new Date().toISOString() })
        .eq('owner_id', user.id).eq('namespace', row.namespace);
      if (updateError) throw updateError;
    }

    if (main) {
      const cloudState = await vault.open(main.payload, user.id, main.namespace);
      const localState = binding.getLocal();
      const rawLegacy = binding.getLegacyBackup?.();
      if (rawLegacy || JSON.stringify(localState) !== JSON.stringify(cloudState)) {
        const namespace = 'migration-backup-manager-' + Date.now();
        const payload = await vault.seal({ state: localState, legacyRaw: rawLegacy || null }, user.id, namespace);
        const { error: backupError } = await client.from(TABLE).insert({ owner_id: user.id, namespace, payload, updated_at: new Date().toISOString() });
        if (backupError) throw backupError;
      }
      binding.setLocal(cloudState);
      binding.clearLegacy?.();
      ready = true;
      status('Supabase: sincronizado');
      return;
    }

    const rawLegacy = binding.getLegacyBackup?.();
    if (rawLegacy) {
      const namespace = 'migration-backup-manager-' + Date.now();
      const payload = await vault.seal({ legacyRaw: rawLegacy }, user.id, namespace);
      const { error: backupError } = await client.from(TABLE).insert({ owner_id: user.id, namespace, payload, updated_at: new Date().toISOString() });
      if (backupError) throw backupError;
    }
    await persist();
    binding.clearLegacy?.();
    ready = true;
    status('Supabase: sincronizado');
  }

  async function sync() {
    if (syncPromise) return syncPromise;
    syncPromise = syncOnce();
    try { await syncPromise; }
    finally { syncPromise = null; }
  }

  function save() {
    clearTimeout(saveTimer);
    saveTimer = setTimeout(() => persist().catch((error) => {
      console.error('Error al guardar datos cifrados:', error); status('Supabase: error al guardar');
    }), 700);
  }
  async function bind(options) {
    binding = options;
    ready = false;
    try {
      const { data: { user }, error } = await client.auth.getUser();
      if (error) throw error;
      if (!user) { status('Supabase: inicia sesión para guardar'); return; }
      await sync();
    } catch (error) { console.error('Error al sincronizar datos cifrados:', error); status('Supabase: revisa la conexión'); }
  }

  client.auth.onAuthStateChange((event, session) => {
    if (!binding) return;
    if (event === 'SIGNED_OUT' || !session?.user) { ready = false; vault.clear(); status('Supabase: iniciar sesión'); return; }
    if (event === 'SIGNED_IN' || event === 'INITIAL_SESSION' || event === 'TOKEN_REFRESHED' || event === 'USER_UPDATED') {
      setTimeout(() => sync().catch((error) => { console.error('Error al sincronizar datos cifrados:', error); status('Supabase: error de sincronización'); }), 0);
    }
  });
  window.kenCloud = { client, bind, save, persist, openAuthDialog, isReady: () => ready };
})();
