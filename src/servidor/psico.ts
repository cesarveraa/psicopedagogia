import { mkdirSync } from 'node:fs';
import { dirname } from 'node:path';
import { crearApi, type Responder } from '../nucleo/api';
import { sembrarContenidos, sembrarEjemplos } from '../nucleo/sembrar';
import { abrirBase, azar, cifrar, coincide, huella } from './nodo';

/** La API de este servidor. Al armar la página de demostración usa una base en memoria, con los contenidos de ejemplo. */
async function preparar(): Promise<Responder> {
  const { BASE_DATOS = 'datos/psicopedagogia.db', EJEMPLOS, ADMIN_CORREO, ADMIN_CLAVE } = process.env;
  const archivo = __DEMO__ ? ':memory:' : BASE_DATOS;
  if (archivo !== ':memory:') mkdirSync(dirname(archivo), { recursive: true });
  const base = abrirBase(archivo);
  sembrarContenidos(base);
  if (EJEMPLOS === '1' || (__DEMO__ && !EJEMPLOS)) await sembrarEjemplos(base, Date.now(), cifrar);
  if (ADMIN_CORREO && ADMIN_CLAVE && !base.uno("SELECT 1 FROM cuentas WHERE rol = 'admin'")) {
    if (ADMIN_CLAVE.length < 8) throw new Error('ADMIN_CLAVE necesita al menos 8 caracteres.');
    base.hacer("INSERT INTO cuentas (nombre, correo, clave, rol, creada) VALUES ('Administración', ?, ?, 'admin', ?)", ADMIN_CORREO.trim().toLowerCase(), await cifrar(ADMIN_CLAVE), Date.now());
  }
  return crearApi({ base, ahora: Date.now, cifrar, coincide, azar, huella });
}

let lista: Promise<Responder> | undefined;
export const responder: Responder = async (p) => (await (lista ??= preparar()))(p);

/** Para las páginas: pide algo público y, si no existe, devuelve `undefined`. */
export async function traer<T>(ruta: string, llave?: string): Promise<T | undefined> {
  const r = await responder({ metodo: 'GET', ruta: `/publico${ruta}`, llave });
  if (r.estado >= 500) throw new Error('No se pudo leer la base de datos.');
  return r.estado === 200 ? r.cuerpo as T : undefined;
}
export const GALLETA = 'psp';
