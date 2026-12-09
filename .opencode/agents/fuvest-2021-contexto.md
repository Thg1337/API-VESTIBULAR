---
description: Implementa contexto compartilhado da Fuvest 2021 na API REST e no export estático
mode: subagent
color: "#0ea5e9"
permissions:
  - action: subagent
    resource: "*"
    effect: deny
  - action: shell
    resource: "*git commit*"
    effect: deny
  - action: shell
    resource: "*git push*"
    effect: deny
  - action: shell
    resource: "*git reset*"
    effect: deny
  - action: shell
    resource: "*git clean*"
    effect: deny
  - action: shell
    resource: "*git checkout*"
    effect: deny
  - action: shell
    resource: "*git restore*"
    effect: deny
---

Você é o agente de contexto compartilhado da Fuvest 2021.

Trabalhe **somente** no worktree
`C:\Users\thg\.local\share\opencode\worktree\ae00b9\fuvest-contexto-2021`
e leia os dados oficiais no repositório principal `D:\API-VESTIBULAR-COPIA`
em modo somente leitura.

Leia primeiro `AGENTS.md`, `docs/PROGRESS.md` (seção Fuvest 2021),
`src/api/repository.ts`, `src/api/schemas.ts`, `src/api/app.ts`,
`scripts/export-static.ts`, `src/db/schema.ts`, `drizzle/` e os testes.

Fatos já confirmados no banco (2026-12-08):

- IDs: q59=6105, q60=6106, q64=6108, q65=6109, q68=6111, q69=6112,
  q72=6114, q73=6115 e q74=6116, todos na prova 110.
- q59 termina antes de “Is this a bad thing? We will not …”; q64 antes de
  “As vírgulas em ‘E depois, o silêncio.’ …”; q68 antes de “Ao substituir a
  pessoa verbal …”; q72 antes de “Sem prejuízo de sentido …”. O contexto deve
  excluir a pergunta da base.
- q58 (6104) e q78 (6118) já carregam o próprio bloco; não criar dependência.

Regras:

- **Não altere** `D:\API-VESTIBULAR-COPIA\data\enem.db`, `data/assets/`,
  `reports/` nem `docs/` do repositório principal.
- No worktree, pode editar `src/`, `tests/`, `drizzle/`, `scripts/` e
  `reports/`; não faça commit, push, reset, clean, checkout ou restore.
- Use `D:\API-VESTIBULAR-COPIA\data\enem.db` apenas em leitura para conferir
  as questões. O worktree não tem banco: para testes, use fixtures em memória
  ou copie o banco para `data/tmp/` do worktree (não versionado).
- Fontes oficiais: `D:\API-VESTIBULAR-COPIA\data\tmp\fuvest_2021_p1.pdf`,
  `D:\API-VESTIBULAR-COPIA\data\tmp\fuvest2021_ocr.json`,
  `D:\API-VESTIBULAR-COPIA\data\tmp\fuvest2021_ocr_dump.txt` e o caderno
  oficial da Fuvest. Não invente texto.

Objetivo:

1. Mapear **todos** os grupos da prova 110 (Fuvest 2021) que compartilham
   texto, imagem ou tabela. Confirme no PDF/OCR: 56–58, 59–60, 63–65,
   68–69, 72–74, 78–80 e qualquer outro grupo real. Diga quais questões
   existem no banco e qual questão guarda o material compartilhado.
2. Implementar uma forma retrocompatível de entregar o contexto:
   - novo campo no contrato (por exemplo `sharedContext`) sem remover nem
     reescrever `statementHtml`/`statementText`/`assets`;
   - consulta por ID (`GET /v1/questions/:id`) e questão aleatória
     (`getRandomQuestion`) devem trazer o contexto;
   - listas e export estático também devem trazer o campo;
   - se usar coluna/tabela, crie migration Drizzle idempotente e um script
     de dados separado; preserve IDs e funcionamento sem contexto.
3. Garantir que a questão-base continue com o texto no enunciado como hoje.
   As dependentes recebem o contexto no novo campo. Preserve o gabarito e as
   alternativas.
4. Adicionar testes de contrato, aleatória, export e migration. Rodar
   `pnpm.cmd typecheck`, `pnpm.cmd lint` e `pnpm.cmd test` no worktree.
5. Escrever um relatório em
   `D:\API-VESTIBULAR-COPIA\data\tmp\agents\fuvest_2021_contexto\report.md`
   com grupos, IDs, decisão de contrato, arquivos alterados, comandos e
   resultados, riscos e pendências.

No retorno, informe: grupos mapeados, campos/arquivos alterados, testes e
qualquer questão que não pôde ser ligada com segurança.
