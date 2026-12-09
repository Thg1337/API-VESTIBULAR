# UFRN - revisao de qualidade

Somente leitura; gerado a partir de `data/enem.db`.

Aprovacao: em 2026-12-06 o responsavel autorizou marcar todas as questoes
UFRN como `review_status = 'ok'` sem revisao individual. Os sinalizadores
abaixo sao heuristicas mantidas para auditoria, nao bloqueios pendentes.

## Cobertura

| ano | dia | questoes | com gabarito | com imagem |
|---|---|---|---|---|
| 2011 | 1 | 60 | 60 | 17 |
| 2011 | 2 | 44 | 44 | 8 |
| 2012 | 1 | 60 | 60 | 18 |
| 2012 | 2 | 44 | 44 | 11 |
| 2013 | 1 | 60 | 60 | 20 |
| 2013 | 2 | 44 | 44 | 14 |

Total: **312 questoes**, **312 com gabarito**, **88 com imagem**.

## Resumo dos sinalizadores

| sinalizador | ocorrencias |
|---|---|
| alternativa curta | 4 |
| enunciado curto | 18 |
| possivel vazamento: Acesso em | 1 |
| possivel vazamento: UFRN | 1 |

## Questoes sinalizadas

- **enunciado curto**: (2011, 1, 54, 'A pesquisa realizada pelas autoras mostrou que')
- **enunciado curto**: (2011, 2, 2, 'Com relação ao uso diferenciado da língua,')
- **enunciado curto**: (2011, 2, 3, 'Quanto à coesão textual observada no texto 3,')
- **enunciado curto**: (2011, 2, 7, 'Com relação ao texto 5, evidencia-se')
- **enunciado curto**: (2011, 2, 8, 'O texto é, predominantemente,')
- **enunciado curto**: (2011, 2, 10, 'No texto,')
- **enunciado curto**: (2012, 1, 49, 'Neste post, o autor pretende que o leitor')
- **enunciado curto**: (2012, 2, 1, 'Quanto ao Texto 1, é correto afirmar que')
- **enunciado curto**: (2012, 2, 2, 'No Texto 1,')
- **enunciado curto**: (2012, 2, 4, 'De acordo com o Texto 2, é correto afirmar que')
- **enunciado curto**: (2012, 2, 6, 'Com relação ao Texto 3, é correto afirmar que')
- **enunciado curto**: (2012, 2, 7, 'Da leitura do Texto 3, conclui-se que')
- **enunciado curto**: (2012, 2, 8, 'Nos textos 4 e 5, constata-se a predominância da')
- **enunciado curto**: (2013, 1, 54, 'No que se refere ao século XXI, o autor do texto')
- **enunciado curto**: (2013, 1, 56, 'No texto, há previsões a respeito')
- **enunciado curto**: (2013, 1, 59, 'A m-learning permite que')
- **enunciado curto**: (2013, 2, 1, 'É correto afirmar que o Texto 1')
- **enunciado curto**: (2013, 2, 3, 'Os ―quadrúpedes‖ são caracterizados por')

## Alternativas sinalizadas

- **alternativa curta**: (2011, 1, 18, 'D', 'I.')
- **alternativa curta**: (2011, 1, 19, 'C', 'I.')
- **possivel vazamento: Acesso em**: (2012, 2, 33, 'D', 'que formam costas íngremes. www.viagem.uol.com.br/ultnot/2011/08/29/nisia-floresta- tem-historia-gastronomia-e-belezas-naturais.jhtm >. Acesso em: 29 ago. 2011.')
- **alternativa curta**: (2013, 1, 37, 'A', 'I.')
- **alternativa curta**: (2013, 1, 46, 'D', '1')
- **possivel vazamento: UFRN**: (2013, 2, 18, 'D', 'é o espaço iniciador da cidade. CASCUDO, Câmara. Crônicas de origem: a cidade de Natal nas crônicas cascudianas dos anos 20. Natal: EDUFRN, 2005. p. 142')

## Distribuicao de gabaritos

| resposta | questoes |
|---|---|
| A | 79 |
| B | 77 |
| C | 78 |
| D | 78 |
