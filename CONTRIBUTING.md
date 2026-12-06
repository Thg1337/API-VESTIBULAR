# Contribuindo

Obrigado! Este projeto é pequeno e prefere mudanças discretas.

## Antes de começar

- Leia `docs/API_NOTES.md` (formato real da Fonte A) e `DATA_SOURCES.md` (licenças).
- Use `pnpm` e Node 24 (desvio documentado). No PowerShell, use `pnpm.cmd`.
- Nada de autenticação, endpoints de escrita, frontend ou Docker.

## Fluxo

1. Crie uma branch curta a partir de `main`.
2. Faça mudanças pequenas e commites Conventional Commits (`feat:`, `fix:`, `docs:`, `test:`, `chore:`).
3. Rode localmente:

```powershell
pnpm.cmd typecheck
pnpm.cmd lint
pnpm.cmd test
```

4. Abra um PR descrevendo o que mudou, quais comandos você rodou e cole a saída real.

## Regras para dados

- Nunca copie código da enem.dev (GPL-2.0); consuma apenas a API pública.
- Nunca commit dados ou texto da amostra do enemhubAPI.
- Fixtures de teste devem ser **sintéticas**, criadas por você.
- Novas dependências: rode `pnpm view <pacote> version`, fixe a versão exata e confira os exports reais depois de instalar.
- Credenciais apenas em `.env` (gitignore); `.env.example` sem valores.

## Relatórios e espaço

- `data/cache/*.json.gz` e `data/enem.db` são gerados; use `pnpm.cmd clean:cache` para limpar o cache.
- Relatórios em `reports/` são gerados pela ingestão.
- Se o projeto passar de 400 MB, avise antes de continuar.
