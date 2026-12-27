import { useEffect, useMemo, useState } from 'preact/hooks';
import { BLOQUES, DIAS, type Materia } from '../datos/carrera';
import { armar, explicar, minutos } from '../lib/horario';
import { pedir } from '../lib/pedir';
import type { Carrera } from '../nucleo/api';
import { Entrar, Error_, Pulpi, aMateria, useDatos, useHacer, useYo } from './comunes';

const CLAVE = 'psp-horario', MAXIMO = 7;
interface Eleccion { materias: string[]; desde: string; hasta: string; sinPuentes: boolean; sinSabado: boolean; actual: number }
const VACIO: Eleccion = { materias: [], desde: BLOQUES[0][0], hasta: BLOQUES[5][1], sinPuentes: false, sinSabado: false, actual: 0 };

function limpiar(g: Partial<Eleccion> | null, hay: Materia[]): Eleccion {
  return {
    materias: (Array.isArray(g?.materias) ? g.materias : []).filter((s) => hay.some((m) => m.slug === s)).slice(0, MAXIMO),
    desde: BLOQUES.some(([i]) => i === g?.desde) ? g!.desde! : VACIO.desde, hasta: BLOQUES.some(([, f]) => f === g?.hasta) ? g!.hasta! : VACIO.hasta,
    sinPuentes: g?.sinPuentes === true, sinSabado: g?.sinSabado === true, actual: Number(g?.actual) || 0,
  };
}
/** En qué fila va una clase: la del bloque donde empieza, o el último que ya empezó. */
const filaDe = (inicio: string) => Math.max(0, BLOQUES.findLastIndex(([i]) => minutos(i) <= minutos(inicio)));

export default function Horario({ inicial }: { inicial: Carrera }) {
  const materias = useDatos('/carrera', inicial).materias.filter((m) => m.paralelos.length > 0);
  const [e, poner] = useState<Eleccion>(VACIO), [listo, empezar] = useState(false);
  const [yo, ponerYo] = useYo(), [entrando, pedirEntrada] = useState(false), [aviso, avisar] = useState('');
  const { hacer, ocupado, error } = useHacer();

  useEffect(() => {
    let g: Partial<Eleccion> | null = null;
    try { g = JSON.parse(localStorage.getItem(CLAVE) ?? 'null'); } catch { /* dato dañado: se empieza de cero */ }
    const previa = limpiar(g, materias), pedida = new URLSearchParams(location.search).get('materia');
    if (pedida && !previa.materias.includes(pedida) && materias.some((m) => m.slug === pedida)) Object.assign(previa, { materias: [...previa.materias, pedida].slice(-MAXIMO), actual: 0 });
    poner(previa); empezar(true);
  }, []);
  useEffect(() => { if (listo) try { localStorage.setItem(CLAVE, JSON.stringify(e)); } catch { /* sin espacio: no se guarda */ } }, [e, listo]);

  const elegidas = e.materias.map((s) => materias.find((m) => m.slug === s)).filter((m): m is Materia => !!m);
  const opciones = useMemo(() => armar(elegidas, e), [e.materias, e.desde, e.hasta, e.sinPuentes, e.sinSabado, materias.length]);
  const actual = Math.min(e.actual, Math.max(0, opciones.length - 1)), o = opciones[actual], mejor = opciones[0];
  const cambiar = (c: Partial<Eleccion>) => { poner({ ...e, actual: 0, ...c }); avisar(''); };
  const dice = elegidas.length === 0 ? 'Marca tus materias y te muestro las combinaciones que no chocan.'
    : !mejor ? explicar(elegidas, e)
    : opciones.length === 1 ? 'Hay una sola manera, y aquí está.'
    : `Encontré ${opciones.length} horarios. ${mejor.puentes === 0 ? 'El primero no tiene puentes.' : 'Puse primero el que tiene menos puentes.'}`;
  const guardar = () => hacer(async () => { await pedir('PUT', '/horario', { ...e, actual }); avisar('Guardado en tu cuenta.'); });
  const traer = () => hacer(async () => {
    const g = await pedir<Eleccion | null>('GET', '/horario');
    if (!g) avisar('Todavía no guardaste ninguno.'); else { poner(limpiar(g, materias)); avisar('Este es el que tenías guardado.'); }
  });

  const grupos = [...Array.from({ length: 8 }, (_, i) => ({ titulo: `Semestre ${i + 1}`, lista: materias.filter((m) => m.semestre === i + 1 && !m.optativa) })), { titulo: 'Optativas', lista: materias.filter((m) => m.optativa) }].filter((g) => g.lista.length);
  return (
    <div class="ancho armador">
      <form class="no-imprimir" onSubmit={(x) => x.preventDefault()}>
        <fieldset><legend>Condiciones</legend>
          <label class="casilla"><input type="checkbox" checked={e.sinPuentes} onChange={(x) => cambiar({ sinPuentes: x.currentTarget.checked })} />Sin puentes</label>
          <label class="casilla"><input type="checkbox" checked={e.sinSabado} onChange={(x) => cambiar({ sinSabado: x.currentTarget.checked })} />Sin clases el sábado</label>
          <div class="dos">
            <label>Empezar desde<select value={e.desde} onChange={(x) => cambiar({ desde: x.currentTarget.value })}>{BLOQUES.map(([i]) => <option>{i}</option>)}</select></label>
            <label>Terminar hasta<select value={e.hasta} onChange={(x) => cambiar({ hasta: x.currentTarget.value })}>{BLOQUES.map(([, f]) => <option>{f}</option>)}</select></label>
          </div>
        </fieldset>
        <fieldset><legend>Materias <span>({elegidas.length} de {MAXIMO})</span></legend>
          {grupos.map((g, i) => (
            <details key={g.titulo} open={i === 0 || g.lista.some((m) => e.materias.includes(m.slug))}><summary>{g.titulo}</summary>
              {g.lista.map((m) => {
                const marcada = e.materias.includes(m.slug);
                return <label class="casilla" key={m.slug}><input type="checkbox" checked={marcada} disabled={!listo || (!marcada && elegidas.length >= MAXIMO)} onChange={() => cambiar({ materias: marcada ? e.materias.filter((s) => s !== m.slug) : [...e.materias, m.slug] })} /><i class={m.area} />{m.nombre}</label>;
              })}
            </details>
          ))}
        </fieldset>
        <button type="button" class="boton borde" onClick={() => { poner(VACIO); avisar(''); }}>Empezar de nuevo</button>
      </form>
      <section aria-label="Tu horario">
        <div class="no-imprimir"><Pulpi>{dice}</Pulpi></div>
        {o && (
          <div class="opciones no-imprimir">
            <button type="button" class="boton borde" onClick={() => poner({ ...e, actual: (actual - 1 + opciones.length) % opciones.length })}>Anterior</button>
            <p>Opción {actual + 1} de {opciones.length}: {o.dias} días, {o.puentes ? `${Math.floor(o.puentes / 60)} h ${o.puentes % 60} min de puentes` : 'sin puentes'}</p>
            <button type="button" class="boton borde" onClick={() => poner({ ...e, actual: (actual + 1) % opciones.length })}>Siguiente</button>
          </div>
        )}
        <div class="tabla"><table class="semana">
          <caption class="oculto">Horario de la semana</caption>
          <thead><tr><td />{DIAS.map((d) => <th scope="col">{d}</th>)}</tr></thead>
          <tbody>{BLOQUES.map(([i, f], fila) => <tr><th scope="row">{i}<br />{f}</th>{DIAS.map((_, dia) => (
            <td data-celda={`${dia}-${i}`}>{o?.eleccion.flatMap(({ materia: m, paralelo: p }) => p.clases.filter((c) => c.dia === dia && filaDe(c.inicio) === fila).map((c) => (
              <div class={`bloque ${m.area}`}>{m.nombre}<small>{c.inicio !== i || c.fin !== f ? `${c.inicio} a ${c.fin}, ` : ''}{p.letra}, {p.aula}</small></div>
            )))}</td>
          ))}</tr>)}</tbody>
        </table></div>
        {o && <ul class="elegidas">{o.eleccion.map(({ materia: m, paralelo: p }) => <li><a href={aMateria(m.slug)}>{m.nombre}</a> Paralelo {p.letra}, {p.docente}</li>)}</ul>}
        <div class="acciones no-imprimir">
          {o && <button type="button" class="boton" disabled={ocupado} onClick={() => (yo ? guardar() : pedirEntrada(true))}>Guardar en mi cuenta</button>}
          {yo && <button type="button" class="boton borde" disabled={ocupado} onClick={traer}>Traer el guardado</button>}
          {o && <button type="button" class="boton borde" onClick={() => print()}>Imprimir</button>}
        </div>
        {error && <Error_>{error}</Error_>}
        <p role="status" class="bien no-imprimir">{aviso}</p>
        {entrando && !yo && <Entrar titulo="Entra para guardarlo" alEntrar={(y) => { ponerYo(y); pedirEntrada(false); guardar(); }} />}
      </section>
    </div>
  );
}
