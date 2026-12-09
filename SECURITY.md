# Política de segurança

## Versões suportadas

A branch `main` é a única versão mantida. Correções de segurança são aplicadas
diretamente nela.

## Como reportar

Não abra uma issue pública para vulnerabilidades. Use o recurso **Security
Advisories** do GitHub:

<https://github.com/Thg1337/API-VESTIBULAR/security/advisories/new>

Inclua, se possível:

- versão ou commit afetado;
- passos para reproduzir;
- impacto esperado;
- sugestão de correção, se houver.

## Escopo

O projeto é uma API somente leitura e um acervo estático. Os pontos mais
sensíveis são:

- exposição de credenciais em `.env`, logs ou histórico do Git;
- dependências vulneráveis;
- path traversal ou leitura indevida de arquivos no servidor;
- abuso do rate limit;
- conteúdo malicioso injetado em enunciados ou imagens.

## Boas práticas no repositório

- Nunca versione `.env`, tokens, cookies ou chaves.
- Rode `pnpm audit` antes de adicionar ou atualizar dependências.
- Relate qualquer dado pessoal ou conteúdo impróprio encontrado no acervo.
