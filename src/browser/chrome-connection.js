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

  async selectedPageInfo() {
    if (!Number.isInteger(this.selectedPageId)) return null;
    const page = (await this.client.listPages()).find((item) => item.id === this.selectedPageId);
    if (page) this.selectedPage = page;
    return page || null;
  }

  async close() {
    this.selectedPageId = null;
    this.selectedPage = null;
    await this.client.close();
  }
}

module.exports = { ChromeConnection };
