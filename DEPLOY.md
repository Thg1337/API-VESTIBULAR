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

**Site publicado:** https://thg1337.github.io/API-VESTIBULAR/

O workflow `.github/workflows/pages.yml` roda `pnpm export:static` a cada push na `main` e publica `dist-static/` no GitHub Pages. O export usa `PUBLIC_ASSET_BASE_URL=./assets`, então as imagens funcionam tanto na raiz quanto em subcaminho.

> O GitHub Pages publica somente o acervo estático (JSON, `.gz`, página de navegação e imagens). A API REST Node/Hono completa continua exigindo um host com Node; veja a opção 1 acima.

```powershell
pnpm.cmd export:static
```

O comando recria `dist-static/` e gera:

- `index.json` (e `.json.gz`) com as 93 provas, contagem de questões e nome de cada arquivo;
- `search-index.json` (e `.json.gz`) com uma entrada leve por questão para busca;
- `question-map.json` para localizar a prova de uma questão pelo id;
- um `.json` e um `.json.gz` por prova, com questões, alternativas e assets;
- `api-client.js`, cliente ES module opcional com cache, busca e resolução de imagens;
- `assets/` com as 411 imagens WebP locais (409 registradas em `assets` + 2 compartilhadas inline no HTML);
- `.nojekyll` para publicação direta no GitHub Pages.

Por padrão as URLs de imagem ficam em `/assets/...`, o que funciona quando o site é publicado na raiz do domínio. Para publicar em subcaminho ou usar um CDN, defina `PUBLIC_ASSET_BASE_URL` (por exemplo, `https://cdn.exemplo.com/assets`) antes do export. Use `STATIC_COPY_ASSETS=false` para não copiar as imagens quando elas já estiverem em um storage externo.

Publicar o conteúdo de `dist-static/` em qualquer hospedagem estática gratuita (Cloudflare Pages, Netlify, GitHub Pages). Para conferir localmente:

```powershell
python -m http.server 8080 --directory dist-static
curl.exe http://localhost:8080/index.json
```

## Verificação após publicar

```powershell
curl.exe https://<seu-dominio>/v1/health
curl.exe https://<seu-dominio>/openapi.json
curl.exe https://<seu-dominio>/docs
```

## CI

`.github/workflows/ci.yml` roda `typecheck`, `lint`, `test` e `audit:assets` em cada push/PR usando as versões verificadas de `pnpm/action-setup`, `actions/checkout` e `actions/setup-node`.
