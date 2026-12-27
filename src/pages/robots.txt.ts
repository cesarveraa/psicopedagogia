import type { APIRoute } from 'astro';
import { enSitio } from '../servidor/sitio';

export const GET: APIRoute = (a) => new Response(`User-agent: *\nDisallow: ${import.meta.env.BASE_URL.replace(/\/$/, '')}/api/\nSitemap: ${enSitio(a, '/sitemap.xml')}\n`);
