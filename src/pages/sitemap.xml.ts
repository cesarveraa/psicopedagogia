import type { APIRoute } from 'astro';
import type { Carrera, Noticia } from '../nucleo/api';
import { traer } from '../servidor/psico';
import { enSitio } from '../servidor/sitio';

export const GET: APIRoute = async (a) => {
  const noticias = (await traer<Noticia[]>('/noticias'))!, { materias } = (await traer<Carrera>('/carrera'))!;
  const rutas = ['/', '/carrera', '/posgrado', '/nosotros', '/sce', '/zona', '/iglesia', '/semillas', '/horarios', '/citas', '/noticias', '/psicopedia', '/tienda', ...noticias.map((n) => `/noticias/${n.slug}`), ...materias.map((m) => `/materias/${m.slug}`)];
  return new Response(`<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">${rutas.map((r) => `<url><loc>${enSitio(a, r)}</loc></url>`).join('')}</urlset>`, { headers: { 'content-type': 'application/xml; charset=utf-8' } });
};
