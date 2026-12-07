# Open ENEM API

A public, read-only REST API for questions from **ENEM, Fuvest, UFRN and FGV**: statement, alternatives, answer key, area, year and images. No API key required. The populated dataset ships with the repository and is reproducible with open scripts.

[Português](README.md) · [Sources and licenses](DATA_SOURCES.md) · [API notes](docs/API_NOTES.md)

Static dataset: **https://thg1337.github.io/API-VESTIBULAR/**

## Current status

- SQLite database (`data/enem.db`) with **93 exams / 7,233 questions / 161 image assets**, FTS5, WAL and `foreign_keys = ON`.
- ENEM: 2009–2023 via enem.dev and 2024–2026 via official INEP PDFs (18 exams / 3,285 questions).
- Fuvest: **2,916 questions in 57 exams/days**, 2,197 with answer key.
- UFRN (COMPERVE): **312 questions in 6 exams/days** (2011–2013), all with answer key, 84 with images.
- FGV (Vestibular Unificado): **720 questions in 12 editions**, 717 with answer key, 3 annulled, 77 with images.
- Hono API with OpenAPI 3.1, `/docs`, Zod validation, pagination, standard errors, CORS, ETag/Cache-Control and per-IP rate limit.
- Static export (one JSON + `.gz` per exam, index and images) in `dist-static/`.
- In-memory image pipeline (WebP via sharp), dry-run by default; the final images are versioned in `data/assets`.

## Requirements

The original spec asks for Node 20, but the development machine has **Node v24.22.3** (user decision, recorded in `docs/PROGRESS.md`). Use `pnpm@12.26.0`. On PowerShell use `pnpm.cmd`. The project can be cloned into any directory; the populated database and images are included.

## Quick start

```powershell
pnpm.cmd install
pnpm.cmd dev
```

The repository already includes the populated database. To rebuild it from scratch, run `pnpm.cmd db:migrate`, `pnpm.cmd ingest` (ENEM 2009–2023) and `pnpm.cmd import:inep` (ENEM 2024–2026) before `pnpm.cmd dev`.

Other commands: `pnpm.cmd test`, `pnpm.cmd typecheck`, `pnpm.cmd lint`, `pnpm.cmd images` (dry-run), `pnpm.cmd images:confirm`, `pnpm.cmd export:static`, `pnpm.cmd audit:assets`, `pnpm.cmd clean:cache`, `pnpm.cmd space`.

## Endpoints

`/v1/institutions`, `/v1/exams`, `/v1/exams/:year`, `/v1/exams/:year/questions`, `/v1/questions/:id`, `/v1/questions/random`, `/v1/subjects`, `/v1/search?q=`, `/v1/health`, `/openapi.json`, `/docs`.

Years with a single published exam (e.g. FGV 2027) need no filter. Years with multiple exams require `institution`, `source` or `day`, for example `/v1/exams/2011?institution=ufrn&day=2` or `/v1/exams/2026?institution=fgv`.

Pagination: `limit` defaults to 20, max 100; responses use `{ data, pagination }`. Errors: `{ "error": { "code", "message" } }`.

## Quick integration (static dataset)

The GitHub Pages site ships an ES module client and a lightweight search index:

```js
import { createClient } from 'https://thg1337.github.io/API-VESTIBULAR/api-client.js';

const api = createClient();
const exam = await api.findExam({ year: 2026, source: 'fgv', day: 2 });
const questions = await api.getQuestions(exam.id);
```

The site sends `Access-Control-Allow-Origin: *`. See [`docs/INTEGRACAO.md`](docs/INTEGRACAO.md) for the full guide.

## Legal

Code is MIT. ENEM data follows enem.dev's public-domain statement; official INEP answer keys are used only for verification. Fuvest, UFRN and FGV are published with `license_status = 'incerto'` by explicit decision of the responsible party, who assumed responsibility for use. Image reuse terms are unclear. See `DATA_SOURCES.md` and `docs/LICENCAS.md`.
