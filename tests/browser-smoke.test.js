const test = require('node:test');
const assert = require('node:assert/strict');
const path = require('node:path');
const { chromium } = require('playwright');
const { BrowserMonitor } = require('../src/browser/browser-monitor');

test('captura eventos DOM sem persistir senha', async () => {
  const browser = await chromium.launch({ headless: true }); const context = await browser.newContext(); const page = await context.newPage(); const events = [];
  const monitor = new BrowserMonitor(context, async event => events.push(event)); await monitor.start(); await page.goto(`file://${path.resolve(__dirname, 'fixtures/test-page.html')}`); await page.fill('#city', 'João Pessoa'); await page.fill('#password', 'nao-deve-aparecer'); await page.check('#agree'); await page.selectOption('#kind', 'b'); await page.click('#message'); await new Promise(r => setTimeout(r, 500)); await monitor.stop(); await browser.close();
  assert.ok(events.some(e => e.type === 'click')); assert.ok(events.some(e => e.type === 'input_changed' && e.valueState === '[valor seguro omitido nesta versão]')); assert.equal(events.some(e => JSON.stringify(e).includes('nao-deve-aparecer')), false); assert.ok(events.some(e => e.type === 'ui_message'));
});
