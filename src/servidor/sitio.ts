import type { AstroGlobal, APIContext } from 'astro';

/** El origen de la página: SITE_URL si está, o el dominio con el que la visitan. */
export const sitio = (a: AstroGlobal | APIContext) => (__DEMO__ ? a.site! : new URL(process.env.SITE_URL ?? a.url.origin));
export const enSitio = (a: AstroGlobal | APIContext, ruta: string) => new URL(`${import.meta.env.BASE_URL.replace(/\/$/, '')}${ruta}`, sitio(a)).href;
