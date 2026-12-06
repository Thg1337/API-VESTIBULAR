# Open ENEM API

A public, read-only REST API for ENEM questions: statement, alternatives, answer key, area, year and images. No API key required. The dataset is reproducible with open scripts.

[Português](README.md) · [Sources and licenses](DATA_SOURCES.md) · [API notes](docs/API_NOTES.md)

## Current status

- SQLite database with FTS5, WAL and `foreign_keys = ON`.
- Resumable ingestion from enem.dev: one `.json.gz` cache per exam, rate limiting, retry and comparison against official INEP answer keys.
- Hono API with OpenAPI 3.1, `/docs`, Zod validation, pagination, standard errors, CORS, ETag/Cache-Control and per-IP rate limit.
- Static export (JSON + `.gz`) in `dist-static/`.
- In-memory image pipeline (WebP via sharp), dry-run by default.

## Requirements

The original spec asks for Node 20, but the development machine has **Node v24.22.3** (user decision, recorded in `docs/PROGRESS.md`). Use `pnpm@12.26.0`. On PowerShell use `pnpm.cmd`. Everything lives on drive **E:** at `E:\API-VESTIBULAR`.

## Quick start

```powershell
pnpm.cmd install
pnpm.cmd db:migrate
pnpm.cmd ingest
pnpm.cmd dev
```

Other commands: `pnpm.cmd test`, `pnpm.cmd typecheck`, `pnpm.cmd lint`, `pnpm.cmd images` (dry-run), `pnpm.cmd images:confirm`, `pnpm.cmd export:static`, `pnpm.cmd clean:cache`, `pnpm.cmd space`.

## Endpoints

`/v1/exams`, `/v1/exams/:year`, `/v1/exams/:year/questions`, `/v1/questions/:id`, `/v1/questions/random`, `/v1/subjects`, `/v1/search?q=`, `/v1/health`, `/openapi.json`, `/docs`.

Pagination: `limit` defaults to 20, max 100; responses use `{ data, pagination }`. Errors: `{ "error": { "code", "message" } }`.

## Legal

Code is MIT. The enem.dev project code is GPL-2.0 and was **not** copied — only its public API is consumed. The enemhubAPI sample inspired field organization only; no text from it is stored here. Official INEP answer keys are used only for verification. **Image reuse terms are unclear** — uploads are dry-run by default. See `DATA_SOURCES.md`.
