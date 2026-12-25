import type { Clase, Materia, Paralelo } from '../datos/carrera';

export interface Reglas { desde: string; hasta: string; sinPuentes: boolean; sinSabado: boolean }
export type Eleccion = { materia: Materia; paralelo: Paralelo }[];
export interface Opcion { eleccion: Eleccion; puentes: number; dias: number }

const ALMUERZO = [735, 870]; // 12:15 a 14:30

export const minutos = (h: string) => Number(h.slice(0, 2)) * 60 + Number(h.slice(3));
const chocan = (a: Clase, b: Clase) => a.dia === b.dia && a.inicio < b.fin && b.inicio < a.fin;
export const chocanParalelos = (a: Paralelo, b: Paralelo) => a.clases.some((x) => b.clases.some((y) => chocan(x, y)));

/** Minutos libres entre clases. El almuerzo y los cambios de aula no cuentan. */
export function minutosPuente(clases: Clase[]): number {
  let total = 0;
  for (let dia = 0; dia < 6; dia++) {
    const delDia = clases.filter((c) => c.dia === dia).sort((a, b) => a.inicio.localeCompare(b.inicio));
    for (let i = 1; i < delDia.length; i++) {
      const [a, b] = [minutos(delDia[i - 1].fin), minutos(delDia[i].inicio)];
      const libre = b - a - Math.max(0, Math.min(b, ALMUERZO[1]) - Math.max(a, ALMUERZO[0]));
      if (libre > 30) total += libre;
    }
  }
  return total;
}

const entra = (p: Paralelo, r: Reglas) => p.clases.every((c) => c.inicio >= r.desde && c.fin <= r.hasta && !(r.sinSabado && c.dia === 5));

/** Prueba todas las combinaciones posibles, de la que tiene menos puentes a la que tiene más. */
export function armar(materias: Materia[], reglas: Reglas): Opcion[] {
  if (materias.length === 0) return [];
  const opciones: Opcion[] = [];
  const probar = (i: number, eleccion: Eleccion) => {
    if (i === materias.length) {
      const clases = eleccion.flatMap((e) => e.paralelo.clases);
      const puentes = minutosPuente(clases);
      if (!reglas.sinPuentes || puentes === 0) opciones.push({ eleccion, puentes, dias: new Set(clases.map((c) => c.dia)).size });
      return;
    }
    for (const paralelo of materias[i].paralelos) {
      if (entra(paralelo, reglas) && !eleccion.some((e) => chocanParalelos(e.paralelo, paralelo))) probar(i + 1, [...eleccion, { materia: materias[i], paralelo }]);
    }
  };
  probar(0, []);
  return opciones.sort((a, b) => a.puentes - b.puentes || a.dias - b.dias);
}

export const LIBRE: Reglas = { desde: '00:00', hasta: '23:59', sinPuentes: false, sinSabado: false };

/** Si no hay horario posible, dice qué cambiar. */
export function explicar(materias: Materia[], reglas: Reglas): string {
  for (let i = 0; i < materias.length; i++) {
    for (let j = i + 1; j < materias.length; j++) {
      if (materias[i].paralelos.every((a) => materias[j].paralelos.every((b) => chocanParalelos(a, b)))) {
        return `${materias[i].nombre} y ${materias[j].nombre} chocan en todos sus paralelos. Quita una de las dos.`;
      }
    }
  }
  if (armar(materias, LIBRE).length === 0) return 'Estas materias no entran juntas en una semana. Quita una y pruebo otra vez.';
  const cambios: [string, Partial<Reglas>][] = [
    ['acepta algún puente', { sinPuentes: false }],
    ['deja libre la opción del sábado', { sinSabado: false }],
    ['empieza más temprano', { desde: LIBRE.desde }],
    ['termina más tarde', { hasta: LIBRE.hasta }],
  ];
  const sirven = cambios.filter(([, c]) => armar(materias, { ...reglas, ...c }).length > 0).map(([t]) => t);
  if (sirven.length === 0) return 'Con todas esas condiciones a la vez no hay horario. Afloja dos o quita una materia.';
  return `Así no me sale. Para lograrlo, ${sirven.length > 1 ? `${sirven.slice(0, -1).join(', ')} o ${sirven.at(-1)}` : sirven[0]}.`;
}
