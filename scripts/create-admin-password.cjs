#!/usr/bin/env node
'use strict';
// Run only on your own computer, never in a shared terminal or CI log.
// Do not paste the resulting password or hash into chat or source control.
const crypto = require('node:crypto');
const password = crypto.randomBytes(24).toString('base64url');
const hash = crypto.createHash('sha256').update(password, 'utf8').digest('hex');
console.log('Keep this generated admin password in a password manager:');
console.log(password);
console.log('\nSet the following value as the Cloudflare Worker secret ADMIN_PASSWORD_HASH:');
console.log(hash);
console.log('\nDo not share, commit, or save these values in a public log.');
