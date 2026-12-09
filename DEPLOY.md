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

O comando valida a saída em um diretório temporário e só então substitui `dist-static/`. O export inclui:

- `index.json` (e `.json.gz`) com as 93 provas, contagem de questões e nome de cada arquivo;
- o índice de busca v3, referenciado pelo campo `searchIndex`;
- o mapa de IDs para provas, referenciado pelo campo `questionMap`;
- um `.json` e um `.json.gz` por prova, com questões, alternativas e assets;
- `api-client.js`, cliente ES module opcional com cache, busca e resolução de imagens;
- `assets/` com os WebP referenciados pelo catálogo público, inclusive imagens inline;
- `.nojekyll` para publicação direta no GitHub Pages.

O mapa, o índice e os arquivos de prova têm nomes que incluem o hash SHA-256 do conteúdo. Leia seus caminhos a partir do mesmo `index.json`.

Por padrão as URLs de imagem ficam em `/assets/...`, o que funciona quando o site é publicado na raiz do domínio. O workflow do Pages usa `PUBLIC_ASSET_BASE_URL=./assets`. Para usar um CDN, defina `PUBLIC_ASSET_BASE_URL` com o endereço do CDN. Use `STATIC_COPY_ASSETS=false` quando as imagens já estiverem no armazenamento externo.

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

`.github/workflows/ci.yml` roda `typecheck`, `lint`, `test`, `audit:assets` e o export validado em cada push ou pull request. O workflow do Pages repete as validações no mesmo commit que gera o artefato. Somente o job de deploy tem permissões de publicação.
