import { defineMiddleware } from 'astro:middleware';

export const onRequest = defineMiddleware(async (_, seguir) => {
  const r = await seguir();
  r.headers.set('x-content-type-options', 'nosniff');
  r.headers.set('x-frame-options', 'DENY');
  r.headers.set('referrer-policy', 'strict-origin-when-cross-origin');
  return r;
});
