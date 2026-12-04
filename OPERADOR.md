# Manual rápido do operador

## Antes de começar

1. Abra `INICIAR.bat` (Windows) ou execute `npm start` em ambiente de desenvolvimento.
2. A aplicação abrirá uma instância própria do Chrome usando o perfil persistente configurado em `%LOCALAPPDATA%\ProcessRecorder\ChromeProfile`. O Chrome pessoal pode continuar aberto.
3. Na primeira utilização, faça manualmente os logins necessários nessa instância própria.
4. Escolha **1 - Iniciar nova gravação**.
5. Informe o nome do procedimento. A descrição e a observação inicial são opcionais.
6. O nome, a descrição e a observação ficam salvos no `resumo.json` do processo.

O nome, a descrição e a observação inicial ficam salvos em `dados/processos/PROC-.../resumo.json`, nos campos `name`, `description` e `initialNote`.

## Durante o procedimento

Faça todas as ações manualmente no navegador aberto pela ferramenta. O Process Recorder somente observa e documenta; ele nunca deve clicar ou preencher por você.

Durante a gravação, o menu numerado aparece novamente. Escolha `1` para pausar, `2` para retomar, `3` para consultar o status, `4` para ajuda e `5` para finalizar.

## Pausar

Antes de uma CAPTCHA, autenticação, intervenção de segurança ou qualquer trecho que não deve ser registrado, escolha `1` e informe o motivo se desejar. O navegador pode permanecer aberto. Eventos ocorridos durante a pausa serão descartados. Quando a página indicar uma validação humana, a ferramenta registra somente que uma intervenção foi detectada; ela não registra a resposta.

## Retomar

Depois de concluir a intervenção, escolha `2`. Um novo segmento será criado e o processo continuará com o mesmo identificador.

## Finalizar

Quando a demanda inteira terminar, escolha `5` e confirme. Não use `PAUSAR` como substituto de finalização. A ferramenta escreverá o resumo e o relatório HTML na pasta do processo.

## Se a aplicação fechar inesperadamente

Abra novamente e escolha **2 - Retomar gravação existente**. Confirme o processo interrompido. Uma nova janela isolada poderá ser aberta, e uma nova autenticação manual pode ser necessária.

Se a janela do controle estiver inacessível, abra `PARAR-GRAVACAO.bat`. Escolha a gravação ativa e selecione finalizar para gerar o relatório ou interromper para preservar a sessão para retomada. O utilitário possui um fallback direto caso a aplicação principal não responda.

## Regras essenciais

- Nunca compartilhe a pasta `dados/processos` por e-mail ou GitHub.
- Nunca use a ferramenta para contornar CAPTCHA ou autenticação.
- Não digite dados reais em páginas de teste.
- Para proteger um trecho, pause antes de executá-lo.
