# Guia de deploy (opções gratuitas)

A API não exige chave e não tem escrita. Há duas formas de publicar:

## 1. API Node (servidor)

Qualquer host que rode Node 24 e permita um volume persistente para `data/enem.db` serve.

```powershell
pnpm.cmd install --frozen-lockfile
pnpm.cmd db:migrate
pnpm.cmd ingest          # uma vez; popula o banco
pnpm.cmd start           # PORT define a porta (padrão 3000)
```

- Defina `PORT` conforme o provedor.
- Variáveis de imagem em `.env` (veja `.env.example`). Nunca commite valores reais.
- Em ambientes efêmeros, rode a ingestão no build ou monte um volume para `data/`.

## 2. Export estático (sem servidor)

```powershell
pnpm.cmd export:static
```

Publicar o conteúdo de `dist-static/` em qualquer hospedagem estática gratuita (Cloudflare Pages, Netlify, GitHub Pages). As URLs de imagens apontam para o destino configurado (`PUBLIC_ASSET_BASE_URL`).

## Verificação após publicar

```powershell
curl.exe https://<seu-dominio>/v1/health
curl.exe https://<seu-dominio>/openapi.json
curl.exe https://<seu-dominio>/docs
```

## CI

`.github/workflows/ci.yml` roda `typecheck`, `lint` e `test` em cada push/PR usando as versões verificadas de `pnpm/action-setup`, `actions/checkout` e `actions/setup-node`.
