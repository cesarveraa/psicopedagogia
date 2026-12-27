import { useEffect, useState } from 'preact/hooks';
import { ir, pedir, recordar, salir } from '../lib/pedir';
import type { Agenda, Cita, Pedido, Yo } from '../nucleo/api';
import { ANTES, ESTADOS, momentoDe } from '../nucleo/citas';
import { ElegirHora } from './Citas';
import { Entrar, Error_, cuando, diaLargo, useHacer, useYo } from './comunes';

export const ESTADO_PEDIDO = { nuevo: 'En revisión', aprobado: 'Aprobado', rechazado: 'Rechazado', entregado: 'Entregado' };

function UnaCita({ c, cambiar }: { c: Cita; cambiar: (c: Cita[]) => void }) {
  const [modo, poner] = useState<'' | 'mover' | 'cancelar'>(''), [agenda, traer] = useState<Agenda>(), [hora, elegir] = useState<{ fecha: string; hora: string }>();
  const { hacer, ocupado, error } = useHacer();
  const abierta = (c.estado === 'pedida' || c.estado === 'confirmada') && momentoDe(c.fecha, c.hora) > Date.now() + ANTES * 3600_000;
  const dias = agenda?.dias.map((d) => ({ ...d, horas: d.horas.filter((h) => h.con.includes(c.con)) })).filter((d) => d.horas.length);
  return (
    <li class="cita">
      <div class="cuando"><strong>{diaLargo(c.fecha)}</strong><b>{c.hora}</b></div>
      <div><p><strong>{c.nombreCon}</strong></p><p>{c.motivo}, {c.modo === 'virtual' ? 'por videollamada' : 'en la universidad'}</p></div>
      <span class={`estado ${c.estado}`}>{ESTADOS[c.estado]}</span>
      {abierta && !modo && <div class="acciones"><button type="button" class="texto" onClick={() => { poner('mover'); hacer(async () => traer(await pedir('GET', '/publico/agenda'))); }}>Cambiar la hora</button><button type="button" class="texto" onClick={() => poner('cancelar')}>Cancelar</button></div>}
      {modo === 'cancelar' && <div class="acciones entero"><span>¿Cancelar esta cita?</span><button type="button" class="boton peligro" disabled={ocupado} onClick={() => hacer(async () => { cambiar(await pedir('PUT', `/citas/${c.id}/cancelar`)); poner(''); })}>Sí, cancelar</button><button type="button" class="boton claro" onClick={() => poner('')}>No</button></div>}
      {modo === 'mover' && dias && <div class="entero campos"><ElegirHora dias={dias} elegida={hora} elegir={(fecha, h) => elegir({ fecha, hora: h })} /><div class="acciones"><button type="button" class="boton" disabled={!hora || ocupado} onClick={() => hacer(async () => { cambiar(await pedir('PUT', `/citas/${c.id}/mover`, hora)); poner(''); elegir(undefined); })}>Cambiar</button><button type="button" class="boton claro" onClick={() => poner('')}>Dejarla como está</button></div></div>}
      {error && <Error_>{error}</Error_>}
    </li>
  );
}

function Datos({ yo, poner }: { yo: Yo; poner: (y: Yo) => void }) {
  const { hacer, ocupado, error } = useHacer(), [bien, avisar] = useState('');
  return (
    <form class="campos" onSubmit={(e) => {
      e.preventDefault(); avisar('');
      const f = e.currentTarget;
      hacer(async () => { const r = await pedir<{ yo: Yo }>('PUT', '/yo', Object.fromEntries(new FormData(f))); recordar(r.yo); poner(r.yo); f.querySelectorAll<HTMLInputElement>('[type=password]').forEach((i) => { i.value = ''; }); avisar('Guardado.'); });
    }}>
      <label>Nombre<input name="nombre" defaultValue={yo.nombre} required minLength={2} maxLength={60} autocomplete="name" /></label>
      <label>Contraseña actual <small>(solo para cambiarla)</small><input name="clave" type="password" autocomplete="current-password" /></label>
      <label>Contraseña nueva<input name="nueva" type="password" minLength={8} autocomplete="new-password" /></label>
      {error && <Error_>{error}</Error_>}<p class="bien" role="status">{bien}</p>
      <button class="boton" disabled={ocupado}>Guardar</button>
    </form>
  );
}

export default function Cuenta() {
  const [yo, poner] = useYo(), [citas, ponerCitas] = useState<Cita[]>(), [pedidos, ponerPedidos] = useState<Pedido[]>();
  const { hacer, error } = useHacer();
  useEffect(() => {
    if (yo === null) { recordar(null); return; }
    if (!yo) return;
    recordar(yo);
    hacer(async () => { ponerCitas(await pedir('GET', '/citas')); ponerPedidos(await pedir('GET', '/pedidos')); if (location.hash) document.querySelector(location.hash)?.scrollIntoView(); });
  }, [yo?.id, yo === null]);
  if (yo === undefined) return <div class="ancho"><p role="status">Abriendo tu cuenta…</p></div>;
  if (!yo) return <div class="ancho"><Entrar alEntrar={poner} /></div>;
  return (
    <div class="ancho cuenta">
      <div class="acciones">
        {yo.rol !== 'persona' && <a class="boton" href={ir('/panel')}>Abrir el panel</a>}
        <button type="button" class="boton claro" onClick={() => hacer(async () => { await salir(); poner(null); })}>Cerrar sesión</button>
        {__DEMO__ && <button type="button" class="boton claro" onClick={async () => { const { empezarDeNuevo } = await import('../lib/local'); await empezarDeNuevo(); location.reload(); }}>Reiniciar la demostración</button>}
      </div>
      {error && <Error_>{error}</Error_>}
      <section aria-labelledby="citas"><h2 id="citas">Tus citas</h2>
        {citas?.length === 0 && <p>Todavía no pediste ninguna.</p>}
        <ul class="lista">{citas?.map((c) => <UnaCita key={c.id} c={c} cambiar={ponerCitas} />)}</ul>
        <a class="boton claro" href={ir('/citas')}>Pedir una cita</a>
      </section>
      <section aria-labelledby="pedidos"><h2 id="pedidos">Tus pedidos</h2>
        {pedidos?.length === 0 && <p>No hiciste pedidos en la tienda.</p>}
        <ul class="lista">{pedidos?.map((p) => <li class="cita" key={p.id}><div class="cuando"><strong>Bs {p.lineas.reduce((s, l) => s + l.precio * l.cantidad, 0)}</strong><small>{cuando(p.creado)}</small></div><div>{p.lineas.map((l) => <p>{l.cantidad} × {l.nombre}</p>)}{p.nota && <p><em>{p.nota}</em></p>}</div><span class={`estado ${p.estado}`}>{ESTADO_PEDIDO[p.estado]}</span></li>)}</ul>
      </section>
      <section aria-labelledby="datos"><h2 id="datos">Tus datos</h2><p>{yo.correo}</p><Datos yo={yo} poner={poner} /></section>
    </div>
  );
}
