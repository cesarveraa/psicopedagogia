import type { Area } from './carrera';

export interface Noticia { slug: string; titulo: string; fecha: string; area: Area; resumen: string; parrafos: string[] }

/** Noticias de ejemplo, sin personas ni instituciones reales. */
export const NOTICIAS: Noticia[] = [
  {
    slug: 'feria-de-juegos-que-ensenan', titulo: 'Una tarde de juegos que enseñan', fecha: '2026-11-20', area: 'educativa',
    resumen: 'Estudiantes de Juego y Aprendizaje llevan al patio doce juegos hechos con cartón, tapitas y hojas recicladas.',
    parrafos: [
      'Doce equipos presentaron juegos para practicar sílabas, sumas, memoria y turnos. La regla era una sola: que cualquier docente pudiera hacerlos con materiales de casa.',
      'El favorito fue una carrera de fracciones en la que avanza quien explica su jugada, no quien contesta más rápido.',
      'Las instrucciones de cada juego quedan disponibles para quien quiera repetirlos en su curso.',
    ],
  },
  {
    slug: 'taller-leer-sin-miedo', titulo: 'Taller: leer sin miedo', fecha: '2026-11-06', area: 'clinica',
    resumen: 'Cuatro encuentros para familias y docentes sobre cómo acompañar a quien le cuesta leer.',
    parrafos: [
      'Leer en voz alta frente al curso puede ser un mal momento para quien tiene dificultades. El taller propone otras maneras de practicar, en casa y en el aula.',
      'Se trabajan señales de alerta, textos cortos, lectura compartida y cuándo conviene pedir una evaluación.',
      'No hace falta saber del tema. Alcanza con traer un libro que le guste a la persona a la que acompañas.',
    ],
  },
  {
    slug: 'biblioteca-del-barrio', titulo: 'Una biblioteca que se mueve por el barrio', fecha: '2026-10-16', area: 'social',
    resumen: 'El proyecto de Psicopedagogía Comunitaria suma una segunda ruta los sábados.',
    parrafos: [
      'Una carretilla, ochenta libros y un toldo. Así empezó la biblioteca móvil que cada sábado se instala en una plaza distinta.',
      'En la nueva ruta, los vecinos eligen qué libros vuelven y cuáles se cambian. También hay cuentos contados en aymara.',
    ],
  },
  {
    slug: 'elegir-carrera-sin-apuro', titulo: 'Elegir carrera, sin apuro', fecha: '2026-09-25', area: 'laboral',
    resumen: 'Orientación Vocacional abre conversaciones cortas para estudiantes de último año de colegio.',
    parrafos: [
      'No es un test que te dice qué estudiar. Son treinta minutos para ordenar lo que te gusta, lo que se te da bien y lo que necesitas averiguar.',
      'Cada persona se va con tres preguntas para hacerle a alguien que trabaje en lo que le interesa.',
    ],
  },
  {
    slug: 'como-armar-tu-semestre', titulo: 'Cómo armar tu semestre sin sufrir', fecha: '2026-08-14', area: 'base',
    resumen: 'Tres consejos de Pulpi antes de elegir materias.',
    parrafos: [
      'Primero, mira los requisitos. Una materia que te abre otras dos vale más que una suelta.',
      'Segundo, no llenes todos los huecos. Un horario apretado se ve ordenado en el papel y pesa en octubre.',
      'Tercero, prueba varias combinaciones en el armador de horarios antes de decidir. Para eso está.',
    ],
  },
];

export const fechaLarga = (f: string) => new Date(`${f}T12:00:00`).toLocaleDateString('es', { day: 'numeric', month: 'long', year: 'numeric' });
