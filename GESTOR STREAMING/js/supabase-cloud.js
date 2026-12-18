'use strict';

(() => {
  const PROJECT_URL = 'https://fcwzeewlhxzuagqgvtuz.supabase.co';
  const PUBLISHABLE_KEY = 'sb_publishable_F9vS_BqdqFYCocWU260mMA_2nd7KFNK';
  const TABLE = 'kenstore_workspace_state';
  const client = window.supabase?.createClient?.(PROJECT_URL, PUBLISHABLE_KEY, {
    auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: true, storage: window.localStorage }
  });

  if (!client) { console.error('No se pudo cargar Supabase JS.'); return; }

  let binding = null;
  let saveTimer = 0;
  let busy = false;
  function status(value) { const button = document.getElementById('ken-cloud-status'); if (button) { button.textContent = value; button.dataset.state = value.includes('sincronizado') ? 'synced' : value.includes('error') || value.includes('revisa') ? 'error' : 'pending'; } }
  function openAuthDialog() {
    let dialog = document.getElementById('ken-cloud-dialog');
    if (!dialog) {
      dialog = document.createElement('dialog');
      dialog.id = 'ken-cloud-dialog';
      dialog.style.cssText = 'border:0;border-radius:16px;padding:22px;max-width:420px;width:calc(100% - 32px);box-shadow:0 20px 70px #0004;font:14px system-ui;color:#172033';
      dialog.innerHTML = '<form data-cloud-form><h2 style="margin:0 0 8px">Sincronización privada</h2><p style="margin:0 0 14px;color:#475569">Inicia sesión para guardar los datos en Supabase.</p><label style="display:block;margin:10px 0">Correo<input name="email" type="email" autocomplete="username" required style="display:block;width:100%;padding:10px;margin-top:5px;box-sizing:border-box"></label><label style="display:block;margin:10px 0">Contraseña<input name="password" type="password" autocomplete="current-password" minlength="8" required style="display:block;width:100%;padding:10px;margin-top:5px;box-sizing:border-box"></label><p data-cloud-message role="status" style="min-height:20px"></p><div style="display:flex;gap:8px;justify-content:flex-end"><button type="button" data-cloud-close>Cancelar</button><button type="submit">Iniciar sesión</button></div></form>';
      document.body.appendChild(dialog);
      const form = dialog.querySelector('[data-cloud-form]');
      dialog.querySelector('[data-cloud-close]').addEventListener('click', () => dialog.close());
      form.addEventListener('submit', async (event) => {
        event.preventDefault(); if (busy) return; busy = true;
        try {
          const { error } = await client.auth.signInWithPassword({ email: form.elements.email.value.trim(), password: form.elements.password.value });
          if (error) throw error; dialog.close();
        } catch (error) {
          const msg = dialog.querySelector('[data-cloud-message]'); msg.textContent = error.message || 'No se pudo iniciar sesión.'; msg.style.color = '#b42318';
        } finally { busy = false; }
      });
    }
    dialog.showModal();
  }
  async function persist() {
    if (!binding) return;
    const { data: { user }, error: authError } = await client.auth.getUser();
    if (authError) throw authError;
    if (!user) { status('Supabase: inicia sesión para guardar'); return; }
    const { error } = await client.from(TABLE).upsert({ owner_id: user.id, namespace: binding.namespace, payload: binding.getLocal(), updated_at: new Date().toISOString() }, { onConflict: 'owner_id,namespace' });
    if (error) throw error;
    binding.clearLegacy?.();
    status('Supabase: sincronizado');
  }
  async function sync() {
    if (!binding) return;
    const { data: { user }, error: authError } = await client.auth.getUser();
    if (authError) throw authError;
    if (!user) { status('Supabase: inicia sesión para guardar'); return; }
    status('Supabase: sincronizando…');
    const { data, error } = await client.from(TABLE).select('payload').eq('owner_id', user.id).eq('namespace', binding.namespace).maybeSingle();
    if (error) throw error;
    if (data) {
      const legacy = binding.getLocal();
      const rawLegacy = binding.getLegacyBackup?.();
      if (rawLegacy || JSON.stringify(legacy) !== JSON.stringify(data.payload)) {
        const { error: backupError } = await client.from(TABLE).insert({
          owner_id: user.id,
          namespace: 'migration-backup-' + binding.namespace + '-' + Date.now(),
          payload: { state: legacy, legacyRaw: rawLegacy || null },
          updated_at: new Date().toISOString()
        });
        if (backupError) throw backupError;
      }
      binding.setLocal(data.payload);
      binding.clearLegacy?.();
      status('Supabase: sincronizado');
    } else {
      const rawLegacy = binding.getLegacyBackup?.();
      if (rawLegacy) {
        const { data: { user: owner } } = await client.auth.getUser();
        const { error: backupError } = await client.from(TABLE).insert({
          owner_id: owner.id,
          namespace: 'migration-backup-' + binding.namespace + '-' + Date.now(),
          payload: { legacyRaw: rawLegacy },
          updated_at: new Date().toISOString()
        });
        if (backupError) throw backupError;
      }
      await persist(); binding.clearLegacy?.(); status('Supabase: sincronizado');
    }
  }
  function save() {
    clearTimeout(saveTimer);
    saveTimer = setTimeout(() => persist().catch((error) => {
      console.error('Error al guardar en Supabase:', error); status('Supabase: error al guardar');
    }), 700);
  }
  async function bind(options) {
    binding = options;
    const button = document.createElement('button');
    button.id = 'ken-cloud-status'; button.type = 'button'; button.textContent = 'Supabase: comprobando sesión…';
    button.setAttribute('aria-label', 'Estado de sincronización con Supabase');
    button.style.cssText = 'position:fixed;right:14px;bottom:14px;z-index:9998;border:1px solid #94a3b8;border-radius:999px;padding:9px 13px;background:#fff;color:#172033;font:600 12px system-ui;box-shadow:0 3px 14px #0002;cursor:pointer';
    button.addEventListener('click', openAuthDialog); document.body.appendChild(button);
    try {
      const { data: { user }, error } = await client.auth.getUser();
      if (error) throw error;
      if (!user) { status('Supabase: inicia sesión para guardar'); return; }
      await sync();
    }
    catch (error) { console.error('Error al sincronizar Supabase:', error); status('Supabase: revisa la migración SQL'); }
  }
  client.auth.onAuthStateChange((event, session) => {
    if (!binding) return;
    if (event === 'SIGNED_OUT' || !session?.user) { status('Supabase: iniciar sesión'); return; }
    if (event === 'SIGNED_IN' || event === 'INITIAL_SESSION' || event === 'TOKEN_REFRESHED' || event === 'USER_UPDATED') {
      setTimeout(() => sync().catch((error) => { console.error('Error al sincronizar Supabase:', error); status('Supabase: error de sincronización'); }), 0);
    }
  });
  window.kenCloud = { client, bind, save, persist, openAuthDialog };
})();
