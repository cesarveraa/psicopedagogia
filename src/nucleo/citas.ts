import type { Base } from './base';

/** Minutos que dura una cita. */
export const DURA = 45;
/** Horas de anticipación para pedir, mover o cancelar. */
export const ANTES = 2;
/** Hasta cuántos días adelante se puede pedir. */
export const DIAS_ADELANTE = 28;
/** Citas por venir que puede tener una persona a la vez. */
export const MAXIMO = 2;

export const MOTIVOS = ['Me cuesta estudiar', 'Lectura o escritura', 'Matemáticas', 'Elegir carrera', 'Organizar mi tiempo', 'Otro tema'];
export const ESTADOS = { pedida: 'Por confirmar', confirmada: 'Confirmada', atendida: 'Atendida', falto: 'No vino', cancelada: 'Cancelada' } as const;
export type EstadoCita = keyof typeof ESTADOS;

export interface Bloque { dia: number; desde: string; hasta: string }
export interface Atiende { id: number; nombre: string; tema: string }
export interface Dia { fecha: string; horas: { hora: string; con: number[] }[] }

/** Bolivia no cambia de hora en el año: siempre va cuatro horas detrás de UTC. */
export const enBolivia = (ms: number) => new Date(ms - 4 * 3600_000).toISOString();
export const momentoDe = (fecha: string, hora: string) => Date.parse(`${fecha}T${hora}:00-04:00`);
export const sumarDias = (fecha: string, n: number) => new Date(Date.parse(`${fecha}T12:00:00Z`) + n * 86400_000).toISOString().slice(0, 10);
/** 0 es lunes y 6, domingo. */
export const diaDe = (fecha: string) => (new Date(`${fecha}T12:00:00Z`).getUTCDay() + 6) % 7;
export const esFecha = (f: unknown): f is string => typeof f === 'string' && /^\d{4}-\d\d-\d\d$/.test(f) && !Number.isNaN(Date.parse(`${f}T12:00:00Z`)) && sumarDias(f, 0) === f;
export const esHora = (h: unknown): h is string => typeof h === 'string' && /^([01]\d|2[0-3]):[0-5]\d$/.test(h);

const minutos = (h: string) => Number(h.slice(0, 2)) * 60 + Number(h.slice(3));
const reloj = (m: number) => `${String(Math.floor(m / 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`;

/** Las horas de inicio que entran completas en un bloque de atención. */
export function horasDe(b: Bloque): string[] {
  const horas: string[] = [];
  for (let m = minutos(b.desde); m + DURA <= minutos(b.hasta); m += DURA) horas.push(reloj(m));
  return horas;
}

export const quienesAtienden = (b: Base) =>
  b.todos<Atiende>("SELECT id, nombre, tema FROM cuentas WHERE rol = 'atiende' AND activa = 1 AND id IN (SELECT cuenta FROM atencion) ORDER BY nombre");

/** Los días con horas libres, desde `ahora`. Con `con`, solo los de esa persona. */
export function libres(b: Base, ahora: number, con?: number): Dia[] {
  const hoy = enBolivia(ahora).slice(0, 10), ultimo = sumarDias(hoy, DIAS_ADELANTE);
  const atienden = quienesAtienden(b).filter((a) => !con || a.id === con);
  const bloques = b.todos<Bloque & { cuenta: number }>('SELECT cuenta, dia, desde, hasta FROM atencion');
  const ausentes = new Set(b.todos<{ k: string }>("SELECT cuenta || ' ' || fecha k FROM ausencias WHERE fecha BETWEEN ? AND ?", hoy, ultimo).map((x) => x.k));
  const tomadas = new Set(b.todos<{ k: string }>("SELECT con || ' ' || fecha || ' ' || hora k FROM citas WHERE estado <> 'cancelada' AND fecha BETWEEN ? AND ?", hoy, ultimo).map((x) => x.k));
  const dias: Dia[] = [];
  for (let fecha = hoy; fecha <= ultimo; fecha = sumarDias(fecha, 1)) {
    const horas = new Map<string, number[]>();
    for (const a of atienden) {
      if (ausentes.has(`${a.id} ${fecha}`)) continue;
      for (const bl of bloques) {
        if (bl.cuenta !== a.id || bl.dia !== diaDe(fecha)) continue;
        for (const hora of horasDe(bl)) {
          if (momentoDe(fecha, hora) < ahora + ANTES * 3600_000 || tomadas.has(`${a.id} ${fecha} ${hora}`)) continue;
          horas.set(hora, [...(horas.get(hora) ?? []), a.id]);
        }
      }
    }
    if (horas.size) dias.push({ fecha, horas: [...horas].sort(([x], [y]) => x.localeCompare(y)).map(([hora, ids]) => ({ hora, con: ids })) });
  }
  return dias;
}
