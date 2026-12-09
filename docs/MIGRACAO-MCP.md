# Migração incremental para MCP

## Integrado nesta fase

- Conexão autorizada com o Chrome habitual.
- Listagem e seleção manual de uma aba.
- URL sanitizada antes do evento.
- Eventos `page_opened`, `navigation`, `title_changed` e `page_closed`.
- Pausa e retomada sem fechar o Chrome.
- Desconexão MCP sem encerrar abas ou perfil.
- Preservação do `ProcessManager`, `EventLogger` e exportação existentes.

O servidor `chrome-devtools-mcp` é iniciado na versão fixa `1.16.0`. O cliente MCP usa `@modelcontextprotocol/client` na versão fixa registrada no `package.json` e no lockfile.

## Ainda não migrado

A captura de cliques, inputs, checkbox, radio, select, formulários, mensagens e detecção de validação humana continua fora do monitor MCP. O monitor antigo do Playwright permanece no repositório apenas para os testes e para a compatibilidade temporária, mas deixa de ser usado pelo fluxo principal.

Antes de adicionar captura DOM, será necessário verificar a ferramenta oficial de avaliação de script, seu esquema, o identificador de página, a instalação de observadores passivos, a recuperação dos eventos e os riscos de transportar valores para o processo Node.js.
