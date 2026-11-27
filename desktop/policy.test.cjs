'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const { classify } = require('./policy.cjs');
test('only the site stays in the app and safe external URLs go to the browser', () => {
  assert.equal(classify('https://main.chugc.workers.dev/subjects/physics/'), 'internal');
  for (const url of ['https://youtube.com/watch?v=example', 'https://web.archive.org/', 'http://example.org/', 'tel:+880123', 'mailto:college@example.org']) assert.equal(classify(url), 'external', url);
  for (const url of ['file:///etc/passwd', 'javascript:alert(1)', 'data:text/html,x', 'intent://evil', 'https://main.chugc.workers.dev@evil.example/', 'not a URL']) assert.equal(classify(url), 'block', url);
  assert.equal(classify('https://main.chugc.workers.dev.evil.example/'), 'external');
});
