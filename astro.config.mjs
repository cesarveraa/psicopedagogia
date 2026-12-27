import node from '@astrojs/node';
import preact from '@astrojs/preact';
import { defineConfig } from 'astro/config';

// Con MODO=demo, y también en Vercel, sale una página estática con la API dentro del navegador.
const { MODO, SITE_URL, BASE_PATH = '/', VERCEL, VERCEL_PROJECT_PRODUCTION_URL: vercel } = process.env;
const demo = MODO === 'demo' || Boolean(VERCEL);

export default defineConfig({
  site: SITE_URL ?? (vercel ? `https://${vercel}` : 'http://localhost:4321'),
  base: BASE_PATH,
  trailingSlash: 'never',
  output: demo ? 'static' : 'server',
  ...(!demo && { adapter: node({ mode: 'standalone' }) }),
  // GitHub Pages necesita carpetas; Vercel y el servidor, archivos sueltos.
  build: { format: demo && BASE_PATH !== '/' ? 'directory' : 'file' },
  vite: { define: { __DEMO__: JSON.stringify(demo) } },
  integrations: [preact(), !demo && {
    name: 'api',
    hooks: { 'astro:config:setup': ({ injectRoute }) => injectRoute({ pattern: '/api/[...ruta]', entrypoint: './src/servidor/ruta.ts', prerender: false }) },
  }],
});
