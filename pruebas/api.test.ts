import { beforeEach, describe, expect, it } from 'vitest';
import { crearApi, type Agenda, type Atencion, type Cita, type Noticia, type NoticiaEntera, type Pedido, type Responder, type Termino } from '../src/nucleo/api';
import type { Base } from '../src/nucleo/base';
import { DIAS_ADELANTE, MAXIMO, diaDe, enBolivia, horasDe, libres, momentoDe, sumarDias } from '../src/nucleo/citas';
import { sembrarContenidos } from '../src/nucleo/sembrar';
import { aHtml } from '../src/nucleo/texto';
import { abrirBase, azar, coincide as deVerdad, cifrar as cifrarDeVerdad, huella } from '../src/servidor/nodo';

// Lunes 2 de marzo de 2026, 08:00 en Bolivia.
const LUNES = '2026-03-02';
let ahora: number, base: Base, responder: Responder, llaves: Record<string, string>, ids: Record<string, number>;
const JPG = 'data:image/jpeg;base64,/9j/4AAQSkZJRg==';

/** Pide como alguien y devuelve [estado, cuerpo]. */
const pedir = async <T = { error: string }>(quien: string | null, metodo: string, ruta: string, cuerpo?: unknown): Promise<[number, T]> => {
  const r = await responder({ metodo, ruta, cuerpo, llave: quien ? llaves[quien] : undefined, ip: '1' });
  return [r.estado, r.cuerpo as T];
};
const cita = (o: object = {}) => ({ con: ids.tere, fecha: LUNES, hora: '10:30', motivo: 'Matemáticas', modo: 'virtual', ...o });

beforeEach(async () => {
  ahora = momentoDe(LUNES, '08:00');
  base = abrirBase(':memory:');
  sembrarContenidos(base);
  // Aquí las contraseñas van sin cifrar, para que las pruebas sean rápidas. El cifrado real se prueba aparte.
  responder = crearApi({ base, ahora: () => ahora, cifrar: async (c) => `x${c}`, coincide: async (c, g) => g === `x${c}`, azar, huella });
  llaves = {}; ids = {};
  for (const [q, rol] of [['ana', 'persona'], ['luis', 'persona'], ['tere', 'atiende'], ['marco', 'atiende'], ['jefa', 'admin']]) {
    const r = await responder({ metodo: 'POST', ruta: '/cuentas', cuerpo: { nombre: `${q} prueba`, correo: `${q}@example.com`, clave: 'clave-larga' }, ip: q });
    llaves[q] = r.llave!; ids[q] = (r.cuerpo as { yo: { id: number } }).yo.id;
    base.hacer('UPDATE cuentas SET rol = ?, tema = ? WHERE id = ?', rol, rol === 'atiende' ? 'Estudio' : '', ids[q]);
  }
  for (const q of ['tere', 'marco']) base.hacer("INSERT INTO atencion (cuenta, dia, desde, hasta) VALUES (?, 0, '09:00', '12:00')", ids[q]);
});

describe('cuentas', () => {
  it('entra, sale y la sesión deja de servir', async () => {
    const r = await responder({ metodo: 'POST', ruta: '/sesion', cuerpo: { correo: 'ANA@example.com ', clave: 'clave-larga' } });
    expect(r.estado).toBe(200);
    llaves.otra = r.llave!;
    expect((await pedir<{ yo: { nombre: string } }>('otra', 'GET', '/yo'))[1].yo.nombre).toBe('ana prueba');
    expect((await responder({ metodo: 'DELETE', ruta: '/sesion', llave: llaves.otra })).llave).toBe('');
    expect((await pedir('otra', 'GET', '/citas'))[0]).toBe(401);
    expect((await pedir('ana', 'GET', '/citas'))[0]).toBe(200);
  });
  it('responde igual si el correo no existe o si la contraseña está mal, y frena los intentos', async () => {
    const malo = await pedir(null, 'POST', '/sesion', { correo: 'nadie@example.com', clave: 'clave-larga' });
    expect(await pedir(null, 'POST', '/sesion', { correo: 'ana@example.com', clave: 'otra-clave' })).toEqual(malo);
    for (let i = 0; i < 7; i++) await pedir(null, 'POST', '/sesion', { correo: 'ana@example.com', clave: 'otra-clave' });
    expect((await pedir(null, 'POST', '/sesion', { correo: 'ana@example.com', clave: 'clave-larga' }))[0]).toBe(429);
    ahora += 16 * 60_000;
    expect((await pedir(null, 'POST', '/sesion', { correo: 'ana@example.com', clave: 'clave-larga' }))[0]).toBe(200);
  });
  it('la sesión vence y no se guarda en claro', async () => {
    expect(base.uno('SELECT 1 FROM sesiones WHERE huella = ?', llaves.ana)).toBeUndefined();
    ahora += 31 * 86400_000;
    expect((await pedir('ana', 'GET', '/citas'))[0]).toBe(401);
  });
  it('no repite correos, no acepta claves cortas y nadie se da permisos al registrarse', async () => {
    expect((await pedir(null, 'POST', '/cuentas', { nombre: 'Otra', correo: 'Ana@Example.com', clave: 'clave-larga' }))[0]).toBe(409);
    expect((await pedir(null, 'POST', '/cuentas', { nombre: 'Otra', correo: 'x@example.com', clave: 'corta' }))[0]).toBe(400);
    await pedir(null, 'POST', '/cuentas', { nombre: 'Viva', correo: 'viva@example.com', clave: 'clave-larga', rol: 'admin' });
    expect(base.uno("SELECT rol FROM cuentas WHERE correo = 'viva@example.com'")).toEqual({ rol: 'persona' });
  });
  it('cambiar la contraseña pide la actual y cierra las otras sesiones', async () => {
    expect((await pedir('ana', 'PUT', '/yo', { nombre: 'Ana', clave: 'mal', nueva: 'nueva-clave' }))[0]).toBe(403);
    const vieja = llaves.ana, r = await responder({ metodo: 'PUT', ruta: '/yo', cuerpo: { nombre: 'Ana', clave: 'clave-larga', nueva: 'nueva-clave' }, llave: vieja });
    expect(r.estado).toBe(200);
    expect((await pedir('ana', 'GET', '/citas'))[0]).toBe(401);
    llaves.ana = r.llave!;
    expect((await pedir('ana', 'GET', '/citas'))[0]).toBe(200);
  });
  it('cifra las contraseñas con sal', async () => {
    const [a, b] = await Promise.all([cifrarDeVerdad('hola-pulpi'), cifrarDeVerdad('hola-pulpi')]);
    expect(a).not.toBe(b);
    expect(await deVerdad('hola-pulpi', a)).toBe(true);
    expect(await deVerdad('hola-pulpo', a)).toBe(false);
  });
});

describe('permisos', () => {
  const RUTAS: [string, string][] = [['GET', '/panel/resumen'], ['GET', '/panel/citas'], ['PUT', '/panel/citas/1'], ['GET', '/panel/atencion/1'], ['PUT', '/panel/atencion/1'],
    ['GET', '/panel/contenidos/noticias'], ['POST', '/panel/contenidos/noticias'], ['PUT', '/panel/contenidos/noticias/1'], ['DELETE', '/panel/contenidos/noticias/1'], ['POST', '/panel/fotos'],
    ['GET', '/panel/pedidos'], ['PUT', '/panel/pedidos/1'], ['GET', '/panel/comentarios'], ['PUT', '/panel/comentarios/1'], ['GET', '/panel/cuentas'], ['PUT', '/panel/cuentas/1'], ['POST', '/panel/cuentas/1/clave']];
  it('sin sesión no se entra al panel, y una persona cualquiera tampoco', async () => {
    for (const [m, r] of RUTAS) { expect((await pedir(null, m, r))[0], r).toBe(401); expect((await pedir('ana', m, r))[0], r).toBe(403); }
  });
  it('quien atiende solo llega a las citas y a su horario', async () => {
    for (const [m, r] of RUTAS.slice(5)) expect((await pedir('tere', m, r))[0], r).toBe(403);
    expect((await pedir('tere', 'GET', `/panel/atencion/${ids.marco}`))[0]).toBe(403);
    expect((await pedir('tere', 'GET', `/panel/atencion/${ids.tere}`))[0]).toBe(200);
  });
  it('pausar una cuenta cierra su sesión, y nadie cambia la suya', async () => {
    expect((await pedir('jefa', 'PUT', `/panel/cuentas/${ids.ana}`, { rol: 'persona', activa: false }))[0]).toBe(200);
    expect((await pedir('ana', 'GET', '/citas'))[0]).toBe(401);
    expect((await pedir(null, 'POST', '/sesion', { correo: 'ana@example.com', clave: 'clave-larga' }))[0]).toBe(403);
    expect((await pedir('jefa', 'PUT', `/panel/cuentas/${ids.jefa}`, { rol: 'persona', activa: true }))[0]).toBe(409);
  });
  it('la contraseña que da la administración sirve para entrar', async () => {
    const [, r] = await pedir<{ clave: string }>('jefa', 'POST', `/panel/cuentas/${ids.ana}/clave`);
    expect((await pedir('ana', 'GET', '/citas'))[0]).toBe(401);
    expect((await pedir(null, 'POST', '/sesion', { correo: 'ana@example.com', clave: r.clave }))[0]).toBe(200);
  });
});

describe('citas', () => {
  it('parte los bloques en turnos completos', () => {
    expect(horasDe({ dia: 0, desde: '09:00', hasta: '12:00' })).toEqual(['09:00', '09:45', '10:30', '11:15']);
    expect(horasDe({ dia: 0, desde: '09:00', hasta: '09:40' })).toEqual([]);
    expect([diaDe(LUNES), diaDe('2026-03-08')]).toEqual([0, 6]);
    expect(enBolivia(Date.parse('2026-03-03T02:00:00Z')).slice(0, 10)).toBe(LUNES);
  });
  it('ofrece horas con anticipación, hasta el último día, y de quien esté libre', () => {
    const dias = libres(base, ahora);
    expect(dias[0]).toEqual({ fecha: LUNES, horas: [{ hora: '10:30', con: [ids.marco, ids.tere] }, { hora: '11:15', con: [ids.marco, ids.tere] }] });
    expect(dias.map((d) => d.fecha)).toEqual([0, 7, 14, 21, 28].map((n) => sumarDias(LUNES, n)));
    expect(DIAS_ADELANTE).toBe(28);
  });
  it('se pide, deja de estar libre y nadie más la puede tomar', async () => {
    expect((await pedir('ana', 'POST', '/citas', cita()))[0]).toBe(201);
    expect((await pedir<Agenda>(null, 'GET', '/publico/agenda'))[1].dias[0].horas[0]).toEqual({ hora: '10:30', con: [ids.marco] });
    expect((await pedir('luis', 'POST', '/citas', cita()))[0]).toBe(409);
    // Aunque la revisión previa no lo note, la base tampoco deja.
    expect(() => base.hacer("INSERT INTO citas (quien, con, fecha, hora, motivo, modo, creada) VALUES (?, ?, ?, '10:30', 'x', 'virtual', 0)", ids.luis, ids.tere, LUNES)).toThrow(/UNIQUE/);
  });
  it('rechaza horas que no existen, pasadas, de quien no atiende y dos a la vez', async () => {
    for (const mala of [{ hora: '10:31' }, { hora: '09:00' }, { fecha: '2026-03-03' }, { fecha: '2026-02-30' }, { fecha: sumarDias(LUNES, 35) }, { con: ids.jefa }, { motivo: 'x' }, { modo: 'x' }]) expect((await pedir('ana', 'POST', '/citas', cita(mala)))[0], JSON.stringify(mala)).toBeGreaterThanOrEqual(400);
    await pedir('ana', 'POST', '/citas', cita());
    expect((await pedir('ana', 'POST', '/citas', cita({ con: ids.marco })))[0]).toBe(409);
  });
  it(`permite ${MAXIMO} citas por venir, y cancelar una libera el lugar y la hora`, async () => {
    await pedir('ana', 'POST', '/citas', cita());
    const [, dos] = await pedir<Cita[]>('ana', 'POST', '/citas', cita({ hora: '11:15' }));
    expect((await pedir('ana', 'POST', '/citas', cita({ fecha: sumarDias(LUNES, 7) })))[0]).toBe(409);
    expect((await pedir('ana', 'PUT', `/citas/${dos.at(-1)!.id}/cancelar`))[0]).toBe(200);
    expect((await pedir('luis', 'POST', '/citas', cita()))[0]).toBe(201);
    expect((await pedir('ana', 'POST', '/citas', cita({ fecha: sumarDias(LUNES, 7) })))[0]).toBe(201);
  });
  it('se mueve a otra hora y vuelve a quedar por confirmar', async () => {
    const [, [c]] = await pedir<Cita[]>('ana', 'POST', '/citas', cita());
    await pedir('tere', 'PUT', `/panel/citas/${c.id}`, { estado: 'confirmada' });
    const [estado, [m]] = await pedir<Cita[]>('ana', 'PUT', `/citas/${c.id}/mover`, { fecha: sumarDias(LUNES, 7), hora: '09:00' });
    expect([estado, m.estado, m.hora]).toEqual([200, 'pedida', '09:00']);
    expect((await pedir('luis', 'POST', '/citas', cita()))[0]).toBe(201);
  });
  it('no se cancela a última hora ni se toca la de otra persona', async () => {
    const [, [c]] = await pedir<Cita[]>('ana', 'POST', '/citas', cita());
    expect((await pedir('luis', 'PUT', `/citas/${c.id}/cancelar`))[0]).toBe(404);
    expect((await pedir('marco', 'PUT', `/panel/citas/${c.id}`, { estado: 'cancelada' }))[0]).toBe(404);
    ahora = momentoDe(LUNES, '09:00');
    expect((await pedir('ana', 'PUT', `/citas/${c.id}/cancelar`))[0]).toBe(409);
  });
  it('se marca como atendida solo cuando llegó la hora', async () => {
    const [, [c]] = await pedir<Cita[]>('ana', 'POST', '/citas', cita());
    expect((await pedir('tere', 'PUT', `/panel/citas/${c.id}`, { estado: 'atendida' }))[0]).toBe(409);
    ahora = momentoDe(LUNES, '10:30');
    expect((await pedir('tere', 'PUT', `/panel/citas/${c.id}`, { estado: 'atendida', apunte: 'Privado' }))[0]).toBe(200);
  });
  it('lo que se conversa lo lee solo quien atiende', async () => {
    const [, [c]] = await pedir<Cita[]>('ana', 'POST', '/citas', cita({ nota: 'Me cuesta' }));
    await pedir('tere', 'PUT', `/panel/citas/${c.id}`, { apunte: 'Mi apunte' });
    expect((await pedir<Cita[]>('tere', 'GET', '/panel/citas'))[1][0]).toMatchObject({ nota: 'Me cuesta', apunte: 'Mi apunte' });
    expect((await pedir<Cita[]>('marco', 'GET', '/panel/citas'))[1]).toEqual([]);
    expect((await pedir<Cita[]>('jefa', 'GET', '/panel/citas'))[1][0]).toMatchObject({ nota: '', apunte: '', motivo: '' });
    await pedir('jefa', 'PUT', `/panel/citas/${c.id}`, { apunte: 'Borrado' });
    expect((await pedir<Cita[]>('tere', 'GET', '/panel/citas'))[1][0].apunte).toBe('Mi apunte');
    expect((await pedir<Cita[]>('ana', 'GET', '/citas'))[1][0].apunte).toBe('');
  });
  it('quien atiende cambia sus horas, y se le avisa si una cita queda afuera', async () => {
    await pedir('ana', 'POST', '/citas', cita());
    const ruta = `/panel/atencion/${ids.tere}`, bloques = [{ dia: 1, desde: '15:00', hasta: '16:30' }];
    expect((await pedir('tere', 'PUT', ruta, { tema: 'Leer', bloques: [...bloques, { dia: 1, desde: '16:00', hasta: '18:00' }], ausencias: [] }))[0]).toBe(400);
    const [, r] = await pedir<Atencion>('tere', 'PUT', ruta, { tema: 'Leer', bloques, ausencias: ['2026-03-03'] });
    expect(r).toMatchObject({ chocan: 1, bloques, ausencias: ['2026-03-03'] });
    expect(libres(base, ahora, ids.tere).map((d) => d.fecha)).toEqual(['2026-03-10', '2026-03-17', '2026-03-24']);
    expect((await pedir('jefa', 'PUT', `/panel/cuentas/${ids.tere}`, { rol: 'persona', activa: true }))[0]).toBe(409);
  });
});

describe('noticias', () => {
  const nueva = { titulo: 'Feria de ciencias', fecha: '2026-03-01', area: 'social', resumen: 'Resumen', texto: 'Hola', foto: null, publicada: true };
  it('se crea, se edita sin cambiar la dirección y se borra', async () => {
    const [estado, n] = await pedir<Noticia>('jefa', 'POST', '/panel/contenidos/noticias', nueva);
    expect([estado, n.slug]).toEqual([201, 'feria-de-ciencias']);
    expect((await pedir<Noticia>('jefa', 'POST', '/panel/contenidos/noticias', nueva))[1].slug).toBe('feria-de-ciencias-2');
    expect((await pedir<Noticia>('jefa', 'PUT', `/panel/contenidos/noticias/${n.id}`, { ...nueva, titulo: 'Otro título' }))[1]).toMatchObject({ slug: 'feria-de-ciencias', titulo: 'Otro título' });
    await pedir('jefa', 'DELETE', `/panel/contenidos/noticias/${n.id}`);
    expect((await pedir(null, 'GET', '/publico/noticias/feria-de-ciencias'))[0]).toBe(404);
  });
  it('los borradores y las del futuro no se ven', async () => {
    await pedir('jefa', 'POST', '/panel/contenidos/noticias', { ...nueva, titulo: 'Borrador', publicada: false });
    await pedir('jefa', 'POST', '/panel/contenidos/noticias', { ...nueva, titulo: 'Futura', fecha: '2026-03-03' });
    expect((await pedir<Noticia[]>(null, 'GET', '/publico/noticias'))[1].map((n) => n.titulo)).not.toEqual(expect.arrayContaining(['Borrador']));
    for (const s of ['borrador', 'futura']) { expect((await pedir(null, 'GET', `/publico/noticias/${s}`))[0]).toBe(404); expect((await pedir('jefa', 'GET', `/publico/noticias/${s}`))[0]).toBe(200); }
  });
  it('un comentario espera revisión, y mientras tanto solo lo ve quien lo escribió', async () => {
    ahora = momentoDe('2026-12-01', '08:00');
    const r = await responder({ metodo: 'POST', ruta: '/sesion', cuerpo: { correo: 'ana@example.com', clave: 'clave-larga' } }), j = await responder({ metodo: 'POST', ruta: '/sesion', cuerpo: { correo: 'jefa@example.com', clave: 'clave-larga' } });
    llaves.ana = r.llave!; llaves.jefa = j.llave!;
    const ruta = '/noticias/taller-leer-sin-miedo', ver = async (q: string | null) => (await pedir<NoticiaEntera>(q, 'GET', `/publico${ruta}`))[1].comentarios;
    expect((await pedir(null, 'POST', `${ruta}/comentarios`, { texto: 'Hola' }))[0]).toBe(401);
    await pedir('ana', 'POST', `${ruta}/comentarios`, { texto: '<b>Hola</b>' });
    expect([(await ver('ana')).length, (await ver(null)).length]).toEqual([1, 0]);
    const { id } = (await ver('ana'))[0];
    await pedir('jefa', 'PUT', `/panel/comentarios/${id}`, { estado: 'visible' });
    expect((await ver(null))[0]).toMatchObject({ texto: '<b>Hola</b>', mio: false });
    await pedir('jefa', 'POST', `${ruta}/comentarios`, { texto: 'Gracias', responde: id });
    expect((await ver(null)).map((c) => c.responde)).toEqual([null, id]);
    expect((await pedir<NoticiaEntera>('ana', 'POST', `${ruta}/gusto`))[1]).toMatchObject({ gustos: 1, miGusto: true });
    expect((await pedir<NoticiaEntera>('ana', 'POST', `${ruta}/gusto`))[1]).toMatchObject({ gustos: 0, miGusto: false });
  });
  it('el texto no deja pasar HTML ni enlaces raros', () => {
    expect(aHtml('## Uno\n\n- a\n- **b**\n\nVer [aquí](https://x.org/a?b=1&c="2) <script>')).toBe('<h2>Uno</h2><ul><li>a</li><li><strong>b</strong></li></ul><p>Ver <a href="https://x.org/a?b=1&#38;c=&#34;2" rel="noopener nofollow">aquí</a> &#60;script&#62;</p>');
    expect(aHtml('[x](javascript:alert(1))')).not.toContain('<a');
  });
});

describe('otros contenidos', () => {
  it('valida cada campo y dice cuál', async () => {
    const [e, r] = await pedir('jefa', 'POST', '/panel/contenidos/terminos', { nombre: 'Uno', area: 'base', texto: '', ayuda: 'x' });
    expect([e, r.error]).toEqual([400, 'Falta completar: qué significa.']);
    expect((await pedir('jefa', 'POST', '/panel/contenidos/terminos', { nombre: 'Uno', area: 'constructor', texto: 'x', ayuda: 'x' }))[0]).toBe(400);
    expect((await pedir('jefa', 'GET', '/panel/contenidos/cuentas'))[0]).toBe(404);
    expect((await pedir('jefa', 'GET', '/panel/contenidos/constructor'))[0]).toBe(404);
    expect((await pedir('jefa', 'POST', '/panel/contenidos/cursos', { titulo: 'x', tipo: 'Curso', duracion: 'x', texto: 'x', enlace: 'javascript:alert(1)' }))[0]).toBe(400);
    expect((await pedir<Termino[]>(null, 'GET', '/publico/terminos'))[1].length).toBeGreaterThan(5);
  });
  it('los textos de las páginas se cambian, pero no se agregan ni se borran', async () => {
    const [, filas] = await pedir<{ id: number; clave: string }[]>('jefa', 'GET', '/panel/contenidos/paginas');
    const { id } = filas.find((f) => f.clave === 'sce')!;
    expect((await pedir('jefa', 'POST', '/panel/contenidos/paginas', { titulo: 'Otra', texto: 'Hola' }))[0]).toBe(409);
    expect((await pedir('jefa', 'DELETE', `/panel/contenidos/paginas/${id}`))[0]).toBe(409);
    expect((await pedir('ana', 'PUT', `/panel/contenidos/paginas/${id}`, { titulo: 'SCE', texto: 'Hola' }))[0]).toBe(403);
    expect((await pedir('jefa', 'PUT', `/panel/contenidos/paginas/${id}`, { titulo: 'SCE', texto: 'Hola' }))[0]).toBe(200);
    expect((await pedir(null, 'GET', '/publico/secciones'))[1]).toMatchObject({ paginas: { sce: { titulo: 'SCE', texto: 'Hola' } } });
  });
  it('una base que ya existía recibe las secciones sin perder lo suyo', async () => {
    base.correr("DELETE FROM paginas; DELETE FROM actividades; DELETE FROM frases; INSERT INTO frases (texto) VALUES ('La mía')");
    sembrarContenidos(base);
    expect((await pedir(null, 'GET', '/publico/frases'))[1]).toEqual(['La mía']);
    expect((await pedir(null, 'GET', '/publico/secciones'))[1]).toMatchObject({ paginas: { mision: { titulo: 'Misión' } } });
  });
  it('si una materia cambia de nombre, sigue siendo requisito', async () => {
    const [, todas] = await pedir<{ id: number; nombre: string; paralelos: string }[]>('jefa', 'GET', '/panel/contenidos/materias'), m = todas.find((x) => x.nombre === 'Psicología General')!;
    const cuerpo = { ...m, paralelos: JSON.parse(m.paralelos), nombre: 'Psicología I' };
    expect((await pedir('jefa', 'PUT', `/panel/contenidos/materias/${m.id}`, cuerpo))[0]).toBe(200);
    expect(base.uno("SELECT requisito FROM materias WHERE nombre = 'Desarrollo Infantil'")).toEqual({ requisito: 'Psicología I' });
    expect((await pedir('jefa', 'PUT', `/panel/contenidos/materias/${m.id}`, { ...cuerpo, paralelos: [{ letra: 'A', docente: 'x', aula: 'x', clases: [{ dia: 0, inicio: '10:00', fin: '09:00' }] }] }))[0]).toBe(400);
  });
  it('guarda el horario de cada quien', async () => {
    await pedir('ana', 'PUT', '/horario', { materias: ['a', 3, 'b'], desde: '07:15', hasta: 'x', sinPuentes: true });
    expect((await pedir('ana', 'GET', '/horario'))[1]).toEqual({ materias: ['a', 'b'], desde: '07:15', hasta: '', sinPuentes: true, sinSabado: false, actual: 0 });
    expect((await pedir('luis', 'GET', '/horario'))[1]).toBeNull();
  });
});

describe('tienda', () => {
  const pedido = { telefono: '70000000', comprobante: JPG, lineas: { 1: 2, 5: 1 } };
  it('el precio lo pone el servidor, y el pedido no cambia si después cambia el producto', async () => {
    const [estado, p] = await pedir<Pedido>('ana', 'POST', '/pedidos', { ...pedido, monto: 1 });
    expect([estado, p.lineas]).toEqual([201, [{ nombre: 'Polera de Pulpi', precio: 75, cantidad: 2 }, { nombre: 'Stickers', precio: 15, cantidad: 1 }]]);
    await pedir('jefa', 'DELETE', '/panel/contenidos/productos/1');
    expect((await pedir<Pedido[]>('ana', 'GET', '/pedidos'))[1][0].lineas[0].precio).toBe(75);
  });
  it('si algo del carrito está mal no se guarda nada', async () => {
    for (const lineas of [{}, { 1: 0 }, { 1: 21 }, { 1: 1.5 }, { 1: 1, 999: 1 }]) expect((await pedir('ana', 'POST', '/pedidos', { ...pedido, lineas }))[0]).toBeGreaterThanOrEqual(400);
    expect((await pedir('luis', 'POST', '/pedidos', { ...pedido, comprobante: 'data:image/jpeg;base64,PHN2Zz4=' }))[0]).toBe(400);
    expect(base.uno<{ n: number }>('SELECT (SELECT count(*) FROM pedidos) + (SELECT count(*) FROM fotos) n')!.n).toBe(0);
  });
  it('el comprobante lo ven quien pidió y la administración', async () => {
    const [, p] = await pedir<Pedido>('ana', 'POST', '/pedidos', pedido), ruta = `/fotos/${p.comprobante}`;
    expect([(await pedir('ana', 'GET', ruta))[0], (await pedir('jefa', 'GET', ruta))[0], (await pedir('luis', 'GET', ruta))[0], (await pedir('tere', 'GET', ruta))[0], (await pedir(null, 'GET', ruta))[0]]).toEqual([200, 200, 404, 404, 404]);
    expect((await pedir<Pedido[]>('luis', 'GET', '/pedidos'))[1]).toEqual([]);
    await pedir('jefa', 'PUT', `/panel/pedidos/${p.id}`, { estado: 'aprobado', nota: 'Pasa el lunes' });
    expect((await pedir<Pedido[]>('ana', 'GET', '/pedidos'))[1][0]).toMatchObject({ estado: 'aprobado', nota: 'Pasa el lunes' });
    // Un comprobante ajeno no se puede usar como foto de una noticia.
    expect((await pedir('jefa', 'POST', '/panel/contenidos/noticias', { titulo: 'x', fecha: LUNES, area: 'base', resumen: 'x', texto: 'x', foto: p.comprobante, publicada: true }))[0]).toBe(400);
  });
});
