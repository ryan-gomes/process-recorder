const { sanitizeUrl } = require('../security/filters');

const validationPattern = /captcha|recaptcha|hcaptcha|verifica[cç][aã]o humana|valida[cç][aã]o humana|n[aã]o sou um rob[oô]|robot check|human verification|google\.com\/sorry|sso\.acesso\.gov\.br\/login/i;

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
  }

  async start() {
    const current = await this.connection.selectedPageInfo();
    if (!current) throw new Error('A aba selecionada não está disponível.');
    this.previous = current;
    this.initialized = true;
    this.active = true;
    await this.emit('page_opened', current);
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

  async emit(type, page, extra = {}) {
    if (!this.onEvent || (!this.active && type !== 'page_closed')) return;
    await this.onEvent({ type, timestamp: new Date().toISOString(), page: pageData(page), ...extra });
  }

  async pause() {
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
  }
}

module.exports = { McpBrowserMonitor, pageData };
