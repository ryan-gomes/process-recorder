# Process Recorder

Gravador local e conservador de procedimentos manuais realizados no Chrome habitual do operador. A aplicação observa, mediante autorização manual pelo Chrome DevTools MCP, uma aba escolhida e registra eventos técnicos para análise posterior. Ela não automatiza decisões, cliques, preenchimentos, autenticação ou CAPTCHA.

## Estado atual

A integração MCP está em validação incremental. A conexão autorizada, a listagem de abas, a seleção de uma aba, a observação básica de navegação e a desconexão sem fechar o Chrome foram integradas. A captura de eventos DOM ainda será migrada em etapa posterior.

## Arquitetura

- `src/cli`: interface de terminal e controle da gravação.
- `src/browser/chrome-mcp-client.js`: cliente MCP com allowlist de ferramentas.
- `src/browser/chrome-connection.js`: ciclo de vida, listagem e seleção da aba.
- `src/browser/mcp-browser-monitor.js`: observação da aba selecionada.
- `src/process`: processos, segmentos, pausa, retomada e recuperação.
- `src/security`: sanitização de URLs e classificação conservadora de valores.
- `src/reports`: JSONL incremental, resumo e relatório HTML.
- `tests`: testes automatizados e páginas locais de demonstração.

A conexão MCP não é convertida em Playwright ou CDP direto. O cliente usa o protocolo MCP por `stdio` e mantém os identificadores temporários das abas somente em memória.

## Requisitos

- Windows 10/11 ou Linux/macOS para desenvolvimento.
- Node.js 20 ou superior.
- Google Chrome 144 ou superior.
- npm disponível.

## Instalação e autorização

```bash
npm install
```

No Chrome habitual, abra:

```text
chrome://inspect/#remote-debugging
```

Habilite o remote debugging e confirme manualmente a autorização apresentada pelo Chrome. Mantenha uma aba comum `http://` ou `https://` aberta para seleção. O Process Recorder não cria outro perfil, não inicia uma segunda instância e não fecha o navegador habitual.

O servidor oficial usado nesta integração é fixado na versão `1.16.0`. Para testar outra versão de forma controlada, defina `PROCESS_RECORDER_MCP_VERSION` antes de iniciar.

## Uso

```bash
npm start
```

O operador escolhe entre iniciar uma gravação nova, retomar uma existente, consultar gravações ou abrir a ajuda. Ao iniciar ou retomar, o programa conecta ao Chrome, lista as abas, solicita a seleção manual e confirma a aba acompanhada.

Durante a gravação, o menu oferece pausa, retomada, status, ajuda e finalização. Nesta fase, o monitor registra abertura lógica, navegação, alteração de título, cliques e alterações seguras de campos. A desconexão encerra apenas a sessão MCP; o Chrome continua aberto.

## Dados gerados

Por padrão, os arquivos ficam em `dados/processos/PROC-.../`:

- `segmento-001.jsonl`, `segmento-002.jsonl`: eventos incrementais.
- `resumo.json`: metadados, estado e contagens.
- `relatorio.html`: relatório consolidado.

Esses diretórios são ignorados pelo Git. Não remova essa regra sem revisão de privacidade.

## Segurança

A aplicação não registra cookies, `localStorage`, `sessionStorage`, cabeçalhos, corpos HTTP, screenshots, teclas individuais, senhas, tokens, CAPTCHA ou conteúdo de uploads. URLs são persistidas sem query strings e fragmentos. A captura ocorre somente na aba selecionada.

O servidor MCP possui capacidades mais amplas que a allowlist usada pelo Process Recorder. O cliente principal chama somente `list_pages`, `select_page` e `evaluate_script`. A avaliação é usada apenas para listeners passivos na aba selecionada e para obter o título completo da página.

## Testes

```bash
npm test
npm run test:browser
```

Os testes de navegador antigos usam somente páginas locais de demonstração. Os testes da camada MCP usam clientes falsos e não acessam o Chrome habitual.

## Limitações desta fase

A aplicação acompanha uma aba por vez. A seleção de várias abas será avaliada depois da validação da captura. Nesta fase, o monitor registra cliques associados ao elemento interativo mais próximo, alterações de input sem valor, checkbox, radio, select e submissão resumida de formulário. Mensagens dinâmicas ainda não foram migradas.

O monitor depende de polling MCP. Mudanças muito rápidas podem ser consolidadas entre duas consultas. A aba fechada não é substituída automaticamente por outra. Se a conexão for perdida, o processo é preservado como interrompido para retomada posterior mediante nova autorização e seleção explícita.

## Recuperação e parada externa

Se o processo for interrompido enquanto grava, seu resumo ficará como `interrompido` e poderá ser retomado na próxima inicialização. `PARAR-GRAVACAO.bat` continua usando o arquivo `controle.json` para solicitar finalização ou interrupção. Nenhum desses caminhos fecha o Chrome habitual.

Consulte também [`docs/ARQUITETURA-MCP.md`](docs/ARQUITETURA-MCP.md), [`docs/MIGRACAO-MCP.md`](docs/MIGRACAO-MCP.md), [`docs/SECURITY.md`](docs/SECURITY.md) e [`docs/EVENTOS.md`](docs/EVENTOS.md).
