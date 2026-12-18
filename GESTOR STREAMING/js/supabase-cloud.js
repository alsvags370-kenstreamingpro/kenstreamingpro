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
  let persistQueue = Promise.resolve();
  let realtimeChannel = null;
  let realtimeUserId = '';
  let pendingRemoteRow = null;
  let localDirty = false;
  let isPersisting = false;
  let lastLocalUpdatedAt = '';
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

  async function persistWorkspace() {
    if (!binding) throw new Error('No se pudo guardar: la conexión de la cuenta todavía no está lista.');
    if (!ready) throw new Error('No se pudo guardar: espera a que termine la sincronización con la nube.');
    const { data: { user }, error: authError } = await client.auth.getUser();
    if (authError) throw authError;
    if (!user) { status('Supabase: inicia sesión para guardar'); throw new Error('Inicia sesión para guardar los datos en la nube.'); }
    const payload = binding.getLocal();
    const updatedAt = new Date().toISOString();
    lastLocalUpdatedAt = updatedAt;
    isPersisting = true;
    try {
      const { error } = await client.from(TABLE).upsert({ owner_id: user.id, namespace: binding.namespace, payload, updated_at: updatedAt }, { onConflict: 'owner_id,namespace' });
      if (error) throw error;
      localDirty = false;
      binding.clearLegacy?.();
      status('Supabase: sincronizado');
    } finally {
      isPersisting = false;
      drainPendingRemote();
    }
  }

  function persist() {
    clearTimeout(saveTimer);
    saveTimer = 0;
    const pending = persistQueue.then(persistWorkspace);
    persistQueue = pending.catch(() => {});
    return pending;
  }

  async function syncOnce() {
    if (!binding) return;
    let userId = binding.userId || '';
    if (!userId) {
      const { data: { user }, error: authError } = await client.auth.getUser();
      if (authError) throw authError;
      if (!user) { status('Supabase: inicia sesión para guardar'); openAuthDialog(); return; }
      userId = user.id;
      binding.userId = userId;
    }
    status('Supabase: cargando datos…');
    const { data: workspaceRow, error } = await client.from(TABLE)
      .select('namespace,payload,updated_at')
      .eq('owner_id', userId)
      .eq('namespace', binding.namespace)
      .maybeSingle();
    if (error) throw error;
    let main = workspaceRow;
    if (main && vault.isEncrypted(main.payload)) {
      try {
        await vault.requestPassphrase(userId, main);
        const payload = await vault.open(main.payload, userId, main.namespace);
        const { error: updateError } = await client.from(TABLE).update({ payload, updated_at: new Date().toISOString() })
          .eq('owner_id', userId).eq('namespace', main.namespace);
        if (updateError) throw updateError;
        main = { ...main, payload };
      } finally { vault.clear(); }
    }

    if (main) {
      const cloudState = await vault.open(main.payload, userId, main.namespace);
      const localState = binding.getLocal();
      const rawLegacy = binding.getLegacyBackup?.();
      if (rawLegacy) {
        const namespace = 'migration-backup-manager-' + Date.now();
        const payload = { state: localState, legacyRaw: rawLegacy || null };
        const { error: backupError } = await client.from(TABLE).insert({ owner_id: userId, namespace, payload, updated_at: new Date().toISOString() });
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
      const payload = { legacyRaw: rawLegacy };
      const { error: backupError } = await client.from(TABLE).insert({ owner_id: userId, namespace, payload, updated_at: new Date().toISOString() });
      if (backupError) throw backupError;
    }
    const payload = binding.getLocal();
    const { error: saveError } = await client.from(TABLE).upsert({ owner_id: userId, namespace: binding.namespace, payload, updated_at: new Date().toISOString() }, { onConflict: 'owner_id,namespace' });
    if (saveError) throw saveError;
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

  function applyRemoteRow(row) {
    if (!binding || !ready || !row || row.namespace !== binding.namespace) return;
    if (row.updated_at && lastLocalUpdatedAt && row.updated_at <= lastLocalUpdatedAt) return;
    if (localDirty || isPersisting || saveTimer || document.querySelector('#modal[open]')) {
      if (!pendingRemoteRow || (row.updated_at || '') > (pendingRemoteRow.updated_at || '')) pendingRemoteRow = row;
      return;
    }
    const userId = binding.userId;
    Promise.resolve(vault.open(row.payload, userId, row.namespace)).then((state) => {
      if (!binding || !ready || binding.userId !== userId || !state || typeof state !== 'object' || !state.database || typeof state.database !== 'object') return;
      if (row.updated_at && lastLocalUpdatedAt && row.updated_at <= lastLocalUpdatedAt) return;
      lastLocalUpdatedAt = row.updated_at || lastLocalUpdatedAt;
      binding.setLocal(state);
      pendingRemoteRow = null;
      document.documentElement.dataset.realtimeSync = 'connected';
      status('Supabase: sincronizado');
    }).catch((error) => {
      console.error('No se pudo aplicar la actualización en tiempo real:', error);
      document.documentElement.dataset.realtimeSync = 'error';
    });
  }

  function drainPendingRemote() {
    if (!pendingRemoteRow || localDirty || isPersisting || saveTimer || document.querySelector('#modal[open]')) return;
    const row = pendingRemoteRow;
    pendingRemoteRow = null;
    applyRemoteRow(row);
  }

  function startRealtime(userId) {
    if (!userId || !ready || realtimeUserId === userId) return;
    if (realtimeChannel) client.removeChannel(realtimeChannel);
    realtimeUserId = userId;
    realtimeChannel = client.channel('workspace-manager-' + userId)
      .on('postgres_changes', {
        event: '*',
        schema: 'public',
        table: TABLE,
        filter: 'owner_id=eq.' + userId
      }, (change) => {
        if (change.eventType === 'DELETE') return;
        if (change.new?.namespace === binding?.namespace) applyRemoteRow(change.new);
      })
      .subscribe((state) => {
        if (realtimeUserId !== userId) return;
        document.documentElement.dataset.realtimeSync = state === 'SUBSCRIBED' ? 'connected' : state === 'CHANNEL_ERROR' || state === 'TIMED_OUT' ? 'error' : 'connecting';
        if (state === 'CHANNEL_ERROR' || state === 'TIMED_OUT') console.warn('La conexión Realtime no está disponible:', state);
      });
  }

  function stopRealtime() {
    if (realtimeChannel) client.removeChannel(realtimeChannel);
    realtimeChannel = null;
    realtimeUserId = '';
    pendingRemoteRow = null;
    delete document.documentElement.dataset.realtimeSync;
  }

  function save() {
    localDirty = true;
    clearTimeout(saveTimer);
    saveTimer = setTimeout(() => persist().catch((error) => {
      console.error('Error al guardar datos:', error); status('Supabase: error al guardar');
    }), 700);
  }
  async function bind(options) {
    binding = options;
    ready = false;
    try {
      if (!binding.userId) {
        const { data: { user }, error } = await client.auth.getUser();
        if (error) throw error;
        if (!user) { status('Supabase: inicia sesión para guardar'); return; }
        binding.userId = user.id;
      }
      await sync();
      if (ready) startRealtime(binding.userId);
    } catch (error) { console.error('Error al sincronizar datos:', error); status('Supabase: revisa la conexión'); }
  }

  client.auth.onAuthStateChange((event, session) => {
    if (!binding) return;
    if (event === 'SIGNED_OUT' || !session?.user) { ready = false; binding.userId = ''; localDirty = false; stopRealtime(); vault.clear(); status('Supabase: iniciar sesión'); return; }
    if (session?.user?.id && binding.userId && session.user.id !== binding.userId) return;
    if (event === 'SIGNED_IN' || (event === 'INITIAL_SESSION' && !ready) || (event === 'USER_UPDATED' && !ready)) {
      if (session?.user?.id) binding.userId = session.user.id;
      setTimeout(() => sync().then(() => { if (ready) startRealtime(session.user.id); }).catch((error) => { console.error('Error al sincronizar datos:', error); status('Supabase: error de sincronización'); }), 0);
    }
  });
  document.addEventListener('close', (event) => { if (event.target?.id === 'modal') setTimeout(drainPendingRemote, 0); }, true);
  window.kenCloud = { client, bind, save, persist, openAuthDialog, isReady: () => ready };
})();
