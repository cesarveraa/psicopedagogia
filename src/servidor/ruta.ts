import type { APIRoute } from 'astro';
import { GALLETA, responder } from './psico';

const MAXIMO = 1_000_000;

export const ALL: APIRoute = async ({ request, params, cookies, clientAddress }) => {
  const url = new URL(request.url), metodo = request.method;
  const json = (estado: number, cuerpo: unknown) => new Response(JSON.stringify(cuerpo), { status: estado, headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' } });
  let cuerpo: unknown;
  if (metodo !== 'GET' && metodo !== 'HEAD') {
    // Otra página no puede mandar órdenes con la sesión de quien la visita.
    const origen = request.headers.get('origin');
    if ((origen && (!URL.canParse(origen) || new URL(origen).host !== (request.headers.get('host') ?? url.host))) || !request.headers.get('content-type')?.startsWith('application/json')) return json(403, { error: 'Pedido rechazado.' });
    if (Number(request.headers.get('content-length')) > MAXIMO) return json(413, { error: 'Eso pesa demasiado.' });
    const crudo = await request.text();
    if (crudo.length > MAXIMO) return json(413, { error: 'Eso pesa demasiado.' });
    try { cuerpo = crudo ? JSON.parse(crudo) : {}; } catch { return json(400, { error: 'El pedido no se entiende.' }); }
  }
  // Detrás de un intermediario propio (Caddy, Nginx, un túnel) la dirección real viene al final de esta cabecera.
  const ip = (process.env.INTERMEDIOS === '1' && request.headers.get('x-forwarded-for')?.split(',').at(-1)?.trim()) || clientAddress;
  const r = await responder({ metodo: metodo === 'HEAD' ? 'GET' : metodo, ruta: `/${params.ruta ?? ''}`, cuerpo, llave: cookies.get(GALLETA)?.value, ip });
  if (r.llave) cookies.set(GALLETA, r.llave, { path: '/', httpOnly: true, sameSite: 'lax', secure: process.env.HTTPS === '1', maxAge: 30 * 86400 });
  else if (r.llave === '') cookies.delete(GALLETA, { path: '/' });

  if (r.estado === 200 && params.ruta?.startsWith('fotos/')) {
    const { datos, privada } = r.cuerpo as { datos: string; privada: boolean }, [tipo, base64] = datos.slice(5).split(';base64,');
    return new Response(Buffer.from(base64, 'base64'), { headers: { 'content-type': tipo, 'x-content-type-options': 'nosniff', 'cache-control': privada ? 'private, no-store' : 'public, max-age=86400' } });
  }
  return json(r.estado, r.cuerpo);
};
