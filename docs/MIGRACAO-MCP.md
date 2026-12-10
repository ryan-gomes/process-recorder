# Migração incremental para MCP

## Integrado nesta fase

- Conexão autorizada com o Chrome habitual.
- Listagem e seleção manual de uma aba.
- URL sanitizada antes do evento.
- Eventos `page_opened`, `navigation`, `title_changed` e `page_closed`.
- Pausa e retomada sem fechar o Chrome.
- Desconexão MCP sem encerrar abas ou perfil.
- Preservação do `ProcessManager`, `EventLogger` e exportação existentes.
- Captura passiva inicial por `evaluate_script`: cliques associados ao elemento interativo mais próximo, alterações de input sem valor, checkbox, radio, select e submissão resumida de formulário.

O servidor `chrome-devtools-mcp` é iniciado na versão fixa `1.16.0`. O cliente MCP usa `@modelcontextprotocol/client` na versão fixa registrada no `package.json` e no lockfile.

## Ainda não migrado

A captura de mensagens dinâmicas ainda não foi migrada. A detecção de validação humana continua baseada somente em URL e título. O monitor antigo do Playwright permanece no repositório apenas para os testes e para a compatibilidade temporária, mas deixa de ser usado pelo fluxo principal.

O servidor `chrome-devtools-mcp@1.16.0` foi consultado por `listTools()`. A ferramenta `evaluate_script` exige `pageId` e aceita uma função JavaScript. A aplicação usa somente essa ferramenta adicional, com `waitForStableDom: false`, para instalar listeners passivos e retirar uma fila limitada de eventos. As ferramentas de clique, preenchimento, navegação, rede, screenshot, upload e fechamento de abas continuam fora da allowlist.

O script filtra no contexto da página campos com nomes sensíveis e não envia valores textuais de inputs para o processo Node.js. Checkbox e radio enviam apenas estado booleano. Select e input textual enviam apenas a indicação de que houve alteração. O conteúdo de mensagens, DOM integral, cookies, storages, cabeçalhos, uploads e respostas de rede não é capturado.

Para evitar duplicidade, inputs textuais são observados no evento `input`, enquanto checkbox, radio e select são registrados no evento `change`. O texto digitado nunca é incluído no JSONL.
