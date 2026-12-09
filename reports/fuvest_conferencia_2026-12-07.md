# Fuvest - conferencia de gabaritos e alternativas (snapshot local)

Relatorio gerado a partir de `data/enem.db`. Nenhum gabarito foi inventado: as pendencias abaixo exigem conferencia no caderno/gabarito oficial.

**Snapshot de 2026-12-07, mantido como historico.** A tabela por ano abaixo nao inclui os lotes posteriores (1993-1996, 1998-2004 e as 52 lacunas de 1999-2004). O estado atual esta em `reports/fuvest_cobertura.md`: **3.104 questoes, 3 anuladas, 2.987 com gabarito verificado e 114 nao anuladas sem gabarito** (105 de 1977 e 9 de 1985). As **82 alternativas vazias em 38 questoes** foram fechadas em 2026-12-09; ver `reports/fuvest_alternativas_vazias_2026-12-09.md`.

## Resumo

- Questoes Fuvest: **3049**
- Anuladas: **3**
- Com gabarito: **2932**
- Com gabarito verificado: **2932**
- Nao anuladas sem gabarito: **114**
- Com alternativa correta vazia e sem imagem da alternativa: **0**
- Questoes com `subject` preenchido: **0**
- Questoes com `topic` preenchido: **0**
- Divergencias `answer` x `is_correct`: **0**
- Anuladas com resposta preenchida: **0**

## Por ano

| ano | total | anuladas | com gabarito | verificadas | sem gabarito | alternativa correta vazia |
|---|---|---|---|---|---|---|
| 1977 | 105 | 0 | 0 | 0 | 105 | 0 |
| 1978 | 53 | 0 | 53 | 53 | 0 | 0 |
| 1979 | 56 | 0 | 56 | 56 | 0 | 0 |
| 1980 | 16 | 0 | 16 | 16 | 0 | 0 |
| 1981 | 26 | 0 | 26 | 26 | 0 | 0 |
| 1982 | 8 | 0 | 8 | 8 | 0 | 0 |
| 1983 | 6 | 0 | 6 | 6 | 0 | 0 |
| 1984 | 15 | 0 | 15 | 15 | 0 | 0 |
| 1985 | 9 | 0 | 0 | 0 | 9 | 0 |
| 1986 | 21 | 0 | 21 | 21 | 0 | 0 |
| 1987 | 5 | 0 | 5 | 5 | 0 | 0 |
| 1988 | 14 | 0 | 14 | 14 | 0 | 0 |
| 1989 | 16 | 0 | 16 | 16 | 0 | 0 |
| 1990 | 8 | 0 | 8 | 8 | 0 | 0 |
| 1991 | 10 | 0 | 10 | 10 | 0 | 0 |
| 1992 | 9 | 0 | 9 | 9 | 0 | 0 |
| 1993 | 4 | 0 | 4 | 4 | 0 | 0 |
| 1994 | 5 | 0 | 5 | 5 | 0 | 0 |
| 1995 | 8 | 0 | 8 | 8 | 0 | 0 |
| 1996 | 2 | 0 | 2 | 2 | 0 | 0 |
| 1998 | 160 | 0 | 160 | 160 | 0 | 0 |
| 1999 | 136 | 0 | 136 | 136 | 0 | 0 |
| 2000 | 135 | 0 | 135 | 135 | 0 | 0 |
| 2001 | 160 | 0 | 160 | 160 | 0 | 0 |
| 2002 | 160 | 0 | 160 | 160 | 0 | 0 |
| 2003 | 99 | 0 | 99 | 99 | 0 | 0 |
| 2004 | 99 | 0 | 99 | 99 | 0 | 0 |
| 2005 | 80 | 0 | 80 | 80 | 0 | 0 |
| 2006 | 79 | 0 | 79 | 79 | 0 | 0 |
| 2007 | 72 | 0 | 72 | 72 | 0 | 0 |
| 2008 | 74 | 0 | 74 | 74 | 0 | 0 |
| 2009 | 76 | 0 | 76 | 76 | 0 | 0 |
| 2010 | 78 | 0 | 78 | 78 | 0 | 0 |
| 2011 | 77 | 0 | 77 | 77 | 0 | 0 |
| 2012 | 80 | 0 | 80 | 80 | 0 | 0 |
| 2013 | 55 | 0 | 55 | 55 | 0 | 0 |
| 2014 | 76 | 1 | 75 | 75 | 0 | 0 |
| 2015 | 78 | 0 | 78 | 78 | 0 | 0 |
| 2016 | 78 | 0 | 78 | 78 | 0 | 0 |
| 2017 | 82 | 0 | 82 | 82 | 0 | 0 |
| 2018 | 58 | 0 | 58 | 58 | 0 | 0 |
| 2019 | 81 | 0 | 81 | 81 | 0 | 0 |
| 2020 | 88 | 0 | 88 | 88 | 0 | 0 |
| 2021 | 47 | 0 | 47 | 47 | 0 | 0 |
| 2022 | 87 | 1 | 86 | 86 | 0 | 0 |
| 2023 | 88 | 0 | 88 | 88 | 0 | 0 |
| 2024 | 90 | 0 | 90 | 90 | 0 | 0 |
| 2025 | 90 | 0 | 90 | 90 | 0 | 0 |
| 2026 | 90 | 1 | 89 | 89 | 0 | 0 |

## Arquivos com a lista completa

- `reports/fuvest_sem_gabarito.csv` - 114 questoes, com prova (`exam_id`), ano, dia e numero.
- `reports/fuvest_alternativa_correta_vazia.csv` - 0 questoes, com letras vazias e letras com imagem.

## Observacoes

- As 02 planilhas trazem `question_id` e `external_id`, alem de ano/dia/numero, para localizar a prova no PDF oficial.
- Disciplina e topico permanecem `null` quando nao ha fonte documentada; este relatorio nao infere categorias pelo enunciado.
- A contagem de alternativas vazias pode diminuir enquanto outro fluxo adiciona recortes oficiais; confira o `generatedAt`/snapshot antes de comparar.
- Correcoes confirmadas nesta rodada, transcritas dos gabaritos oficiais da Fuvest: 2014 q51 (id 5902) consta como ANULADA no gabarito oficial; 2016 q43 (id 5580) = A e q88 (id 5620) = B. Nas provas antigas, 559 gabaritos foram transcritos dos PDFs oficiais: 1998 d1/d2 (140), 2001 d1/d2 (136), 2002 d1/d2 (103), 2003 (84), 2004 (79), 2016 q43/q88 (2) e 15 respostas de 1994-1996/1999 conferidas em gabaritos oficiais.
- Tambem foram confirmados nesta rodada: 2022 q37 (id 3679); 2026 q60 (id 3345) e q76 (id 3361); 2009 q70 (id 5164); 2011 q21-q25 e q27 (ids 5197-5201 e 5203); 2013 q25 (id 5821) e q31 (id 5824); 2019 q3, q9, q20, q35, q44, q49, q53, q55, q56; 2025 q60 e q69.
- As 114 questoes restantes sem gabarito (nao anuladas) estao em 1977 (105) e 1985 (9). O acervo oficial da Fuvest nao publica gabarito desses anos. As 3 anuladas (2014 q51, 2022 q54 e 2026 q3) tambem ficam sem resposta, como manda o gabarito oficial.
- As 4 alternativas corretas que permanecem sem texto em 2002 dia 2 (q1, q20, q54 e q60) têm asset vinculado à letra; q10, q15, q16 e q19 têm texto e figura de enunciado. Nao restam alternativas corretas vazias sem texto ou imagem no acervo Fuvest.
- Na importacao antiga tambem faltavam 37 questoes no banco (1998, 2001, 2002, 2003 e 2004); a lista com ano, dia, numero e gabarito esta em `reports/fuvest_questoes_ausentes.csv`. Nesta rodada foram recuperadas 19 (ids 9600-9618): 1998 d1 q49/q51; 1998 d2 q12/q13/q53/q57; 2001 d2 q42/q49/q55/q57/q58/q60; 2003 d1 q44/q46/q72; 2004 d1 q29/q73/q77/q90. Em seguida, as 18 restantes (ids 9619-9636) tambem foram recuperadas: 1998 d1 (q28, q46, q50, q60, q65 e q66), 1998 d2 (q54), 2001 d1 (q57, q66 e q73), 2001 d2 (q17, q43 e q52) e 2002 d1 (q43, q48, q51, q54 e q73). O catalogo ficou vazio (0 ausentes), e a conferencia contra o gabarito oficial fechou 1998 d1/d2 (80/80), 2001 d1/d2 (80/80), 2002 d1/d2 (80/80), 2003 (99/99) e 2004 (99/99).
- As 37 recuperacoes do lote final usam figuras recortadas dos PDFs oficiais e gabaritos oficiais; a q77 de 2004 tem dois assets (estruturas A-D e grafico). As 18 ultimas (ids 9619-9636) tem cinco alternativas visuais cada e 10 figuras de enunciado, totalizando 100 assets. Todas ficaram com `answer_verified=1` e `review_status=ok`. A q58 de 1995 (id 5975) foi reimportada com o enunciado e o gabarito oficial A, encerrando a pendencia.
- Fechamento das pendencias estruturais: o fragmento `q0` de 2001 d1 (id 4489) foi renumerado para q72, completado com o enunciado oficial e dois graficos (tabela/grafico X e graficos I-III), com gabarito C; os fragmentos `q0` de 2002 d1 (id 4618) e 2004 d1 (id 4764), duplicatas de q68 e q59, foram removidos. Nao restam questoes com `number=0` no acervo.
- As figuras de enunciado de 2011 q22/q24 e 2013 q31 foram vinculadas a partir dos PDFs oficiais; outras figuras antigas ainda podem faltar e nao foram inferidas.
