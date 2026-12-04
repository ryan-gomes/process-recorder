# Segurança e privacidade

## Decisões obrigatórias

1. Os dados ficam somente no disco local.
2. Não há cliente HTTP de telemetria nem envio automático.
3. O navegador é iniciado em perfil temporário e isolado por padrão. O uso de um perfil existente só ocorre por meio do `INICIAR-COM-PERFIL.bat`, após escolha explícita do operador e confirmação do caminho.
4. Cookies, storages, headers, corpos HTTP e screenshots não são lidos.
5. A captura de teclado não é registrada.
6. Campos classificados como sensíveis nunca têm seus valores persistidos.
7. URLs têm query string e fragmento removidos.
8. JSONL é escrito incrementalmente; o resumo é atualizado por substituição atômica.
9. A pasta de dados é ignorada pelo Git.

## Classificação conservadora

A classificação considera `type`, `name`, `id`, `autocomplete`, `placeholder`, label e atributos próximos. Sinais como `password`, `token`, `secret`, `captcha`, `cpf`, `cnpj`, `senha`, `email`, `telefone`, `banco`, `conta`, `documento`, `arquivo`, `upload`, `auth` e similares provocam omissão do valor. Se não houver evidência de que o valor é seguro, ele é omitido.

Esta heurística é uma camada de redução de risco, não uma garantia de anonimização. O operador deve pausar antes de dados que não possam ser registrados.

## Perfil existente do Chrome

O perfil existente pode ser necessário para preservar favoritos, extensões ou sessões já disponíveis ao operador. Essa opção não significa que cookies, tokens ou credenciais passam a ser gravados pelo Process Recorder: eles continuam fora do contrato de eventos. Entretanto, o diretório do perfil contém dados administrados pelo próprio Chrome e deve permanecer fora do Git, de compartilhamentos e de cópias não autorizadas. Todas as janelas do Chrome devem estar fechadas antes de o perfil ser aberto pelo Playwright.

## O que revisar antes de produção

- Permissões do diretório de dados no Windows.
- Política de retenção e exclusão de processos antigos.
- Antivírus/EDR e diretório escolhido para o perfil temporário.
- Revisão de segurança independente antes de uso com dados reais.
