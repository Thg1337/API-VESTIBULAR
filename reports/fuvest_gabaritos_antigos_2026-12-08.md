# Fuvest antiga — fechamento das pendências de gabarito (2026-12-08)

## Resultado final

| Ano | Pendentes antes | Resolvidas | Pendentes agora |
|---|---:|---:|---:|
| 1977 | 105 | 0 | **105** |
| 1985 | 9 | 0 | **9** |
| 1993 | 4 | **2** (q8, q44) | **2** (q12, q30) |
| 1995 | 1 | **1** (q58) | 0 |
| **Total** | **119** | **3** | **116** |

As 3 respostas aplicadas têm chave oficial **e** conteúdo conferido contra a
prova oficial:

| Ano/dia | Questão | ID | Resposta | Fonte oficial |
|---|---:|---:|---|---|
| 1993 d1 | 8 | 5802 | **E** | Gabarito oficial da 1ª fase (Wayback, captura 20000519073419) + prova p. 4 |
| 1993 d1 | 44 | 5804 | **D** | Gabarito oficial da 1ª fase + prova p. 9 |
| 1995 d1 | 58 | 5975 | **A** | Índice de Discriminação oficial, p. 5 + prova do dia 1, p. 14 |

A chave de 1993 foi localizada no arquivo oficial
`https://web.archive.org/web/20000519073419id_/http://www.fuvest.br/vest1993/provas/1fase/dia1/gab1f93.htm`
(SHA-256 `8d2675bbacb6564826c2ebcdcf8e60df39b45d41efde9ce5987f70c73f364d62`).
O índice de 1995 (`fuvest_1995_indice_discriminacao_1_fase.pdf`, SHA-256
`977b764953b0201e800d5b8ea92bd440a48c326f4b0b7b600b6f3df392d281d2`) destaca
**A** na q58; a prova do dia 1 confirma `Resposta Correta A`.

> Correção: o relatório anterior de 1995 dizia D. A inspeção visual do destaque
> amarelo e a prova oficial mostram **A**; o relatório antigo foi retificado.

## Revisão de conteúdo de 1993

A primeira rodada aplicou 5 respostas, mas a revisão dos registros mostrou que:

- **q12 (id 4288)** é, na verdade, o conteúdo da **q56 oficial** (texto sobre o
  desenvolvimento industrial de três países latino-americanos); a q12 oficial é
  de Física. A chave `12 = A` não se aplica e a resposta foi revertida.
- **q30 (id 5803)** é, na verdade, o conteúdo da **q26 oficial** (neurônio de
  associação), com fragmentos da q30 nas alternativas; a chave `30 = B` não se
  aplica e a resposta foi revertida.
- **q8 (id 5802)** e **q44 (id 5804)** tiveram o texto e as alternativas
  transcritos das páginas oficiais; as respostas **E** e **D** foram mantidas.
- **q58 de 1995 (id 5975)** também era uma quimera de OCR e foi reparada com o
  enunciado e as alternativas oficiais, mantendo **A**.

As duas questões de 1993 revertidas ficam como pendência de **reimportação**
(o registro atual não é a questão oficial correspondente), não como ausência de
chave. Detalhes em `data/tmp/agents/fuvest_gabaritos_antigos/report.md` e
`data/tmp/agents/fuvest_q58_review/report.md`.

## Pendências restantes

As **114** questões de 1977 (105) e 1985 (9) continuam sem resposta porque
nenhuma chave oficial foi publicada/localizada. Foram verificados o acervo
oficial da Fuvest, o Wayback CDX (`vest1977` sem capturas; `vest1985` sem URLs
de gabarito/resposta), padrões de URL de gabarito/índice (404), os PDFs oficiais
de prova/manual e o script `phist.asp` (estatísticas de 2ª fase). Não houve
inferência por conteúdo.

## Validação

- Manifesto final: `data/tmp/agents/fuvest_gabaritos_antigos/manifest.json`
  (`resolved=3`, `pending=116`, `questions=119`); a primeira rodada está
  preservada em `manifest_round1.json`.
- Reparador idempotente: `data/tmp/agents/fuvest_gabaritos_antigos/repair_1993.py`;
  segunda execução no principal: `alterações aplicadas agora: 0`.
- Backup antes do reparo de 1993:
  `data/tmp/agents/fuvest_gabaritos_antigos/backup/enem-20261208T203721.008545Z.db`
  (21.417.984 bytes; SHA-256
  `109b2952c6b79a0b14b9ce8c2032ac3711514b7cfef5f0b10949074d6d70e055`;
  `PRAGMA integrity_check=ok`).
- Consistência global: 0 respostas sem exatamente uma alternativa correta,
  0 letras divergentes e 0 anuladas com resposta/alternativa correta.
- Verificação independente final (somente leitura): **3 verificadas, 0
  divergentes e 116 pendentes**; q12/q30 confirmadas como conteúdo das q56/q26
  e mantidas com `answer=NULL`. Artefatos:
  `data/tmp/agents/fuvest_gabaritos_antigos/independent_report.md` e
  `counts.json`.
- `reports/fuvest_sem_gabarito.csv` atualizado para 116 linhas (105 de 1977,
  9 de 1985 e 2 de 1993).

Relatório detalhado, com trechos exatos, páginas e hashes:
`data/tmp/agents/fuvest_gabaritos_antigos/report.md`.

Nada foi commitado, publicado ou enviado.
