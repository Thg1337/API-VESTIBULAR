# Pull request

## O que mudou

<!-- Descreva o problema e a solução em poucas linhas. -->

## Tipo de mudança

- [ ] Correção de bug
- [ ] Nova funcionalidade
- [ ] Documentação
- [ ] Dados / acervo
- [ ] Infraestrutura / CI

## Validação

- [ ] `pnpm typecheck`
- [ ] `pnpm lint`
- [ ] `pnpm test`
- [ ] `pnpm audit:assets` (quando houver mudança em `data/assets` ou no banco)
- [ ] `pnpm export:static` (quando houver mudança no export)

## Dados

- [ ] Nenhum ID, numeração, enunciado, alternativa ou gabarito oficial foi alterado sem fonte.
- [ ] Se `data/enem.db` mudou: backup feito, `PRAGMA integrity_check = ok` e contagens conferidas.
- [ ] Nenhum PDF, cache, relatório gerado, credencial ou ferramenta local de coleta foi incluído.

## Observações

<!-- Links de fontes oficiais, pendências ou decisões que precisam de revisão. -->
