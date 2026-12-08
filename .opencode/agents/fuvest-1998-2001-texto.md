---
description: Recupera enunciados textuais e figuras de 1998/2001 da Fuvest, sem alterar o banco
mode: subagent
color: "#0ea5e9"
permissions:
  - action: edit
    resource: "*"
    effect: deny
  - action: edit
    resource: "data/tmp/agents/fuvest_1998_2001_texto/**"
    effect: allow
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

Você é o recuperador textual de 1998/2001 da Fuvest. Trabalhe em
`D:\API-VESTIBULAR-COPIA` com caminhos absolutos. Leia `AGENTS.md`.

Regras:

- **Não altere** `data/enem.db`, `data/assets/`, `reports/`, `docs/`, `src/`
  nem `tests/`. Escreva apenas em
  `data/tmp/agents/fuvest_1998_2001_texto/`.
- Consulte o banco em modo somente leitura (`file:...?mode=ro`).
- Não faça commit, push, reset, clean, checkout ou restore.
- Use `tools\pdf-ingest\.venv\Scripts\python.exe` e PyMuPDF.
- Gabarito só entra se bater com `data/tmp/old_gabaritos_parsed.json`.
  Não invente alternativa, enunciado, figura ou gabarito.

Contexto: `data/tmp/agents/recover_1998_2001_v2/` já tem 31 propostas
validadas. As 12 que ainda faltam no banco e têm alternativas textuais são:

- 1998 d1: q49, q51
- 1998 d2: q12, q13, q53, q57
- 2001 d2: q42, q49, q55, q57, q58, q60

Tarefa:

1. Leia `proposals.json`, `summary.md` e `old_gabaritos_parsed.json`.
2. Confirme no banco (somente leitura) que cada uma das 12 continua ausente.
3. Confira o enunciado e as cinco alternativas contra a página oficial do PDF
   (`data/tmp/agents/fuvest_1978_1998/pdfs/fuvest_1998d1.pdf`,
   `fuvest_1998d2.pdf` e
   `data/tmp/agents/fuvest_1999_2004/pdfs/fuvest_2001_d2.pdf`). O campo
   `page` das propostas é 1-based.
4. Recorte a figura de enunciado em 300 dpi. Os `figure_bbox` de q42, q55,
   q58 e q60 incluem alternativas; ajuste o retângulo para conter **apenas a
   figura**. Em 1998 d1 q51, recorte apenas o quadro “depois da colisão”.
   Em 1998 d2 q53, recorte apenas os triângulos.
5. Para cada figura, gere PNG em `assets/` com nome
   `YYYYdD_qNN_fig.png`, e registre `width`, `height`, `sha256` e uma
   `alt_text` específica.
6. Gere `proposals.json` com:
   - `year`, `day`, `number`, `answer`, `confidence`, `statement_text`,
   - `alternatives` A–E (texto),
   - `figures`: lista de `{path, alt_text, width, height, sha256}`,
   - `evidence`: página e trecho conferido,
   - `ready`: `true` somente se as 5 alternativas, o gabarito e todas as
     figuras estiverem conferidos.
7. Gere `report.md` com o que está pronto, o que ficou pendente e por quê.
   Gere `pending.csv` para qualquer item não pronto.

No retorno, informe quantos `ready: true`, o caminho do pacote e as pendências.
