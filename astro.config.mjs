// @ts-check
import { defineConfig } from 'astro/config';
import sitemap from '@astrojs/sitemap';

// Site 100% estático: pode ser hospedado de graça no Cloudflare Pages,
// GitHub Pages ou Netlify.
// IMPORTANTE: troque `site` pelo domínio definitivo antes de publicar —
// os links de compartilhamento (WhatsApp, Facebook…) e o sitemap usam este endereço.
export default defineConfig({
  site: 'https://arquivo-de-maria.emmanuelf988.workers.dev',
  trailingSlash: 'ignore',
  integrations: [
    sitemap({
      // não lista os arquivos de imagem e texto gerados para download/compartilhamento
      filter: (pagina) => !pagina.includes('/og/') && !pagina.includes('/dados/') && !pagina.endsWith('.md'),
    }),
  ],
});
