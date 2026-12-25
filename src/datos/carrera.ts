export type Area = 'base' | 'clinica' | 'educativa' | 'social' | 'laboral';

export const AREAS: Record<Exclude<Area, 'base'>, { nombre: string; lema: string; texto: string; donde: string }> = {
  clinica: {
    nombre: 'Clínica', lema: 'Cuando aprender cuesta',
    texto: 'Evalúa cómo aprende una persona, encuentra dónde está la dificultad y arma con ella un plan de apoyo.',
    donde: 'Gabinetes psicopedagógicos, centros de salud y consulta privada.',
  },
  educativa: {
    nombre: 'Educativa', lema: 'Dentro del aula',
    texto: 'Trabaja con docentes para que la clase funcione para todos, también para quien necesita otra forma de aprender.',
    donde: 'Colegios, universidades y proyectos de educación virtual.',
  },
  social: {
    nombre: 'Social', lema: 'Aprender fuera del colegio',
    texto: 'Lleva la educación a barrios, familias y comunidades, con programas pensados junto a la gente.',
    donde: 'Fundaciones, municipios y programas comunitarios.',
  },
  laboral: {
    nombre: 'Laboral', lema: 'Aprender en el trabajo',
    texto: 'Diseña capacitaciones y acompaña a los equipos cuando tienen que aprender algo nuevo.',
    donde: 'Empresas, instituciones públicas y centros de capacitación.',
  },
};

export interface Clase { dia: number; inicio: string; fin: string }
export interface Paralelo { letra: string; clases: Clase[]; docente: string; aula: string }
export interface Materia {
  slug: string; nombre: string; semestre: number; area: Area; creditos: number; texto: string; requisito?: string; optativa: boolean; paralelos: Paralelo[];
}
export interface Docente { nombre: string; area: Area; tema: string }

export const DIAS = ['Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes', 'Sábado'];
export const BLOQUES = [['07:15', '08:45'], ['09:00', '10:30'], ['10:45', '12:15'], ['14:30', '16:00'], ['16:15', '17:45'], ['18:00', '19:30']] as const;

/** Docentes inventados. */
export const DOCENTES: Docente[] = [
  { nombre: 'Teresa Aliaga', area: 'clinica', tema: 'Dificultades de lectura y escritura' },
  { nombre: 'Marcos Villalobos', area: 'clinica', tema: 'Evaluación del aprendizaje' },
  { nombre: 'Noemí Cárdenas', area: 'educativa', tema: 'Didáctica y aula inclusiva' },
  { nombre: 'Julián Peredo', area: 'educativa', tema: 'Educación virtual' },
  { nombre: 'Ruth Mamani', area: 'social', tema: 'Educación comunitaria e intercultural' },
  { nombre: 'Esteban Ríos', area: 'social', tema: 'Trabajo con familias' },
  { nombre: 'Carla Montenegro', area: 'laboral', tema: 'Capacitación de adultos' },
  { nombre: 'Hugo Salvatierra', area: 'base', tema: 'Investigación y estadística' },
];

type Fila = [nombre: string, area: Area, creditos: number, texto: string, requisito?: string];

const PLAN: Fila[][] = [
  [
    ['Introducción a la Psicopedagogía', 'base', 4, 'Qué hace un psicopedagogo, de dónde viene la profesión y cómo se reparte en sus cuatro áreas.'],
    ['Psicología General', 'base', 4, 'Atención, memoria, emoción y motivación: los procesos que están detrás de todo aprendizaje.'],
    ['Pedagogía General', 'educativa', 4, 'Las grandes ideas sobre enseñar y aprender, y qué queda de ellas en un aula de hoy.'],
    ['Comunicación Oral y Escrita', 'base', 3, 'Escribir informes que se entiendan y hablar con familias, docentes y equipos.'],
  ],
  [
    ['Desarrollo Infantil', 'base', 4, 'Cómo crecen el lenguaje, el movimiento y el pensamiento en la infancia.', 'Psicología General'],
    ['Teorías del Aprendizaje', 'educativa', 4, 'Del conductismo al constructivismo, con ejemplos para reconocer cada una en la práctica.', 'Pedagogía General'],
    ['Neurociencias y Aprendizaje', 'clinica', 4, 'Qué se sabe del cerebro que aprende, y qué mitos conviene dejar atrás.', 'Psicología General'],
    ['Sociología de la Educación', 'social', 3, 'La escuela vista desde su comunidad: desigualdad, cultura y acceso.'],
  ],
  [
    ['Adolescencia y Adultez', 'base', 4, 'Aprender después de la infancia: identidad, estudio, trabajo y vejez.', 'Desarrollo Infantil'],
    ['Didáctica General', 'educativa', 4, 'Planificar una clase completa: objetivo, actividad, materiales y evaluación.', 'Teorías del Aprendizaje'],
    ['Estadística para la Educación', 'base', 4, 'Leer resultados, comparar grupos y no sacar conclusiones de más.'],
    ['Educación Intercultural', 'social', 3, 'Trabajar con varias lenguas y saberes en un mismo grupo.', 'Sociología de la Educación'],
  ],
  [
    ['Dificultades de la Lectura y Escritura', 'clinica', 5, 'Reconocer señales de dislexia y otras dificultades, y elegir cómo apoyar.', 'Neurociencias y Aprendizaje'],
    ['Evaluación Psicopedagógica', 'clinica', 5, 'Entrevista, observación y pruebas: reunir información antes de opinar.', 'Estadística para la Educación'],
    ['Currículo y Planificación', 'educativa', 4, 'Cómo se decide qué se enseña, y cómo adaptarlo a quien lo necesita.', 'Didáctica General'],
    ['Metodología de la Investigación', 'base', 4, 'De una pregunta a un estudio que se pueda hacer con lo que hay.', 'Estadística para la Educación'],
  ],
  [
    ['Dificultades en Matemática', 'clinica', 5, 'Discalculia, ansiedad ante los números y maneras de volver a empezar.', 'Evaluación Psicopedagógica'],
    ['Educación Inclusiva', 'educativa', 5, 'Diseñar para todos desde el principio, en vez de corregir después.', 'Currículo y Planificación'],
    ['Psicopedagogía Comunitaria', 'social', 4, 'Diagnóstico y proyectos junto a un barrio, un centro o una comunidad.', 'Educación Intercultural'],
    ['Aprendizaje en Adultos', 'laboral', 4, 'Qué cambia cuando quien aprende ya tiene experiencia, horarios y dudas propias.', 'Adolescencia y Adultez'],
  ],
  [
    ['Intervención Clínica I', 'clinica', 5, 'Del informe al plan: metas, sesiones y seguimiento.', 'Dificultades en Matemática'],
    ['Entornos Virtuales de Aprendizaje', 'educativa', 4, 'Armar un curso en línea que la gente termine.', 'Currículo y Planificación'],
    ['Orientación Familiar', 'social', 4, 'Conversar con las familias y encontrar acuerdos posibles.', 'Psicopedagogía Comunitaria'],
    ['Diseño de Capacitaciones', 'laboral', 4, 'Detectar qué falta aprender en un equipo y diseñar cómo lograrlo.', 'Aprendizaje en Adultos'],
  ],
  [
    ['Intervención Clínica II', 'clinica', 5, 'Casos completos, con supervisión y trabajo con otros profesionales.', 'Intervención Clínica I'],
    ['Orientación Vocacional', 'laboral', 4, 'Acompañar a quien elige una carrera, un oficio o un cambio.', 'Diseño de Capacitaciones'],
    ['Gestión de Proyectos Educativos', 'social', 4, 'Presupuesto, equipo, tiempos e indicadores de un proyecto real.', 'Orientación Familiar'],
    ['Taller de Investigación', 'base', 4, 'Preparar el perfil de grado con ayuda y con fechas.', 'Metodología de la Investigación'],
  ],
  [
    ['Práctica Profesional', 'educativa', 8, 'Un semestre en un colegio, un centro o una institución, con acompañamiento.', 'Intervención Clínica II'],
    ['Ética Profesional', 'base', 3, 'Confidencialidad, límites y decisiones difíciles.'],
    ['Seminario de Grado', 'base', 5, 'Cerrar y defender el trabajo final.', 'Taller de Investigación'],
  ],
];

const OPTATIVAS: Fila[] = [
  ['Lengua de Señas', 'social', 3, 'Bases de la lengua de señas para comunicarte en el aula y en la consulta.'],
  ['Juego y Aprendizaje', 'educativa', 3, 'Diseñar y probar juegos que enseñen algo de verdad.'],
  ['Arte y Expresión', 'clinica', 3, 'Dibujo, cuerpo y música como formas de contar lo que cuesta decir.'],
];

const MODALIDADES = [[0, 2], [1, 3], [2, 4], [0, 4], [1, 4], [5]];

export const slugDe = (t: string) => t.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-');

/** Horarios de ejemplo. Salen de una fórmula fija, así son los mismos en cada compilación. */
function paralelos(i: number, area: Area): Paralelo[] {
  const docentes = area === 'base' ? DOCENTES : DOCENTES.filter((d) => d.area === area || d.area === 'base');
  return Array.from({ length: 2 + (i % 2) }, (_, k) => {
    // El paralelo A va en la mañana, el B en la tarde y el C en días mezclados.
    const dias = [MODALIDADES[i % 2], MODALIDADES[(i + 1) % 2], MODALIDADES[2 + (i % 4)]][k];
    const enLaMitad = (Math.floor(i / 4) + Math.floor((i % 4) / 2)) % 3;
    const b = [enLaMitad, 3 + ((enLaMitad + 1) % 3), (i + 2) % 6][k];
    // El sábado se pasa todo junto, en la mañana.
    const clases = dias.length === 1
      ? [0, 1].map((n) => ({ dia: 5, inicio: BLOQUES[n + (enLaMitad % 2)][0], fin: BLOQUES[n + (enLaMitad % 2)][1] }))
      : dias.map((dia) => ({ dia, inicio: BLOQUES[b][0], fin: BLOQUES[b][1] }));
    return { letra: 'ABC'[k], clases, docente: docentes[(i + k) % docentes.length].nombre, aula: `${'ABC'[(i + k) % 3]}-${100 + ((i * 7 + k * 13) % 24)}` };
  });
}

export const MATERIAS: Materia[] = [...PLAN.flatMap((filas, s) => filas.map((f) => ({ f, semestre: s + 1, optativa: false }))), ...OPTATIVAS.map((f) => ({ f, semestre: 5, optativa: true }))]
  .map(({ f: [nombre, area, creditos, texto, requisito], semestre, optativa }, i) => ({
    slug: slugDe(nombre), nombre, area, creditos, texto, requisito, semestre, optativa, paralelos: paralelos(i, area),
  }));

export const nombreArea = (a: Area) => (a === 'base' ? 'Formación básica' : `Área ${AREAS[a].nombre.toLowerCase()}`);
