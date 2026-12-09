# Bancas não publicadas

Este documento resume as bancas avaliadas que **não** fazem parte do acervo
público. A regra do projeto é usar apenas fontes oficiais, respeitar `robots.txt`
e não publicar dados cuja licença de redistribuição seja incerta.

| Banca | Portal oficial | `robots.txt` | Situação | Dados publicados |
|---|---|---|---|---|
| Unicamp/Comvest | `https://www.comvest.unicamp.br/` | `Disallow: /` | Incorporada localmente via espelho, `publish = 0` | Nenhum |
| UERJ/DEPSEA | `https://www.vestibular.uerj.br/` | `Disallow: /` | Bloqueada no portal que hospeda as provas | Nenhum |
| Unesp/Vunesp | `https://www.vunesp.com.br/` | 403/timeout | Inacessível para leitura automatizada | Nenhum |
| UFRGS | `https://www.ufrgs.br/` | erro de transporte | Não avaliada | Nenhum |
| UFMG | `https://www.ufmg.br/` | 403/timeout | Não avaliada | Nenhum |
| UFPR | `https://www.ufpr.br/` | 404 | Não avaliada | Nenhum |
| Albert Einstein | `https://www.einstein.br/` | 403/timeout | Não avaliada | Nenhum |

## Por que não publicamos

- **Unicamp:** o portal da Comvest desautoriza crawling em todo o site. Nenhum PDF
  foi baixado do domínio oficial; a 1ª fase 2021–2027 veio do espelho Brasil
  Escola e foi incorporada localmente com `publish = 0`. Nada é publicado.
- **UERJ:** o domínio institucional permite crawling, mas o portal que publica as
  provas (`www.vestibular.uerj.br`) desautoriza tudo. Nenhum PDF foi baixado.
- **Unesp:** o portal retorna 403 ou timeout; sem `robots.txt` e sem termos
  legíveis, não há autorização documentada.
- **Demais bancas:** não foi possível ler `robots.txt` nem termos de uso. A
  ausência de `robots.txt` não equivale a autorização de reuso.

## Fontes terceiras

Espelhos e datasets de terceiros foram pesquisados, mas nenhum apresentou licença
aberta explícita que permitisse redistribuição. Material sem `LICENSE` continua
protegido por direitos autorais e não foi incorporado ao acervo.

## Como retomar

Para incluir uma dessas bancas será necessário pelo menos um destes caminhos:

1. termo oficial de reuso ou autorização da banca;
2. arquivos fornecidos pelo responsável, com procedência documentada;
3. fonte oficial em outro domínio cujo `robots.txt` permita o acesso e que
   publique a mesma prova.

Sem isso, a banca permanece como pendência — nunca como dado inferido.
