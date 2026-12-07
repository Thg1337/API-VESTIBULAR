# Figuras do ENEM regular 2024–2026

Data: 2026-12-07

Escopo: provas regulares do ENEM 2024, 2025 e 2026, dias 1 e 2, a partir dos PDFs
`PV_impresso` (CD9 para o dia 1 e CD11 para o dia 2). As imagens foram extraídas do
PDF, convertidas para WebP e vinculadas às questões já existentes no banco. IDs,
numeração, enunciados, alternativas e gabaritos não foram alterados.

## Resultado por prova

| Ano | Dia | Questões com figura | Assets | Assets de alternativas |
|---|---:|---:|---:|---:|
| 2024 | 1 | 11 | 13 | 0 |
| 2024 | 2 | 45 | 67 | 20 |
| 2025 | 1 | 18 | 18 | 0 |
| 2025 | 2 | 45 | 73 | 30 |
| 2026 | 1 | 17 | 18 | 0 |
| 2026 | 2 | 45 | 59 | 10 |
| **Total** | | **181** | **248** | **60** |

Os 248 assets ENEM correspondem a 188 figuras de enunciado e 60 figuras de
alternativas visuais. As 60 alternativas estão distribuídas igualmente entre as
letras A–E (12 de cada). Somando os 161 assets que já existiam (FGV/UFRN), o banco
tem 409 assets; com as 2 imagens inline compartilhadas no HTML, o export copia 411
arquivos WebP.

## Exemplos de figuras de enunciado

| Ano/dia | Questão | Variante | Dimensões | URL |
|---|---|---:|---:|---|
| 2024 D1 | 2 | inglês | 712×495 | `/assets/b7/5d571e2bb9d76b601ef73df66a6c13eebd2c7f73e8890496a9fb329a4f2c9b.webp` |
| 2025 D1 | 2 | inglês | 618×813 | `/assets/b7/4fab8ff46852017815dceb87abd4a817a87b485e00b8df135848009bb61d13.webp` |
| 2026 D1 | 2 | espanhol | 725×1012 | `/assets/b6/335f725407db0160fd1ebb98f112a177080209cad3daaa5f195d79f700c0b7.webp` |

As variantes de espanhol de q1–q5 já existem em 2024, 2025 e 2026; em 2025 a
variante foi reparada no banco antes desta extração. Em 2024, as figuras de q2–q4
estão na variante inglesa e a espanhola não tem figura. Em 2025 D1, a q1 de espanhol
tem a charge e a q1 de inglês não tem figura; na q2 a situação se inverte (inglês
com fotografia e espanhol sem figura).

## Alternativas visuais

Todas têm cinco assets, um por letra A–E, e preservam `alternativeLetter` no JSON e
no banco.

| Ano/dia | Questões |
|---|---|
| 2024 D2 | 93, 122, 128, 180 |
| 2025 D2 | 101, 102, 116, 125, 126, 133 |
| 2026 D2 | 100, 179 |

Exemplos de referência: 2024 D2 q93 (heredogramas), 2025 D2 q101 (joaninhas),
2025 D2 q116 (circuitos), 2026 D2 q100 (gráficos) e 2026 D2 q179 (gráficos).

## Decisões de extração

- Caixas cinzas iniciadas por “Descrição da figura…” são texto acessível e foram
  descartadas; a descrição continua em `statement_text` e no `altText` do asset.
- A q40 de 2025 D1 foi descartada: é uma caixa de texto (“Traduzindo o juridiquês”)
  sem figura real.
- A q34 de 2025 D1 foi mantida: apesar de o texto também estar no enunciado, o
  recorte preserva a obra visual “dezenove” e as três fotografias que a compõem.
- Fragmentos de uma mesma figura de enunciado são fundidos com tolerância de 24 pt;
  alternativas visuais não são fundidas.
- Rótulos A–E são detectados em toda a largura, mas filtrados por coluna e por
  grupos/margem para não confundir letras internas das figuras com alternativas.

## Pendências e figuras não associadas

As questões abaixo existem no PDF, mas não têm linha no banco. A extração não pode
vinculá-las sem importar a questão e o gabarito; isso é uma pendência separada de
cobertura textual.

| Ano/dia | Questão | Figuras detectadas | Situação |
|---|---:|---:|---|
| 2024 D2 | 124 | 0 | sem figura; nenhuma imagem perdida |
| 2025 D2 | 115 | 0 | sem figura; nenhuma imagem perdida |
| 2025 D2 | 118 | 0 | sem figura; nenhuma imagem perdida |
| 2025 D2 | 170 | 6 | 6 figuras não vinculadas |
| 2025 D2 | 172 | 0 | sem figura; nenhuma imagem perdida |
| 2026 D2 | 164 | 1 | 1 figura não vinculada |

As variantes de espanhol de q1–q5 existem em 2024, 2025 e 2026; em 2025 a variante
foi reparada no banco antes desta extração. Em 2024, as figuras de q2–q4 estão na
variante inglesa. As duas imagens inline compartilhadas no HTML continuam fora da
tabela `assets` por desenho do contrato do export.

## Validação

- 248 assets ENEM, 5,77 MB de WebP, sem hashes ou URLs duplicados.
- Segunda execução do extrator reutilizou todos os assets e não criou duplicatas.
- `pnpm typecheck`, `pnpm lint`, `pnpm test` (60 testes) e `pnpm audit:assets`
  passaram.
- `pnpm audit:assets`: 411 referências, 411 arquivos, 0 faltando, 0 não referenciados.
- Export estático: 93 provas, 7.238 questões, 35.878 alternativas e 409 assets.
- Smoke test da API Node: q2 de 2024 (inglês), q2 de 2025 (inglês) e q2 de 2026
  (espanhol) retornaram `hasImage: true` e o asset correto; q93/2024, q101/2025 e
  q100/2026 retornaram as cinco letras A–E.
- Teste visual em Firefox headless, servindo `dist-static` em
  `/API-VESTIBULAR/`: 20 imagens carregadas, incluindo uma figura de enunciado de
  cada ano e as alternativas visuais A–E de 2024, 2025 e 2026.
