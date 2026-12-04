# Manual rápido do operador

## Antes de começar

1. Para o uso recomendado, abra `INICIAR.bat` (Windows) ou execute `npm start` em ambiente de desenvolvimento. Esse caminho usa um perfil isolado.
2. Se precisar dos favoritos ou sessões já existentes, feche todas as janelas do Chrome e abra `INICIAR-COM-PERFIL.bat`. Não abra os dois inicializadores ao mesmo tempo.
3. Escolha **1 - Iniciar nova gravação**.
4. Informe o nome do procedimento. A descrição e a observação inicial são opcionais.
5. O `INICIAR-COM-PERFIL.bat` solicitará confirmação do caminho e do uso do perfil existente.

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

## Regras essenciais

- Nunca compartilhe a pasta `dados/processos` por e-mail ou GitHub.
- Nunca use a ferramenta para contornar CAPTCHA ou autenticação.
- Não digite dados reais em páginas de teste.
- Para proteger um trecho, pause antes de executá-lo.
