# Fuvest — fechamento das 82 alternativas vazias (2026-12-09)

## Escopo

- **38 questões / 82 alternativas** cuja `alternatives.text` estava nula ou vazia e que não tinham asset com a mesma `alternative_letter`.
- Quatro questões oficiais ausentes do banco, recuperadas junto com o lote: **1980 q34**, **1980 q38**, **1987 q79** e **1991 q38**.
- Três registros contaminados foram reconstruídos para a questão do próprio número:
  - **1980 q3** (id 5748) continha a q34 de matemática (equação da reta AB);
  - **1991 q22** (id 4279) continha a q38 de matemática (sistema x + y = m / x² + y² = 4);
  - **1987 q83** (id 5967) fundia a q79 (garrafa térmica) e a q83 (lâmpada).

Nada foi inferido. Todo enunciado, alternativa, figura e gabarito veio dos PDFs oficiais da Fuvest ou das chaves oficiais de 1980 e 1991.

## Fontes oficiais

- Provas: `data/tmp/fuvest_official_gabaritos/1977_prova3.pdf`, `1985_prova.pdf`; PDFs antigos em `data/tmp/agents/fuvest_1978_1998/pdfs/` (1980, 1981, 1988, 1991, 1992); scans em `data/tmp/agents/fuvest_empty_alts/pdfs/` (1984, 1987); PDFs modernos em `data/tmp/agents/fuvest_2005_2012/pdfs/`, `fuvest_2013_2019/pdfs/`, `agent_fuvest/pdfs/` e `fuvest_2020_2023/pdfs/`.
- Gabaritos: `data/tmp/fuvest_official_gabaritos/1980_gab.pdf` e `1991_gab.pdf`.
- Em 1980 a camada OCR está desalinhada da imagem; todos os recortes e a conferência usaram o render da página.

## Correções aplicadas

- **38 questões existentes**: enunciado e cinco alternativas substituídos pelo texto oficial; quando vazio, `alternatives.text` recebeu a URL do WebP e `assets.alternative_letter` ficou A–E.
- **1980 q3**: reconstruída com o poema compartilhado das questões 1 a 5 (“Os ritos semibárbaros dos Piagas...”), o verso “Não me assentei nos cimos do Parnaso” e alternativas A–E; gabarito oficial **E**. O mesmo poema foi incluído na q4, que se refere a “o texto”.
- **1980 q34** (id 9711): inserida com o gráfico da reta AB e gabarito oficial **C**.
- **1980 q38** (id 9712): inserida com o heredograma da hemofilia e gabarito oficial **C**.
- **1987 q83**: reconstruída com o circuito da lâmpada e gabarito **D**; **1987 q79** (id 9713) inserida com a garrafa térmica e gabarito **C**.
- **1991 q22**: reconstruída com os dois gráficos de velocidade e gabarito **A**; **1991 q38** (id 9714) inserida com o sistema e gabarito **C**.
- **1977 q61** e as **6 questões de 1985** (q1, q2, q39, q40, q42 e q51): enunciados e alternativas oficiais transcritos; `answer` permanece `NULL` e `answer_verified = 0`, porque não há chave oficial localizada para esses anos.

### Observação sobre a 1980 q33

O PDF oficial traz o sistema `x + y = 0`, `x + z = 0`, `x + mz = 0`, mas a chave oficial de 1980 marca a alternativa **D** (`m = −1`). Algebricamente o determinante é `1 − m`, e o sistema é indeterminado para `m = 1` (alternativa C). Como a regra do projeto é preservar texto e gabarito oficiais, a questão ficou com o texto e a resposta **D** da fonte, `answer_verified = 1` e `review_status = 'revisar'`; a divergência fica registrada aqui em vez de ser corrigida por inferência.

## Assets

- **22 WebP** novos em `data/assets/xx/<sha256>.webp`, sendo **12 figuras de enunciado** e **10 alternativas visuais** (1977 q61 A–E e 2006 q62 A–E).
- Figuras de enunciado: 1980 q34, 1980 q38, 1984 q37, 1985 q1, 1987 q83, 1991 q22 (2 gráficos), 1992 q54, 2006 q62, 2010 q75, 2013 q30 e 2016 q32 (12 arquivos no total). O recorte da 2016 q32 foi refeito para incluir o ângulo θ e excluir o texto “Se um feixe...” abaixo.
- Alternativas visuais: 1977 q61 A–E e 2006 q62 A–E (10 arquivos).
- Manifesto com sha256, dimensões, bytes, `alt_text` e letra: `data/tmp/agents/fuvest_empty_alts/assets/manifest.json`.
- `audit:assets`: **2.953 referências / 2.953 arquivos, 0 faltando, 0 órfãos**.

## Contagens

| métrica | antes | depois |
|---|---:|---:|
| provas | 93 | 93 |
| questões | 7.451 | **7.455** |
| alternativas | 36.943 | **36.963** |
| vínculos de assets | 2.943 | **2.965** |
| WebP | 2.931 | **2.953** |
| questões em `simulado=true` | 7.287 | **7.322** |
| questões Fuvest | 3.100 | **3.104** |
| Fuvest com gabarito verificado | 2.983 | **2.987** |
| Fuvest anuladas | 3 | 3 |
| Fuvest sem gabarito | 114 | **114** |
| alternativas vazias sem asset (Fuvest) | 82 | **0** |
| questões Fuvest em `simulado=true` | 2.951 | **2.986** |

As 114 questões sem gabarito continuam sendo **105 de 1977** e **9 de 1985**; não há chave oficial publicada no acervo da Fuvest para esses anos. O lote não alterou nenhuma resposta já verificada: o aplicador comparou `answer` e `answer_verified` das 38 questões existentes e não encontrou divergências.

## Aplicação e idempotência

- Backups com `PRAGMA integrity_check = ok` em `data/tmp/agents/fuvest_empty_alts/backup/`; o primeiro pré-lote é `enem_2026-12-09T05-44-34-780Z.db` e o pré-ajuste de contexto é `enem_2026-12-09T05-56-52-810Z.db`.
- Primeira execução: **308 alterações** (questões, alternativas, assets e flags `has_image`).
- Ajuste posterior do contexto 1980 q3/q4: **4 alterações** (`statement_text` e `statement_html` das duas questões).
- O recorte da 2016 q32 foi substituído por script pontual (novo sha256, mesmo vínculo); o `apply.cjs` seguinte reportou **0 alterações**.
- Execução final: **0 alterações**; totais idênticos.
- `PRAGMA foreign_key_check`: **0 linhas**.
- O WAL foi checkpointado (`PRAGMA wal_checkpoint(TRUNCATE)`) para que `data/enem.db` versionado reflita o estado aplicado.

## Validação

- `pnpm.cmd typecheck` — ok.
- `pnpm.cmd lint` — ok.
- `pnpm.cmd test` — **135 testes em 14 arquivos**, todos passando.
- `pnpm.cmd audit:assets` — 2.953/2.953, 0 faltando, 0 órfãos.
- `pnpm.cmd export:static` com `PUBLIC_ASSET_BASE_URL=./assets` — 93 provas, 7.455 questões, 36.963 alternativas, 2.965 assets, 7.322 simulados, 2.953 imagens; índice v3 com 49.843 termos/postings; JSON total 19.336.053 bytes / 4.596.422 bytes gzip; 4.862 referências `./assets`, nenhuma URL absoluta.
- `index.json`: `totalQuestions=7455`, `totalAlternatives=36963`, `totalAssets=2965`, `totalSimuladoQuestions=7322`, `assetBase=./assets`.

## Pendências

- **114 gabaritos Fuvest**: 105 de 1977 e 9 de 1985; sem chave oficial localizada. Ver `reports/fuvest_sem_gabarito.csv`.
- **Unicamp/UERJ**: `robots.txt` com `Disallow: /`; depende de LAI/e-SIC ou autorização da COMVEST.
- **Unesp**: responde 403/timeout; segue sem download.
- **Publicação**: este lote está apenas no banco local. Nenhum commit, push ou deploy foi feito; o Pages continua no estado de `c97dd2c` (7.451 questões) até autorização explícita.
