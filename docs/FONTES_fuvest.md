# Fontes oficiais — Fuvest

Páginas oficiais lidas (URLs reais, descobertas a partir de `https://www.fuvest.br`):

- `https://www.fuvest.br/acervo/`
- `https://www.fuvest.br/acervo-vestibular/` — índice de anos de 1977 a 2026
- `https://www.fuvest.br/acervo-vestibular-2026/` — exemplo de página anual com PDFs
- `https://www.fuvest.br/politica-de-privacidade/`
- `https://www.fuvest.br/robots.txt`

## PDFs listados na página oficial de 2026 (exemplo real)

1ª fase:

- `https://www.fuvest.br/wp-content/uploads/fuvest2026-fase1-prova-V1.pdf`
- `https://www.fuvest.br/wp-content/uploads/fuvest2026-fase1-prova-V2.pdf`
- `https://www.fuvest.br/wp-content/uploads/fuvest2026-fase1-prova-V3.pdf`
- `https://www.fuvest.br/wp-content/uploads/fuvest2026-fase1-prova-V4.pdf`
- `https://www.fuvest.br/wp-content/uploads/fuvest2026-fase1-gabarito.pdf`

2ª fase:

- `https://www.fuvest.br/wp-content/uploads/fuvest2026-fase2-dia1-prova.pdf`
- `https://www.fuvest.br/wp-content/uploads/fuvest2026-fase2-dia1-respostas-esperadas.pdf`
- `https://www.fuvest.br/wp-content/uploads/fuvest2026-fase2-dia1-abordagem-esperada-redacao.pdf`
- `https://www.fuvest.br/wp-content/uploads/fuvest2026-fase2-dia2-prova.pdf`
- `https://www.fuvest.br/wp-content/uploads/fuvest2026-fase2-dia2-respostas-esperadas-matematica.pdf`
- `https://www.fuvest.br/wp-content/uploads/fuvest2026-fase2-dia2-respostas-esperadas-fisica.pdf`
- `https://www.fuvest.br/wp-content/uploads/fuvest2026-fase2-dia2-respostas-esperadas-quimica.pdf`
- `https://www.fuvest.br/wp-content/uploads/fuvest2026-fase2-dia2-respostas-esperadas-biologia.pdf`
- `https://www.fuvest.br/wp-content/uploads/fuvest2026-fase2-dia2-respostas-esperadas-historia.pdf`
- `https://www.fuvest.br/wp-content/uploads/fuvest2026-fase2-dia2-respostas-esperadas-geografia.pdf`

## Situação

- Licença: **INCERTO** (não há termo oficial de reuso), com publicação autorizada pelo responsável do projeto em 2026-12-06; `publish = 1` no banco.
- Ingestão concluída: **3.104 questões em 57 exames/dias**, 2.987 com gabarito verificado; PDFs processados um por vez em `data/tmp` e apagados. Restam 114 questões não anuladas sem gabarito (105 de 1977 e 9 de 1985), além de 3 anuladas. As 52 lacunas de 1999–2004 e as 82 alternativas vazias em 38 questões foram recuperadas em 2026-12-09.
- OCR local (Tesseract 5.4, português) usado somente quando a extração de texto falhou; resultados em `reports/fuvest_ocr.md` e `reports/fuvest_dia1_recuperado.md`.
- A 1ª fase usa 5 alternativas (confirmado nos PDFs). Anos sem gabarito publicado ficam com `answer = null` e `review_status = 'revisar'`. As 14 questões reimportadas de 1993–1996 também permanecem com `review_status = 'revisar'`, apesar de `answer_verified = 1`.
- Cobertura parcial em parte dos anos 1980–1997 por layout em subcolunas ou digitalização de baixa qualidade; nenhum dado foi inventado.
