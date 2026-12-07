# Preenchimento de disciplina e tópico

Gerado em: 2026-12-07T14:43:45.419Z
Mapping: data/classifications.json
Modo: aplicação

Nenhuma entrada de classificação foi fornecida; o banco não foi alterado.

## Resultado

| métrica | valor |
|---|---:|
| entradas no mapping | 0 |
| entradas válidas | 0 |
| chaves únicas | 0 |
| duplicadas idênticas | 0 |
| chaves ambíguas | 0 |
| entradas inválidas | 0 |
| questões encontradas | 0 |
| sem prova correspondente | 0 |
| sem questão correspondente | 0 |
| subject preenchido | 0 |
| topic preenchido | 0 |
| subject preservado | 0 |
| topic preservado | 0 |

Campos já preenchidos nunca são sobrescritos. Entradas sem correspondência
inequívoca (prova/questão ausente, idioma diferente ou chave duplicada com
valores conflitantes) são ignoradas e contadas acima.

## Cobertura antes

| fonte | questões | com subject | com topic |
|---|---:|---:|---:|
| enem.dev | 2741 | 0 | 0 |
| fgv | 720 | 0 | 0 |
| fuvest | 2916 | 0 | 0 |
| inep | 544 | 0 | 0 |
| ufrn | 312 | 0 | 0 |

## Cobertura depois

| fonte | questões | com subject | com topic |
|---|---:|---:|---:|
| enem.dev | 2741 | 0 | 0 |
| fgv | 720 | 0 | 0 |
| fuvest | 2916 | 0 | 0 |
| inep | 544 | 0 | 0 |
| ufrn | 312 | 0 | 0 |

## Por fonte

| fonte | encontradas | subject + | topic + | subject preservado | topic preservado | sem prova | sem questão | ambíguas |
|---|---:|---:|---:|---:|---:|---:|---:|---:|
| enem.dev | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 |
| fgv | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 |
| fuvest | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 |
| inep | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 |
| ufrn | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 |

## Observação

Este mecanismo não cria classificações. O mapping deve conter apenas
disciplina/tópico sustentados por uma fonte oficial e uma chave inequívoca
(fonte, ano, dia, número e idioma). O arquivo
`data/classifications.json` está vazio porque as fontes atuais não publicam
esses campos por questão; consulte `docs/CLASSIFICACOES.md`.
