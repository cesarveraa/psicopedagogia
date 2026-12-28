import { useEffect, useState } from 'preact/hooks';
import { AREAS } from '../datos/carrera';
import { fechaLarga } from '../datos/noticias';
import { pedir } from '../lib/pedir';
import type { Comentario, Noticia, NoticiaEntera, Yo } from '../nucleo/api';
import { aHtml } from '../nucleo/texto';
import { Entrar, Error_, Foto, aNoticia, cuando, cuantos, useDatos, useHacer, useYo } from './comunes';

const Tarjeta = ({ n, nivel: Titulo = 'h2' }: { n: Noticia; nivel?: 'h2' | 'h3' }) => (
  <article class={`nota ${n.area}`}>
    {n.foto && <Foto id={n.foto} class="foto" />}
    <time datetime={n.fecha}>{fechaLarga(n.fecha)}</time>
    <Titulo><a href={aNoticia(n.slug)}>{n.titulo}</a></Titulo>
    <p>{n.resumen}</p>
  </article>
);

export function UltimasNoticias({ inicial, sin }: { inicial: Noticia[]; sin?: string }) {
  const noticias = useDatos('/noticias', inicial);
  return <div class="notas">{noticias.filter((n) => n.slug !== sin).slice(0, 3).map((n) => <Tarjeta key={n.id} n={n} nivel="h3" />)}</div>;
}

export function ListaNoticias({ inicial }: { inicial: Noticia[] }) {
  const noticias = useDatos('/noticias', inicial), [q, buscar] = useState(''), [area, elegir] = useState('');
  // El buscador del menú llega aquí con lo que se escribió.
  useEffect(() => buscar(new URLSearchParams(location.search).get('q') ?? ''), []);
  const plano = (t: string) => t.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
  const visibles = noticias.filter((n) => (!area || n.area === area) && plano(`${n.titulo} ${n.resumen} ${n.texto}`).includes(plano(q.trim())));
  return (
    <div class="ancho">
      <div class="filtros">
        <label class="buscar">Buscar<input type="search" value={q} onInput={(e) => buscar(e.currentTarget.value)} placeholder="Por ejemplo, taller" /></label>
        <label>Área<select value={area} onChange={(e) => elegir(e.currentTarget.value)}><option value="">Todas</option><option value="base">Formación básica</option>{Object.entries(AREAS).map(([id, a]) => <option value={id}>{a.nombre}</option>)}</select></label>
      </div>
      <p class="oculto" role="status">{cuantos(visibles.length, 'noticia', 'noticias')}</p>
      <div class="notas">{visibles.map((n) => <Tarjeta key={n.id} n={n} />)}</div>
      {visibles.length === 0 && <p>No hay noticias con esa búsqueda.</p>}
    </div>
  );
}

function UnComentario({ c, n, yo, respuestas = [], cambiar }: { c: Comentario; n: NoticiaEntera; yo?: Yo | null; respuestas?: Comentario[]; cambiar: (n: NoticiaEntera) => void }) {
  const [respondiendo, responder] = useState(false);
  const { hacer, ocupado, error } = useHacer();
  return (
    <li class="comentario">
      <p class="quien"><strong>{c.nombre}</strong> <time datetime={new Date(c.creado).toISOString()}>{cuando(c.creado)}</time>{c.estado === 'espera' && <span class="estado pedida">Lo están revisando</span>}</p>
      <p>{c.texto}</p>
      <div class="acciones">
        {yo && !c.responde && c.estado === 'visible' && <button type="button" class="texto" onClick={() => responder(!respondiendo)}>Responder</button>}
        {(c.mio || yo?.rol === 'admin') && <button type="button" class="texto" disabled={ocupado} onClick={() => hacer(async () => { await pedir('DELETE', `/comentarios/${c.id}`); cambiar(await pedir('GET', `/publico/noticias/${n.slug}`)); })}>Borrar</button>}
      </div>
      {error && <Error_>{error}</Error_>}
      {respondiendo && <Escribir n={n} responde={c.id} cambiar={(x) => { responder(false); cambiar(x); }} />}
      {respuestas.length > 0 && <ul>{respuestas.map((r) => <UnComentario key={r.id} c={r} n={n} yo={yo} cambiar={cambiar} />)}</ul>}
    </li>
  );
}

function Escribir({ n, responde, cambiar }: { n: NoticiaEntera; responde?: number; cambiar: (n: NoticiaEntera) => void }) {
  const [texto, escribir] = useState(''), { hacer, ocupado, error } = useHacer();
  return (
    <form class="campos" onSubmit={(e) => { e.preventDefault(); hacer(async () => { cambiar(await pedir('POST', `/noticias/${n.slug}/comentarios`, { texto, responde })); escribir(''); }); }}>
      <label>{responde ? 'Tu respuesta' : 'Tu comentario'}<textarea rows={3} maxLength={600} required value={texto} onInput={(e) => escribir(e.currentTarget.value)} /></label>
      {error && <Error_>{error}</Error_>}
      <button class="boton" disabled={ocupado || texto.trim().length < 2}>Enviar</button>
    </form>
  );
}

export function UnaNoticia({ inicial }: { inicial: NoticiaEntera }) {
  const [n, cambiar] = useState(inicial), [yo, poner] = useYo(), [entrando, pedirEntrada] = useState(false);
  const { hacer, ocupado, error } = useHacer();
  const refrescar = () => pedir<NoticiaEntera>('GET', `/publico/noticias/${n.slug}`).then(cambiar, () => {});
  useEffect(() => { if (__DEMO__ || yo) refrescar(); }, [yo?.id]);
  return (
    <>
      <article>
        <div class={`mar corto ${n.area}`}><div class="ancho"><h1>{n.titulo}</h1><p><time datetime={n.fecha}>{fechaLarga(n.fecha)}</time></p></div></div>
        <div class="ancho lectura">
          <p class="entrada">{n.resumen}</p>
          {n.foto && <Foto id={n.foto} class="foto" />}
          <div class="escrito" dangerouslySetInnerHTML={{ __html: aHtml(n.texto) }} />
          <button type="button" class={`gusto ${n.miGusto ? 'mio' : ''}`} aria-pressed={n.miGusto} disabled={ocupado} onClick={() => (yo ? hacer(async () => cambiar(await pedir('POST', `/noticias/${n.slug}/gusto`))) : pedirEntrada(true))}>
            <svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true"><path d="M12 20.5C5.5 16 3 12.6 3 9a4.8 4.8 0 0 1 9-2.4A4.8 4.8 0 0 1 21 9c0 3.600-2.500 7-9 11.500Z" /></svg>
            Me gusta <b>{n.gustos}</b>
          </button>
        </div>
      </article>
      <section class="ancho comentarios" aria-labelledby="comentarios">
        <h2 id="comentarios" class="grande">Comentarios</h2>
        {error && <Error_>{error}</Error_>}
        {n.comentarios.length === 0 && <p>Todavía no hay ninguno.</p>}
        <ul>{n.comentarios.filter((c) => !c.responde).map((c) => <UnComentario key={c.id} c={c} n={n} yo={yo} respuestas={n.comentarios.filter((r) => r.responde === c.id)} cambiar={cambiar} />)}</ul>
        {yo ? <><Escribir n={n} cambiar={cambiar} />{yo.rol !== 'admin' && <p class="chico">Se publica después de que alguien lo revise.</p>}</>
          : entrando ? <Entrar titulo="Entra para participar" alEntrar={(y) => { poner(y); pedirEntrada(false); }} />
          : <button type="button" class="boton claro" onClick={() => pedirEntrada(true)}>Entrar para comentar</button>}
      </section>
    </>
  );
}
