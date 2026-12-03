# Manual rápido do operador

## Antes de começar

1. Feche outras janelas do Chrome que não façam parte do procedimento.
2. Abra `INICIAR.bat` (Windows) ou execute `npm start` em ambiente de desenvolvimento.
3. Escolha **1 - Iniciar nova gravação**.
4. Informe o nome do procedimento. A descrição e a observação inicial são opcionais.

## Durante o procedimento

Faça todas as ações manualmente no navegador aberto pela ferramenta. O Process Recorder somente observa e documenta; ele nunca deve clicar ou preencher por você.

Digite `STATUS` para verificar o estado. Digite `AJUDA` para relembrar os comandos.

## Pausar

Antes de uma CAPTCHA, autenticação, intervenção de segurança ou qualquer trecho que não deve ser registrado, digite `PAUSAR` e informe o motivo se desejar. O navegador pode permanecer aberto. Eventos ocorridos durante a pausa serão descartados.

## Retomar

Depois de concluir a intervenção, digite `RETOMAR`. Um novo segmento será criado e o processo continuará com o mesmo identificador.

## Finalizar

Quando a demanda inteira terminar, digite `FINALIZAR`. Não use `PAUSAR` como substituto de finalização. A ferramenta escreverá o resumo e o relatório HTML na pasta do processo.

## Se a aplicação fechar inesperadamente

Abra novamente e escolha **2 - Retomar gravação existente**. Confirme o processo interrompido. Uma nova janela isolada poderá ser aberta, e uma nova autenticação manual pode ser necessária.

## Regras essenciais

- Nunca compartilhe a pasta `dados/processos` por e-mail ou GitHub.
- Nunca use a ferramenta para contornar CAPTCHA ou autenticação.
- Não digite dados reais em páginas de teste.
- Para proteger um trecho, pause antes de executá-lo.
