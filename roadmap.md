## Roadmap

### Fase 1 — Base do app

1. Setup Vite + React + TS
2. Layout principal
3. Navegação entre tools
4. Dropzone compartilhado
5. Lista de arquivos
6. Estados vazios / loading / erro

### Fase 2 — Merge

7. Seleção de múltiplos PDFs
8. Reordenação de arquivos
9. Merge de PDFs
10. Download do arquivo final

### Fase 3 — Split

11. Seleção de 1 PDF
12. Split por páginas individuais
13. Split por range
14. Validação de input
15. Download dos arquivos gerados

### Fase 4 — Compress

16. Seleção de 1 PDF
17. Níveis de compressão
18. Exibir tamanho original
19. Exibir tamanho final
20. Download do PDF comprimido

### Fase 5 — Polimento de MVP

21. Melhorias de UX
22. Mensagens de privacidade/local-first
23. Ajustes visuais
24. Tratamento melhor de erros
25. Teste manual dos fluxos principais

### Fase 6 — Pós-launch rápido

26. PDF → image
27. Image → PDF
28. Batch processing
29. Refinar compressão real
30. Preparar arquitetura para portar pra Electron

## Ordem ideal de execução

* Base
* Merge
* Split
* Compress
* Polish
* Converts
* Batch

## Observação importante

Na prática, **compress** pode ser a parte mais chata do MVP. Então a ordem real de risco é:

* Merge = mais fácil
* Split = ok
* Compress = pode dar trabalho

Ou seja: se quiser validar rápido, fecha **merge + split + UX boa** primeiro. Depois entra em compress.