# Fontes terceiras — Unicamp e UERJ

Verificação feita em **2026-12-09** para responder a uma pergunta específica: existe
algum acervo de terceiros, com **licença aberta explícita**, de onde as provas da
Unicamp (Comvest) e da UERJ possam ser importadas sem depender do crawl dos portais
oficiais (que publicam `Disallow: /`)?

Resposta curta: **não**. Não foi localizada nenhuma fonte terceira licenciada. O que
existe são espelhos não licenciados e datasets sem procedência, que não resolvem o
problema — apenas o deslocam.

## Método

Consultas a APIs públicas (sem baixar PDF de banca):

- GitHub REST: `search/repositories` e `git/trees` para os termos `comvest`,
  `unicamp vestibular`, `uerj vestibular`, `provas vestibular unicamp`,
  `provas uerj vestibular`, `acervo provas vestibular`, `vestibular provas gabaritos`;
  depois `repos/{owner}/{repo}` e `repos/{owner}/{repo}/license` nos candidatos.
- Hugging Face: `api/datasets?search=vestibular` e a ficha do dataset encontrado.
- Zenodo: `api/records?q=vestibular unicamp` e `uerj vestibular`.
- Internet Archive: `advancedsearch.php` para `vestibular unicamp`,
  `uerj vestibular prova`, `comvest unicamp prova`, `"vestibular estadual" uerj`,
  `title:(vestibular) AND mediatype:texts`.
- `dados.gov.br` (API do Portal Brasileiro de Dados Abertos) e o portal de dados
  abertos da Unicamp (`dados.unicamp.br`, WordPress REST).
- Sondagem de host alternativo da UERJ (`www.depsea.uerj.br`).

## Resultados

| Fonte | O que tem | Licença | Veredito |
| --- | --- | --- | --- |
| `github.com/jnsadailton/mapeamento-questoes-uerj` | espelho de PDFs da UERJ 2016–2027 em `fontes/pdfs/` (prova, gabarito, gabarito comentado), 249 arquivos | **nenhuma** (`/license` → 404) | inutilizável: sem licença, todos os direitos reservados; o repo não pode conceder o que não tem |
| `github.com/flaviobarros/Vest_Unicamp` | análise de dados do vestibular Unicamp 2000 | GPL-2.0 | inutilizável: só código/tabelas, sem cadernos de prova |
| `github.com/jessymilare/comvest-extractor` | extrator de dados socioeconômicos da Comvest | NOASSERTION | inutilizável: não distribui provas |
| demais repos GitHub (`comvest`, `unicamp vestibular`, `uerj vestibular`) | chatbots, PWAs e apps de estudo | sem licença ou sem PDFs | inutilizáveis |
| `huggingface.co/datasets/CEIA-POSITIVO/vestibular-gen_qa` | 15.717 questões com alternativas e resposta, 138 MB | **não declarada** (`license: null`) | inutilizável: sem licença, sem campo de prova/ano/fonte e com QA gerado por LLM; não preserva enunciado oficial |
| Zenodo | nada de vestibular brasileiro (só resultados de área médica) | — | vazio |
| Internet Archive | nada de Comvest/UERJ (0 resultados nas buscas específicas) | — | vazio |
| `dados.gov.br` | API responde 401 sem credencial | — | sem dataset de vestibular identificado |
| `dados.unicamp.br` | portal do Escritório de Dados; busca por "vestibular" retorna só página de comitê | — | sem dataset de provas |
| `www.depsea.uerj.br` (host alternativo) | 502 / timeout | — | indisponível |

## Por que o espelho da UERJ não serve

O repositório `jnsadailton/mapeamento-questoes-uerj` é o único achado relevante: ele
realmente contém os cadernos e gabaritos de 2016 a 2027. Mas:

1. **Não tem licença.** Sem `LICENSE`, vale o padrão de direito autoral: nenhum
   direito de redistribuição é concedido. O titular continua sendo a UERJ.
2. **A origem é o próprio portal bloqueado.** O material foi obtido do
   `vestibular.uerj.br`; importar de lá não muda a natureza do ato, só o
   intermediário.
3. **Não cobre o acervo histórico.** O projeto tem interesse em anos antigos, e o
   espelho começa em 2016.
4. **Não traz metadados de prova.** A importação exigiria reconstruir ano, dia,
   idioma e numeração a partir do PDF, sem garantia de fidelidade.

O mesmo raciocínio vale para qualquer dataset de questões: o requisito do acervo é
preservar enunciado, alternativas e gabarito **oficiais**, com procedência
rastreável. Dataset sem fonte declarada não atende.

## Conclusão

- **Nenhuma fonte terceira licenciada** foi encontrada para Unicamp ou UERJ.
- O bloqueio por `robots.txt` continua sendo o limite efetivo, e a saída legítima
  segue sendo **LAI/e-SIC** ou autorização da banca.
- Fica registrado também o que **não** fazer: usar o espelho da UERJ ou o dataset do
  Hugging Face como atalho. Nenhum dos dois concede direito de redistribuição.
