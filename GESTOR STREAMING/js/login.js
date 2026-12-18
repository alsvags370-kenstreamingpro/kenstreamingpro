'use strict';

(() => {
  const params = new URLSearchParams(location.search);
  const allowedDestinations = new Set([
    '/accesos/dashboard',
    '/GESTOR STREAMING/dashboard.html', '/GESTOR STREAMING/clientes.html',
    '/GESTOR STREAMING/stock.html', '/GESTOR STREAMING/servicios.html',
    '/GESTOR STREAMING/pagos.html', '/GESTOR STREAMING/proveedores.html',
    '/GESTOR STREAMING/plataforma.html', '/GESTOR STREAMING/configuracion.html',
    '/GESTOR STREAMING/agenda.html'
  ]);
  const requested = params.get('next');
  let destination = '/accesos/dashboard';
  if (requested) {
    try {
      const target = new URL(requested, location.origin);
      const path = decodeURIComponent(target.pathname);
      if (target.origin === location.origin && allowedDestinations.has(path)) {
        destination = target.pathname + target.search + target.hash;
      }
    } catch { /* Use the safe dashboard route. */ }
  }
  const reason = params.get('reason');
  const banner = document.getElementById('statusBanner');
  const form = document.getElementById('loginForm');
  const passInput = document.getElementById('passwordInput');
  const togglePass = document.getElementById('togglePass');
  const isAccessAlias = location.pathname === '/accesos' || location.pathname === '/accesos.html';
  if (!isAccessAlias && window.kenAuth?.validateSession(false)) {
    location.replace(destination);
    return;
  }
  function showBanner(type, message) {
    banner.className = 'alert ' + (type === 'warn' ? 'alert-warn' : 'alert-bad');
    banner.textContent = message;
    banner.hidden = false;
  }
  if (reason === 'deleted') showBanner('bad', 'Tu cuenta ya no se encuentra activa en el sistema.');
  togglePass.addEventListener('click', () => {
    const show = passInput.type === 'password';
    passInput.type = show ? 'text' : 'password';
    togglePass.textContent = show ? '🙈' : '👁️';
  });
  form.addEventListener('submit', async (event) => {
    event.preventDefault(); banner.hidden = true;
    const submit = form.querySelector('[type="submit"]'); submit.disabled = true;
    try {
      const result = await window.kenAuth.loginWithCredentials(document.getElementById('emailInput').value, passInput.value);
      if (result.ok) { location.replace(destination); return; }
      showBanner('bad', result.reason === 'license-unavailable'
        ? 'No se pudo validar tu cuenta en este momento. Inténtalo de nuevo.'
        : 'Correo o contraseña incorrectos. Verifica los datos ingresados.');
    } catch {
      showBanner('warn', 'No se pudo conectar. Revisa tu conexión e inténtalo de nuevo.');
    } finally {
      submit.disabled = false;
    }
  });
})();
