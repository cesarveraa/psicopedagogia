import type { Yo } from '../nucleo/api';

const BASE = import.meta.env.BASE_URL.replace(/\/$/, '');
/** Dirección dentro de la página, también cuando vive en una subcarpeta. En GitHub Pages lleva la barra final, para no pasar por una redirección. */
export const ir = (ruta: string) => `${BASE}${__DEMO__ && BASE ? ruta.replace(/^(\/[^.?#]*[^/.?#])(?=[?#]|$)/, '$1/') : ruta}` || '/';

export class ErrorApi extends Error { estado: number; constructor(estado: number, mensaje: string) { super(mensaje); this.estado = estado; } }

export async function pedir<T>(metodo: string, ruta: string, cuerpo?: unknown): Promise<T> {
  let estado: number, salida: unknown;
  if (__DEMO__) {
    const { responderAqui } = await import('./local');
    ({ estado, cuerpo: salida } = await responderAqui(metodo, ruta, cuerpo));
  } else {
    let r: Response;
    try {
      r = await fetch(ir(`/api${ruta}`), { method: metodo, ...(metodo !== 'GET' && { headers: { 'content-type': 'application/json' }, body: JSON.stringify(cuerpo ?? {}) }) });
    } catch { throw new ErrorApi(0, 'No hay conexión. Revisa tu internet y prueba otra vez.'); }
    estado = r.status;
    salida = await r.json().catch(() => ({ error: 'El servidor no respondió bien. Prueba otra vez.' }));
  }
  if (estado >= 400) {
    if (estado === 401) recordar(null);
    throw new ErrorApi(estado, (salida as { error: string }).error);
  }
  return salida as T;
}

/** Lo justo para que el menú salude sin preguntarle al servidor en cada página. No da ningún permiso. */
export function recordar(yo: Yo | null) {
  try { if (yo) localStorage.setItem('psp-yo', JSON.stringify({ nombre: yo.nombre.split(' ')[0], rol: yo.rol })); else localStorage.removeItem('psp-yo'); } catch { /* en privado: el menú dice «Entrar» */ }
  dispatchEvent(new Event('psp-yo'));
}
export async function entrar(ruta: '/sesion' | '/cuentas', datos: unknown) {
  const { yo } = await pedir<{ yo: Yo }>('POST', ruta, datos);
  recordar(yo);
  return yo;
}
export async function salir() { await pedir('DELETE', '/sesion'); recordar(null); }

/** Achica la foto y la deja en JPG. De paso se van los datos escondidos, como el lugar donde se tomó. */
export async function achicar(archivo: File, lado = 1100): Promise<string> {
  let img: ImageBitmap;
  try { img = await createImageBitmap(archivo); } catch { throw new Error('No se pudo abrir esa imagen.'); }
  const f = Math.min(1, lado / Math.max(img.width, img.height));
  const lienzo = Object.assign(document.createElement('canvas'), { width: Math.max(1, Math.round(img.width * f)), height: Math.max(1, Math.round(img.height * f)) });
  const c = lienzo.getContext('2d')!;
  c.fillStyle = '#fff'; c.fillRect(0, 0, lienzo.width, lienzo.height); c.drawImage(img, 0, 0, lienzo.width, lienzo.height);
  for (const calidad of [.82, .65, .45]) { const d = lienzo.toDataURL('image/jpeg', calidad); if (d.length < 600_000) return d; }
  return lado > 500 ? achicar(archivo, lado * .7) : lienzo.toDataURL('image/jpeg', .4);
}
