# API REST — referência

Base local: `http://localhost:3000`. OpenAPI 3.1 em `/openapi.json` e Swagger UI
em `/docs`. Todas as rotas são somente leitura e não exigem chave.

## Endpoints

| Método | Rota | Descrição |
|---|---|---|
| `GET` | `/v1/health` | Status e totais do acervo. |
| `GET` | `/v1/institutions` | Instituições publicadas e status de licença. |
| `GET` | `/v1/exams` | Catálogo de provas com filtros e paginação. |
| `GET` | `/v1/exams/{year}` | Prova de um ano, com seleção por filtros. |
| `GET` | `/v1/exams/id/{id}` | Prova pelo ID exato. |
| `GET` | `/v1/exams/{year}/questions` | Questões de uma prova do ano. |
| `GET` | `/v1/exams/id/{id}/questions` | Questões de uma prova pelo ID exato. |
| `GET` | `/v1/questions/{id}` | Questão individual. |
| `GET` | `/v1/questions/random` | Questão aleatória com filtros. |
| `GET` | `/v1/subjects` | Disciplinas disponíveis. |
| `GET` | `/v1/search` | Busca textual no enunciado inteiro. |
| `GET` | `/openapi.json` | Especificação OpenAPI 3.1. |
| `GET` | `/docs` | Swagger UI. |

## Parâmetros de listagem

`/v1/exams` e `/v1/exams/{year}/questions` aceitam, conforme o caso:

| Parâmetro | Valores | Observação |
|---|---|---|
| `institution` | `fuvest`, `fgv`, `ufrn`, `unicamp` | O ENEM/INEP não tem instituição; use `source=inep`. |
| `source` | `enem.dev`, `inep`, `fuvest`, `fgv`, `ufrn`, `unicamp` | Fonte do registro. |
| `year` | inteiro | Ano da prova. |
| `day` | inteiro ou ausente | Dia/edição; o ENEM usa `day = null`. Apenas em rotas que selecionam uma prova. |
| `area` | `linguagens`, `humanas`, `natureza`, `matematica` | Área do conhecimento. |
| `subject` | texto | Atualmente `NULL` em todo o acervo. |
| `topic` | texto | Atualmente `NULL` em todo o acervo. |
| `language` | `ingles`, `espanhol` | Variante de idioma. |
| `simulado` | `true`/`false` | Filtro de questões utilizáveis em simulado. |
| `limit` | 1–100 | Padrão 20. |
| `offset` | ≥ 0 | Padrão 0. |

A busca aceita ainda `examId`, `questionType`, `answer`, `status`, `hasImage` e
`answerVerified`. Filtros explícitos são comparações exatas em AND com o texto.

## Paginação e erros

Resposta paginada:

```json
{
  "data": [],
  "pagination": { "total": 0, "limit": 20, "offset": 0 }
}
```

Erros:

```json
{ "error": { "code": "not_found", "message": "..." } }
```

Códigos: `400` parâmetro inválido, `404` recurso ausente, `429` rate limit e
`500` erro interno.

## Seleção de prova por ano

`GET /v1/exams/{year}` e `GET /v1/exams/{year}/questions` usam a mesma regra:

1. **Sem filtros:** se o ano tem uma prova com `day = null` (ENEM/INEP), ela é
   retornada com **200**. Senão, se o ano tem exatamente uma prova publicada, ela
   é retornada com **200**. Senão, a resposta é **404** `not_found`.
2. **Com `examId`, `institution`, `source` e/ou `day`:** a resposta é **200** com
   a primeira prova que satisfaz todos os filtros, ordenada por `id`. `examId`
   identifica a prova exata, mas precisa pertencer ao ano da rota. Se nenhuma
   corresponder, a resposta é **404**. Se mais de uma corresponder, vence a de
   **menor `id`**; use `day` para fixar a edição desejada.

O desempate é por `id`, não por dia. Em 2011, por exemplo,
`?institution=ufrn` sem `day` retorna o dia 2 (id 117); para o dia 1 use
`&day=1` (id 121). Anos sem `day = null` e com duas ou mais provas também
retornam **404** sem filtro; informe `institution`/`source` e, se necessário,
`day`.

## Seleção de prova por ID

Em `GET /v1/exams/id/{id}/questions`, o `id` do caminho é a autoridade da prova.
Os filtros de seleção `examId`, `source`, `day` e `institution` não são
sobrescritos: eles só são aceitos quando descrevem a mesma prova.

- `examId` precisa ser igual ao id do caminho.
- `source` precisa ser igual ao `source` da prova.
- `day` precisa ser igual ao `day` da prova; provas com `day = null`
  (ENEM/INEP) não aceitam `day`.
- `institution` precisa ser igual ao slug da instituição da prova (`fuvest`,
  `fgv`, `ufrn` ou `unicamp`). O ENEM/INEP não tem instituição cadastrada
  (`institution_id` é `NULL`), então selecione essas provas por `source=inep`;
  `institution=inep` é inválido.

Em conflito, a resposta é **400** com
`{ "error": { "code": "conflicting_filters", "message": "..." } }`. Filtros
compatíveis são aceitos, e os filtros de questão (`area`, `subject`, `topic`,
`language`, `phase`, `questionType`, `simulado`) e a paginação continuam
valendo dentro da prova.

## Busca textual

`GET /v1/search?q=` exige `q` de 1 a 200 caracteres. A busca:

- ignora caixa e acentos (`fotossíntese`, `fotossintese`, `FOTOSSINTESE`);
- dobra números subscritos (`H₂CO₃` = `H2CO3`);
- exige cada termo como **token inteiro** (`energia` não casa com `energias`);
- trata hífens e pontuação como separadores (`COVID-19` = `covid` + `19`);
- pesquisa o enunciado inteiro, inclusive depois dos primeiros 180 caracteres;
- combina todos os termos com AND.

## Simulado

`simulado=true` retorna questões de múltipla escolha, não anuladas, com gabarito
verificado e todas as alternativas utilizáveis (texto ou imagem em `assets[]`
com `alternativeLetter`). `simulado=false` é o complemento explícito. O filtro
não altera o acervo: sem ele, todas as questões continuam disponíveis.

## Exemplos

```powershell
# status e totais
curl.exe http://localhost:3000/v1/health

# catálogo por banca e ano
curl.exe "http://localhost:3000/v1/exams?institution=fuvest&year=2026"

# prova de 2026 (ENEM/INEP, day = null)
curl.exe http://localhost:3000/v1/exams/2026

# FGV 2026.2
curl.exe "http://localhost:3000/v1/exams/2026?institution=fgv&source=fgv&day=2"

# UFRN 2011, dia 1
curl.exe "http://localhost:3000/v1/exams/2011?institution=ufrn&source=ufrn&day=1"

# Unicamp 2024, 1ª fase
curl.exe "http://localhost:3000/v1/exams/2024?institution=unicamp&source=unicamp&day=1"

# questões de uma prova pelo ID exato
curl.exe "http://localhost:3000/v1/exams/id/181/questions?limit=5"

# filtros de seleção precisam ser compatíveis com a prova do caminho
curl.exe "http://localhost:3000/v1/exams/id/181/questions?source=fgv&day=2&institution=fgv&limit=1"
curl.exe "http://localhost:3000/v1/exams/id/181/questions?source=inep"
# 400 conflicting_filters

# busca com filtros
curl.exe "http://localhost:3000/v1/search?q=fotossintese&area=natureza"
curl.exe "http://localhost:3000/v1/search?q=COVID-19&year=2021"

# simulado
curl.exe "http://localhost:3000/v1/exams/id/181/questions?simulado=true&limit=5"
```

## Observações

- `source` aceita `enem.dev`, `inep`, `fuvest`, `fgv`, `ufrn` e `unicamp`.
- `institution` usa o slug (`fgv`, `ufrn`, `fuvest`, `unicamp`); o ENEM/INEP não
  tem instituição.
- `day` é o dia/edição; o ENEM usa `day = null`.
- `subject` e `topic` permanecem `NULL`; veja [`CLASSIFICACOES.md`](CLASSIFICACOES.md).
