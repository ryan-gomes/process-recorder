# Chrome MCP Connection Test

PoC que validou a conexão do Process Recorder com o Chrome habitual usando o servidor oficial `chrome-devtools-mcp` como intermediário local pelo protocolo MCP/stdio. A camada validada agora está sendo incorporada à aplicação principal.

## O que esta PoC faz

1. Inicia localmente o servidor oficial com `--autoConnect`.
2. Aguarda a autorização manual que o Chrome apresentar.
3. Chama somente `list_pages` para listar abas.
4. Mostra número temporário, título e URL sem query string nem fragmento.
5. Permite selecionar manualmente uma aba usando `select_page`.
6. Consulta `list_pages` a cada segundo e informa mudanças de título/URL da aba selecionada.
7. Fecha somente a sessão MCP; não fecha o Chrome.

O cliente não chama `navigate_page`, `new_page`, `close_page`, `evaluate_script`, ferramentas de clique, preenchimento, screenshot, rede, cookies ou armazenamento.

## Requisitos

- Windows 10/11.
- Node.js 20 ou superior.
- npm disponível.
- Chrome 144 ou superior com o fluxo oficial habilitado em `chrome://inspect/#remote-debugging`.
- Acesso à instalação do pacote npm oficial na primeira execução.

## Execução

No PowerShell, dentro desta pasta:

```powershell
npm install
npm test
npm start
```

A aplicação exibirá a instrução para autorizar manualmente a conexão. Não clique, preencha ou navegue pela aplicação; apenas autorize a conexão no diálogo do Chrome, se ele aparecer. Depois escolha o número da aba e navegue manualmente nela para verificar o evento apresentado no terminal. Para encerrar, digite `S` e pressione Enter. Após a autorização, a PoC aguarda até dez segundos pela lista de abas.

## Permitir a conexão de depuração

Antes de executar a PoC, abra no Chrome habitual o endereço oficial:

```text
chrome://inspect/#remote-debugging
```

Nessa tela, habilite o remote debugging seguindo as opções apresentadas pelo Chrome. Quando surgir a caixa de autorização, confirme manualmente a permissão. A PoC não aprova a solicitação automaticamente.

Também é necessário manter pelo menos uma aba comum aberta, por exemplo uma página iniciada por `https://` ou `http://`. A página `chrome://inspect/#remote-debugging` é a tela de configuração e não deve ser usada como a única aba do teste.

## Segurança e privacidade

O servidor MCP oficial tem capacidades muito amplas. Esta PoC restringe seu próprio cliente chamando somente duas ferramentas de leitura/seleção, mas o processo do servidor ainda é um componente privilegiado que deve ser executado apenas em computador confiável. A PoC desativa as estatísticas de uso e a verificação automática de atualizações do MCP.

A PoC não lê cookies, tokens, storages, cabeçalhos, formulários, senhas ou conteúdo integral das páginas. Não grava logs nem endpoints. URLs são sanitizadas antes da exibição. Nenhuma navegação é iniciada pela PoC.

## Resultado esperado

Se a autorização e o MCP funcionarem, esta PoC poderá comprovar o fluxo completo de conexão, listagem, seleção, observação de navegação e desconexão. Isso seria uma conexão via MCP, não uma conexão Playwright/CDP direta.

Se falhar, a mensagem deve ser preservada no terminal sem tentar portas alternativas. Erros comuns incluem Chrome sem remote debugging autorizado, versão incompatível, pacote MCP indisponível, autorização recusada ou política administrativa. Se o servidor responder, mas não listar abas, confirme que existe uma aba comum `http://` ou `https://` aberta no perfil padrão do Chrome. O `autoConnect` não permite escolher outro perfil nesta PoC.

## Investigação oficial

- [Chrome DevTools MCP](https://github.com/ChromeDevTools/chrome-devtools-mcp)
- [Uso avançado e autoConnect](https://github.com/ChromeDevTools/chrome-devtools-mcp/blob/main/docs/advanced-usage.md)
- [Referência de ferramentas](https://github.com/ChromeDevTools/chrome-devtools-mcp/blob/main/docs/tool-reference.md)
- [Cliente MCP por stdio](https://modelcontextprotocol.io/docs/develop/build-client)

## O que foi implementado, testado e ainda não comprovado

**Implementado:** cliente MCP/stdio, chamada restrita a `list_pages` e `select_page`, sanitização, seleção manual, observação por polling, tratamento de erro e desconexão.

**Testado localmente:** testes unitários de sanitização e filtragem das páginas, sem Chrome real.

**Teste Windows inicial:** o servidor MCP iniciou, a autorização foi exibida e `list_pages` respondeu, mas nenhuma aba web foi retornada. A primeira versão também passou `--no-update-checks`, opção rejeitada pela versão atual do pacote; a correção remove essa flag e mantém a desativação por variáveis de ambiente documentadas.

**Teste real confirmado pelo operador no Windows:** autorização, listagem de abas, seleção, navegação manual e desconexão sem fechar o Chrome.

**Próxima etapa:** a captura DOM e a seleção de várias abas serão desenvolvidas somente depois da validação da integração básica na aplicação principal.

O código de referência desta PoC foi incorporado gradualmente à aplicação principal. A pasta permanece durante a migração para preservar os testes e a documentação da conexão validada.
