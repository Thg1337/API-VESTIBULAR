# Contribuindo

Obrigado pelo interesse. Este projeto é pequeno e prefere mudanças discretas,
com fontes oficiais e validação local antes de qualquer publicação.

## Antes de começar

- Leia [`docs/README.md`](docs/README.md), [`DATA_SOURCES.md`](DATA_SOURCES.md) e
  [`docs/LICENCAS.md`](docs/LICENCAS.md).
- Use **Node.js 22+** e **pnpm 12.26.0**. No PowerShell, chame `pnpm.cmd`.
- Não adicione autenticação, endpoints de escrita ou dependências de frontend.
- Nunca inclua credenciais, PDFs, caches ou relatórios gerados no commit.

## Preparar o ambiente

```powershell
pnpm.cmd install
pnpm.cmd db:migrate
pnpm.cmd check
```

O banco populado (`data/enem.db`) e as imagens (`data/assets/`) já vêm no
repositório. Não recrie nem resete o banco sem necessidade.

## Fluxo de trabalho

1. Crie uma branch curta a partir de `main`.
2. Faça mudanças pequenas e focadas.
3. Rode as validações.
4. Abra um pull request descrevendo o problema, a solução e os comandos
   executados.

Commits seguem Conventional Commits: `feat:`, `fix:`, `docs:`, `test:`,
`chore:`, `data:`.

## Validação mínima

```powershell
pnpm.cmd typecheck
pnpm.cmd lint
pnpm.cmd test
```

Quando a mudança tocar dados, imagens ou export:

```powershell
pnpm.cmd audit:assets
pnpm.cmd export:static
```

## Regras para dados

- Use apenas fontes oficiais e registre a URL e o status de licença.
- Nunca copie código da enem.dev (GPL-2.0); consuma apenas a API pública.
- Fixtures de teste devem ser **sintéticas**, criadas por você.
- Não invente enunciado, alternativa, gabarito, número ou figura. Dúvida vira
  pendência registrada.
- Preserve IDs, numeração, idioma e gabaritos oficiais.
- Antes de alterar `data/enem.db`:
  1. faça backup em `data/tmp/`;
  2. rode `PRAGMA integrity_check`;
  3. confira as contagens de provas, questões, alternativas e assets;
  4. valide o índice e a busca FTS5.
- Imagens novas devem passar por `pnpm.cmd audit:assets` e estar referenciadas no
  banco/HTML.
- Novas dependências: verifique a licença, fixe a versão exata e justifique no PR.

## O que não versionar

O `.gitignore` cobre os principais casos. Não faça commit de:

- `.env` ou qualquer credencial;
- `data/tmp/`, `data/cache/` e PDFs baixados;
- `dist-static/` e `coverage/`;
- `docs/PROGRESS.md`, `.opencode/` e scripts locais de depuração/crawl não documentados;
- relatórios gerados por ano/edição em `reports/`;
- `STORAGE_REPORT.md`.

## Checklist do pull request

- [ ] O problema e a solução estão descritos.
- [ ] `typecheck`, `lint` e `test` passam.
- [ ] Dados oficiais foram preservados e as contagens foram conferidas.
- [ ] Nenhum segredo, PDF, cache ou relatório gerado entrou no commit.
- [ ] A documentação foi atualizada quando necessário.
- [ ] A licença da fonte foi considerada.

## Segurança

Não abra issue pública para vulnerabilidades. Use
[`SECURITY.md`](SECURITY.md) e o canal privado de Security Advisories do GitHub.

## Dúvidas

Abra uma issue com contexto, links oficiais e o comportamento esperado. Para
mudanças de dados, inclua a fonte e o relatório de auditoria correspondente.
