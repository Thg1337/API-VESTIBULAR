# Fechamento de lacunas e publicação — 2026-12-09

Rodada local executada em `D:\API-VESTIBULAR-COPIA` com autorização do
responsável para commit, push e deploy. Nenhum texto, gabarito ou figura foi
inferido: as questões abaixo vieram dos JSONs do enem.dev e/ou dos cadernos e
gabaritos oficiais do INEP, e o reparo Fuvest veio dos PDFs oficiais da banca.

## 1. Lacunas ENEM

Foram **23 questões inseridas** (ids 9637–9659) e **1 corrigida**:

| ano | questão | id | observação |
|---|---|---|---|
| 2009 | q101 | 9637 | anulada oficial; reutiliza o asset da q100 |
| 2011 | q180 | 9638 | — |
| 2011 | q91–q95 | 9640–9644 | q91–q94 espanhol; q95 inglês |
| 2013 | q64 | 9639 | — |
| 2015 | q95 (espanhol) | 9645 | — |
| 2015 | q145 | 9646 | — |
| 2016 | q47 | 9647 | — |
| 2016 | q93 (espanhol) | 9648 | — |
| 2018 | q62 | 9649 | — |
| 2019 | q5 (inglês) | 9650 | — |
| 2019 | q98 / q100 / q128 | 9651–9653 | — |
| 2020 | q5 (inglês) | 9654 | variante que faltava; a espanhola foi corrigida |
| 2021 | q105 / q175 | 9655–9656 | — |
| 2023 | q34 / q132 / q174 | 9657–9659 | q132 tem gabarito oficial E e **não** é anulada |

- A **2020 q5 espanhol** (id 557) foi corrigida para `area=linguagens` e
  `external_id=2020:5:espanhol`.
- Todas as 23 têm cinco alternativas; a 2009 q101 é anulada (`status='anulada'`,
  sem resposta e sem alternativa correta), as demais têm gabarito oficial
  conferido.
- A 2011 q93 espanhola foi incluída além da lista inicial, que previa apenas
  inglês; a variante existe no caderno oficial.
- A 2023 q164 é a anulada de 2023; a q132 foi inserida com a chave E.

### Assets das lacunas

Foram criados **20 vínculos de assets** (19 arquivos WebP novos e o reuso do
asset da 2009 q100), com recortes oficiais dos PDFs do INEP:

- 2009 q101 (reuso), 2011 q95, 2019 q5, 2019 q98, 2021 q175, 2023 q34 e
  2023 q174: 1 asset de enunciado cada;
- 2021 q105: 8 assets — figura principal, dois ícones inline (`B` e `g`) e as
  alternativas A–E;
- 2023 q132: 5 assets de alternativa A–E.

## 2. Reparo Fuvest 1993–1996

**14 questões** foram reimportadas com enunciado, cinco alternativas e gabarito
oficiais:

- 1993 q12 (id 4288) e q30 (id 5803), antes com conteúdo de outras questões;
- 1994 q1, q2, q3, q55 e q72;
- 1995 q10, q20, q21, q26 e q62;
- 1996 q8 (B.08) e q10 (B.10).

Gabaritos corrigidos: 1994 q2 D→A, q3 C→E, q55 E→D; 1995 q20 B→A; 1996 q8
B→E, q10 E→C; 1993 q12/q30 `NULL`→A/B. A revisão final corrigiu uma frase
omitida no contexto compartilhado de 1994 q2/q3 e um ajuste de caixa em 1995
q10. A segunda execução do aplicador ficou em **0 alterações**.

Estado Fuvest: **3.049 questões, 3 anuladas, 2.932 com gabarito verificado e 114
não anuladas sem gabarito** (105 de 1977 e 9 de 1985).

## 3. Imagens e acessibilidade

- O pipeline processou **981 questões e 1.812 imagens**: 1.790 enviadas,
  22 reaproveitadas e 13 falhas.
- As 13 falhas de BMP foram recuperadas com `recover-bmp-images.ts`: 3 imagens
  de enunciado e 10 de alternativa.
- `fix-alt-and-flags.cjs` preencheu **1.819 `alt_text`**, ligou 16 flags
  `has_image` e desligou 1.
- `fill-html-alt.cjs` preencheu **1.116 atributos `alt` em 976 questões**,
  eliminando `alt=""` das imagens de enunciado.
- Cinco WebP antigos foram removidos depois da substituição dos recortes; a
  auditoria não encontrou referências a eles.

## 4. Estado final e validação

| métrica | valor |
|---|---:|
| provas | 93 |
| questões | 7.400 |
| alternativas | 36.688 |
| vínculos de assets | 2.893 |
| URLs/arquivos WebP | 2.881 |
| questões em `simulado=true` | 7.236 |
| assets de enunciado | 1.813 |
| assets de alternativa | 1.080 |

- Por fonte: enem.dev 2.764 questões/1.846 assets; Fuvest 3.049/606;
  FGV 720/78; INEP 555/258; UFRN 312/105.
- `audit:assets`: **2.881 referências / 2.881 arquivos, 0 faltando, 0 órfãos**
  (2.893 linhas de `assets`, 12 URLs compartilhadas).
- Export com `PUBLIC_ASSET_BASE_URL=./assets`: 93 provas, 7.400 questões,
  36.688 alternativas, 2.893 assets e 7.236 simulados; **4.750 referências
  `./assets`**, nenhuma absoluta ou externa. Índice v3 com **49.799 termos e
  49.799 postings**; JSON total **19.223.556 bytes / 4.568.051 bytes gzip**.
- Paridade REST×estático: **310 verificações, 0 falhas**, incluindo as 93 provas,
  todos os campos, filtros, paginação e 38 casos de busca.
- `typecheck`, `lint`, **135 testes em 14 arquivos**, `export:static` e
  `PRAGMA integrity_check=ok`; `foreign_key_check=0`.

## 5. Backups

- `data/tmp/enem_before_before_gap_apply_20261209T011115Z.db`
- `data/tmp/enem_before_before_gap_assets_20261209T011608Z.db`
- `data/tmp/enem_before_before_html_alt_20261209T011745Z.db`
- `data/tmp/enem_before_before_fuvest_review_20261209T012051Z.db`
- `data/tmp/agents/fuvest_1993_1996_repair/backup/enem-2026-12-09T01-20-52-132Z.db`

Todos passaram `PRAGMA integrity_check=ok`.

## 6. Pendências que permanecem

- **114 questões Fuvest sem gabarito** (105 de 1977 e 9 de 1985), sem chave
  oficial localizada.
- **82 alternativas vazias em 38 questões**, sem texto nem asset, sobretudo em
  1977–1992 com OCR degradado. A solução exige reextração dos PDFs oficiais.
- O adapter do Study Hub continua no clone `data/tmp/studyhub`, commit local
  `2cb9f73`, sem push no repositório separado.
- Unicamp e UERJ bloqueadas por `robots.txt` (`Disallow: /`); Unesp com
  403/timeout.
