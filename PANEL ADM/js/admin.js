'use strict';

const STORAGE_KEY = 'kenstore-adm-v1';
const HOUR = 3600000;
const DAY = 86400000;

const $ = (sel) => document.querySelector(sel);
const esc = (v) => String(v ?? '').replace(/[&<>"']/g, (c) => ({
  '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
}[c]));
const uid = () => globalThis.crypto?.randomUUID?.() || (Date.now().toString(36) + Math.random().toString(36).slice(2, 8));
const norm = (v) => String(v ?? '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().trim();

const PLAN_LABELS = {
  demo: 'Demo',
  diario: 'Diario',
  semanal: 'Semanal',
  mensual: 'Mensual',
  permanente: 'Permanente',
  personalizado: 'Personalizado'
};

const CURRENCIES = ['PEN', 'USD', 'COP', 'MXN', 'CLP', 'ARS', 'BOB', 'VES', 'EUR', 'USDT'];

const DEFAULT_TEMPLATES = {
  welcome:
`¡Hola {nombre}! Bienvenido(a) a *{marca}* 🚀

Aquí tienes tus accesos al sistema:
🔗 *Acceso:* {url}
📧 *Correo:* {correo}
🔑 *Contraseña:* {password}
📦 *Plan:* {plan}
⏳ *Vence:* {vence}

Si necesitas ayuda para ingresar, escríbenos por aquí.`,
  reminder:
`¡Hola {nombre}! Te recordamos desde *{marca}* que tu acceso ({plan}) con el correo *{correo}* vence el *{vence}*.

¿Deseas renovar tu plan para seguir usando el sistema sin cortes?`,
  expired:
`¡Hola {nombre}! Tu plan ({plan}) en *{marca}* venció el *{vence}*.

Escríbenos para renovarlo (Diario, Semanal o Mensual) y reactivar tu cuenta al instante.`
};

const DEFAULT_SETTINGS = {
  settingsVersion: 2,
  brand: 'StreamDesk',
  accessUrl: 'https://tu-dominio.com/dashboard.html',
  adminWhatsapp: '+51922055086',
  countryCode: '+51',
  currency: 'PEN',
  demoHours: 24,
  diarioPrice: 1,
  semanalPrice: 3.5,
  mensualPrice: 10,
  permanentePrice: 50,
  warningHours: 24,
  theme: 'light',
  privacy: false,
  templates: { ...DEFAULT_TEMPLATES }
};

function defaultState() {
  return {
    accounts: [],
    payments: [],
    settings: structuredClone(DEFAULT_SETTINGS)
  };
}

function normalizeState(parsed) {
  try {
    if (!parsed || typeof parsed !== 'object') return defaultState();
    const storedSettings = parsed.settings || {};
    const safeSettings = { ...storedSettings };
    delete safeSettings.supabaseUrl;
    delete safeSettings.supabaseKey;
    const migratedPrices = !storedSettings.settingsVersion || storedSettings.settingsVersion < 2
      ? {
          settingsVersion: 2,
          diarioPrice: 1,
          semanalPrice: 3.5,
          mensualPrice: 10,
          permanentePrice: 50
        }
      : {};
    return {
      accounts: Array.isArray(parsed.accounts) ? parsed.accounts : [],
      payments: Array.isArray(parsed.payments) ? parsed.payments : [],
      settings: {
        ...DEFAULT_SETTINGS,
        ...safeSettings,
        ...migratedPrices,
        templates: { ...DEFAULT_TEMPLATES, ...(storedSettings.templates || {}) }
      }
    };
  } catch {
    return defaultState();
  }
}

// The browser copy is read only as a one-time migration source. Supabase is the persistent store.
let invalidLegacyState = null;
function loadState() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return defaultState();
    try { return normalizeState(JSON.parse(raw)); }
    catch { invalidLegacyState = raw; return defaultState(); }
  } catch {
    return defaultState();
  }
}

let state = loadState();
let currentTab = 'resumen';
let statusFilter = 'all';
let planFilter = 'all';
let searchTerm = '';
let revealedPasswords = new Set();
let toastTimer = null;

function saveState(refresh = true) {
  window.kenCloud?.save();
  if (refresh) render();
}

function notify(msg) {
  const el = $('#toast');
  if (!el) return;
  clearTimeout(toastTimer);
  el.textContent = msg;
  el.hidden = false;
  toastTimer = setTimeout(() => { el.hidden = true; }, 3400);
}

function money(amount, curr = state.settings.currency) {
  const n = Number(amount) || 0;
  if (curr === 'USDT') return n.toFixed(2) + ' USDT';
  const symbols = { PEN: 'S/', USD: '$', EUR: '€', COP: '$', MXN: '$', CLP: '$', ARS: '$', BOB: 'Bs', VES: 'Bs' };
  return (symbols[curr] || curr + ' ') + n.toFixed(2);
}

function formatDateTime(ts) {
  if (!Number.isFinite(ts)) return 'Sin fecha';
  return new Intl.DateTimeFormat('es-PE', {
    day: '2-digit', month: '2-digit', year: 'numeric',
    hour: '2-digit', minute: '2-digit', hour12: false
  }).format(new Date(ts));
}

function normalizePhone(input) {
  const raw = String(input || '').trim();
  if (!raw) return '';
  const digits = raw.replace(/\D/g, '');
  if (!digits) return '';
  if (raw.startsWith('+')) return '+' + digits;
  const cc = state.settings.countryCode.replace(/\D/g, '') || '51';
  if (digits.length === 9 && cc === '51') return '+51' + digits;
  return '+' + digits;
}

function generatePassword(length = 10) {
  const upper = 'ABCDEFGHJKLMNPQRSTUVWXYZ';
  const lower = 'abcdefghijkmnpqrstuvwxyz';
  const nums = '23456789';
  const syms = '@#$%*';
  const all = upper + lower + nums + syms;
  const pick = (pool) => pool[Math.floor(Math.random() * pool.length)];
  const chars = [pick(upper), pick(lower), pick(nums), pick(syms)];
  while (chars.length < length) chars.push(pick(all));
  return chars.sort(() => Math.random() - 0.5).join('');
}

function isPermanentAccount(acc) {
  return acc?.plan === 'permanente' || acc?.expiresAt === null;
}

function accountStatus(acc, now = Date.now()) {
  if (acc.suspended) return { key: 'suspended', label: 'Suspendida', badge: 'badge-suspended' };
  if (isPermanentAccount(acc)) return { key: 'active', label: 'Permanente', badge: 'badge-ok' };
  const diff = acc.expiresAt - now;
  if (diff <= 0) return { key: 'expired', label: 'Vencida', badge: 'badge-bad' };
  const warnMs = (Number(state.settings.warningHours) || 24) * HOUR;
  if (diff <= warnMs) return { key: 'expiring', label: 'Por vencer', badge: 'badge-warn' };
  if (acc.plan === 'demo') return { key: 'demo', label: 'Demo activo', badge: 'badge-demo' };
  return { key: 'active', label: 'Activa', badge: 'badge-ok' };
}

function formatRemaining(expiresAt, now = Date.now()) {
  const ms = expiresAt - now;
  if (ms <= 0) {
    const agoH = Math.floor(Math.abs(ms) / HOUR);
    if (agoH < 24) return 'Venció hace ' + agoH + 'h';
    return 'Venció hace ' + Math.floor(agoH / 24) + 'd';
  }
  const totalSec = Math.floor(ms / 1000);
  const d = Math.floor(totalSec / 86400);
  const h = Math.floor((totalSec % 86400) / 3600);
  const m = Math.floor((totalSec % 3600) / 60);
  const s = totalSec % 60;
  if (d > 0) return `${d}d ${String(h).padStart(2, '0')}h ${String(m).padStart(2, '0')}m`;
  return `${String(h).padStart(2, '0')}h ${String(m).padStart(2, '0')}m ${String(s).padStart(2, '0')}s`;
}

function maskText(value, keep = 2) {
  if (!state.settings.privacy) return value;
  const s = String(value || '');
  if (!s) return '';
  if (s.length <= keep) return '•••';
  return s.slice(0, keep) + '••••••';
}

function resolvedAccessUrl() {
  const raw = String(state.settings.accessUrl || '').trim();
  if (raw && raw !== 'https://tu-dominio.com/dashboard.html') return raw;
  try {
    return new URL('../GESTOR%20STREAMING/login.html', location.href).href;
  } catch {
    return 'http://localhost:8096/GESTOR%20STREAMING/login.html';
  }
}

function fillTemplate(key, acc) {
  const tpl = state.settings.templates[key] || DEFAULT_TEMPLATES[key];
  const map = {
    nombre: acc.name,
    correo: acc.email,
    password: acc.password,
    plan: PLAN_LABELS[acc.plan] || acc.plan,
    vence: isPermanentAccount(acc) ? 'Sin vencimiento (Permanente)' : formatDateTime(acc.expiresAt),
    url: resolvedAccessUrl(),
    marca: state.settings.brand
  };
  return tpl.replace(/\{(\w+)\}/g, (_, k) => map[k] ?? '');
}

function openWhatsApp(acc, templateKey = 'welcome') {
  const phone = normalizePhone(acc.whatsapp).replace(/\D/g, '');
  if (!phone) {
    notify('Esta cuenta no tiene un número de WhatsApp válido.');
    return;
  }
  const text = fillTemplate(templateKey, acc);
  window.open('https://wa.me/' + phone + '?text=' + encodeURIComponent(text), '_blank', 'noopener,noreferrer');
}

async function copyText(text, label = 'Copiado') {
  try {
    if (navigator.clipboard?.writeText) {
      await navigator.clipboard.writeText(text);
    } else {
      const ta = document.createElement('textarea');
      ta.value = text;
      document.body.appendChild(ta);
      ta.select();
      document.execCommand('copy');
      ta.remove();
    }
    notify(label + ' al portapapeles.');
  } catch {
    notify('No se pudo copiar automáticamente.');
  }
}

function planDefaults(plan) {
  const s = state.settings;
  if (plan === 'demo') return { hours: Number(s.demoHours) || 24, price: 0, permanent: false };
  if (plan === 'diario') return { hours: 24, price: Number(s.diarioPrice) || 1, permanent: false };
  if (plan === 'semanal') return { hours: 7 * 24, price: Number(s.semanalPrice) || 3.5, permanent: false };
  if (plan === 'mensual') return { hours: 30 * 24, price: Number(s.mensualPrice) || 10, permanent: false };
  if (plan === 'permanente') return { hours: 0, price: Number(s.permanentePrice) || 50, permanent: true };
  return { hours: 15 * 24, price: 0, permanent: false };
}

function checkDuplicateHints(email, whatsapp, excludeId = null) {
  const eNorm = norm(email);
  const wDigits = String(whatsapp || '').replace(/\D/g, '');
  const matches = state.accounts.filter((a) => {
    if (a.id === excludeId) return false;
    const sameEmail = eNorm && norm(a.email) === eNorm;
    const samePhone = wDigits && a.whatsapp.replace(/\D/g, '') === wDigits;
    return sameEmail || samePhone;
  });
  return matches;
}

function computeStats() {
  const now = Date.now();
  const monthKey = new Date(now).toISOString().slice(0, 7);
  let activePaid = 0;
  let demosActive = 0;
  let expiring = 0;
  let expired = 0;
  let suspended = 0;

  for (const acc of state.accounts) {
    const st = accountStatus(acc, now).key;
    if (st === 'suspended') suspended++;
    else if (st === 'expired') expired++;
    else if (st === 'expiring') {
      expiring++;
      if (acc.plan === 'demo') demosActive++;
      else activePaid++;
    } else if (st === 'demo') demosActive++;
    else activePaid++;
  }

  const monthIncome = state.payments
    .filter((p) => new Date(p.date).toISOString().slice(0, 7) === monthKey)
    .reduce((sum, p) => sum + (Number(p.amount) || 0), 0);

  return {
    total: state.accounts.length,
    activePaid,
    demosActive,
    expiring,
    expired,
    suspended,
    monthIncome
  };
}

function renderLicenseCard(acc) {
  const now = Date.now();
  const st = accountStatus(acc, now);
  const initials = (acc.name || 'US').trim().split(/\s+/).slice(0, 2).map((w) => w[0]).join('').toUpperCase();
  const isRevealed = revealedPasswords.has(acc.id) && !state.settings.privacy;
  const shownPass = isRevealed ? acc.password : '••••••••••';
  const shownEmail = maskText(acc.email, 3);
  const shownPhone = maskText(acc.whatsapp, 4);
  const planBadge = acc.plan === 'demo' ? 'badge-demo' : 'badge-plan';
  const tplKey = st.key === 'expired' ? 'expired' : st.key === 'expiring' ? 'reminder' : 'welcome';

  return `
    <article class="card license-card" data-id="${esc(acc.id)}">
      <div class="license-head">
        <div class="license-user">
          <div class="avatar">${esc(initials)}</div>
          <div class="license-title">
            <h3 title="${esc(acc.name)}">${esc(maskText(acc.name, 3))}</h3>
            <small>${esc(shownPhone || 'Sin WhatsApp')} · ${acc.devices || 1} disp.</small>
          </div>
        </div>
        <div class="badges">
          <span class="badge ${planBadge}">${esc(PLAN_LABELS[acc.plan] || acc.plan)}</span>
          <span class="badge ${st.badge}">${esc(st.label)}</span>
        </div>
      </div>

      <div class="countdown-box">
        <span>${isPermanentAccount(acc) ? 'Vigencia: <strong>Sin vencimiento</strong>' : 'Vence: <strong>' + esc(formatDateTime(acc.expiresAt)) + '</strong>'}</span>
        <span class="countdown-time" ${isPermanentAccount(acc) ? 'data-permanent="1"' : 'data-countdown="' + acc.expiresAt + '"'} data-suspended="${acc.suspended ? '1' : '0'}">
          ${acc.suspended ? 'Suspendida' : isPermanentAccount(acc) ? 'Ilimitado' : esc(formatRemaining(acc.expiresAt, now))}
        </span>
      </div>

      <div class="cred-list">
        <div class="cred-row">
          <span class="cred-label">Correo</span>
          <span class="cred-val" title="${esc(shownEmail)}">${esc(shownEmail)}</span>
          <div class="cred-actions">
            <button type="button" class="icon-btn ghost" data-action="copy" data-value="${esc(acc.email)}" title="Copiar correo">📋</button>
          </div>
        </div>
        <div class="cred-row">
          <span class="cred-label">Clave</span>
          <span class="cred-val">${esc(shownPass)}</span>
          <div class="cred-actions">
            <button type="button" class="icon-btn ghost" data-action="togglePass" data-id="${esc(acc.id)}" title="${isRevealed ? 'Ocultar' : 'Mostrar'} clave">${isRevealed ? '🙈' : '👁️'}</button>
            <button type="button" class="icon-btn ghost" data-action="copy" data-value="${esc(acc.password)}" title="Copiar clave">📋</button>
          </div>
        </div>
      </div>

      <div class="license-meta">
        <span>Creada: ${esc(formatDateTime(acc.createdAt))}</span>
        <strong>${acc.price > 0 ? esc(money(acc.price)) : 'Gratis / Demo'}</strong>
      </div>

      ${acc.notes ? `<p class="license-note">${esc(acc.notes)}</p>` : ''}

      <div class="license-actions">
        <button type="button" class="whatsapp btn-wa-main" data-action="sendWhatsapp" data-id="${esc(acc.id)}" data-extra="${tplKey}">
          💬 <span class="label-desktop">${tplKey === 'welcome' ? 'Enviar accesos por WhatsApp' : tplKey === 'reminder' ? 'Recordar vencimiento' : 'Cobrar por WhatsApp'}</span><span class="label-mobile">${tplKey === 'welcome' ? 'WhatsApp' : tplKey === 'reminder' ? 'Recordar' : 'Cobrar'}</span>
        </button>
        <button type="button" class="primary btn-renew-main" data-action="renewAccount" data-id="${esc(acc.id)}">
          ${acc.plan === 'demo' ? '⚡ Plan' : '🔄 Renovar'}
        </button>
        <div class="license-actions-sub">
          <button type="button" data-action="copyCreds" data-id="${esc(acc.id)}">📋 <span class="label-desktop">Copiar todo</span><span class="label-mobile">Copiar</span></button>
          <button type="button" class="ghost" data-action="editAccount" data-id="${esc(acc.id)}">✏️ Editar</button>
          <button type="button" class="${acc.suspended ? '' : 'danger'}" data-action="toggleSuspend" data-id="${esc(acc.id)}">
            ${acc.suspended ? '✅ Activar' : '⏸️ Pausar'}
          </button>
          <button type="button" class="danger btn-del-acct" data-action="deleteAccount" data-id="${esc(acc.id)}" title="Eliminar cuenta" aria-label="Eliminar cuenta">🗑️ <span class="label-desktop">Eliminar cuenta</span></button>
        </div>
      </div>
    </article>
  `;
}

function renderSummaryPage() {
  const s = computeStats();
  const now = Date.now();
  const urgent = state.accounts
    .filter((a) => !a.suspended && (accountStatus(a, now).key === 'expiring' || accountStatus(a, now).key === 'expired'))
    .sort((a, b) => a.expiresAt - b.expiresAt)
    .slice(0, 6);

  const recentDemos = state.accounts
    .filter((a) => a.plan === 'demo' && !a.suspended)
    .sort((a, b) => b.createdAt - a.createdAt)
    .slice(0, 6);

  return `
    <div class="page-header">
      <div>
        <h1><span class="label-desktop">Panel Administrativo</span><span class="label-mobile">Resumen</span></h1>
        <p>Genera accesos, controla demos y administra planes Diario, Semanal, Mensual y Permanente.</p>
      </div>
      <div class="header-actions">
        <button type="button" data-action="newAccount" data-extra="demo">⚡ <span class="label-desktop">Crear </span>Demo</button>
        <button type="button" class="primary" data-action="newAccount" data-extra="mensual">+ <span class="label-desktop">Nueva </span>Cuenta</button>
      </div>
    </div>

    <section class="stats-grid">
      <div class="stat-card" style="--stat-accent:#2359d6">
        <small>Total cuentas</small>
        <div class="stat-num">${s.total}</div>
        <div class="stat-sub">${s.suspended} suspendidas</div>
      </div>
      <div class="stat-card" style="--stat-accent:#12805c">
        <small>Activas</small>
        <div class="stat-num">${s.activePaid}</div>
        <div class="stat-sub">Diario / Semanal / Mensual / Perm.</div>
      </div>
      <div class="stat-card" style="--stat-accent:#6d28d9">
        <small>Demos</small>
        <div class="stat-num">${s.demosActive}</div>
        <div class="stat-sub">Pruebas vigentes</div>
      </div>
      <div class="stat-card" style="--stat-accent:#d97706">
        <small>Por vencer</small>
        <div class="stat-num">${s.expiring}</div>
        <div class="stat-sub">Dentro de ${state.settings.warningHours}h</div>
      </div>
      <div class="stat-card" style="--stat-accent:#dc2626">
        <small>Vencidas</small>
        <div class="stat-num">${s.expired}</div>
        <div class="stat-sub">Requieren renovación</div>
      </div>
      <div class="stat-card" style="--stat-accent:#0891b2">
        <small>Ingresos mes</small>
        <div class="stat-num">${esc(money(s.monthIncome))}</div>
        <div class="stat-sub">Licencias cobradas</div>
      </div>
    </section>

    <div class="dash-split">
      <article class="card">
        <div class="license-head">
          <div>
            <h2 style="margin:0;font-size:17px">Por vencer o vencidas</h2>
            <small class="label-desktop" style="color:var(--muted)">Clientes prioritarios para contactar hoy</small>
          </div>
          <button type="button" class="ghost" data-action="goTab" data-id="cuentas">Ver todas</button>
        </div>
        <div class="mini-list">
          ${urgent.length ? urgent.map((acc) => {
            const st = accountStatus(acc, now);
            return `
              <div class="mini-row">
                <div class="mini-row-info">
                  <strong>${esc(acc.name)} · <span class="badge ${st.badge}">${esc(st.label)}</span></strong>
                  <small>${esc(acc.email)} · ${esc(PLAN_LABELS[acc.plan])} · ${esc(formatRemaining(acc.expiresAt, now))}</small>
                </div>
                <div class="cred-actions">
                  <button type="button" class="whatsapp" data-action="sendWhatsapp" data-id="${esc(acc.id)}" data-extra="${st.key === 'expired' ? 'expired' : 'reminder'}">💬</button>
                  <button type="button" class="primary" data-action="renewAccount" data-id="${esc(acc.id)}">Renovar</button>
                </div>
              </div>
            `;
          }).join('') : '<p style="margin:0;color:var(--muted);font-size:12.5px">Sin cuentas por vencer o vencidas.</p>'}
        </div>
      </article>

      <article class="card">
        <div class="license-head">
          <div>
            <h2 style="margin:0;font-size:17px">Últimas cuentas Demo</h2>
            <small class="label-desktop" style="color:var(--muted)">Convierte pruebas gratuitas en planes pagos</small>
          </div>
          <button type="button" data-action="newAccount" data-extra="demo">+ Demo</button>
        </div>
        <div class="mini-list">
          ${recentDemos.length ? recentDemos.map((acc) => `
            <div class="mini-row">
              <div class="mini-row-info">
                <strong>${esc(acc.name)}</strong>
                <small>${esc(acc.whatsapp || acc.email)} · ${esc(formatRemaining(acc.expiresAt, now))}</small>
              </div>
              <button type="button" class="primary" data-action="renewAccount" data-id="${esc(acc.id)}">⚡ Activar Plan</button>
            </div>
          `).join('') : '<p style="margin:0;color:var(--muted);font-size:12.5px">Aún no has creado cuentas Demo.</p>'}
        </div>
      </article>
    </div>
  `;
}

function filteredAccounts() {
  const now = Date.now();
  const q = norm(searchTerm);
  return state.accounts
    .filter((acc) => {
      const st = accountStatus(acc, now).key;
      if (statusFilter !== 'all') {
        if (statusFilter === 'active' && !(st === 'active' || st === 'demo')) return false;
        if (statusFilter !== 'active' && st !== statusFilter) return false;
      }
      if (planFilter !== 'all' && acc.plan !== planFilter) return false;
      if (!q) return true;
      return [acc.name, acc.email, acc.whatsapp, acc.notes, PLAN_LABELS[acc.plan]].some((f) => norm(f).includes(q));
    })
    .sort((a, b) => (a.expiresAt ?? Infinity) - (b.expiresAt ?? Infinity));
}

function renderAccountsGrid() {
  const list = filteredAccounts();
  if (!list.length) {
    return `
      <div class="empty-state">
        <strong>No hay cuentas que coincidan con el filtro actual</strong>
        <small>Crea una cuenta nueva, genera una Demo o limpia la búsqueda.</small>
        <div class="header-actions">
          <button type="button" data-action="newAccount" data-extra="demo">⚡ Crear Demo</button>
          <button type="button" class="primary" data-action="newAccount" data-extra="mensual">+ Nueva Cuenta</button>
        </div>
      </div>
    `;
  }
  return `<div class="cards-grid">${list.map(renderLicenseCard).join('')}</div>`;
}

function renderAccountsPage() {
  const now = Date.now();
  const counts = {
    all: state.accounts.length,
    active: state.accounts.filter((a) => ['active', 'demo'].includes(accountStatus(a, now).key)).length,
    demo: state.accounts.filter((a) => a.plan === 'demo').length,
    expiring: state.accounts.filter((a) => accountStatus(a, now).key === 'expiring').length,
    expired: state.accounts.filter((a) => accountStatus(a, now).key === 'expired').length,
    suspended: state.accounts.filter((a) => a.suspended).length
  };

  const statusBtns = [
    ['all', `Todas (${counts.all})`],
    ['active', `Vigentes (${counts.active})`],
    ['demo', `Demos (${counts.demo})`],
    ['expiring', `Por vencer (${counts.expiring})`],
    ['expired', `Vencidas (${counts.expired})`],
    ['suspended', `Suspendidas (${counts.suspended})`]
  ];

  return `
    <div class="page-header">
      <div>
        <h1><span class="label-desktop">Cuentas y Licencias</span><span class="label-mobile">Cuentas</span></h1>
        <p>Crea accesos con correo, contraseña, WhatsApp y nombre; gestiona renovaciones y bloqueos.</p>
      </div>
      <div class="header-actions">
        <button type="button" data-action="newAccount" data-extra="demo">⚡ <span class="label-desktop">Crear </span>Demo</button>
        <button type="button" class="primary" data-action="newAccount" data-extra="mensual">+ <span class="label-desktop">Nueva </span>Cuenta</button>
      </div>
    </div>

    <div class="toolbar-card">
      <div class="toolbar-row">
        <div class="search-wrap">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="11" cy="11" r="7"/><path d="m21 21-4.3-4.3"/></svg>
          <input id="accountsSearch" type="search" value="${esc(searchTerm)}" placeholder="Buscar cliente, correo o WhatsApp...">
        </div>
        <select id="planFilterSelect" class="plan-select" aria-label="Filtrar por plan">
          <option value="all"${planFilter === 'all' ? ' selected' : ''}>Todos los planes</option>
          ${Object.entries(PLAN_LABELS).map(([k, label]) => `<option value="${k}"${planFilter === k ? ' selected' : ''}>${label}</option>`).join('')}
        </select>
      </div>
      <div class="filter-pills">
        ${statusBtns.map(([k, label]) => `
          <button type="button" class="filter-pill ${statusFilter === k ? 'active' : ''}" data-action="setStatusFilter" data-id="${k}">${esc(label)}</button>
        `).join('')}
      </div>
    </div>

    <div id="accountsResults">${renderAccountsGrid()}</div>
  `;
}

function renderPaymentsPage() {
  const list = [...state.payments].sort((a, b) => b.date - a.date);
  const total = list.reduce((sum, p) => sum + (Number(p.amount) || 0), 0);

  return `
    <div class="page-header">
      <div>
        <h1><span class="label-desktop">Ingresos por Licencias</span><span class="label-mobile">Ingresos</span></h1>
        <p>Historial de altas pagas y renovaciones Diario, Semanal, Mensual y Permanente.</p>
      </div>
      <div class="header-actions">
        <span class="badge badge-ok" style="font-size:12.5px;padding:5px 10px"><span class="label-desktop">Total acumulado: </span>${esc(money(total))}</span>
      </div>
    </div>

    <article class="card">
      ${list.length ? `
        <div class="table-wrap">
          <table class="payments-table">
            <thead>
              <tr>
                <th>Fecha</th>
                <th>Cliente</th>
                <th>Correo</th>
                <th>Plan</th>
                <th>Duración</th>
                <th>Monto</th>
              </tr>
            </thead>
            <tbody>
              ${list.map((p) => `
                <tr>
                  <td class="td-date">${esc(formatDateTime(p.date))}</td>
                  <td class="td-name"><strong>${esc(p.name)}</strong></td>
                  <td class="td-email">${esc(maskText(p.email, 3))}</td>
                  <td class="td-plan"><span class="badge badge-plan">${esc(PLAN_LABELS[p.plan] || p.plan)}</span></td>
                  <td class="td-dur">${esc(p.durationLabel || '-')}</td>
                  <td class="td-amount"><strong>${esc(money(p.amount, p.currency))}</strong></td>
                </tr>
              `).join('')}
            </tbody>
          </table>
        </div>
      ` : '<p style="margin:0;color:var(--muted)">Aún no hay cobros registrados. Se registran automáticamente al crear o renovar planes pagos.</p>'}
    </article>
  `;
}

function renderSettingsPage() {
  const s = state.settings;
  return `
    <div class="page-header">
      <div>
        <h1><span class="label-desktop">Planes y Configuración</span><span class="label-mobile">Ajustes</span></h1>
        <p>Define precios por defecto, plantillas de WhatsApp, respaldos y conexión nube.</p>
      </div>
      <div class="header-actions">
        <button type="button" data-action="loadDemo"><span class="label-desktop">Cargar datos de prueba</span><span class="label-mobile">Demo</span></button>
        <button type="button" data-action="exportBackup"><span class="label-desktop">Exportar JSON</span><span class="label-mobile">Exportar</span></button>
        <button type="button" data-action="importBackup"><span class="label-desktop">Importar JSON</span><span class="label-mobile">Importar</span></button>
      </div>
    </div>

    <form id="settingsForm" class="settings-grid">
      <details class="card settings-card" open>
        <summary>Planes y Tarifas por defecto</summary>
        <div class="settings-body">
          <div class="fields fields-compact">
            <label class="field">Demo (horas)
              <input type="number" name="demoHours" min="1" max="720" value="${esc(s.demoHours)}" required>
            </label>
            <label class="field">Moneda
              <select name="currency">
                ${CURRENCIES.map((c) => `<option value="${c}"${c === s.currency ? ' selected' : ''}>${c}</option>`).join('')}
              </select>
            </label>
            <label class="field">Diario (1 día)
              <input type="number" name="diarioPrice" min="0" step="0.01" value="${esc(s.diarioPrice)}" required>
            </label>
            <label class="field">Semanal (7 días)
              <input type="number" name="semanalPrice" min="0" step="0.01" value="${esc(s.semanalPrice)}" required>
            </label>
            <label class="field">Mensual (30 días)
              <input type="number" name="mensualPrice" min="0" step="0.01" value="${esc(s.mensualPrice)}" required>
            </label>
            <label class="field">Permanente
              <input type="number" name="permanentePrice" min="0" step="0.01" value="${esc(s.permanentePrice ?? 50)}" required>
            </label>
            <label class="field">Aviso (horas)
              <input type="number" name="warningHours" min="1" max="720" value="${esc(s.warningHours)}" required>
            </label>
            <label class="field">Marca
              <input type="text" name="brand" value="${esc(s.brand)}" maxlength="60" required>
            </label>
            <label class="field">País WhatsApp
              <input type="text" name="countryCode" value="${esc(s.countryCode)}" maxlength="5" required>
            </label>
            <label class="field wide">Tu WhatsApp (botón Renovar del cliente)
              <input type="tel" name="adminWhatsapp" value="${esc(s.adminWhatsapp || '+51922055086')}" placeholder="+51999888777" required>
            </label>
            <label class="field wide">URL de acceso (Gestor Streaming)
              <input type="text" name="accessUrl" value="${esc(s.accessUrl)}" placeholder="https://tu-sitio.com/login.html">
            </label>
          </div>
          <button type="submit" class="primary">Guardar configuración</button>
        </div>
      </details>

      <details class="card settings-card">
        <summary>Plantillas de WhatsApp</summary>
        <div class="settings-body">
          <small style="color:var(--muted)">Variables: <code>{nombre}</code>, <code>{correo}</code>, <code>{password}</code>, <code>{plan}</code>, <code>{vence}</code>, <code>{url}</code>, <code>{marca}</code></small>
          <label class="field">Bienvenida / accesos
            <textarea name="tplWelcome" rows="4" required>${esc(s.templates.welcome)}</textarea>
          </label>
          <label class="field">Recordatorio (Por vencer)
            <textarea name="tplReminder" rows="3" required>${esc(s.templates.reminder)}</textarea>
          </label>
          <label class="field">Plan vencido
            <textarea name="tplExpired" rows="3" required>${esc(s.templates.expired)}</textarea>
          </label>
          <button type="submit" class="primary">Guardar plantillas</button>
        </div>
      </details>

      <details class="card settings-card">
        <summary>Conexión en la Nube (Supabase)</summary>
        <div class="settings-body">
          <p style="margin:0;color:var(--muted);font-size:12.5px">La copia de este panel se guarda en una fila privada de Supabase, protegida por tu usuario. El botón de estado en la esquina inferior abre el inicio de sesión.</p>
          <p style="margin:8px 0;color:var(--muted);font-size:12.5px">Antes de usarla, ejecuta <code>supabase-setup.sql</code> una vez en el SQL Editor del proyecto.</p>
          <button type="button" class="primary" onclick="window.kenCloud?.openAuthDialog()">Conectar usuario de Supabase</button>
        </div>
      </details>

      <details class="card settings-card">
        <summary>Seguridad de la cuenta</summary>
        <div class="settings-body">
          <p style="margin:0;color:var(--muted);font-size:12.5px">Actualiza la contraseña de tu cuenta administradora de Supabase. Si entraste por invitación y aún no tienes una contraseña, solicita un enlace seguro a tu correo para configurarla.</p>
          <p id="passwordRecoveryMessage" role="status" aria-live="polite" hidden></p>
          <button type="button" class="ghost" data-action="sendPasswordRecovery">Enviar enlace seguro al correo administrador</button>
          <label class="field">Contraseña actual
            <input type="password" id="adminCurrentPassword" autocomplete="current-password">
          </label>
          <label class="field">Nueva contraseña
            <input type="password" id="adminNewPassword" autocomplete="new-password" minlength="8">
          </label>
          <label class="field">Confirmar nueva contraseña
            <input type="password" id="adminConfirmPassword" autocomplete="new-password" minlength="8">
          </label>
          <p id="passwordChangeMessage" role="status" aria-live="polite" hidden></p>
          <button type="button" class="primary" data-action="changePassword">Cambiar contraseña</button>
        </div>
      </details>

      <details class="card settings-card">
        <summary>Zona de datos y respaldos</summary>
        <div class="settings-body">
          <p style="margin:0;color:var(--muted);font-size:12.5px">Exporta respaldos periódicos antes de limpiar el navegador.</p>
          <div class="toolbar-row">
            <button type="button" data-action="exportBackup">⬇️ Descargar JSON</button>
            <button type="button" class="danger" data-action="wipeAll">🗑️ Borrar todo</button>
          </div>
        </div>
      </details>
    </form>
  `;
}

function showModal(title, bodyHtml, submitLabel, onSubmit) {
  const modal = $('#modal');
  if (!modal) return;
  if (modal.open) modal.close();
  modal.innerHTML = `
    <header>
      <h2>${esc(title)}</h2>
      <button type="button" class="icon-btn ghost" data-action="closeModal" aria-label="Cerrar">×</button>
    </header>
    <form id="modalForm">
      ${bodyHtml}
      <div class="modal-actions">
        <button type="button" class="ghost" data-action="closeModal">Cancelar</button>
        ${submitLabel ? `<button type="submit" class="primary">${esc(submitLabel)}</button>` : ''}
      </div>
    </form>
  `;
  const form = $('#modalForm');
  form.onsubmit = (ev) => {
    ev.preventDefault();
    onSubmit(Object.fromEntries(new FormData(form)), form);
  };
  modal.showModal();
}

function openAccountModal(id = null, defaultPlan = 'mensual') {
  const editing = id ? state.accounts.find((a) => a.id === id) : null;
  const plan = editing ? editing.plan : defaultPlan;
  const defs = planDefaults(plan);
  const initialPass = editing ? editing.password : generatePassword();

  const planRadios = [
    ['demo', 'Demo', `${state.settings.demoHours}h · Gratis`],
    ['diario', 'Diario', `1 día · ${money(state.settings.diarioPrice)}`],
    ['semanal', 'Semanal', `7 días · ${money(state.settings.semanalPrice)}`],
    ['mensual', 'Mensual', `30 días · ${money(state.settings.mensualPrice)}`],
    ['permanente', 'Permanente', `Ilimitado · ${money(state.settings.permanentePrice ?? 50)}`],
    ['personalizado', 'Otro', 'Días manuales']
  ];

  const body = `
    <div class="fields">
      <label class="field">Nombre del cliente
        <input type="text" name="name" value="${esc(editing?.name || '')}" placeholder="Ej. Carlos Mendoza" required>
      </label>
      <label class="field">WhatsApp
        <input type="tel" name="whatsapp" value="${esc(editing?.whatsapp || '')}" placeholder="+51 999 888 777" required>
      </label>
      <label class="field">Correo de acceso
        <input type="email" name="email" value="${esc(editing?.email || '')}" placeholder="cliente@correo.com" required>
      </label>
      <label class="field">Contraseña
        <div class="input-group">
          <input type="text" name="password" value="${esc(initialPass)}" required>
          <button type="button" data-action="genPass">🎲 Generar</button>
        </div>
      </label>

      <div id="dupWarning" class="alert-warn wide" hidden></div>

      <div class="wide">
        <span style="display:block;font-size:12.5px;font-weight:600;margin-bottom:6px">Tipo de plan</span>
        <div class="plan-grid">
          ${planRadios.map(([val, title, sub]) => `
            <label class="plan-option">
              <input type="radio" name="plan" value="${val}"${plan === val ? ' checked' : ''}>
              <span><strong>${esc(title)}</strong><small>${esc(sub)}</small></span>
            </label>
          `).join('')}
        </div>
      </div>

      <div class="fields fields-compact wide">
        <label class="field">Duración (horas)
          <input type="number" name="durationHours" min="0" max="8760" value="${esc(editing ? (isPermanentAccount(editing) ? 0 : Math.max(1, Math.round((editing.expiresAt - editing.createdAt) / HOUR))) : defs.hours)}" ${plan === 'permanente' ? 'disabled' : 'required'}>
        </label>
        <label class="field">Precio (${esc(state.settings.currency)})
          <input type="number" name="price" min="0" step="0.01" value="${esc(editing ? editing.price : defs.price)}" required>
        </label>
        <label class="field">Dispositivos
          <input type="number" name="devices" min="1" max="10" value="${esc(editing?.devices || 1)}" required>
        </label>
        ${editing ? `
          <label class="field">Vencimiento exacto
            <input type="datetime-local" name="expiresLocal" value="${isPermanentAccount(editing) ? '' : new Date(editing.expiresAt - new Date().getTimezoneOffset() * 60000).toISOString().slice(0, 16)}" ${plan === 'permanente' ? 'disabled' : ''}>
          </label>
        ` : `
          <label class="field">Registrar cobro
            <select name="recordPayment">
              <option value="yes">Sí (ingresos)</option>
              <option value="no">No registrar</option>
            </select>
          </label>
        `}
      </div>
      <label class="field wide">Notas internas (opcional)
        <input type="text" name="notes" value="${esc(editing?.notes || '')}" placeholder="Ej. Pagó por Yape, vino de Facebook...">
      </label>
    </div>
  `;

  showModal(editing ? 'Editar cuenta' : 'Crear cuenta / Demo', body, editing ? 'Guardar cambios' : 'Crear cuenta', (f) => {
    const now = Date.now();
    const isPerm = f.plan === 'permanente';
    const hours = isPerm ? 0 : Math.max(1, Number(f.durationHours) || 24);
    const price = Math.max(0, Number(f.price) || 0);
    const phone = normalizePhone(f.whatsapp);
    const email = f.email.trim().toLowerCase();

    if (editing) {
      const manualExp = isPerm ? null : (f.expiresLocal ? new Date(f.expiresLocal).getTime() : (Number.isFinite(editing.expiresAt) ? editing.expiresAt : now + hours * HOUR));
      Object.assign(editing, {
        name: f.name.trim(),
        whatsapp: phone || f.whatsapp.trim(),
        email,
        password: f.password.trim(),
        passwordVersion: f.password.trim() !== editing.password ? now : (editing.passwordVersion || editing.createdAt || now),
        plan: f.plan,
        price,
        devices: Math.max(1, Number(f.devices) || 1),
        expiresAt: isPerm ? null : (Number.isFinite(manualExp) ? manualExp : now + hours * HOUR),
        notes: f.notes.trim()
      });
      $('#modal').close();
      saveState();
      notify('Cuenta actualizada.');
      return;
    }

    const newAcc = {
      id: uid(),
      name: f.name.trim(),
      whatsapp: phone || f.whatsapp.trim(),
      email,
      password: f.password.trim(),
      passwordVersion: now,
      plan: f.plan,
      price,
      devices: Math.max(1, Number(f.devices) || 1),
      suspended: false,
      notes: f.notes.trim(),
      createdAt: now,
      expiresAt: isPerm ? null : now + hours * HOUR
    };
    state.accounts.unshift(newAcc);

    if (f.recordPayment === 'yes' && price > 0) {
      state.payments.unshift({
        id: uid(),
        accountId: newAcc.id,
        name: newAcc.name,
        email: newAcc.email,
        plan: newAcc.plan,
        durationLabel: isPerm ? 'Permanente' : (hours >= 24 && hours % 24 === 0 ? `${hours / 24} día(s)` : `${hours}h`),
        amount: price,
        currency: state.settings.currency,
        date: now
      });
    }

    $('#modal').close();
    saveState();
    notify(newAcc.plan === 'demo' ? 'Cuenta Demo creada.' : 'Cuenta creada correctamente.');
  });

  const form = $('#modalForm');
  const updateDup = () => {
    const matches = checkDuplicateHints(form.elements.email.value, form.elements.whatsapp.value, id);
    const box = $('#dupWarning');
    if (!matches.length) {
      box.hidden = true;
      return;
    }
    const hasDemo = matches.some((m) => m.plan === 'demo');
    box.hidden = false;
    box.textContent = hasDemo
      ? '⚠️ Atención: este correo o WhatsApp ya tuvo una Demo anteriormente.'
      : 'ℹ️ Ya existe otra cuenta con este correo o WhatsApp.';
  };

  form.elements.email.addEventListener('input', updateDup);
  form.elements.whatsapp.addEventListener('input', updateDup);
  form.querySelectorAll('[name="plan"]').forEach((radio) => {
    radio.addEventListener('change', () => {
      const d = planDefaults(radio.value);
      const isPerm = radio.value === 'permanente';
      form.elements.durationHours.value = d.hours;
      form.elements.durationHours.disabled = isPerm;
      form.elements.durationHours.required = !isPerm;
      if (form.elements.expiresLocal) form.elements.expiresLocal.disabled = isPerm;
      form.elements.price.value = d.price;
    });
  });
  updateDup();
}

function openRenewModal(id) {
  const acc = state.accounts.find((a) => a.id === id);
  if (!acc) return;
  const targetPlan = acc.plan === 'demo' ? 'mensual' : acc.plan;
  const defs = planDefaults(targetPlan);

  const planRadios = [
    ['diario', 'Diario', `1 día · ${money(state.settings.diarioPrice)}`],
    ['semanal', 'Semanal', `7 días · ${money(state.settings.semanalPrice)}`],
    ['mensual', 'Mensual', `30 días · ${money(state.settings.mensualPrice)}`],
    ['permanente', 'Permanente', `Ilimitado · ${money(state.settings.permanentePrice ?? 50)}`],
    ['personalizado', 'Otro', 'Horas manuales']
  ];

  const body = `
    <p style="margin:0 0 12px;color:var(--muted)">Cliente: <strong>${esc(acc.name)}</strong> (${esc(acc.email)})</p>
    <div class="fields fields-compact">
      <div class="wide">
        <span style="display:block;font-size:12.5px;font-weight:600;margin-bottom:6px">Elegir plan a asignar</span>
        <div class="plan-grid">
          ${planRadios.map(([val, title, sub]) => `
            <label class="plan-option">
              <input type="radio" name="plan" value="${val}"${targetPlan === val ? ' checked' : ''}>
              <span><strong>${esc(title)}</strong><small>${esc(sub)}</small></span>
            </label>
          `).join('')}
        </div>
      </div>
      <label class="field">Sumar duración (horas)
        <input type="number" name="durationHours" min="0" max="8760" value="${defs.hours}" ${targetPlan === 'permanente' ? 'disabled' : 'required'}>
      </label>
      <label class="field">Precio cobrado (${esc(state.settings.currency)})
        <input type="number" name="price" min="0" step="0.01" value="${defs.price}" required>
      </label>
      <label class="field wide">Calcular nuevo vencimiento desde
        <select name="fromBase">
          <option value="smart">Automático (desde vencimiento si sigue vigente, o desde hoy)</option>
          <option value="now">Desde este momento</option>
        </select>
      </label>
    </div>
  `;

  showModal(acc.plan === 'demo' ? 'Convertir Demo a Plan Pago' : 'Renovar Licencia', body, 'Confirmar renovación', (f) => {
    const now = Date.now();
    const isPerm = f.plan === 'permanente';
    const hours = isPerm ? 0 : Math.max(1, Number(f.durationHours) || 24);
    const price = Math.max(0, Number(f.price) || 0);
    const base = f.fromBase === 'now' ? now : Math.max(now, acc.expiresAt || now);

    acc.plan = f.plan;
    acc.price = price;
    acc.suspended = false;
    acc.expiresAt = isPerm ? null : base + hours * HOUR;

    if (price > 0) {
      state.payments.unshift({
        id: uid(),
        accountId: acc.id,
        name: acc.name,
        email: acc.email,
        plan: acc.plan,
        durationLabel: isPerm ? 'Permanente' : (hours >= 24 && hours % 24 === 0 ? `${hours / 24} día(s)` : `${hours}h`),
        amount: price,
        currency: state.settings.currency,
        date: now
      });
    }

    $('#modal').close();
    saveState();
    notify('Plan renovado correctamente.');
  });

  const form = $('#modalForm');
  form.querySelectorAll('[name="plan"]').forEach((radio) => {
    radio.addEventListener('change', () => {
      const d = planDefaults(radio.value);
      const isPerm = radio.value === 'permanente';
      form.elements.durationHours.value = d.hours;
      form.elements.durationHours.disabled = isPerm;
      form.elements.durationHours.required = !isPerm;
      form.elements.price.value = d.price;
    });
  });
}

function loadDemoRecords() {
  if (!confirm('¿Cargar cuentas de ejemplo? Se reemplazarán las cuentas actuales del Panel Admin.')) return;
  const now = Date.now();
  state.accounts = [
    {
      id: uid(), name: 'Lucía Paredes', whatsapp: '+51987654321', email: 'lucia.stream@gmail.com',
      password: generatePassword(), plan: 'mensual', price: state.settings.mensualPrice, devices: 1,
      suspended: false, notes: 'Cliente frecuente · Pagó por Yape',
      createdAt: now - 5 * DAY, expiresAt: now + 25 * DAY
    },
    {
      id: uid(), name: 'Mateo Quispe', whatsapp: '+51912345678', email: 'mateo.ventas@gmail.com',
      password: generatePassword(), plan: 'semanal', price: state.settings.semanalPrice, devices: 1,
      suspended: false, notes: 'Renueva todos los lunes',
      createdAt: now - 6 * DAY, expiresAt: now + 10 * HOUR
    },
    {
      id: uid(), name: 'Andrea Rojas', whatsapp: '+51944556677', email: 'andrea.demo@gmail.com',
      password: generatePassword(), plan: 'demo', price: 0, devices: 1,
      suspended: false, notes: 'Pidió prueba por TikTok',
      createdAt: now - 4 * HOUR, expiresAt: now + 20 * HOUR
    },
    {
      id: uid(), name: 'Jorge Salcedo', whatsapp: '+51965432100', email: 'jorge.pro@hotmail.com',
      password: generatePassword(), plan: 'diario', price: state.settings.diarioPrice, devices: 1,
      suspended: false, notes: 'Pase de 24h',
      createdAt: now - 2 * DAY, expiresAt: now - 1 * DAY
    }
  ];
  state.payments = [
    { id: uid(), accountId: state.accounts[0].id, name: 'Lucía Paredes', email: 'lucia.stream@gmail.com', plan: 'mensual', durationLabel: '30 día(s)', amount: state.settings.mensualPrice, currency: state.settings.currency, date: now - 5 * DAY },
    { id: uid(), accountId: state.accounts[1].id, name: 'Mateo Quispe', email: 'mateo.ventas@gmail.com', plan: 'semanal', durationLabel: '7 día(s)', amount: state.settings.semanalPrice, currency: state.settings.currency, date: now - 6 * DAY },
    { id: uid(), accountId: state.accounts[3].id, name: 'Jorge Salcedo', email: 'jorge.pro@hotmail.com', plan: 'diario', durationLabel: '1 día(s)', amount: state.settings.diarioPrice, currency: state.settings.currency, date: now - 2 * DAY }
  ];
  saveState();
  notify('Datos de prueba cargados.');
}

function exportBackup() {
  const blob = new Blob([JSON.stringify(state, null, 2)], { type: 'application/json' });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = `streamdesk-panel-admin-${new Date().toISOString().slice(0, 10)}.json`;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  notify('Respaldo descargado.');
}

function importBackup() {
  const input = document.createElement('input');
  input.type = 'file';
  input.accept = '.json,application/json';
  input.onchange = async () => {
    const file = input.files?.[0];
    if (!file) return;
    try {
      const parsed = JSON.parse(await file.text());
      if (!Array.isArray(parsed.accounts)) throw new Error('Archivo inválido');
      state = {
        accounts: parsed.accounts,
        payments: Array.isArray(parsed.payments) ? parsed.payments : [],
        settings: {
          ...DEFAULT_SETTINGS,
          ...(parsed.settings || {}),
          templates: { ...DEFAULT_TEMPLATES, ...(parsed.settings?.templates || {}) }
        }
      };
      saveState();
      notify('Respaldo importado correctamente.');
    } catch {
      notify('No se pudo importar: archivo JSON inválido.');
    }
  };
  input.click();
}

function render() {
  document.documentElement.dataset.theme = state.settings.theme;

  document.querySelectorAll('.rail-nav button[data-tab]').forEach((btn) => {
    btn.classList.toggle('active', btn.dataset.tab === currentTab);
  });

  const privBtn = $('#privacyBtn');
  if (privBtn) {
    privBtn.title = state.settings.privacy ? 'Mostrar datos' : 'Ocultar datos';
    privBtn.textContent = state.settings.privacy ? '🙈' : '👁️';
  }
  const themeBtn = $('#themeBtn');
  if (themeBtn) {
    themeBtn.title = state.settings.theme === 'dark' ? 'Modo claro' : 'Modo oscuro';
    themeBtn.textContent = state.settings.theme === 'dark' ? '☀️' : '🌙';
  }

  const main = $('#main');
  if (!main) return;
  if (currentTab === 'resumen') main.innerHTML = renderSummaryPage();
  else if (currentTab === 'cuentas') main.innerHTML = renderAccountsPage();
  else if (currentTab === 'ingresos') main.innerHTML = renderPaymentsPage();
  else if (currentTab === 'ajustes') main.innerHTML = renderSettingsPage();
}

function updateClockAndCountdowns() {
  const now = Date.now();
  const clockDate = $('#clockDate');
  const clockTime = $('#clockTime');
  if (clockDate && clockTime) {
    const d = new Date(now);
    clockDate.textContent = d.toLocaleDateString('es-PE', { day: '2-digit', month: '2-digit', year: 'numeric' });
    clockTime.textContent = d.toLocaleTimeString('es-PE', { hour12: false });
  }
  document.querySelectorAll('[data-countdown]').forEach((el) => {
    if (el.dataset.suspended === '1') {
      el.textContent = 'Suspendida';
      return;
    }
    el.textContent = formatRemaining(Number(el.dataset.countdown), now);
  });
  document.querySelectorAll('[data-permanent="1"]').forEach((el) => {
    el.textContent = el.dataset.suspended === '1' ? 'Suspendida' : 'Ilimitado';
  });
}

document.addEventListener('click', (ev) => {
  const target = ev.target.closest('[data-action], [data-tab]');
  if (!target) return;

  if (target.dataset.tab) {
    currentTab = target.dataset.tab;
    $('#sidebar')?.classList.remove('menu-open');
    render();
    window.scrollTo(0, 0);
    return;
  }

  const { action, id, extra, value } = target.dataset;
  switch (action) {
    case 'toggleMenu':
      $('#sidebar')?.classList.toggle('menu-open');
      break;
    case 'closeMenu':
      $('#sidebar')?.classList.remove('menu-open');
      break;
    case 'goTab':
      currentTab = id;
      render();
      break;
    case 'toggleTheme':
      state.settings.theme = state.settings.theme === 'dark' ? 'light' : 'dark';
      saveState();
      break;
    case 'togglePrivacy':
      state.settings.privacy = !state.settings.privacy;
      saveState();
      break;
    case 'newAccount':
      openAccountModal(null, extra || 'mensual');
      break;
    case 'editAccount':
      openAccountModal(id);
      break;
    case 'renewAccount':
      openRenewModal(id);
      break;
    case 'closeModal':
      $('#modal')?.close();
      break;
    case 'genPass': {
      const inp = $('#modalForm')?.elements.password;
      if (inp) inp.value = generatePassword();
      break;
    }
    case 'togglePass':
      if (revealedPasswords.has(id)) revealedPasswords.delete(id);
      else revealedPasswords.add(id);
      render();
      break;
    case 'copy':
      copyText(value);
      break;
    case 'copyCreds': {
      const acc = state.accounts.find((a) => a.id === id);
      if (acc) copyText(fillTemplate('welcome', acc), 'Accesos copiados');
      break;
    }
    case 'sendWhatsapp': {
      const acc = state.accounts.find((a) => a.id === id);
      if (acc) openWhatsApp(acc, extra || 'welcome');
      break;
    }
    case 'toggleSuspend': {
      const acc = state.accounts.find((a) => a.id === id);
      if (acc) {
        acc.suspended = !acc.suspended;
        saveState();
        notify(acc.suspended ? 'Cuenta suspendida.' : 'Cuenta reactivada.');
      }
      break;
    }
    case 'deleteAccount': {
      const acc = state.accounts.find((a) => a.id === id);
      if (acc && confirm(`¿Eliminar la cuenta de ${acc.name} (${acc.email})?`)) {
        state.accounts = state.accounts.filter((a) => a.id !== id);
        saveState();
        notify('Cuenta eliminada.');
      }
      break;
    }
    case 'setStatusFilter':
      statusFilter = id;
      render();
      break;
    case 'loadDemo':
      loadDemoRecords();
      break;
    case 'exportBackup':
      exportBackup();
      break;
    case 'importBackup':
      importBackup();
      break;
    case 'wipeAll':
      if (confirm('¿Seguro que deseas borrar todas las cuentas y cobros del Panel Admin?')) {
        state = defaultState();
        saveState();
        notify('Todos los datos fueron borrados.');
      }
      break;
    case 'changePassword':
      changeAdminPassword(target);
      break;
    case 'sendPasswordRecovery':
      sendAdminPasswordRecovery(target);
      break;

  }
});

async function sendAdminPasswordRecovery(button) {
  const message = $('#passwordRecoveryMessage');
  if (!message) return;
  const show = (text, isError = false) => {
    message.hidden = false;
    message.textContent = text;
    message.style.color = isError ? '#b42318' : 'var(--muted)';
  };
  button.disabled = true;
  show('Enviando enlace seguro a tu correo…');
  try {
    if (!window.kenCloud?.sendPasswordRecovery) throw new Error('No está disponible la conexión segura con Supabase.');
    await window.kenCloud.sendPasswordRecovery();
    show('Enlace enviado. Revisa tu correo y abre el enlace para configurar tu contraseña.');
  } catch (error) {
    console.error('No se pudo enviar el enlace de contraseña:', error);
    show(error?.message && /autorizada|inicia sesión/i.test(error.message) ? error.message : 'No se pudo enviar el enlace. Inténtalo de nuevo más tarde.', true);
  } finally {
    button.disabled = false;
  }
}

async function changeAdminPassword(button) {
  const current = $('#adminCurrentPassword');
  const next = $('#adminNewPassword');
  const confirmNext = $('#adminConfirmPassword');
  const message = $('#passwordChangeMessage');
  if (!current || !next || !confirmNext || !message) return;

  const show = (text, isError = false) => {
    message.hidden = false;
    message.textContent = text;
    message.style.color = isError ? '#b42318' : 'var(--muted)';
  };
  if (!current.value) {
    show('Escribe tu contraseña actual para confirmar el cambio.', true);
    current.focus();
    return;
  }
  if (next.value.length < 8) {
    show('La nueva contraseña debe tener al menos 8 caracteres.', true);
    next.focus();
    return;
  }
  if (next.value !== confirmNext.value) {
    show('La confirmación no coincide con la nueva contraseña.', true);
    confirmNext.focus();
    return;
  }

  button.disabled = true;
  show('Verificando y actualizando contraseña…');
  try {
    if (!window.kenCloud?.changePassword) throw new Error('No está disponible la conexión segura con Supabase.');
    await window.kenCloud.changePassword(current.value, next.value);
    current.value = '';
    next.value = '';
    confirmNext.value = '';
    show('Contraseña actualizada correctamente.');
  } catch (error) {
    console.error('No se pudo cambiar la contraseña:', error);
    const knownMessage = error?.message;
    show(knownMessage && /actual|autorizada|inicia sesión/i.test(knownMessage)
      ? knownMessage
      : 'No se pudo cambiar la contraseña. Revisa tu contraseña actual e inténtalo de nuevo.', true);
  } finally {
    button.disabled = false;
  }
}

document.addEventListener('input', (ev) => {
  if (ev.target.id === 'accountsSearch') {
    searchTerm = ev.target.value;
    const grid = $('#accountsResults');
    if (grid) grid.innerHTML = renderAccountsGrid();
  }
});

document.addEventListener('change', (ev) => {
  if (ev.target.id === 'planFilterSelect') {
    planFilter = ev.target.value;
    const grid = $('#accountsResults');
    if (grid) grid.innerHTML = renderAccountsGrid();
  }
});

document.addEventListener('submit', (ev) => {
  if (ev.target.id !== 'settingsForm') return;
  ev.preventDefault();
  const f = Object.fromEntries(new FormData(ev.target));
  state.settings = {
    ...state.settings,
    settingsVersion: 2,
    brand: f.brand.trim() || 'StreamDesk',
    accessUrl: f.accessUrl.trim(),
    adminWhatsapp: normalizePhone(f.adminWhatsapp) || f.adminWhatsapp.trim() || '+51922055086',
    countryCode: f.countryCode.trim() || '+51',
    currency: f.currency,
    demoHours: Math.max(1, Number(f.demoHours) || 24),
    diarioPrice: Math.max(0, Number(f.diarioPrice) || 0),
    semanalPrice: Math.max(0, Number(f.semanalPrice) || 0),
    mensualPrice: Math.max(0, Number(f.mensualPrice) || 0),
    permanentePrice: Math.max(0, Number(f.permanentePrice) || 0),
    warningHours: Math.max(1, Number(f.warningHours) || 24),
    templates: {
      welcome: f.tplWelcome.trim(),
      reminder: f.tplReminder.trim(),
      expired: f.tplExpired.trim()
    }
  };
  saveState();
  notify('Configuración guardada.');
});

document.addEventListener('DOMContentLoaded', async () => {
  updateClockAndCountdowns();
  setInterval(updateClockAndCountdowns, 1000);
  await window.kenCloud?.bind({
    namespace: 'admin',
    getLocal: () => state,
    getLegacyBackup: () => invalidLegacyState,
    clearLegacy: () => localStorage.removeItem(STORAGE_KEY),
    setLocal: (value) => {
      if (!value || typeof value !== 'object') return;
      state = normalizeState(value);
      render();
    }
  });
  render();
});
