<div align="center">

# API Vestibular

**Acervo aberto de provas de ENEM, Fuvest, UFRN e FGV — API REST somente leitura, export estático e dados reproduzíveis.**

[![CI](https://github.com/Thg1337/API-VESTIBULAR/actions/workflows/ci.yml/badge.svg)](https://github.com/Thg1337/API-VESTIBULAR/actions/workflows/ci.yml)
[![Deploy static](https://github.com/Thg1337/API-VESTIBULAR/actions/workflows/pages.yml/badge.svg)](https://github.com/Thg1337/API-VESTIBULAR/actions/workflows/pages.yml)
[![License: MIT](https://img.shields.io/badge/license-MIT-2ea44f)](LICENSE)
[![Node](https://img.shields.io/badge/node-%3E%3D22-339933?logo=node.js&logoColor=white)](package.json)
[![pnpm](https://img.shields.io/badge/pnpm-12.26.0-F69220?logo=pnpm&logoColor=white)](package.json)

[Português](README.md) · [English](README.en.md) · [Acervo publicado](https://thg1337.github.io/API-VESTIBULAR/) · [Documentação](docs/README.md) · [API local](http://localhost:3000/docs)

</div>

## O que é

Uma API pública, somente leitura e sem chave para consultar questões de
vestibulares brasileiros. O repositório inclui o banco SQLite populado, o código
de ingestão, a API Hono/OpenAPI e o export estático publicado no GitHub Pages.

- **93 provas** e **7.455 questões** de ENEM, Fuvest, UFRN e FGV.
- **36.963 alternativas**, **2.965 vínculos de assets** e **2.953 imagens WebP**.
- **7.322 questões** utilizáveis no filtro `simulado=true`.
- Busca tolerante a acentos, caixa e subscritos, com filtros por banca, ano, área,
  idioma e tipo de questão.
- Dados reproduzíveis por scripts abertos; nenhum texto ou gabarito é inventado.

## Acervo em números

| Indicador | Total |
|---|---:|
| Provas | 93 |
| Questões | 7.455 |
| Alternativas | 36.963 |
| Assets de imagem | 2.965 |
| WebP versionados | 2.953 |
| Questões no filtro `simulado` | 7.322 |

| Banca | Cobertura | Questões | Com gabarito |
|---|---|---:|---:|
| ENEM | 2009–2026 (18 provas) | 3.319 | 3.307 |
| Fuvest | 1977–2026 (57 exames/dia) | 3.104 | 2.987 |
| UFRN | 2011–2013 (6 exames/dia) | 312 | 312 |
| FGV | 2021.1–2027.1 (12 edições) | 720 | 717 |

O banco local também contém **504 questões da Unicamp (1ª fase 2021–2027)**, mas a
instituição está com `publish = 0` e `license_status = 'incerto'`; essas questões
**não entram na API pública nem no export** enquanto a publicação não for
autorizada. Detalhes em
[`docs/FONTES_nao_publicadas.md`](docs/FONTES_nao_publicadas.md).

## Comece agora

### Acervo estático (sem servidor)

O GitHub Pages serve o catálogo, os JSONs de cada prova, o índice de busca e um
cliente ES module sem dependências:

```js
import { createClient } from 'https://thg1337.github.io/API-VESTIBULAR/api-client.js';

const api = createClient();

const exam = await api.findExam({ year: 2026, source: 'fgv', day: 2 });
const questions = await api.getQuestions(exam.id);
const results = await api.search('fotossíntese', { area: 'natureza', limit: 10 });

console.log(exam.id, questions.length, results.total);
```

Leia `index.json` para localizar o índice de busca, o mapa de questões e os
arquivos das provas da mesma revisão. Todos os JSONs têm versão `.gz`; os nomes
incluem hash do conteúdo. Guia completo: [`docs/INTEGRACAO.md`](docs/INTEGRACAO.md).

### API REST local

```powershell
pnpm.cmd install
pnpm.cmd db:migrate   # opcional: o banco populado já vem no repositório
pnpm.cmd start        # http://localhost:3000
```

- API: <http://localhost:3000/v1/health>
- Swagger UI: <http://localhost:3000/docs>
- OpenAPI 3.1: <http://localhost:3000/openapi.json>

```powershell
curl.exe "http://localhost:3000/v1/exams?institution=fuvest&year=2026"
curl.exe "http://localhost:3000/v1/exams/id/181/questions?simulado=true&limit=5"
curl.exe "http://localhost:3000/v1/search?q=COVID-19&year=2021&area=natureza"
```

## API REST

| Rota | Descrição |
|---|---|
| `GET /v1/health` | Status e totais do acervo. |
| `GET /v1/institutions` | Instituições publicadas e status de licença. |
| `GET /v1/exams` | Catálogo com filtros e paginação. |
| `GET /v1/exams/{year}` | Prova do ano, com seleção por filtros. |
| `GET /v1/exams/id/{id}` | Prova pelo ID exato. |
| `GET /v1/exams/{year}/questions` | Questões de uma prova do ano. |
| `GET /v1/exams/id/{id}/questions` | Questões de uma prova pelo ID exato. |
| `GET /v1/questions/{id}` | Questão individual. |
| `GET /v1/questions/random` | Questão aleatória com filtros. |
| `GET /v1/subjects` | Disciplinas disponíveis. |
| `GET /v1/search` | Busca textual no enunciado inteiro. |

Regras de seleção, parâmetros, paginação e exemplos:
[`docs/ENDPOINTS.md`](docs/ENDPOINTS.md).

## Documentação

| Documento | Conteúdo |
|---|---|
| [`docs/INTEGRACAO.md`](docs/INTEGRACAO.md) | Cliente estático, índice de busca e resolução de imagens. |
| [`docs/ENDPOINTS.md`](docs/ENDPOINTS.md) | Referência completa da API REST. |
| [`docs/API_NOTES.md`](docs/API_NOTES.md) | Formato da API enem.dev e PDFs oficiais do INEP. |
| [`docs/CLASSIFICACOES.md`](docs/CLASSIFICACOES.md) | Situação de `subject`/`topic` e mapping explícito. |
| [`DATA_SOURCES.md`](DATA_SOURCES.md) | Fontes, anos cobertos e status de licença. |
| [`docs/LICENCAS.md`](docs/LICENCAS.md) | Análise de termos por banca. |
| [`DEPLOY.md`](DEPLOY.md) | Deploy da API e do acervo estático. |
| [`CONTRIBUTING.md`](CONTRIBUTING.md) | Como contribuir e o que não versionar. |
| [`reports/README.md`](reports/README.md) | Relatórios de cobertura e auditoria. |

## Estrutura do repositório

```text
src/                 API Hono, repositório, banco, ingestão e export
tests/               Vitest: contrato, busca, dados, imagens e idempotência
drizzle/             Migrations e snapshots do Drizzle
data/enem.db         Banco SQLite populado e versionado
data/assets/         Imagens WebP versionadas
scripts/             Export estático, auditoria de assets e backfills
docs/                Documentação técnica e fontes oficiais
reports/             Cobertura e auditorias versionadas
.github/workflows/   CI e deploy do GitHub Pages
```

## Desenvolvimento

Requisitos: **Node.js 22+** (o CI usa Node 24) e **pnpm 12.26.0**. No
PowerShell, use `pnpm.cmd`.

```powershell
pnpm.cmd install
pnpm.cmd check          # typecheck + lint + test
pnpm.cmd audit:assets
pnpm.cmd export:static
```

| Comando | Função |
|---|---|
| `pnpm.cmd dev` | API com reload em `http://localhost:3000`. |
| `pnpm.cmd start` | API sem reload. |
| `pnpm.cmd check` | Typecheck, lint e testes. |
| `pnpm.cmd db:migrate` | Aplica as migrations no banco. |
| `pnpm.cmd ingest` | ENEM 2009–2023 via enem.dev. |
| `pnpm.cmd import:inep` | ENEM 2024–2026 via PDFs oficiais do INEP. |
| `pnpm.cmd audit:assets` | Confere referências e arquivos WebP. |
| `pnpm.cmd export:static` | Gera `dist-static/`. |
| `pnpm.cmd reports:rebuild` | Reconstrói os relatórios consolidados. |

## Dados e procedência

| Fonte | Período | Origem | Licença |
|---|---|---|---|
| enem.dev | 2009–2023 | API pública | Dados declarados públicos; código GPL-2.0 não reutilizado |
| INEP | 2024–2026 | PDFs oficiais | Gabaritos usados para conferência |
| Fuvest | 1977–2026 | PDFs oficiais | `license_status = 'incerto'`, publicação autorizada |
| UFRN/COMPERVE | 2011–2013 | PDFs oficiais | `license_status = 'incerto'`, publicação autorizada |
| FGV | 2021.1–2027.1 | PDFs oficiais | `license_status = 'incerto'`, publicação autorizada |

Detalhes, URLs e limitações: [`DATA_SOURCES.md`](DATA_SOURCES.md) e
[`docs/LICENCAS.md`](docs/LICENCAS.md). O reuso das imagens é um ponto a
confirmar; o pipeline roda em `--dry-run` por padrão.

## Qualidade

- CI roda `typecheck`, `lint`, `test`, `audit:assets` e `export:static` em cada
  push e pull request.
- O export é validado em diretório temporário antes de substituir `dist-static/`.
- A ingestão é idempotente e usa checkpoints por questão.
- Contagens, `PRAGMA integrity_check` e referências de assets são conferidos antes
  de publicar mudanças no banco.
- Nenhum PDF, cache, credencial ou script de crawl de portal é versionado.

## Licença

O código é **MIT** ([`LICENSE`](LICENSE)). Os dados de cada banca têm status
próprio, documentado em [`DATA_SOURCES.md`](DATA_SOURCES.md) e
[`docs/LICENCAS.md`](docs/LICENCAS.md). Ao reutilizar o acervo, verifique os
termos da fonte original e mantenha a atribuição.
