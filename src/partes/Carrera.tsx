import { useState } from 'preact/hooks';
import { AREAS, DIAS, nombreArea, slugDe, type Materia } from '../datos/carrera';
import { ir } from '../lib/pedir';
import type { Carrera, Termino } from '../nucleo/api';
import { aMateria, cuantos, useDatos } from './comunes';

const COLUMNAS = ['base', 'clinica', 'educativa', 'laboral', 'social'] as const;
/** «Teorías del Aprendizaje» es TA; «Intervención Clínica II», ICII. */

/** La malla de 2024: semestres hacia abajo, áreas a lo ancho. */
export function Malla({ inicial }: { inicial: Carrera }) {
  const { materias } = useDatos('/carrera', inicial), [marcada, marcar] = useState<Materia>();
  const malla = materias.filter((m) => !m.optativa), semestres = [...new Set(malla.map((m) => m.semestre))].sort((a, b) => a - b);
  const papel = (m: Materia) => (!marcada ? '' : m.slug === marcada.slug ? 'esta' : m.nombre === marcada.requisito ? 'antes' : m.requisito === marcada.nombre ? 'despues' : '');
  return (
    <>
      <p>{malla.reduce((s, m) => s + m.creditos, 0)} créditos en {malla.length} materias. Al pasar por una se marcan la que necesitas antes y las que te abre. Tócala para ver de qué trata y sus horarios.</p>
      <div class="malla-caja" role="region" aria-labelledby="malla" tabIndex={0}>
        <table class={`malla ${marcada ? 'marcando' : ''}`} onMouseLeave={() => marcar(undefined)}>
          <thead><tr><th scope="col"><abbr title="Semestre">S</abbr></th>{COLUMNAS.map((a) => <th scope="col" key={a}>{a === 'base' ? 'Básica' : AREAS[a].nombre}</th>)}</tr></thead>
          <tbody>{semestres.map((s) => (
            <tr key={s}><th scope="row"><span>Semestre </span>{s}</th>{COLUMNAS.map((a) => (
              <td key={a}>{malla.filter((m) => m.semestre === s && m.area === a).map((m) => (
                <a key={m.slug} class={`casillero ${a} ${papel(m)}`} href={aMateria(m.slug)} onMouseEnter={() => marcar(m)} onFocus={() => marcar(m)} onBlur={() => marcar(undefined)}>
                  <strong>{m.nombre}</strong><span>{m.creditos} créditos</span><span>Req: {m.requisito ?? 'Ninguno'}</span>
                </a>
              ))}</td>
            ))}</tr>
          ))}</tbody>
        </table>
      </div>
    </>
  );
}
export function Optativas({ inicial }: { inicial: Carrera }) {
  const lista = useDatos('/carrera', inicial).materias.filter((m) => m.optativa);
  return <ul class="optativas">{lista.map((m) => <li key={m.slug} class={m.area}><h3><a href={aMateria(m.slug)}>{m.nombre}</a></h3><p>{m.texto}</p><p class="tipo">{m.creditos} créditos, desde el {m.semestre}.º semestre</p></li>)}</ul>;
}
export function Cursos({ inicial, posgrado }: { inicial: Carrera; posgrado: boolean }) {
  const cursos = useDatos('/carrera', inicial).cursos.filter((c) => (c.tipo === 'Maestría' || c.tipo === 'Diplomado') === posgrado);
  if (cursos.length === 0) return <p>Por ahora no hay ninguno abierto.</p>;
  return <ul class="cursos">{cursos.map((c) => <li key={c.id}><p class="tipo">{c.tipo}, {c.duracion}</p><h3>{c.titulo}</h3><p>{c.texto}</p>{c.enlace && <a class="enlace" href={c.enlace} rel="noopener">Inscribirse</a>}</li>)}</ul>;
}
export function Docentes({ inicial }: { inicial: Carrera }) {
  const { docentes } = useDatos('/carrera', inicial);
  return <ul class="docentes">{docentes.map((d) => <li><span class={d.area} aria-hidden="true">{d.nombre.split(' ').slice(0, 2).map((p) => p[0]).join('')}</span><strong>{d.nombre}</strong><p>{d.tema}</p></li>)}</ul>;
}

export function UnaMateria({ inicial, slug }: { inicial: Carrera; slug: string }) {
  const { materias } = useDatos('/carrera', inicial), m = materias.find((x) => x.slug === slug);
  if (!m) return <div class="ancho"><h1>Esa materia ya no está</h1><a class="boton" href={ir('/carrera')}>Ver la malla</a></div>;
  const abre = materias.filter((x) => x.requisito === m.nombre), requisito = materias.find((x) => x.nombre === m.requisito);
  return (
    <>
      <div class={`mar corto ${m.area}`}><div class="ancho"><h1>{m.nombre}</h1><p>{m.texto}</p></div></div>
      <div class="ancho ficha">
        <dl>
          <div><dt>Área</dt><dd>{nombreArea(m.area)}</dd></div>
          <div><dt>Semestre</dt><dd>{m.optativa ? `Optativa, desde el ${m.semestre}.º` : m.semestre}</dd></div>
          <div><dt>Créditos</dt><dd>{m.creditos}</dd></div>
          <div><dt>Requisito</dt><dd>{requisito ? <a href={aMateria(requisito.slug)}>{requisito.nombre}</a> : 'Ninguno'}</dd></div>
          {abre.length > 0 && <div><dt>Te abre</dt><dd>{abre.map((x, i) => <>{i > 0 && ', '}<a href={aMateria(x.slug)}>{x.nombre}</a></>)}</dd></div>}
        </dl>
        <section>
          <h2>Horarios</h2>
          {m.paralelos.length === 0 ? <p>Este semestre no se dicta.</p> : (
            <div class="tabla"><table>
              <thead><tr><th scope="col">Paralelo</th><th scope="col">Clases</th><th scope="col">Docente</th><th scope="col">Aula</th></tr></thead>
              <tbody>{m.paralelos.map((p) => <tr><th scope="row">{p.letra}</th><td>{p.clases.map((c) => <div>{DIAS[c.dia]}, {c.inicio} a {c.fin}</div>)}</td><td>{p.docente}</td><td>{p.aula}</td></tr>)}</tbody>
            </table></div>
          )}
          <div class="acciones">{m.paralelos.length > 0 && <a class="boton" href={ir(`/horarios?materia=${m.slug}`)}>Sumarla a mi horario</a>}<a class="boton borde" href={ir('/carrera#malla')}>Ver la malla</a></div>
        </section>
      </div>
    </>
  );
}

const plano = (t: string) => t.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
export function Psicopedia({ inicial }: { inicial: Termino[] }) {
  const terminos = useDatos('/terminos', inicial), [q, buscar] = useState('');
  const visibles = terminos.filter((t) => plano(`${t.nombre} ${t.texto} ${t.ayuda}`).includes(plano(q.trim())));
  return (
    <div class="ancho">
      <label class="buscar">Buscar una palabra<input type="search" value={q} onInput={(e) => buscar(e.currentTarget.value)} placeholder="Por ejemplo, dislexia" /></label>
      <p role="status" class="oculto">{cuantos(visibles.length, 'palabra', 'palabras')}</p>
      <div class="terminos">{visibles.map((t) => <article key={t.id} class={t.area} id={slugDe(t.nombre)}><h2>{t.nombre}</h2><p>{t.texto}</p><p class="consejo"><strong>Prueba esto:</strong> {t.ayuda}</p></article>)}</div>
      {visibles.length === 0 && <p>No tenemos esa palabra todavía. Prueba con otra o borra la búsqueda.</p>}
      <p class="nota-salud">Esto es información general. Si algo te preocupa, conversa con un profesional: puedes <a href={ir('/citas')}>pedir una cita</a>.</p>
    </div>
  );
}
export function Globo({ inicial }: { inicial: string[] }) {
  const frases = useDatos('/frases', inicial), [i, poner] = useState(-1);
  return (
    <div class="pulpi">
      <p class="globo" role="status">{(i >= 0 && frases[i % frases.length]) || '¡Hola! Soy Pulpi. Tengo ocho brazos y todos toman apuntes.'}</p>
      <button type="button" aria-label="Que Pulpi diga otra cosa" onClick={(e) => {
        poner(i + 1);
        e.currentTarget.firstElementChild!.animate([{ rotate: '0deg' }, { rotate: '-7deg' }, { rotate: '6deg' }, { rotate: '0deg' }], matchMedia('(prefers-reduced-motion: reduce)').matches ? 0 : 450);
      }}><img src={ir('/pulpi.webp')} alt="Pulpi, el pulpo de la carrera" width="860" height="775" fetchpriority="high" /></button>
    </div>
  );
}
