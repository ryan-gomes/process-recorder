# Investigação MCP

## Conclusão técnica

Existe uma alternativa legítima ao `connectOverCDP`: usar o Chrome DevTools MCP como servidor local e um cliente Node.js independente usando o protocolo MCP por stdio.

A documentação oficial apresenta o servidor como configuração `command: npx` com `chrome-devtools-mcp@latest` e documenta `--autoConnect` para Chrome 144+ com autorização manual em `chrome://inspect/#remote-debugging`. A referência de ferramentas documenta `list_pages` e `select_page`, e o SDK MCP documenta `Client` com `StdioClientTransport`.

## Limitação importante

Essa integração não é Playwright/CDP direto. A aplicação fala MCP com o servidor oficial, e o servidor usa sua própria implementação Puppeteer/DevTools. A PoC não adapta o transporte interno nem descobre portas.

## Resultado do primeiro teste Windows

O servidor MCP iniciou e a autorização manual foi exibida. Em seguida, `list_pages` respondeu sem erro, mas não retornou abas web. A execução também informou `Unknown arguments: --updateChecks`, causado pela opção `--no-update-checks` enviada pela primeira versão. Essa opção foi removida; a desativação de estatísticas e atualização agora usa somente as variáveis de ambiente documentadas pelo servidor.

A PoC também passou a aguardar até dez segundos pela lista. Se continuar vazia, o diagnóstico é que o `autoConnect` se conectou, mas o perfil padrão determinado pelo Chrome não apresentou uma aba web elegível, ou que a sessão ainda não estava disponível. A PoC não troca de perfil nem tenta outra porta.

## Teste Windows

1. Abrir o Chrome habitual normalmente.
2. Abrir `chrome://inspect/#remote-debugging` e habilitar o fluxo oficial, se ainda não estiver habilitado.
3. Executar `npm install`, `npm test` e `npm start` nesta pasta.
4. Aprovar manualmente o diálogo do Chrome, caso apareça.
5. Conferir abas, títulos e URLs sanitizadas.
6. Selecionar uma aba e navegar manualmente.
7. Confirmar a linha de navegação no terminal.
8. Digitar `S`, confirmar que o Chrome permanece aberto e que a aba continua disponível.
9. Testar a recusa da autorização e confirmar encerramento sem contorno.
