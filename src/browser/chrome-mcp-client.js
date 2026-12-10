const { Client } = require('@modelcontextprotocol/client');
const { StdioClientTransport } = require('@modelcontextprotocol/client/stdio');
const { sanitizeUrl } = require('../security/filters');

const DEFAULT_SERVER_VERSION = '1.16.0';
const ALLOWED_TOOLS = new Set(['list_pages', 'select_page', 'evaluate_script']);

function readText(result) {
  return result && Array.isArray(result.content)
    ? result.content.filter((block) => block?.type === 'text').map((block) => block.text).join('\n')
    : '';
}

function normalizePages(pages) {
  return pages.filter((page) => page && Number.isInteger(page.id)).map((page) => ({
    id: page.id,
    title: typeof page.title === 'string' ? page.title : '(sem título)',
    ...sanitizeUrl(typeof page.url === 'string' ? page.url : ''),
    selected: page.selected === true
  }));
}

function parseTextPages(text) {
  const pages = [];
  for (const line of String(text).split(/\r?\n/)) {
    const match = line.match(/^\s*(\d+):\s*(.*?)\s*\((https?:\/\/.*)\)(?:\s+\[selected\])?\s*$/);
    if (!match) continue;
    pages.push({ id: Number(match[1]), title: match[2].trim() || '(sem título)', url: match[3], selected: /\[selected\]\s*$/.test(line) });
  }
  return normalizePages(pages);
}

function pagesFromResult(result) {
  const structured = result?.structuredContent?.pages;
  if (Array.isArray(structured) && structured.length) return normalizePages(structured);
  return parseTextPages(readText(result));
}

function unwrapValue(value) {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return value;
  if (Object.prototype.hasOwnProperty.call(value, 'result')) return unwrapValue(value.result);
  if (Object.prototype.hasOwnProperty.call(value, 'value') && Object.keys(value).length <= 2) return unwrapValue(value.value);
  if (Object.prototype.hasOwnProperty.call(value, 'output') && Object.keys(value).length <= 2) return unwrapValue(value.output);
  return value;
}

function parseJsonText(text) {
  const normalized = String(text).trim().replace(/^```(?:json)?\s*/i, '').replace(/\s*```$/, '');
  if (!normalized) return undefined;
  try { return JSON.parse(normalized); } catch {}
  const firstObject = normalized.indexOf('{');
  const lastObject = normalized.lastIndexOf('}');
  if (firstObject >= 0 && lastObject > firstObject) {
    try { return JSON.parse(normalized.slice(firstObject, lastObject + 1)); } catch {}
  }
  const firstArray = normalized.indexOf('[');
  const lastArray = normalized.lastIndexOf(']');
  if (firstArray >= 0 && lastArray > firstArray) {
    try { return JSON.parse(normalized.slice(firstArray, lastArray + 1)); } catch {}
  }
  return normalized;
}

function valueFromResult(result) {
  if (result?.structuredContent) {
    const value = unwrapValue(result.structuredContent);
    return typeof value === 'string' ? parseJsonText(value) : value;
  }
  return unwrapValue(parseJsonText(readText(result)));
}

class ChromeMcpClient {
  constructor(options = {}) {
    this.serverVersion = options.serverVersion || process.env.PROCESS_RECORDER_MCP_VERSION || DEFAULT_SERVER_VERSION;
    this.client = new Client({ name: 'process-recorder', version: '0.1.0' }, { capabilities: {} });
    this.transport = null;
    this.connected = false;
  }

  async connect() {
    const command = process.platform === 'win32' ? 'npx.cmd' : 'npx';
    this.transport = new StdioClientTransport({
      command,
      args: ['-y', `chrome-devtools-mcp@${this.serverVersion}`, '--autoConnect'],
      env: {
        ...process.env,
        CHROME_DEVTOOLS_MCP_NO_USAGE_STATISTICS: '1',
        CHROME_DEVTOOLS_MCP_NO_UPDATE_CHECKS: '1'
      }
    });
    await this.client.connect(this.transport);
    this.connected = true;
  }

  async callAllowed(name, args = {}) {
    if (!ALLOWED_TOOLS.has(name)) throw new Error(`Ferramenta MCP não permitida pela aplicação: ${name}`);
    const result = await this.client.callTool({ name, arguments: args });
    if (result.isError) {
      const detail = readText(result).trim();
      throw new Error(`A ferramenta MCP ${name} retornou erro${detail ? `: ${detail}` : '.'}`);
    }
    return result;
  }

  async listPages() {
    return pagesFromResult(await this.callAllowed('list_pages'));
  }

  async selectPage(pageId) {
    if (!Number.isInteger(pageId)) throw new Error('Identificador temporário de aba inválido.');
    return pagesFromResult(await this.callAllowed('select_page', { pageId, bringToFront: false }));
  }

  async evaluateScript(pageId, source, options = {}) {
    if (!Number.isInteger(pageId)) throw new Error('Identificador temporário de aba inválido.');
    const result = await this.callAllowed('evaluate_script', {
      pageId,
      function: source,
      format: 'function',
      waitForStableDom: false,
      ...options
    });
    return valueFromResult(result);
  }

  async close() {
    if (!this.connected) return;
    this.connected = false;
    await this.client.close();
  }
}

module.exports = { ChromeMcpClient, ALLOWED_TOOLS, DEFAULT_SERVER_VERSION, pagesFromResult, valueFromResult };
