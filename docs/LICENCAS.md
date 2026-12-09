# Licenças e termos das bancas de vestibular

> Este arquivo é obrigatório **antes** de baixar qualquer PDF de vestibular (regra do adendo).
> Nenhum PDF de banca é versionado; os PDFs da Unicamp usados nesta rodada ficam
> apenas em `data/tmp/unicamp/extracted/` (ignorado). A Fuvest foi publicada em
> 2026-12-06 por decisão explícita do responsável pelo projeto, que assumiu a
> responsabilidade; a licença continua registrada como **incerta**. A UFRN também
> foi publicada em 2026-12-06 pela mesma autorização explícita, com
> `license_status = 'incerto'`. A FGV foi publicada em 2026-12-06 por autorização
> explícita do responsável, com `license_status = 'incerto'` e revisão pendente
> (`review_status = 'revisar'`). A Unicamp foi publicada em 2026-12-09 por
> decisão explícita do responsável, com `publish = 1`, `license_status =
> 'incerto'` e revisão pendente; as provas vieram de espelho.

## Fuvest (Fundação Universitária para o Vestibular / USP)

- Página oficial do acervo de provas: `https://www.fuvest.br/acervo/` → `https://www.fuvest.br/acervo-vestibular/`
- Página oficial do Vestibular USP: `https://www.fuvest.br/vestibular-da-usp`
- `robots.txt`: `https://www.fuvest.br/robots.txt` — `User-agent: *`, `Disallow: /wp-admin/`, `Allow: /wp-admin/admin-ajax.php`. Não há proibição de `/acervo` ou `/wp-content/uploads`.
- Política de Privacidade lida: `https://www.fuvest.br/politica-de-privacidade/`. Trata de **dados pessoais** (inscrição, IP, cookies); trecho: "A FUVEST não registra suas informações pessoais, a não ser que você as forneça voluntariamente por meio de cadastramento no Site...". **Não diz nada sobre reprodução ou redistribuição das provas.**
- Termos de uso específicos para reuso de provas/gabaritos: **não encontrei**. Procurei no rodapé, na política de privacidade e no mapa do site (`https://www.fuvest.br/wp-sitemap.xml`, que veio vazio).
- Páginas oficiais de ano lidas incluem `https://www.fuvest.br/acervo-vestibular-2026/`, com PDFs listados em `wp-content/uploads`.

### Conclusão Fuvest

**INCERTO, com publicação autorizada pelo responsável.** O fato de os PDFs estarem públicos não implica permissão para redistribuir as questões; a banca é titular das provas e não foi localizado termo oficial de reuso.

Em **2026-12-06**, o responsável pelo projeto autorizou explicitamente o OCR dos anos digitalizados e a publicação da Fuvest na API, declarando assumir a responsabilidade pelo uso. Não há documento da banca que sustente essa publicação.

Estado no banco: `publish = 1` (visível na API) e `license_status = 'incerto'`, com a decisão registrada em `license_notes`. Os PDFs continuam sendo processados um por vez e apagados; nenhum arquivo de banca fica em disco.

## UFRN (COMPERVE)

- Site oficial: `https://www.comperve.ufrn.br/`
- Acervo: `https://www.comperve.ufrn.br/conteudo/vest_anteriores.php` (2002–2013 listados; provas por dia/idioma/área e gabaritos).
- `robots.txt`: `https://www.comperve.ufrn.br/robots.txt` retorna **404** (arquivo ausente), portanto não há regra automatizada declarada.
- Termos de reuso: não localizei autorização explícita; o rodapé exibe **© COMPERVE/UFRN**.
- Política de privacidade/termos gerais: não foi encontrada página específica sobre reprodução das provas.

### Conclusão UFRN

**INCERTO.** Os cadernos são públicos, mas não há termo de redistribuição. A ingestão foi **local** e a publicação foi autorizada explicitamente pelo responsável do projeto em 2026-12-06, que assumiu a responsabilidade pelo uso: `publish = 1`, `license_status = 'incerto'`.

Estado em 2026-12-06: **312 questões em 6 exames/dias** (2011–2013, dias 1 e 2), todas com gabarito oficial, cobertura integral e `review_status = 'ok'` por aprovação explícita do responsável. **88 questões têm imagem** (figura/mapa/charge/tabela ou alternativas visuais), servida como asset da questão. Cobertura em `docs/FONTES_ufrn.md` e `reports/ufrn_cobertura.md`; revisão em `reports/ufrn_revisao.md`. PDFs processados um por vez e apagados.

A publicação foi aplicada pelo script auditável `tools/pdf-ingest/publish_ufrn.py --confirm`, que registra a decisão em `license_notes`. A licença continua registrada como incerta.

## FGV (Vestibular Unificado)

- Portal oficial: `https://vestibular.fgv.br/`
- Página de provas e gabaritos: `https://vestibular.fgv.br/provas-gabaritos`
- `robots.txt` lido em `https://vestibular.fgv.br/robots.txt`: não bloqueia as páginas de provas/gabaritos nem os arquivos em `/sites/default/files`.
- Termos de reuso: **não localizei** autorização explícita; o rodapé do site informa “© 2026 FGV. Todos os direitos reservados.”
- Política de privacidade/termos gerais: não foi encontrada página específica sobre reprodução ou redistribuição das provas.

### Conclusão FGV

**INCERTO.** Os cadernos e gabaritos são públicos, mas não há termo oficial de reuso. A ingestão foi **local** e a publicação foi **autorizada explicitamente** pelo responsável em 2026-12-06, que assumiu a responsabilidade pelo uso: `publish = 1`, `license_status = 'incerto'`, `review_status = 'revisar'` (revisão pendente por decisão do responsável).

Estado em 2026-12-06: **720 questões em 12 edições**, todas com `source = 'fgv'`, `publish = 1`, `license_status = 'incerto'` e `review_status = 'revisar'`. São **717 com gabarito oficial**, **3 anuladas** (2027.1, questão 10; 2026.2, questões 19 e 53) e **78 com imagem**.

- Edições importadas: **2027.1, 2026.2, 2026.1, 2025.2, 2025.1, 2024.2, 2024.1, 2023.2, 2023.1, 2022.2, 2022.1 e 2021.1**, com 60 questões cada.
- **2026.1** usa gabarito oficial **preliminar**; a banca não publicou versão definitiva (confirmado pelo responsável em 2026-12-07). **2025.1** é escaneada e foi transcrita com OCR local e conferência visual. As edições **2021.1 a 2024.1** usam layouts antigos sem numeração de questões e fórmulas/frações podem perder parte da estrutura.
- **2023.1** também cobre Direito e Administração Pública: o ZIP desse processo contém os mesmos cadernos objetivos, com SHA-256 idêntico, e não foi duplicado.
- **2019.1** e **2024.1 Período 3** não têm prova objetiva completa no pacote oficial (apenas materiais discursivos e gabaritos) e ficaram fora do escopo.
- Apenas uma versão de cada edição foi importada para não duplicar as versões em outras ordens. Os PDFs, ZIPs e gabaritos foram apagados após o processamento. Cobertura em `docs/FONTES_fgv.md` e `reports/fgv_cobertura.md`.

A publicação foi aplicada pelo script auditável `tools/pdf-ingest/publish_fgv.py --confirm`, que registra a decisão em `license_notes`. A licença continua registrada como incerta e a revisão permanece pendente (`review_status = 'revisar'`).

## Unicamp (Comvest)

- Site oficial: `https://www.comvest.unicamp.br/`.
- Acervo de anos anteriores: `https://www.comvest.unicamp.br/vestibulares-anteriores/` (índice 2026→1987, com páginas por ano).
- `robots.txt` lido em `https://www.comvest.unicamp.br/robots.txt`: **`User-agent: *` / `Disallow: /`**.
- Política de Privacidade da Unicamp lida em `https://privacidade.dados.unicamp.br/politica-de-privacidade/`: trata de dados pessoais ("princípios e diretrizes gerais, aplicáveis à proteção dos dados e à privacidade das informações tratadas pela Unicamp"). **Não encontrei termos sobre reprodução/redistribuição de provas.**
- O espelho Brasil Escola foi usado porque o portal oficial bloqueia crawling; o
  `robots.txt` do espelho permite o acesso. Os pacotes de 2021–2027 foram baixados
  apenas para `data/tmp/unicamp/` e não são versionados.

### Conclusão Unicamp

**BLOQUEADA no portal oficial** (o `robots.txt` da Comvest desautoriza todo o site)
e **INCERTO** quanto ao reuso. Nenhum PDF foi baixado de `comvest.unicamp.br`.
A 1ª fase foi obtida do espelho Brasil Escola e **publicada em 2026-12-09 por
autorização explícita do responsável**, que assumiu a responsabilidade pelo uso:
`publish = 1`, `license_status = 'incerto'` e `review_status = 'revisar'`.

Estado em 2026-12-09: **504 questões em 7 provas** (2021–2027), **2.016
alternativas**, **502 com gabarito oficial**, **2 anuladas** (2022 q42 e 2025
q53), **178 questões com imagem**, **266 assets** e **25 contextos
compartilhados**. A publicação foi registrada pelo script auditável
`tools/pdf-ingest/publish_unicamp.py --confirm`, que grava a decisão em
`license_notes`. A 2ª fase (discursiva) não foi importada.

## Unesp (Vunesp)

- `https://www.vunesp.com.br/` retornou **HTTP 403** na leitura automatizada.
- `https://www.vunesp.com.br/robots.txt` retornou **HTTP 403**.
- `https://www2.vunesp.com.br/robots.txt` retornou **timeout**.
- Registro consolidado em [`FONTES_nao_publicadas.md`](FONTES_nao_publicadas.md).

### Conclusão Unesp

**BLOQUEADA para ingestão automatizada** por impedimento técnico da própria banca. Sem `robots.txt` e sem termos lidos, não há autorização documentada: reuso **INCERTO**. Nenhum PDF foi baixado e nenhuma instituição foi criada.

## UERJ

- `https://www.uerj.br/robots.txt` permite (`Disallow:` vazio), mas a página `https://www.uerj.br/vestibular/` aponta para o portal que realmente publica as provas: `https://www.vestibular.uerj.br/`.
- `https://www.vestibular.uerj.br/robots.txt`: **`User-agent: *` / `Disallow: /`**.
- Registro consolidado em [`FONTES_nao_publicadas.md`](FONTES_nao_publicadas.md).

### Conclusão UERJ

**BLOQUEADA para ingestão automatizada** no domínio que hospeda provas/gabaritos. Reuso **INCERTO** (sem termos de autorização lidos). Nenhum PDF foi baixado e nenhuma instituição foi criada.

Levantamento de fontes terceiras em 2026-12-09: existe um espelho não licenciado
(`jnsadailton/mapeamento-questoes-uerj`, PDFs de 2016–2027, sem `LICENSE`) e nenhuma
fonte com licença aberta. Sem licença, o espelho não concede redistribuição.
Detalhes em [`FONTES_nao_publicadas.md`](FONTES_nao_publicadas.md).

## UFRGS, UFMG, UFPR e Albert Einstein (V0)

Tentativas reais documentadas em [`FONTES_nao_publicadas.md`](FONTES_nao_publicadas.md): UFRGS (erro de transporte), UFMG (403 / timeout), UFPR (404 em ambos os domínios) e Einstein (timeout / 403). Não foi possível ler `robots.txt` nem termos de reuso.

### Conclusão

**BLOQUEADO/INDISPONÍVEL para ingestão automatizada** e reuso **INCERTO**. Nenhum PDF foi baixado e nenhuma instituição foi criada para essas bancas. `robots.txt` ausente (UFPR) não é autorização de reuso. Para prosseguir, seria necessário termo oficial lido ou arquivos fornecidos pelo usuário.
