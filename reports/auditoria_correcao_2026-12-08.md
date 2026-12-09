# Auditoria de ingestão, acervo e publicação

Trabalho local de 2026-12-08. O checkout estava em `dea8fbd` com alterações locais da reauditoria anterior. O ponto de partida medido foi de 93 provas, 7.377 questões, 36.573 alternativas, 1.029 vínculos de assets, 1.036 WebP, 7.213 questões elegíveis e 123 testes passando.

## 1. Ingestão e gabaritos

A ingestão seleciona a prova pela fonte, valida as questões do lote e escreve questão, alternativas e checkpoint na mesma transação. Os testes cobrem troca de gabarito A → B, rollback do checkpoint, retomada, fontes no mesmo ano e Fuvest com área indefinida. O backup `data/tmp/enem-auditoria-antes-2026-12-08.db` passou em `integrity_check` e `foreign_key_check` antes das alterações.

Depois dos testes, as 2.024 linhas dos manifestos do ENEM histórico foram conferidas com o banco. A comparação de IDs, numeração, idioma, gabaritos, status de anulação e letras marcadas com o backup ficou sem divergências no acervo completo. [Fontes e lacunas do ENEM histórico](fontes_enem_historico_2026-12-08.md).

## 2. Simulado, materiais e imagens

Dos 34 candidatos, 32 foram reparados. O ID 5770 segue elegível porque a capitalização diferencia alternativas no original. Nos IDs 4092 e 5942, as alternativas A e E são iguais no original e ambas incorretas. Os textos e figuras recuperados permitem manter essas questões no simulado. O ID 5981 é um fragmento da questão B.34 em um registro numerado q8. Foi mantido no catálogo, retirado do simulado e segue pendente de reimportação.

A consulta avulsa, o sorteio e o export usam o mesmo critério de simulado. O contexto da Fuvest 2021 foi preservado, os dois artigos da FGV agora são compartilhados pelos respectivos grupos e os recortes da Fuvest 2010 e 2025 foram vinculados. O ENEM q93/2020 (ID 645) passou de cinco URLs remotas em `text` para cinco arquivos do caderno oficial, vinculados às letras A–E. O pipeline dedica um arquivo por hash e mantém o vínculo por questão e letra, inclusive quando o mesmo arquivo aparece em mais de uma alternativa.

| ID | Prova e questão | Resultado | Fonte |
| ---: | --- | --- | --- |
| 645 | enem.dev 2020 q93 | Cinco recortes oficiais vinculados por letra | [Caderno oficial](https://download.inep.gov.br/enem/provas_e_gabaritos/2020_PV_impresso_D2_CD7.pdf) |
| 9436 | fgv 2021 / 1 q11 | Reparada | [Caderno oficial](https://vestibular.fgv.br/sites/default/files/2023-09/materiais/2021.1%20EAESP%20AE.zip) |
| 9405 | fgv 2022 / 2 q40 | Artigo compartilhado vinculado | [Caderno oficial](https://vestibular.fgv.br/sites/default/files/2023-09/materiais/2022.2%20EAESP%20AE.zip) |
| 9192 | fgv 2023 / 2 q7 | Reparada | [Caderno oficial](https://vestibular.fgv.br/sites/default/files/2023-09/materiais/2023.2%20EAESP%20AE.zip) |
| 9194 | fgv 2023 / 2 q9 | Reparada | [Caderno oficial](https://vestibular.fgv.br/sites/default/files/2023-09/materiais/2023.2%20EAESP%20AE.zip) |
| 9217 | fgv 2023 / 2 q32 | Artigo compartilhado vinculado | [Caderno oficial](https://vestibular.fgv.br/sites/default/files/2023-09/materiais/2023.2%20EAESP%20AE.zip) |
| 5770 | fuvest 1982 / 1 q96 | Mantida. Maiúsculas distinguem o personagem | [Caderno oficial](https://www.fuvest.br/wp-content/uploads/fuvest_1982_prova_primeira_fase.pdf) |
| 5942 | fuvest 1984 / 1 q12 | Reparada | [Caderno oficial](https://www.fuvest.br/wp-content/uploads/fuvest_1984_prova_primeira_fase.pdf) |
| 5974 | fuvest 1995 / 1 q26 | Reparada | [Caderno oficial](https://www.fuvest.br/wp-content/uploads/fuvest_1995_prova_primeira_fase_dia_1.pdf) |
| 5976 | fuvest 1995 / 1 q60 | Reparada | [Caderno oficial](https://www.fuvest.br/wp-content/uploads/fuvest_1995_prova_primeira_fase_dia_1.pdf) |
| 5981 | fuvest 1996 / 1 q8 | Retirada do simulado | [Caderno oficial](https://www.fuvest.br/wp-content/uploads/fuvest_1996_prova_primeira_fase_dia_1.pdf) |
| 4092 | fuvest 1999 / 2 q16 | Reparada | [Caderno oficial](https://www.fuvest.br/wp-content/uploads/fuvest_1999_prova_primeira_fase_dia_2.pdf) |
| 5045 | fuvest 2008 / 1 q33 | Reparada | [Caderno oficial](https://www.fuvest.br/wp-content/uploads/fuvest_2008_1fase_prova_V.pdf) |
| 5047 | fuvest 2008 / 1 q39 | Reparada | [Caderno oficial](https://www.fuvest.br/wp-content/uploads/fuvest_2008_1fase_prova_V.pdf) |
| 5168 | fuvest 2009 / 1 q77 | Reparada | [Caderno oficial](https://www.fuvest.br/wp-content/uploads/fuvest_2009_1fase_prova_V.pdf) |
| 3857 | fuvest 2010 / 1 q41 | Figura oficial recuperada | [Caderno oficial](https://www.fuvest.br/wp-content/uploads/fuvest_2010_1fase_prova_V.pdf) |
| 5202 | fuvest 2011 / 1 q26 | Reparada | [Caderno oficial](https://www.fuvest.br/wp-content/uploads/fuvest_2011_1fase_prova_V.pdf) |
| 5810 | fuvest 2013 / 1 q8 | Reparada | [Caderno oficial](https://www.fuvest.br/wp-content/uploads/fuvest_2013_1fase_prova_V.pdf) |
| 5512 | fuvest 2015 / 1 q47 | Reparada | [Caderno oficial](https://www.fuvest.br/wp-content/uploads/fuvest_2015_1fase_prova_V.pdf) |
| 5515 | fuvest 2015 / 1 q50 | Reparada | [Caderno oficial](https://www.fuvest.br/wp-content/uploads/fuvest_2015_1fase_prova_V.pdf) |
| 5521 | fuvest 2015 / 1 q56 | Reparada | [Caderno oficial](https://www.fuvest.br/wp-content/uploads/fuvest_2015_1fase_prova_V.pdf) |
| 5526 | fuvest 2015 / 1 q63 | Reparada | [Caderno oficial](https://www.fuvest.br/wp-content/uploads/fuvest_2015_1fase_prova_V.pdf) |
| 5556 | fuvest 2016 / 1 q12 | Reparada | [Caderno oficial](https://www.fuvest.br/wp-content/uploads/fuvest_2016_1fase_prova_V.pdf) |
| 5696 | fuvest 2017 / 1 q80 | Reparada | [Caderno oficial](https://www.fuvest.br/wp-content/uploads/fuvest_2017_1fase_prova_V.pdf) |
| 5704 | fuvest 2017 / 1 q88 | Reparada | [Caderno oficial](https://www.fuvest.br/wp-content/uploads/fuvest_2017_1fase_prova_V.pdf) |
| 6021 | fuvest 2018 / 1 q13 | Reparada | [Caderno oficial](https://www.fuvest.br/wp-content/uploads/fuv2018_1fase_prova_V.pdf) |
| 6023 | fuvest 2018 / 1 q15 | Reparada | [Caderno oficial](https://www.fuvest.br/wp-content/uploads/fuv2018_1fase_prova_V.pdf) |
| 6024 | fuvest 2018 / 1 q18 | Reparada | [Caderno oficial](https://www.fuvest.br/wp-content/uploads/fuv2018_1fase_prova_V.pdf) |
| 6036 | fuvest 2018 / 1 q44 | Reparada | [Caderno oficial](https://www.fuvest.br/wp-content/uploads/fuv2018_1fase_prova_V.pdf) |
| 6065 | fuvest 2018 / 1 q82 | Reparada | [Caderno oficial](https://www.fuvest.br/wp-content/uploads/fuv2018_1fase_prova_V.pdf) |
| 3910 | fuvest 2019 / 1 q17 | Reparada | [Caderno oficial](https://www.fuvest.br/wp-content/uploads/fuvest_2019_primeira_fase.pdf) |
| 3929 | fuvest 2019 / 1 q39 | Reparada | [Caderno oficial](https://www.fuvest.br/wp-content/uploads/fuvest_2019_primeira_fase.pdf) |
| 3578 | fuvest 2020 / 1 q24 | Reparada | [Caderno oficial](https://www.fuvest.br/wp-content/uploads/fuvest_2020_primeira_fase_prova_V.pdf) |
| 6112 | fuvest 2021 / 1 q69 | Contexto existente conferido | [Caderno oficial](https://www.fuvest.br/wp-content/uploads/fuvest_2021_primeira_fase.pdf) |
| 6115 | fuvest 2021 / 1 q73 | Contexto existente conferido | [Caderno oficial](https://www.fuvest.br/wp-content/uploads/fuvest_2021_primeira_fase.pdf) |
| 6116 | fuvest 2021 / 1 q74 | Contexto existente conferido | [Caderno oficial](https://www.fuvest.br/wp-content/uploads/fuvest_2021_primeira_fase.pdf) |
| 3650 | fuvest 2022 / 1 q7 | Reparada | [Caderno oficial](https://www.fuvest.br/wp-content/uploads/fuvest_2022_primeira_fase_tipo_V.pdf) |
| 3750 | fuvest 2023 / 1 q21 | Reparada | [Caderno oficial](https://www.fuvest.br/wp-content/uploads/fuvest2023_primeira_fase_prova_V.pdf) |
| 3807 | fuvest 2023 / 1 q78 | Reparada | [Caderno oficial](https://www.fuvest.br/wp-content/uploads/fuvest2023_primeira_fase_prova_V.pdf) |
| 3496 | fuvest 2024 / 1 q31 | Reparada | [Caderno oficial](https://www.fuvest.br/wp-content/uploads/fuvest2024_primeira_fase_prova_V.pdf) |
| 3405 | fuvest 2025 / 1 q30 | Figura oficial recuperada | [Caderno oficial](https://www.fuvest.br/wp-content/uploads/fuvest2025_primeira_fase_prova_V1.pdf) |
| 8440 | ufrn 2012 / 1 q4 | Reparada | [Caderno oficial](https://www.comperve.ufrn.br/conteudo/provas/2012/dia1Ingles.pdf) |

### Alternativas ENEM com URL legada

Permanecem 710 URLs em 142 questões, das quais 139 estão elegíveis no estado local. As URLs seguem disponíveis para compatibilidade. A conversão para WebP oficial dessas questões fica pendente de conferência de correspondência e recorte por letra.

| Ano | IDs pendentes |
| ---: | --- |
| 2009 | 2583, 2598, 2647, 2653, 2710 |
| 2010 | 2457, 2461, 2482, 2518, 2520, 2524 |
| 2011 | 2350, 2377 |
| 2012 | 2069, 2074, 2080, 2087, 2092, 2161, 2170, 2171, 2174, 2183, 2187, 2188 |
| 2013 | 1885, 1888, 1897, 1901, 1916, 1972, 1985, 1987, 1988, 1998, 2014 |
| 2014 | 1661, 1709, 1710, 1793, 1794, 1795, 1798, 1810, 1813, 1815 |
| 2015 | 1510, 1530, 1619, 1629, 1632, 1641 |
| 2016 | 1296, 1327, 1341, 1363, 1429, 1432, 1437, 1450, 1460 |
| 2017 | 1120, 1207, 1220, 1224, 1235, 1251, 1274 |
| 2018 | 971, 1009, 1013, 1022, 1026, 1030, 1040, 1042, 1044, 1053, 1056, 1060, 1062, 1066, 1073, 1079, 1087, 1093, 1094 |
| 2019 | 844, 866, 869, 895 |
| 2020 | 665, 689, 694, 698, 700, 706, 708, 712, 714, 717, 720, 725, 726, 727 |
| 2021 | 461, 472, 495, 504, 506, 507, 521, 530, 531, 532, 547 |
| 2022 | 282, 283, 290, 293, 295, 324, 328, 330, 334, 341, 342, 343, 345, 346, 365 |
| 2023 | 114, 117, 144, 148, 151, 166, 171, 172, 176, 179, 180 |

## 3. Cliente estático e publicação

O catálogo aponta para mapa, índice e provas por nomes com hash. O cliente pagina com `limit` de 1 a 100, aceita IDs em string e usa um catálogo por leitura. Os testes cobrem leitura concorrente durante deploy, revalidação, fallback com arquivo antigo indisponível, saída anterior preservada em falha e exclusão de material de instituição com `publish=0`.

O export temporário verifica vínculos de IDs, contagens, elegibilidade, ocorrências do índice, URLs locais e arquivos compactados antes de trocar `dist-static`. O CI roda esse export e o Pages só faz deploy do artefato gerado pelo job de validação do mesmo commit. As credenciais de publicação estão no job de deploy.

## 4. Busca, desempenho e contrato

`H₂CO₃` e `H2CO3` retornam o ID 6089 na REST e no acervo estático. Caixa e acentos são normalizados. Hífen e pontuação dividem termos, que são buscados como tokens inteiros em AND. A consulta com apenas pontuação retorna vazia. No cliente do Pages, a consulta vazia lista o catálogo, enquanto a REST usa a rota de listagem para essa operação.

| Medida local | Antes | Depois |
| --- | ---: | ---: |
| FTS5 em páginas SQLite | 3.801.088 B | 2.371.584 B |
| 200 contagens FTS de `energia` | 10,62 ms / 241 resultados | 9,49 ms / 243 resultados |
| 25 contagens de simulado | 3.093,97 ms / 7.213 | 1.066,22 ms / 7.212 |
| Índice Pages em JSON | 3.122.693 B | 3.123.196 B |

O índice Pages compactado passou de 1.293.934 B para 1.294.433 B. Os tempos são medianas de sete amostras locais, com statements preparados. A diferença de totais FTS reflete enunciados restaurados. No mesmo snapshot final, 25 contagens levaram 4.043,79 ms com a antiga concatenação do `trim` e 1.357,58 ms forçando a leitura de assets sem índice. As duas variantes mantiveram 7.212 resultados. A nova consulta usa um literal de caracteres já calculado e um índice em `assets(question_id, alternative_letter)`. Contagem, página e dados relacionados são lidos no mesmo snapshot SQLite.

O Node serve compressão por negociação de conteúdo. Um teste HTTP do servidor confirmou gzip, ETag fraco na resposta comprimida, 304 sem corpo com CORS e rate limit pela conexão, mesmo variando o cabeçalho encaminhado.

## Validação final

O export tem 93 provas, 7.377 questões, 36.573 alternativas, 1.052 vínculos de assets, 1.059 WebP e 7.212 questões no simulado. Conferência campo a campo das 93 provas, com paridade entre REST e export, e paridade de elegibilidade entre o campo `simulado` e a filtragem SQL. Integridade e chaves estrangeiras passaram. A auditoria contou 1.059 referências e 1.059 arquivos, sem faltantes ou não referenciados. Passaram typecheck, lint, 135 testes, auditoria de assets e export com a base ./assets. Trabalho local.
