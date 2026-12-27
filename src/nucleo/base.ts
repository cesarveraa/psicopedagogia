export type Valor = string | number | null;

/** Lo mínimo que se le pide a SQLite. En el servidor es `node:sqlite`; en la demostración, SQLite dentro del navegador. */
export interface Base {
  todos<T>(sql: string, ...v: Valor[]): T[];
  uno<T>(sql: string, ...v: Valor[]): T | undefined;
  hacer(sql: string, ...v: Valor[]): { cambios: number; id: number };
  /** Varias instrucciones, sin valores. */
  correr(sql: string): void;
}

/** O se guarda todo, o no se guarda nada. */
export function juntos<T>(b: Base, tarea: () => T): T {
  b.correr('BEGIN IMMEDIATE');
  try {
    const r = tarea();
    b.correr('COMMIT');
    return r;
  } catch (e) {
    b.correr('ROLLBACK');
    throw e;
  }
}
