'use strict';

(function () {
  const ADM_STORAGE_KEY = 'kenstore-adm-v1';
  const SESSION_KEY = 'kenstore-active-session-v1';
  try {
    localStorage.removeItem(SESSION_KEY);
    localStorage.removeItem('sb-fcwzeewlhxzuagqgvtuz-auth-token');
  } catch {}

  const PLAN_NAMES = {
    demo: 'Demo',
    diario: 'Diario',
    semanal: 'Semanal',
    mensual: 'Mensual',
    permanente: 'Permanente',
    personalizado: 'Personalizado'
  };

  function esc(v) {
    return String(v ?? '').replace(/[&<>"']/g, (c) => ({
      '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
    }[c]));
  }

  function isPermanent(acc) {
    return acc?.plan === 'permanente' || acc?.expiresAt === null;
  }

  function readAdmState() {
    return { accounts: [], settings: {} };
  }

  function readSession() {
    try {
      const raw = sessionStorage.getItem(SESSION_KEY);
      return raw ? JSON.parse(raw) : null;
    } catch {
      return null;
    }
  }

  function saveSession(acc, authUserId) {
    const payload = {
      accountId: acc.id,
      authUserId,
    };
    sessionStorage.setItem(SESSION_KEY, JSON.stringify(payload));
  }

  function clearSession() {
    try {
      sessionStorage.removeItem(SESSION_KEY);
    } catch {}
  }

  function redirectToLogin(reason = '') {
    const file = location.pathname.split('/').pop() || 'dashboard.html';
    const params = new URLSearchParams();
    if (reason) params.set('reason', reason);
    if (location.pathname === '/accesos/dashboard') {
      params.set('next', '/accesos/dashboard' + location.search);
    } else if (file && file !== 'login.html' && file !== 'index.html' && file !== 'accesos' && file !== 'accesos.html') {
      params.set('next', file + location.search);
    }
    const qs = params.toString();
    location.replace('/GESTOR%20STREAMING/login.html' + (qs ? '?' + qs : ''));
  }

  function evaluateAccount(acc) {
    if (!acc) return 'deleted';
    if (acc.suspended) return 'suspended';
    if (!isPermanent(acc) && (!Number.isFinite(acc.expiresAt) || acc.expiresAt <= Date.now())) return 'expired';
    return 'ok';
  }

  function formatDateTime(ts) {
    if (!Number.isFinite(ts)) return 'Sin fecha';
    return new Intl.DateTimeFormat('es-PE', {
      day: '2-digit', month: '2-digit', year: 'numeric',
      hour: '2-digit', minute: '2-digit', hour12: false
    }).format(new Date(ts));
  }

  function formatMoney(val, currency = 'PEN') {
    const n = Number(val) || 0;
    if (currency === 'USDT') return n.toFixed(2) + ' USDT';
    const symbols = { PEN: 'S/', USD: '$', EUR: '€', COP: '$', MXN: '$', CLP: '$', ARS: '$', BOB: 'Bs', VES: 'Bs' };
    return (symbols[currency] || currency + ' ') + n.toFixed(2);
  }

  let activeAccount = null;
  let validatedAuthUserId = '';
  let _locked = false;
  let _lockReason = '';
  let _admSettings = {};
  const cachedSession = readSession();
  if (cachedSession?.authUserId && cachedSession.accountId) activeAccount = { id: String(cachedSession.accountId) };

  function accountFromLicense(row, user) {
    return {
      id: String(row.account_id),
      authUserId: user.id,
      email: row.email,
      name: row.name,
      whatsapp: row.whatsapp,
      plan: row.plan,
      expiresAt: row.expires_at == null ? null : Number(row.expires_at),
      suspended: row.suspended === true,
      settings: row.settings || {}
    };
  }

  function validateSession(redirectOnFail = true) {
    const session = readSession();
    if (!session?.authUserId) {
      if (redirectOnFail) redirectToLogin('');
      return null;
    }
    const acc = activeAccount;
    if (!acc?.plan) return acc;
    _admSettings = acc.settings || {};
    const status = evaluateAccount(acc);

    if (status === 'deleted') {
      clearSession();
      _locked = false;
      _lockReason = 'deleted';
      if (redirectOnFail) redirectToLogin('deleted');
      return null;
    }

    activeAccount = acc;
    if (status === 'suspended' || status === 'expired') {
      _locked = true;
      _lockReason = status;
      return acc;
    }

    _locked = false;
    _lockReason = '';
    return acc;
  }

  async function loginWithCredentials(email, password) {
    const client = window.kenCloud?.client;
    if (!client) return { ok: false, reason: 'cloud-unavailable' };
    const normEmail = String(email || '').trim().toLowerCase();
    const { data: authData, error: authError } = await client.auth.signInWithPassword({ email: normEmail, password: String(password || '') });
    if (authError || !authData.user) return { ok: false, reason: 'invalid' };
    const { data: row, error: licenseError } = await client.from('kenstore_licenses').select('*').eq('user_id', authData.user.id).maybeSingle();
    if (licenseError || !row) {
      await client.auth.signOut();
      return { ok: false, reason: licenseError ? 'license-unavailable' : 'deleted' };
    }
    const acc = accountFromLicense(row, authData.user);
    validatedAuthUserId = authData.user.id;
    const status = evaluateAccount(acc);
    saveSession(acc, authData.user.id);
    activeAccount = acc;
    _admSettings = acc.settings || {};
    _locked = status !== 'ok';
    _lockReason = _locked ? status : '';
    return {
      ok: true,
      locked: status !== 'ok',
      reason: status,
      account: acc
    };
  }

  async function logout() {
    clearSession();
    try { await window.kenCloud?.client?.auth.signOut(); } catch {}
    validatedAuthUserId = '';
    location.replace('login.html');
  }

  function buildLockScreenHtml(acc, reason, settings) {
    const isSusp = reason === 'suspended';
    const planName = PLAN_NAMES[acc?.plan] || acc?.plan || 'Plan';
    const curr = settings.currency || 'PEN';
    const diario = formatMoney(settings.diarioPrice ?? 1, curr);
    const semanal = formatMoney(settings.semanalPrice ?? 3.5, curr);
    const mensual = formatMoney(settings.mensualPrice ?? 10, curr);
    const permanente = formatMoney(settings.permanentePrice ?? 50, curr);
    const rawPhone = String(settings.adminWhatsapp || '+51922055086').replace(/\D/g, '') || '51922055086';
    const waMsg = isSusp
      ? `¡Hola! Mi cuenta en StreamDesk aparece suspendida y quisiera revisarla.\nNombre: ${acc?.name || ''}\nCorreo: ${acc?.email || ''}`
      : `¡Hola! Mi plan (${planName}) en StreamDesk venció y quiero renovarlo.\nNombre: ${acc?.name || ''}\nCorreo: ${acc?.email || ''}`;
    const waUrl = `https://wa.me/${rawPhone}?text=${encodeURIComponent(waMsg)}`;

    const navLabels = ['Dashboard', 'Clientes', 'Stock', 'Servicios', 'Proveedores', 'Pagos', 'Plataforma', 'Configuración'];

    return `
      <style>
        :host {
          all: initial;
          position: fixed !important;
          inset: 0 !important;
          z-index: 2147483647 !important;
          display: block !important;
          font-family: "Inter", system-ui, -apple-system, sans-serif !important;
          color: #eef3ff !important;
        }
        * { box-sizing: border-box; }
        .backdrop-sim {
          position: fixed;
          inset: 0;
          display: flex;
          background: #eef3fb;
          filter: blur(8px) saturate(0.85);
          transform: scale(1.02);
          pointer-events: none;
          user-select: none;
        }
        .sim-rail {
          width: 222px;
          background: linear-gradient(155deg, #233c72 0%, #18274a 34%, #111d36 100%);
          padding: 24px 14px;
          display: grid;
          align-content: start;
          gap: 10px;
          flex: none;
        }
        .sim-brand {
          color: #fff;
          font-weight: 800;
          font-size: 16px;
          padding: 6px 8px 14px;
        }
        .sim-nav-item {
          padding: 10px 12px;
          border-radius: 9px;
          color: #cbd5e1;
          font-size: 13px;
          font-weight: 600;
          background: rgba(255,255,255,0.06);
        }
        .sim-nav-item.active {
          background: #3357a1;
          color: #fff;
        }
        .sim-main {
          flex: 1;
          padding: 28px;
          display: grid;
          align-content: start;
          gap: 18px;
        }
        .sim-title {
          width: 220px;
          height: 30px;
          border-radius: 8px;
          background: #cbd5e1;
        }
        .sim-stats {
          display: grid;
          grid-template-columns: repeat(4, 1fr);
          gap: 14px;
        }
        .sim-card {
          height: 92px;
          border-radius: 14px;
          background: #fff;
          border: 1px solid #dce4f0;
          padding: 16px;
          display: grid;
          gap: 10px;
        }
        .sim-bar { height: 12px; border-radius: 6px; background: #e2e8f0; width: 60%; }
        .sim-bar.big { height: 22px; width: 42%; background: #cbd5e1; }
        .sim-charts {
          display: grid;
          grid-template-columns: 1.3fr 1fr;
          gap: 14px;
        }
        .sim-panel {
          height: 240px;
          border-radius: 14px;
          background: #fff;
          border: 1px solid #dce4f0;
        }
        .scrim {
          position: fixed;
          inset: 0;
          background: rgba(9, 16, 36, 0.56);
          backdrop-filter: blur(4px);
          display: grid;
          place-items: center;
          padding: 18px;
          overflow-y: auto;
        }
        .lock-card {
          width: min(440px, 100%);
          background: #101b36;
          border: 1px solid rgba(130, 165, 235, 0.25);
          border-radius: 20px;
          padding: 26px 22px;
          box-shadow: 0 26px 80px rgba(0, 0, 0, 0.55);
          display: grid;
          gap: 14px;
          text-align: center;
        }
        .lock-icon {
          width: 56px;
          height: 56px;
          margin: 0 auto;
          border-radius: 16px;
          display: grid;
          place-items: center;
          font-size: 26px;
          background: ${isSusp ? 'rgba(244, 63, 94, 0.18)' : 'rgba(245, 158, 11, 0.18)'};
          border: 1px solid ${isSusp ? 'rgba(251, 113, 133, 0.35)' : 'rgba(251, 191, 36, 0.35)'};
        }
        .lock-badge {
          display: inline-block;
          margin: 0 auto;
          padding: 4px 12px;
          border-radius: 999px;
          font-size: 12px;
          font-weight: 700;
          background: ${isSusp ? 'rgba(244, 63, 94, 0.2)' : 'rgba(245, 158, 11, 0.2)'};
          color: ${isSusp ? '#fda4af' : '#fcd34d'};
        }
        h2 {
          margin: 0;
          font-size: 21px;
          letter-spacing: -0.02em;
          color: #fff;
        }
        p {
          margin: 0;
          font-size: 13.5px;
          line-height: 1.5;
          color: #b7c6e4;
        }
        .tariffs {
          display: grid;
          grid-template-columns: repeat(2, minmax(0, 1fr));
          gap: 7px;
          text-align: left;
        }
        .tariff {
          background: rgba(255, 255, 255, 0.06);
          border: 1px solid rgba(255, 255, 255, 0.09);
          border-radius: 10px;
          padding: 8px 10px;
          display: flex;
          justify-content: space-between;
          align-items: center;
          font-size: 12px;
        }
        .tariff strong { color: #7dd3fc; }
        .actions {
          display: grid;
          gap: 8px;
          margin-top: 2px;
        }
        a.btn-wa, button {
          font: inherit;
          font-weight: 700;
          font-size: 13.5px;
          border: 0;
          border-radius: 11px;
          padding: 11px 14px;
          cursor: pointer;
          text-decoration: none;
          display: inline-flex;
          align-items: center;
          justify-content: center;
          gap: 8px;
        }
        a.btn-wa {
          background: #16a34a;
          color: #fff;
          box-shadow: 0 8px 20px rgba(22, 163, 74, 0.35);
        }
        .btn-check {
          background: #2557d6;
          color: #fff;
        }
        .btn-logout {
          background: rgba(255, 255, 255, 0.08);
          color: #cbd5e1;
          font-size: 12.5px;
          padding: 9px 12px;
        }
        .check-msg {
          font-size: 12px;
          color: #fcd34d;
          min-height: 16px;
        }
        @media (max-width: 760px) {
          .sim-rail { display: none; }
          .sim-stats { grid-template-columns: repeat(2, 1fr); }
          .sim-charts { grid-template-columns: 1fr; }
        }
      </style>
      <div class="backdrop-sim" aria-hidden="true">
        <div class="sim-rail">
          <div class="sim-brand">StreamDesk</div>
          ${navLabels.map((lbl, i) => `<div class="sim-nav-item${i === 0 ? ' active' : ''}">${lbl}</div>`).join('')}
        </div>
        <div class="sim-main">
          <div class="sim-title"></div>
          <div class="sim-stats">
            <div class="sim-card"><div class="sim-bar"></div><div class="sim-bar big"></div></div>
            <div class="sim-card"><div class="sim-bar"></div><div class="sim-bar big"></div></div>
            <div class="sim-card"><div class="sim-bar"></div><div class="sim-bar big"></div></div>
            <div class="sim-card"><div class="sim-bar"></div><div class="sim-bar big"></div></div>
          </div>
          <div class="sim-charts">
            <div class="sim-panel"></div>
            <div class="sim-panel"></div>
          </div>
        </div>
      </div>

      <div class="scrim">
        <div class="lock-card" role="dialog" aria-modal="true" aria-labelledby="lockTitle">
          <div class="lock-icon">${isSusp ? '🔒' : '⏳'}</div>
          <span class="lock-badge">${isSusp ? 'Cuenta suspendida' : 'Plan vencido'}</span>
          <h2 id="lockTitle">${isSusp ? 'Acceso suspendido' : 'Tu plan ha vencido'}</h2>
          <p>
            Hola <strong>${esc(acc?.name || '')}</strong> (${esc(acc?.email || '')}).<br>
            ${isSusp
              ? 'Tu acceso fue pausado temporalmente por el administrador.'
              : `Tu plan <strong>${esc(planName)}</strong> venció el <strong>${esc(formatDateTime(acc?.expiresAt))}</strong>.`}
          </p>

          <div class="tariffs">
            <div class="tariff"><span>Diario (1 día)</span><strong>${esc(diario)}</strong></div>
            <div class="tariff"><span>Semanal (7d)</span><strong>${esc(semanal)}</strong></div>
            <div class="tariff"><span>Mensual (30d)</span><strong>${esc(mensual)}</strong></div>
            <div class="tariff"><span>Permanente</span><strong>${esc(permanente)}</strong></div>
          </div>

          <div class="actions">
            <a class="btn-wa" href="${esc(waUrl)}" target="_blank" rel="noopener noreferrer">💬 Renovar por WhatsApp</a>
            <button type="button" class="btn-check" id="verifyBtn">🔄 Ya renové / Verificar acceso</button>
            <button type="button" class="btn-logout" id="logoutBtn">Cerrar sesión</button>
          </div>
          <div class="check-msg" id="checkMsg"></div>
        </div>
      </div>
    `;
  }

  function installLockOverlay() {
    let host = null;
    let shadow = null;
    let restoring = false;

    const clearAppDom = () => {
      for (const sel of ['#main', '#navItems', '#mobileDock', '#modal']) {
        const el = document.querySelector(sel);
        if (el && el.innerHTML !== '') el.innerHTML = '';
      }
      if (document.documentElement) {
        document.documentElement.style.overflow = 'hidden';
      }
      if (document.body) {
        document.body.style.overflow = 'hidden';
      }
    };

    const mountHost = () => {
      if (restoring) return;
      restoring = true;
      try {
        clearAppDom();
        if (!host || !host.isConnected) {
          host = document.createElement('div');
          host.id = 'ken-lock-guard';
          host.setAttribute('style', 'position:fixed!important;inset:0!important;z-index:2147483647!important;display:block!important;visibility:visible!important;opacity:1!important;pointer-events:auto!important;');
          if (typeof host.attachShadow === 'function') {
            shadow = host.attachShadow({ mode: 'closed' });
          } else {
            shadow = host;
          }
          shadow.innerHTML = buildLockScreenHtml(activeAccount, _lockReason, _admSettings);
          const verifyBtn = shadow.querySelector('#verifyBtn');
          const logoutBtn = shadow.querySelector('#logoutBtn');
          const checkMsg = shadow.querySelector('#checkMsg');
          if (verifyBtn) {
            verifyBtn.addEventListener('click', () => {
              const prevLocked = _locked;
              const acc = validateSession(true);
              if (acc && !_locked) {
                location.reload();
              } else if (prevLocked && checkMsg) {
                checkMsg.textContent = _lockReason === 'suspended'
                  ? 'La cuenta sigue suspendida. Escribe al administrador.'
                  : 'El plan sigue vencido. Aún no se refleja la renovación.';
              }
            });
          }
          if (logoutBtn) {
            logoutBtn.addEventListener('click', logout);
          }
          document.body.appendChild(host);
        } else {
          // Restore tampered inline attributes
          const expected = 'position:fixed!important;inset:0!important;z-index:2147483647!important;display:block!important;visibility:visible!important;opacity:1!important;pointer-events:auto!important;';
          if (host.getAttribute('style') !== expected) host.setAttribute('style', expected);
          if (host.hidden) host.hidden = false;
        }
      } finally {
        restoring = false;
      }
    };

    mountHost();

    if (typeof MutationObserver === 'function' && document.body) {
      const obs = new MutationObserver(() => {
        if (!_locked) return;
        mountHost();
      });
      obs.observe(document.body, { childList: true, subtree: true, attributes: true });
    }

    setInterval(() => {
      if (!_locked) return;
      const before = _locked;
      const acc = validateSession(true);
      if (acc && before && !_locked) {
        location.reload();
        return;
      }
      mountHost();
    }, 500);

    window.addEventListener('storage', (ev) => {
      if (ev.key === ADM_STORAGE_KEY || ev.key === SESSION_KEY) {
        const acc = validateSession(true);
        if (acc && !_locked) location.reload();
      }
    });
  }

  const isLoginPage = /(^|\/)(?:login\.html|accesos(?:\.html)?)$/i.test(location.pathname);
  let readiness = Promise.resolve(activeAccount);

  async function refreshSessionFromCloud() {
    const session = readSession();
    const client = window.kenCloud?.client;
    if (!client) {
      if (!isLoginPage) redirectToLogin('cloud-unavailable');
      return null;
    }
    const { data: authData, error: authError } = await client.auth.getUser();
    if (authError) {
      console.warn('No se pudo validar la sesión con Supabase.');
      validatedAuthUserId = '';
      activeAccount = null;
      if (!isLoginPage) redirectToLogin('');
      return null;
    }
    if (!authData.user || (session?.authUserId && authData.user.id !== session.authUserId)) {
      validatedAuthUserId = '';
      clearSession();
      activeAccount = null;
      if (!isLoginPage) redirectToLogin('');
      return null;
    }
    const { data: row, error } = await client.from('kenstore_licenses').select('*').eq('user_id', authData.user.id).maybeSingle();
    if (error) {
      console.warn('No se pudo validar la licencia con Supabase.');
      return activeAccount;
    }
    if (!row) {
      validatedAuthUserId = '';
      clearSession();
      await client.auth.signOut();
      if (!isLoginPage) redirectToLogin('deleted');
      return null;
    }

    const wasLocked = _locked;
    validatedAuthUserId = authData.user.id;
    activeAccount = accountFromLicense(row, authData.user);
    _admSettings = activeAccount.settings || {};
    const status = evaluateAccount(activeAccount);
    _locked = status !== 'ok';
    _lockReason = _locked ? status : '';
    saveSession(activeAccount, authData.user.id);
    if (_locked && !wasLocked && !isLoginPage) installLockOverlay();
    if (!_locked && wasLocked && !isLoginPage) location.reload();
    return activeAccount;
  }

  if (!isLoginPage) {
    readiness = refreshSessionFromCloud();
    setInterval(() => { refreshSessionFromCloud().catch((error) => console.warn('No se pudo actualizar la licencia.', error)); }, 60000);
    const acc = activeAccount;
    if (acc && _locked) {
      if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', installLockOverlay, { capture: true });
      } else {
        installLockOverlay();
      }
    } else if (acc) {
      setInterval(() => {
        const prevLocked = _locked;
        const nextAcc = validateSession(true);
        if (nextAcc && !prevLocked && _locked) location.reload();
      }, 5000);
      window.addEventListener('storage', (ev) => {
        if (ev.key === ADM_STORAGE_KEY || ev.key === SESSION_KEY) {
          const prevLocked = _locked;
          const nextAcc = validateSession(true);
          if (nextAcc && !prevLocked && _locked) location.reload();
        }
      });
      document.addEventListener('visibilitychange', () => {
        if (!document.hidden) {
          const prevLocked = _locked;
          const nextAcc = validateSession(true);
          if (nextAcc && !prevLocked && _locked) location.reload();
        }
      });
    }
  }

  const api = Object.freeze({
    get user() { return activeAccount; },
    get validatedAuthUserId() { return validatedAuthUserId; },
    get ready() { return readiness; },
    get isLocked() { return _locked; },
    get lockReason() { return _lockReason; },
    planLabel: (plan) => PLAN_NAMES[plan] || plan || 'Plan',
    readAdmState,
    loginWithCredentials,
    validateSession,
    logout
  });

  Object.defineProperty(window, 'kenAuth', {
    value: api,
    writable: false,
    configurable: false
  });
})();
