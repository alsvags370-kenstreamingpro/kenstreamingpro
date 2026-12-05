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
  let statusText = 'Inicia sesión como administrador';
  let busy = false;
  let pendingPasswordRecovery = false;

  function ensureUi() {
    let button = document.getElementById('ken-cloud-status');
    if (button) return button;
    button = document.createElement('button');
    button.id = 'ken-cloud-status';
    button.type = 'button';
    button.textContent = statusText;
    button.setAttribute('aria-label', 'Estado de sincronización con Supabase');
    button.className = 'ken-cloud-status';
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
      dialog.className = 'admin-auth-dialog';
      dialog.innerHTML = `
        <div class="admin-auth-brand">
          <img src="img/logo.png" alt="StreamDesk">
          <span>StreamDesk <small>Panel Admin</small></span>
        </div>
        <h1>Iniciar sesión</h1>
        <p class="admin-auth-description">Ingresa con el correo y la contraseña autorizados para administrar este panel.</p>
        <form data-cloud-form>
          <label for="admin-auth-email">Correo electrónico</label>
          <input id="admin-auth-email" name="email" type="email" autocomplete="username" placeholder="admin@ejemplo.com" required>
          <label for="admin-auth-password">Contraseña</label>
          <input id="admin-auth-password" name="password" type="password" autocomplete="current-password" placeholder="Tu contraseña" required>
          <p data-cloud-message role="status" aria-live="polite"></p>
          <button class="admin-auth-submit" type="submit">Entrar al panel</button>
        </form>`;
      document.body.appendChild(dialog);
      const form = dialog.querySelector('[data-cloud-form]');
      form.addEventListener('submit', async (event) => {
        event.preventDefault();
        if (busy) return;
        busy = true;
        showMessage(dialog, 'Verificando acceso…');
        const submit = form.querySelector('[type="submit"]');
        submit.disabled = true;
        try {
          const { error } = await client.auth.signInWithPassword({ email: form.elements.email.value.trim(), password: form.elements.password.value });
          if (error) throw error;
          dialog.close();
        } catch (error) {
          showMessage(dialog, 'No se pudo iniciar sesión. Revisa el correo y la contraseña.', true);
        } finally { busy = false; submit.disabled = false; }
      });
    }
    if (!dialog.open) dialog.showModal();
  }

  function passwordRecoveryRedirect() {
    return new URL(window.location.pathname, window.location.origin).toString();
  }

  async function sendAdminPasswordRecovery() {
    const { data: { user }, error: userError } = await client.auth.getUser();
    if (userError) throw userError;
    if (!user?.email) throw new Error('Inicia sesión como administrador para enviar el enlace.');
    const { data: isAdmin, error: adminError } = await client.rpc('is_kenstore_admin');
    if (adminError) throw adminError;
    if (isAdmin !== true || user.app_metadata?.kenstore_owner_id) throw new Error('Esta cuenta no está autorizada para el Panel Admin.');
    const { error } = await client.auth.resetPasswordForEmail(user.email, { redirectTo: passwordRecoveryRedirect() });
    if (error) throw error;
  }

  function openPasswordRecoveryDialog() {
    const loginDialog = document.getElementById('ken-cloud-dialog');
    if (loginDialog?.open) loginDialog.close();
    let dialog = document.getElementById('ken-password-recovery-dialog');
    if (!dialog) {
      dialog = document.createElement('dialog');
      dialog.id = 'ken-password-recovery-dialog';
      dialog.className = 'admin-auth-dialog';
      dialog.innerHTML = '<div class="admin-auth-brand"><img src="img/logo.png" alt="StreamDesk"><span>StreamDesk <small>Panel Admin</small></span></div>' +
        '<h1>Configura tu contraseña</h1>' +
        '<p class="admin-auth-description">Crea una contraseña para tu cuenta administradora. El enlace de este correo confirma tu identidad.</p>' +
        '<form data-password-recovery-form>' +
        '<label for="admin-recovery-password">Nueva contraseña</label>' +
        '<input id="admin-recovery-password" name="password" type="password" autocomplete="new-password" minlength="8" required>' +
        '<label for="admin-recovery-confirm">Confirmar contraseña</label>' +
        '<input id="admin-recovery-confirm" name="confirmPassword" type="password" autocomplete="new-password" minlength="8" required>' +
        '<p data-cloud-message role="status" aria-live="polite"></p>' +
        '<button class="admin-auth-submit" type="submit">Guardar contraseña</button></form>';
      document.body.appendChild(dialog);
      const form = dialog.querySelector('[data-password-recovery-form]');
      form.addEventListener('submit', async (event) => {
        event.preventDefault();
        if (busy) return;
        const password = form.elements.password.value;
        if (password.length < 8) { showMessage(dialog, 'Usa al menos 8 caracteres.', true); return; }
        if (password !== form.elements.confirmPassword.value) { showMessage(dialog, 'Las contraseñas no coinciden.', true); return; }
        busy = true;
        const submit = form.querySelector('[type="submit"]');
        submit.disabled = true;
        showMessage(dialog, 'Verificando enlace y configurando contraseña…');
        try {
          const { data: { user }, error: userError } = await client.auth.getUser();
          if (userError) throw userError;
          if (!user) throw new Error('El enlace expiró o ya fue utilizado.');
          const { data: isAdmin, error: adminError } = await client.rpc('is_kenstore_admin');
          if (adminError) throw adminError;
          if (isAdmin !== true || user.app_metadata?.kenstore_owner_id) throw new Error('Esta cuenta no está autorizada para el Panel Admin.');
          const { error: updateError } = await client.auth.updateUser({ password });
          if (updateError) throw updateError;
          form.reset();
          setStatus('Supabase: contraseña configurada');
          showMessage(dialog, 'Contraseña configurada correctamente. Ya puedes ingresar con tu correo y contraseña.');
          setTimeout(() => dialog.close(), 1800);
        } catch (error) {
          console.error('No se pudo configurar la contraseña:', error);
          const known = error?.message;
          showMessage(dialog, known && (known.includes('expiró') || known.includes('autorizada')) ? known : 'No se pudo configurar. Solicita un enlace nuevo e inténtalo otra vez.', true);
        } finally { busy = false; submit.disabled = false; }
      });
    }
    if (!dialog.open) dialog.showModal();
  }

  async function syncFromCloud() {
    if (!binding) return;
    if (syncPromise) return syncPromise;
    syncPromise = (async () => {
    const { data: { session }, error: sessionError } = await client.auth.getSession();
    if (sessionError) throw sessionError;
    if (!session?.user) {
      setStatus('Supabase: inicia sesión para guardar');
      openAuthDialog();
      return;
    }
    const { data: { user }, error: authError } = await client.auth.getUser();
    if (authError) throw authError;
    if (!user) {
      setStatus('Supabase: inicia sesión para guardar');
      openAuthDialog();
      return;
    }
    const { data: isAdmin, error: adminCheckError } = await client.rpc('is_kenstore_admin');
    if (adminCheckError || isAdmin !== true || user.app_metadata?.kenstore_owner_id) {
      await client.auth.signOut();
      setStatus('Acceso reservado al administrador');
      openAuthDialog();
      showMessage(document.getElementById('ken-cloud-dialog'), 'Esta cuenta no está autorizada para el Panel Admin.', true);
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
    if (pendingPasswordRecovery) setTimeout(openPasswordRecoveryDialog, 0);
    try { await syncFromCloud(); }
    catch (error) {
      console.error('Error al sincronizar Supabase:', error);
      setStatus('Supabase: revisa la migración SQL');
    }
  }

  client.auth.onAuthStateChange((event, session) => {
    if (event === 'PASSWORD_RECOVERY') {
      pendingPasswordRecovery = true;
      setTimeout(openPasswordRecoveryDialog, 0);
      return;
    }
    if (!binding) return;
    if (event === 'SIGNED_OUT' || !session?.user) {
      setStatus('Supabase: iniciar sesión');
      setTimeout(openAuthDialog, 0);
      return;
    }
    if (event === 'SIGNED_IN' || event === 'INITIAL_SESSION' || event === 'TOKEN_REFRESHED') {
      setTimeout(() => syncFromCloud().catch((error) => {
        console.error('Error al sincronizar Supabase:', error);
        setStatus('Supabase: revisa la migración SQL');
      }), 0);
    }
  });

  window.kenCloud = { client, bind, save: queueSave, persist, openAuthDialog, sendPasswordRecovery: sendAdminPasswordRecovery };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', ensureUi, { once: true });
  else ensureUi();
})();


window.kenCloud.changePassword = async function (currentPassword, newPassword) {
  const client = window.kenCloud?.client;
  if (!client) throw new Error('No está disponible la conexión segura con Supabase.');
  const { data: { user }, error: userError } = await client.auth.getUser();
  if (userError) throw userError;
  if (!user?.email) throw new Error('Inicia sesión como administrador para cambiar la contraseña.');

  const { data: isAdmin, error: adminError } = await client.rpc('is_kenstore_admin');
  if (adminError) throw adminError;
  if (isAdmin !== true || user.app_metadata?.kenstore_owner_id) {
    throw new Error('Esta cuenta no está autorizada para el Panel Admin.');
  }

  const { error: reauthError } = await client.auth.signInWithPassword({ email: user.email, password: currentPassword });
  if (reauthError) throw new Error('La contraseña actual no es correcta.');

  const { error: updateError } = await client.auth.updateUser({ password: newPassword });
  if (updateError) throw updateError;
};
