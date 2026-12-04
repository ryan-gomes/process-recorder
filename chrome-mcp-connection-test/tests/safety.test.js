const test = require('node:test');
const assert = require('node:assert/strict');
const { sanitizeUrl, readPages } = require('../src/safety');

test('remove query string e fragmento antes de exibir a URL', () => {
  assert.equal(sanitizeUrl('https://example.test/a?token=secret#x'), 'https://example.test/a');
});

test('extrai somente id, título, URL sanitizada e seleção', () => {
  const pages = readPages({ structuredContent: { pages: [
    { id: 7, title: 'Portal', url: 'https://portal.test/?secret=1#x', selected: true, extra: 'omitir' },
    { id: 'não-numérico', title: 'ignorar', url: 'https://ignore.test' }
  ] } });
  assert.deepEqual(pages, [{ id: 7, title: 'Portal', url: 'https://portal.test/', selected: true }]);
});

test('usa o texto de list_pages quando structuredContent não estiver disponível', () => {
  const pages = readPages({ content: [
    { type: 'text', text: '## Pages\n7: Google (https://www.google.com/webhp?authuser=1&zx=123) [selected]' }
  ] });
  assert.deepEqual(pages, [{ id: 7, title: 'Google', url: 'https://www.google.com/webhp', selected: true }]);
});
