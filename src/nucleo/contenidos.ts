import { GRUPOS } from '../datos/secciones';

/** Lo que se edita desde el panel. El servidor valida con esto y el panel arma sus formularios con lo mismo. */
export type TipoCampo = 'texto' | 'largo' | 'escrito' | 'numero' | 'area' | 'fecha' | 'si' | 'foto' | 'opcion' | 'enlace' | 'requisito' | 'paralelos';
export interface Campo { clave: string; nombre: string; tipo: TipoCampo; maximo?: number; minimo?: number; opcional?: boolean; opciones?: string[]; ayuda?: string }
export interface Contenido { nombre: string; uno: string; nuevo: string; titulo: string; orden: string; campos: Campo[]; /** Se cambia, pero no se crea ni se borra. */ fijo?: boolean }

const area: Campo = { clave: 'area', nombre: 'Área', tipo: 'area' };

export const CONTENIDOS = {
  noticias: {
    nombre: 'Noticias', uno: 'la noticia', nuevo: 'Nueva noticia', titulo: 'titulo', orden: 'fecha DESC, id DESC',
    campos: [
      { clave: 'titulo', nombre: 'Título', tipo: 'texto', maximo: 120 },
      { clave: 'fecha', nombre: 'Fecha', tipo: 'fecha' }, area,
      { clave: 'resumen', nombre: 'Resumen', tipo: 'largo', maximo: 240, ayuda: 'Se ve en las tarjetas y en los buscadores.' },
      { clave: 'texto', nombre: 'Texto', tipo: 'escrito', maximo: 12000 },
      { clave: 'foto', nombre: 'Foto', tipo: 'foto', opcional: true },
      { clave: 'publicada', nombre: 'Publicada', tipo: 'si', ayuda: 'Sin marcar queda como borrador.' },
    ],
  },
  paginas: {
    nombre: 'Textos de las páginas', uno: 'el texto', nuevo: '', titulo: 'titulo', orden: 'id', fijo: true,
    campos: [{ clave: 'titulo', nombre: 'Título', tipo: 'texto', maximo: 80 }, { clave: 'texto', nombre: 'Texto', tipo: 'escrito', maximo: 1500 }],
  },
  actividades: {
    nombre: 'Actividades e instituciones', uno: 'la actividad', nuevo: 'Nueva actividad', titulo: 'titulo', orden: 'id',
    campos: [
      { clave: 'grupo', nombre: 'Dónde aparece', tipo: 'opcion', opciones: [...GRUPOS] },
      { clave: 'titulo', nombre: 'Título', tipo: 'texto', maximo: 90 },
      { clave: 'detalle', nombre: 'Tema', tipo: 'texto', maximo: 60 },
      { clave: 'texto', nombre: 'De qué trata', tipo: 'largo', maximo: 400 },
      { clave: 'foto', nombre: 'Foto', tipo: 'foto', opcional: true },
    ],
  },
  terminos: {
    nombre: 'Psicopedia', uno: 'la palabra', nuevo: 'Nueva palabra', titulo: 'nombre', orden: 'nombre COLLATE NOCASE',
    campos: [
      { clave: 'nombre', nombre: 'Palabra', tipo: 'texto', maximo: 80 }, area,
      { clave: 'texto', nombre: 'Qué significa', tipo: 'largo', maximo: 400 },
      { clave: 'ayuda', nombre: 'Consejo práctico', tipo: 'largo', maximo: 240 },
    ],
  },
  materias: {
    nombre: 'Materias', uno: 'la materia', nuevo: 'Nueva materia', titulo: 'nombre', orden: 'optativa, semestre, id',
    campos: [
      { clave: 'nombre', nombre: 'Nombre', tipo: 'texto', maximo: 80 }, area,
      { clave: 'semestre', nombre: 'Semestre', tipo: 'numero', minimo: 1, maximo: 8 },
      { clave: 'creditos', nombre: 'Créditos', tipo: 'numero', minimo: 1, maximo: 20 },
      { clave: 'optativa', nombre: 'Es optativa', tipo: 'si' },
      { clave: 'texto', nombre: 'De qué trata', tipo: 'largo', maximo: 300 },
      { clave: 'requisito', nombre: 'Requisito', tipo: 'requisito', opcional: true },
      { clave: 'paralelos', nombre: 'Paralelos y horarios', tipo: 'paralelos' },
    ],
  },
  docentes: {
    nombre: 'Docentes', uno: 'el docente', nuevo: 'Nuevo docente', titulo: 'nombre', orden: 'id',
    campos: [{ clave: 'nombre', nombre: 'Nombre', tipo: 'texto', maximo: 80 }, area, { clave: 'tema', nombre: 'Tema', tipo: 'texto', maximo: 120 }],
  },
  cursos: {
    nombre: 'Posgrado y cursos', uno: 'el curso', nuevo: 'Nuevo curso', titulo: 'titulo', orden: 'id',
    campos: [
      { clave: 'titulo', nombre: 'Título', tipo: 'texto', maximo: 120 },
      { clave: 'tipo', nombre: 'Tipo', tipo: 'opcion', opciones: ['Maestría', 'Diplomado', 'Curso', 'Taller'] },
      { clave: 'duracion', nombre: 'Duración', tipo: 'texto', maximo: 60 },
      { clave: 'texto', nombre: 'De qué trata', tipo: 'largo', maximo: 400 },
      { clave: 'enlace', nombre: 'Enlace para inscribirse', tipo: 'enlace', maximo: 300, opcional: true },
    ],
  },
  productos: {
    nombre: 'Productos', uno: 'el producto', nuevo: 'Nuevo producto', titulo: 'nombre', orden: 'id',
    campos: [
      { clave: 'nombre', nombre: 'Nombre', tipo: 'texto', maximo: 60 },
      { clave: 'precio', nombre: 'Precio en bolivianos', tipo: 'numero', minimo: 1, maximo: 10000 },
      { clave: 'texto', nombre: 'Descripción', tipo: 'texto', maximo: 120 },
      { clave: 'foto', nombre: 'Foto', tipo: 'foto', opcional: true, ayuda: 'Sin foto se usa el dibujo de Pulpi.' },
      { clave: 'disponible', nombre: 'Se puede pedir', tipo: 'si' },
    ],
  },
  frases: {
    nombre: 'Frases de Pulpi', uno: 'la frase', nuevo: 'Nueva frase', titulo: 'texto', orden: 'id',
    campos: [{ clave: 'texto', nombre: 'Lo que dice Pulpi', tipo: 'texto', maximo: 140 }],
  },
} satisfies Record<string, Contenido>;

export type TipoContenido = keyof typeof CONTENIDOS;
export type Fila = Record<string, string | number | null> & { id: number };
