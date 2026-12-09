# Recuperação Fuvest 1999–2004 — 2026-12-09

Fechamento das **52 lacunas oficiais** apontadas em
[`fuvest_lacunas_1999_2004_2026-12-09.md`](fuvest_lacunas_1999_2004_2026-12-09.md).
O lote foi transcrito dos PDFs oficiais da Fuvest e conferido contra as chaves
oficiais locais. Nenhum enunciado, gabarito ou figura foi inferido.

## 1. Resultado

| Exame | `exam_id` | Antes | Inserções | Reparo | Depois | Gabaritos |
|---|---:|---:|---:|---:|---:|---|
| 1999 dia 1 | 35 | 73 | 7 | — | 80 | B, E, E, B, D, B, E |
| 1999 dia 2 | 41 | 63 | 17 | q90 → q7 | 80 | E, B, A, D, E, B, A, A, D, D, E, C, B, B, E, D, C |
| 2000 dia 1 | 63 | 73 | 7 | — | 80 | C, E, A, E, B, D, A |
| 2000 dia 2 | 64 | 62 | 18 | — | 80 | C, D, E, C, C, A, C, B, E, D, D, C, B, A, A, B, A, B |
| 2003 dia 1 | 68 | 99 | 1 | — | 100 | D |
| 2004 dia 1 | 69 | 99 | 1 | — | 100 | E |
| **Total** | — | **469** | **51** | **1** | **520** | **52** |

- IDs das 51 inserções: **9660–9710**. O reparo preservou o id **4083**.
- A soma acima cobre apenas os seis exames afetados; o banco completo passou de
  **7.400** para **7.451** questões e a Fuvest de **3.049** para **3.100**.
- Todas as 52 questões têm cinco alternativas A–E. Nenhuma é anulada.
- A 2000 dia 2 q51 usa as alternativas oficiais `√2 a`, `√(3/2) a`, `√(7/5) a`,
  `√3 a` e `√(5/3) a`; a versão antiga do `build_payload.py` trazia valores
  errados e foi descartada.

### Números e gabaritos por exame

- **1999 dia 1** — q41 B, q43 E, q55 E, q59 B, q62 D, q69 B, q75 E.
- **1999 dia 2** — q2 E, q7 E, q39 B, q40 A, q44 D, q45 E, q47 B, q48 A,
  q49 A, q51 D, q52 D, q54 E, q56 C, q57 B, q58 B, q59 E, q60 D, q76 C.
- **2000 dia 1** — q25 C, q54 E, q55 A, q60 E, q63 B, q66 D, q76 A.
- **2000 dia 2** — q38 C, q41 D, q43 E, q44 C, q45 C, q46 A, q48 C, q50 B,
  q51 E, q53 D, q54 D, q55 C, q56 B, q57 A, q58 A, q59 B, q60 A, q65 B.
- **2003** — q100 D.
- **2004** — q100 E.

## 2. Reparo da 1999 dia 2 q7 (id 4083)

O PDF oficial de 1999 dia 2 tem **T.01–T.80**; não existem T.81–T.90. O antigo
registro `q90` (id 4083, `external_id=fuvest:1999:2:90`) era apenas a cauda da
T.07. O reparo:

- manteve o id **4083**;
- renumerou para `number=7` e `external_id=fuvest:1999:2:7`;
- substituiu o enunciado pelo texto completo da T.07, com a tabela
  “Década 50 / Década 90”;
- preservou as cinco alternativas e o gabarito oficial **E**.

Não foi criada uma segunda q7 e o exame 41 passou de 63 para 80 linhas
(1–80, sem q90).

## 3. Fontes oficiais

| Exame | `source_document_id` | PDF da prova | Chave oficial |
|---|---:|---|---|
| 1999 dia 1 | 15 | `fuvest_1999_d1.pdf` | `data/tmp/fuvest_official_gabaritos/1999_gab1.pdf` (grupo V) |
| 1999 dia 2 | 21 | `fuvest_1999_d2.pdf` | `data/tmp/fuvest_official_gabaritos/1999_gab2.pdf` (grupo T) |
| 2000 dia 1 | 43 | `fuvest_2000_d1.pdf` | `data/tmp/fuvest_2000_1fase_gab_1.pdf` (grupo V) |
| 2000 dia 2 | 44 | `fuvest_2000_d2.pdf` | `data/tmp/fuvest_2000_1fase_gab_2.pdf` (grupo T) |
| 2003 dia 1 | 48 | `fuvest_2003_d1.pdf` | gabarito na p. 17 da prova |
| 2004 dia 1 | 49 | `fuvest_2004_d1.pdf` | gabarito na p. 17 da prova |

Os PDFs de prova estão em `data/tmp/agents/fuvest_1999_2004/pdfs/`. As chaves de
2000 foram localizadas depois da auditoria inicial e fecharam os 25 gabaritos que
estavam pendentes; a versão antiga do relatório que as dava como ausentes foi
superada.

A 2000 dia 1 q55 preserva a **nota oficial da banca** sobre a imprecisão do
enunciado: onde se lia “o Sol tem um diâmetro de”, leia-se “o raio do Sol é”.
A resposta oficial continua **A**.

## 4. Assets

Foram vinculados **50 recortes oficiais** dos PDFs, todos em WebP com hash
SHA-256, `alt_text` descritivo e URL `/assets/xx/<hash>.webp`:

| Exame | Questões com figura | Figuras de enunciado | Alternativas visuais | Total |
|---|---|---:|---:|---:|
| 1999 dia 1 | q41, q43, q55, q59, q62, q69, q75 | 6 | 10 (q55 e q69) | 16 |
| 1999 dia 2 | q51, q60 | 2 | 5 (q60) | 7 |
| 2000 dia 1 | q54, q60, q63, q76 | 3 | 5 (q63) | 8 |
| 2000 dia 2 | q38, q44, q45, q46, q50, q51, q53, q56, q58, q60 | 8 | 10 (q38 e q60) | 18 |
| 2004 dia 1 | q100 | 1 | — | 1 |
| **Total** | **24 questões** | **20** | **30** | **50** |

- `assets.alternative_letter` é `NULL` nas 20 figuras de enunciado e `A`–`E`
  nas 30 alternativas visuais.
- Nas seis questões com alternativas visuais (1999 d1 q55/q69, 1999 d2 q60,
  2000 d1 q63, 2000 d2 q38/q60), `alternatives.text` recebeu a URL do WebP,
  seguindo o padrão do acervo; o vínculo por letra continua em `assets`.
- A 1999 d1 q75 tem duas figuras de enunciado (estruturas e reação).

## 5. Idempotência, backup e validação

- O aplicador `apply.cjs` foi executado duas vezes na cópia e duas vezes no banco
  vivo. A segunda execução em cada um reportou **0 inserções, 0 atualizações e
  52 questões já finais**.
- Backups com `PRAGMA integrity_check=ok`:
  - `data/tmp/agents/fuvest_1999_2004_recovery/backup-live/enem-2026-12-09T02-55-33-002Z.db`
    (antes da primeira aplicação no banco vivo);
  - `.../backup-live/enem-2026-12-09T03-02-27-135Z.db` (antes da reaplicação
    após uma restauração concorrente do banco);
  - `.../backup-live/enem-2026-12-09T03-04-33-149Z.db` (antes da troca das
    alternativas visuais por URLs).
- Uma execução concorrente interrompida restaurou o banco vivo e removeu os 50
  WebP não versionados por volta de 23:58–00:00. O lote foi reaplicado a partir
  do `questions.json` validado; os assets foram recopiados do pacote e
  conferidos por hash. O estado final foi validado de novo.
- `PRAGMA integrity_check=ok`, `foreign_key_check=0`, `audit:assets` com
  **2.931 referências / 2.931 arquivos, 0 faltando e 0 órfãos**.

## 6. Estado final

| Métrica | Valor |
|---|---:|
| Provas | 93 |
| Questões | 7.451 |
| Alternativas | 36.943 |
| Vínculos de assets | 2.943 |
| WebP | 2.931 |
| Questões em `simulado=true` | 7.287 |
| Assets de enunciado | 1.833 |
| Assets de alternativa | 1.110 |

- Fuvest: **3.100 questões, 3 anuladas, 2.983 com gabarito verificado e 114 não
  anuladas sem gabarito** (105 de 1977 e 9 de 1985).
- Permanecem **82 alternativas vazias em 38 questões**, sem texto nem asset
  (41 em 1977–1992 e 41 em 2006–2026), dependentes de reextração dos PDFs.
- Export com `PUBLIC_ASSET_BASE_URL=./assets`: 93 provas, 7.451 questões,
  36.943 alternativas, 2.943 assets e 7.287 simulados; índice v3 com **49.866
  termos e 49.866 postings**; JSON total **19.317.390 bytes / 4.590.793 bytes
  gzip**; **4.830 referências `./assets`** e nenhuma URL absoluta de asset.
- `typecheck`, `lint`, **135 testes em 14 arquivos**, `audit:assets` e
  `export:static` passaram.

## 7. Publicação

O estado foi commitado em **`c97dd2c`** e enviado para `main`. Os workflows
**CI** e **Deploy static** passaram, e o GitHub Pages já serve
`93 provas / 7.451 questões / 36.943 alternativas / 2.943 assets / 7.287
simulados`, com `assetBase=./assets`. O `index.json` público confirma a Fuvest
com 3.100 questões; a q7 de 1999 d2, a nota da q55 de 2000 d1 e os 50 WebP novos
foram conferidos no site publicado (HTTP 200, `image/webp`).
