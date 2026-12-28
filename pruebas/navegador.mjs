/**
 * Recorrido completo en Chrome, igual para las dos versiones:
 *   node pruebas/navegador.mjs            el servidor de dist/
 *   node pruebas/navegador.mjs demo       la demostración de dist-demo/, en una subcarpeta como en GitHub Pages
 * Con FOTOS=carpeta guarda las capturas del README.
 */
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, statSync } from 'node:fs';
import { createServer } from 'node:http';
import { tmpdir } from 'node:os';
import { extname, join } from 'node:path';
import { chromium } from 'playwright-core';

const demo = process.argv[2] === 'demo', { FOTOS } = process.env;
const PUERTO = demo ? 3942 : 3941, BASE = demo ? '/psicopedagogia' : '', URL_ = `http://127.0.0.1:${PUERTO}${BASE}`;
const carpeta = mkdtempSync(join(tmpdir(), 'psicopedagogia-'));
if (FOTOS) mkdirSync(FOTOS, { recursive: true });

const TIPOS = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css', '.wasm': 'application/wasm', '.webp': 'image/webp', '.png': 'image/png', '.svg': 'image/svg+xml', '.woff2': 'font/woff2' };
let cerrar;
if (demo) {
  const servidor = createServer((q, r) => {
    const ruta = decodeURIComponent(new URL(q.url, URL_).pathname);
    const local = join('dist-demo', ruta.startsWith(`${BASE}/`) || ruta === BASE ? ruta.slice(BASE.length) : '/no-existe');
    if (existsSync(local) && statSync(local).isDirectory() && !ruta.endsWith('/')) return r.writeHead(301, { location: `${ruta}/` }).end();
    const archivo = [local, `${local}.html`, join(local, 'index.html')].find((a) => existsSync(a) && statSync(a).isFile());
    r.writeHead(archivo ? 200 : 404, { 'content-type': TIPOS[extname(archivo ?? '404.html')] ?? 'application/octet-stream' }).end(readFileSync(archivo ?? 'dist-demo/404.html'));
  }).listen(PUERTO, '127.0.0.1');
  cerrar = () => servidor.close();
} else {
  const servidor = spawn(process.execPath, ['dist/server/entry.mjs'], { env: { ...process.env, HOST: '127.0.0.1', PORT: String(PUERTO), EJEMPLOS: '1', BASE_DATOS: join(carpeta, 'prueba.db') }, stdio: ['ignore', 'ignore', 'inherit'] });
  cerrar = () => servidor.kill();
}
for (let i = 0; ; i++) {
  if (await fetch(demo ? `${URL_}/` : `${URL_}/salud`).then((r) => r.ok, () => false)) break;
  if (i > 60) { cerrar(); throw new Error('No arrancó. ¿Falta npm run build o npm run build:demo?'); }
  await new Promise((r) => setTimeout(r, 250));
}

const navegador = await chromium.launch({ channel: 'chrome' });
const contexto = await navegador.newContext({ viewport: { width: 1280, height: 860 }, locale: 'es-BO', timezoneId: 'America/La_Paz', reducedMotion: 'reduce' });
contexto.setDefaultTimeout(8_000);
const p = await contexto.newPage(), errores = [];
p.on('pageerror', (e) => errores.push(e.message));
p.on('response', (r) => { if (r.status() >= 400 && r.url().startsWith(URL_) && !r.url().endsWith('/no-existe') && !r.url().endsWith('/api/sesion')) errores.push(`${r.status()} ${r.url()}`); });

let pasos = 0;
const paso = async (nombre, hacer) => { await hacer(); pasos++; console.log(`  ✓ ${nombre}`); };
const ir = async (ruta) => { await p.goto('about:blank'); await p.goto(URL_ + ruta); };
const boton = (n, dentro = p) => dentro.getByRole('button', { name: n, exact: true });
const ver = (t, dentro = p) => dentro.getByText(t).first().waitFor();
const foto = async (nombre, o = {}) => { if (FOTOS) { await p.waitForLoadState('networkidle'); await p.evaluate(() => document.fonts.ready); await p.screenshot({ path: join(FOTOS, `${nombre}.png`), ...o }); } };
const cabe = async (donde) => { const sobra = await p.evaluate(() => document.documentElement.scrollWidth - innerWidth); assert.ok(sobra <= 0, `${donde} se sale ${sobra} px`); };
async function entrar(correo, clave = 'pulpi-2024') {
  await ir('/cuenta');
  await p.locator('main').getByText(/Cerrar sesión|Entra a tu cuenta/).first().waitFor();
  if (await boton('Cerrar sesión').count()) await boton('Cerrar sesión').click();
  await p.getByLabel('Correo').fill(correo); await p.getByLabel('Contraseña').fill(clave);
  await boton('Entrar').click(); await boton('Cerrar sesión').waitFor();
}
const NORA = ['nora@example.com', 'clave-de-nora'];

try {
  console.log(demo ? 'Demostración' : 'Servidor');
  await paso('Las páginas públicas caben en 1280, 390 y 320 px', async () => {
    for (const ancho of [1280, 390, 320]) {
      await p.setViewportSize({ width: ancho, height: 860 });
      for (const r of ['/', '/carrera', '/posgrado', '/nosotros', '/sce', '/zona', '/iglesia', '/semillas', '/horarios', '/citas', '/noticias', '/psicopedia', '/tienda', '/cuenta', '/noticias/feria-de-juegos-que-ensenan', '/materias/didactica-general']) {
        await p.goto(URL_ + r); await p.locator('h1').first().waitFor(); await cabe(`${r} a ${ancho}`);
      }
    }
    await p.setViewportSize({ width: 1280, height: 860 });
    await ir('/'); await foto('inicio'); await ir('/carrera'); await foto('carrera'); await p.locator('#malla').evaluate((e) => e.scrollIntoView()); await foto('malla'); await ir('/sce'); await foto('sce');
    await p.goto(`${URL_}/no-existe`); await ver('Aquí no hay nada');
  });

  await paso('El menú abre cada sección, y el buscador lleva a las noticias', async () => {
    await ir('/');
    const abrir = (t) => p.locator('.cabecera summary', { hasText: t }).click();
    await abrir('Formación'); await abrir('Investigación');
    assert.equal(await p.locator('.cabecera details[open]').count(), 1, 'Quedó más de un submenú abierto');
    await p.keyboard.press('Escape'); assert.equal(await p.locator('.cabecera details[open]').count(), 0);
    await abrir('Investigación'); await p.locator('.cabecera').getByRole('link', { name: 'SCE' }).click();
    await p.getByRole('heading', { name: 'Sociedad Científica Estudiantil' }).waitFor();
    await p.getByLabel('Buscar en las noticias').fill('miedo'); await p.keyboard.press('Enter');
    await p.locator('.nota').first().waitFor(); await p.waitForFunction(() => document.querySelectorAll('.nota').length === 1); await ver('Taller: leer sin miedo');
  });

  await paso('Las tarjetas giran con el teclado y la malla marca los requisitos', async () => {
    await ir('/nosotros'); const mision = p.locator('.giro').first();
    await mision.getByRole('button', { name: 'Misión' }).press('Enter'); await boton('Dar la vuelta', mision).waitFor();
    await ver('Formar profesionales psicopedagogos', mision); await boton('Dar la vuelta', mision).press('Enter'); await mision.getByRole('button', { name: 'Misión' }).waitFor();
    await ir('/carrera'); await p.locator('.casillero', { hasText: 'Didáctica General' }).first().waitFor();
    await p.locator('a.casillero[href*="didactica-general"]').hover();
    await p.locator('.casillero.antes', { hasText: 'Teorías del Aprendizaje' }).waitFor(); await p.locator('.casillero.despues', { hasText: 'Currículo y Planificación' }).waitFor();
  });

  await paso('Alguien nuevo elige una hora, crea su cuenta y pide la cita', async () => {
    await ir('/citas');
    await p.getByRole('radio', { name: /Teresa Aliaga/ }).check();
    await p.locator('.dias button').nth(3).click(); await p.locator('.horas button').first().click();
    await boton('No tengo cuenta, quiero crear una').click();
    await p.getByLabel('Nombre').fill('Nora Mamani'); await p.getByLabel('Correo').fill(NORA[0]); await p.getByLabel(/^Contraseña/).fill(NORA[1]);
    await boton('Crear cuenta').click();
    await p.getByLabel('Motivo').selectOption({ index: 1 }); await p.getByLabel(/contar algo antes/).fill('Es la primera vez que pido ayuda.');
    await foto('citas');
    await boton('Pedir la cita').click(); await ver('Tu cita está pedida.');
    await p.getByRole('link', { name: 'Ver mis citas' }).click(); await ver('Por confirmar');
  });

  await paso('Teresa la ve en su agenda, la confirma y deja un apunte', async () => {
    await entrar('teresa@example.com'); await ir('/panel#citas');
    const cita = p.locator('.cita', { hasText: 'Nora Mamani' });
    await ver('Es la primera vez que pido ayuda.', cita); await foto('agenda');
    await boton('Confirmar', cita).click(); await ver('Confirmada', cita);
    await cita.getByText('Agregar un apunte').click(); await cita.locator('textarea').fill('Traer sus notas.');
    await boton('Guardar el apunte', cita).click(); await ver('Tu apunte', cita);
  });

  await paso('La administración ve el día y la hora, pero no el motivo ni lo que escribió', async () => {
    await entrar('admin@example.com'); await ir('/panel#citas');
    const cita = p.locator('.cita', { hasText: 'Nora Mamani' });
    await ver('Con Teresa Aliaga', cita);
    const texto = await p.locator('.cuerpo').innerText();
    for (const t of ['primera vez', 'Traer sus notas', 'Me cuesta estudiar']) assert.ok(!texto.includes(t), `Se ve «${t}»`);
    await ir('/panel'); await p.locator('.cajas b').first().waitFor(); await foto('panel');
  });

  await paso('Publica una noticia y todos la leen', async () => {
    await ir('/panel#noticias'); await boton('Nueva noticia').click();
    await p.getByLabel('Título', { exact: true }).fill('Una noticia de la prueba'); await p.getByLabel(/^Resumen/).fill('Un resumen corto para la tarjeta.');
    await p.getByRole('textbox', { name: 'Texto', exact: true }).fill('Hola **a todos** <img src=x onerror=alert(1)>');
    await p.locator('.campo-foto input[type=file]').setInputFiles('public/pulpi.webp'); await p.locator('.campo-foto img').waitFor();
    await boton('Guardar').click(); await ver('Guardado.');
    await p.locator('.filas li', { hasText: 'Una noticia de la prueba' }).getByRole('link', { name: 'Ver' }).click();
    await p.locator('.escrito strong', { hasText: 'a todos' }).waitFor();
    assert.equal(await p.locator('.escrito img').count(), 0, 'El texto metió una etiqueta');
    await p.waitForFunction(() => [...document.querySelectorAll('.lectura img')].every((i) => i.naturalWidth > 0));
    await ir('/noticias'); await ver('Una noticia de la prueba');
  });

  await paso('Cambia un texto de la SCE y agrega una actividad con foto', async () => {
    await ir('/panel#paginas'); await boton('Sociedad Científica Estudiantil').click();
    assert.equal(await boton('Borrar').count(), 0, 'Un texto fijo se puede borrar');
    await p.getByRole('textbox', { name: 'Texto', exact: true }).fill('Investigamos **de lunes a sábado**.'); await boton('Guardar').click(); await ver('Guardado.');
    await ir('/panel#actividades'); await boton('Nueva actividad').click();
    await p.getByLabel('Título', { exact: true }).fill('Actividad de la prueba'); await p.getByLabel('Tema').fill('Ensayo'); await p.getByLabel('De qué trata').fill('Se guarda y se ve.');
    await p.locator('.campo-foto input[type=file]').setInputFiles('public/pulpi.webp'); await p.locator('.campo-foto img').waitFor();
    await boton('Guardar').click(); await ver('Guardado.');
    await ir('/sce'); await ver('de lunes a sábado');
    const tarjeta = p.locator('.giro', { hasText: 'Actividad de la prueba' }); await tarjeta.scrollIntoViewIfNeeded();
    await p.waitForFunction(() => [...document.querySelectorAll('.giro .foto')].some((i) => i.naturalWidth > 0));
    await tarjeta.locator('.frente').click(); await ver('Se guarda y se ve.', tarjeta);
  });

  await paso('Nora comenta, y se publica cuando lo revisan', async () => {
    await entrar(...NORA); await ir('/noticias/feria-de-juegos-que-ensenan');
    await p.getByLabel('Tu comentario').fill('¿Se repite en marzo?'); await boton('Enviar').click(); await ver('Lo están revisando');
    await entrar('admin@example.com');
    await ir('/noticias/feria-de-juegos-que-ensenan'); await ver('Luis Choque');
    await ir('/panel#comentarios'); const c = p.locator('.cita', { hasText: '¿Se repite en marzo?' }); await boton('Publicar', c).click(); await ver('Publicado', c);
    await ir('/cuenta'); await boton('Cerrar sesión').click(); await ver('Entra a tu cuenta');
    await ir('/noticias/feria-de-juegos-que-ensenan'); await ver('¿Se repite en marzo?');
  });

  await paso('Hace un pedido con comprobante y se lo aprueban', async () => {
    await entrar(...NORA); await ir('/tienda');
    await boton('Agregar Taza de estudio al carrito').click(); await boton('Agregar uno: Taza de estudio').click(); await ver('Total: Bs 80'); await foto('tienda');
    await boton('Hacer el pedido').click(); await p.getByLabel('Teléfono').fill('70000000');
    await p.getByLabel(/comprobante de pago/).setInputFiles('public/pulpi.webp'); await p.getByAltText('Tu comprobante').waitFor();
    await boton('Enviar el pedido').click(); await ver('Recibimos tu pedido');
    await entrar('admin@example.com'); await ir('/panel#pedidos');
    const pedido = p.locator('.pedido', { hasText: 'Nora Mamani' }); await pedido.getByText('Ver el comprobante').click();
    await p.waitForFunction(() => [...document.querySelectorAll('.pedido details[open] img')].some((i) => i.naturalWidth > 0));
    await boton('Aprobar', pedido).click(); await ver('Aprobado', pedido);
    await entrar(...NORA); await ver('Aprobado');
  });

  await paso('Guarda su horario en la cuenta y lo recupera', async () => {
    await ir('/horarios');
    for (const m of ['Introducción a la Psicopedagogía', 'Psicología General', 'Pedagogía General']) await p.getByRole('checkbox', { name: m }).check();
    await ver(/Encontré \d+ horarios/); await foto('horarios');
    await boton('Guardar en mi cuenta').click(); await ver(/[Gg]uardad/, p.locator('.bien'));
    await boton('Empezar de nuevo').click(); await ver('Materias (0 de 7)');
    await boton('Traer el guardado').click(); await ver('Materias (3 de 7)');
  });

  await paso('Cambia la hora de su cita y después la cancela', async () => {
    await ir('/cuenta'); const cita = p.locator('#citas ~ .lista .cita').first(), antes = await cita.locator('.cuando').innerText();
    await boton('Cambiar la hora', cita).click(); await cita.locator('.dias button').nth(1).click(); await cita.locator('.horas button').last().click();
    await boton('Cambiar', cita).click(); await boton('Cambiar la hora', cita).waitFor();
    assert.notEqual(await cita.locator('.cuando').innerText(), antes); await ver('Por confirmar', cita);
    await boton('Cancelar', cita).click(); await boton('Sí, cancelar', cita).click(); await ver('Cancelada');
  });

  await paso('Sin permiso no se abre el panel', async () => { await ir('/panel'); await ver('Este es el panel del equipo'); });

  await paso('El panel cabe en un celular', async () => {
    await p.setViewportSize({ width: 390, height: 860 }); await ir('/'); await foto('celular');
    await entrar('admin@example.com');
    for (const ancho of [390, 320]) {
      await p.setViewportSize({ width: ancho, height: 860 });
      for (const s of ['resumen', 'citas', 'atencion', 'noticias', 'comentarios', 'terminos', 'paginas', 'actividades', 'materias', 'docentes', 'cursos', 'productos', 'pedidos', 'frases', 'cuentas']) {
        await ir(`/panel#${s}`); await p.locator('.cuerpo h1').waitFor(); await p.waitForTimeout(demo ? 80 : 150); await cabe(`panel ${s} a ${ancho}`);
      }
    }
    await p.setViewportSize({ width: 390, height: 860 }); await entrar('teresa@example.com'); await ir('/panel#citas'); await p.locator('.cita').first().waitFor(); await foto('celular-agenda');
  });

  assert.deepEqual(errores, []);
  console.log(`${pasos} pasos bien`);
} catch (e) {
  await p.screenshot({ path: join(tmpdir(), `psicopedagogia-fallo${demo ? '-demo' : ''}.png`), fullPage: true }).catch(() => {});
  console.error(e, errores); process.exitCode = 1;
} finally {
  await navegador.close(); cerrar(); rmSync(carpeta, { recursive: true, force: true });
}
