import sitemap from '@astrojs/sitemap';
import { defineConfig } from 'astro/config';

// Vercel entrega su dominio de producción al compilar. Con dominio propio, basta definir SITE_URL.
const { SITE_URL, VERCEL_PROJECT_PRODUCTION_URL: vercel } = process.env;

export default defineConfig({
  site: SITE_URL ?? (vercel ? `https://${vercel}` : 'https://psicopedagogia.vercel.app'),
  trailingSlash: 'never',
  build: { format: 'file' },
  integrations: [sitemap()],
});
