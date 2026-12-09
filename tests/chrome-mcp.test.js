const test = require('node:test');
const assert = require('node:assert/strict');
const { pagesFromResult, ALLOWED_TOOLS } = require('../src/browser/chrome-mcp-client');
const { ChromeConnection } = require('../src/browser/chrome-connection');
const { McpBrowserMonitor } = require('../src/browser/mcp-browser-monitor');

test('mantém allowlist explícita de ferramentas', () => {
  assert.deepEqual([...ALLOWED_TOOLS].sort(), ['list_pages', 'select_page']);
});

test('lê list_pages e sanitiza a URL', () => {
  const pages = pagesFromResult({ structuredContent: { pages: [{ id: 4, title: 'Demo', url: 'https://demo.test/form?token=x#top', selected: false }] } });
  assert.deepEqual(pages, [{ id: 4, title: 'Demo', url: 'https://demo.test/form', domain: 'demo.test', selected: false }]);
});

test('seleciona uma aba sem persistir o identificador', async () => {
  const client = { async selectPage(id) { return [{ id, title: 'Demo', url: 'https://demo.test/', domain: 'demo.test', selected: true }]; }, async close() {} };
  const connection = new ChromeConnection({ client });
  const selected = await connection.selectPage({ id: 9 });
  assert.equal(selected.id, 9);
  assert.equal(connection.selectedId, 9);
});

test('monitor emite navegação somente da aba selecionada', async () => {
  const snapshots = [
    { id: 1, title: 'A', url: 'https://demo.test/a', domain: 'demo.test' },
    { id: 1, title: 'B', url: 'https://demo.test/b', domain: 'demo.test' }
  ];
  const connection = { async selectedPageInfo() { return snapshots.shift() || null; } };
  const events = [];
  const monitor = new McpBrowserMonitor(connection, async (event) => events.push(event), { intervalMs: 10000 });
  await monitor.start();
  await monitor.poll();
  await monitor.stop();
  assert.deepEqual(events.map((event) => event.type), ['page_opened', 'navigation']);
});
