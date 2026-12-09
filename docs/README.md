# Documentação

Este diretório reúne a documentação técnica, as fontes oficiais e as decisões de
licenciamento do acervo. O README da raiz é a porta de entrada; aqui ficam os
detalhes.

## Comece por aqui

| Documento | Conteúdo |
|---|---|
| [`INTEGRACAO.md`](INTEGRACAO.md) | Como consumir o acervo estático no GitHub Pages, com o cliente ES module e o índice de busca. |
| [`ENDPOINTS.md`](ENDPOINTS.md) | Referência da API REST: parâmetros, paginação, erros e regras de seleção de prova. |
| [`API_NOTES.md`](API_NOTES.md) | Formato real da API enem.dev e particularidades dos PDFs oficiais do INEP. |
| [`CLASSIFICACOES.md`](CLASSIFICACOES.md) | Situação de `subject`/`topic` e o mecanismo de preenchimento por mapping explícito. |

## Fontes e licenças

| Documento | Conteúdo |
|---|---|
| [`../DATA_SOURCES.md`](../DATA_SOURCES.md) | Visão consolidada das fontes, anos cobertos e status de licença. |
| [`LICENCAS.md`](LICENCAS.md) | Análise de termos e decisões de publicação por banca. |
| [`FONTES_fuvest.md`](FONTES_fuvest.md) | PDFs oficiais, cobertura e particularidades da Fuvest. |
| [`FONTES_fgv.md`](FONTES_fgv.md) | Edições, layouts, OCR e recortes da FGV. |
| [`FONTES_ufrn.md`](FONTES_ufrn.md) | Provas, gabaritos e recuperação de lacunas da UFRN. |
| [`FONTES_nao_publicadas.md`](FONTES_nao_publicadas.md) | Unicamp (1ª fase local, `publish = 0`), UERJ, Unesp e demais bancas avaliadas, sem dados publicados. |

## Operação

| Documento | Conteúdo |
|---|---|
| [`../DEPLOY.md`](../DEPLOY.md) | Opções de deploy da API e do acervo estático. |
| [`../reports/README.md`](../reports/README.md) | Índice dos relatórios de cobertura, auditoria e imagens. |

Notas de trabalho e relatórios gerados localmente ficam fora do Git. Consulte
[`../CONTRIBUTING.md`](../CONTRIBUTING.md) e o `.gitignore` para saber o que não
deve ser versionado.
