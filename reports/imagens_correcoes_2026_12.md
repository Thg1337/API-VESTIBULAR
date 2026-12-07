# Correções de imagens antigas — 2026-12-07

Lote local, ainda **não publicado**. O objetivo foi recuperar figuras ausentes,
cortadas ou quebradas em provas antigas, sem alterar IDs, numeração, enunciados,
alternativas ou gabaritos.

## ENEM 2023 (enem.dev)

Seis questões usavam `broken-image.svg` remoto ou o placeholder local
"Sorry! This image is broken". Todas foram recortadas dos PDFs oficiais do INEP
(`2023_PV_impresso_D1_CD1.pdf` e `2023_PV_impresso_D2_CD5.pdf`).

| questão | id | página | recorte (pt) | resultado |
|---|---:|---:|---|---|
| q1 espanhol | 1 | D1 CD1 p. 4 | `31.1, 205.8, 277.8, 374.5` | cartaz do filme, 1029×704 |
| q5 inglês | 10 | D1 CD1 p. 3 | `289.5, 82.7, 535.4, 356.6` | cartum com legenda interna, 1025×1142 |
| q44 | 48 | D1 CD1 p. 18 | `37.8, 519.1, 271.1, 722.1` | cartaz da amamentação, 973×847 |
| q56 | 60 | D1 CD1 p. 22 | `31.2, 267.3, 535.7, 421.4` | charge de Laerte, 2103×643 |
| q65 | 69 | D1 CD1 p. 24 | `289.1, 288.1, 535.8, 437.1` | fotografia do MASP, 1029×622 |
| q129 | 133 | D2 CD5 p. 9 | `98.0, 402.0, 210.0, 541.4` | estrutura do Aldrin, 934×1162 |

- A q129 corresponde à questão 116 oficial. A fórmula quebrada foi substituída
  por `C12H8Cl6` em HTML (`C<sub>12</sub>H<sub>8</sub>Cl<sub>6</sub>`) e a figura
  química foi recuperada.
- A q1 espanhol e a q5 inglês usavam o WebP local `ee/3b94e772...`, que continha
  o aviso de imagem quebrada. Ele foi aposentado; as duas questões agora apontam
  para recortes oficiais.
- Numa segunda passada, os seis recortes foram substituídos por versões maiores
  e sem a legenda de fonte que já aparece como texto no `statement_html`; a q129
  ficou apenas com a estrutura, pois a fórmula molecular virou texto. O recorte
  isolado da fórmula (`q129_formula_molecular.webp`) foi descartado.

## ENEM 2018 q136

A questão 136 (id 1050) tinha duas imagens `.latex` que o navegador não
renderiza. Foram substituídas por texto, preservando a fórmula:

- `1 ≤ i ≤ 5`
- `1 ≤ j ≤ 5`

Nenhum outro `.latex` permanece no banco.

## UFRN 2011–2013

Os assets existentes foram **substituídos no lugar** (mesmo `assets.id` e mesma
questão), com recortes completos dos PDFs oficiais.

| prova | questão | id | página | recorte (pt) | correção |
|---|---|---:|---:|---|---|
| 2011 dia 1 | q1 | 8334 | p. 3 | `45, 84, 292, 606` | remove alternativas da q2; inclui figura e A–D |
| 2012 dia 1 | q43 | 8476 | p. 18 | `300, 315, 558, 583` | inclui a alternativa D, que faltava |
| 2013 dia 1 | q2 | 8543 | p. 3 | esquerda `45, 621, 292, 782` + direita `292, 100, 558, 474` | enunciado completo, figura e A–D |
| 2013 dia 1 | q60 | 8600 | p. 26 | `45, 158, 440, 585` | cartum, enunciado e A–D; sem a q59 |
| 2013 dia 2 | q5 | 8606 | p. 11 | `45, 52, 560, 712` | infográfico, enunciado e A–D |
| 2013 dia 2 | q38 | 8639 | p. 27 | `45, 52, 560, 458` | título, mapa, fonte, enunciado e A–D |

O recorte da q2 de 2013 foi composto em duas colunas com intervalo branco de
12 px. O da q43 de 2012 foi revisado depois da primeira gravação: o corte em
`y=548` deixava a alternativa D de fora; o corte final vai até `y=583`.

## FGV 2025.1 q17

A q17 (id 8902) não tinha asset próprio, embora usasse a mesma tirinha da q16.
Foi criado um recorte independente de `A101.pdf` p. 7, área
`11.5, 109.5, 291.5, 191.5`, com 1168×342. O hash é único e não reaproveita o
asset da q16. A FGV passou de 77 para **78 questões com imagem**.

## FGV 2021.1–2027.1 — recortes de figuras

Vinte e dois assets dessas edições foram refeitos a 300 dpi. Em 2025.2–2027.1,
vinte recortes da coluna inteira (enunciado + figura) foram substituídos no lugar
por recortes apenas da figura e de sua fonte/crédito. Em 2021.1 q60 e 2023.2 q49,
as figuras já estavam isoladas, mas as legendas oficiais estavam cortadas; o
recorte foi ampliado para incluí-las. A contagem da FGV permaneceu em
**78 questões com imagem**.

| edição | questões corrigidas |
|---|---|
| 2021.1 | q60 |
| 2023.2 | q49 |
| 2025.2 | q16, q46, q49, q51, q57 |
| 2026.1 | q16, q47, q48, q50, q52, q53 |
| 2026.2 | q46, q54, q60 |
| 2027.1 | q46, q48, q54, q57, q59, q60 |

Os recortes também receberam `altText` específico (tirinha, capa de jornal, mapa,
fotografia, pintura, charge, gráfico etc.). As coordenadas foram registradas em
`tools/pdf-ingest/fgv_2021_1_crops_mat.json`, `fgv_2023_2_crops.json`,
`fgv_2025_2_crops.json`, `fgv_2026_1_crops.json`, `fgv_2026_2_crops.json` e
`fgv_2027_1_crops.json`; a q17 de 2025.1 foi incluída em `fgv_2025_1_crops.json`.

## Fuvest 2024–2026

Foram criados **136 assets** para 100 questões da Fuvest:

- 2024 (48 questões, 73 assets): q3 (duas pinturas), q4, q7, q13, q14, q18,
  q19 (A–E), q20, q21, q25, q26 (A–E), q27 (dois gráficos), q28, q30, q31,
  q35 (numerais + relógio), q40–q43, q46–q51, q55–q66, q69–q73, q75, q78,
  q80, q84 e q85.
- 2025 (17 questões): q2, q3, q6, q16, q17, q18, q20, q22, q47, q51, q53,
  q57, q59, q63, q68, q71 e q75.
- 2026 (35 questões, 46 assets): q5 (enunciado + A–E), q10, q13, q14 (mapa +
  gráfico), q17 (dois gráficos), q19, q22, q23, q24 (foto + gráfico), q25,
  q26, q27, q28, q34, q35, q36, q37, q43, q44, q46, q52, q53, q57, q66, q67,
  q68, q71, q72, q73, q74, q75 (A–E), q76, q81, q84 e q85.
- 1989 q90: gráfico de solubilidade do KNO3.

As coordenadas estão em `tools/pdf-ingest/fuvest_2024_crops.json`,
`fuvest_2025_crops.json` e `fuvest_2026_crops.json`, com prévias em
`data/tmp/fuvest_2024_crops/`, `fuvest_2025_crops/` e `fuvest_2026_crops/`.
Os recortes foram revisados para não cortar títulos, eixos ou legendas e para
não incluir texto do enunciado, exceto quando o texto faz parte da própria obra
(q21/2024 e q34/2025).

## Fuvest 2020–2023

Foram aplicados **170 assets** em 111 questões da Fuvest:

- 2020 (32 questões, 53 assets): figuras de enunciado e alternativas visuais em
  q8 (fileiras de íons), q10 (estruturas químicas), q51 (gráficos) e q77
  (diagramas de forças); q78 é a figura de enunciado do drone. As questões 16 e
  71 não existem no banco e foram ignoradas.
- 2022 (36 questões, 57 assets): alternativas visuais em q31 (numerais chineses),
  q61 (fotografias), q69 (estruturas) e q76 (faixas de pH). As questões 33, 72
  e 73 não existem no banco e foram ignoradas.
- 2023 (43 questões, 60 assets): alternativas visuais em q11 (reações), q14
  (estruturas) e q82 (pirâmides etárias); q73 é o prisma de dispersão, q78 é o
  esquema Sol–Terra–Webb e q7/q8 compartilham a tirinha sobre patrimônio
  público. O recorte detectado no topo da p4 era dessa tirinha, não da q4; o
  asset foi movido para q7/q8. As questões 12 e 85 não existem no banco e foram
  ignoradas.

As coordenadas estão em `tools/pdf-ingest/fuvest_2020_2023_crops.json`, com
prévias em `data/tmp/fuvest_2020_2023_final/`. Os recortes foram revisados em
contact sheets; 22 recortes com legendas ou alternativas cortadas foram
refeitos antes da aprovação.

A Fuvest 2021 não recebeu assets: a extração textual está intercalada e os
enunciados não correspondem ao PDF oficial. Vincular imagens ao texto corrompido
seria pior do que manter a lacuna; a reconstrução da extração fica pendente.

## ENEM 2024–2026 — ajustes de recorte

- **2024 D2 q141**: recorte refeito para excluir o título duplicado e preservar
  o gráfico completo.
- **2025 D2 q125**: recorte do circuito refeito sem a linha de texto do
  enunciado.
- **2025 D2 q101**: recorte do enunciado refeito sem o cabeçalho e o trecho de
  texto; as cinco alternativas visuais foram mantidas.
- **2026 D2 q95**: recorte refeito sem a linha de texto superior, mantendo os
  dois esquemas reacionais.
- **2024 D2 q135**: `altText` corrigido para descrever a tabela de cremes
  dentais, agentes de polimento e pH (antes descrevia a reação química).
- **2025 D1 q34**: mantido o recorte amplo, que preserva a obra “dezenove” e as
  três fotografias; o texto visível faz parte da própria obra.

## Totais e validação

- Banco: **93 provas, 7.244 questões, 35.908 alternativas, 735 assets**
  (258 INEP, 78 FGV, 88 UFRN, 311 Fuvest) e **742 WebP** locais.
- Referências de imagem: **742** (735 na tabela `assets` + 7 inline no
  `statement_html`); 0 arquivos faltando e 0 não referenciados.
- Export estático: 735 assets e 742 imagens copiadas; 0 referências quebradas.
- `typecheck`, `lint`, **61 testes** e `audit:assets` passaram.
- Conferência visual: os recortes Fuvest 2020–2026 foram abertos em contact
  sheets e aprovados (2020: 53, 2022: 57, 2023: 60, 2024: 73, 2025: 17 e 2026:
  46); os seis recortes ENEM 2023, os seis assets UFRN, a tirinha FGV 2025.1
  q17 e os 22 recortes FGV de 2021.1–2027.1 seguem aprovados.
- Arquivos antigos substituídos foram removidos somente depois de confirmar que
  não havia mais referência no banco nem no HTML.

## Pendências

- Lote publicado em `45e031a`; CI e Deploy static passaram. O `index.json`
  público lista 735 assets, e uma imagem nova da Fuvest 2020 q8 respondeu HTTP
  200 como `image/webp`. O Study Hub continua local, sem push.
- Rechecados os 5 timeouts transitórios do enem.dev (2012 q56, 2013 q17/q127,
  2015 q53 e 2022 q115): todos responderam HTTP 200 com o tipo de imagem
  esperado; não era link quebrado.
- Fuvest 2021: sem assets; a extração textual está intercalada e precisa ser
  reconstruída antes de vincular imagens.
- No ENEM 2024–2026, os cortes pendentes foram corrigidos; resta apenas o
  `altText` genérico de parte das alternativas visuais, sem impacto na imagem.
- O acervo antigo do enem.dev ainda usa 1.115 imagens inline externas em 974
  questões; apenas 7 referências usam asset local.
