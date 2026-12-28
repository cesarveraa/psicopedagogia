import { DOCENTES, MATERIAS } from '../datos/carrera';
import { CURSOS } from '../datos/cursos';
import { FRASES } from '../datos/frases';
import { NOTICIAS } from '../datos/noticias';
import { PRODUCTOS } from '../datos/productos';
import { TERMINOS } from '../datos/psicopedia';
import { ACTIVIDADES, PAGINAS } from '../datos/secciones';
import { juntos, type Base } from './base';
import { DURA, enBolivia, horasDe, diaDe, sumarDias } from './citas';

/** Las secciones se cargan aparte: las bases que ya existían no las tienen. */
function sembrarSecciones(b: Base): boolean {
  if (b.uno('SELECT 1 FROM paginas')) return false;
  juntos(b, () => {
    for (const p of PAGINAS) b.hacer('INSERT INTO paginas (clave, donde, titulo, texto) VALUES (?, ?, ?, ?)', ...p);
    for (const [grupo, titulo, detalle, texto, dibujo = ''] of ACTIVIDADES) b.hacer('INSERT INTO actividades (grupo, titulo, detalle, texto, dibujo) VALUES (?, ?, ?, ?, ?)', grupo, titulo, detalle, texto, dibujo);
  });
  return true;
}

/** Los contenidos con los que arranca la página. Solo se cargan si la base está vacía. */
export function sembrarContenidos(b: Base): boolean {
  const secciones = sembrarSecciones(b);
  if (b.uno('SELECT 1 FROM materias')) return secciones;
  juntos(b, () => {
    for (const n of NOTICIAS) b.hacer('INSERT INTO noticias (slug, titulo, fecha, area, resumen, texto) VALUES (?, ?, ?, ?, ?, ?)', n.slug, n.titulo, n.fecha, n.area, n.resumen, n.parrafos.join('\n\n'));
    for (const t of TERMINOS) b.hacer('INSERT INTO terminos (nombre, area, texto, ayuda) VALUES (?, ?, ?, ?)', t.nombre, t.area, t.texto, t.ayuda);
    for (const d of DOCENTES) b.hacer('INSERT INTO docentes (nombre, area, tema) VALUES (?, ?, ?)', d.nombre, d.area, d.tema);
    for (const c of CURSOS) b.hacer('INSERT INTO cursos (titulo, tipo, duracion, texto) VALUES (?, ?, ?, ?)', c.titulo, c.tipo, c.duracion, c.texto);
    for (const f of FRASES) b.hacer('INSERT INTO frases (texto) VALUES (?)', f);
    for (const p of PRODUCTOS) b.hacer('INSERT INTO productos (nombre, precio, texto, fondo, forma) VALUES (?, ?, ?, ?, ?)', p.nombre, p.precio, p.texto, p.fondo, p.forma);
    for (const m of MATERIAS) b.hacer('INSERT INTO materias (slug, nombre, area, semestre, optativa, creditos, texto, requisito, paralelos) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)', m.slug, m.nombre, m.area, m.semestre, m.optativa ? 1 : 0, m.creditos, m.texto, m.requisito ?? '', JSON.stringify(m.paralelos));
  });
  return true;
}

export const CLAVE_EJEMPLO = 'pulpi-2024';
export const EJEMPLOS = [
  { nombre: 'Ana Quiroga', correo: 'ana@example.com', rol: 'persona', tema: '', que: 'Estudiante' },
  { nombre: 'Teresa Aliaga', correo: 'teresa@example.com', rol: 'atiende', tema: 'Lectura, escritura y estudio', que: 'Atiende citas' },
  { nombre: 'Marcos Villalobos', correo: 'marcos@example.com', rol: 'atiende', tema: 'Orientación vocacional', que: '' },
  { nombre: 'Administración', correo: 'admin@example.com', rol: 'admin', tema: '', que: 'Administración' },
  { nombre: 'Luis Choque', correo: 'luis@example.com', rol: 'persona', tema: '', que: '' },
  { nombre: 'Daniela Rojas', correo: 'daniela@example.com', rol: 'persona', tema: '', que: '' },
] as const;

/** Personas, citas, pedidos y comentarios inventados. */
export async function sembrarEjemplos(b: Base, ahora: number, cifrar: (c: string) => Promise<string>) {
  if (b.uno("SELECT 1 FROM cuentas WHERE correo LIKE '%@example.com'")) return false;
  const clave = await cifrar(CLAVE_EJEMPLO);
  juntos(b, () => {
    const id = Object.fromEntries(EJEMPLOS.map((e) => [e.correo.split('@')[0], b.hacer('INSERT INTO cuentas (nombre, correo, clave, rol, tema, creada) VALUES (?, ?, ?, ?, ?, ?)', e.nombre, e.correo, clave, e.rol, e.tema, ahora).id]));
    const bloques = { teresa: [[0, '09:00', '12:00'], [2, '09:00', '12:00'], [3, '15:00', '18:00']], marcos: [[1, '14:30', '18:15'], [2, '10:30', '12:00'], [4, '09:00', '12:00']] } as const;
    for (const [q, lista] of Object.entries(bloques)) for (const [dia, desde, hasta] of lista) b.hacer('INSERT INTO atencion (cuenta, dia, desde, hasta) VALUES (?, ?, ?, ?)', id[q], dia, desde, hasta);

    const hoy = enBolivia(ahora).slice(0, 10);
    /** El n-ésimo turno de esa persona, contando días desde mañana, o hacia atrás. */
    const turno = (q: 'teresa' | 'marcos', n: number, paso: 1 | -1 = 1) => {
      for (let f = sumarDias(hoy, paso); ; f = sumarDias(f, paso)) {
        const horas = bloques[q].filter(([d]) => d === diaDe(f)).flatMap(([dia, desde, hasta]) => horasDe({ dia, desde, hasta }));
        if (n < horas.length) return [f, horas[n]] as const;
        n -= horas.length;
      }
    };
    const cita = (quien: string, con: 'teresa' | 'marcos', [f, h]: readonly [string, string], motivo: string, modo: string, estado: string, nota = '', apunte = '') =>
      b.hacer('INSERT INTO citas (quien, con, fecha, hora, motivo, modo, estado, nota, apunte, creada) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)', id[quien], id[con], f, h, motivo, modo, estado, nota, apunte, ahora - DURA * 60_000);
    cita('ana', 'teresa', turno('teresa', 1), 'Me cuesta estudiar', 'presencial', 'confirmada', 'Leo el mismo párrafo muchas veces y no me queda.');
    cita('luis', 'teresa', turno('teresa', 2), 'Lectura o escritura', 'virtual', 'pedida');
    cita('daniela', 'teresa', turno('teresa', 5), 'Organizar mi tiempo', 'presencial', 'pedida', 'Trabajo por las tardes.');
    cita('luis', 'marcos', turno('marcos', 0), 'Elegir carrera', 'presencial', 'confirmada');
    cita('daniela', 'marcos', turno('marcos', 3), 'Elegir carrera', 'virtual', 'pedida');
    cita('ana', 'teresa', turno('teresa', 0, -1), 'Organizar mi tiempo', 'presencial', 'atendida', '', 'Armamos una semana con tres bloques cortos de estudio. Revisar cómo le fue.');
    cita('luis', 'teresa', turno('teresa', 3, -1), 'Matemáticas', 'virtual', 'falto');

    const noticia = (slug: string) => b.uno<{ id: number }>('SELECT id FROM noticias WHERE slug = ?', slug)!.id;
    const feria = noticia('feria-de-juegos-que-ensenan');
    const comentar = (n: number, q: string, texto: string, estado: string, horas: number, responde: number | null = null) => b.hacer('INSERT INTO comentarios (noticia, cuenta, responde, texto, estado, creado) VALUES (?, ?, ?, ?, ?, ?)', n, id[q], responde, texto, estado, ahora - horas * 3600_000).id;
    const primero = comentar(feria, 'luis', '¿Dónde se pueden ver las instrucciones de la carrera de fracciones?', 'visible', 30);
    comentar(feria, 'admin', 'Están en la dirección de la carrera, y te las podemos fotocopiar.', 'visible', 26, primero);
    comentar(feria, 'daniela', 'Mi curso ya hizo su versión con tapitas. ¡Funciona!', 'espera', 3);
    for (const q of ['luis', 'daniela', 'teresa']) b.hacer('INSERT INTO gustos VALUES (?, ?)', feria, id[q]);

    const pedir = (q: string, estado: string, horas: number, ...cosas: [string, number][]) => {
      const p = b.hacer('INSERT INTO pedidos (cuenta, telefono, estado, creado) VALUES (?, ?, ?, ?)', id[q], '70000000', estado, ahora - horas * 3600_000).id;
      for (const [nombre, n] of cosas) { const x = b.uno<{ id: number; precio: number }>('SELECT id, precio FROM productos WHERE nombre = ?', nombre)!; b.hacer('INSERT INTO lineas VALUES (?, ?, ?, ?, ?)', p, x.id, nombre, x.precio, n); }
    };
    pedir('ana', 'aprobado', 50, ['Polera de Pulpi', 1], ['Stickers', 2]);
    pedir('daniela', 'nuevo', 5, ['Kit de sílabas', 1]);
  });
  return true;
}
