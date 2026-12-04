const test = require('node:test');
const assert = require('node:assert/strict');
const { sanitizeUrl } = require('../src/security/sanitizer');
const { diagnoseConnectionSupport } = require('../src/browser/connection');

test('remove query string e fragmento', () => {
  assert.equal(sanitizeUrl('https://example.test/path?a=secret#section'), 'https://example.test/path');
});

test('não declara conexão quando não há endpoint autorizado', () => {
  const result = diagnoseConnectionSupport({ supportedOfficialFlow: true });
  assert.equal(result.available, false);
  assert.match(result.status, /não comprovada/);
});
