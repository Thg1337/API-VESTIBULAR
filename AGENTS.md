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

- Estado de referência (2026-12-08, lote local): **93 provas, 7.340 questões,
  36.388 alternativas, 869 assets e 876 WebP**. O export estático tem
  **5.153 questões no filtro `simulado`**. A Fuvest tem **3.012 questões**,
  3 anuladas, **2.890 com gabarito verificado** e **119 não anuladas sem
  gabarito** (1977, 1985, 1993 e 1995, sem chave oficial completa).
- Preservar IDs, numeração, idioma, enunciados, alternativas e gabaritos oficiais.
  Nunca inventar texto, gabarito ou figura; dúvida vira pendência registrada.
- `assets.alternative_letter` é `NULL` para figura de enunciado e `A`–`E` para
  figura de alternativa (CHECK no banco, migration `0006`).
- O WebP `data/assets/26/106507b5...` é imagem inline do
  `2023-enem-dev-unico-1.json` e **não** tem linha em `assets`; não apagar nem
  tratar como órfão. O antigo placeholder `data/assets/ee/3b94e772...` foi
  aposentado em 2026-12-07, quando as q1 (espanhol) e q5 (inglês) de 2023
  passaram a usar recortes oficiais do INEP.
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

## Pendências conhecidas (2026-12-07)

- O adapter do Study Hub foi implementado no clone `data/tmp/studyhub`
  (`assets` → `files`/`altFiles`, allowlist e CSP de `https://thg1337.github.io`,
  resolução de `./assets/...`), com 95 testes e build passando. Commit local
  `2cb9f73`; falta push no repositório separado.
- O Pages publicado está no commit `45e031a` (93 provas/7.244 questões/735
  assets e 742 WebP), validado em 2026-12-07 com 258 assets INEP e 0 imagens
  faltando; CI e Deploy static passaram.
- Estado local (2026-12-08): **93 provas, 7.340 questões, 36.388 alternativas,
  869 assets e 876 WebP**, no commit local desta rodada (2 commits à frente de
  `origin/main`), ainda sem push. O Pages publicado continua no `45e031a`.
- Lote local de imagens aguardando autorização de push: recuperação das
  questões 2023 q1/q5/q44/q56/q65/q129 (recortes refeitos em segunda passada,
  sem legendas duplicadas), fórmula da 2018 q136, seis recortes
  UFRN (2011 d1 q1; 2012 d1 q43; 2013 d1 q2/q60; 2013 d2 q5/q38), asset
  próprio da FGV 2025.1 q17 e 22 recortes FGV refeitos (2021.1 q60; 2023.2
  q49; 2025.2 q16/q46/q49/q51/q57; 2026.1 q16/q47/q48/q50/q52/q53; 2026.2
  q46/q54/q60; 2027.1 q46/q48/q54/q57/q59/q60), incluindo 20 recortes de
  coluna inteira substituídos pela figura isolada e 2 legendas recuperadas.
  Esse lote fechou em 735 assets/742 WebP e foi incorporado ao estado atual
  (869/876); inclui 170 recortes da Fuvest 2020–2023
  (111 questões: 53/32 em 2020, 57/36 em 2022 e 60/43 em 2023; alternativas
  visuais em 2020 q8/q10/q51/q77, 2022 q31/q61/q69/q76 e 2023 q11/q14/q82;
  q7/q8 de 2023 compartilham a tirinha, q73 é o prisma e q78 o esquema do
  telescópio Webb), 17 da Fuvest 2025, 46 da Fuvest 2026 (35 questões; q5 e
  q75 com alternativas visuais), 73 da Fuvest 2024 (48 questões;
  q19/q26/q60/q72 com alternativas visuais), 1 da Fuvest 1989 q90, 1 da
  Fuvest 1981 q15 e a capa da UFRN 2012 d2 q10. A Fuvest 2021 não recebeu
  assets porque a extração textual está intercalada e não corresponde ao PDF.
  Detalhes em `reports/imagens_correcoes_2026_12.md`.
- Auditoria visual de 2026-12-07: as 65 imagens de alternativas estão corretas.
  Foram refeitos os recortes de q125/2025 D2, q141/2024 D2, q101/2025 D2 e
  q95/2026 D2, e corrigido o `altText` da tabela da q135/2024 D2. A q34/2025 D1
  foi mantida porque o recorte preserva a obra visual “dezenove” e as três
  fotografias. Em 60/65 alternativas visuais o `altText` é genérico; o
  consumidor deve renderizar `alternatives[].text` (q122/2024 é o caso modelo).
- As 5 questões anuladas oficiais (`q124/2024 D2`, `q115/q118/q172/2025 D2`,
  `q164/2026 D2`) já estão no banco com `status='anulada'`; q170/2025 e q164/2026
  têm figuras vinculadas.
- **Não reexecutar `attach_enem_images.py` para 2024 D2:** o script ainda
  reproduz o recorte antigo da q102 e não conhece os ajustes manuais q102→q103,
  q147, q151, q171, q110 e q122. Se precisar repetir, reaplicar `fix_q103.py`,
  `fix_2024_tables.py`, `fix_q171.py` e `fix_q110_q122.py` (cópias em
  `C:\Users\thg\AppData\Local\Temp\opencode\`) e reexportar.
