import { useEffect, useRef, useState } from 'preact/hooks';
import { ir, pedir } from '../lib/pedir';
import type { Agenda, Cita } from '../nucleo/api';
import { ANTES, DURA, MOTIVOS, type Dia } from '../nucleo/citas';
import { Entrar, Error_, Pulpi, diaLargo, useDatos, useHacer, useYo } from './comunes';

const CORTOS = ['dom', 'lun', 'mar', 'mié', 'jue', 'vie', 'sáb'], MESES = ['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'sep', 'oct', 'nov', 'dic'];

/** Días y horas libres. Lo usan la página de citas y «cambiar la hora». */
export function ElegirHora({ dias, elegida, elegir }: { dias: Dia[]; elegida?: { fecha: string; hora: string }; elegir: (fecha: string, hora: string, con: number[]) => void }) {
  const [abierto, abrir] = useState(''), dia = dias.find((d) => d.fecha === abierto) ?? dias[0];
  if (!dia) return <p>No hay horas libres en las próximas semanas. Prueba con otra persona o vuelve mañana.</p>;
  const partes = [['En la mañana', dia.horas.filter((h) => h.hora < '12:30')], ['En la tarde', dia.horas.filter((h) => h.hora >= '12:30')]] as const;
  return (
    <div class="turnos">
      <div class="dias" role="group" aria-label="Día">{dias.map((d) => {
        const f = new Date(`${d.fecha}T12:00:00Z`);
        return <button type="button" key={d.fecha} aria-pressed={d === dia} aria-label={diaLargo(d.fecha)} onClick={() => abrir(d.fecha)}><small>{CORTOS[f.getUTCDay()]}</small><b>{f.getUTCDate()}</b><small>{MESES[f.getUTCMonth()]}</small></button>;
      })}</div>
      {partes.map(([titulo, horas]) => horas.length > 0 && (
        <div key={titulo}><h3>{titulo}</h3><div class="horas" role="group" aria-label={titulo}>{horas.map((h) => (
          <button type="button" key={h.hora} aria-pressed={elegida?.fecha === dia.fecha && elegida.hora === h.hora} onClick={() => elegir(dia.fecha, h.hora, h.con)}>{h.hora}</button>
        ))}</div></div>
      ))}
    </div>
  );
}

export default function Citas({ inicial }: { inicial: Agenda }) {
  const [agenda, ponerAgenda] = useState(inicial), fresca = useDatos('/agenda', inicial);
  const [con, elegirCon] = useState(0), [hora, elegirHora] = useState<{ fecha: string; hora: string; con: number }>(), [hecha, terminar] = useState<Cita>();
  const [yo, ponerYo] = useYo(), { hacer, ocupado, error, avisar } = useHacer(), confirmar = useRef<HTMLDivElement>(null);
  useEffect(() => ponerAgenda(fresca), [fresca]);
  const nombre = (id: number) => agenda.atienden.find((a) => a.id === id)?.nombre ?? '';
  const dias = agenda.dias.map((d) => ({ ...d, horas: d.horas.filter((h) => !con || h.con.includes(con)) })).filter((d) => d.horas.length);

  if (hecha) {
    return (
      <div class="ancho citas-hecha">
        <Pulpi><strong>Tu cita está pedida.</strong> {diaLargo(hecha.fecha)}, {hecha.hora}, con {hecha.nombreCon}. Cuando la confirmen lo verás en tu cuenta.</Pulpi>
        <div class="acciones"><a class="boton" href={ir('/cuenta')}>Ver mis citas</a><button type="button" class="boton claro" onClick={() => { terminar(undefined); elegirHora(undefined); }}>Pedir otra</button></div>
      </div>
    );
  }
  return (
    <div class="ancho armador citas">
      <div class="con">
        <fieldset><legend>¿Con quién?</legend>
          {[{ id: 0, nombre: 'Con quien esté libre', tema: 'Verás todas las horas' }, ...agenda.atienden].map((a) => (
            <label class="persona" key={a.id}><input type="radio" name="con" checked={con === a.id} onChange={() => { elegirCon(a.id); elegirHora(undefined); }} /><span><strong>{a.nombre}</strong>{a.tema}</span></label>
          ))}
        </fieldset>
        <ul class="puntos"><li>Cada cita dura {DURA} minutos.</li><li>Es gratis y confidencial: solo quien te atiende lee lo que escribas.</li><li>Puedes cambiarla o cancelarla hasta {ANTES} horas antes.</li></ul>
      </div>
      <section aria-label="Elegir la hora">
        <h2>Elige el día y la hora</h2>
        <ElegirHora dias={dias} elegida={hora} elegir={(fecha, h, quienes) => { elegirHora({ fecha, hora: h, con: con || quienes[0] }); avisar(''); requestAnimationFrame(() => confirmar.current?.scrollIntoView({ block: 'nearest', behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' })); }} />
        {hora && (
          <div class="confirmar" ref={confirmar}>
            <p class="resumen"><strong>{diaLargo(hora.fecha)}, {hora.hora}</strong> con {nombre(hora.con)}</p>
            {yo === undefined ? null : !yo ? <Entrar titulo="Entra para pedirla" alEntrar={ponerYo} /> : (
              <form class="campos" onSubmit={(e) => {
                e.preventDefault();
                const d = Object.fromEntries(new FormData(e.currentTarget));
                hacer(async () => {
                  try { const citas = await pedir<Cita[]>('POST', '/citas', { ...d, ...hora }); terminar(citas.find((c) => c.fecha === hora.fecha && c.hora === hora.hora && c.estado === 'pedida')); }
                  finally { pedir<Agenda>('GET', '/publico/agenda').then(ponerAgenda, () => {}); }
                });
              }}>
                <label>Motivo<select name="motivo" required>{MOTIVOS.map((m) => <option>{m}</option>)}</select></label>
                <fieldset class="modos"><legend>¿Cómo?</legend><label class="casilla"><input type="radio" name="modo" value="presencial" defaultChecked />En la universidad</label><label class="casilla"><input type="radio" name="modo" value="virtual" />Por videollamada</label></fieldset>
                <label>¿Quieres contar algo antes? <small>(opcional)</small><textarea name="nota" rows={3} maxLength={400} /></label>
                {error && <Error_>{error}</Error_>}
                <button class="boton" disabled={ocupado}>Pedir la cita</button>
              </form>
            )}
          </div>
        )}
      </section>
    </div>
  );
}
