# Chrome Connection Test

PoC independente para investigar conexão autorizada ao Chrome habitual. Esta entrega é deliberadamente conservadora: identifica o ambiente local e apresenta um diagnóstico conclusivo quando não existe uma interface pública documentada para a aplicação independente.

## Resultado desta versão

**Resultado C — conexão não comprovada.**

A documentação oficial do Chrome DevTools MCP informa que o fluxo `--autoConnect` exige Chrome 144 ou superior, que o operador deve habilitar o remote debugging em `chrome://inspect/#remote-debugging` e autorizar a conexão no diálogo do Chrome. O servidor oficial conecta internamente usando Puppeteer. A implementação consultada lê `DevToolsActivePort` quando necessário e monta internamente um WebSocket para o Puppeteer.

Não foi encontrada uma API pública documentada que entregue esse transporte ao programa Node.js independente. Por isso esta PoC não inventa uma porta, não procura portas aleatórias, não usa `chromium.connectOverCDP()` sem endpoint real e não tenta adaptar o transporte interno do MCP.

## O que foi implementado

- Identificação do sistema operacional e versão do Node.js.
- Detecção de caminhos comuns do executável do Chrome, sem iniciar o navegador.
- Leitura da versão do executável usando `chrome.exe --version` ou equivalente.
- Verificação informativa do requisito Chrome 144+.
- Diagnóstico explícito de que a conexão independente não foi comprovada.
- Sanitizador unitário de URLs para eventual etapa futura; ele não é usado para ler abas nesta versão.
- Testes locais sem Chrome real.

## O que não foi implementado

Não há conexão, listagem de abas, seleção de aba, observação de navegação ou desconexão porque não foi identificado um endpoint CDP público, real e autorizado que pudesse ser consumido pela PoC dentro das restrições. A aplicação não inicia uma segunda instância, não altera perfis e não fecha o Chrome.

Também não há captura de cliques, formulários, conteúdo, cookies, storages, cabeçalhos, tokens, senhas, arquivos ou dados de autenticação. Nenhum resultado é persistido e nenhum dado é transmitido para serviço externo.

## Requisitos

- Node.js 20 ou superior.
- Google Chrome instalado para que a versão possa ser identificada.
- Não é necessário instalar Playwright, Puppeteer, extensão ou outro perfil.

## Execução no Windows

Abra o PowerShell dentro desta pasta e execute:

```powershell
npm test
npm start
```

A aplicação somente identifica o ambiente e apresenta o diagnóstico. Pressione Enter para sair.

## Limpeza de segurança

A PoC não abre o perfil do Chrome nem lê arquivos do perfil. Os arquivos `.gitignore` impedem o versionamento de `node_modules`, logs e artefatos locais caso sejam criados durante uma alteração futura.

## Investigado, testado e ainda não comprovado

**Investigado:** repositório oficial [ChromeDevTools/chrome-devtools-mcp](https://github.com/ChromeDevTools/chrome-devtools-mcp), documentação de configuração do Chrome DevTools e API `chromium.connectOverCDP` do Playwright.

**Implementado e testável localmente:** diagnóstico de ambiente, verificação de versão, conclusão segura e testes unitários do sanitizador/diagnóstico.

**Testado nesta entrega:** execução dos testes unitários no Node.js do ambiente de desenvolvimento e execução do diagnóstico sem iniciar Chrome.

**Ainda não comprovado:** autorização no Chrome habitual, listagem de abas, seleção de aba, observação de navegação e desconexão, pois a interface independente necessária não é documentada pelo mecanismo oficial consultado.

## Fontes técnicas

- [Chrome DevTools MCP — advanced usage](https://github.com/ChromeDevTools/chrome-devtools-mcp/blob/main/docs/advanced-usage.md)
- [Chrome DevTools MCP — configuration](https://github.com/ChromeDevTools/chrome-devtools-mcp/blob/main/docs/configuration.md)
- [Chrome DevTools MCP — BrowserManager](https://github.com/ChromeDevTools/chrome-devtools-mcp/blob/main/src/BrowserManager.ts)
- [Chrome DevTools configuration](https://developer.chrome.com/docs/devtools/agents/get-started/configuration)
- [Playwright — BrowserType.connectOverCDP](https://playwright.dev/docs/api/class-browsertype#browser-type-connect-over-cdp)

## Próxima decisão

Para obter a conexão completa, o próximo passo deve ser a confirmação de uma interface oficial destinada a clientes independentes ou a autorização explícita para usar o próprio protocolo MCP como cliente local. Sem uma dessas duas condições, não é seguro declarar viável a integração com o Process Recorder.
