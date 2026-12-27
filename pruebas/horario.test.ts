import { describe, expect, it } from 'vitest';
import { MATERIAS, type Clase, type Materia } from '../src/datos/carrera';
import { LIBRE, armar, explicar, minutosPuente } from '../src/lib/horario';

const clase = (dia: number, inicio: string, fin: string): Clase => ({ dia, inicio, fin });
const materia = (nombre: string, ...paralelos: Clase[][]): Materia => ({
  slug: nombre, nombre, semestre: 1, area: 'base', creditos: 4, texto: '', optativa: false,
  paralelos: paralelos.map((clases, i) => ({ letra: 'ABC'[i], clases, docente: '', aula: '' })),
});
const letras = (m: Materia[], r = LIBRE) => armar(m, r).map((o) => o.eleccion.map((e) => e.paralelo.letra).join(''));

describe('armar horario', () => {
  const a = materia('a', [clase(0, '07:15', '08:45')], [clase(0, '18:00', '19:30')]);
  const b = materia('b', [clase(0, '08:00', '09:30')], [clase(0, '09:00', '10:30')]);

  it('descarta los choques y pone primero la que tiene menos puentes', () => {
    expect(letras([a, b])).toEqual(['AB', 'BB', 'BA']);
  });
  it('respeta la hora de inicio y de fin', () => {
    expect(letras([a, b], { ...LIBRE, desde: '08:00' })).toEqual(['BB', 'BA']);
    expect(letras([a, b], { ...LIBRE, hasta: '12:00' })).toEqual(['AB']);
  });
  it('respeta «sin puentes» y «sin sábado»', () => {
    expect(letras([a, b], { ...LIBRE, sinPuentes: true })).toEqual(['AB']);
    expect(letras([materia('s', [clase(5, '09:00', '10:30')], [clase(1, '09:00', '10:30')])], { ...LIBRE, sinSabado: true })).toEqual(['B']);
  });
  it('sin materias no hay opciones', () => expect(armar([], LIBRE)).toEqual([]));
});

describe('puentes', () => {
  it('no cuenta el almuerzo ni el cambio de aula', () => {
    expect(minutosPuente([clase(0, '09:00', '10:30'), clase(0, '10:45', '12:15'), clase(0, '14:30', '16:00')])).toBe(0);
  });
  it('cuenta el tiempo libre de cada día por separado', () => {
    expect(minutosPuente([clase(0, '07:15', '08:45'), clase(0, '10:45', '12:15'), clase(1, '18:00', '19:30')])).toBe(120);
    expect(minutosPuente([clase(0, '09:00', '10:30'), clase(0, '14:30', '16:00')])).toBe(105);
  });
});

describe('explicar', () => {
  it('nombra las dos materias que siempre chocan', () => {
    expect(explicar([materia('Uno', [clase(0, '09:00', '10:30')]), materia('Dos', [clase(0, '09:00', '10:30')])], LIBRE)).toContain('Uno y Dos chocan');
  });
  it('sugiere solo lo que de verdad ayuda', () => {
    const texto = explicar([materia('Uno', [clase(0, '07:15', '08:45')])], { ...LIBRE, desde: '09:00', sinSabado: true });
    expect(texto).toBe('Así no me sale. Para lograrlo, empieza más temprano.');
  });
});

describe('datos de ejemplo', () => {
  it('cada semestre completo se puede cursar', () => {
    for (let s = 1; s <= 8; s++) expect(armar(MATERIAS.filter((m) => m.semestre === s && !m.optativa), LIBRE).length, `semestre ${s}`).toBeGreaterThan(3);
  });
  it('cada semestre tiene al menos un horario sin puentes', () => {
    for (let s = 1; s <= 8; s++) expect(armar(MATERIAS.filter((m) => m.semestre === s && !m.optativa), { ...LIBRE, sinPuentes: true }).length, `semestre ${s}`).toBeGreaterThan(0);
  });
  it('los requisitos existen y son de un semestre anterior', () => {
    for (const m of MATERIAS.filter((x) => x.requisito)) expect(MATERIAS.find((x) => x.nombre === m.requisito)?.semestre, m.nombre).toBeLessThan(m.semestre);
  });
  it('ningún paralelo choca consigo mismo y no hay direcciones repetidas', () => {
    expect(new Set(MATERIAS.map((m) => m.slug)).size).toBe(MATERIAS.length);
    for (const p of MATERIAS.flatMap((m) => m.paralelos)) expect(new Set(p.clases.map((c) => c.dia + c.inicio)).size).toBe(p.clases.length);
  });
});
