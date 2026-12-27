import type { ComponentChildren, TargetedSubmitEvent } from 'preact';
import { useEffect, useState } from 'preact/hooks';
import type { Yo } from '../nucleo/api';
import { MATERIAS } from '../datos/carrera';
import { NOTICIAS } from '../datos/noticias';
import { entrar, ir, pedir } from '../lib/pedir';

/** Lo que ya vino en la página. En la demostración se vuelve a leer, por si se cambió algo desde el panel. */
export function useDatos<T>(ruta: string, inicial: T): T {
  const [datos, poner] = useState(inicial);
  useEffect(() => { if (__DEMO__) pedir<T>('GET', `/publico${ruta}`).then(poner, () => {}); }, [ruta]);
  return datos;
}
/** `undefined` mientras se averigua; `null` si no hay sesión. */
export function useYo() {
  const [yo, poner] = useState<Yo | null | undefined>(undefined);
  useEffect(() => { pedir<{ yo: Yo | null }>('GET', '/yo').then((r) => poner(r.yo), () => poner(null)); }, []);
  return [yo, poner] as const;
}
/** Hace algo y muestra el error si falla. */
export function useHacer() {
  const [ocupado, ocupar] = useState(false), [error, avisar] = useState('');
  const hacer = async (tarea: () => Promise<unknown>) => {
    ocupar(true); avisar('');
    try { await tarea(); return true; } catch (e) { avisar((e as Error).message); return false; } finally { ocupar(false); }
  };
  return { hacer, ocupado, error, avisar };
}

// En la demostración, lo que se crea en el panel no tiene página propia: se lee en una común.
const DE_FABRICA = __DEMO__ ? new Set([...NOTICIAS.map((n) => n.slug), ...MATERIAS.map((m) => m.slug)]) : undefined;
export const aNoticia = (slug: string) => ir(!DE_FABRICA || DE_FABRICA.has(slug) ? `/noticias/${slug}` : `/leer?noticia=${slug}`);
export const aMateria = (slug: string) => ir(!DE_FABRICA || DE_FABRICA.has(slug) ? `/materias/${slug}` : `/leer?materia=${slug}`);

export function Foto({ id, alt = '', ...resto }: { id: number; alt?: string; class?: string }) {
  const [src, poner] = useState(__DEMO__ ? '' : ir(`/api/fotos/${id}`));
  useEffect(() => {
    if (__DEMO__) pedir<{ datos: string }>('GET', `/fotos/${id}`).then((f) => poner(f.datos), () => {});
    else poner(ir(`/api/fotos/${id}`));
  }, [id]);
  return src ? <img src={src} alt={alt} loading="lazy" {...resto} /> : null;
}

export const Error_ = ({ children }: { children: ComponentChildren }) => <p class="error" role="alert">{children}</p>;
export const Pulpi = ({ children }: { children: ComponentChildren }) => (
  <div class="dice"><img src={ir('/pulpi.webp')} alt="" width="120" height="108" /><div class="globo" role="status">{children}</div></div>
);

const PRUEBAS = [['Estudiante', 'ana@example.com'], ['Quien atiende', 'teresa@example.com'], ['Administración', 'admin@example.com']];

export function Entrar({ alEntrar, titulo = 'Entra a tu cuenta' }: { alEntrar: (yo: Yo) => void; titulo?: string }) {
  const [nueva, cambiar] = useState(false);
  const { hacer, ocupado, error, avisar } = useHacer();
  const enviar = (e: TargetedSubmitEvent<HTMLFormElement>) => {
    e.preventDefault();
    const datos = Object.fromEntries(new FormData(e.currentTarget));
    hacer(async () => alEntrar(await entrar(nueva ? '/cuentas' : '/sesion', datos)));
  };
  return (
    <div class="entrar">
      <h2>{nueva ? 'Crea tu cuenta' : titulo}</h2>
      <form onSubmit={enviar} class="campos">
        {nueva && <label>Nombre<input name="nombre" autocomplete="name" required minLength={2} maxLength={60} /></label>}
        <label>Correo<input name="correo" type="email" autocomplete="email" required /></label>
        <label>Contraseña<input name="clave" type="password" autocomplete={nueva ? 'new-password' : 'current-password'} required minLength={nueva ? 8 : undefined} />{nueva && <small>Al menos 8 caracteres.</small>}</label>
        {error && <Error_>{error}</Error_>}
        <button class="boton" disabled={ocupado}>{nueva ? 'Crear cuenta' : 'Entrar'}</button>
      </form>
      <button type="button" class="texto" onClick={() => { cambiar(!nueva); avisar(''); }}>{nueva ? 'Ya tengo cuenta' : 'No tengo cuenta, quiero crear una'}</button>
      {!nueva && !__DEMO__ && <p class="chico">¿Olvidaste tu contraseña? Pide una nueva a la administración.</p>}
      {__DEMO__ && (
        <div class="pruebas"><p><strong>Es una demostración.</strong> Entra con una de estas cuentas inventadas. Todo queda en tu navegador.</p>
          <div class="acciones">{PRUEBAS.map(([t, correo]) => <button type="button" class="boton claro" disabled={ocupado} onClick={() => hacer(async () => alEntrar(await entrar('/sesion', { correo, clave: 'pulpi-2024' })))}>{t}</button>)}</div>
        </div>
      )}
    </div>
  );
}

const DIA = new Intl.DateTimeFormat('es', { weekday: 'long', day: 'numeric', month: 'long', timeZone: 'UTC' });
export const diaLargo = (f: string) => DIA.format(new Date(`${f}T12:00:00Z`)).replace(',', '');
export const cuando = (ms: number) => new Date(ms).toLocaleString('es-BO', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit', timeZone: 'America/La_Paz' });
export const cuantos = (n: number, uno: string, varios: string) => `${n} ${n === 1 ? uno : varios}`;
