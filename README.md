# Process Recorder

Gravador local e conservador de procedimentos manuais realizados em navegadores. A aplicação observa uma instância controlada do Chrome/Chromium e registra eventos técnicos suficientes para analisar posteriormente um processo operacional. Ela **não automatiza decisões, cliques, preenchimentos, autenticação ou CAPTCHA**.

> **Estado da entrega:** MVP funcional em Node.js + Playwright. A captura é local, incremental e orientada à privacidade. Testes devem usar somente ambientes locais ou de demonstração.

## Arquitetura proposta

- `src/cli`: interface de terminal e comandos durante a gravação.
- `src/process`: ciclo de vida de processo e segmentos, incluindo recuperação.
- `src/browser`: inicialização do navegador e observação das páginas.
- `src/capture`: coleta de eventos DOM e navegação.
- `src/security`: sanitização de URLs, metadados e política conservadora de valores.
- `src/reports`: gravação JSONL, resumo JSON e relatório HTML.
- `tests`: testes automatizados e página HTML de demonstração.

O modelo de dados separa **processo** (demanda completa), **segmento** (período contínuo de gravação) e **evento** (interação individual). Cada evento é escrito imediatamente em uma linha JSONL, reduzindo perda em encerramentos inesperados.

## Pré-requisitos

- Windows 10/11 ou Linux/macOS para desenvolvimento.
- Node.js 20 ou superior.
- Chrome instalado no Windows, ou Chromium gerenciado pelo Playwright.

## Instalação para desenvolvimento

```bash
npm install
npx playwright install chromium
```

No Windows, execute somente `INICIAR.bat`. Na primeira execução ele prepara as dependências e abre uma instância própria do Chrome com o perfil persistente configurado em `%LOCALAPPDATA%\ProcessRecorder\ChromeProfile`. O Chrome pessoal pode continuar aberto porque essa instância usa outro diretório de dados.

## Uso

```bash
npm start
```

Depois de iniciar a gravação, um menu numerado é reapresentado continuamente. O operador pode escolher:

- `1 - Pausar`: fecha o segmento atual, registra o intervalo e mantém o navegador aberto.
- `2 - Retomar`: cria novo segmento com o mesmo processo.
- `3 - Status`: mostra estado, segmento e quantidade de eventos.
- `4 - Ajuda`: mostra os comandos disponíveis.
- `5 - Finalizar`: encerra o processo e gera/atualiza o relatório.

O perfil do Process Recorder é persistente: o operador pode fazer login manualmente na primeira utilização e a sessão ficará disponível nas próximas gravações. Esse perfil é separado do Chrome pessoal. Para usar outro caminho, edite a linha `PROCESS_RECORDER_PROFILE_PATH` no `INICIAR.bat` antes da execução.


O navegador agora é iniciado com viewport responsivo e solicitação de janela maximizada. Toda autenticação necessária deve ser feita manualmente pelo operador. Nunca digite credenciais em ambientes de teste que possam ser compartilhados.

Quando uma URL, título ou elemento indicar CAPTCHA ou validação humana, o relatório registra apenas um evento `human_validation_detected` com a orientação de intervenção manual. O conteúdo da validação não é capturado. A URL de navegação é sanitizada antes de ser gravada, inclusive no campo `navigation.url`.

## Dados gerados

Por padrão ficam em `dados/processos/PROC-.../`:

- `segmento-001.jsonl`, `segmento-002.jsonl`: eventos incrementais, um JSON por linha.
- `resumo.json`: metadados, estado e contagens.
- `relatorio.html`: relatório consolidado legível no navegador.

O nome do procedimento, a descrição e a observação inicial informados no cadastro ficam no `resumo.json`, nos campos `name`, `description` e `initialNote`. Eles não são repetidos em cada linha do JSONL porque são metadados do processo, e não eventos individuais.

Esses diretórios são ignorados pelo Git. Não remova essa regra sem uma revisão de privacidade e sem anonimizar os dados.

Se a janela do controle desaparecer ou ficar inacessível, abra `PARAR-GRAVACAO.bat`. Ele localiza gravações ativas e permite escolher entre finalizar gerando o relatório ou interromper preservando a sessão para retomada. A aplicação também monitora o arquivo temporário `controle.json` dentro do diretório do processo.

## Política de segurança

A primeira versão não registra cookies, `localStorage`, `sessionStorage`, cabeçalhos, corpos HTTP, screenshots, teclas individuais, senhas, tokens, CAPTCHA ou conteúdo de uploads. URLs são persistidas sem query string e fragmento. Valores de formulário só são registrados quando a classificação é claramente segura; valores incertos são omitidos.

A captura ocorre somente na instância aberta pela aplicação. Durante `PAUSAR`, a fila de eventos do navegador é descartada e nenhum evento ocorrido no intervalo é persistido. Isso é deliberado: o intervalo pode conter CAPTCHA, autenticação ou intervenção humana que não deve entrar no log.

Leia também [`docs/SECURITY.md`](docs/SECURITY.md) e [`docs/EVENTOS.md`](docs/EVENTOS.md).

## Testes

```bash
npm test
npm run test:browser
```

Os testes de navegador usam [`tests/fixtures/test-page.html`](tests/fixtures/test-page.html), sem dados reais. O teste browser pode exigir `npx playwright install chromium`.

## Exemplos

Os arquivos em [`examples/`](examples/) mostram um resumo JSON, um segmento JSONL e um relatório HTML produzidos com dados totalmente fictícios e sanitizados.

## Recuperação

Se o processo for interrompido enquanto estava gravando, o resumo ficará com estado `interrompido` e o segmento em `interrompido`. Na próxima inicialização, o processo será listado para retomada mediante confirmação. Nenhuma gravação é retomada automaticamente.

## Empacotamento Windows

O código inclui somente `INICIAR.bat` para inicialização e `PARAR-GRAVACAO.bat` para controle de emergência. A geração de um `.exe` pode ser adicionada em uma etapa de distribuição usando, por exemplo, `pkg` ou `@yao-pkg/pkg`, após validar a política de distribuição do Playwright e do navegador. Esta entrega não finge fornecer um executável que ainda não foi compilado.

## Limitações conhecidas

- A observação de páginas depende das APIs DOM disponíveis e pode não identificar semanticamente componentes desenhados em canvas ou shadow DOM fechado.
- Mensagens dinâmicas são amostradas por seletor e agrupadas; nem toda mutação visual é registrada.
- A URL sanitizada perde parâmetros e fragmentos por segurança.
- O título e alguns metadados podem mudar entre o evento e a persistência.
- O monitor não interpreta se um clique é uma etapa válida; essa classificação é posterior.
- A aplicação não captura o conteúdo integral de formulários nem de documentos.
- Aberturas criadas por downloads, pop-ups bloqueados ou ações fora da instância podem não aparecer.

## Entrega e responsabilidade

Antes de usar em portais governamentais, faça revisão jurídica, de segurança e de governança de dados. O operador é responsável por pausar a gravação antes de inserir informações que não devem ser documentadas.
