<div align="center">

# API Vestibular

**An open question bank for Brazilian university entrance exams — read-only REST API, static export and reproducible data.**

[![CI](https://github.com/Thg1337/API-VESTIBULAR/actions/workflows/ci.yml/badge.svg)](https://github.com/Thg1337/API-VESTIBULAR/actions/workflows/ci.yml)
[![Deploy static](https://github.com/Thg1337/API-VESTIBULAR/actions/workflows/pages.yml/badge.svg)](https://github.com/Thg1337/API-VESTIBULAR/actions/workflows/pages.yml)
[![License: MIT](https://img.shields.io/badge/license-MIT-2ea44f)](LICENSE)
[![Node](https://img.shields.io/badge/node-%3E%3D22-339933?logo=node.js&logoColor=white)](package.json)
[![pnpm](https://img.shields.io/badge/pnpm-12.26.0-F69220?logo=pnpm&logoColor=white)](package.json)

[English](README.en.md) · [Português](README.md) · [Static dataset](https://thg1337.github.io/API-VESTIBULAR/) · [Documentation](docs/README.md)

</div>

## Overview

A public, read-only API for questions from **ENEM, Fuvest, UFRN, FGV and Unicamp**.
No API key is required. The repository ships the populated SQLite database, the
ingestion code, the Hono/OpenAPI server and the static export published on GitHub
Pages.

- **100 exams**, **7,959 questions**, **38,979 alternatives** and **3,231 image
  links** (3,219 WebP files).
- **7,824 questions** pass the `simulado=true` filter.
- Accent-, case- and subscript-insensitive search with filters for board, year,
  area, language and question type.
- Reproducible data; no statement or answer key is invented.

## Dataset at a glance

| Board | Coverage | Questions | With answer key |
|---|---|---:|---:|
| ENEM | 2009–2026 (18 exams) | 3,319 | 3,307 |
| Fuvest | 1977–2026 (57 exam/days) | 3,104 | 2,987 |
| UFRN | 2011–2013 (6 exam/days) | 312 | 312 |
| FGV | 2021.1–2027.1 (12 editions) | 720 | 717 |
| Unicamp | 2021–2027 (7 exams) | 504 | 502 |

## Quick start

### Static dataset (no server)

```js
import { createClient } from 'https://thg1337.github.io/API-VESTIBULAR/api-client.js';

const api = createClient();

const exam = await api.findExam({ year: 2026, source: 'fgv', day: 2 });
const questions = await api.getQuestions(exam.id);
const results = await api.search('photosynthesis', { area: 'natureza', limit: 10 });
```

Read `index.json` to locate the search index (`searchIndex`), the question map
(`questionMap`) and the exam files (`exams[].json`). Every path includes a content
hash. JSON files also have a `.gz` version. Full guide:
[`docs/INTEGRACAO.md`](docs/INTEGRACAO.md).

### Local REST API

```powershell
pnpm.cmd install
pnpm.cmd db:migrate   # optional: the populated database is versioned
pnpm.cmd start        # http://localhost:3000
```

- API: <http://localhost:3000/v1/health>
- Swagger UI: <http://localhost:3000/docs>
- OpenAPI 3.1: <http://localhost:3000/openapi.json>

## Endpoints

`/v1/health`, `/v1/institutions`, `/v1/exams`, `/v1/exams/{year}`,
`/v1/exams/id/{id}`, `/v1/exams/{year}/questions`,
`/v1/exams/id/{id}/questions`, `/v1/questions/{id}`, `/v1/questions/random`,
`/v1/subjects`, `/v1/search`, `/openapi.json`, `/docs`.

Selection rules, filters, pagination and examples:
[`docs/ENDPOINTS.md`](docs/ENDPOINTS.md).

## Documentation

| Document | Content |
|---|---|
| [`docs/INTEGRACAO.md`](docs/INTEGRACAO.md) | Static client, search index and image URLs. |
| [`docs/ENDPOINTS.md`](docs/ENDPOINTS.md) | Full REST API reference. |
| [`docs/API_NOTES.md`](docs/API_NOTES.md) | enem.dev API format and official INEP PDFs. |
| [`docs/CLASSIFICACOES.md`](docs/CLASSIFICACOES.md) | `subject`/`topic` status and explicit mapping. |
| [`DATA_SOURCES.md`](DATA_SOURCES.md) | Sources, coverage and license status. |
| [`docs/LICENCAS.md`](docs/LICENCAS.md) | Per-board licensing analysis. |
| [`DEPLOY.md`](DEPLOY.md) | API and static deployment. |
| [`CONTRIBUTING.md`](CONTRIBUTING.md) | How to contribute and what not to commit. |

## Development

Requirements: **Node.js 22+** (CI uses Node 24) and **pnpm 12.26.0**. On
PowerShell, use `pnpm.cmd`.

```powershell
pnpm.cmd install
pnpm.cmd check          # typecheck + lint + test
pnpm.cmd audit:assets
pnpm.cmd export:static
```

| Command | Purpose |
|---|---|
| `pnpm.cmd dev` | API with reload at `http://localhost:3000`. |
| `pnpm.cmd start` | API without reload. |
| `pnpm.cmd check` | Typecheck, lint and tests. |
| `pnpm.cmd db:migrate` | Apply migrations. |
| `pnpm.cmd ingest` | ENEM 2009–2023 via enem.dev. |
| `pnpm.cmd import:inep` | ENEM 2024–2026 via official INEP PDFs. |
| `pnpm.cmd audit:assets` | Check asset references and WebP files. |
| `pnpm.cmd export:static` | Build `dist-static/`. |
| `pnpm.cmd reports:rebuild` | Rebuild consolidated reports. |

## Data and licensing

| Source | Period | Origin | License |
|---|---|---|---|
| enem.dev | 2009–2023 | Public API | Data declared public; GPL-2.0 code not reused |
| INEP | 2024–2026 | Official PDFs | Answer keys used for verification |
| Fuvest | 1977–2026 | Official PDFs | `license_status = 'incerto'`, publication authorized |
| UFRN/COMPERVE | 2011–2013 | Official PDFs | `license_status = 'incerto'`, publication authorized |
| FGV | 2021.1–2027.1 | Official PDFs | `license_status = 'incerto'`, publication authorized |
| Unicamp/Comvest | 2021–2027 | Brasil Escola mirror | `license_status = 'incerto'`, publication authorized |

See [`DATA_SOURCES.md`](DATA_SOURCES.md) and [`docs/LICENCAS.md`](docs/LICENCAS.md)
for URLs, limitations and the image-reuse caveat. The image pipeline is dry-run by
default.

## License

Code is **MIT** ([`LICENSE`](LICENSE)). Data licensing varies by board and is
documented in [`DATA_SOURCES.md`](DATA_SOURCES.md) and
[`docs/LICENCAS.md`](docs/LICENCAS.md). When reusing the dataset, check the
original source terms and keep attribution.
