import { createHash, randomBytes, scrypt, timingSafeEqual } from 'node:crypto';
import { DatabaseSync } from 'node:sqlite';
import type { Base } from '../nucleo/base';
import { ESQUEMA } from '../nucleo/esquema';

export function abrirBase(archivo: string): Base {
  const db = new DatabaseSync(archivo);
  db.exec('PRAGMA journal_mode = WAL; PRAGMA foreign_keys = ON; PRAGMA busy_timeout = 3000;');
  db.exec(ESQUEMA);
  return {
    todos: (sql, ...v) => db.prepare(sql).all(...v).map((f) => ({ ...f })) as never,
    uno: (sql, ...v) => { const f = db.prepare(sql).get(...v); return f && { ...f } as never; },
    hacer: (sql, ...v) => { const r = db.prepare(sql).run(...v); return { cambios: Number(r.changes), id: Number(r.lastInsertRowid) }; },
    correr: (sql) => db.exec(sql),
  };
}

const derivar = (clave: string, sal: Buffer) => new Promise<Buffer>((bien, mal) => scrypt(clave, sal, 32, { N: 2 ** 15, r: 8, p: 1, maxmem: 64 * 1024 * 1024 }, (e, k) => (e ? mal(e) : bien(k))));

export const cifrar = async (clave: string) => {
  const sal = randomBytes(16);
  return `${sal.toString('base64')}.${(await derivar(clave, sal)).toString('base64')}`;
};
export const coincide = async (clave: string, guardada: string) => {
  const [sal, huella] = guardada.split('.').map((x) => Buffer.from(x, 'base64'));
  return timingSafeEqual(await derivar(clave, sal), huella);
};
export const azar = () => randomBytes(32).toString('base64url');
export const huella = async (llave: string) => createHash('sha256').update(llave).digest('hex');
