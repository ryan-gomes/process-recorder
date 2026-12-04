const OFFICIAL_MCP = 'https://github.com/ChromeDevTools/chrome-devtools-mcp';

function diagnoseConnectionSupport(environment) {
  return {
    available: false,
    status: 'não comprovada',
    reason: environment.supportedOfficialFlow
      ? 'O autoConnect exige o servidor oficial Chrome DevTools MCP/Puppeteer e não expõe uma interface pública documentada para uma aplicação Node.js independente. Não foi fornecido endpoint CDP real e autorizado.'
      : 'O requisito de versão do fluxo autoConnect não foi confirmado neste computador.',
    action: 'Não conectar, não testar portas aleatórias e não iniciar outra instância. Para avançar, é necessário um mecanismo oficialmente disponibilizado para clientes independentes.',
    source: OFFICIAL_MCP
  };
}

module.exports = { diagnoseConnectionSupport };
