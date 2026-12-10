# Integração com o Chrome habitual via MCP

Esta etapa substitui a inicialização própria do Chrome pela conexão autorizada do Chrome DevTools MCP. O Process Recorder inicia um cliente MCP local por `stdio`, aguarda a autorização manual no Chrome, lista as abas, permite selecionar uma e acompanha somente essa aba.

## Componentes

- `src/browser/chrome-mcp-client.js`: cliente MCP com versão do servidor fixada e allowlist de `list_pages`, `select_page` e `evaluate_script`.
- `src/browser/chrome-connection.js`: ciclo de vida, espera da autorização, listagem e seleção em memória.
- `src/browser/mcp-browser-monitor.js`: polling da aba selecionada, título completo, ciclo de vida e captura passiva filtrada de interações.
- `src/cli/interface.js`: conexão e seleção antes da criação ou retomada do processo.

A aplicação não usa `connectOverCDP()` e não transforma o transporte MCP em Playwright. O Chrome permanece sob controle do operador. O encerramento chama somente `client.close()` do protocolo MCP.

## Escopo desta etapa

Foram integrados conexão, seleção única, navegação, título completo, fechamento lógico da aba, perda de conexão, pausa, retomada e desconexão. A ferramenta `evaluate_script` foi consultada pelo esquema real do servidor `1.16.0` e é usada somente para listeners passivos. O monitor registra cliques, alterações de input sem valor, estados de checkbox e radio, select e submissão resumida de formulário. Mensagens dinâmicas ainda não são capturadas.

Os identificadores MCP das abas são temporários e ficam somente em memória. Eles não entram nos identificadores de processo, segmento ou evento.

## Dependências

A aplicação usa `@modelcontextprotocol/client` com versão exata no `package.json` da raiz. O servidor oficial executado por `npx` também usa versão exata, controlada por `PROCESS_RECORDER_MCP_VERSION` e com padrão documentado no código. O cliente desativa estatísticas de uso e atualizações automáticas por variáveis de ambiente.
