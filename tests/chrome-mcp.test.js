const test = require('node:test');
const assert = require('node:assert/strict');
const { pagesFromResult, ALLOWED_TOOLS, valueFromResult } = require('../src/browser/chrome-mcp-client');
const { ChromeConnection } = require('../src/browser/chrome-connection');
const { McpBrowserMonitor } = require('../src/browser/mcp-browser-monitor');

test('mantém allowlist explícita de ferramentas', () => {
  assert.deepEqual([...ALLOWED_TOOLS].sort(), ['evaluate_script', 'list_pages', 'select_page']);
});

test('lê o resultado JSON de evaluate_script', () => {
  assert.deepEqual(valueFromResult({ content: [{ type: 'text', text: '{"title":"Título completo"}' }] }), { title: 'Título completo' });
  assert.deepEqual(valueFromResult({ structuredContent: { result: { events: [{ type: 'click' }] } } }), { events: [{ type: 'click' }] });
  assert.deepEqual(valueFromResult({ structuredContent: { result: '```json\n{"events":[{"type":"click"}]}\n```' } }), { events: [{ type: 'click' }] });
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

test('obtém o título completo da aba selecionada', async () => {
  const client = {
    async listPages() { return [{ id: 9, title: 'Título truncado', url: 'https://demo.test/', domain: 'demo.test' }]; },
    async selectPage(id) { return [{ id, title: 'Título truncado', url: 'https://demo.test/', domain: 'demo.test', selected: true }]; },
    async evaluateScript() { return { title: 'Contágil Contabilidade | Supermercados e Empresas do Brasil', url: 'https://demo.test/portal/sent' }; },
    async close() {}
  };
  const connection = new ChromeConnection({ client });
  await connection.selectPage({ id: 9 });
  const page = await connection.selectedPageInfo();
  assert.equal(page.title, 'Contágil Contabilidade | Supermercados e Empresas do Brasil');
  assert.equal(page.url, 'https://demo.test/portal/sent');
});

test('captura eventos passivos sem transportar valores textuais', async () => {
  const snapshots = [{ id: 1, title: 'Demo', url: 'https://demo.test/form', domain: 'demo.test' }];
  const connection = {
    async selectedPageInfo() { return snapshots.shift() || null; },
    async evaluateScript() { return { events: [
      { type: 'click', occurredAt: '2026-01-01T00:00:00.000Z', element: { tag: 'button', role: 'button' } },
      { type: 'input_changed', element: { tag: 'input', type: 'text' }, valueState: '[valor seguro omitido nesta versão]' },
      { type: 'checkbox_changed', element: { tag: 'input', type: 'checkbox' }, value: true, checked: true }
    ] }; }
  };
  const events = [];
  const monitor = new McpBrowserMonitor(connection, async (event) => events.push(event), { intervalMs: 10000 });
  await monitor.start();
  assert.deepEqual(events.map((event) => event.type), ['page_opened', 'click', 'input_changed', 'checkbox_changed']);
  assert.equal(events[1].element.tag, 'button');
  assert.equal(Object.prototype.hasOwnProperty.call(events[2], 'value'), false);
  assert.equal(events[3].value, true);
  await monitor.stop();
});

test('preserva estados booleanos e omite valores de campos', async () => {
  const connection = {
    async selectedPageInfo() { return { id: 1, title: 'Formulário', url: 'https://demo.test/form', domain: 'demo.test' }; },
    async evaluateScript() { return { events: [
      { type: 'input_changed', element: { tag: 'input', type: 'text' }, valueState: '[valor seguro omitido nesta versão]' },
      { type: 'checkbox_changed', element: { tag: 'input', type: 'checkbox' }, value: false },
      { type: 'radio_changed', element: { tag: 'input', type: 'radio' }, value: true },
      { type: 'select_changed', element: { tag: 'select' }, valueState: '[valor seguro omitido nesta versão]' }
    ] }; }
  };
  const events = [];
  const monitor = new McpBrowserMonitor(connection, async (event) => events.push(event), { intervalMs: 10000 });
  await monitor.start();
  assert.deepEqual(events.map((event) => event.type), ['page_opened', 'input_changed', 'checkbox_changed', 'radio_changed', 'select_changed']);
  assert.equal(events[1].valueState, '[valor seguro omitido nesta versão]');
  assert.equal(events[2].value, false);
  assert.equal(events[3].value, true);
  assert.equal(Object.prototype.hasOwnProperty.call(events[4], 'value'), false);
  await monitor.stop();
});

test('mantém o monitor ativo quando evaluate_script falha temporariamente', async () => {
  const connection = {
    async selectedPageInfo() { return { id: 1, title: 'Demo', url: 'https://demo.test/', domain: 'demo.test' }; },
    async evaluateScript() { throw new Error('execution context was destroyed'); }
  };
  const errors = [];
  const events = [];
  const monitor = new McpBrowserMonitor(connection, async (event) => events.push(event), {
    intervalMs: 10000,
    onCaptureError: async (error) => errors.push(error.message)
  });
  await monitor.start();
  assert.equal(monitor.active, true);
  assert.deepEqual(errors, ['execution context was destroyed']);
  assert.deepEqual(events.map((event) => event.type), ['page_opened']);
  await monitor.stop();
});
