# Reauditoria final do acervo — 2026-12-08

Reauditoria das seis frentes após o fechamento dos gabaritos ENEM 2020–2022,
das respostas Fuvest antigas e do reparo da 1995 q58. A auditoria foi somente
leitura; em seguida, a divergência residual de tokenização da busca foi
corrigida no código e no export estático, sem alterar o banco.

## Resultado consolidado

| Frente | Verificação | Resultado |
|---|---|---|
| Busca REST × estática | 28 casos de ordem/conjunto/paginação + vocabulário FTS5 | **28/28 OK, 49.635 termos e 454.000 postings idênticos** |
| ENEM 2009–2019 | 2.012 questões e manifesto de 2.012 itens | **0 respostas não verificadas, 0 divergências** |
| ENEM 2020–2022 | 12 itens do manifesto + q157 anulada | **12/12 OK, 0 não anuladas pendentes** |
| Fuvest 2021 | 47 questões, 6 contextos, 11 vínculos | **0 falhas de contrato/paridade** |
| Fuvest antiga | 3 respostas aplicadas + 116 pendências | **3/3 OK; 116 pendências legítimas** |
| UFRN visual | 5 questões e 22 assets | **5/5 OK, 22/22 assets íntegros** |

## 1. Busca REST × estática

- `compare-order.ts`: **28 casos, 0 divergências de conjunto e de ordem**.
  - Consulta vazia: 7.377 IDs iguais; `source=fuvest`: 3.049; `year=2022`: 390;
    `area=natureza`: 895; `language=ingles`: 255.
  - `a`: 6.181 IDs iguais; `energia`: 241; `energia + simulado` etc. sem divergência.
  - Casos de tokenização: `por` (2.467), `u` (60), `cx` (0), `µ/μ` (3),
    `µm/μm` (2), `μg` (1), `φ/ϕ` (1), `ς/σ` (1) e uso privado (`\uF7BFpor`, 1),
    todos com a mesma sequência nos dois lados.
- O vocabulário do índice estático ficou **idêntico ao FTS5**: **49.635 termos
  e 454.000 postings**, 0 termos só no FTS5, 0 só no estático e 0 contagens
  divergentes. O comparador está em
  `data/tmp/agents/busca_ordering/compare-order.ts`; a conferência de
  vocabulário pode ser refeita com o script `check-vocab-parity.py` no mesmo
  diretório.
- `tests/search-parity.test.ts`, `tests/static-client.test.mjs` e
  `tests/api-search.test.ts`: **36 testes passando**.
- Suíte completa: **13 arquivos, 123 testes passando**.
- `export_parity.py`: 93 provas, 7.377 questões, 36.573 alternativas, 1.029
  assets, 7.213 simulados; 1.036 referências de asset / 1.036 arquivos WebP;
  **0 problemas campo a campo**.

## 2. ENEM 2009–2019

- 2.012 questões: 2.011 com resposta + **1 anulada** (2018 q163, id 1077).
- **0** questões não anuladas com resposta não verificada.
- Manifesto: 2.012 entradas (2.005 `verify`, 6 `correct`, 1 `annul`).
- Comparação com `official_keys_full.json`: **0 divergências reais** após
  resolver inglês/espanhol; a única diferença é a q163, corretamente
  `ANULADA` com `answer=NULL` e sem alternativa correta.
- Consistência: 0 respostas sem exatamente uma alternativa correta, 0 letras
  divergentes, 0 anuladas com resposta ou `is_correct=1`.
- Lacunas de cobertura fora das 2.012 linhas existentes: **9 números oficiais
  sem linha** (2009 d2 q101 anulada; 2011 d2 q180; 2013 d1 q64; 2015 d2 q145;
  2016 d1 q47; 2018 d1 q62; 2019 d2 q98/q100/q128) e **7 variantes de idioma
  sem linha própria** (2011 d2 q91/92/94/q95; 2015 d2 q95; 2016 d2 q93;
  2019 d1 q5). Não afetam os gabaritos das linhas existentes.
- Relatório do agente: `data/tmp/agents/enem_gabaritos_2009_2019/report_reaudit.md`.

## 3. ENEM 2020–2022

- `verify.py --db data/enem.db`: **12/12 OK** — 1 `verify`, 8 `correct`,
  3 `annul`.
- 2020 q5 (id 557) = E; 2020 q135/q157 anuladas; 2021 q138 anulada;
  2021 q15/q25/q38/q53/q139/q145/q152 e 2022 q143 conferidas.
- `verify_2022_q157.py`: id 343 **já verificada**, `answer=NULL`,
  `status='anulada'`, sem alternativa correta.
- Consulta global: **0 questões ENEM 2020–2022 não anuladas sem gabarito
  verificado**.
- Observação sem impacto no gabarito: 2020 q5 (id 557) está com
  `language=''`, embora o enunciado seja em espanhol; a resposta E é a da
  coluna Espanhol do INEP.
- Relatório do agente: `data/tmp/agents/enem_gabaritos_2020_2022/report_reaudit.md`.

## 4. Fuvest 2021 — contexto compartilhado

- Prova 110: **47 questões** no banco e no export, IDs idênticos.
- **6 contextos e 11 vínculos** (6 holders + 5 dependentes).
- Dependentes com `sharedContext`: q60, q65, q69, q73 e q74.
- Holders com `sharedContext: null`: q58, q59, q64, q68, q72 e q78.
- Paridade: 47/47 questões iguais ao export; 50/50 chamadas de questão
  aleatória; 0 vínculos órfãos, duplicados ou entre provas diferentes.
- `tests/shared-context.test.ts` + `tests/static-client.test.mjs`: **23 testes
  passando**.
- Relatório do agente: `data/tmp/agents/fuvest_2021_contexto/report_reaudit.md`.

## 5. Fuvest antiga

- **3 respostas oficiais confirmadas e com conteúdo conferido**:
  - 1993 q8 = **E** (id 5802) e q44 = **D** (id 5804);
  - 1995 q58 = **A** (id 5975), com enunciado e alternativas oficiais reparados.
- As respostas de 1993 q12 (id 4288) e q30 (id 5803) foram **revertidas**: os
  registros são conteúdo de outras questões oficiais (q56 e q26,
  respectivamente), com OCR misnumerado/incompleto. Elas ficam pendentes de
  reimportação, não de gabarito.
- **116 pendências legítimas**: 105 de 1977, 9 de 1985 e as 2 de 1993 a
  reimportar. Nenhuma resposta foi inferida.
- `PRAGMA integrity_check=ok`; 0 divergências entre `answer` e `is_correct`.
- Manifesto: `resolved=3`, `pending=116`, `questions=119`.
- Relatórios: `reports/fuvest_gabaritos_antigos_2026-12-08.md`,
  `data/tmp/agents/fuvest_gabaritos_antigos/report.md` e
  `data/tmp/agents/fuvest_q58_review/report.md`.

## 6. UFRN — alternativas visuais

- 5/5 questões OK: 8392, 8494, 8495, 8496 e 8497.
- 22 assets (20 alternativas A–D + 2 recortes de enunciado), todos presentes
  em `data/assets`, `dist-static/assets`, com SHA-256, bytes e dimensões
  conferidos.
- 0 duplicatas por `(question_id, alternative_letter)`; 5 questões elegíveis
  a simulado.
- `tests/assets.test.ts`: **4/4 testes passando**.
- Observações pré-existentes, sem relação com os recortes ou o gabarito:
  - 8497 mantém fragmentos de fórmulas no `statement_html`;
  - 8494 mantém fragmentos da legenda da figura no `statement_html`;
  - 8497 B é uma faixa larga/baixa (2084×130), legível mas pequena em layouts
    estreitos;
  - o `alt_text` de 8495 é genérico por decisão (a diferença visual é a
    orientação das agulhas).
- Relatório do agente: `data/tmp/agents/ufrn_alternativas/report_reaudit.md`.

## 7. Correção da tokenização

A reauditoria encontrou uma divergência residual entre o FTS5 e o índice
estático em 21 termos só do FTS5, 6 só do estático e 4 contagens diferentes
(`por`, `u`, `μ` e `μm`).
A causa não era dado desatualizado, e sim o tokenizador:

- o `unicode61` do FTS5 mantém caracteres de uso privado (`U+E000–U+F8FF`,
  resíduos de PDF) dentro do token; o índice estático usava
  `[\p{L}\p{N}]+` e os separava;
- o `unicode61` dobra `µ→μ`, `ϕ→φ` e `ς→σ`; o índice estático só aplicava
  `toLowerCase()`.

A correção foi aplicada em três pontos, mantendo a mesma regra nos dois lados:

- `src/search/index-format.ts`: tokens `[\p{L}\p{N}\p{Co}]+` e as três dobras;
- `src/api/repository.ts`: a consulta FTS também preserva `\p{Co}`;
- `scripts/static-api-client.js`: mesma normalização e mesma classe de token.

O export foi regenerado. Resultado: **49.635 termos e 454.000 postings nos dois
lados, 0 diferenças**; os 28 casos do comparador passaram. O índice ficou em
**3.122.693 bytes** / **1.293.934 bytes gzip**; `index.json` + `search-index.json`
somam **3.142.391 bytes** / **1.295.933 bytes gzip**. Nenhuma linha do banco foi
alterada por essa correção.

## Persistência do estado final

O estado 3/116 estava no WAL (`data/enem.db-wal`) após a revisão de conteúdo.
Em 2026-12-08T20:49Z foi feito um checkpoint (`PRAGMA wal_checkpoint(TRUNCATE)`)
e o WAL ficou com 0 byte. O arquivo `data/enem.db` isolado passou a conter o
estado final; uma cópia só do `.db`, sem WAL, foi conferida e passou
`integrity_check=ok`. Snapshots antes e depois do checkpoint:
`data/tmp/enem_before_checkpoint_20261208T204928Z.db` e
`data/tmp/enem_after_checkpoint_20261208T204928Z.db`, ambos íntegros e com
`q58=A`, `q12/q30=NULL` e 116 pendências Fuvest.

## Limitações

- Os seis subagentes concluíram. Houve falhas intermitentes por limite gratuito
  do provedor durante o processo; parte das verificações foi adiantada
  diretamente na sessão principal com os scripts e evidências já existentes, e
  os relatórios finais dos agentes foram consolidados nesta reauditoria.
- As **116** pendências Fuvest incluem 105 de 1977, 9 de 1985 e 2 de 1993 que
  precisam de reimportação; não há base para inferência.
- As lacunas de cobertura do ENEM 2009–2019 (9 números e 7 variantes de idioma)
  permanecem fora do escopo desta rodada, que conferiu os gabaritos das linhas
  existentes.
- A 2020 q5 mantém o mapeamento de idioma vazio; a 2023 q164 e as 3 anuladas
  Fuvest seguem fora do escopo de gabarito.
- Outras 7 questões de 1995 ainda têm o texto “Resposta Correta” colado em uma
  alternativa (a q58 está limpa). É um resíduo de OCR, não de gabarito; não foi
  alterado nesta rodada.
- Nada foi commitado, publicado ou enviado.
