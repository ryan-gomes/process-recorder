const { sanitizeUrl, compactText, safeValue } = require('../security/filters');

const INIT_SCRIPT = () => {
  if (window.__processRecorderInstalled) return;
  window.__processRecorderInstalled = true;
  window.__processRecorderQueue = [];
  const text = (el) => (el?.innerText || el?.textContent || '').replace(/\s+/g, ' ').trim().slice(0, 180);
  const label = (el) => {
    if (!el) return undefined;
    if (el.labels?.[0]) return text(el.labels[0]);
    const labelled = el.getAttribute('aria-label');
    return labelled || undefined;
  };
  const describe = (el) => {
    if (!(el instanceof Element)) return {};
    const type = (el.getAttribute('type') || '').toLowerCase() || undefined;
    const meta = { tag: el.tagName.toLowerCase(), id: el.id || undefined, classes: el.className && typeof el.className === 'string' ? el.className.slice(0, 160) : undefined, name: el.getAttribute('name') || undefined, type, placeholder: el.getAttribute('placeholder') || undefined, label: label(el), text: text(el), hidden: el instanceof HTMLInputElement && el.type === 'hidden' };
    if (el.id) meta.selector = `#${CSS.escape(el.id)}`;
    else if (el.tagName && el.getAttribute('name')) meta.selector = `${el.tagName.toLowerCase()}[name="${CSS.escape(el.getAttribute('name'))}"]`;
    return meta;
  };
  const push = (type, el, extra = {}) => { if (window.__processRecorderQueue.length < 500) window.__processRecorderQueue.push({ type, occurredAt: new Date().toISOString(), element: describe(el), ...extra }); };
  document.addEventListener('click', e => push('click', e.target), true);
  document.addEventListener('input', e => { const el = e.target; if (el instanceof HTMLInputElement || el instanceof HTMLTextAreaElement) push('input_changed', el, { value: el.type === 'checkbox' || el.type === 'radio' ? el.checked : el.value, checked: el.checked }); }, true);
  document.addEventListener('change', e => { const el = e.target; if (el instanceof HTMLSelectElement) push('select_changed', el, { value: el.value }); else if (el instanceof HTMLInputElement && (el.type === 'checkbox' || el.type === 'radio')) push(`${el.type}_changed`, el, { value: el.checked, checked: el.checked }); }, true);
  document.addEventListener('submit', e => push('form_submit', e.target, { form: { fieldCount: e.target.elements?.length || 0 } }), true);
  const observer = new MutationObserver(mutations => {
    for (const m of mutations) {
      const el = m.target?.nodeType === 1 ? m.target : m.target?.parentElement;
      if (!el || !el.matches?.('[role="alert"],[role="status"],[role="dialog"],.alert,.error,.success,.notification')) continue;
      push('ui_message', el, { message: text(el) });
    }
  });
  const begin = () => document.body && observer.observe(document.body, { subtree: true, childList: true, characterData: true });
  if (document.body) begin(); else document.addEventListener('DOMContentLoaded', begin, { once: true });
};

class BrowserMonitor {
  constructor(context, onEvent) { this.context = context; this.onEvent = onEvent; this.timer = null; this.active = false; this.pages = new Set(); }
  async attach(page) {
    if (this.pages.has(page)) return;
    this.pages.add(page);
    await page.addInitScript({ content: `(${INIT_SCRIPT.toString()})()` });
    await page.evaluate(INIT_SCRIPT).catch(() => {});
    page.on('framenavigated', frame => { if (frame === page.mainFrame()) this.emit('navigation', page, { navigation: { url: page.url() } }); });
    page.on('close', () => { this.pages.delete(page); this.emit('page_closed', page); });
    this.emit('page_opened', page);
  }
  async start() {
    for (const page of this.context.pages()) await this.attach(page);
    this.context.on('page', page => this.attach(page).catch(() => {}));
    this.active = true;
    this.timer = setInterval(() => this.drain().catch(() => {}), 200);
  }
  async drain() {
    for (const page of [...this.pages]) {
      try {
        const raw = await page.evaluate(() => { const q = window.__processRecorderQueue || []; window.__processRecorderQueue = []; return q; });
        if (!this.active) continue;
        for (const item of raw) {
          const pageInfo = sanitizeUrl(page.url());
          const event = { type: item.type, timestamp: item.occurredAt || new Date().toISOString(), page: { ...pageInfo, title: await page.title().catch(() => '') }, element: item.element };
          if (item.form) event.form = item.form;
          if (item.message) event.message = compactText(item.message);
          if (Object.prototype.hasOwnProperty.call(item, 'value')) {
            const value = safeValue(item.element, item.value);
            if (value !== undefined) event.valueState = typeof value === 'boolean' ? value : '[valor seguro omitido nesta versão]';
          }
          await this.onEvent(event);
        }
      } catch { /* páginas em navegação/fechamento não interrompem a gravação */ }
    }
  }
  emit(type, page, extra = {}) {
    if (!this.active) return;
    const pageInfo = sanitizeUrl(page.url());
    this.onEvent({ type, timestamp: new Date().toISOString(), page: { ...pageInfo, title: '' }, ...extra }).catch(() => {});
  }
  async pause() { await this.drain(); this.active = false; await this.discard(); }
  async discard() {
    for (const page of this.pages) await page.evaluate(() => { window.__processRecorderQueue = []; }).catch(() => {});
  }
  async resume() { this.active = true; }
  async stop() { this.active = false; if (this.timer) clearInterval(this.timer); await this.discard(); }
}

module.exports = { BrowserMonitor };
