import type { ComponentChildren } from 'preact';
import { useRef, useState } from 'preact/hooks';
import type { Grupo } from '../datos/secciones';
import { ir } from '../lib/pedir';
import type { Actividad, Secciones } from '../nucleo/api';
import { aHtml } from '../nucleo/texto';
import { Foto, useDatos } from './comunes';

const ICONOS = {
  quienes: 'M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8M4 20c1-5 15-5 16 0', unirse: 'M9 11a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7M2 20c0-6 14-6 14 0M19 8v6M16 11h6',
  tiempo: 'M4 6h16v14H4zM4 10h16M8 3v4M16 3v4M8 14h3M8 17h6', libro: 'M12 6c-2-2-5-2-8-2v14c3 0 6 0 8 2 2-2 5-2 8-2V4c-3 0-6 0-8 2zM12 6v14', grado: 'M3 9l9-5 9 5-9 5zM7 11v5c3 2 7 2 10 0v-5M21 9v6',
};
export type Icono = keyof typeof ICONOS;
const Dibujo = ({ de }: { de: Icono }) => <svg viewBox="0 0 24 24" width="68" height="68" aria-hidden="true"><path d={ICONOS[de]} /></svg>;

/** Las tarjetas que giran, de la página de 2024. */
export function Giro({ frente, titulo, clase = '', children }: { frente: ComponentChildren; titulo: string; clase?: string; children: ComponentChildren }) {
  const [vuelta, girar] = useState(false), caja = useRef<HTMLDivElement>(null);
  const dar = (v: boolean) => { girar(v); requestAnimationFrame(() => caja.current?.querySelector<HTMLElement>(v ? '.dorso > button' : '.frente')?.focus({ preventScroll: true })); };
  return (
    <div class={`giro ${clase}`} data-vuelta={vuelta} ref={caja}>
      <button type="button" class="frente" inert={vuelta} aria-expanded={vuelta} onClick={() => dar(true)}>{frente}</button>
      <div class="dorso" inert={!vuelta}><h3>{titulo}</h3>{children}<button type="button" class="texto" onClick={() => dar(false)}>Dar la vuelta</button></div>
    </div>
  );
}
const Escrito = ({ texto }: { texto: string }) => <div class="escrito" dangerouslySetInnerHTML={{ __html: aHtml(texto) }} />;
const Tarjeta = ({ titulo, texto, icono }: { titulo: string; texto: string; icono: Icono }) => <Giro titulo={titulo} frente={<><Dibujo de={icono} /><span>{titulo}</span></>}><Escrito texto={texto} /></Giro>;

type Con = { inicial: Secciones };
export function Encabezado({ inicial, clave }: Con & { clave: string }) {
  const { titulo, texto } = useDatos('/secciones', inicial).paginas[clave];
  return <div class="mar corto"><div class="ancho"><h1>{titulo}</h1><Escrito texto={texto} /></div></div>;
}
export function Bienvenida({ inicial }: Con) {
  const { titulo, texto } = useDatos('/secciones', inicial).paginas.inicio;
  return <><h1>{titulo}</h1><Escrito texto={texto} /></>;
}
export function MisionVision({ inicial }: Con) {
  const { paginas } = useDatos('/secciones', inicial);
  return <div class="giros dos-giros">{(['mision', 'vision'] as const).map((c) => (
    <Giro key={c} clase="noche" titulo={paginas[c].titulo} frente={<img src={ir(`/${c}.webp`)} alt={paginas[c].titulo} width="620" height="658" loading="lazy" />}><Escrito texto={paginas[c].texto} /></Giro>
  ))}</div>;
}
export function Presentacion({ inicial, de }: Con & { de: 'sce' | 'zona' }) {
  const { paginas } = useDatos('/secciones', inicial);
  return <div class="giros dos-giros"><Tarjeta {...paginas[`${de}-quienes`]} icono="quienes" /><Tarjeta {...paginas[`${de}-unirse`]} icono="unirse" /></div>;
}
export const LaCarrera = ({ datos }: { datos: { titulo: string; texto: string; icono: Icono }[] }) => <div class="giros">{datos.map((d) => <Tarjeta key={d.titulo} {...d} />)}</div>;

const Imagen = ({ a }: { a: Actividad }) => (a.foto ? <Foto id={a.foto} class="foto" /> : a.dibujo ? <img src={ir(a.dibujo)} alt="" loading="lazy" /> : null);
const del = (s: Secciones, grupo: Grupo) => s.actividades.filter((a) => a.grupo === grupo);

export function Actividades({ inicial, grupo, titulo }: Con & { grupo: Grupo; titulo: string }) {
  const lista = del(useDatos('/secciones', inicial), grupo);
  if (lista.length === 0) return null;
  return (
    <section class="ancho">
      <h2 class="grande">{titulo}</h2>
      <div class="giros">{lista.map((a) => <Giro key={a.id} clase="baja" titulo={a.titulo} frente={<><Imagen a={a} /><strong>{a.titulo}</strong><small>{a.detalle}</small></>}><p>{a.texto}</p></Giro>)}</div>
    </section>
  );
}
export function EnCurso({ inicial, grupo }: Con & { grupo: Grupo }) {
  const lista = del(useDatos('/secciones', inicial), grupo);
  if (lista.length === 0) return null;
  return (
    <section class="ancho">
      <h2 class="grande">La presente investigación</h2>
      {lista.map((a) => <article key={a.id} class="en-curso"><div>{a.foto ? <Foto id={a.foto} class="foto" /> : <img src={ir('/pulpi.webp')} alt="" width="860" height="775" loading="lazy" />}</div><div><h3>{a.titulo}</h3><p class="tipo">{a.detalle}</p><p>{a.texto}</p></div></article>)}
    </section>
  );
}
export function Obras({ inicial }: Con) {
  return <ul class="obras">{del(useDatos('/secciones', inicial), 'Obras sociales').map((a) => <li key={a.id}><div class="logo"><Imagen a={a} /></div><h3>{a.titulo}</h3><p class="tipo">{a.detalle}</p><p>{a.texto}</p></li>)}</ul>;
}
