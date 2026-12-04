const test = require('node:test');
const assert = require('node:assert/strict');
const path = require('node:path');
const { chromium } = require('playwright');
const { BrowserMonitor } = require('../src/browser/browser-monitor');

test('captura eventos DOM sem persistir senha e detecta validação humana', async () => {
  const browser = await chromium.launch({ headless: true }); const context = await browser.newContext(); const page = await context.newPage(); const events = [];
  const monitor = new BrowserMonitor(context, async event => events.push(event)); await monitor.start(); await page.goto(`file://${path.resolve(__dirname, 'fixtures/test-page.html')}`); await page.fill('#city', 'João Pessoa'); await page.fill('#password', 'nao-deve-aparecer'); await page.check('#agree'); await page.selectOption('#kind', 'b'); await page.click('#message'); await new Promise(r => setTimeout(r, 500)); await page.goto(`file://${path.resolve(__dirname, 'fixtures/captcha.html')}`); await new Promise(r => setTimeout(r, 200)); await monitor.stop(); await browser.close();
  assert.ok(events.some(e => e.type === 'click')); assert.ok(events.some(e => e.type === 'input_changed' && e.valueState === '[valor seguro omitido nesta versão]')); assert.equal(events.some(e => JSON.stringify(e).includes('nao-deve-aparecer')), false); assert.ok(events.some(e => e.type === 'ui_message')); assert.ok(events.some(e => e.type === 'human_validation_detected'));
});

test('monitora uma nova página aberta durante a gravação', async () => {
  const browser = await chromium.launch({ headless: true }); const context = await browser.newContext(); const existing = await context.newPage(); const events = [];
  const monitor = new BrowserMonitor(context, async event => events.push(event)); await monitor.start();
  await existing.goto(`file://${path.resolve(__dirname, 'fixtures/test-page.html')}`);
  const created = await context.newPage(); await created.goto(`file://${path.resolve(__dirname, 'fixtures/test-page.html')}`); await created.click('#message'); await new Promise(r => setTimeout(r, 300)); await monitor.stop(); await browser.close();
  assert.equal(events.some(e => e.page?.url?.includes('test-page.html') && e.type === 'click'), true);
  assert.equal(events.filter(e => e.type === 'click' && e.element?.id === 'message').length, 1);
});
