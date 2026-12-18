'use strict';

// Client-side workspace encryption. The passphrase and derived key stay in memory only.
(() => {
  const encoder = new TextEncoder();
  const decoder = new TextDecoder();
  const marker = 'streamdesk-vault-v1';
  let ownerId = '';
  let passphrase = '';
  let vaultSalt = '';
  const keyCache = new Map();
  try {
    localStorage.removeItem('kenstore-active-session-v1');
    localStorage.removeItem('sb-fcwzeewlhxzuagqgvtuz-auth-token');
  } catch {}

  const toBase64 = (bytes) => {
    const view = new Uint8Array(bytes);
    let binary = '';
    for (let offset = 0; offset < view.length; offset += 0x8000) binary += String.fromCharCode(...view.subarray(offset, offset + 0x8000));
    return btoa(binary);
  };
  const fromBase64 = (value) => Uint8Array.from(atob(value), (char) => char.charCodeAt(0));
  const isEncrypted = (value) => value?.__streamdesk_vault === marker;
  const clear = () => { ownerId = ''; passphrase = ''; vaultSalt = ''; keyCache.clear(); };

  async function deriveKey(secret, salt) {
    const material = await crypto.subtle.importKey('raw', encoder.encode(secret), 'PBKDF2', false, ['deriveKey']);
    return crypto.subtle.deriveKey(
      { name: 'PBKDF2', salt, iterations: 310000, hash: 'SHA-256' },
      material,
      { name: 'AES-GCM', length: 256 },
      false,
      ['encrypt', 'decrypt']
    );
  }
  async function cachedKey(secret, salt) {
    const cacheKey = toBase64(salt);
    if (!keyCache.has(cacheKey)) keyCache.set(cacheKey, deriveKey(secret, salt));
    return keyCache.get(cacheKey);
  }

  async function seal(payload, userId, namespace) {
    if (!passphrase || ownerId !== userId) throw new Error('Desbloquea la bóveda para guardar los datos.');
    if (!vaultSalt) vaultSalt = toBase64(crypto.getRandomValues(new Uint8Array(16)));
    const salt = fromBase64(vaultSalt);
    const iv = crypto.getRandomValues(new Uint8Array(12));
    const key = await cachedKey(passphrase, salt);
    const aad = encoder.encode(`${userId}|${namespace}|${marker}`);
    const ciphertext = await crypto.subtle.encrypt({ name: 'AES-GCM', iv, additionalData: aad }, key, encoder.encode(JSON.stringify(payload)));
    return { __streamdesk_vault: marker, salt: toBase64(salt), iv: toBase64(iv), ciphertext: toBase64(ciphertext) };
  }

  async function open(envelope, userId, namespace) {
    if (!isEncrypted(envelope)) return envelope;
    if (!passphrase || ownerId !== userId) throw new Error('Desbloquea la bóveda para leer los datos.');
    const salt = fromBase64(envelope.salt);
    const key = await cachedKey(passphrase, salt);
    const aad = encoder.encode(`${userId}|${namespace}|${marker}`);
    const plaintext = await crypto.subtle.decrypt({ name: 'AES-GCM', iv: fromBase64(envelope.iv), additionalData: aad }, key, fromBase64(envelope.ciphertext));
    return JSON.parse(decoder.decode(plaintext));
  }

  function requestPassphrase(userId, encryptedSample) {
    if (ownerId && ownerId !== userId) clear();
    if (ownerId === userId && passphrase) return Promise.resolve();
    return new Promise((resolve, reject) => {
      let dialog = document.getElementById('streamdesk-vault-dialog');
      if (dialog) dialog.remove();
      dialog = document.createElement('dialog');
      dialog.className = 'streamdesk-vault-dialog';
      dialog.innerHTML = `
        <form method="dialog" data-vault-form>
          <h2>${encryptedSample ? 'Desbloquear tus datos' : 'Protege tus datos'}</h2>
          <p>${encryptedSample ? 'Escribe la frase que creaste. Usa la misma en todos tus dispositivos.' : 'Crea una frase de 12 caracteres o más. Cifra tus datos y no se guarda; usa la misma frase en tus otros dispositivos.'}</p>
          <label>Frase de cifrado<input name="secret" type="password" minlength="12" autocomplete="off" required></label>
          ${encryptedSample ? '' : '<label>Confirma la frase<input name="confirm" type="password" minlength="12" autocomplete="off" required></label>'}
          <p class="vault-warning">Guárdala bien: sin ella no podrás recuperar tus datos.</p>
          <p data-vault-message role="alert" aria-live="assertive"></p>
          <button type="submit">${encryptedSample ? 'Desbloquear' : 'Crear bóveda'}</button>
        </form>`;
      const style = document.createElement('style');
      style.textContent = '.streamdesk-vault-dialog{border:1px solid #cfdaee;border-radius:18px;padding:28px;width:min(440px,calc(100% - 28px));color:#12213f;box-shadow:0 24px 80px #08173555;font:15px system-ui}.streamdesk-vault-dialog::backdrop{background:#081735bb;backdrop-filter:blur(4px)}.streamdesk-vault-dialog h2{margin:0 0 10px;font-size:22px}.streamdesk-vault-dialog p{line-height:1.5;color:#435471}.streamdesk-vault-dialog label{display:block;margin:14px 0;font-weight:600}.streamdesk-vault-dialog input{display:block;box-sizing:border-box;width:100%;margin-top:6px;padding:12px;border:1px solid #b8c8e5;border-radius:9px;font:inherit}.streamdesk-vault-dialog button{width:100%;padding:12px;border:0;border-radius:9px;background:#2459d6;color:#fff;font:700 15px system-ui;cursor:pointer}.streamdesk-vault-dialog button:disabled{opacity:.65}.streamdesk-vault-dialog [data-vault-message]{color:#b42318}.streamdesk-vault-dialog .vault-warning{font-size:13px;color:#8a4b05}';
      dialog.appendChild(style);
      document.body.appendChild(dialog);
      const form = dialog.querySelector('[data-vault-form]');
      const secretInput = form.elements.secret;
      form.addEventListener('submit', async (event) => {
        event.preventDefault();
        const secret = secretInput.value;
        const message = dialog.querySelector('[data-vault-message]');
        if (!encryptedSample && secret !== form.elements.confirm.value) {
          message.textContent = 'Las frases no coinciden.';
          return;
        }
        const button = form.querySelector('button[type="submit"]');
        button.disabled = true;
        try {
          ownerId = userId;
          passphrase = secret;
          if (encryptedSample) {
            vaultSalt = encryptedSample.payload.salt;
            await open(encryptedSample.payload, userId, encryptedSample.namespace);
          } else {
            vaultSalt = toBase64(crypto.getRandomValues(new Uint8Array(16)));
          }
          dialog.close();
          resolve();
        } catch {
          clear();
          message.textContent = 'La frase no es correcta o el dato cifrado está dañado. Inténtalo de nuevo.';
          button.disabled = false;
          secretInput.focus();
        }
      });
      dialog.addEventListener('cancel', (event) => {
        event.preventDefault();
        reject(new Error('Se necesita desbloquear la bóveda para continuar.'));
      });
      dialog.addEventListener('close', () => { if (dialog.isConnected) dialog.remove(); });
      dialog.showModal();
    });
  }

  window.StreamDeskVault = Object.freeze({ isEncrypted, seal, open, requestPassphrase, clear });
})();
