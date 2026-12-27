/** La demostración: la misma API del servidor, con SQLite dentro del navegador. Todo queda en este aparato. */
import initSqlJs from 'sql.js';
import wasm from 'sql.js/dist/sql-wasm.wasm?url';
import { crearApi, type Responder, type Respuesta } from '../nucleo/api';
import type { Base, Valor } from '../nucleo/base';
import { ESQUEMA } from '../nucleo/esquema';
import { sembrarContenidos, sembrarEjemplos } from '../nucleo/sembrar';

const VERSION = 1, LLAVE = 'psp-llave';
const b64 = (d: Uint8Array) => btoa(String.fromCharCode(...d));
const deB64 = (t: string) => Uint8Array.from(atob(t), (c) => c.charCodeAt(0));

async function derivar(clave: string, sal: Uint8Array<ArrayBuffer>) {
  const k = await crypto.subtle.importKey('raw', new TextEncoder().encode(clave), 'PBKDF2', false, ['deriveBits']);
  return new Uint8Array(await crypto.subtle.deriveBits({ name: 'PBKDF2', hash: 'SHA-256', salt: sal, iterations: 100_000 }, k, 256));
}
const azar = () => b64(crypto.getRandomValues(new Uint8Array(24))).replace(/\+/g, '-').replace(/\//g, '_');
const cifrar = async (clave: string) => { const sal = crypto.getRandomValues(new Uint8Array(16)); return `${b64(sal)}.${b64(await derivar(clave, sal))}`; };
const coincide = async (clave: string, guardada: string) => { const [sal, h] = guardada.split('.'); return b64(await derivar(clave, deB64(sal))) === h; };
const huella = async (t: string) => b64(new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(t))));

// La base entera se guarda en IndexedDB después de cada cambio.
const almacen = <T>(modo: IDBTransactionMode, hacer: (s: IDBObjectStore) => IDBRequest<T>) => new Promise<T>((bien, mal) => {
  const abrir = indexedDB.open('psicopedagogia', 1);
  abrir.onupgradeneeded = () => abrir.result.createObjectStore('base');
  abrir.onerror = () => mal(abrir.error);
  abrir.onsuccess = () => {
    const r = hacer(abrir.result.transaction('base', modo).objectStore('base'));
    r.onsuccess = () => { bien(r.result); abrir.result.close(); };
    r.onerror = () => { mal(r.error); abrir.result.close(); };
  };
});

let guardar = async () => {};
async function preparar(): Promise<Responder> {
  const SQL = await initSqlJs({ locateFile: () => wasm });
  const previa = await almacen<{ version: number; datos: Uint8Array } | undefined>('readonly', (s) => s.get('todo')).catch(() => undefined);
  const db = new SQL.Database(previa?.version === VERSION ? previa.datos : undefined);
  const leer = <T>(sql: string, v: Valor[]): T[] => {
    const p = db.prepare(sql);
    try { p.bind(v); const filas: T[] = []; while (p.step()) filas.push(p.getAsObject()); return filas; } finally { p.free(); }
  };
  const base: Base = {
    todos: (sql, ...v) => leer(sql, v),
    uno: (sql, ...v) => leer<never>(sql, v)[0],
    hacer: (sql, ...v) => { db.run(sql, v); return { cambios: db.getRowsModified(), id: leer<{ id: number }>('SELECT last_insert_rowid() id', [])[0].id }; },
    correr: (sql) => { db.exec(sql); },
  };
  base.correr('PRAGMA foreign_keys = ON;');
  base.correr(ESQUEMA);
  guardar = async () => {
    const datos = db.export();
    base.correr('PRAGMA foreign_keys = ON;'); // exportar reabre la base, y ese ajuste se pierde
    await almacen('readwrite', (s) => s.put({ version: VERSION, datos }, 'todo')).catch(() => {});
  };
  const nueva = sembrarContenidos(base);
  if (await sembrarEjemplos(base, Date.now(), cifrar) || nueva) await guardar();
  return crearApi({ base, ahora: Date.now, cifrar, coincide, azar, huella });
}

let lista: Promise<Responder> | undefined;
let cola: Promise<unknown> = Promise.resolve();

export function responderAqui(metodo: string, ruta: string, cuerpo?: unknown): Promise<Respuesta> {
  const turno = cola.then(async () => {
    const responder = await (lista ??= preparar());
    const r = await responder({ metodo, ruta, cuerpo, llave: localStorage.getItem(LLAVE) ?? undefined, ip: 'aqui' });
    if (r.llave) localStorage.setItem(LLAVE, r.llave);
    else if (r.llave === '') localStorage.removeItem(LLAVE);
    if (metodo !== 'GET' && r.estado < 400) await guardar();
    return r;
  });
  cola = turno.catch(() => {});
  return turno;
}

export async function empezarDeNuevo() {
  await almacen('readwrite', (s) => s.delete('todo'));
  for (const k of [LLAVE, 'psp-yo', 'psp-horario', 'psp-carrito']) localStorage.removeItem(k);
}
