'use strict';
const {test} = require('node:test');
const assert = require('node:assert/strict');

test('editorial links permit HTTPS and site-relative URLs only', async () => {
  const {editorialLink} = await import('../worker/editorial-links.mjs');
  for (const value of ['/routine/', '/notices/?a=1&b=2', 'https://example.com/path?a=1&b=2']) assert.equal(editorialLink(value), value);
  for (const value of ['javascript:alert(1)', 'data:text/html,hi', 'http://example.com', '//evil.test', '/\\evil.test', 'https:evil.test', 'https://user:pass@example.com/', 'https://example.com/\nhi', ' https://example.com', {}, null]) assert.equal(editorialLink(value), null, String(value));
  assert.equal(editorialLink(undefined), '');
  assert.equal(editorialLink(''), '');
});
