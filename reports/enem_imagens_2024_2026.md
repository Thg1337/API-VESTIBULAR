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
| 2024 | 2 | 49 | 70 | 20 |
| 2025 | 1 | 18 | 18 | 0 |
| 2025 | 2 | 46 | 79 | 35 |
| 2026 | 1 | 17 | 18 | 0 |
| 2026 | 2 | 46 | 60 | 10 |
| **Total** | | **187** | **258** | **65** |

Os 258 assets ENEM correspondem a 193 figuras de enunciado e 65 figuras de
alternativas visuais. As 65 alternativas estão distribuídas igualmente entre as
letras A–E (13 de cada). Somando os 161 assets que já existiam (FGV/UFRN), o banco
tem 419 assets; com as 2 imagens inline compartilhadas no HTML, o export copia 421
arquivos WebP.

> Atualização posterior (2026-12-07): o lote de imagens antigas elevou o banco
> local para **423 assets/430 WebP**. Ver `reports/imagens_correcoes_2026_12.md`.

## Exemplos de figuras de enunciado

| Ano/dia | Questão | Variante | Dimensões | URL |
|---|---|---:|---:|---|
| 2024 D1 | 2 | inglês | 712×495 | `/assets/b7/5d571e2bb9d76b601ef73df66a6c13eebd2c7f73e8890496a9fb329a4f2c9b.webp` |
| 2025 D1 | 2 | inglês | 618×813 | `/assets/b7/4fab8ff46852017815dceb87abd4a817a87b485e00b8df135848009bb61d13.webp` |
| 2026 D1 | 2 | espanhol | 725×1012 | `/assets/b6/335f725407db0160fd1ebb98f112a177080209cad3daaa5f195d79f700c0b7.webp` |

As variantes de espanhol de q1–q5 já existem em 2024, 2025 e 2026; em 2025 a
variante foi reparada no banco antes desta extração. Em 2024, as figuras de q2–q4
estão na variante inglesa e a espanhola não tem figura. Em 2025 D1, a extração
original rotulava os dois blocos como inglês e o segundo sobrescrevia as
alternativas do primeiro; o lote foi corrigido para manter as alternativas
próprias de cada idioma e os gabaritos oficiais (inglês E/A/D/D/D; espanhol
D/C/B/A/D). A charge de q1 está na variante espanhola e a fotografia de q2 na
variante inglesa.

Na auditoria final de 2024 D2, o esquema de nitrogênio/carbono foi movido da q102
para a q103 (a q102 ficou com o fluxograma de saneamento); as tabelas oficiais de
q147 (visor com carinhas), q151 (preços X/Y) e q171 (Cifra de César) foram
recuperadas; as cinco setas A–E da q122 foram refeitas em fundo branco, sem a tarja
cinza da descrição; e o asset da q110 foi recomposto com a ilustração e o esquema,
sem a caixa cinza intermediária. Com isso, 2024 D2 passou a 49 questões com figura
e 70 assets.

**Atenção:** não reexecutar `tools/pdf-ingest/attach_enem_images.py` para 2024 D2.
O script ainda reproduz o recorte antigo da q102 e não conhece os ajustes manuais
q102→q103, q147, q151, q171, q110 e q122. Se for necessário repetir a extração,
reaplicar `fix_q103.py`, `fix_2024_tables.py`, `fix_q171.py` e `fix_q110_q122.py`
(cópias em `C:\Users\thg\AppData\Local\Temp\opencode\`) e reexportar. O teste de
idempotência do relatório é anterior a esses ajustes.

## Alternativas visuais

Todas têm cinco assets, um por letra A–E, e preservam `alternativeLetter` no JSON e
no banco.

| Ano/dia | Questões |
|---|---|
| 2024 D2 | 93, 122, 128, 180 |
| 2025 D2 | 101, 102, 116, 125, 126, 133, 170 |
| 2026 D2 | 100, 179 |

Exemplos de referência: 2024 D2 q93 (heredogramas), 2025 D2 q101 (joaninhas),
2025 D2 q116 (circuitos), 2025 D2 q170 (gráficos de produção de soja), 2026 D2
q100 (gráficos) e 2026 D2 q179 (gráficos).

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

## Questões ausentes e anuladas

As seis questões que não tinham linha no banco foram importadas em 2026-12-07:

- **2024 D2 q124**, **2025 D2 q115/q118/q172** e **2026 D2 q164** estão
  **anuladas** no gabarito oficial do INEP. Foram armazenadas com
  `status = 'anulada'`, `answer = NULL`, nenhuma alternativa correta e
  `answer_verified = 1`, sem inventar gabarito.
- **2025 D2 q170** é válida (gabarito **A**), mas a extração original havia
  perdido a alternativa E e marcado a questão como inválida. A alternativa foi
  recuperada do PDF e a questão recebeu o quadro do enunciado e os cinco gráficos
  A–E.
- **2026 D2 q164** é anulada, mas tem a figura do quadro de classificação; o asset
  foi vinculado mesmo com a questão anulada.

Os textos de q118 e q164 vieram do JSON NVDA já usado na importação (fórmula
descrita em palavras e times como “time 1–6”). Um patch mais literal do PDF foi
gerado em `data/tmp/missing_questions_patch.json` (fórmula `n = 10 log10(I/I0)` e
times I–VI), mas não foi aplicado para não alterar enunciados/alternativas já
existentes nesta rodada.

Com isso, a cobertura textual do INEP 2024–2026 passa a **555/555 questões** e a
cobertura de figuras para **187 questões**. A q118 não tem gabarito porque está
anulada oficialmente; não é uma pendência de extração.

As variantes de espanhol de q1–q5 existem em 2024, 2025 e 2026; em 2025 a variante
foi reparada no banco antes desta extração. Em 2024, as figuras de q2–q4 estão na
variante inglesa. As duas imagens inline compartilhadas no HTML continuam fora da
tabela `assets` por desenho do contrato do export.

## Validação

- 258 assets ENEM, sem hashes ou URLs duplicados.
- 21 `altText` corrigidos para figuras com duas imagens ou descrições plurais;
  nenhuma imagem, hash ou URL foi alterada.
- A segunda execução do extrator, antes dos ajustes manuais de 2024 D2, reutilizou
  os assets e não criou duplicatas; o extrator atual ainda não reproduz esses
  ajustes (ver aviso acima).
- `pnpm typecheck`, `pnpm lint`, `pnpm test` (61 testes) e `pnpm audit:assets`
  passaram.
- `pnpm audit:assets`: 421 referências, 421 arquivos, 0 faltando, 0 não referenciados.
- Export estático: 93 provas, 7.244 questões, 35.908 alternativas e 419 assets.
- Smoke test da API Node: q2 de 2024 (inglês), q2 de 2025 (inglês) e q2 de 2026
  (espanhol) retornaram `hasImage: true` e o asset correto; q93/2024, q101/2025 e
  q100/2026 retornaram as cinco letras A–E.
- Teste visual em Firefox headless, servindo `dist-static` em
  `/API-VESTIBULAR/`: 20 imagens carregadas, incluindo uma figura de enunciado de
  cada ano e as alternativas visuais A–E de 2024, 2025 e 2026.
