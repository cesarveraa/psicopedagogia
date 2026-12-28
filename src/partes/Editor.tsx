import { useEffect, useRef, useState } from 'preact/hooks';
import { AREAS, BLOQUES, DIAS, type Paralelo } from '../datos/carrera';
import { achicar, pedir } from '../lib/pedir';
import { enBolivia } from '../nucleo/citas';
import { CONTENIDOS, type Campo, type Contenido, type Fila, type TipoContenido } from '../nucleo/contenidos';
import { aHtml } from '../nucleo/texto';
import { Error_, Foto, aMateria, aNoticia, useHacer } from './comunes';

type Valores = Record<string, unknown>;

function Escrito({ valor, cambiar, maximo }: { valor: string; cambiar: (v: string) => void; maximo?: number }) {
  const caja = useRef<HTMLTextAreaElement>(null), [ver, mostrar] = useState(false);
  const envolver = (antes: string, despues: string, ejemplo: string) => {
    const c = caja.current!, [a, b] = [c.selectionStart, c.selectionEnd], dentro = valor.slice(a, b) || ejemplo;
    cambiar(valor.slice(0, a) + antes + dentro + despues + valor.slice(b));
    requestAnimationFrame(() => { c.focus(); c.setSelectionRange(a + antes.length, a + antes.length + dentro.length); });
  };
  return (
    <div class="escribir">
      <div class="herramientas">
        <button type="button" disabled={ver} onClick={() => envolver('**', '**', 'texto')}><strong>Negrita</strong></button><button type="button" disabled={ver} onClick={() => envolver('\n\n## ', '\n\n', 'Subtítulo')}>Subtítulo</button>
        <button type="button" disabled={ver} onClick={() => envolver('\n\n- ', '\n', 'Punto de la lista')}>Lista</button><button type="button" disabled={ver} onClick={() => envolver('[', '](https://)', 'enlace')}>Enlace</button>
        <button type="button" aria-pressed={ver} onClick={() => mostrar(!ver)}>{ver ? 'Seguir escribiendo' : 'Ver cómo queda'}</button>
      </div>
      {ver ? <div class="escrito vista" dangerouslySetInnerHTML={{ __html: aHtml(valor) }} /> : <textarea ref={caja} aria-label="Texto" rows={14} required maxLength={maximo} value={valor} onInput={(e) => cambiar(e.currentTarget.value)} />}
    </div>
  );
}

function Paralelos({ valor, cambiar }: { valor: Paralelo[]; cambiar: (v: Paralelo[]) => void }) {
  const poner = (i: number, c: Partial<Paralelo>) => cambiar(valor.map((p, j) => (j === i ? { ...p, ...c } : p)));
  const nueva = () => ({ dia: 0, inicio: BLOQUES[0][0], fin: BLOQUES[0][1] });
  return (
    <div class="paralelos">
      {valor.map((p, i) => (
        <fieldset key={i}><legend>Paralelo {p.letra}</legend>
          <div class="fila"><label>Letra<input value={p.letra} maxLength={2} required onInput={(e) => poner(i, { letra: e.currentTarget.value.toUpperCase() })} /></label><label>Docente<input value={p.docente} maxLength={80} required onInput={(e) => poner(i, { docente: e.currentTarget.value })} /></label><label>Aula<input value={p.aula} maxLength={20} required onInput={(e) => poner(i, { aula: e.currentTarget.value })} /></label></div>
          {p.clases.map((c, k) => {
            const clase = (x: Partial<typeof c>) => poner(i, { clases: p.clases.map((y, z) => (z === k ? { ...y, ...x } : y)) });
            return <div class="tramo" key={k}><select aria-label="Día" value={c.dia} onChange={(e) => clase({ dia: Number(e.currentTarget.value) })}>{DIAS.map((d, n) => <option value={n}>{d}</option>)}</select><input type="time" aria-label="Desde" required value={c.inicio} onChange={(e) => clase({ inicio: e.currentTarget.value })} />a<input type="time" aria-label="Hasta" required value={c.fin} onChange={(e) => clase({ fin: e.currentTarget.value })} />{p.clases.length > 1 && <button type="button" class="texto" onClick={() => poner(i, { clases: p.clases.filter((_, z) => z !== k) })}>Quitar</button>}</div>;
          })}
          <div class="acciones"><button type="button" class="texto" onClick={() => poner(i, { clases: [...p.clases, nueva()] })}>Agregar clase</button><button type="button" class="texto" onClick={() => cambiar(valor.filter((_, j) => j !== i))}>Quitar el paralelo</button></div>
        </fieldset>
      ))}
      <button type="button" class="boton claro" onClick={() => cambiar([...valor, { letra: 'ABCDEFGH'.split('').find((l) => !valor.some((p) => p.letra === l)) ?? '', docente: '', aula: '', clases: [nueva()] }])}>Agregar paralelo</button>
    </div>
  );
}

function CampoFoto({ valor, cambiar }: { valor: number | null; cambiar: (v: number | null) => void }) {
  const { hacer, ocupado, error } = useHacer();
  return (
    <div class="campo-foto">{valor && <Foto id={valor} class="foto" />}
      <div class="acciones"><label class="boton claro">{ocupado ? 'Subiendo…' : valor ? 'Cambiar la foto' : 'Elegir una foto'}<input class="oculto" type="file" accept="image/*" disabled={ocupado} onChange={(e) => { const f = e.currentTarget.files?.[0]; if (f) hacer(async () => cambiar((await pedir<{ id: number }>('POST', '/panel/fotos', { datos: await achicar(f) })).id)); }} /></label>{valor && <button type="button" class="texto" onClick={() => cambiar(null)}>Quitarla</button>}</div>
      {error && <Error_>{error}</Error_>}</div>
  );
}

function UnCampo({ c, v, cambiar, filas, propia }: { c: Campo; v: unknown; cambiar: (v: unknown) => void; filas: Fila[]; propia?: number }) {
  const ayuda = c.ayuda && <small>{c.ayuda}</small>, comun = { required: !c.opcional, maxLength: c.maximo };
  if (c.tipo === 'escrito' || c.tipo === 'foto' || c.tipo === 'paralelos') {
    return <fieldset><legend>{c.nombre}</legend>{ayuda}{c.tipo === 'escrito' ? <Escrito valor={String(v ?? '')} cambiar={cambiar} maximo={c.maximo} /> : c.tipo === 'foto' ? <CampoFoto valor={v as number | null} cambiar={cambiar} /> : <Paralelos valor={v as Paralelo[]} cambiar={cambiar} />}</fieldset>;
  }
  if (c.tipo === 'si') return <label class="casilla"><input type="checkbox" checked={!!v} onChange={(e) => cambiar(e.currentTarget.checked)} />{c.nombre}{ayuda}</label>;
  return (
    <label>{c.nombre}{ayuda}
      {c.tipo === 'largo' ? <textarea rows={3} {...comun} value={String(v ?? '')} onInput={(e) => cambiar(e.currentTarget.value)} />
        : c.tipo === 'numero' ? <input type="number" min={c.minimo} max={c.maximo} step={1} required value={v as number} onInput={(e) => cambiar(e.currentTarget.valueAsNumber)} />
        : c.tipo === 'fecha' ? <input type="date" required value={String(v)} onChange={(e) => cambiar(e.currentTarget.value)} />
        : c.tipo === 'area' ? <select value={String(v)} onChange={(e) => cambiar(e.currentTarget.value)}><option value="base">Formación básica</option>{Object.entries(AREAS).map(([id, a]) => <option value={id}>{a.nombre}</option>)}</select>
        : c.tipo === 'opcion' ? <select value={String(v)} onChange={(e) => cambiar(e.currentTarget.value)}>{c.opciones!.map((o) => <option>{o}</option>)}</select>
        : c.tipo === 'requisito' ? <select value={String(v ?? '')} onChange={(e) => cambiar(e.currentTarget.value)}><option value="">Ninguno</option>{filas.filter((f) => f.id !== propia).map((f) => <option>{f.nombre}</option>)}</select>
        : <input {...(c.tipo === 'enlace' ? { inputMode: 'url', placeholder: 'https://' } : {})} {...comun} value={String(v ?? '')} onInput={(e) => cambiar(e.currentTarget.value)} />}
    </label>
  );
}

const nuevaFila = (d: Contenido): Valores => Object.fromEntries(d.campos.map((c) => [c.clave, { si: c.clave !== 'optativa', numero: c.minimo ?? 1, area: 'base', fecha: enBolivia(Date.now()).slice(0, 10), opcion: c.opciones?.[0], foto: null, paralelos: [] }[c.tipo as string] ?? '']));

export function Editor({ tipo }: { tipo: TipoContenido }) {
  const d: Contenido = CONTENIDOS[tipo], [filas, poner] = useState<Fila[]>(), [v, editar] = useState<Valores>(), [q, buscar] = useState(''), [borrar, preguntar] = useState(false), [bien, avisar] = useState('');
  const { hacer, ocupado, error, avisar: limpiar } = useHacer(), id = v?.id as number | undefined;
  const leer = async () => poner(await pedir('GET', `/panel/contenidos/${tipo}`));
  useEffect(() => { hacer(leer); }, []);
  const abrir = (x?: Valores) => { editar(x); preguntar(false); limpiar(''); avisar(''); scrollTo(0, 0); };
  const cerrar = (mensaje: string) => { abrir(); avisar(mensaje); };

  if (v) {
    return (
      <form class="hoja campos editor" onSubmit={(e) => { e.preventDefault(); hacer(async () => { await pedir(id ? 'PUT' : 'POST', `/panel/contenidos/${tipo}${id ? `/${id}` : ''}`, v); await leer(); cerrar('Guardado.'); }); }}>
        <h2>{id ? String(v[d.titulo]) || 'Sin título' : d.nuevo}</h2>{'donde' in v && <p>Se ve en: {String(v.donde)}.</p>}
        {d.campos.map((c) => <UnCampo key={c.clave} c={c} v={v[c.clave]} cambiar={(x) => editar({ ...v, [c.clave]: x })} filas={filas ?? []} propia={id} />)}
        {error && <Error_>{error}</Error_>}
        <div class="acciones"><button class="boton" disabled={ocupado}>Guardar</button><button type="button" class="boton claro" onClick={() => abrir()}>Volver sin guardar</button>
          {id && !d.fijo && (borrar ? <><span>¿Borrar {d.uno}? No se puede deshacer.</span><button type="button" class="boton peligro" disabled={ocupado} onClick={() => hacer(async () => { await pedir('DELETE', `/panel/contenidos/${tipo}/${id}`); await leer(); cerrar('Borrado.'); })}>Sí, borrar</button></> : <button type="button" class="texto" onClick={() => preguntar(true)}>Borrar</button>)}</div>
      </form>
    );
  }
  const visibles = filas?.filter((f) => String(f[d.titulo]).toLowerCase().includes(q.trim().toLowerCase()));
  return (
    <>
      <div class="filtros"><label class="buscar">Buscar<input type="search" value={q} onInput={(e) => buscar(e.currentTarget.value)} /></label>{!d.fijo && <button type="button" class="boton" onClick={() => abrir(nuevaFila(d))}>{d.nuevo}</button>}</div>
      <p class="bien" role="status">{bien}</p>{error && <Error_>{error}</Error_>}
      {visibles?.length === 0 && <p>No hay nada aquí.</p>}
      <ul class="lista hoja filas">{visibles?.map((f) => (
        <li key={f.id}>{'area' in f && <i class={String(f.area)} />}
          <button type="button" onClick={() => abrir({ ...f, ...(tipo === 'materias' && { paralelos: JSON.parse(String(f.paralelos)) }) })}>{f[d.titulo]}</button>
          <span>{tipo === 'noticias' ? (f.publicada ? String(f.fecha) : 'Borrador') : tipo === 'materias' ? (f.optativa ? 'Optativa' : `Semestre ${f.semestre}`) : tipo === 'productos' ? `Bs ${f.precio}${f.disponible ? '' : ', pausado'}` : tipo === 'cursos' ? f.tipo : tipo === 'paginas' ? f.donde : tipo === 'actividades' ? f.grupo : ''}</span>
          {((tipo === 'noticias' && f.publicada === 1) || tipo === 'materias') && <a href={tipo === 'noticias' ? aNoticia(String(f.slug)) : aMateria(String(f.slug))}>Ver</a>}
        </li>
      ))}</ul>
    </>
  );
}
