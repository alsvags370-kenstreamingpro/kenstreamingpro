'use strict';

// Transitional reader for old encrypted cloud rows. New workspace data is stored as plain JSON.
(() => {
  const encoder = new TextEncoder();
  const decoder = new TextDecoder();
  const marker = 'streamdesk-vault-v1';
  let ownerId = '';
  let passphrase = '';
  const keyCache = new Map();
  try {
    localStorage.removeItem('kenstore-active-session-v1');
    localStorage.removeItem('sb-fcwzeewlhxzuagqgvtuz-auth-token');
  } catch {}

  const fromBase64 = (value) => Uint8Array.from(atob(value), (char) => char.charCodeAt(0));
  const isEncrypted = (value) => value?.__streamdesk_vault === marker;
  const clear = () => { ownerId = ''; passphrase = ''; keyCache.clear(); };

  async function cachedDecryptKey(secret, salt) {
    const cacheKey = btoa(String.fromCharCode(...salt));
    if (!keyCache.has(cacheKey)) {
      const material = await crypto.subtle.importKey('raw', encoder.encode(secret), 'PBKDF2', false, ['deriveKey']);
      keyCache.set(cacheKey, crypto.subtle.deriveKey(
        { name: 'PBKDF2', salt, iterations: 310000, hash: 'SHA-256' },
        material,
        { name: 'AES-GCM', length: 256 },
        false,
        ['decrypt']
      ));
    }
    return keyCache.get(cacheKey);
  }

  async function open(envelope, userId, namespace) {
    if (!isEncrypted(envelope)) return envelope;
    if (!passphrase || ownerId !== userId) throw new Error('Hace falta la frase anterior para migrar estos datos.');
    const salt = fromBase64(envelope.salt);
    const key = await cachedDecryptKey(passphrase, salt);
    const aad = encoder.encode(`${userId}|${namespace}|${marker}`);
    const plaintext = await crypto.subtle.decrypt({ name: 'AES-GCM', iv: fromBase64(envelope.iv), additionalData: aad }, key, fromBase64(envelope.ciphertext));
    return JSON.parse(decoder.decode(plaintext));
  }

  function requestPassphrase(userId, encryptedSample) {
    if (!encryptedSample || !isEncrypted(encryptedSample.payload)) return Promise.resolve();
    if (ownerId && ownerId !== userId) clear();
    if (ownerId === userId && passphrase) return Promise.resolve();
    return new Promise((resolve, reject) => {
      let dialog = document.getElementById('streamdesk-vault-dialog');
      if (dialog) dialog.remove();
      dialog = document.createElement('dialog');
      dialog.className = 'streamdesk-vault-dialog';
      dialog.innerHTML = `
        <form method="dialog" data-vault-form>
          <h2>Migrar datos guardados</h2>
          <p>Escribe la frase actual una última vez para quitar el cifrado. Después, estos datos quedarán legibles en Supabase.</p>
          <label>Frase actual<input name="secret" type="password" minlength="12" autocomplete="off" required></label>
          <p class="vault-warning">Si no recuerdas la frase, no será posible abrir los datos cifrados.</p>
          <p data-vault-message role="alert" aria-live="assertive"></p>
          <button type="submit">Descifrar y migrar</button>
        </form>`;
      const style = document.createElement('style');
      style.textContent = '.streamdesk-vault-dialog{border:1px solid #cfdaee;border-radius:18px;padding:28px;width:min(440px,calc(100% - 28px));color:#12213f;box-shadow:0 24px 80px #08173555;font:15px system-ui}.streamdesk-vault-dialog::backdrop{background:#081735bb;backdrop-filter:blur(4px)}.streamdesk-vault-dialog h2{margin:0 0 10px;font-size:22px}.streamdesk-vault-dialog p{line-height:1.5;color:#435471}.streamdesk-vault-dialog label{display:block;margin:14px 0;font-weight:600}.streamdesk-vault-dialog input{display:block;box-sizing:border-box;width:100%;margin-top:6px;padding:12px;border:1px solid #b8c8e5;border-radius:9px;font:inherit}.streamdesk-vault-dialog button{width:100%;padding:12px;border:0;border-radius:9px;background:#2459d6;color:#fff;font:700 15px system-ui;cursor:pointer}.streamdesk-vault-dialog button:disabled{opacity:.65}.streamdesk-vault-dialog [data-vault-message]{color:#b42318}.streamdesk-vault-dialog .vault-warning{font-size:13px;color:#8a4b05}';
      dialog.appendChild(style);
      document.body.appendChild(dialog);
      const form = dialog.querySelector('[data-vault-form]');
      const secretInput = form.elements.secret;
      form.addEventListener('submit', async (event) => {
        event.preventDefault();
        const button = form.querySelector('button[type="submit"]');
        button.disabled = true;
        ownerId = userId;
        passphrase = secretInput.value;
        try {
          await open(encryptedSample.payload, userId, encryptedSample.namespace);
          dialog.close();
          resolve();
        } catch {
          clear();
          dialog.querySelector('[data-vault-message]').textContent = 'La frase no es correcta o el dato está dañado. Inténtalo de nuevo.';
          button.disabled = false;
          secretInput.focus();
        }
      });
      dialog.addEventListener('cancel', (event) => {
        event.preventDefault();
        reject(new Error('Se necesita la frase anterior para migrar los datos cifrados.'));
      });
      dialog.addEventListener('close', () => { if (dialog.isConnected) dialog.remove(); });
      dialog.showModal();
    });
  }

  window.StreamDeskVault = Object.freeze({ isEncrypted, open, requestPassphrase, clear });
})();
