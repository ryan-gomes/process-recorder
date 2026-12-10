const { ChromeMcpClient } = require('./chrome-mcp-client');

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

class ChromeConnection {
  constructor(options = {}) {
    this.client = options.client || new ChromeMcpClient(options);
    this.selectedPageId = null;
    this.selectedPage = null;
  }

  async connect() {
    await this.client.connect();
  }

  async listPages(attempts = 10) {
    let pages = [];
    for (let attempt = 0; attempt < attempts; attempt += 1) {
      pages = await this.client.listPages();
      if (pages.length) return pages;
      if (attempt < attempts - 1) await sleep(1000);
    }
    return pages;
  }

  async selectPage(page) {
    if (!page || !Number.isInteger(page.id)) throw new Error('Aba inválida para seleção.');
    const pages = await this.client.selectPage(page.id);
    const current = pages.find((item) => item.id === page.id);
    if (!current) throw new Error('A aba escolhida deixou de estar disponível.');
    this.selectedPageId = current.id;
    this.selectedPage = current;
    return current;
  }

  get selectedId() {
    return this.selectedPageId;
  }

  async evaluateScript(source, options = {}) {
    if (!Number.isInteger(this.selectedPageId)) throw new Error('Nenhuma aba foi selecionada.');
    if (typeof this.client.evaluateScript !== 'function') throw new Error('A avaliação de script não está disponível no cliente MCP.');
    return this.client.evaluateScript(this.selectedPageId, source, options);
  }

  async selectedPageInfo() {
    if (!Number.isInteger(this.selectedPageId)) return null;
    const page = (await this.client.listPages()).find((item) => item.id === this.selectedPageId);
    if (page) {
      if (typeof this.client.evaluateScript === 'function') {
        try {
          const metadata = await this.client.evaluateScript(this.selectedPageId, '() => ({ title: document.title, url: location.origin + location.pathname })');
          if (metadata && typeof metadata === 'object') {
            if (typeof metadata.title === 'string') page.title = metadata.title;
            if (typeof metadata.url === 'string') page.url = metadata.url;
          }
        } catch {
          // Durante F5 o contexto JavaScript pode desaparecer por um ciclo.
          // A informação de list_pages continua suficiente para o polling seguinte.
        }
      }
      this.selectedPage = page;
    }
    return page || null;
  }

  async close() {
    this.selectedPageId = null;
    this.selectedPage = null;
    await this.client.close();
  }
}

module.exports = { ChromeConnection };
