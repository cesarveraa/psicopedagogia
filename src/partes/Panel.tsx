import { useEffect, useState } from 'preact/hooks';
import { ir, pedir, recordar } from '../lib/pedir';
import type { Atencion, Cita, Pedido, Resumen, Rol, Yo } from '../nucleo/api';
import { ESTADOS, enBolivia, momentoDe, sumarDias, type Atiende, type Bloque } from '../nucleo/citas';
import { type TipoContenido } from '../nucleo/contenidos';
import { Entrar, Error_, Foto, cuando, cuantos, diaLargo, useHacer, useYo } from './comunes';
import { ESTADO_PEDIDO } from './Cuenta';
import { Editor } from './Editor';

const ICONOS: Record<string, string> = {
  resumen: 'M4 13h6V4H4zM14 20h6V4h-6zM4 20h6v-3H4z', citas: 'M4 6h16v14H4zM4 10h16M8 3v4M16 3v4M9 15l2 2 4-4', atencion: 'M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18M12 7v5l3 2',
  paginas: 'M6 3h9l4 4v14H6zM15 3v4h4M9 12h7M9 16h5', actividades: 'M12 21v-9M12 12c0-4 3-6 7-6 0 4-3 6-7 6M12 15c0-3-3-5-6-5 0 3 3 5 6 5',
  noticias: 'M4 5h13v14H6a2 2 0 0 1-2-2zM17 9h3v8a2 2 0 0 1-2 2M7 9h7M7 13h7', comentarios: 'M4 5h16v11H10l-5 4v-4H4z', terminos: 'M12 6c-2-2-5-2-8-2v14c3 0 6 0 8 2 2-2 5-2 8-2V4c-3 0-6 0-8 2zM12 6v14',
  materias: 'M3 9l9-5 9 5-9 5zM7 11v5c3 2 7 2 10 0v-5', docentes: 'M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8M4 20c1-5 15-5 16 0', cursos: 'M12 15a5 5 0 1 0 0-10 5 5 0 0 0 0 10M9 14l-1 7 4-2 4 2-1-7',
  productos: 'M5 8h14l1 12H4zM9 8c0-5 6-5 6 0', pedidos: 'M4 7l8-4 8 4v10l-8 4-8-4zM4 7l8 4 8-4M12 11v10', frases: 'M5 6h14v9h-6l-4 4v-4H5z', cuentas: 'M9 11a3 3 0 1 0 0-6 3 3 0 0 0 0 6M3 19c0-5 12-5 12 0M16 11a3 3 0 1 0-1-6M17 14c3 0 4 2 4 5',
};
const Icono = ({ de }: { de: string }) => <svg viewBox="0 0 24 24" width="21" height="21" aria-hidden="true"><path d={ICONOS[de]} /></svg>;

const MENU: { id: string; nombre: string; soloAdmin?: boolean; cuenta?: 'porConfirmar' | 'comentarios' | 'pedidos' }[] = [
  { id: 'resumen', nombre: 'Resumen' }, { id: 'citas', nombre: 'Citas', cuenta: 'porConfirmar' }, { id: 'atencion', nombre: 'Horas de atención' },
  { id: 'noticias', nombre: 'Noticias', soloAdmin: true }, { id: 'comentarios', nombre: 'Comentarios', soloAdmin: true, cuenta: 'comentarios' }, { id: 'terminos', nombre: 'Psicopedia', soloAdmin: true },
  { id: 'paginas', nombre: 'Textos de las páginas', soloAdmin: true }, { id: 'actividades', nombre: 'Actividades', soloAdmin: true },
  { id: 'materias', nombre: 'Materias', soloAdmin: true }, { id: 'docentes', nombre: 'Docentes', soloAdmin: true }, { id: 'cursos', nombre: 'Posgrado y cursos', soloAdmin: true },
  { id: 'productos', nombre: 'Productos', soloAdmin: true }, { id: 'pedidos', nombre: 'Pedidos', soloAdmin: true, cuenta: 'pedidos' }, { id: 'frases', nombre: 'Frases de Pulpi', soloAdmin: true }, { id: 'cuentas', nombre: 'Cuentas', soloAdmin: true },
];

/** Lee algo del panel y deja una forma de volver a leerlo. */
function useLista<T>(ruta: string) {
  const [datos, poner] = useState<T>(), h = useHacer();
  const leer = () => h.hacer(async () => poner(await pedir<T>('GET', ruta)));
  useEffect(() => { poner(undefined); leer(); }, [ruta]);
  return { datos, leer, ...h };
}

function Inicio({ yo, r }: { yo: Yo; r?: Resumen }) {
  if (!r) return <p role="status">Contando…</p>;
  const tope = Math.max(1, ...r.semana.map((d) => d.citas));
  const cajas = [['citas', r.citasHoy, r.citasHoy === 1 ? 'cita hoy' : 'citas hoy', 'clinica'], ['citas', r.porConfirmar, 'por confirmar', 'laboral'], ...(yo.rol === 'admin' ? [['pedidos', r.pedidos, r.pedidos === 1 ? 'pedido nuevo' : 'pedidos nuevos', 'social'], ['comentarios', r.comentarios, 'comentarios por revisar', 'base'], ['noticias', r.noticias, 'noticias publicadas', 'educativa'], ['cuentas', r.cuentas, 'cuentas activas', 'clinica']] as const : [])] as const;
  return (
    <>
      <ul class="cajas">{cajas.map(([a, n, t, color]) => <li key={t}><a class={color} href={`#${a}`}><b>{n}</b>{t}</a></li>)}</ul>
      <section class="hoja"><h2>Citas de los próximos siete días</h2>
        <ol class="barras">{r.semana.map((d) => <li key={d.fecha}><b>{d.citas}</b><i style={`height:${(d.citas / tope) * 100}%`} /><span>{diaLargo(d.fecha).split(' ')[0]}</span></li>)}</ol>
      </section>
    </>
  );
}

function CitaPanel({ c, yo, cambio }: { c: Cita; yo: Yo; cambio: () => void }) {
  const { hacer, ocupado, error } = useHacer(), [apunte, escribir] = useState(c.apunte), [seguro, preguntar] = useState(false);
  const paso = momentoDe(c.fecha, c.hora) <= Date.now(), activa = c.estado === 'pedida' || c.estado === 'confirmada';
  const poner = (datos: Partial<Cita>) => hacer(async () => { await pedir('PUT', `/panel/citas/${c.id}`, datos); preguntar(false); cambio(); });
  return (
    <li class="cita">
      <div class="cuando"><b>{c.hora}</b></div>
      <div><p><strong>{c.nombreQuien}</strong> <a href={`mailto:${c.correoQuien}`}>{c.correoQuien}</a></p>
        <p>{yo.rol === 'admin' ? `Con ${c.nombreCon}, ` : `${c.motivo}, `}{c.modo === 'virtual' ? 'por videollamada' : 'en la universidad'}</p>{c.nota && <p class="cita-nota">{c.nota}</p>}</div>
      <span class={`estado ${c.estado}`}>{ESTADOS[c.estado]}</span>
      {c.estado !== 'cancelada' && <div class="acciones entero">
        {!paso && c.estado === 'pedida' && <button type="button" class="boton" disabled={ocupado} onClick={() => poner({ estado: 'confirmada' })}>Confirmar</button>}
        {paso && c.estado !== 'atendida' && <button type="button" class="boton" disabled={ocupado} onClick={() => poner({ estado: 'atendida' })}>Vino</button>}
        {paso && c.estado !== 'falto' && <button type="button" class="boton claro" disabled={ocupado} onClick={() => poner({ estado: 'falto' })}>No vino</button>}
        {!paso && activa && (seguro ? <><span>¿Cancelar la cita?</span><button type="button" class="boton peligro" disabled={ocupado} onClick={() => poner({ estado: 'cancelada' })}>Sí, cancelar</button><button type="button" class="boton claro" onClick={() => preguntar(false)}>No</button></> : <button type="button" class="boton claro" onClick={() => preguntar(true)}>Cancelar</button>)}
      </div>}
      {yo.rol === 'atiende' && c.estado !== 'cancelada' && <details class="entero"><summary>{c.apunte ? 'Tu apunte' : 'Agregar un apunte'}</summary>
        <div class="campos"><label><span class="oculto">Apunte</span><textarea rows={4} maxLength={2000} value={apunte} onInput={(e) => escribir(e.currentTarget.value)} /></label><p class="chico">Solo lo lees tú.</p><button type="button" class="boton claro" disabled={ocupado || apunte === c.apunte} onClick={() => poner({ apunte })}>Guardar el apunte</button></div></details>}
      {error && <Error_>{error}</Error_>}
    </li>
  );
}

function CitasPanel({ yo, cambio }: { yo: Yo; cambio: () => void }) {
  const { datos, leer, error } = useLista<Cita[]>('/panel/citas'), [ver, elegir] = useState<'porVenir' | 'pasadas'>('porVenir');
  const hoy = enBolivia(Date.now()).slice(0, 10);
  const lista = (datos ?? []).filter((c) => (ver === 'porVenir' ? c.fecha >= hoy && c.estado !== 'cancelada' : c.fecha < hoy || c.estado === 'cancelada'));
  const fechas = [...new Set(lista.map((c) => c.fecha))].sort((a, b) => (ver === 'porVenir' ? a.localeCompare(b) : b.localeCompare(a)));
  return (
    <>
      <div class="pestanas" role="group" aria-label="Cuáles ver"><button type="button" aria-pressed={ver === 'porVenir'} onClick={() => elegir('porVenir')}>Por venir</button><button type="button" aria-pressed={ver === 'pasadas'} onClick={() => elegir('pasadas')}>Pasadas y canceladas</button></div>
      {error && <Error_>{error}</Error_>}
      {datos && fechas.length === 0 && <p>No hay citas aquí.</p>}
      {fechas.map((f) => <section class="hoja" key={f}><h2>{f === hoy ? 'Hoy, ' : f === sumarDias(hoy, 1) ? 'Mañana, ' : ''}{diaLargo(f)}</h2><ul class="lista">{lista.filter((c) => c.fecha === f).map((c) => <CitaPanel key={c.id} c={c} yo={yo} cambio={() => { leer(); cambio(); }} />)}</ul></section>)}
    </>
  );
}

const SEMANA = ['Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes', 'Sábado', 'Domingo'];
function UnaAtencion({ id }: { id: number }) {
  const { datos, hacer, ocupado, error } = useLista<Atencion>(`/panel/atencion/${id}`), [a, poner] = useState<Atencion>(), [bien, avisar] = useState(''), [fecha, elegir] = useState('');
  useEffect(() => poner(datos), [datos]);
  if (!a) return error ? <Error_>{error}</Error_> : <p role="status">Abriendo…</p>;
  const cambiar = (c: Partial<Atencion>) => { poner({ ...a, ...c }); avisar(''); };
  const bloque = (b: Bloque, c: Partial<Bloque>) => cambiar({ bloques: a.bloques.map((x) => (x === b ? { ...x, ...c } : x)) });
  return (
    <form class="hoja campos" onSubmit={(e) => { e.preventDefault(); hacer(async () => { const r = await pedir<Atencion>('PUT', `/panel/atencion/${id}`, a); poner(r); avisar(r.chocan ? `Guardado. Ojo: ${cuantos(r.chocan, 'cita ya dada quedó', 'citas ya dadas quedaron')} fuera de este horario y sigue en pie hasta que la canceles.` : 'Guardado.'); }); }}>
      <label>En qué ayudas<input value={a.tema} maxLength={80} required onInput={(e) => cambiar({ tema: e.currentTarget.value })} /></label>
      <fieldset><legend>Cada semana</legend>
        <ul class="atencion">{SEMANA.map((nombre, dia) => (
          <li key={dia}><strong>{nombre}</strong><div>
            {a.bloques.filter((b) => b.dia === dia).map((b, i) => <span class="tramo" key={i}><input type="time" aria-label={`${nombre}, desde`} value={b.desde} required onChange={(e) => bloque(b, { desde: e.currentTarget.value })} />a<input type="time" aria-label={`${nombre}, hasta`} value={b.hasta} required onChange={(e) => bloque(b, { hasta: e.currentTarget.value })} /><button type="button" class="texto" aria-label={`Quitar ${nombre} de ${b.desde} a ${b.hasta}`} onClick={() => cambiar({ bloques: a.bloques.filter((x) => x !== b) })}>Quitar</button></span>)}
            <button type="button" class="texto" onClick={() => cambiar({ bloques: [...a.bloques, a.bloques.some((b) => b.dia === dia) ? { dia, desde: '14:30', hasta: '18:15' } : { dia, desde: '09:00', hasta: '12:00' }] })}>Agregar horas</button>
          </div></li>
        ))}</ul>
      </fieldset>
      <fieldset><legend>Días que no atiendes</legend>
        <ul class="fichas">{a.ausencias.map((f) => <li key={f}>{diaLargo(f)} <button type="button" class="texto" aria-label={`Quitar ${diaLargo(f)}`} onClick={() => cambiar({ ausencias: a.ausencias.filter((x) => x !== f) })}>Quitar</button></li>)}</ul>
        <div class="acciones"><label class="junto"><span class="oculto">Fecha</span><input type="date" value={fecha} min={enBolivia(Date.now()).slice(0, 10)} onChange={(e) => elegir(e.currentTarget.value)} /></label><button type="button" class="boton claro" disabled={!fecha || a.ausencias.includes(fecha)} onClick={() => { cambiar({ ausencias: [...a.ausencias, fecha].sort() }); elegir(''); }}>Agregar el día</button></div>
      </fieldset>
      {error && <Error_>{error}</Error_>}<p class="bien" role="status">{bien}</p>
      <button class="boton" disabled={ocupado}>Guardar</button>
    </form>
  );
}
interface CuentaPanel extends Atiende { correo: string; rol: Rol; activa: number; creada: number }
function AtencionPanel({ yo }: { yo: Yo }) {
  const [quienes, traer] = useState<CuentaPanel[]>(), [id, elegir] = useState(yo.rol === 'atiende' ? yo.id : 0);
  useEffect(() => { if (yo.rol === 'admin') pedir<CuentaPanel[]>('GET', '/panel/cuentas').then((l) => { const a = l.filter((c) => c.rol === 'atiende'); traer(a); if (a[0]) elegir(a[0].id); }, () => traer([])); }, []);
  return (
    <>
      {quienes && (quienes.length ? <label class="junto">De quién <select value={id} onChange={(e) => elegir(Number(e.currentTarget.value))}>{quienes.map((q) => <option value={q.id}>{q.nombre}</option>)}</select></label> : <p>Nadie atiende citas todavía. En «Cuentas», dale a alguien el permiso «Atiende citas».</p>)}
      {id > 0 && <UnaAtencion key={id} id={id} />}
    </>
  );
}

function PedidoPanel({ p, cambio }: { p: Pedido; cambio: () => void }) {
  const { hacer, ocupado, error } = useHacer(), [nota, escribir] = useState(p.nota);
  const poner = (estado: Pedido['estado']) => hacer(async () => { await pedir('PUT', `/panel/pedidos/${p.id}`, { estado, nota }); cambio(); });
  return (
    <li class="pedido hoja">
      <p class="quien"><strong>{p.nombre}</strong><span class={`estado ${p.estado}`}>{ESTADO_PEDIDO[p.estado]}</span></p>
      <p>{cuando(p.creado)}. <a href={`mailto:${p.correo}`}>{p.correo}</a>, {p.telefono}</p>
      <ul>{p.lineas.map((l) => <li>{l.cantidad} × {l.nombre}, Bs {l.precio * l.cantidad}</li>)}</ul>
      <p class="precio">Bs {p.lineas.reduce((s, l) => s + l.precio * l.cantidad, 0)}</p>
      {p.comprobante ? <details><summary>Ver el comprobante</summary><Foto id={p.comprobante} alt={`Comprobante de ${p.nombre}`} class="comprobante" /></details> : <p class="chico">Sin comprobante.</p>}
      <label>Nota para quien pidió<input value={nota} maxLength={300} onInput={(e) => escribir(e.currentTarget.value)} /></label>
      <div class="acciones">
        {p.estado !== 'aprobado' && p.estado !== 'entregado' && <button type="button" class="boton" disabled={ocupado} onClick={() => poner('aprobado')}>Aprobar</button>}
        {p.estado === 'aprobado' && <button type="button" class="boton" disabled={ocupado} onClick={() => poner('entregado')}>Marcar entregado</button>}
        {p.estado === 'nuevo' && <button type="button" class="boton claro" disabled={ocupado} onClick={() => poner('rechazado')}>Rechazar</button>}
        {nota !== p.nota && <button type="button" class="boton claro" disabled={ocupado} onClick={() => poner(p.estado)}>Guardar la nota</button>}
      </div>
      {error && <Error_>{error}</Error_>}
    </li>
  );
}
function PedidosPanel({ cambio }: { cambio: () => void }) {
  const { datos, leer, error } = useLista<Pedido[]>('/panel/pedidos'), [q, buscar] = useState(''), [estado, elegir] = useState('');
  const lista = (datos ?? []).filter((p) => (!estado || p.estado === estado) && `${p.nombre} ${p.correo}`.toLowerCase().includes(q.trim().toLowerCase()));
  return (
    <>
      <div class="filtros"><label class="buscar">Buscar<input type="search" value={q} onInput={(e) => buscar(e.currentTarget.value)} placeholder="Nombre o correo" /></label><label>Estado<select value={estado} onChange={(e) => elegir(e.currentTarget.value)}><option value="">Todos</option>{Object.entries(ESTADO_PEDIDO).map(([k, t]) => <option value={k}>{t}</option>)}</select></label></div>
      {error && <Error_>{error}</Error_>}{datos && lista.length === 0 && <p>No hay pedidos aquí.</p>}
      <ul class="pedidos">{lista.map((p) => <PedidoPanel key={`${p.id}${p.estado}`} p={p} cambio={() => { leer(); cambio(); }} />)}</ul>
    </>
  );
}

function ComentariosPanel({ cambio }: { cambio: () => void }) {
  const { datos, leer, hacer, ocupado, error } = useLista<{ id: number; texto: string; creado: number; estado: 'espera' | 'visible' | 'oculto'; nombre: string; titulo: string }[]>('/panel/comentarios');
  const poner = (tarea: () => Promise<unknown>) => hacer(async () => { await tarea(); await leer(); cambio(); });
  return (
    <>
      {error && <Error_>{error}</Error_>}{datos?.length === 0 && <p>Nadie comentó todavía.</p>}
      <ul class="lista hoja">{datos?.map((c) => (
        <li class="cita" key={c.id}><div><p><strong>{c.nombre}</strong> en «{c.titulo}», {cuando(c.creado)}</p><p>{c.texto}</p></div>
          <span class={`estado ${c.estado === 'espera' ? 'pedida' : c.estado === 'visible' ? 'confirmada' : 'cancelada'}`}>{{ espera: 'Por revisar', visible: 'Publicado', oculto: 'Oculto' }[c.estado]}</span>
          <div class="acciones entero">{c.estado !== 'visible' && <button type="button" class="boton" disabled={ocupado} onClick={() => poner(() => pedir('PUT', `/panel/comentarios/${c.id}`, { estado: 'visible' }))}>Publicar</button>}{c.estado !== 'oculto' && <button type="button" class="boton claro" disabled={ocupado} onClick={() => poner(() => pedir('PUT', `/panel/comentarios/${c.id}`, { estado: 'oculto' }))}>Ocultar</button>}<button type="button" class="texto" disabled={ocupado} onClick={() => poner(() => pedir('DELETE', `/comentarios/${c.id}`))}>Borrar</button></div>
        </li>
      ))}</ul>
    </>
  );
}

function CuentasPanel({ yo }: { yo: Yo }) {
  const { datos, leer, hacer, ocupado, error } = useLista<CuentaPanel[]>('/panel/cuentas'), [clave, mostrar] = useState<{ nombre: string; clave: string }>(), [q, buscar] = useState('');
  const poner = (c: CuentaPanel, d: Partial<CuentaPanel>) => hacer(async () => { await pedir('PUT', `/panel/cuentas/${c.id}`, { rol: c.rol, activa: c.activa, ...d }); await leer(); });
  return (
    <>
      <label class="buscar">Buscar<input type="search" value={q} onInput={(e) => buscar(e.currentTarget.value)} placeholder="Nombre o correo" /></label>
      {error && <Error_>{error}</Error_>}
      {clave && <p class="aviso" role="status">La contraseña nueva de {clave.nombre} es <code>{clave.clave}</code>. Dásela en persona y dile que la cambie. No se vuelve a mostrar.</p>}
      <div class="tabla hoja"><table><thead><tr><th scope="col">Persona</th><th scope="col">Permiso</th><th scope="col">Cuenta</th></tr></thead>
        <tbody>{datos?.filter((c) => `${c.nombre} ${c.correo}`.toLowerCase().includes(q.trim().toLowerCase())).map((c) => (
          <tr key={c.id}><th scope="row">{c.nombre}<br /><small>{c.correo}</small></th>
            <td>{c.id === yo.id ? 'Administración (tú)' : <select aria-label={`Permiso de ${c.nombre}`} value={c.rol} disabled={ocupado} onChange={(e) => { const s = e.currentTarget, rol = s.value as Rol; poner(c, { rol }); s.value = c.rol; }}><option value="persona">Persona</option><option value="atiende">Atiende citas</option><option value="admin">Administración</option></select>}</td>
            <td>{c.id !== yo.id && <div class="acciones"><button type="button" class="texto" disabled={ocupado} onClick={() => poner(c, { activa: c.activa ? 0 : 1 })}>{c.activa ? 'Pausar' : 'Reactivar'}</button><button type="button" class="texto" disabled={ocupado} onClick={() => hacer(async () => mostrar({ nombre: c.nombre, ...(await pedir<{ clave: string }>('POST', `/panel/cuentas/${c.id}/clave`)) }))}>Dar otra contraseña</button></div>}</td></tr>
        ))}</tbody></table></div>
    </>
  );
}

export default function Panel() {
  const [yo, poner] = useYo(), [r, contar] = useState<Resumen>(), [abierto, abrir] = useState(false);
  const leida = () => location.hash.slice(1).split('/')[0] || 'resumen', [cual, ver] = useState(leida);
  useEffect(() => { const f = () => { ver(leida()); abrir(false); scrollTo(0, 0); }; addEventListener('hashchange', f); return () => removeEventListener('hashchange', f); }, []);
  const equipo = yo && yo.rol !== 'persona', refrescar = () => { pedir<Resumen>('GET', '/panel/resumen').then(contar, () => {}); };
  useEffect(() => { if (yo) recordar(yo); if (equipo) refrescar(); }, [yo?.id, cual]);
  if (yo === undefined) return <div class="ancho"><p role="status">Abriendo el panel…</p></div>;
  if (!yo) return <div class="ancho"><Entrar titulo="Entra al panel" alEntrar={poner} /></div>;
  if (!equipo) return <div class="ancho"><h1>Este es el panel del equipo</h1><p>Tu cuenta no tiene permiso para entrar.</p><a class="boton" href={ir('/cuenta')}>Ir a mi cuenta</a></div>;
  const menu = MENU.filter((m) => !m.soloAdmin || yo.rol === 'admin'), aqui = menu.find((m) => m.id === cual) ?? menu[0];
  return (
    <div class="panel">
      <aside class={abierto ? 'abierto' : ''}>
        <button type="button" class="boton claro abrir-menu" aria-expanded={abierto} onClick={() => abrir(!abierto)}>{aqui.nombre}<svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true"><path d="M6 9l6 6 6-6" /></svg></button>
        <nav aria-label="Panel"><p>Menú principal</p>{menu.map((m) => <a key={m.id} href={`#${m.id}`} aria-current={m === aqui ? 'page' : undefined}><Icono de={m.id} />{m.nombre}{m.cuenta && r && r[m.cuenta] > 0 && <b>{r[m.cuenta]}</b>}</a>)}</nav>
      </aside>
      <div class="cuerpo">
        <h1>{aqui.nombre}</h1>
        {aqui.id === 'resumen' ? <Inicio yo={yo} r={r} /> : aqui.id === 'citas' ? <CitasPanel yo={yo} cambio={refrescar} /> : aqui.id === 'atencion' ? <AtencionPanel yo={yo} />
          : aqui.id === 'pedidos' ? <PedidosPanel cambio={refrescar} /> : aqui.id === 'comentarios' ? <ComentariosPanel cambio={refrescar} /> : aqui.id === 'cuentas' ? <CuentasPanel yo={yo} />
          : <Editor key={aqui.id} tipo={aqui.id as TipoContenido} />}
      </div>
    </div>
  );
}
