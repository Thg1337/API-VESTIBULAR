# API-VESTIBULAR — guia para agentes

Acervo open-source de provas (ENEM 2009–2026, Fuvest, UFRN, FGV e Unicamp) com API
Hono/OpenAPI, banco SQLite/Drizzle e export estático no GitHub Pages.

## Mapa do repositório

- `src/db/schema.ts` — schema Drizzle; migrations em `drizzle/`.
- `src/api/` — rotas, schemas Zod/OpenAPI, repositório e rate limit.
- `src/ingest/` — ingestão enem.dev, cache, normalização e checkpoints.
- `src/inep/`, `src/fuvest/`, `src/fgv/`, `src/ufrn/`, `src/unicamp/` — importadores das bancas.
- `tools/pdf-ingest/` — extratores, validadores e scripts de publicação em Python;
  o venv, PDFs e JSONs temporários ficam fora do Git.
- `scripts/export-static.ts` — gera `dist-static/` (ignorado pelo Git).
- `tests/` — Vitest: contrato, busca, dados, imagens e idempotência.
- `data/enem.db` — banco versionado **vivo**; não recriar nem resetar.
- `data/assets/` — WebP versionados; `data/tmp/` é ignorado.
- `docs/` — documentação técnica e fontes oficiais.
- `reports/` — cobertura e auditorias versionadas; relatórios por ano/edição são
  locais e ignorados.

## Documentação no cofre Obsidian

- As notas de documentação ficam no cofre Obsidian, na pasta `API-ENEM`, fora
  deste repositório. Use o caminho configurado no ambiente local
  (`CAMINHO_DO_COFRE/API-ENEM`); não versionar o caminho absoluto.
- Ao mudar rotas, schema, ingestão, comandos, licenças ou decisões, atualize as
  notas afetadas:
  - `API - Visão geral` — índice e estado do acervo;
  - `API - Arquitetura` — camadas, fluxo e operação;
  - `API - Endpoints` — rotas, parâmetros, formatos e exemplos;
  - `API - Banco de dados` — schema, contagens e consultas de auditoria;
  - `API - Ingestão de PDFs` — extratores, importadores e pipeline de imagens;
  - `API - Como rodar` — requisitos, configuração e comandos;
  - `API - Qualidade e checklist` — invariantes, validação e CI;
  - `API - Fontes e licenças` — cobertura, origem e regras de publicação;
  - `API - Decisões` — escolhas técnicas e pontos em aberto;
  - `API - Tarefas` — pendências, concluídos e histórico.
- Registre toda mudança relevante em `API - Tarefas`, com data e commit, e
  mantenha `A confirmar` no que não foi verificado no código ou no banco.
- Atualize `Home.md` se uma nota for criada, renomeada ou removida.
- Nunca copie chaves, senhas, tokens ou valores do `.env` para as notas.

## Comandos

```powershell
pnpm.cmd install
pnpm.cmd typecheck
pnpm.cmd lint
pnpm.cmd test
pnpm.cmd audit:assets
pnpm.cmd export:static
pnpm.cmd import:inep
```

Para uma verificação completa: `pnpm.cmd check` (typecheck + lint + test).

## Invariantes de dados

- Banco completo e acervo público (2026-12-09): **100 provas, 7.959 questões,
  38.979 alternativas, 3.231 vínculos de assets e 3.219 WebP**; o filtro
  `simulado=true` retorna **7.824 questões**.
- Fuvest: **3.104 questões**, 3 anuladas, **2.987 com gabarito verificado** e
  **114 não anuladas sem gabarito** (105 de 1977 e 9 de 1985).
- Unicamp: **504 questões** (1ª fase 2021–2027), **2.016 alternativas**,
  **266 assets** (52 de alternativa + 214 de enunciado), **178 questões com
  imagem** e **25 contextos compartilhados**. Publicada em 2026-12-09 por
  autorização explícita do responsável, com `publish = 1`,
  `license_status = 'incerto'`, `review_status = 'revisar'` e
  `external_id = unicamp:<ano>:<número>`. Anuladas: 2022 q42 e 2025 q53.
- Preservar IDs, numeração, idioma, enunciados, alternativas e gabaritos oficiais.
  Nunca inventar texto, gabarito ou figura; dúvida vira pendência registrada.
- `assets.alternative_letter` é `NULL` para figura de enunciado e `A`–`E` para
  figura de alternativa. No estado atual são 2.059 assets de enunciado e 1.172 de
  alternativa.
- O WebP `data/assets/26/106507b5...` é imagem inline do
  `2023-enem-dev-unico-1.json`, está registrado em `assets` e referenciado pelo
  HTML; não apagar nem tratar como órfão.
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
- Não versionar PDFs, caches, relatórios gerados, scripts de crawl de portais ou
  documentos de trabalho. O `.gitignore` cobre esses casos.

## Pendências conhecidas

- **114 questões da Fuvest sem gabarito oficial** (105 de 1977 e 9 de 1985); não
  há chave localizada. Permanecem com `answer = NULL`.
- **1980 q33:** o PDF oficial traz `x + mz = 0` e a chave oficial marca **D**
  (`m = −1`), embora o determinante seja `1 − m` (indeterminado para `m = 1`).
  Preservar texto e gabarito oficiais; a divergência está registrada e a questão
  permanece `review_status = 'revisar'`.
- **Unicamp:** 1ª fase publicada em 2026-12-09 por autorização explícita do
  responsável (`publish = 1`, `license_status = 'incerto'`). As figuras vetoriais
  e tabelas pendentes foram incorporadas como assets. A **2ª fase (discursiva)**
  não foi importada porque o schema não guarda resposta esperada e os cadernos do
  dia 2 variam por área com a mesma numeração.
- **UERJ e Unesp:** sem dados publicados. Os portais oficiais bloqueiam crawling
  ou estão inacessíveis; fontes terceiras sem licença não foram incorporadas. Veja
  `docs/FONTES_nao_publicadas.md`.
- **FGV 2024.1 Período 3:** `docs/FONTES_fgv.md` registra que o pacote só teria
  provas discursivas, mas o pacote oficial contém um caderno objetivo de Ciências
  com 45 questões (Biologia 1–15, Física 16–30, Química 31–45). A edição não foi
  importada; confirmar o escopo antes de alterar a validação.
- **25/65 alternativas visuais do lote INEP 2024–2026** têm `altText` genérico
  ("... alternativa X (figura)"); as 40 restantes têm descrição específica. O
  consumidor deve renderizar `alternatives[].text`.
- **Não reexecutar `attach_enem_images.py` para 2024 D2** sem reaplicar os ajustes
  manuais de recorte documentados no relatório do lote; o script ainda reproduz o
  recorte antigo da q102.

## Arquivos locais (não versionados)

- `.opencode/` — configuração local de agentes;
- `docs/PROGRESS.md` — memória de trabalho;
- `docs/FONTES_unicamp.md` e notas de avaliação local;
- `reports/` — relatórios gerados por ano/edição;
- `STORAGE_REPORT.md` — relatório de armazenamento.

Consulte `CONTRIBUTING.md` antes de abrir um pull request.
