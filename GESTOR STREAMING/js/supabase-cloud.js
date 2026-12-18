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
  let conflictRow = null;
  let localDirty = false;
  let isPersisting = false;
  let lastServerUpdatedAt = '';
  let localRevision = 0;
  let retryTimer = 0;
  let retryDelay = 1000;
  let statusText = 'Supabase: conectando';
  function status(value) {
    statusText = value;
    const state = value.includes('sincronizado') ? 'synced' : value.includes('error') || value.includes('revisa') || value.includes('conflicto') ? 'error' : value.includes('guardando') || value.includes('pendiente') || value.includes('cargando') ? 'pending' : 'idle';
    document.documentElement.dataset.cloudSync = state;
    let indicator = document.getElementById('cloudSyncIndicator');
    const utilities = document.querySelector('.header-utilities');
    if (!indicator && utilities) {
      indicator = document.createElement('span');
      indicator.id = 'cloudSyncIndicator';
      indicator.className = 'cloud-sync-indicator';
      indicator.setAttribute('role', 'status');
      indicator.setAttribute('aria-live', 'polite');
      utilities.insertBefore(indicator, utilities.querySelector('.header-clock'));
    }
    if (indicator) {
      const labels = { synced: 'Guardado', pending: 'Guardando o esperando sincronización', error: value.includes('conflicto') ? 'Conflicto entre dispositivos' : 'Error al guardar', idle: 'Estado de sincronización' };
      indicator.textContent = '';
      indicator.setAttribute('aria-label', labels[state]);
      indicator.title = value;
      indicator.dataset.state = state;
    }
  }

  function showConflict(row) {
    if (!row || !binding || row.owner_id !== binding.userId || row.namespace !== binding.namespace) return;
    conflictRow = row;
    pendingRemoteRow = row;
    clearTimeout(retryTimer); retryTimer = 0;
    status('Supabase: conflicto con cambios de otro dispositivo');
    let dialog = document.getElementById('cloud-conflict-dialog');
    if (!dialog) {
      dialog = document.createElement('dialog');
      dialog.id = 'cloud-conflict-dialog';
      dialog.className = 'admin-auth-dialog cloud-conflict-dialog';
      dialog.innerHTML = '<form method="dialog"><h2>Hay cambios en otro dispositivo</h2><p>El espacio recibió cambios mientras editabas. Elige qué versión conservar.</p><div class="cloud-conflict-actions"><button type="button" data-conflict-choice="remote">Cargar versión de la nube</button><button type="button" data-conflict-choice="local" class="primary">Conservar mis cambios</button></div></form>';
      dialog.querySelector('[data-conflict-choice="remote"]').addEventListener('click', async () => {
        if (!conflictRow || !binding) return;
        const rowToApply = conflictRow;
        try {
          const state = await vault.open(rowToApply.payload, binding.userId, rowToApply.namespace);
          if (!state || typeof state !== 'object' || !state.database || typeof state.database !== 'object') throw new Error('Los datos de la nube no tienen el formato esperado.');
          lastServerUpdatedAt = rowToApply.updated_at || '';
          binding.setLocal(state);
          localDirty = false; conflictRow = null; pendingRemoteRow = null;
          dialog.close(); status('Supabase: sincronizado');
        } catch (error) { console.error('No se pudieron cargar los cambios remotos:', error); status('Supabase: error al cargar cambios remotos'); }
      });
      dialog.querySelector('[data-conflict-choice="local"]').addEventListener('click', async () => {
        if (!conflictRow) return;
        const button = dialog.querySelector('[data-conflict-choice="local"]');
        button.disabled = true;
        try { await persistWorkspace({ allowConflictOverwrite: true }); dialog.close(); }
        catch (error) { console.error('No se pudieron conservar los cambios locales:', error); }
        finally { button.disabled = false; }
      });
      document.body.appendChild(dialog);
    }
    if (!dialog.open) dialog.showModal();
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

  async function persistWorkspace(options = {}) {
    if (!binding) throw new Error('No se pudo guardar: la conexión de la cuenta todavía no está lista.');
    if (!ready) throw new Error('No se pudo guardar: espera a que termine la sincronización con la nube.');
    const { data: { user }, error: authError } = await client.auth.getUser();
    if (authError) throw authError;
    if (!user) { status('Supabase: inicia sesión para guardar'); throw new Error('Inicia sesión para guardar los datos en la nube.'); }
    if (conflictRow && !options.allowConflictOverwrite) throw new Error('Hay cambios pendientes de resolver en otro dispositivo.');
    const payload = binding.getLocal();
    const revision = localRevision;
    const previousVersion = options.allowConflictOverwrite ? conflictRow?.updated_at : lastServerUpdatedAt;
    const nextTime = Math.max(Date.now(), (Date.parse(previousVersion || '') || 0) + 1);
    const updatedAt = new Date(nextTime).toISOString();
    isPersisting = true;
    try {
      let result;
      if (previousVersion) {
        result = await client.from(TABLE).update({ payload, updated_at: updatedAt })
          .eq('owner_id', user.id).eq('namespace', binding.namespace).eq('updated_at', previousVersion)
          .select('owner_id,namespace,payload,updated_at').maybeSingle();
      } else {
        result = await client.from(TABLE).upsert({ owner_id: user.id, namespace: binding.namespace, payload, updated_at: updatedAt }, { onConflict: 'owner_id,namespace' })
          .select('owner_id,namespace,payload,updated_at').maybeSingle();
      }
      if (result.error) throw result.error;
      if (!result.data) {
        const { data: latest, error: readError } = await client.from(TABLE).select('owner_id,namespace,payload,updated_at')
          .eq('owner_id', user.id).eq('namespace', binding.namespace).maybeSingle();
        if (readError) throw readError;
        if (latest) { showConflict(latest); throw new Error('Conflicto de cambios entre dispositivos.'); }
        throw new Error('La versión guardada cambió. Reintenta para evitar reemplazar datos.');
      }
      lastServerUpdatedAt = result.data.updated_at || updatedAt;
      if (revision === localRevision) {
        localDirty = false;
        binding.clearLegacy?.();
        retryDelay = 1000;
        clearTimeout(retryTimer); retryTimer = 0;
        status('Supabase: sincronizado');
      } else {
        localDirty = true;
        scheduleRetry(0);
        status('Supabase: cambios pendientes');
      }
      conflictRow = null;
    } finally {
      isPersisting = false;
      drainPendingRemote();
    }
  }

  function scheduleRetry(delay = retryDelay) {
    clearTimeout(retryTimer);
    if (!localDirty || !ready || conflictRow) return;
    retryTimer = setTimeout(() => {
      retryTimer = 0;
      persist().catch((error) => {
        console.error('No se pudo guardar; se volverá a intentar:', error);
        status('Supabase: error al guardar; reintento pendiente');
        retryDelay = Math.min(retryDelay * 2, 30000);
        scheduleRetry(retryDelay);
      });
    }, delay);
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
        const migratedAt = new Date(Math.max(Date.now(), (Date.parse(main.updated_at || '') || 0) + 1)).toISOString();
        const { data: migrated, error: updateError } = await client.from(TABLE).update({ payload, updated_at: migratedAt })
          .eq('owner_id', userId).eq('namespace', main.namespace).eq('updated_at', main.updated_at)
          .select('updated_at').maybeSingle();
        if (updateError) throw updateError;
        if (!migrated) throw new Error('Los datos cambiaron durante la migración. Vuelve a sincronizar.');
        main = { ...main, payload, updated_at: migrated.updated_at };
      } finally { vault.clear(); }
    }

    if (main) {
      const cloudState = await vault.open(main.payload, userId, main.namespace);
      // La nube ya tiene la copia autorizada: no volvemos a importar datos heredados del navegador.
      binding.setLocal(cloudState);
      binding.clearLegacy?.();
      lastServerUpdatedAt = main.updated_at || '';
      localDirty = false;
      ready = true;
      status('Supabase: sincronizado');
      return;
    }

    const payload = binding.getLocal();
    const initialAt = new Date().toISOString();
    const { data: initialRow, error: saveError } = await client.from(TABLE).insert({ owner_id: userId, namespace: binding.namespace, payload, updated_at: initialAt })
      .select('updated_at').maybeSingle();
    if (saveError) {
      const { data: latest, error: readError } = await client.from(TABLE).select('owner_id,namespace,payload,updated_at')
        .eq('owner_id', userId).eq('namespace', binding.namespace).maybeSingle();
      if (readError) throw readError;
      if (latest) { ready = true; showConflict(latest); return; }
      throw saveError;
    }
    lastServerUpdatedAt = initialRow?.updated_at || initialAt;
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
    if (!binding || !ready || !row || row.owner_id !== binding.userId || row.namespace !== binding.namespace) return;
    if (row.updated_at && lastServerUpdatedAt && row.updated_at <= lastServerUpdatedAt) return;
    if (localDirty || isPersisting || saveTimer || document.querySelector('#modal[open]')) {
      if (!pendingRemoteRow || (row.updated_at || '') > (pendingRemoteRow.updated_at || '')) pendingRemoteRow = row;
      if (localDirty && !isPersisting && !saveTimer) showConflict(row);
      return;
    }
    const userId = binding.userId;
    Promise.resolve(vault.open(row.payload, userId, row.namespace)).then((state) => {
      if (!binding || !ready || binding.userId !== userId || row.owner_id !== userId || !state || typeof state !== 'object' || !state.database || typeof state.database !== 'object') return;
      if (row.updated_at && lastServerUpdatedAt && row.updated_at <= lastServerUpdatedAt) return;
      if (localDirty) { showConflict(row); return; }
      lastServerUpdatedAt = row.updated_at || lastServerUpdatedAt;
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
        if (realtimeUserId === userId && binding?.userId === userId && change.new?.owner_id === userId && change.new?.namespace === binding?.namespace) applyRemoteRow(change.new);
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
    localRevision += 1;
    localDirty = true;
    status('Supabase: cambios pendientes');
    if (conflictRow) { showConflict(conflictRow); return; }
    clearTimeout(saveTimer);
    saveTimer = setTimeout(() => {
      saveTimer = 0;
      status('Supabase: guardando…');
      persist().catch((error) => {
        console.error('Error al guardar datos:', error);
        if (conflictRow) return;
        status('Supabase: error al guardar; reintento pendiente');
        retryDelay = Math.min(retryDelay * 2, 30000);
        scheduleRetry(retryDelay);
      });
    }, 500);
  }
  async function flush() {
    if (!localDirty) return true;
    if (conflictRow) { showConflict(conflictRow); return false; }
    clearTimeout(saveTimer); saveTimer = 0;
    try { await persist(); return !localDirty; }
    catch (error) {
      console.error('No se pudieron confirmar los cambios antes de cerrar sesión:', error);
      status('Supabase: error al guardar; reintento pendiente');
      scheduleRetry(0);
      return false;
    }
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

  async function retry() {
    if (!binding) return false;
    const { data: { user }, error } = await client.auth.getUser();
    if (error) throw error;
    if (!user) { openAuthDialog(); return false; }
    binding.userId = user.id;
    ready = false;
    status('Supabase: cargando datos…');
    await bind(binding);
    return ready;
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
  status(statusText);
  document.addEventListener('DOMContentLoaded', () => status(statusText));
  window.addEventListener('online', () => { if (localDirty && ready && !conflictRow) { retryDelay = 1000; scheduleRetry(0); } });
  window.addEventListener('beforeunload', (event) => {
    if (!localDirty || !ready) return;
    event.preventDefault();
    event.returnValue = '';
  });
  window.kenCloud = { client, bind, save, persist, flush, retry, openAuthDialog, isReady: () => ready };
})();
