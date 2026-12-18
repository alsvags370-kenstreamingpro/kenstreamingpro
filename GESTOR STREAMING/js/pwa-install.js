'use strict';

(() => {
  let installPrompt = null;
  const mobilePattern = /Android|iPhone|iPad|iPod|Mobile/i;
  const isMobile = () => mobilePattern.test(navigator.userAgent) || (navigator.maxTouchPoints > 1 && /Macintosh/i.test(navigator.userAgent));
  const isStandalone = () => window.matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;
  const inform = (message) => window.notify?.(message);

  window.addEventListener('beforeinstallprompt', (event) => {
    event.preventDefault();
    installPrompt = event;
  });

  window.addEventListener('appinstalled', () => {
    installPrompt = null;
    inform('StreamDesk quedó instalada en este dispositivo.');
  });

  async function install(target) {
    const mobile = isMobile();
    if (target === 'desktop' && mobile) {
      inform('Para instalar en PC, abre StreamDesk en Chrome o Edge desde esa computadora.');
      return;
    }
    if (target === 'mobile' && !mobile) {
      inform('Para instalar en móvil, abre StreamDesk en el navegador del teléfono y pulsa “Instalar en móvil”.');
      return;
    }
    if (isStandalone()) {
      inform('StreamDesk ya está instalada en este dispositivo.');
      return;
    }
    if (installPrompt) {
      const prompt = installPrompt;
      installPrompt = null;
      await prompt.prompt();
      const choice = await prompt.userChoice;
      inform(choice?.outcome === 'accepted' ? 'StreamDesk se está instalando.' : 'Se canceló la instalación.');
      return;
    }

    const instructions = target === 'mobile'
      ? (/iPhone|iPad|iPod/i.test(navigator.userAgent)
        ? '<p>En Safari, toca <strong>Compartir</strong>, elige <strong>Añadir a pantalla de inicio</strong> y confirma con <strong>Añadir</strong>.</p>'
        : '<p>En Android, abre el menú <strong>⋮</strong> del navegador y elige <strong>Instalar aplicación</strong> o <strong>Añadir a pantalla de inicio</strong>.</p>')
      : '<p>En Chrome o Edge, abre el menú del navegador y elige <strong>Instalar StreamDesk</strong> o <strong>Instalar esta aplicación</strong>.</p>';
    if (typeof window.show === 'function') window.show('Instalar StreamDesk', instructions, null, null, '');
    else inform('Abre el menú del navegador para instalar StreamDesk.');
  }

  window.streamDeskPwa = { install };
})();
