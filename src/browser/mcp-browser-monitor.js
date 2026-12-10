const { sanitizeUrl } = require('../security/filters');

const validationPattern = /captcha|recaptcha|hcaptcha|verifica[cç][aã]o humana|valida[cç][aã]o humana|n[aã]o sou um rob[oô]|robot check|human verification|google\.com\/sorry|sso\.acesso\.gov\.br\/login/i;

const PASSIVE_CAPTURE_SCRIPT = `() => {
  const key = '__processRecorderMcpV1';
  const sensitive = /pass(word)?|senha|token|secret|captcha|auth|authorization|cookie|session|storage|cpf|cnpj|rg|documento|fiscal|finance|banco|conta|ag[eê]ncia|card|cart[aã]o|cvv|email|e-mail|telefone|phone|celular|address|endere[cç]o|upload|arquivo|file|certid[aã]o|chave|pin|otp|c[oó]digo|nascimento|birth/i;
  const safe = value => typeof value === 'string' && value.length <= 80 && value.trim() && !sensitive.test(value) ? value.trim() : undefined;
  const describe = element => {
    if (!element || element.nodeType !== 1) return {};
    const type = (element.getAttribute('type') || '').toLowerCase() || undefined;
    const result = { tag: (element.tagName || '').toLowerCase(), type, role: safe(element.getAttribute('role')) };
    if (type === 'password' || element.getAttribute('autocomplete') === 'cc-number') result.hidden = true;
    return result;
  };
  const interactive = element => {
    let current = element;
    for (let depth = 0; current && depth < 6; depth += 1, current = current.parentElement) {
      const tag = (current.tagName || '').toLowerCase();
      const role = (current.getAttribute('role') || '').toLowerCase();
      if (['a', 'button', 'input', 'select', 'textarea', 'summary'].includes(tag) || ['button', 'link', 'checkbox', 'radio', 'tab', 'menuitem'].includes(role) || current.getAttribute('tabindex') !== null) return current;
    }
    return element;
  };
  const state = window[key] || (window[key] = { queue: [], installed: false });
  const push = (type, element, extra = {}) => {
    if (state.queue.length >= 500) return;
    state.queue.push({ type, occurredAt: new Date().toISOString(), element: describe(element), ...extra });
  };
  if (!state.installed) {
    state.installed = true;
    document.addEventListener('click', event => {
      const target = event.target;
      const action = interactive(target);
      push('click', action, { click: { targetTag: describe(target).tag, interactiveTag: describe(action).tag } });
    }, true);
    document.addEventListener('input', event => {
      const element = event.target;
      const tag = (element && element.tagName || '').toLowerCase();
      if (tag !== 'input' && tag !== 'textarea') return;
      const type = (element.getAttribute('type') || '').toLowerCase();
      if (type === 'password' || sensitive.test(element.name || '') || sensitive.test(element.id || '')) return;
      if (type === 'checkbox' || type === 'radio') return;
      push('input_changed', element, { valueState: '[valor seguro omitido nesta versão]' });
    }, true);
    document.addEventListener('change', event => {
      const element = event.target;
      const tag = (element && element.tagName || '').toLowerCase();
      if (tag === 'select') push('select_changed', element, { valueState: '[valor seguro omitido nesta versão]' });
      else if (tag === 'input' && ['checkbox', 'radio'].includes((element.getAttribute('type') || '').toLowerCase())) push((element.getAttribute('type') || '').toLowerCase() + '_changed', element, { value: Boolean(element.checked), checked: Boolean(element.checked) });
    }, true);
    document.addEventListener('submit', event => push('form_submit', event.target, { form: { fieldCount: event.target && event.target.elements ? event.target.elements.length : 0 } }), true);
  }
  const events = state.queue.splice(0, 500);
  return { installed: true, events };
}`;

function pageData(page) {
  const safe = sanitizeUrl(page?.url || '');
  return { ...safe, title: page?.title || '' };
}

class McpBrowserMonitor {
  constructor(connection, onEvent, options = {}) {
    this.connection = connection;
    this.onEvent = onEvent;
    this.intervalMs = options.intervalMs || 1000;
    this.timer = null;
    this.active = false;
    this.previous = null;
    this.initialized = false;
    this.onConnectionLost = options.onConnectionLost || (() => {});
    this.onCaptureError = options.onCaptureError || (() => {});
  }

  async start() {
    const current = await this.connection.selectedPageInfo();
    if (!current) throw new Error('A aba selecionada não está disponível.');
    this.previous = current;
    this.initialized = true;
    this.active = true;
    await this.emit('page_opened', current);
    await this.captureDomEvents(current);
    this.timer = setInterval(() => this.poll().catch((error) => this.onConnectionLost(error)), this.intervalMs);
  }

  async poll() {
    if (!this.active) return;
    let current;
    try {
      current = await this.connection.selectedPageInfo();
    } catch (error) {
      await this.onConnectionLost(error);
      return;
    }
    if (!current) {
      this.active = false;
      await this.emit('page_closed', this.previous || {});
      return;
    }
    await this.captureDomEvents(current);
    if (!this.previous) {
      this.previous = current;
      await this.emit('page_opened', current);
      return;
    }
    if (current.url !== this.previous.url) {
      await this.emit('navigation', current, { navigation: { url: current.url } });
      if (validationPattern.test(`${current.url} ${current.title}`)) {
        await this.emit('human_validation_detected', current, { validation: { kind: 'captcha_or_human_validation', actionRequired: 'intervenção manual; não capturar conteúdo' } });
      }
    } else if (current.title !== this.previous.title) {
      await this.emit('title_changed', current);
    }
    this.previous = current;
  }

  async captureDomEvents(page) {
    if (typeof this.connection.evaluateScript !== 'function') return;
    let result;
    try {
      result = await this.connection.evaluateScript(PASSIVE_CAPTURE_SCRIPT);
    } catch (error) {
      await this.onCaptureError(error);
      return;
    }
    const events = Array.isArray(result?.events) ? result.events : [];
    if (!this.active) return;
    for (const item of events) {
      if (!this.active) break;
      const event = { type: item.type, timestamp: item.occurredAt || new Date().toISOString(), page: pageData(page), element: item.element || {} };
      if (item.form) event.form = item.form;
      if (item.click) event.click = item.click;
      if (Object.prototype.hasOwnProperty.call(item, 'value')) event.value = Boolean(item.value);
      if (item.valueState) event.valueState = item.valueState;
      await this.onEvent(event);
    }
  }

  async emit(type, page, extra = {}) {
    if (!this.onEvent || (!this.active && type !== 'page_closed')) return;
    await this.onEvent({ type, timestamp: new Date().toISOString(), page: pageData(page), ...extra });
  }

  async pause() {
    await this.captureDomEvents(this.previous || {});
    this.active = false;
  }

  async resume() {
    if (!this.initialized) return this.start();
    const current = await this.connection.selectedPageInfo();
    if (!current) throw new Error('A aba selecionada foi fechada; escolha explicitamente uma nova aba antes de retomar.');
    this.previous = current;
    this.active = true;
  }

  async stop() {
    this.active = false;
    if (this.timer) clearInterval(this.timer);
    this.timer = null;
    if (typeof this.connection.evaluateScript === 'function') {
      await this.connection.evaluateScript('() => { const state = window.__processRecorderMcpV1; if (state) state.queue = []; return { discarded: true }; }').catch(() => {});
    }
  }
}

module.exports = { McpBrowserMonitor, pageData, PASSIVE_CAPTURE_SCRIPT };
