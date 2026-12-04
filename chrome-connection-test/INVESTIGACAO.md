# Investigação técnica da PoC

## Conclusão

A conexão independente ao Chrome habitual não foi comprovada dentro das restrições do prompt.

O Chrome DevTools MCP documenta `--autoConnect` para Chrome 144+, após habilitação em `chrome://inspect/#remote-debugging` e autorização manual. O servidor oficial implementa a conexão internamente com Puppeteer. No código consultado, a opção usa o canal Chrome ou lê `DevToolsActivePort` do diretório de dados configurado e monta um endpoint WebSocket interno.

Isso não equivale a uma API pública para uma aplicação Node.js independente. O Playwright `chromium.connectOverCDP(endpoint)` exige um endpoint CDP HTTP/WebSocket real. Como o endpoint não foi fornecido nem descoberto por um mecanismo público autorizado, a PoC não tenta conectar.

## Decisão de segurança

Não usar porta fixa, não testar portas aleatórias, não iniciar outro Chrome, não criar perfil, não ler o perfil habitual e não adaptar o transporte interno do MCP. A conclusão é de inviabilidade técnica desta integração independente, não de falha do Chrome do operador.
