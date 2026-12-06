# Fontes oficiais - Unesp/Vunesp (V0, sem downloads)

Tentativas reais de leitura (nenhum PDF baixado):

- `https://www.vunesp.com.br/` -> HTTP **403** ao tentar ler o portal oficial.
- `https://www.vunesp.com.br/robots.txt` -> HTTP **403**.
- `https://www2.vunesp.com.br/robots.txt` -> **timeout** na conexao.
- `https://www.comvest.unicamp.br/` (banca anterior) -> `robots.txt` com `Disallow: /`, tambem sem download.

## Situacao

Nao foi possivel ler o `robots.txt` nem os termos de uso da Vunesp por bloqueio tecnico da propia banca (403/timeout). Sem essa leitura, a regra do adendo impede qualquer download automatico: nao ha autorizacao documentada e nao se pode afirmar que o crawling e permitido. Nenhuma instituicao, prova ou questao da Unesp foi criada no banco.

Para prosseguir seria necessario: (1) o usuario fornecer os PDFs e termos oficiais obtidos por meio proprio, ou (2) uma fonte oficial em outro dominio cujo `robots.txt` permita acesso e que publique as mesmas provas. Nenhuma das duas coisas foi feita ate aqui.
