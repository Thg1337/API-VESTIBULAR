# API-VESTIBULAR — guia para agentes

Acervo open-source de provas (ENEM 2009–2026, Fuvest, UFRN e FGV) com API
Hono/OpenAPI, banco SQLite/Drizzle e export estático publicado no GitHub Pages.

## Mapa do repositório

- `src/db/schema.ts` — schema Drizzle; migrations em `drizzle/`.
- `src/api/` — rotas, schemas Zod/OpenAPI e `repository.ts`.
- `src/inep/import.ts` — importador INEP 2024–2026; extratores em `tools/pdf-ingest/`.
- `scripts/export-static.ts` — gera `dist-static/` (ignorado pelo Git).
- `tests/` — Vitest; `tests/api.test.ts` e `tests/assets.test.ts` cobrem o contrato.
- `data/enem.db` — banco versionado **vivo** (não recriar nem resetar).
- `data/assets/` — WebP versionados; `data/tmp/` é ignorado e serve para PDFs,
  backups, recortes e relatórios de trabalho.
- `reports/` e `docs/` — relatórios e memória do projeto (`docs/PROGRESS.md`).

## Comandos

```powershell
pnpm.cmd typecheck
pnpm.cmd lint
pnpm.cmd test
pnpm.cmd audit:assets
pnpm.cmd export:static
pnpm.cmd import:inep
```

- Git: `D:\Program Files\Git\cmd\git.exe` (fora do PATH).
- Python dos extratores: `tools\pdf-ingest\.venv\Scripts\python.exe`.
- Download do INEP: `Invoke-WebRequest` (curl/fetch costumam falhar).
- PDFs de trabalho ficam em `data/tmp/`, sempre um por vez, e são apagados depois.

## Invariantes de dados

- Estado de referência local (2026-12-09): **93 provas, 7.455 questões, 36.963
  alternativas, 2.965 vínculos de assets e 2.953 WebP**. O export estático tem
  **7.322 questões no filtro `simulado`**. A Fuvest tem **3.104 questões**, 3
  anuladas, **2.987 com gabarito verificado** e **114 não anuladas sem gabarito**
  (105 de 1977 e 9 de 1985, sem chave oficial completa). As 1993 q12/q30 foram
  reimportadas com os enunciados oficiais e gabaritos A/B. O estado publicado no
  Pages é `c97dd2c` (93/7.451/36.943/2.943/2.931, 7.287 simulados); o lote local
  de 7.455 questões aguarda autorização de publicação.
- Preservar IDs, numeração, idioma, enunciados, alternativas e gabaritos oficiais.
  Nunca inventar texto, gabarito ou figura; dúvida vira pendência registrada.
- `assets.alternative_letter` é `NULL` para figura de enunciado e `A`–`E` para
  figura de alternativa (CHECK no banco, migration `0006`). No estado atual são
  1.845 assets de enunciado e 1.120 de alternativa.
- O WebP `data/assets/26/106507b5...` é imagem inline do
  `2023-enem-dev-unico-1.json`, está registrado em `assets` e referenciado pelo
  HTML; não apagar nem tratar como órfão. O antigo placeholder
  `data/assets/ee/3b94e772...` foi aposentado em 2026-12-07, quando as q1
  (espanhol) e q5 (inglês) de 2023 passaram a usar recortes oficiais do INEP.
- Extrações e vínculos devem ser idempotentes: reexecutar não pode duplicar
  questões, assets, arquivos ou referências.
- Antes de experimentar no banco real, copie para `data/tmp/` e rode
  `PRAGMA integrity_check`; só altere `data/enem.db` quando a tarefa pedir.
- Validação mínima após mudanças de dados: `typecheck`, `lint`, `test`,
  `audit:assets` e `export:static`; conferir contagens e URLs.

## Segurança e publicação

- **Não** fazer `git commit`, `git push`, deploy, publicação ou upload sem
  autorização explícita do responsável.
- Não apagar `data/enem.db`, `data/assets/` ou migrations; não usar
  `git reset --hard`, `git clean -fd` nem `checkout` destrutivo.
- Segredos apenas em `.env` (ignorado); nunca versionar credenciais.
- O site público é `https://thg1337.github.io/API-VESTIBULAR/`; o export usa
  `PUBLIC_ASSET_BASE_URL=./assets` e as URLs resolvem contra essa base.

## Pendências conhecidas (2026-12-09)

- O adapter do Study Hub foi implementado no clone `data/tmp/studyhub`
  (`assets` → `files`/`altFiles`, allowlist e CSP de `https://thg1337.github.io`,
  resolução de `./assets/...`), com 95 testes e build passando. Commit local
  `2cb9f73`; falta push no repositório separado.
- Estado publicado no Pages: **93 provas, 7.451 questões, 36.943 alternativas,
  2.943 assets e 2.931 WebP**, todos os assets referenciados e presentes;
  `simulado` com **7.287 questões**. O Pages contém este estado no commit
  `c97dd2c` (CI e Deploy static passaram). O estado local tem **7.455 questões,
  36.963 alternativas, 2.965 assets, 2.953 WebP e 7.322 simulados**, ainda não
  publicado.
- Pendências Fuvest: **114 questões não anuladas sem gabarito** (105 de 1977 e
  9 de 1985; não há chave oficial localizada). As **82 alternativas vazias em 38
  questões** foram fechadas em 2026-12-09 com texto/recortes oficiais; a condição
  "texto vazio sem asset" agora tem **0 ocorrências**. Foram inseridas as questões
  oficiais 1980 q34/q38, 1987 q79 e 1991 q38, e reconstruídos os registros
  contaminados 1980 q3, 1987 q83 e 1991 q22. Detalhes em
  `reports/fuvest_alternativas_vazias_2026-12-09.md`.
- **1980 q33:** o PDF oficial traz `x + mz = 0` e a chave oficial marca **D**
  (`m = −1`), embora o determinante seja `1 − m` (indeterminado para `m = 1`).
  Preservar texto e gabarito oficiais; a divergência está registrada no relatório
  do lote e a questão permanece `review_status = 'revisar'`.
- As **52 lacunas Fuvest 1999–2004** foram fechadas em 2026-12-09: **51
  inserções** (ids 9660–9710) e o reparo da q90 de 1999 d2 para q7 (id 4083).
  Em 1999 d2 o PDF oficial tem 80 questões, não 90; não existe mais q90. Detalhes
  em `reports/fuvest_1999_2004_recuperacao_2026-12-09.md`.
- As 5 questões anuladas oficiais do INEP (`q124/2024 D2`, `q115/q118/q172/2025
  D2`, `q164/2026 D2`) e as 3 da Fuvest estão no banco com `status='anulada'`;
  q170/2025 e q164/2026 têm figuras vinculadas. A 2009 q101 também é anulada e
  reutiliza o asset da 2009 q100.
- Unicamp/UERJ seguem bloqueadas por `robots.txt` (`Disallow: /`); Unesp
  responde 403/timeout. O levantamento de fontes terceiras de 2026-12-09 não achou
  acervo licenciado (`docs/FONTES_terceiros.md`); só um espelho sem `LICENSE`.
  As demais bancas continuam em avaliação, sem download.
- 25/65 alternativas visuais do lote INEP 2024–2026 têm `altText` apenas
  genérico ("... alternativa X (figura)"); as 40 restantes têm descrição
  específica. O consumidor deve renderizar `alternatives[].text` (q122/2024 é o
  caso modelo). As 65 imagens de alternativas foram auditadas em 2026-12-07.
- **Não reexecutar `attach_enem_images.py` para 2024 D2:** o script ainda
  reproduz o recorte antigo da q102 e não conhece os ajustes manuais q102→q103,
  q147, q151, q171, q110 e q122. Se precisar repetir, reaplicar `fix_q103.py`,
  `fix_2024_tables.py`, `fix_q171.py` e `fix_q110_q122.py` (cópias em
  `C:\Users\thg\AppData\Local\Temp\opencode\`) e reexportar.
- Detalhes desta rodada: `reports/fuvest_1999_2004_recuperacao_2026-12-09.md`; o
  lote ENEM anterior está em `reports/fechamento_lacunas_2026-12-09.md`.
