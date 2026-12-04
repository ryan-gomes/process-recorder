# Contrato de eventos

Cada linha de `segmento-XXX.jsonl` é um objeto JSON com `processId`, `segmentId`, `eventId`, `timestamp`, `type`, `page` e, quando aplicável, `element`, `form`, `navigation` ou `message`.

Tipos previstos:

- `page_opened`, `navigation`, `page_closed`, `title_changed`
- `click`
- `input_changed`, `checkbox_changed`, `radio_changed`, `select_changed`
- `form_submit`
- `ui_message`
- `human_validation_detected`: indica CAPTCHA ou outra validação humana por metadados, sem registrar a resposta ou o conteúdo da validação.
- `segment_paused`, `segment_resumed`, `process_finalized`, `segment_interrupted`

`page.url` e `navigation.url` são sanitizadas para manter somente protocolo, host e caminho. `page.domain` é o hostname. Elementos possuem tag, id, classes, name, type, placeholder, label, texto visível limitado e seletor quando confiável. Valores de campos não são padrão: só aparecem como `valueState` quando a política os classifica como seguros.

Exemplo sanitizado:

```json
{"processId":"PROC-20261203-001","segmentId":"SEG-001","eventId":"EVT-000001","timestamp":"2026-12-03T21:00:00.123Z","type":"click","page":{"url":"https://demo.local/form","domain":"demo.local","title":"Página de teste"},"element":{"tag":"button","id":"enviar","text":"Enviar","selector":"#enviar"}}
```

Os nomes dos campos são registrados como metadados para ajudar na análise, mas os valores são omitidos quando há indício de senha, token, autenticação, documento, cadastro, fiscal, financeiro, telefone, e-mail, endereço, arquivo ou quando a classificação é incerta.
