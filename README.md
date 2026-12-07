# Arquivo de Maria

Catálogo das aparições marianas: história, imagens, mensagem e situação oficial na Igreja.
*Ad Iesum per Mariam.*

Site estático feito com [Astro](https://astro.build). Não tem banco de dados nem servidor:
hospedagem gratuita, rápido em qualquer celular e quase sem manutenção.

## Rodar no computador

```bash
npm install
npm run dev        # http://localhost:4321
npm run build      # gera o site final na pasta dist/
```

## Adicionar uma aparição

1. Busque uma imagem livre no Wikimedia Commons e baixe-a já com o crédito registrado:
   ```bash
   node scripts/commons.mjs buscar "Lourdes apparition painting"
   node scripts/commons.mjs baixar lourdes="Virgilio Tojetti 1877 Our Lady of Lourdes.jpg"
   ```
   Isso salva `public/images/<slug>.jpg` e atualiza `src/data/credits.json`.
2. (Imagem de outra origem? Coloque-a em `public/images/<slug>.jpg` e registre o crédito em `src/data/credits.json` à mão.)
3. Crie `src/content/aparicoes/<slug>.md` copiando um artigo existente. Os campos do topo
   (`titulo`, `pais`, `ano`, `status`, `situacao`, `cristo`, `fontes`…) são validados no build:
   se faltar algo, o `npm run build` avisa.

`status` aceita: `aprovada`, `permitida`, `nao-analisada`, `nao-reconhecida`.

Cada artigo gera automaticamente:
- a página `/aparicoes/<slug>`;
- o card no catálogo, com busca, filtro de país, ano e situação;
- o download em PDF (botão que abre a impressão com layout próprio para papel A4);
- o download em texto: `/aparicoes/<slug>.md`.

## Publicar de graça

**Cloudflare Pages** (recomendado: banda ilimitada): conecte o repositório do GitHub,
comando de build `npm run build`, pasta de saída `dist`. Depois ajuste `site` em `astro.config.mjs`
para o domínio final.

Também funciona no GitHub Pages ou no Netlify, com as mesmas configurações.

## API pública

Só as rotas `/api/*` executam código (um Cloudflare Worker em `worker/index.ts`); o resto é estático.
O build gera `dist/dados/aparicoes.json`, que o Worker lê para filtrar e paginar.

- `GET /api/v1/aparicoes?q=&pais=&situacao=&tipo=&ano_de=&ano_ate=&ordem=&pagina=&por_pagina=`
- `GET /api/v1/aparicoes/{id}`
- `GET /api/v1/paises` · `GET /api/v1/situacoes`

Documentação para o público em `/api-docs/`. Para testar localmente com o Worker:

```bash
npm run build && npx wrangler dev
```
