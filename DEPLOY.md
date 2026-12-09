# Deploy

A API não exige chave e não tem escrita. Há duas formas de publicar: a API Node
completa ou o acervo estático no GitHub Pages.

## 1. API Node (servidor)

Qualquer host que rode Node 22+ e permita um volume persistente para
`data/enem.db` serve.

```powershell
pnpm.cmd install --frozen-lockfile
pnpm.cmd db:migrate
pnpm.cmd ingest          # uma vez; popula o banco
pnpm.cmd start           # PORT define a porta (padrão 3000)
```

- Defina `PORT` conforme o provedor.
- Variáveis de imagem em `.env` (veja `.env.example`). Nunca versione valores
  reais.
- Em ambientes efêmeros, rode a ingestão no build ou monte um volume para
  `data/`.

## 2. Acervo estático (sem servidor)

**Site publicado:** <https://thg1337.github.io/API-VESTIBULAR/>

O workflow [`.github/workflows/pages.yml`](.github/workflows/pages.yml) roda
`pnpm export:static` a cada push na `main` e publica `dist-static/` no GitHub
Pages. O export usa `PUBLIC_ASSET_BASE_URL=./assets`, então as imagens funcionam
tanto na raiz quanto em subcaminho.

> O GitHub Pages publica somente o acervo estático (JSON, `.gz`, página de
> navegação e imagens). A API REST Hono completa continua exigindo um host com
> Node; veja a opção 1.

```powershell
pnpm.cmd export:static
```

O comando valida a saída em um diretório temporário e só então substitui
`dist-static/`. O pacote inclui:

- `index.json` (e `.json.gz`) com as 100 provas, contagens e nomes dos arquivos;
- o índice de busca v3, referenciado por `searchIndex`;
- o mapa de IDs para provas, referenciado por `questionMap`;
- um `.json` e um `.json.gz` por prova;
- `api-client.js`, cliente ES module opcional;
- `assets/` com os WebP referenciados pelo catálogo, inclusive imagens inline;
- `.nojekyll` para publicação direta no Pages.

O mapa, o índice e os arquivos de prova têm nomes com hash SHA-256 do conteúdo.
Leia esses caminhos a partir do mesmo `index.json`.

Por padrão, as URLs de imagem ficam em `/assets/...`. Para usar um CDN, defina
`PUBLIC_ASSET_BASE_URL`. Use `STATIC_COPY_ASSETS=false` quando as imagens já
estiverem em armazenamento externo.

Para conferir localmente:

```powershell
python -m http.server 8080 --directory dist-static
curl.exe http://localhost:8080/index.json
```

## Variáveis de ambiente

| Variável | Uso |
|---|---|
| `PORT` | Porta da API (padrão 3000). |
| `DB_PATH` | Caminho do SQLite (padrão `data/enem.db`). |
| `STORAGE_DRIVER` | `local` (padrão) ou `s3`. |
| `LOCAL_ASSETS_DIR` | Diretório local dos assets (padrão `data/assets`). |
| `PUBLIC_ASSET_BASE_URL` | Base pública das imagens (`/assets` ou `./assets`). |
| `S3_ENDPOINT`, `S3_BUCKET`, `S3_ACCESS_KEY_ID`, `S3_SECRET_ACCESS_KEY`, `S3_REGION` | Configuração de storage S3/R2/B2. |
| `INGEST_YEARS` | Anos a ingerir, separados por vírgula. |
| `INGEST_DOWNLOAD_DELAY_MS` | Intervalo entre downloads (padrão 2000 ms). |

## Verificação após publicar

```powershell
curl.exe https://<seu-dominio>/v1/health
curl.exe https://<seu-dominio>/openapi.json
curl.exe https://<seu-dominio>/docs
```

No Pages, confira `index.json`, `api-client.js` e uma imagem em `assets/...`.

## CI

[`.github/workflows/ci.yml`](.github/workflows/ci.yml) roda `typecheck`, `lint`,
`test`, `audit:assets` e o export validado em cada push ou pull request. O
workflow do Pages repete as validações no mesmo commit que gera o artefato.
Somente o job de deploy tem permissões de publicação.

## Rollback

- **API:** volte para o commit anterior e reinicie o processo; o banco versionado
  permite restaurar o estado anterior.
- **Pages:** reexecute o workflow no commit anterior ou faça um novo push com o
  estado desejado.
- **Banco:** restaure o backup de `data/tmp/` e rode `pnpm.cmd db:migrate` antes
  de reiniciar.
