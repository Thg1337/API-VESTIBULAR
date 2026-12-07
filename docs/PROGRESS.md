# Memória de trabalho — API ENEM (open-source)

Atualizado em: 2026-12-07 (publicado em 4612a5a; lote de imagens local)

## Atualização 2026-12-07 — imagens antigas (ENEM 2023/2018, UFRN e FGV)

- ENEM 2023: recuperadas 6 imagens quebradas do enem.dev a partir dos PDFs oficiais do INEP — q1 espanhol (id 1), q5 inglês (id 10), q44 (id 48), q56 (id 60), q65 (id 69) e q129 (id 133). A q129 corresponde à questão 116 oficial; a fórmula quebrada virou `C12H8Cl6` e a estrutura do Aldrin foi recuperada. O placeholder local `ee/3b94e772...` foi aposentado.
- ENEM 2018 q136 (id 1050): os dois `<img>` `.latex` foram substituídos por `1 ≤ i ≤ 5` e `1 ≤ j ≤ 5`; não restam `.latex` no banco.
- UFRN: foram anexados 3 assets que faltavam — 2011 d2 q41 (climogramas), 2013 d1 q36 (cladograma) e 2013 d2 q33 (pirâmides etárias) — e substituídos no lugar 6 recortes incompletos: 2011 d1 q1, 2012 d1 q43 (a alternativa D estava cortada), 2013 d1 q2/q60 e 2013 d2 q5/q38. Nenhum ID ou questão foi duplicado; arquivos antigos órfãos foram removidos.
- FGV 2025.1 q17: criado asset próprio da tirinha (1168×342), sem reutilizar o hash da q16; a FGV passou de 77 para **78 questões com imagem**.
- Estado local: **423 assets** (258 INEP, 78 FGV, 87 UFRN) e **430 WebP**; `audit:assets` 430/430, export com 423 assets/430 imagens e 0 referências quebradas; `typecheck`, `lint` e **61 testes** passaram.
- Publicação: o lote está local, sem push, aguardando autorização. O Pages segue em `4612a5a` (419 assets/421 WebP). Relatório: `reports/imagens_correcoes_2026_12.md`.

## Atualização 2026-12-07 — imagens do ENEM 2024–2026

- Foram anexados **258 assets ENEM** (83 em 2024, 97 em 2025 e 78 em 2026), sendo **65 de alternativas visuais** (13 por letra A–E) e 193 de enunciado. O banco passou a **419 assets** e **421 WebP locais** (419 registrados + 2 inline).
- Cobertura: **187 questões INEP com figura**; 2024 D1 11/13, 2024 D2 49/70, 2025 D1 18/18, 2025 D2 46/79, 2026 D1 17/18 e 2026 D2 46/60 (questões/assets).
- Estado do banco: **93 provas, 7.244 questões e 35.908 alternativas**. O contrato `assets[].alternativeLetter` foi adicionado (migration 0006) e o export estático preserva o campo.
- Validação: `typecheck`, `lint`, **61 testes**, `audit:assets` (421 referências/421 arquivos), export estático, smoke test da API e teste visual em Firefox headless sob `/API-VESTIBULAR/`.
- Relatório detalhado: `reports/enem_imagens_2024_2026.md`.
- Publicação anterior: o commit `6adf59f` foi enviado para `main`; CI e Pages concluíram com sucesso. O `index.json` público foi validado com **93 provas/7.238 questões/35.878 alternativas/409 assets**, e os **248 assets INEP** responderam HTTP 200 como `image/webp` sob `/API-VESTIBULAR/`.
- Questões ausentes resolvidas: **2024 D2 q124**, **2025 D2 q115/q118/q172** e **2026 D2 q164** são anuladas oficiais e foram importadas com `status='anulada'`, sem gabarito; **2025 D2 q170** foi recuperada (alternativa E e gráficos A–E) e **2026 D2 q164** recebeu a figura do quadro. Cobertura textual INEP 2024–2026: **555/555**.
- Auditoria de 2024 D2: o esquema de nitrogênio/carbono foi movido da q102 para a q103; as tabelas oficiais de q147, q151 e q171 (Cifra de César) foram recuperadas; as setas A–E da q122 foram refeitas em fundo branco; e o asset da q110 foi recomposto sem a caixa cinza intermediária. Com isso, 2024 D2 passou a 49 questões com figura e 70 assets.
- Acessibilidade: 21 `altText` de figuras com duas imagens ou descrições plurais foram corrigidos (q16/q125/2024, q109/2025, q41/q157/q163/q166/q171/2026 e genéricos `(figura)`), sem alterar imagens, hashes ou URLs.
- Idioma 2025 D1: a extração original gravou os dois blocos como inglês e o segundo sobrescreveu as alternativas do primeiro; o banco foi corrigido com as alternativas próprias e os gabaritos oficiais de cada variante (inglês E/A/D/D/D, espanhol D/C/B/A/D).
- Publicação em 2026-12-07: o commit `47ef3f1` foi enviado para `main`; CI e Pages passaram. O `index.json` público foi validado com **93 provas/7.244 questões/35.908 alternativas/419 assets**, **258 assets INEP** e **0 imagens faltando**; q110, q122, q171, as 5 anuladas, q170 e as variantes de 2025 D1 foram conferidos.
- Auditoria visual: as 65 imagens de alternativas estão corretas. Restam cortes menores em q125/2025 D2 (circuito), q141/2024 D2 (título do gráfico), q101/2025 D2 (trecho do enunciado), q34/2025 D1 e q95/2026 D2; o `altText` da q135/2024 D2 descreve a reação em vez da tabela. Em 60/65 alternativas visuais o `altText` é genérico, mas o contrato manda renderizar `alternatives[].text` (q122/2024 é o caso modelo).
- Pendência: push do Study Hub. O adapter foi implementado no clone `data/tmp/studyhub` (allowlist de origem, `assets` → `files`/`altFiles`, CSP e testes), com 95 testes e build passando e commit local `2cb9f73`, mas ainda sem push no repositório separado. As variantes de espanhol de q1–q5 já existem em 2024, 2025 e 2026.
- **Não reexecutar `attach_enem_images.py` para 2024 D2:** ele ainda reproduz o recorte antigo da q102 e não conhece os ajustes manuais q102→q103, q147, q151, q171, q110 e q122. Se precisar, reaplicar `fix_q103.py`, `fix_2024_tables.py`, `fix_q171.py` e `fix_q110_q122.py` (cópias em `C:\Users\thg\AppData\Local\Temp\opencode\`) e reexportar.
- Agentes especializados criados em `.opencode/agents/` (`inep-ingest`, `assets-audit`, `deploy-verify`, `api-dev`) e guia compartilhado `AGENTS.md` para acelerar as próximas rodadas.

## (a) Fase atual

**Conclusão em andamento em 2026-12-06.** O usuário pediu para continuar até o final sem pedir aprovação entre fases. Ingestão 2009–2023 concluída (2741 questões); 2024–2026 acrescentados por PDFs oficiais do INEP (544 questões, 6 inválidas reportadas). ENEM: 18 provas/3.285 questões. Estado final desta rodada: **93 provas/7.233 questões** (ENEM + Fuvest + UFRN + FGV), confirmado por `/v1/health`; Fuvest, UFRN e FGV publicadas com `publish = 1` e `license_status = 'incerto'`; a FGV mantém `review_status = 'revisar'` por decisão explícita do responsável.

Export estático (2026-12-07): o gerador `scripts/export-static.ts` foi corrigido para produzir **um JSON/.gz por prova** (antes filtrava apenas por ano, duplicava questões de provas do mesmo ano e sobrescrevia arquivos). O novo `index.json` lista as **93 provas**, **7.233 questões únicas**, **35.853 alternativas** e **161 assets de imagem**; `data/assets` é copiado para `dist-static/assets` e `PUBLIC_ASSET_BASE_URL` reescreve as URLs quando necessário. O diretório obsoleto `dist-static-final/` foi removido do Git e o relatório de armazenamento foi regenerado. A auditoria `pnpm.cmd audit:assets` (também no CI) confirmou **163 WebP locais** — 161 no manifesto `assets` e 2 compartilhados inline no HTML — sem arquivos faltando. Suíte com **39 testes**.

Deploy estático (2026-12-07): GitHub Pages ativado com origem **GitHub Actions** e workflow `.github/workflows/pages.yml`. O run `47758069925` concluiu com sucesso e publicou **https://thg1337.github.io/API-VESTIBULAR/** (página inicial, `index.json`, JSONs por prova e imagens com URLs relativas). O site foi verificado por HTTP 200 para HTML, índice, prova e WebP. A API REST Node/Hono continua apenas local; não há credenciais de um host Node configuradas no repositório.

Integração (2026-12-07): o export passou a gerar `search-index.json` (7.233 entradas, 2,6 MB; 603 KB gzip), `question-map.json` (id da questão → id da prova) e `api-client.js`, um cliente ES module sem dependências com `listExams`, `findExam`, `getExam`, `getQuestions`, `getQuestion`, `search`, `imageUrl` e `refresh`. O GitHub Pages envia `Access-Control-Allow-Origin: *`, então o acervo pode ser consumido por qualquer domínio. Guia em `docs/INTEGRACAO.md`; a página inicial ganhou links para o índice, busca e cliente.

Fase 2 concluída para 2023/2022: 182/183 e 183/185 questões inseridas (as 3 restantes têm 4 alternativas na fonte); 365 questões no banco; idempotência comprovada por duas execuções seguidas com hashes idênticos nos 4 relatórios e nenhuma prova duplicada. Correções reais aplicadas: `context + alternativesIntroduction` formam o enunciado; alternativas com `text=null` usam a URL real de `file`; `ensureExam` verifica antes de inserir para não duplicar `exams` com `day NULL`; relatórios são gerados mesmo nas reexecuções.

Fase 4 concluída: API Hono/OpenAPI 3.1 rodando, 37 testes passando, curl real executado para todos os endpoints. Fase 5: export estático e `STORAGE_REPORT.md` serão regenerados com 18 provas ao final da rodada de relatórios em segundo plano.

Bancas bloqueadas — Unicamp/Comvest V0 concluído **sem nenhum download**: `robots.txt` oficial diz `Disallow: /`, então a ingestão automatizada está bloqueada pela regra do adendo; não encontrei termos de reuso das provas (INCERTO). Documentação em `docs/LICENCAS.md` e `docs/FONTES_unicamp.md`. Não criei instituição nem baixei PDF.

Demais bancas (Unesp/Vunesp, UERJ, UFRGS, UFMG, UFPR, Einstein) também passaram pelo V0 **sem nenhum download**: Vunesp retornou 403/timeout; no portal da UERJ (`vestibular.uerj.br`) o `robots.txt` diz `Disallow: /` (o domínio `www.uerj.br` permite, mas não é o que publica as provas); UFRGS/UFRGS-vestibular falharam por transporte; UFMG 403/timeout; UFPR 404; Einstein timeout/403. Registros em `docs/FONTES_unesp.md`, `docs/FONTES_uerj.md`, `docs/FONTES_outras.md` e na seção correspondente de `docs/LICENCAS.md`. Nenhuma instituição ou questão foi criada para essas bancas.

Adendo — Fuvest V0+V1+V2(2025, 2024) concluídos **localmente, sem publicação**: `docs/LICENCAS.md` registra **INCERTO**; o usuário autorizou prosseguir localmente com `publish = 0`. V1: migration 0003/0004 (institutions, source_documents, colunas de revisão, `area='indefinida'`), um único PDF (FUVEST 2026 1ª fase V1) baixado e apagado após extração com `pdfplumber@0.11.11`, 90 questões inseridas (89 com gabarito, questão 3 anulada), `review_status='revisar'`, `institutions.publish=0`, `license_status='incerto'`. APIs e export filtram instituições não publicadas: `/v1/health` continua 18 provas/3285 questões e `/v1/institutions` devolve `[]`. Relatório `reports/fuvest_2026.md` traz 5 questões para revisão manual antes de V2. V2 começou por 2025: PDF V1 processado um por vez e apagado, 90 questões extraídas/inseridas (corrigido o extrator para marcadores `02 { }` e um bug de reutilização da variável `matches`), 34 páginas, 90/90 com gabarito. `reports/fuvest_2025.md` gerado. 2024: prova V + gabarito retificado, 90 questões extraídas/inseridas (terceiro formato de marcador: número solitário), 36 páginas, 90/90 com gabarito; `reports/fuvest_2024.md`. Total Fuvest local: 270 questões, `publish=0`. API pública permanece 18 provas/3285 questões e `/v1/institutions` = `[]`.

Lote completo 1977–2021 executado em 2026-12-06, seguido de segundo passe corretivo: **2.522 questões Fuvest** no banco (47 exames/dias), **1.929 com gabarito**, `publish = 0`. Cobertura detalhada em `reports/fuvest_cobertura.md`. O segundo passe recuperou 1978 (58 extraídas/53 únicas), 1979, 1980–1993 e corrigiu 2013 (59/59) e 2014 (83/82), que haviam sido gravados como dia 2 por causa de um link de índice capturado como prova. **Bloqueados sem OCR:** 1984, 1985, 1987, 1994–1997 (PDFs digitalizados), 2002-dia2 e 2021 (fonte codificada sem mapeamento) e 2018 (questões sem marcadores textuais). A extração de 1980–1993 é parcial por layout em subcolunas; nenhum dado foi inventado.

Diagnóstico (2026-12-06) do lote de anos antigos da Fuvest: 1977–2021 falharam por **dois motivos reais e distintos**, não por OCR. (1) `SEM_URL`: os nomes de arquivo variam (`fuv2019.gabarito.oficial.pdf` sem "fase", `fuvest_2001_prova_primeira_fase_dia_1.pdf`, `fuvest1977-fase1-prova-exame1.pdf`, `fuvest_1985_prova_primeira_fase.pdf`); a regra de descoberta foi ampliada. (2) `SEM_EXTRACAO`: alternativas em `a)`/`b)` e marcadores inline (`07 Uma maneira...`), além do gabarito antigo com **duas metades por linha** (`C 01 ... A 46 ...`). O PDF de 2010 é textual: com o parser ampliado passou a extrair 76 questões e o gabarito a ler 90 respostas (validado com `debug_gab.py`). Nenhum ano antigo foi inserido ainda; uma varredura das páginas oficiais está em segundo plano para corrigir a descoberta sem inventar URLs.

Publicação e OCR (2026-12-06, decisão explícita do responsável): Tesseract 5.4 (por) instalado localmente; OCR aplicado somente quando a extração de texto falhou. Recuperados 1984 (15), 1985 (9), 1987 (5), 1994 (5), 1995 (4+4), 1996-dia1 (2), 2002-dia2 (32), 2018 (58) e 2021 (47). O marcador `V.NN` recuperou 1998-dia1 (71), 1999-dia1 (73/73 com gabarito) e 2000-dia1 (73/73), substituindo fragmentos de 1–3 questões. Total final: **2.916 questões Fuvest em 57 exames/dias, 2.197 com gabarito**. Publicação ligada por autorização do responsável: `institutions.publish = 1`, `license_status = 'incerto'` (não há termo da banca); `/v1/health` → **75 provas/6.201 questões**, `/v1/institutions` → Fuvest com licença incerta e questão Fuvest 3286 → 200. Residuais sem recuperação segura: 1996-dia2 e 1997 (0), 1994–1996 com cobertura mínima e 1980–1993 parcial, por layout em subcolunas ou digitalização de baixa qualidade; nenhum dado foi inventado. Relatórios: `reports/fuvest_cobertura.md`, `reports/fuvest_ocr.md`, `reports/fuvest_dia1_recuperado.md`.

UFRN (2026-12-06, V0+V1, **publicada**): `robots.txt` retorna 404 e o acervo COMPERVE 2002–2013 está acessível. Processados os dias 1 e 2 de **2011–2013** (variante Inglês): **312 questões em 6 exames/dias, todas com gabarito oficial**, cobertura integral (60/60 no dia 1 e 44/44 no dia 2), `source = 'ufrn'`, `review_status = 'ok'`, `has_image = 1` em **84 questões**, `institutions.publish = 1`, `license_status = 'incerto'`. Publicação autorizada explicitamente pelo responsável em 2026-12-06, que assumiu a responsabilidade pelo uso; aplicada pelo script auditável `tools/pdf-ingest/publish_ufrn.py --confirm`, com a decisão em `license_notes`. A revisão das 312 questões foi aprovada pelo responsável em 2026-12-06 (`approve_ufrn_reviews.py`). `/v1/health` naquele momento → **81 provas/6.513 questões**; `/v1/institutions` → Fuvest e UFRN, ambas com licença incerta. O dia 1 é majoritariamente Natureza/Matemática + 12 Linguagens; o dia 2 tem 20 Linguagens + 24 Humanas. O dia 3 é discursivo e não entra no modelo de múltipla escolha; 2002–2010 usam PDFs por combinação de disciplinas e não foram processados. As 8 questões antes ausentes (2011-d1 4 e 16; 2011-d2 31; 2012-d1 1, 8, 20 e 21; 2013-d1 46) foram recuperadas: equações/frações transcritas e alternativas visuais com placeholders `[imagem X]` + imagem completa da questão. Questões com figura/mapa/charge/tabela também recebem a imagem completa como asset. O extrator UFRN usa PyMuPDF com faixas/duas colunas, remove rodapés e textos de apoio e descarta alternativas vazias. A migration `0005_exams_year_day_source.sql` foi incluída no journal do Drizzle (a chave única de `exams` agora é `(year, day, source)`), permitindo UFRN e Fuvest no mesmo ano/dia. Durante a importação, o `cleanup_exam.py` apagou por engano 55 questões da Fuvest 2013 por usar `--source` com default; as questões foram restauradas do backup e o script passou a exigir `--source` explicitamente. Relatórios: `docs/FONTES_ufrn.md`, `reports/ufrn_cobertura.md`, `reports/ufrn_revisao.md`, `reports/ufrn_dia1.md`, `reports/ufrn_dia2.md`.

FGV (2026-12-06, V1 local, **publicada com revisão pendente**): `robots.txt` de `https://vestibular.fgv.br/` não bloqueia as páginas de provas/gabaritos. Processadas as edições **2027.1**, **2026.2**, **2026.1**, **2025.2**, **2025.1**, **2024.2**, **2024.1**, **2023.2**, **2023.1**, **2022.2**, **2022.1** e **2021.1**: **720 questões** no total, **717 com gabarito oficial**, **3 anuladas** (2027.1, questão 10; 2026.2, questões 19 e 53) e **77 com imagem**; `source = 'fgv'`, `external_id = fgv:<ano>:<edição>:<numero>`, e `day` identifica a edição (1 = primeira, 2 = segunda), não o dia de aplicação. Foram usados apenas os ZIPs oficiais da página de provas e gabaritos. Apenas uma versão de cada caderno foi importada (`T01`, `Tipo 1`, `A101`, `A` ou o caderno unificado indicado no manifesto); versões alternativas da mesma prova foram descartadas para evitar duplicatas. Em 2025.1 o PDF é escaneado e a transcrição usou OCR local (Tesseract 5.4, português) com conferência visual das 18 páginas; o gabarito foi lido dos retângulos amarelos vetoriais. Em 2024.1 o caderno usa layout antigo sem numeração de questões; os 60 blocos foram reconstruídos pela ordem de leitura e o gabarito foi lido dos destaques amarelos. Em 2024.2 e 2023.2 as alternativas usam A–E em BoldCond; em 2023.1, 2022.2, 2022.1 e 2021.1 o extrator híbrido reconhece quadrados Wingdings, alternativas Helvetica sem letra e alternativas A–E, além de gabaritos com quadrado preenchido ou retângulo amarelo. Fórmulas, frações empilhadas e fatoriais podem perder parte da estrutura; a revisão permanece pendente. A edição 2023.1 também cobre Direito e Administração Pública, pois o ZIP desse processo contém os mesmos cadernos objetivos (SHA-256 idênticos) e não foi duplicada. 2019.1 e 2024.1 Período 3 não têm prova objetiva completa no pacote oficial (apenas materiais discursivos e gabaritos) e ficaram fora do escopo. Os PDFs, ZIPs e gabaritos foram apagados após a extração. Publicação autorizada explicitamente pelo responsável em 2026-12-06, que assumiu a responsabilidade pelo uso; `publish = 1`, `license_status = 'incerto'`, `review_status = 'revisar'` em todas as questões, aplicada pelo script auditável `tools/pdf-ingest/publish_fgv.py --confirm`. A API pública passa a ter **93 provas/7.233 questões** e `/v1/institutions` inclui FGV. Anos com várias provas exigem `institution`, `source` ou `day`, como `GET /v1/exams/2026?institution=fgv`. Relatórios: `docs/FONTES_fgv.md`, `reports/fgv_cobertura.md` e `reports/fgv_<edição>.md`.

Imagens FGV 2026.2 (2026-12-07): o ZIP oficial foi rebaixado e o SHA-256 do `T2OBJ-T01.pdf` permaneceu `ab41e2e7795bc63f92ebba68df4c0306b96def95496e4aa0571c9e1d15d95def`, idêntico ao manifesto. Foram recuperadas as imagens de passagem **q35** (retrato de Franz Liszt), **q36** (caricatura de Liszt ao piano), **q38** (fotografia de um casal) e **q44** (ilustração histórica), com recortes fixos em `tools/pdf-ingest/fgv_2026_2_crops.json`. A FGV passou a **77 questões com imagem** e o total local para **161**; o ZIP, o PDF e os PNGs temporários foram apagados.

Correção de dados (2026-12-07): a auditoria global encontrou **3.285 questões sem linhas em `alternatives`** — 2.741 do ENEM e 544 do INEP — embora todas tivessem gabarito; a API devolvia `alternatives: []` para elas. O cache oficial do enem.dev (2009–2023) e os JSONs extraídos do INEP (2024–2026) foram usados para preencher **16.425 alternativas** sem novas requisições: 13.705 do ENEM e 2.720 do INEP. Nenhum enunciado, questão ou gabarito foi alterado; 14 entradas de cache sem correspondência no banco foram ignoradas (questões inválidas já descartadas na importação). `storeQuestion` e os importadores agora completam alternativas em reexecuções, e `pnpm backfill:alternatives` repete a operação de forma idempotente. A API passou a devolver 5 alternativas com a correta marcada também para ENEM/INEP; `/v1/health` continua **93 provas/7.233 questões**.

**Fase 3 — Imagens:** por instrução explícita do usuário ("pode continuar mesmo sem ele ter terminado"), o código da Fase 3 está sendo escrito em paralelo. **Nenhum processamento de imagem, escrita no banco ou upload será executado** até a ingestão da Fase 2 terminar e ser conferida.

Fase 0: concluída e aprovada. Fase 1: repo criado em `E:\API-VESTIBULAR` (unidade E, conforme pedido do usuário), com `node_modules`, `data` e `reports` também no disco E. Os dois documentos da Fase 0 foram copiados de `D:\API\docs` para `E:\API-VESTIBULAR\docs`. A sessão do OpenCode foi movida para `E:\API-VESTIBULAR`.

Critérios de aceite da Fase 1 verificados: `pnpm.cmd typecheck` (sem saída de erro), `pnpm.cmd lint` (sem saída de erro), `pnpm.cmd test` (3 testes passaram), `pnpm.cmd db:migrate` (`Migrações aplicadas: E:\API-VESTIBULAR\data\enem.db` com todas as tabelas, incluindo `questions_fts`).

Arquivos entregues na Fase 0: `docs/API_NOTES.md` (spec real, exemplos reais de cada endpoint, limites, divergências e plano final), `docs/PROGRESS.md` (esta memória).

Espaço medido ao fim da Fase 0: `du -sh .` → `24K`; `du -sh node_modules data` → falhou com "cannot access 'node_modules': No such file or directory" e "cannot access 'data': No such file or directory" (pastas ainda não existem, pois não há código de produto).

Espaço medido ao fim da Fase 1: `du -sh .` → `187M`; `du -sh node_modules data` → `187M node_modules`, `96K data`. Abaixo do limite de 400 MB.

Ordem de trabalho acordada pelo usuário:
1. ENEM (prompt principal) é prioridade: Fases 0 → 5.
2. Adendo de vestibulares (Fuvest → Unicamp → Unesp → ...) **só começa depois que a Fase 4 do ENEM for aprovada**. Dentro do adendo: V0 (páginas oficiais + docs/LICENCAS.md + docs/FONTES_<banca>.md, parar e perguntar) → V1 (migration + 1 prova + 5 questões para revisão) → V2 (escalar anos após "aprovado").

## (b) Decisões tomadas e por quê

- `pnpm` + Node 20, conforme exigido no prompt principal. **Divergência aceita pelo usuário em 2026-12-06:** usar o Node v24.22.3 já instalado (opção B), documentando o desvio da spec; o usuário autorizou `corepack enable` + PATH do usuário (opção A).
- **Framework: Hono** (decidido pelo usuário em 2026-12-06).
- **Destino de imagens em dev/testes: pasta local** (decidido pelo usuário em 2026-12-06); R2/B2 seguem configuráveis via `.env` para produção, sempre com `--confirm`.
- Nada de autenticação, endpoints de escrita, frontend ou Docker (fora de escopo).
- Nenhum dado/texto do enemhubAPI será commitado, servido ou copiado para testes; a amostra serve apenas de inspiração de formato/taxonomia.
- Nenhuma credencial em código; segredos apenas em `.env` (no `.gitignore`), `.env.example` sem valores.
- Bancas de vestibular começam com `publish = false`; alterar só com autorização explícita "liberado para <banca>" do usuário.
- Não adivinhar URLs de PDF nem termos de uso; se não ler, marcar INCERTO e perguntar.
- Fonte de conteúdo ENEM: API pública `https://api.enem.dev/v1` (sem auth, com rate limit). Código GPL-2.0 deles: consumir API, não copiar código.
- Gabaritos oficiais INEP (gov.br) são a Fonte C; divergência → `answer_verified = false` + `reports/divergencias.md`, sem "corrigir" gabarito.
- **Fonte A descoberta na Fase 0:** a spec real está em `GET https://api.enem.dev/v1` (OpenAPI 3.0.3), não em `/openapi.json` (404 em 4 URLs testadas). Anos disponíveis: 2009–2023; **2024 retorna 404**. Ver detalhes em `docs/API_NOTES.md`.
- **Estratégia de ingestão escolhida:** não usar `offset` da fonte (paginação instável: 49+51+51+30=181 itens para `total=183`, com duplicatas nas bordas). Usar `GET /exams/{year}` como lista canônica de `(index, language)` e buscar cada questão individualmente; um `.json.gz` por prova com o bruto agregado; checkpoint por questão.
- **Chave única de `questions`:** o índice se repete entre `espanhol`/`ingles` com gabaritos diferentes (q1/2023: A em espanhol, B em inglês). Usar `(exam_id, index, language)`, com `language NULL` normalizado para `''` na prática (SQLite UNIQUE trata NULL como distinto). Decisão a implementar/validar na Fase 1.
- **Mapeamento de `discipline`:** fonte usa `ciencias-humanas`/`ciencias-natureza`; contrato usa `humanas`/`natureza`. `subject`, `topic` e `day` não existem na fonte → `NULL`.
- **Imagens da enem.dev:** robots.txt permite (`Allow: /`), site afirma dados de domínio público, mas **não encontrei termos específicos sobre reuso de imagens** → "ponto a confirmar" no README e `--dry-run` por padrão.
- **Unidade E para tudo que ocupa espaço** (pedido do usuário em 2026-12-06): repo em `E:\API-VESTIBULAR`; `node_modules`, `data` e `reports` dentro dele. E: tem ~999 GB livres.
- **TypeScript 5.9.3, não 7.0.2:** `pnpm view typescript version` retornou 7.0.2, mas `typescript-eslint@8.74.0` declara peer `typescript >=4.8.4 <6.1.0`. Versão 5.9.3 fixada explicitamente (verificada com `pnpm view typescript@5 version`).
- **@types/node 24.19.4** (verificado com `pnpm view @types/node@24 version`) para acompanhar o Node 24 instalado.
- **`pnpm approve-builds esbuild --yes`:** necessário porque o pnpm 12 bloqueia scripts de build por padrão (`ERR_PNPM_IGNORED_BUILDS`). Aprovação registrada em `pnpm-workspace.yaml` (`allowBuilds: esbuild: true`).
- **FTS5 verificado:** `better-sqlite3@13.2.0` declara `engines.node >=22`; `pragma compile_options` contém `ENABLE_FTS5`; SQLite 3.54.1.
- **`language_key`:** coluna extra (não prevista literalmente no contrato) para fazer cumprir a unicidade `(exam_id, number, language)` quando a fonte dá `language = null` — SQLite UNIQUE ignora NULL. `language` continua nullable para a API.
- **Identidade local do git:** como não havia configuração global, usei `Thg1337 <Thg1337@users.noreply.github.com>` (baseado no usuário do GitHub informado). Se o usuário preferir outro e-mail, basta `git config user.email ...` e emendar os commits.
- **Fase 2 — anos:** 2023 e 2022 (2024 não existe na Fonte A: 404 real). Decisão padrão adotada por não ter havido resposta às perguntas.
- **Fase 2 — dependências verificadas:** `pdfjs-dist@6.5.438` (engines `>=22.13 || >=24`), `marked@18.4.0`, `sanitize-html@2.18.2`, `@types/sanitize-html@2.16.2`. Exports reais conferidos: `getDocument` em `pdfjs-dist/legacy/build/pdf.mjs`, `marked.parse`, `sanitize-html` default. `isEvalSupported` **não existe** nos tipos do pdfjs 6.5.438 (removido após erro real do typecheck).
- **Fase 2 — INEP:** página oficial "Provas e Gabaritos" descoberta por link real; PDFs D1 (1–90) e D2 (91–180). O gabarito oficial nunca é alterado; questão 177/2023 está "Anulado" no PDF e A na Fonte A → `status='anulada'`, `answer_verified=0` e linha em `reports/divergencias.md`.
- **Fase 2 — download de PDF:** `curl.exe` e `fetch` do Node falham com `ECONNRESET`; `Invoke-WebRequest` funciona. PDF baixado um por vez em `data/tmp` e apagado imediatamente.
- **Fase 2 — validação:** itens inválidos não entram no banco, mas são listados em `reports/invalidas.md` (não descartados em silêncio).
- **Fase 2 — composição do enunciado:** Fonte A usa `context` e `alternativesIntroduction`; quando `context` é nulo, o enunciado está no segundo campo. Concatenar os dois campos reais evitou descartar 55 questões de 2023.
- **Fase 2 — alternativas-imagem:** `text=null` + `file` é a forma real da fonte; a URL real é gravada como texto simples e listada em `reports/alternativas_imagem.md`.
- **Fase 4 — dependências verificadas:** hono 4.13.23, zod 4.6.7, @hono/zod-openapi 1.6.4, @hono/swagger-ui 0.6.3, @hono/node-server 2.1.11, ajv 8.17.1. Exports reais conferidos: `OpenAPIHono` (não `OpenApiHono`), `createRoute`, `getOpenAPI31Document`, `swaggerUI`, `serve`, `Ajv2020`.
- **Fase 4 — erros:** handlers do `openapi()` só retornam 200; erros 400/404 são lançados como `ApiError` e formatados em `onError`. 429 sai direto do middleware de rate limit.
- **Fase 4 — 304:** implementado em middleware porque o handler tipado só pode retornar JSON 200. Confirmado por `Invoke-WebRequest` (curl não repassou o header condicional no teste manual).
- **Fase 5 — CI:** versões de actions verificadas nos releases oficiais: checkout v7.0.1, setup-node v7.2.0, pnpm/action-setup v6.1.1. CI ainda não executado no GitHub (configuração local apenas).
- **Pesquisa de extração (pedido do usuário):** `docs/PESQUISA_EXTRACAO.md` compara pdfjs-dist 6.5.438 (manter), pdf-parse 2.4.5 (não adotar: duplica pdfjs), pdfplumber 0.11.11 (adotar, pinned), PyMuPDF 2.2 (não adotar: AGPL + dependências pesadas), pypdf 7.2.0 (só verificação pontual).
- **2024–2026 via INEP:** opção 2 escolhida pelo usuário. `pdfplumber==0.11.11` instalado em venv isolado `tools/pdf-ingest/.venv` (gitignored). Versões NVDA (texto linearizado) + gabaritos do mesmo caderno; um PDF por vez em `data/tmp`, apagado após extração. Formatos reais: 2024 `a.`, 2025 `a)`, 2026 `a.`; seção "opção inglês/inglês" com e sem acento. Nenhum OCR. Questões sem gabarito vão para `reports/inep_2024_2026.md`.
- **Busca web:** integração de busca retornou HTTP 402; a pesquisa foi feita nos registros oficiais npm/PyPI e READMEs publicados nesses registros.
- **Correções de auditoria:** API converte `language = ''` do banco para `null` na saída (confirmado por curl: q35 → `language: null`); rate limit remove buckets expirados; validação rejeita `discipline` desconhecida em vez de assumir `linguagens`. Conferido nos caches: 1654 questões, **zero** `discipline` nula (linguagens 429, humanas 467, natureza 370, matematica 388). 28 testes passando.

## (c) Comandos úteis

Ambiente investigado em 2026-12-06 (PowerShell, `D:\API`, vazio):

| Comando | Resultado real |
|---|---|
| `node -v` | FALHOU: "The term 'node' is not recognized..." |
| `pnpm -v` | FALHOU: "The term 'pnpm' is not recognized..." |
| `git --version` | FALHOU: "The term 'git' is not recognized..." |
| `python --version` | FALHOU: "Python was not found; run without arguments to install from the Microsoft Store..." |
| `Get-Command du` | MISSING |
| `Get-Command bash` | MISSING |
| `wsl --status` | FALHOU: subsystema do Windows para Linux não está instalado |
| `Get-PSDrive C` | Used 72.532.328.448 / Free 54.624.284.672 bytes |
| `Get-PSDrive D` | Used 753.411.026.944 / Free 246.792.060.928 bytes |
| `C:\Users\thg\AppData\Local\pnpm` | existe, vazio |
| `D:\Program Files\nodejs\node.exe` | ENCONTRADO, mas **v24.22.3** (não é Node 20) |
| `D:\Program Files\Git\cmd\git.exe` | ENCONTRADO: `git version 2.56.1.windows.1` |
| `D:\Program Files\nodejs\corepack.cmd pnpm --version` | funcionou: baixou e reportou **12.26.0** (internet acessível ao registro) |
| `where.exe /R "D:\Program Files" node.exe` | só `D:\Program Files\nodejs\node.exe` |
| `where.exe /R "C:\Program Files" node.exe` | apenas runtime interno do OpenAI Codex (v26), fora de uso |

Node/pnpm/git existem, mas não estavam no `PATH`: `node -v`, `pnpm -v` e `git --version` falhavam em uma sessão nova. Corrigido em 2026-12-06: PATH do usuário passou a conter `D:\Program Files\nodejs` e `D:\Program Files\Git\cmd`; `corepack enable` criou `pnpm`, `pnpm.CMD` e `pnpm.ps1` (a primeira tentativa falhou com `Internal Error: not found: corepack` porque a sessão ainda não tinha o diretório do Node no PATH; corrigido prefixando o PATH).

Verificação final real: `node -v` → v24.22.3; `pnpm.cmd -v` → 12.26.0; `git --version` → 2.56.1.windows.1; `& 'D:\Program Files\Git\usr\bin\du.exe' --version` → du (GNU coreutils) 8.32.

**Ajustes de ambiente para os comandos do projeto (documentados, sem mudança extra no sistema):**
- No PowerShell, usar `pnpm.cmd` em vez de `pnpm`: o `pnpm.ps1` é bloqueado pela política de execução (`PSSecurityException`).
- `du` não está no PATH; usar `& 'D:\Program Files\Git\usr\bin\du.exe' -sh ...`.

Comandos úteis no repo `E:\API-VESTIBULAR` (use `pnpm.cmd` no PowerShell):
- `pnpm.cmd install`, `pnpm.cmd typecheck`, `pnpm.cmd lint`, `pnpm.cmd test`, `pnpm.cmd db:migrate`, `pnpm.cmd clean:cache`, `pnpm.cmd space`
- `pnpm.cmd db:generate` (gera migration a partir do schema); `pnpm.cmd exec drizzle-kit generate --custom --name=<nome>` (migration SQL manual, ex.: FTS5)
- `pnpm view <pacote> version` antes de adicionar qualquer dependência (regra anti-erro 2)
- Medição de espaço: `& 'D:\Program Files\Git\usr\bin\du.exe' -sh .` e `... -sh node_modules data`, ou `pnpm.cmd space`
- Git: prefixar `$env:PATH = [Environment]::GetEnvironmentVariable('Path','User') + ';' + $env:PATH` antes de `git ...`

## (d) Problemas em aberto

1. **RESOLVIDO (Fase 0):** divergência de versão do Node — o usuário escolheu usar o v24.22.3 instalado e documentar o desvio da spec "Node 20".
2. **RESOLVIDO (Fase 0):** PATH/shims — `corepack enable` + PATH do usuário autorizados e executados; confirmado `du (GNU coreutils) 8.32` em `D:\Program Files\Git\usr\bin\du.exe`.
3. **Python real** (para o adendo de PDFs) está em `D:\Python314\versions\cpython-3.14.10-windows-x86_64-none`, fora do PATH; só será necessário depois da Fase 4 do ENEM.
4. **RESOLVIDO (Fase 2):** gabaritos INEP obtidos da página oficial "Provas e Gabaritos"; PDFs processados um por vez e apagados.
5. **Termos de reuso de imagens da enem.dev:** Fase 0 não encontrou termos específicos → registrar "ponto a confirmar" no README e manter `--dry-run` por padrão; se o usuário tiver fonte oficial, fornecer.
6. **RESOLVIDO (Fase 2):** ano substituto de 2024 = 2022 (padrão recomendado adotado na ausência de resposta).
7. **Questões anuladas:** não apareceram nas 181 questões de 2023 analisadas; verificar 2009–2022 na Fase 2 antes de implementar `status='anulada'`.
8. **Qualidade dos dados da fonte:** questões 34 e 174 ausentes em 2023; `context` com `broken-image.svg` e trechos em cirílico (`ТЕХТО II`) em questões reais. Não reescrever: registrar em relatórios.
9. **RESOLVIDO (Fase 1):** tipos/exports reais confirmados para drizzle-kit (`defineConfig`), `drizzle-orm/sqlite-core` (`sqliteTable`, `integer`, `text`, `uniqueIndex`, `index`, `check`), `drizzle-orm` (`sql`), `drizzle-orm/better-sqlite3/migrator` (`migrate`), better-sqlite3 (SQLite 3.54.1, FTS5 habilitado), tsx e Vitest. Pendente para fases seguintes: Hono, Zod, sharp e @aws-sdk/client-s3.
10. **Verificação de PRAGMA via one-liner não concluída:** três tentativas falharam por quoting do PowerShell (erros completos no relatório da Fase 1). Conforme regra 4, parei; a funcionalidade não é bloqueante porque `db:migrate` aplica os PRAGMAs e os testes cobrem o schema. **Peço ajuda/autorização para uma quarta tentativa** (arquivo `.mjs` dentro do repo, onde a resolução de `better-sqlite3` funciona), se desejar essa verificação extra.
11. **Push ao GitHub:** repo local inicializado com 3 commits; `git ls-remote https://github.com/Thg1337/API-VESTIBULAR HEAD` funcionou e não retornou refs (repo vazio). Push ainda não executado — credenciais não confirmadas.
12. **Ingestão em segundo plano:** comandos `pnpm.cmd ingest` rodando; ao concluir, conferir `reports/ingestao.md`, `reports/invalidas.md`, `reports/divergencias.md`, contagens e idempotência (segunda execução).
13. **Aba do navegador do INEP:** tentativa de fechar retornou `browser.tab_unavailable` porque a sessão já não tinha abas abertas — sem ação pendente.

## Classificações e seleção por ano (2026-12-07)

- Auditoria das fontes usadas: enem.dev, INEP, FGV, Fuvest e UFRN só fornecem área (ou nem isso); nenhuma publica `subject`/`topic` por questão. A cobertura real permanece **0/7.244** em ambos os campos e `GET /v1/subjects` retorna `200 []`.
- Adicionado `scripts/backfill-classifications.ts` com mapping explícito por `source + year + day + number + language`, preenchendo somente campos `NULL`, preservando existentes, contando sem prova/sem questão/ambíguas e idempotente na segunda execução. `data/classifications.json` está vazio porque não há fonte oficial; o formato e as limitações estão em `docs/CLASSIFICACOES.md`.
- Documentada a seleção de prova por ano em `README.md`, `README.en.md` e nas descrições OpenAPI: sem filtros, prioriza `day = null` (ENEM/INEP); senão, a única prova do ano; senão, 404. Com filtros, usa a primeira prova por `id`; filtros que correspondem a mais de uma edição usam a de menor `id` e `day` fixa a edição.
- Testes adicionados para agregação/filtros de `subject`/`topic`, preservação, idempotência, dry-run e seleção de prova nas duas rotas. Nenhum dado do banco foi alterado: **93 provas, 7.233 questões, 35.853 alternativas, 161 assets**; `audit:assets` 163 referências / 163 arquivos.
