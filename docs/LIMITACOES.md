# Limitações conhecidas e alternativas

- **Executável `.exe`:** esta entrega inclui `INICIAR.bat`, uma alternativa simples e auditável. O empacotamento deve ser feito depois de validar a distribuição do navegador Playwright.
- **Componentes complexos:** canvas e shadow DOM fechado podem não expor metadados. Alternativa: observação manual e anotação no relatório.
- **Semântica do fluxo:** um clique não é classificado automaticamente como etapa válida. Alternativa: análise posterior dos eventos e observações do operador.
- **Dados sensíveis:** heurísticas não garantem anonimização absoluta. Alternativa: pausar antes do trecho sensível e revisar os arquivos localmente.
- **Páginas muito dinâmicas:** mutações são filtradas para evitar milhares de eventos. Alternativa: usar `STATUS` e observações manuais para contextualizar.
- **Retomada:** ao reabrir, uma nova instância isolada pode exigir autenticação manual. Isso é intencional e evita armazenar credenciais.
- **Relatório:** é um artefato local, não um sistema de workflow ou aprovação. Não há sincronização, envio externo ou análise automática.
