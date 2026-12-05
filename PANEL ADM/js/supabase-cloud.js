'use strict';

(() => {
  const PROJECT_URL = 'https://fcwzeewlhxzuagqgvtuz.supabase.co';
  const PUBLISHABLE_KEY = 'sb_publishable_F9vS_BqdqFYCocWU260mMA_2nd7KFNK';
  const TABLE = 'kenstore_workspace_state';
  const client = window.supabase?.createClient?.(PROJECT_URL, PUBLISHABLE_KEY, {
    auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: true, storage: window.sessionStorage }
  });

  if (!client) {
    console.error('No se pudo cargar Supabase JS.');
    return;
  }

  let binding = null;
  let syncPromise = null;
  let saveTimer = 0;
  let statusText = 'Conecta Supabase para guardar';
  let busy = false;

  function ensureUi() {
    let button = document.getElementById('ken-cloud-status');
    if (button) return button;
    button = document.createElement('button');
    button.id = 'ken-cloud-status';
    button.type = 'button';
    button.textContent = statusText;
    button.setAttribute('aria-label', 'Estado de sincronización con Supabase');
    button.style.cssText = 'position:fixed;right:14px;bottom:14px;z-index:9998;border:1px solid #94a3b8;border-radius:999px;padding:9px 13px;background:#fff;color:#172033;font:600 12px system-ui;box-shadow:0 3px 14px #0002;cursor:pointer';
    button.addEventListener('click', openAuthDialog);
    document.body.appendChild(button);
    return button;
  }

  function setStatus(value) {
    statusText = value;
    const button = document.getElementById('ken-cloud-status');
    if (button) button.textContent = value;
  }

  function showMessage(dialog, message, isError = false) {
    const el = dialog.querySelector('[data-cloud-message]');
    if (!el) return;
    el.textContent = message;
    el.style.color = isError ? '#b42318' : '#3156a3';
  }

  function openAuthDialog() {
    let dialog = document.getElementById('ken-cloud-dialog');
    if (!dialog) {
      dialog = document.createElement('dialog');
      dialog.id = 'ken-cloud-dialog';
      dialog.style.cssText = 'border:0;border-radius:16px;padding:22px;max-width:420px;width:calc(100% - 32px);box-shadow:0 20px 70px #0004;font:14px system-ui;color:#172033';
      dialog.innerHTML = `
        <form data-cloud-form>
          <h2 style="margin:0 0 8px">Sincronización privada</h2>
          <p style="margin:0 0 14px;color:#475569">Inicia sesión o crea tu usuario de Supabase. La sincronización queda protegida por tu usuario.</p>
          <label style="display:block;margin:10px 0">Correo<input name="email" type="email" autocomplete="username" required style="display:block;width:100%;padding:10px;margin-top:5px;box-sizing:border-box"></label>
          <label style="display:block;margin:10px 0">Contraseña<input name="password" type="password" autocomplete="current-password" minlength="8" required style="display:block;width:100%;padding:10px;margin-top:5px;box-sizing:border-box"></label>
          <p data-cloud-message role="status" style="min-height:20px"></p>
          <div style="display:flex;gap:8px;flex-wrap:wrap;justify-content:flex-end">
            <button type="button" data-cloud-close>Cancelar</button>
            <button type="button" data-cloud-signup>Crear usuario</button>
            <button type="submit">Iniciar sesión</button>
          </div>
        </form>`;
      document.body.appendChild(dialog);
      const form = dialog.querySelector('[data-cloud-form]');
      dialog.querySelector('[data-cloud-close]').addEventListener('click', () => dialog.close());
      dialog.querySelector('[data-cloud-signup]').addEventListener('click', async () => {
        const email = form.elements.email.value.trim();
        const password = form.elements.password.value;
        if (!email || password.length < 8) return showMessage(dialog, 'Escribe un correo y una contraseña de al menos 8 caracteres.', true);
        busy = true;
        try {
          const { error } = await client.auth.signUp({ email, password });
          if (error) throw error;
          showMessage(dialog, 'Revisa tu correo para confirmar el usuario y luego inicia sesión.');
        } catch (error) {
          showMessage(dialog, error.message || 'No se pudo crear el usuario.', true);
        } finally { busy = false; }
      });
      form.addEventListener('submit', async (event) => {
        event.preventDefault();
        if (busy) return;
        busy = true;
        try {
          const { error } = await client.auth.signInWithPassword({ email: form.elements.email.value.trim(), password: form.elements.password.value });
          if (error) throw error;
          dialog.close();
        } catch (error) {
          showMessage(dialog, error.message || 'No se pudo iniciar sesión.', true);
        } finally { busy = false; }
      });
    }
    dialog.showModal();
  }

  async function syncFromCloud() {
    if (!binding) return;
    if (syncPromise) return syncPromise;
    syncPromise = (async () => {
    const { data: { user }, error: authError } = await client.auth.getUser();
    if (authError) throw authError;
    if (!user) {
      setStatus('Supabase: inicia sesión para guardar');
      return;
    }
    setStatus('Supabase: sincronizando…');
    const { data, error } = await client.from(TABLE).select('payload, updated_at').eq('owner_id', user.id).eq('namespace', binding.namespace).maybeSingle();
    if (error) throw error;
    if (data) {
      const local = binding.getLocal();
      const rawLegacy = binding.getLegacyBackup?.();
      if (rawLegacy || JSON.stringify(local) !== JSON.stringify(data.payload)) {
        const backupNamespace = 'migration-backup-' + binding.namespace + '-' + Date.now();
        const { error: backupError } = await client.from(TABLE).insert({
          owner_id: user.id,
          namespace: backupNamespace,
          payload: { state: local, legacyRaw: rawLegacy || null },
          updated_at: new Date().toISOString()
        });
        if (backupError) throw backupError;
      }
      await binding.setLocal(data.payload);
      if (binding.namespace === 'admin') {
        const { error: licenseError } = await client.functions.invoke('sync-licenses');
        if (licenseError) throw licenseError;
      }
      binding.clearLegacy?.();
      setStatus('Supabase: sincronizado');
      return;
    }
    const rawLegacy = binding.getLegacyBackup?.();
    if (rawLegacy) {
      const { error: backupError } = await client.from(TABLE).insert({
        owner_id: user.id,
        namespace: 'migration-backup-' + binding.namespace + '-' + Date.now(),
        payload: { legacyRaw: rawLegacy },
        updated_at: new Date().toISOString()
      });
      if (backupError) throw backupError;
    }
    await persist();
    binding.clearLegacy?.();
    setStatus('Supabase: sincronizado');
    })();
    try { await syncPromise; }
    finally { syncPromise = null; }
  }

  async function persist() {
    if (!binding) return;
    const { data: { user }, error: authError } = await client.auth.getUser();
    if (authError) throw authError;
    if (!user) { setStatus('Supabase: inicia sesión para guardar'); return; }
    const payload = binding.getLocal();
    const { error } = await client.from(TABLE).upsert({ owner_id: user.id, namespace: binding.namespace, payload, updated_at: new Date().toISOString() }, { onConflict: 'owner_id,namespace' });
    if (error) throw error;
    if (binding.namespace === 'admin') {
      const { error: licenseError } = await client.functions.invoke('sync-licenses');
      if (licenseError) throw licenseError;
    }
    binding.clearLegacy?.();
    setStatus('Supabase: sincronizado');
  }

  function queueSave() {
    clearTimeout(saveTimer);
    saveTimer = setTimeout(() => persist().catch((error) => {
      console.error('Error al guardar en Supabase:', error);
      setStatus('Supabase: error al guardar');
    }), 700);
  }

  async function bind(options) {
    binding = options;
    ensureUi();
    try { await syncFromCloud(); }
    catch (error) {
      console.error('Error al sincronizar Supabase:', error);
      setStatus('Supabase: revisa la migración SQL');
    }
  }

  client.auth.onAuthStateChange((event, session) => {
    if (!binding) return;
    if (event === 'SIGNED_OUT' || !session?.user) {
      setStatus('Supabase: iniciar sesión');
      return;
    }
    if (event === 'SIGNED_IN' || event === 'INITIAL_SESSION' || event === 'TOKEN_REFRESHED') {
      setTimeout(() => syncFromCloud().catch((error) => {
        console.error('Error al sincronizar Supabase:', error);
        setStatus('Supabase: revisa la migración SQL');
      }), 0);
    }
  });

  window.kenCloud = { client, bind, save: queueSave, persist, openAuthDialog };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', ensureUi, { once: true });
  else ensureUi();
})();
