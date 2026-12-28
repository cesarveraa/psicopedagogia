import { AREAS, slugDe, type Area, type Docente, type Materia, type Paralelo } from '../datos/carrera';
import type { Grupo } from '../datos/secciones';
import { juntos, type Base, type Valor } from './base';
import { ANTES, ESTADOS, MAXIMO, MOTIVOS, diaDe, enBolivia, esFecha, esHora, horasDe, libres, momentoDe, quienesAtienden, sumarDias, type Atiende, type Bloque, type Dia, type EstadoCita } from './citas';
import { CONTENIDOS, type Campo, type Fila, type TipoContenido } from './contenidos';

export type Rol = 'persona' | 'atiende' | 'admin';
export interface Yo { id: number; nombre: string; correo: string; rol: Rol; tema: string }
export interface Noticia { id: number; slug: string; titulo: string; fecha: string; area: Area; resumen: string; texto: string; foto: number | null; publicada: number }
export interface Comentario { id: number; nombre: string; texto: string; creado: number; responde: number | null; mio: boolean; estado: 'espera' | 'visible' | 'oculto' }
export interface NoticiaEntera extends Noticia { gustos: number; miGusto: boolean; comentarios: Comentario[] }
export interface Termino { id: number; nombre: string; area: Area; texto: string; ayuda: string }
export interface Curso { id: number; titulo: string; tipo: string; duracion: string; texto: string; enlace: string }
export interface Carrera { materias: Materia[]; docentes: Docente[]; cursos: Curso[] }
export interface Actividad { id: number; grupo: Grupo; titulo: string; detalle: string; texto: string; foto: number | null; dibujo: string }
export interface Secciones { paginas: Record<string, { titulo: string; texto: string }>; actividades: Actividad[] }
export interface Producto { id: number; nombre: string; precio: number; texto: string; foto: number | null; fondo: string; forma: string; disponible: number }
export interface Cita { id: number; fecha: string; hora: string; motivo: string; modo: 'presencial' | 'virtual'; nota: string; estado: EstadoCita; con: number; nombreCon: string; quien: number; nombreQuien: string; correoQuien: string; apunte: string }
export interface Pedido { id: number; estado: 'nuevo' | 'aprobado' | 'rechazado' | 'entregado'; nota: string; creado: number; telefono: string; comprobante: number | null; nombre: string; correo: string; lineas: { nombre: string; precio: number; cantidad: number }[] }
export interface Agenda { atienden: Atiende[]; dias: Dia[] }
export interface Atencion { tema: string; bloques: Bloque[]; ausencias: string[]; chocan: number }
export interface Resumen { citasHoy: number; porConfirmar: number; pedidos: number; comentarios: number; cuentas: number; noticias: number; semana: { fecha: string; citas: number }[] }

export interface Pedir { metodo: string; ruta: string; cuerpo?: unknown; llave?: string; ip?: string }
/** `llave` trae la sesión nueva; vacía, la que había se cierra. */
export interface Respuesta { estado: number; cuerpo: unknown; llave?: string }
export interface Piezas {
  base: Base;
  ahora: () => number;
  /** Convierte la contraseña en algo que se puede guardar, y comprueba si una coincide. */
  cifrar: (clave: string) => Promise<string>;
  coincide: (clave: string, guardada: string) => Promise<boolean>;
  azar: () => string;
  huella: (llave: string) => Promise<string>;
}

export class Falla extends Error {
  estado: number;
  constructor(estado: number, mensaje: string) { super(mensaje); this.estado = estado; }
}
const SESION = 30 * 86400_000;
export const FOTO_MAXIMA = 900_000;

type Datos = Record<string, unknown>;
interface Contexto { yo?: Yo; cuerpo: Datos; ids: string[]; ip: string; llave?: string }
type Manejador = (c: Contexto) => unknown;

const texto = (v: unknown, nombre: string, maximo: number, minimo = 1): string => {
  const t = typeof v === 'string' ? v.trim() : '';
  if (t.length < minimo) throw new Falla(400, minimo > 1 ? `${nombre}: escribe al menos ${minimo} caracteres.` : `Falta completar: ${nombre.toLowerCase()}.`);
  if (t.length > maximo) throw new Falla(400, `${nombre}: hasta ${maximo} caracteres.`);
  return t;
};
const esArea = (a: unknown): a is Area => a === 'base' || (typeof a === 'string' && Object.hasOwn(AREAS, a));

function revisarParalelos(v: unknown): Paralelo[] {
  if (!Array.isArray(v) || v.length > 8) throw new Falla(400, 'Los paralelos no se entienden.');
  const letras = new Set<string>();
  return v.map((p: Datos) => {
    const letra = texto(p?.letra, 'Letra del paralelo', 2).toUpperCase();
    if (letras.has(letra)) throw new Falla(400, `El paralelo ${letra} está repetido.`);
    letras.add(letra);
    if (!Array.isArray(p.clases) || p.clases.length === 0 || p.clases.length > 6) throw new Falla(400, `El paralelo ${letra} necesita entre una y seis clases.`);
    const clases = p.clases.map((c: Datos) => {
      if (!Number.isInteger(c?.dia) || (c.dia as number) < 0 || (c.dia as number) > 5 || !esHora(c.inicio) || !esHora(c.fin) || c.inicio >= c.fin) throw new Falla(400, `Revisa los días y las horas del paralelo ${letra}.`);
      return { dia: c.dia as number, inicio: c.inicio, fin: c.fin };
    });
    return { letra, clases, docente: texto(p.docente, 'Docente', 80), aula: texto(p.aula, 'Aula', 20) };
  });
}

/** Foto que mandó el navegador. Se comprueba que por dentro sea una imagen, no solo que lo diga. */
export function revisarFoto(v: unknown): string {
  const m = typeof v === 'string' && v.length <= FOTO_MAXIMA ? /^data:image\/(jpeg|png|webp);base64,([A-Za-z0-9+/]+=*)$/.exec(v) : null;
  const inicio = { jpeg: '/9j/', png: 'iVBORw0KGgo', webp: 'UklGR' };
  if (!m || !m[2].startsWith(inicio[m[1] as keyof typeof inicio])) throw new Falla(400, 'La foto tiene que ser JPG, PNG o WebP, y pesar menos de 600 KB.');
  return v as string;
}

export function crearApi({ base: b, ahora, cifrar, coincide, azar, huella }: Piezas) {
  const cuentas = new Map<string, number[]>();
  /** Pocos intentos seguidos. Se cuenta en memoria: al reiniciar el servidor empieza de cero. */
  const limitar = (que: string, veces: number, minutos: number) => {
    const desde = ahora() - minutos * 60_000;
    const previas = (cuentas.get(que) ?? []).filter((t) => t > desde);
    if (previas.length >= veces) throw new Falla(429, 'Fueron muchos intentos seguidos. Espera unos minutos y prueba otra vez.');
    if (cuentas.size > 5000) for (const [k, v] of cuentas) if (v.at(-1)! <= ahora() - 3600_000) cuentas.delete(k);
    cuentas.set(que, [...previas, ahora()]);
  };
  const hoy = () => enBolivia(ahora()).slice(0, 10);
  const publica = ({ id, nombre, correo, rol, tema }: Yo): Yo => ({ id, nombre, correo, rol, tema });

  async function quienEs(llave?: string): Promise<Yo | undefined> {
    if (!llave) return;
    const c = b.uno<Yo>('SELECT c.* FROM sesiones s JOIN cuentas c ON c.id = s.cuenta WHERE s.huella = ? AND s.vence > ? AND c.activa = 1', await huella(llave), ahora());
    return c && publica(c);
  }
  async function abrir(cuenta: number) {
    const llave = azar();
    b.hacer('DELETE FROM sesiones WHERE vence <= ?', ahora());
    b.hacer('INSERT INTO sesiones VALUES (?, ?, ?)', await huella(llave), cuenta, ahora() + SESION);
    return llave;
  }
  const correoDe = (v: unknown) => {
    const c = texto(v, 'Correo', 120).toLowerCase();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(c)) throw new Falla(400, 'Ese correo no parece completo.');
    return c;
  };
  const claveDe = (v: unknown) => {
    if (typeof v !== 'string' || v.length < 8) throw new Falla(400, 'La contraseña necesita al menos 8 caracteres.');
    if (v.length > 200) throw new Falla(400, 'La contraseña es demasiado larga.');
    return v;
  };
  let relleno: Promise<string> | undefined;

  const materias = (): Materia[] => b.todos<Fila>('SELECT * FROM materias ORDER BY optativa, semestre, id').map((m) => ({
    slug: String(m.slug), nombre: String(m.nombre), area: m.area as Area, semestre: Number(m.semestre), optativa: m.optativa === 1, creditos: Number(m.creditos), texto: String(m.texto),
    requisito: m.requisito ? String(m.requisito) : undefined, paralelos: JSON.parse(String(m.paralelos)),
  }));
  function noticia(slug: string, yo?: Yo): NoticiaEntera {
    const n = b.uno<Noticia>('SELECT * FROM noticias WHERE slug = ?', slug);
    if (!n || ((!n.publicada || n.fecha > hoy()) && yo?.rol !== 'admin')) throw new Falla(404, 'No encontramos esa noticia.');
    const mia = yo?.id ?? 0;
    // Quien comentó ve lo suyo mientras espera la revisión.
    const comentarios = b.todos<Comentario & { cuenta: number }>("SELECT c.id, c.cuenta, u.nombre, c.texto, c.creado, c.responde, c.estado FROM comentarios c JOIN cuentas u ON u.id = c.cuenta WHERE c.noticia = ? AND (c.estado = 'visible' OR (c.estado = 'espera' AND c.cuenta = ?)) ORDER BY c.creado, c.id", n.id, mia)
      .map(({ cuenta, ...c }) => ({ ...c, mio: cuenta === mia }));
    return {
      ...n, comentarios, gustos: b.uno<{ n: number }>('SELECT count(*) n FROM gustos WHERE noticia = ?', n.id)!.n,
      miGusto: !!b.uno('SELECT 1 FROM gustos WHERE noticia = ? AND cuenta = ?', n.id, mia),
    };
  }

  const CITA = `SELECT c.*, a.nombre nombreCon, q.nombre nombreQuien, q.correo correoQuien FROM citas c JOIN cuentas a ON a.id = c.con JOIN cuentas q ON q.id = c.quien`;
  const repetida = (e: unknown) => { if (/UNIQUE/i.test(String((e as Error).message))) throw new Falla(409, 'Esa hora se acaba de ocupar. Elige otra.'); throw e; };
  function horaLibre(con: number, fecha: unknown, hora: unknown) {
    if (!esFecha(fecha) || !esHora(hora)) throw new Falla(400, 'Elige un día y una hora.');
    if (!libres(b, ahora(), con).some((d) => d.fecha === fecha && d.horas.some((h) => h.hora === hora))) throw new Falla(409, 'Esa hora ya no está libre. Elige otra.');
    return { fecha, hora };
  }
  function citaMia(id: string, yo: Yo): Cita {
    const c = b.uno<Cita>(`${CITA} WHERE c.id = ? AND c.quien = ?`, Number(id), yo.id);
    if (!c) throw new Falla(404, 'No encontramos esa cita.');
    if (c.estado !== 'pedida' && c.estado !== 'confirmada') throw new Falla(409, 'Esa cita ya no se puede cambiar.');
    if (momentoDe(c.fecha, c.hora) < ahora() + ANTES * 3600_000) throw new Falla(409, `Falta menos de ${ANTES} horas: avisa directamente a quien te atiende.`);
    return c;
  }
  const misCitas = (yo: Yo) => b.todos<Cita>(`${CITA} WHERE c.quien = ? ORDER BY c.fecha DESC, c.hora DESC LIMIT 50`, yo.id).map((c) => ({ ...c, apunte: '' }));

  const pedidos = (donde: string, ...v: Valor[]): Pedido[] => b.todos<Pedido>(`SELECT p.*, c.nombre, c.correo FROM pedidos p JOIN cuentas c ON c.id = p.cuenta ${donde} ORDER BY p.creado DESC, p.id DESC LIMIT 200`, ...v)
    .map((p) => ({ ...p, lineas: b.todos('SELECT nombre, precio, cantidad FROM lineas WHERE pedido = ?', p.id) }));

  function atencionDe(cuenta: number): Atencion {
    const c = b.uno<{ tema: string }>("SELECT tema FROM cuentas WHERE id = ? AND rol = 'atiende'", cuenta);
    if (!c) throw new Falla(404, 'Esa cuenta no atiende citas.');
    const ausencias = b.todos<{ fecha: string }>('SELECT fecha FROM ausencias WHERE cuenta = ? AND fecha >= ? ORDER BY fecha', cuenta, hoy()).map((a) => a.fecha);
    const bloques = b.todos<Bloque>('SELECT dia, desde, hasta FROM atencion WHERE cuenta = ? ORDER BY dia, desde', cuenta);
    // Citas ya dadas que quedaron fuera del horario nuevo: no se cancelan solas, se avisa.
    const chocan = b.todos<{ fecha: string; hora: string }>("SELECT fecha, hora FROM citas WHERE con = ? AND fecha >= ? AND estado IN ('pedida', 'confirmada')", cuenta, hoy())
      .filter((x) => ausencias.includes(x.fecha) || !bloques.some((bl) => bl.dia === diaDe(x.fecha) && horasDe(bl).includes(x.hora))).length;
    return { tema: c.tema, bloques, ausencias, chocan };
  }
  const agendaDe = (id: string, yo: Yo) => {
    if (yo.rol === 'atiende' && Number(id) !== yo.id) throw new Falla(403, 'Solo puedes cambiar tu propio horario.');
    return Number(id);
  };

  // ---------- Contenidos ----------
  const definicion = (tipo: string) => {
    if (!Object.hasOwn(CONTENIDOS, tipo)) throw new Falla(404, 'No existe esa sección.');
    return CONTENIDOS[tipo as TipoContenido] as (typeof CONTENIDOS)[TipoContenido] & { campos: Campo[]; fijo?: boolean };
  };
  function valorDe(c: Campo, v: unknown): Valor {
    switch (c.tipo) {
      case 'si': return v ? 1 : 0;
      case 'numero':
        if (!Number.isInteger(v) || (v as number) < c.minimo! || (v as number) > c.maximo!) throw new Falla(400, `${c.nombre}: un número entero, de ${c.minimo} a ${c.maximo}.`);
        return v as number;
      case 'area': if (!esArea(v)) throw new Falla(400, 'Elige un área.'); return v;
      case 'fecha': if (!esFecha(v)) throw new Falla(400, 'Revisa la fecha.'); return v;
      case 'opcion': if (!c.opciones!.includes(v as string)) throw new Falla(400, `Elige una opción en ${c.nombre.toLowerCase()}.`); return v as string;
      case 'foto': if (v == null || v === '') return null; if (!b.uno('SELECT 1 FROM fotos WHERE id = ? AND de IS NULL', Number(v))) throw new Falla(400, 'Vuelve a elegir la foto.'); return Number(v);
      case 'requisito': if (!v) return ''; if (!b.uno('SELECT 1 FROM materias WHERE nombre = ?', String(v))) throw new Falla(400, 'Ese requisito no existe en la malla.'); return String(v);
      case 'paralelos': return JSON.stringify(revisarParalelos(v));
      case 'enlace': { const t = texto(v ?? '', c.nombre, c.maximo!, 0); if (t && !/^https:\/\/[^\s]+$/.test(t)) throw new Falla(400, 'El enlace tiene que empezar con https://'); return t; }
      default: return texto(v, c.nombre, c.maximo!, c.opcional ? 0 : 1);
    }
  }
  const sinRepetir = (tabla: string, titulo: string, id = 0) => {
    const inicio = slugDe(titulo).replace(/^-|-$/g, '').slice(0, 80) || 'sin-titulo';
    let slug = inicio;
    for (let i = 2; b.uno(`SELECT 1 FROM ${tabla} WHERE slug = ? AND id <> ?`, slug, id); i++) slug = `${inicio}-${i}`;
    return slug;
  };
  const filas = (tipo: string): Fila[] => b.todos<Fila>(`SELECT * FROM ${tipo} ORDER BY ${definicion(tipo).orden}`);
  function guardarContenido(tipo: string, cuerpo: Datos, id?: number): Fila {
    const d = definicion(tipo);
    if (d.fijo && id === undefined) throw new Falla(409, 'Estos textos se cambian, no se agregan.');
    const previa = id === undefined ? undefined : b.uno<Fila>(`SELECT * FROM ${tipo} WHERE id = ?`, id);
    if (id !== undefined && !previa) throw new Falla(404, 'Eso ya no existe.');
    const datos: Record<string, Valor> = Object.fromEntries(d.campos.map((c) => [c.clave, valorDe(c, cuerpo[c.clave])]));
    if (tipo === 'materias') {
      if (b.uno('SELECT 1 FROM materias WHERE nombre = ? AND id <> ?', datos.nombre, id ?? 0)) throw new Falla(409, 'Ya hay una materia con ese nombre.');
      if (datos.requisito && datos.requisito === (previa?.nombre ?? datos.nombre)) throw new Falla(400, 'Una materia no puede ser requisito de sí misma.');
    }
    // La dirección se decide al crear y no cambia: los enlaces compartidos siguen sirviendo.
    if (!previa && (tipo === 'noticias' || tipo === 'materias')) datos.slug = sinRepetir(tipo, String(datos[d.titulo]));
    const claves = Object.keys(datos), valores = Object.values(datos);
    return juntos(b, () => {
      let cual = id;
      if (cual === undefined) cual = b.hacer(`INSERT INTO ${tipo} (${claves}) VALUES (${claves.map(() => '?')})`, ...valores).id;
      else b.hacer(`UPDATE ${tipo} SET ${claves.map((k) => `${k} = ?`)} WHERE id = ?`, ...valores, cual);
      if (tipo === 'materias' && previa && previa.nombre !== datos.nombre) b.hacer('UPDATE materias SET requisito = ? WHERE requisito = ?', datos.nombre, previa.nombre);
      if (previa?.foto && previa.foto !== datos.foto) b.hacer('DELETE FROM fotos WHERE id = ?', previa.foto);
      return b.uno<Fila>(`SELECT * FROM ${tipo} WHERE id = ?`, cual)!;
    });
  }

  // ---------- Direcciones ----------
  const quien = (c: Contexto) => c.yo!;
  type Permiso = 'todos' | 'cuenta' | 'equipo' | 'admin';
  const RUTAS: [string, RegExp, Permiso, Manejador][] = [
    ['GET', /^\/yo$/, 'todos', ({ yo }) => ({ yo: yo ?? null })],
    ['POST', /^\/cuentas$/, 'todos', async ({ cuerpo, ip }) => {
      const nombre = texto(cuerpo.nombre, 'Nombre', 60, 2), correo = correoDe(cuerpo.correo), clave = claveDe(cuerpo.clave);
      limitar(`cuenta ${ip}`, 10, 60);
      const guardada = await cifrar(clave);
      if (b.uno('SELECT 1 FROM cuentas WHERE correo = ?', correo)) throw new Falla(409, 'Ya hay una cuenta con ese correo. Entra con tu contraseña.');
      const { id } = b.hacer('INSERT INTO cuentas (nombre, correo, clave, creada) VALUES (?, ?, ?, ?)', nombre, correo, guardada, ahora());
      return { estado: 201, llave: await abrir(id), cuerpo: { yo: { id, nombre, correo, rol: 'persona', tema: '' } } };
    }],
    ['POST', /^\/sesion$/, 'todos', async ({ cuerpo, ip }) => {
      const correo = correoDe(cuerpo.correo), clave = typeof cuerpo.clave === 'string' ? cuerpo.clave.slice(0, 200) : '';
      limitar(`entrar ${ip} ${correo}`, 8, 15);
      limitar(`entrar ${correo}`, 40, 15);
      const c = b.uno<Yo & { clave: string; activa: number }>('SELECT * FROM cuentas WHERE correo = ?', correo);
      // Si el correo no existe se compara igual, para que tarde lo mismo y no se note.
      const bien = await coincide(clave, c?.clave ?? await (relleno ??= cifrar(azar())));
      if (!c || !bien) throw new Falla(401, 'El correo o la contraseña no coinciden.');
      if (!c.activa) throw new Falla(403, 'Esta cuenta está pausada. Escribe a la administración.');
      return { estado: 200, llave: await abrir(c.id), cuerpo: { yo: publica(c) } };
    }],
    ['DELETE', /^\/sesion$/, 'todos', async ({ llave }) => {
      if (llave) b.hacer('DELETE FROM sesiones WHERE huella = ?', await huella(llave));
      return { estado: 200, llave: '', cuerpo: { yo: null } };
    }],
    ['PUT', /^\/yo$/, 'cuenta', async (c) => {
      const yo = quien(c), nombre = texto(c.cuerpo.nombre, 'Nombre', 60, 2);
      let llave: string | undefined;
      if (c.cuerpo.nueva) {
        const nueva = claveDe(c.cuerpo.nueva);
        limitar(`clave ${yo.id}`, 8, 15);
        if (!await coincide(String(c.cuerpo.clave ?? ''), b.uno<{ clave: string }>('SELECT clave FROM cuentas WHERE id = ?', yo.id)!.clave)) throw new Falla(403, 'La contraseña actual no coincide.');
        b.hacer('UPDATE cuentas SET clave = ? WHERE id = ?', await cifrar(nueva), yo.id);
        // Se cierran las sesiones de los demás aparatos.
        b.hacer('DELETE FROM sesiones WHERE cuenta = ?', yo.id);
        llave = await abrir(yo.id);
      }
      b.hacer('UPDATE cuentas SET nombre = ? WHERE id = ?', nombre, yo.id);
      return { estado: 200, llave, cuerpo: { yo: { ...yo, nombre } } };
    }],

    // Lo que ve cualquiera
    ['GET', /^\/publico\/noticias$/, 'todos', () => b.todos<Noticia>('SELECT * FROM noticias WHERE publicada = 1 AND fecha <= ? ORDER BY fecha DESC, id DESC', hoy())],
    ['GET', /^\/publico\/noticias\/([\w-]+)$/, 'todos', ({ ids, yo }) => noticia(ids[0], yo)],
    ['GET', /^\/publico\/terminos$/, 'todos', () => b.todos<Termino>('SELECT * FROM terminos ORDER BY nombre COLLATE NOCASE')],
    ['GET', /^\/publico\/carrera$/, 'todos', (): Carrera => ({ materias: materias(), docentes: b.todos('SELECT nombre, area, tema FROM docentes ORDER BY id'), cursos: b.todos('SELECT * FROM cursos ORDER BY id') })],
    ['GET', /^\/publico\/secciones$/, 'todos', (): Secciones => ({
      paginas: Object.fromEntries(b.todos<{ clave: string; titulo: string; texto: string }>('SELECT clave, titulo, texto FROM paginas').map(({ clave, ...p }) => [clave, p])),
      actividades: b.todos('SELECT * FROM actividades ORDER BY id'),
    })],
    ['GET', /^\/publico\/productos$/, 'todos', () => b.todos<Producto>('SELECT * FROM productos WHERE disponible = 1 ORDER BY id')],
    ['GET', /^\/publico\/frases$/, 'todos', () => b.todos<{ texto: string }>('SELECT texto FROM frases ORDER BY id').map((f) => f.texto)],
    ['GET', /^\/publico\/agenda$/, 'todos', (): Agenda => ({ atienden: quienesAtienden(b), dias: libres(b, ahora()) })],
    ['GET', /^\/fotos\/(\d+)$/, 'todos', ({ ids, yo }) => {
      const f = b.uno<{ datos: string; de: number | null }>('SELECT datos, de FROM fotos WHERE id = ?', Number(ids[0]));
      if (!f || (f.de !== null && f.de !== yo?.id && yo?.rol !== 'admin')) throw new Falla(404, 'No encontramos esa foto.');
      return { datos: f.datos, privada: f.de !== null };
    }],

    // Noticias: me gusta y comentarios
    ['POST', /^\/noticias\/([\w-]+)\/gusto$/, 'cuenta', (c) => {
      const n = noticia(c.ids[0], quien(c));
      if (!b.hacer('DELETE FROM gustos WHERE noticia = ? AND cuenta = ?', n.id, quien(c).id).cambios) b.hacer('INSERT INTO gustos VALUES (?, ?)', n.id, quien(c).id);
      return noticia(c.ids[0], quien(c));
    }],
    ['POST', /^\/noticias\/([\w-]+)\/comentarios$/, 'cuenta', (c) => {
      const yo = quien(c), n = noticia(c.ids[0], yo), t = texto(c.cuerpo.texto, 'Comentario', 600, 2);
      const responde = c.cuerpo.responde == null ? null : Number(c.cuerpo.responde);
      if (responde !== null && !b.uno("SELECT 1 FROM comentarios WHERE id = ? AND noticia = ? AND responde IS NULL AND estado = 'visible'", responde, n.id)) throw new Falla(400, 'Ese comentario ya no está.');
      limitar(`comentar ${yo.id}`, 10, 30);
      b.hacer('INSERT INTO comentarios (noticia, cuenta, responde, texto, estado, creado) VALUES (?, ?, ?, ?, ?, ?)', n.id, yo.id, responde, t, yo.rol === 'admin' ? 'visible' : 'espera', ahora());
      return noticia(c.ids[0], yo);
    }],
    ['DELETE', /^\/comentarios\/(\d+)$/, 'cuenta', (c) => {
      const yo = quien(c);
      if (!b.hacer('DELETE FROM comentarios WHERE id = ? AND (cuenta = ? OR ?)', Number(c.ids[0]), yo.id, yo.rol === 'admin' ? 1 : 0).cambios) throw new Falla(404, 'Ese comentario ya no está.');
      return { bien: true };
    }],

    // Citas
    ['GET', /^\/citas$/, 'cuenta', (c) => misCitas(quien(c))],
    ['POST', /^\/citas$/, 'cuenta', (c) => {
      const yo = quien(c), con = Number(c.cuerpo.con);
      const motivo = c.cuerpo.motivo as string, modo = c.cuerpo.modo as string, nota = texto(c.cuerpo.nota ?? '', 'Nota', 400, 0);
      if (!MOTIVOS.includes(motivo)) throw new Falla(400, 'Elige un motivo.');
      if (modo !== 'presencial' && modo !== 'virtual') throw new Falla(400, 'Elige si la cita es presencial o virtual.');
      if (con === yo.id) throw new Falla(400, 'No puedes pedir una cita contigo.');
      const { fecha, hora } = horaLibre(con, c.cuerpo.fecha, c.cuerpo.hora);
      const activas = b.todos<{ fecha: string; hora: string }>("SELECT fecha, hora FROM citas WHERE quien = ? AND estado IN ('pedida', 'confirmada')", yo.id).filter((x) => momentoDe(x.fecha, x.hora) > ahora());
      if (activas.some((x) => x.fecha === fecha && x.hora === hora)) throw new Falla(409, 'Ya tienes una cita a esa hora.');
      if (activas.length >= MAXIMO) throw new Falla(409, `Ya tienes ${MAXIMO} citas por venir. Cancela una para pedir otra.`);
      limitar(`cita ${yo.id}`, 12, 60);
      try { b.hacer('INSERT INTO citas (quien, con, fecha, hora, motivo, modo, nota, creada) VALUES (?, ?, ?, ?, ?, ?, ?, ?)', yo.id, con, fecha, hora, motivo, modo, nota, ahora()); } catch (e) { repetida(e); }
      return { estado: 201, cuerpo: misCitas(yo) };
    }],
    ['PUT', /^\/citas\/(\d+)\/cancelar$/, 'cuenta', (c) => {
      const cita = citaMia(c.ids[0], quien(c));
      b.hacer("UPDATE citas SET estado = 'cancelada' WHERE id = ?", cita.id);
      return misCitas(quien(c));
    }],
    ['PUT', /^\/citas\/(\d+)\/mover$/, 'cuenta', (c) => {
      const cita = citaMia(c.ids[0], quien(c)), { fecha, hora } = horaLibre(cita.con, c.cuerpo.fecha, c.cuerpo.hora);
      // Al cambiar de hora, quien atiende la vuelve a confirmar.
      try { b.hacer("UPDATE citas SET fecha = ?, hora = ?, estado = 'pedida' WHERE id = ?", fecha, hora, cita.id); } catch (e) { repetida(e); }
      return misCitas(quien(c));
    }],

    // Horario de clases y tienda
    ['GET', /^\/horario$/, 'cuenta', (c) => JSON.parse(b.uno<{ datos: string }>('SELECT datos FROM horarios WHERE cuenta = ?', quien(c).id)?.datos ?? 'null')],
    ['PUT', /^\/horario$/, 'cuenta', (c) => {
      const h = c.cuerpo, lista = Array.isArray(h.materias) ? h.materias.filter((m): m is string => typeof m === 'string' && m.length < 100).slice(0, 7) : [];
      const datos = { materias: lista, desde: esHora(h.desde) ? h.desde : '', hasta: esHora(h.hasta) ? h.hasta : '', sinPuentes: h.sinPuentes === true, sinSabado: h.sinSabado === true, actual: Number.isInteger(h.actual) && (h.actual as number) >= 0 ? h.actual : 0 };
      b.hacer('INSERT INTO horarios VALUES (?, ?) ON CONFLICT (cuenta) DO UPDATE SET datos = excluded.datos', quien(c).id, JSON.stringify(datos));
      return datos;
    }],
    ['GET', /^\/pedidos$/, 'cuenta', (c) => pedidos('WHERE p.cuenta = ?', quien(c).id)],
    ['POST', /^\/pedidos$/, 'cuenta', (c) => {
      const yo = quien(c), telefono = texto(c.cuerpo.telefono, 'Teléfono', 20, 7), foto = revisarFoto(c.cuerpo.comprobante);
      if (!/^\+?[\d\s-]+$/.test(telefono)) throw new Falla(400, 'Revisa el teléfono.');
      const lista = Object.entries((c.cuerpo.lineas ?? {}) as Datos);
      if (lista.length === 0 || lista.length > 30) throw new Falla(400, 'El carrito está vacío.');
      limitar(`pedido ${yo.id}`, 6, 60);
      return juntos(b, () => {
        const comprobante = b.hacer('INSERT INTO fotos (datos, de) VALUES (?, ?)', foto, yo.id).id;
        const pedido = b.hacer('INSERT INTO pedidos (cuenta, telefono, comprobante, creado) VALUES (?, ?, ?, ?)', yo.id, telefono, comprobante, ahora()).id;
        for (const [id, cantidad] of lista) {
          const p = b.uno<Producto>('SELECT * FROM productos WHERE id = ? AND disponible = 1', Number(id));
          if (!p) throw new Falla(409, 'Uno de los productos ya no está. Revisa el carrito.');
          if (!Number.isInteger(cantidad) || (cantidad as number) < 1 || (cantidad as number) > 20) throw new Falla(400, 'De cada producto se piden entre 1 y 20.');
          b.hacer('INSERT INTO lineas VALUES (?, ?, ?, ?, ?)', pedido, p.id, p.nombre, p.precio, cantidad as number);
        }
        return { estado: 201, cuerpo: pedidos('WHERE p.id = ?', pedido)[0] };
      });
    }],

    // Panel: citas
    ['GET', /^\/panel\/resumen$/, 'equipo', (c): Resumen => {
      const yo = quien(c), f = hoy(), n = (sql: string, ...v: Valor[]) => b.uno<{ n: number }>(sql, ...v)!.n;
      const suyas = yo.rol === 'atiende' ? `AND con = ${yo.id}` : '';
      const dias = b.todos<{ fecha: string; n: number }>(`SELECT fecha, count(*) n FROM citas WHERE estado <> 'cancelada' AND fecha BETWEEN ? AND ? ${suyas} GROUP BY fecha`, f, sumarDias(f, 6));
      return {
        citasHoy: n(`SELECT count(*) n FROM citas WHERE fecha = ? AND estado <> 'cancelada' ${suyas}`, f), porConfirmar: n(`SELECT count(*) n FROM citas WHERE fecha >= ? AND estado = 'pedida' ${suyas}`, f),
        pedidos: n("SELECT count(*) n FROM pedidos WHERE estado = 'nuevo'"), comentarios: n("SELECT count(*) n FROM comentarios WHERE estado = 'espera'"),
        cuentas: n('SELECT count(*) n FROM cuentas WHERE activa = 1'), noticias: n('SELECT count(*) n FROM noticias WHERE publicada = 1'),
        semana: Array.from({ length: 7 }, (_, i) => { const fecha = sumarDias(f, i); return { fecha, citas: dias.find((d) => d.fecha === fecha)?.n ?? 0 }; }),
      };
    }],
    ['GET', /^\/panel\/citas$/, 'equipo', (c) => {
      const yo = quien(c), desde = sumarDias(hoy(), -30);
      const lista = b.todos<Cita>(`${CITA} WHERE c.fecha >= ? ${yo.rol === 'atiende' ? `AND c.con = ${yo.id}` : ''} ORDER BY c.fecha, c.hora`, desde);
      // Lo que se conversa es de quien atiende: la administración ve el día y la hora, no el motivo ni las notas.
      return yo.rol === 'atiende' ? lista : lista.map((x) => ({ ...x, motivo: '', nota: '', apunte: '' }));
    }],
    ['PUT', /^\/panel\/citas\/(\d+)$/, 'equipo', (c) => {
      const yo = quien(c), cita = b.uno<Cita>('SELECT * FROM citas WHERE id = ?', Number(c.ids[0]));
      if (!cita || (yo.rol === 'atiende' && cita.con !== yo.id)) throw new Falla(404, 'No encontramos esa cita.');
      const estado = (c.cuerpo.estado ?? cita.estado) as EstadoCita, paso = momentoDe(cita.fecha, cita.hora) <= ahora();
      if (!Object.hasOwn(ESTADOS, estado)) throw new Falla(400, 'Ese estado no existe.');
      if (estado !== cita.estado) {
        if (cita.estado === 'cancelada') throw new Falla(409, 'La cita está cancelada: hay que pedir otra.');
        if ((estado === 'atendida' || estado === 'falto') && !paso) throw new Falla(409, 'Eso se marca cuando llega la hora de la cita.');
      }
      const apunte = c.cuerpo.apunte === undefined || yo.rol !== 'atiende' ? cita.apunte : texto(c.cuerpo.apunte, 'Apunte', 2000, 0);
      b.hacer('UPDATE citas SET estado = ?, apunte = ? WHERE id = ?', estado, apunte, cita.id);
      return { bien: true };
    }],
    ['GET', /^\/panel\/atencion\/(\d+)$/, 'equipo', (c) => atencionDe(agendaDe(c.ids[0], quien(c)))],
    ['PUT', /^\/panel\/atencion\/(\d+)$/, 'equipo', (c) => {
      const cuenta = agendaDe(c.ids[0], quien(c)), { bloques, ausencias } = c.cuerpo;
      atencionDe(cuenta);
      if (!Array.isArray(bloques) || bloques.length > 30 || !Array.isArray(ausencias) || ausencias.length > 100 || !ausencias.every(esFecha)) throw new Falla(400, 'Revisa el horario.');
      const lista = (bloques as Bloque[]).map((x) => {
        if (!Number.isInteger(x?.dia) || x.dia < 0 || x.dia > 6 || !esHora(x.desde) || !esHora(x.hasta)) throw new Falla(400, 'Revisa los días y las horas.');
        if (horasDe(x).length === 0) throw new Falla(400, `Entre las ${x.desde} y las ${x.hasta} no entra ninguna cita.`);
        return x;
      });
      for (const x of lista) if (lista.some((y) => y !== x && y.dia === x.dia && y.desde < x.hasta && x.desde < y.hasta)) throw new Falla(400, 'Hay dos bloques encimados el mismo día.');
      const tema = texto(c.cuerpo.tema, 'Tema', 80);
      juntos(b, () => {
        b.hacer('UPDATE cuentas SET tema = ? WHERE id = ?', tema, cuenta);
        b.hacer('DELETE FROM atencion WHERE cuenta = ?', cuenta);
        b.hacer('DELETE FROM ausencias WHERE cuenta = ?', cuenta);
        for (const x of lista) b.hacer('INSERT INTO atencion (cuenta, dia, desde, hasta) VALUES (?, ?, ?, ?)', cuenta, x.dia, x.desde, x.hasta);
        for (const f of new Set(ausencias as string[])) b.hacer('INSERT INTO ausencias VALUES (?, ?)', cuenta, f);
      });
      return atencionDe(cuenta);
    }],

    // Panel: contenidos, tienda, comentarios y cuentas
    ['GET', /^\/panel\/contenidos\/(\w+)$/, 'admin', ({ ids }) => filas(ids[0])],
    ['POST', /^\/panel\/contenidos\/(\w+)$/, 'admin', ({ ids, cuerpo }) => ({ estado: 201, cuerpo: guardarContenido(ids[0], cuerpo) })],
    ['PUT', /^\/panel\/contenidos\/(\w+)\/(\d+)$/, 'admin', ({ ids, cuerpo }) => guardarContenido(ids[0], cuerpo, Number(ids[1]))],
    ['DELETE', /^\/panel\/contenidos\/(\w+)\/(\d+)$/, 'admin', ({ ids: [tipo, id] }) => {
      if (definicion(tipo).fijo) throw new Falla(409, 'Estos textos se cambian, no se borran.');
      const f = b.uno<Fila>(`SELECT * FROM ${tipo} WHERE id = ?`, Number(id));
      if (!f) throw new Falla(404, 'Eso ya no existe.');
      juntos(b, () => {
        b.hacer(`DELETE FROM ${tipo} WHERE id = ?`, f.id);
        if (f.foto) b.hacer('DELETE FROM fotos WHERE id = ?', f.foto);
        if (tipo === 'materias') b.hacer("UPDATE materias SET requisito = '' WHERE requisito = ?", f.nombre);
      });
      return { bien: true };
    }],
    ['POST', /^\/panel\/fotos$/, 'admin', ({ cuerpo }) => ({ estado: 201, cuerpo: { id: b.hacer('INSERT INTO fotos (datos) VALUES (?)', revisarFoto(cuerpo.datos)).id } })],
    ['GET', /^\/panel\/pedidos$/, 'admin', () => pedidos('')],
    ['PUT', /^\/panel\/pedidos\/(\d+)$/, 'admin', ({ ids, cuerpo }) => {
      if (!['nuevo', 'aprobado', 'rechazado', 'entregado'].includes(cuerpo.estado as string)) throw new Falla(400, 'Ese estado no existe.');
      if (!b.hacer('UPDATE pedidos SET estado = ?, nota = ? WHERE id = ?', cuerpo.estado as string, texto(cuerpo.nota ?? '', 'Nota', 300, 0), Number(ids[0])).cambios) throw new Falla(404, 'No encontramos ese pedido.');
      return { bien: true };
    }],
    ['GET', /^\/panel\/comentarios$/, 'admin', () => b.todos("SELECT c.id, c.texto, c.creado, c.estado, c.responde, u.nombre, n.titulo, n.slug FROM comentarios c JOIN cuentas u ON u.id = c.cuenta JOIN noticias n ON n.id = c.noticia ORDER BY c.estado = 'espera' DESC, c.creado DESC LIMIT 200")],
    ['PUT', /^\/panel\/comentarios\/(\d+)$/, 'admin', ({ ids, cuerpo }) => {
      if (cuerpo.estado !== 'visible' && cuerpo.estado !== 'oculto') throw new Falla(400, 'Ese estado no existe.');
      if (!b.hacer('UPDATE comentarios SET estado = ? WHERE id = ?', cuerpo.estado, Number(ids[0])).cambios) throw new Falla(404, 'Ese comentario ya no está.');
      return { bien: true };
    }],
    ['GET', /^\/panel\/cuentas$/, 'admin', () => b.todos('SELECT id, nombre, correo, rol, tema, activa, creada FROM cuentas ORDER BY activa DESC, nombre COLLATE NOCASE')],
    ['PUT', /^\/panel\/cuentas\/(\d+)$/, 'admin', (c) => {
      const id = Number(c.ids[0]), { rol, activa } = c.cuerpo;
      if (id === quien(c).id) throw new Falla(409, 'Tu propia cuenta la cambia otra persona de administración.');
      if (rol !== 'persona' && rol !== 'atiende' && rol !== 'admin') throw new Falla(400, 'Ese permiso no existe.');
      const porVenir = rol === 'atiende' && activa ? 0 : b.todos<{ fecha: string; hora: string }>("SELECT fecha, hora FROM citas WHERE con = ? AND estado IN ('pedida', 'confirmada')", id).filter((x) => momentoDe(x.fecha, x.hora) > ahora()).length;
      if (porVenir) throw new Falla(409, `Tiene ${porVenir} ${porVenir === 1 ? 'cita' : 'citas'} por venir. Primero hay que cancelarlas.`);
      if (!b.hacer('UPDATE cuentas SET rol = ?, activa = ? WHERE id = ?', rol, activa ? 1 : 0, id).cambios) throw new Falla(404, 'No encontramos esa cuenta.');
      if (!activa) b.hacer('DELETE FROM sesiones WHERE cuenta = ?', id);
      return { bien: true };
    }],
    ['POST', /^\/panel\/cuentas\/(\d+)\/clave$/, 'admin', async (c) => {
      const id = Number(c.ids[0]), clave = azar().replace(/[^a-zA-Z0-9]/g, '').slice(0, 12);
      if (id === quien(c).id) throw new Falla(409, 'La tuya se cambia en «Mi cuenta».');
      if (!b.hacer('UPDATE cuentas SET clave = ? WHERE id = ?', await cifrar(clave), id).cambios) throw new Falla(404, 'No encontramos esa cuenta.');
      b.hacer('DELETE FROM sesiones WHERE cuenta = ?', id);
      return { clave };
    }],
  ];

  return async function responder({ metodo, ruta, cuerpo, llave, ip = '' }: Pedir): Promise<Respuesta> {
    try {
      const yo = await quienEs(llave);
      for (const [m, forma, permiso, manejar] of RUTAS) {
        const r = m === metodo ? forma.exec(ruta) : null;
        if (!r) continue;
        if (permiso !== 'todos' && !yo) throw new Falla(401, 'Entra a tu cuenta para seguir.');
        if ((permiso === 'admin' && yo!.rol !== 'admin') || (permiso === 'equipo' && yo!.rol === 'persona')) throw new Falla(403, 'Tu cuenta no tiene permiso para esto.');
        const datos = cuerpo && typeof cuerpo === 'object' && !Array.isArray(cuerpo) ? cuerpo as Datos : {};
        const salida = await manejar({ yo, cuerpo: datos, ids: r.slice(1), ip, llave }) as Respuesta | null;
        return salida && typeof salida === 'object' && 'estado' in salida && 'cuerpo' in salida ? salida : { estado: 200, cuerpo: salida };
      }
      throw new Falla(404, 'Esa dirección no existe.');
    } catch (e) {
      if (e instanceof Falla) return { estado: e.estado, cuerpo: { error: e.message } };
      console.error(e);
      return { estado: 500, cuerpo: { error: 'Algo falló de nuestro lado. Prueba otra vez.' } };
    }
  };
}
export type Responder = ReturnType<typeof crearApi>;
