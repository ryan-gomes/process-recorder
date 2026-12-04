const { Client } = require('@modelcontextprotocol/client');
const { StdioClientTransport } = require('@modelcontextprotocol/client/stdio');
const { readPages } = require('./safety');

class ChromeMcpClient {
  constructor() {
    this.client = new Client(
      { name: 'chrome-mcp-connection-test', version: '0.1.0' },
      { capabilities: {} }
    );
    this.transport = null;
  }

  async connect() {
    const command = process.platform === 'win32' ? 'npx.cmd' : 'npx';
    this.transport = new StdioClientTransport({
      command,
      // A versão atual do pacote rejeita --no-update-checks como argumento.
      // As variáveis abaixo são a forma documentada de desativar essas funções.
      args: ['-y', 'chrome-devtools-mcp@latest', '--autoConnect'],
      env: {
        ...process.env,
        CHROME_DEVTOOLS_MCP_NO_USAGE_STATISTICS: '1',
        CHROME_DEVTOOLS_MCP_NO_UPDATE_CHECKS: '1'
      }
    });
    await this.client.connect(this.transport);
  }

  async listPages() {
    const result = await this.client.callTool({ name: 'list_pages', arguments: {} });
    if (result.isError) throw new Error('O servidor MCP não conseguiu listar as abas.');
    return readPages(result);
  }

  async selectPage(pageId) {
    const result = await this.client.callTool({
      name: 'select_page',
      arguments: { pageId, bringToFront: false }
    });
    if (result.isError) throw new Error('O servidor MCP recusou a seleção da aba.');
    return readPages(result);
  }

  async close() {
    if (this.client) await this.client.close();
  }
}

module.exports = { ChromeMcpClient };
