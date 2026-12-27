import { useEffect, useState } from 'preact/hooks';
import { achicar, ir, pedir } from '../lib/pedir';
import type { Pedido, Producto } from '../nucleo/api';
import { Entrar, Error_, Foto, useDatos, useHacer, useYo } from './comunes';

const CLAVE = 'psp-carrito';
const LIBRETA = 'M44 22h112a8 8 0 0 1 8 8v140a8 8 0 0 1-8 8H44Z';

export default function Tienda({ inicial }: { inicial: Producto[] }) {
  const productos = useDatos('/productos', inicial);
  const [carrito, poner] = useState<Record<string, number>>({}), [listo, empezar] = useState(false);
  const [yo, ponerYo] = useYo(), [paso, ir_] = useState<'carrito' | 'datos' | 'hecho'>('carrito'), [comprobante, elegir] = useState('');
  const { hacer, ocupado, error, avisar } = useHacer();
  useEffect(() => {
    try { const g = JSON.parse(localStorage.getItem(CLAVE) ?? '{}'); poner(Object.fromEntries(Object.entries(g ?? {}).filter(([, n]) => Number.isInteger(n) && (n as number) > 0).map(([k, n]) => [k, Math.min(20, n as number)]))); } catch { /* dato dañado: carrito vacío */ }
    empezar(true);
  }, []);
  useEffect(() => { if (listo) try { localStorage.setItem(CLAVE, JSON.stringify(carrito)); } catch { /* vale solo para esta visita */ } }, [carrito, listo]);

  const lineas = productos.filter((p) => carrito[p.id]), total = lineas.reduce((s, p) => s + p.precio * carrito[p.id], 0);
  const cambiar = (id: number, n: number) => {
    const cuantos = Math.min(20, (carrito[id] ?? 0) + n), resto: Record<string, number> = { ...carrito, [id]: cuantos };
    if (cuantos <= 0) delete resto[id];
    poner(resto); if (paso === 'hecho') ir_('carrito');
  };
  return (
    <div class="ancho tienda">
      <ul class="productos">{productos.map((p) => (
        <li key={p.id}>
          {p.foto ? <Foto id={p.foto} alt={p.nombre} class="foto" /> : (
            <svg viewBox="0 0 200 200" role="img" aria-label={`Dibujo de ${p.nombre.toLowerCase()}`} style={`background:${p.fondo}`}><path d={p.forma || LIBRETA} fill="#fff" stroke="#073442" stroke-width="5" stroke-linejoin="round" fill-rule="evenodd" /><image href={ir('/pulpi.webp')} x={p.nombre.startsWith('Taza') ? 56 : 66} y={p.nombre.startsWith('Bolsa') ? 95 : 72} width="68" height="61" /></svg>
          )}
          <h2>{p.nombre}</h2><p>{p.texto}</p><p class="precio">Bs {p.precio}</p>
          <button type="button" class="boton" disabled={!listo} aria-label={`Agregar ${p.nombre} al carrito`} onClick={() => cambiar(p.id, 1)}>Agregar</button>
        </li>
      ))}</ul>
      <aside aria-labelledby="t-carrito"><h2 id="t-carrito">Tu carrito</h2>
        {paso === 'hecho' ? <><p class="bien" role="status">Recibimos tu pedido. Cuando revisen el comprobante lo verás aprobado en tu cuenta.</p><a class="boton" href={ir('/cuenta#pedidos')}>Ver mis pedidos</a></> : lineas.length === 0 ? <p>Todavía está vacío. Agrega algo y lo verás aquí.</p> : (
          <>
            <ul>{lineas.map((p) => <li key={p.id}><span>{p.nombre}</span><button type="button" aria-label={`Quitar uno: ${p.nombre}`} onClick={() => cambiar(p.id, -1)}>−</button><b>{carrito[p.id]}</b><button type="button" aria-label={`Agregar uno: ${p.nombre}`} onClick={() => cambiar(p.id, 1)}>+</button></li>)}</ul>
            <p class="precio">Total: Bs {total}</p>
            {paso === 'carrito' ? <button type="button" class="boton" onClick={() => ir_('datos')}>Hacer el pedido</button>
              : !yo ? <Entrar titulo="Entra para pedir" alEntrar={ponerYo} /> : (
                <form class="campos" onSubmit={(e) => {
                  e.preventDefault();
                  const telefono = new FormData(e.currentTarget).get('telefono');
                  hacer(async () => { await pedir<Pedido>('POST', '/pedidos', { telefono, comprobante, lineas: Object.fromEntries(lineas.map((p) => [p.id, carrito[p.id]])) }); poner({}); elegir(''); ir_('hecho'); });
                }}>
                  <label>Teléfono<input name="telefono" type="tel" autocomplete="tel" required minLength={7} maxLength={20} /></label>
                  <label>Foto del comprobante de pago<input type="file" accept="image/*" required={!comprobante} onChange={(e) => { const f = e.currentTarget.files?.[0]; avisar(''); if (f) hacer(async () => elegir(await achicar(f))); }} /></label>
                  {comprobante && <img src={comprobante} alt="Tu comprobante" class="comprobante" />}
                  <p class="chico">Es un proyecto estudiantil: no pagues nada, sirve cualquier foto.</p>
                  <button class="boton" disabled={ocupado || !comprobante}>Enviar el pedido</button>
                </form>
              )}
          </>
        )}
        {error && <Error_>{error}</Error_>}
      </aside>
    </div>
  );
}
