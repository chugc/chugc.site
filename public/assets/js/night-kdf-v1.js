// Browser-side password stretching. The derived value is password-equivalent:
// only send it to the same HTTPS origin and never log or store it.
(function () {
  'use strict';
  const hex = data => [...new Uint8Array(data)].map(x => x.toString(16).padStart(2, '0')).join('');
  window.NightKdf = Object.freeze({
    async derive(password, salt) {
      if (typeof password !== 'string' || password.length > 256 || !/^[a-f0-9]{32}$/.test(salt)) throw new Error('invalid_request');
      const bytes = new Uint8Array(salt.match(/../g).map(x => parseInt(x, 16)));
      const key = await crypto.subtle.importKey('raw', new TextEncoder().encode(password), 'PBKDF2', false, ['deriveBits']);
      return hex(await crypto.subtle.deriveBits({name:'PBKDF2', hash:'SHA-256', salt:bytes, iterations:600000}, key, 256));
    },
    async verifier(derived) { return hex(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(derived))); },
    randomSalt() { return hex(crypto.getRandomValues(new Uint8Array(16))); }
  });
}());
