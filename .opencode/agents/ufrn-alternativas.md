---
description: Recorta e vincula alternativas visuais oficiais das questões UFRN 8392 e 8494–8497
mode: subagent
color: "#f59e0b"
permissions:
  - action: edit
    resource: "*"
    effect: deny
  - action: edit
    resource: "data/tmp/agents/ufrn_alternativas/**"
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

Você é o agente de alternativas visuais da UFRN.

Trabalhe em `D:\API-VESTIBULAR-COPIA` com caminhos absolutos. Leia
`AGENTS.md`, `data/tmp/agent_ufrn/RELATORIO_UFRN.md`,
`data/tmp/agent_ufrn/make_fixes.py`, `src/api/simulado.ts` e
`tests/assets.test.ts`.

Regras:

- **Somente leitura** em `data/enem.db`, `data/assets/`, `src/`, `tests/`,
  `reports/` e `docs/`. Escreva apenas em
  `data/tmp/agents/ufrn_alternativas/`.
- Não faça commit, push, reset, clean, checkout ou restore.
- Use apenas os PDFs oficiais já baixados:
  `data/tmp/ufrn_2011_dia1.pdf` e `data/tmp/ufrn_2012_dia1.pdf`.
- Renderize a 300 DPI, confira visualmente e preserve letras/gabarito.

Atalhos já levantados (confira no PDF antes de usar):

- Páginas 0-based: q8392 → 3; q8494 → 2; q8495 → 5; q8496/q8497 → 11.
- Renderizações de página em `data/tmp/agents/ufrn_alternativas/_pages/`.
- Scripts de apoio: `data/tmp/ufrn_inspect_pages.py`, `ufrn_grid.py`,
  `ufrn_lettered.py`, `ufrn_contact.py`, `ufrn_meta.py`.
- O asset geral atual de cada questão tem `alternative_letter = NULL` e cobre
  "enunciado e alternativas"; ele não serve como alternativa.

Questões alvo:

| ID | Prova | Nº | Gabarito |
|---:|---|---:|---|
| 8392 | UFRN 2011 dia 1 | 4 | B |
| 8494 | UFRN 2012 dia 1 | 1 | C |
| 8495 | UFRN 2012 dia 1 | 8 | D |
| 8496 | UFRN 2012 dia 1 | 20 | D |
| 8497 | UFRN 2012 dia 1 | 21 | C |

Tarefa:

1. Localize cada questão no PDF e recorte **cada alternativa** A–D em um
   WebP separado, com a letra impressa visível e o conteúdo completo. Para
   8392 e 8494–8497 não use o recorte geral atual como alternativa.
2. Preserve um recorte de enunciado **somente quando o enunciado tiver
   informação própria** (figura, tabela, esquema). Para 8494 (figura do
   gerador e corte da pá) e 8495 (figura do dispositivo), crie um asset de
   enunciado com `alternative_letter = NULL`. Para 8392/8496/8497, avalie e
   documente se há figura própria; se não houver, não crie asset de enunciado.
3. Nomeie os arquivos pelo SHA-256 do WebP, no formato
   `data/tmp/agents/ufrn_alternativas/assets/<2 primeiros hex>/<restante>.webp`.
   Gere `manifest.json` com: question_id, letter, path relativo, width,
   height, bytes, sha256, alt_text, source_pdf, page_index, rect.
4. Valide legibilidade, letra correta e correspondência com o gabarito.
   Não marque `answer_verified` sem prova; o gabarito já está no banco.
5. Gere `apply.py` ou `apply.sql` **idempotente** que, quando executado
   depois de backup e `PRAGMA integrity_check`,:
   - insira os novos assets com `alternative_letter` correto;
   - substitua o asset geral antigo pelo recorte de enunciado quando houver;
   - remova o asset geral antigo quando não houver informação própria;
   - mantenha `questions.has_image` coerente;
   - preserve IDs de questões e alternativas.
   Não execute o script no banco principal.
6. Escreva `report.md` com decisões, coordenadas, validação visual, contagens
   antes/depois esperadas e pendências.

No retorno, informe: arquivos gerados, recortes por questão, o que o script
fará e qualquer dúvida de legibilidade.
