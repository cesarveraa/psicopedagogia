/** Los textos de cada página. El panel los cambia, pero no los crea ni los borra: cada uno tiene su lugar. */
export const PAGINAS = [
  ['inicio', 'Inicio', '¡Bienvenido a Psicopedagogía!', 'La Psicopedagogía es el viaje perfecto si te apasiona entender cómo aprendemos y nos desarrollamos. En esta carrera combinas la psicología y la pedagogía para ayudar a superar dificultades de aprendizaje y acompañar a niños, adolescentes y adultos.'],
  ['mision', 'Inicio y Nosotros', 'Misión', 'Formar profesionales psicopedagogos, capaces de aportar a la solución de problemáticas del ámbito educativo y social de manera integral, con conocimientos de los fundamentos teórico-conceptuales y destrezas procedimentales de la Psicopedagogía, comprometidos con los principios de la misión y visión de la Universidad Católica Boliviana «San Pablo».'],
  ['vision', 'Inicio y Nosotros', 'Visión', 'Ser un referente en la formación relevante y pertinente de profesionales psicopedagogos que aporten en el mejoramiento de procesos de enseñanza y aprendizaje en contexto individual, educación formal y no formal, social y laboral.\n\nGenerar conocimiento científico que aporte a la solución de los problemas educativos y sociales, y brindar servicios psicopedagógicos integrales, atendiendo a las necesidades individuales y de diferentes grupos sociales.'],
  ['pregrado', 'Pregrado', 'Pregrado', 'Una carrera dedicada a crear, desarrollar y administrar propuestas educativas, presenciales y virtuales, en cuatro áreas: clínica, educativa, social y laboral. Sé parte de la renovación educativa y aporta a la transformación social.'],
  ['nosotros', 'Nosotros', 'Sobre nosotros', 'Somos docentes y estudiantes que trabajan con una idea sencilla: nadie aprende igual, y todos pueden aprender mejor con la ayuda adecuada.'],
  ['sce', 'SCE', 'Sociedad Científica Estudiantil', 'Estudiantes que investigan cómo aprende la gente, y lo comparten.'],
  ['sce-quienes', 'SCE', '¿Quiénes somos?', 'La Sociedad Científica Estudiantil (SCE) reúne a estudiantes de la carrera que quieren investigar desde los primeros semestres.\n\nCada gestión elige sus temas, busca un docente que acompañe y presenta lo que encontró en ferias y jornadas.'],
  ['sce-unirse', 'SCE', '¿Cómo unirse a la SCE?', '- Elige un tema que te dé curiosidad.\n- Ven a una reunión: son abiertas.\n- Suma tu nombre a un equipo, o propón uno nuevo.\n\nNo hace falta experiencia. Se aprende investigando.'],
  ['zona', 'Zona de Aprendizaje', 'Zona de Aprendizaje', 'Un lugar para estudiar acompañado, probar materiales y preguntar sin vergüenza.'],
  ['zona-quienes', 'Zona de Aprendizaje', '¿Quiénes somos?', 'Estudiantes de los últimos semestres que apoyan a otros estudiantes, con la guía de un docente.\n\nPreparan talleres de estudio, prueban materiales didácticos y ayudan a organizar trabajos y exámenes.'],
  ['zona-unirse', 'Zona de Aprendizaje', '¿Cómo unirse a la Zona?', '- Cuéntanos qué materia te sale bien.\n- Haz el taller de acompañamiento.\n- Elige un turno de dos horas a la semana.\n\nSi lo que buscas es ayuda, solo tienes que venir.'],
  ['iglesia', 'Obras sociales', 'Obras sociales de la Iglesia', 'Hogares, escuelas, bibliotecas y comedores donde la Psicopedagogía tiene mucho para dar: apoyo al estudio, trabajo con familias y escucha.'],
  ['semillas', 'Sembrando Semillas', 'Sembrando Semillas de Paz', 'Un proyecto para aprender junto a comunidades rurales: educación ambiental, agricultura sostenible y apoyo a emprendimientos. La meta es que cada persona tenga acceso a educación, a buenos alimentos y a oportunidades.'],
] as const;

export const GRUPOS = ['SCE: lo que hicimos', 'SCE: en curso', 'Zona: lo que hicimos', 'Zona: en curso', 'Semillas: en la universidad', 'Semillas: en el departamento', 'Semillas: en otros países', 'Obras sociales'] as const;
export type Grupo = (typeof GRUPOS)[number];

/** Las actividades son inventadas. Las instituciones son reales y llevan solo una descripción corta de lo que hacen. */
export const ACTIVIDADES: [grupo: Grupo, titulo: string, detalle: string, texto: string, dibujo?: string][] = [
  ['SCE: lo que hicimos', '¿Leer en pantalla o en papel?', 'Lectura', 'Dos cursos leyeron el mismo cuento, uno en papel y otro en el celular. Después contaron lo que recordaban y comparamos sus respuestas.'],
  ['SCE: lo que hicimos', 'Miedo a los números', 'Matemática', 'Entrevistas a estudiantes de primer año sobre el momento en que decidieron que «no eran buenos para matemáticas».'],
  ['SCE: lo que hicimos', 'La tarea en familia', 'Familias', 'Un registro de una semana: quién ayuda con la tarea, a qué hora y cuándo termina en pelea.'],
  ['SCE: en curso', 'Juegos para aprender en dos idiomas', 'Educación intercultural', 'Diseñamos juegos de mesa con palabras en castellano y aymara, y los probamos con cursos de primaria. Observamos qué palabras se quedan y cuáles se olvidan a la semana.'],
  ['Zona: lo que hicimos', 'Tutorías de media hora', 'Entre estudiantes', 'Sesiones cortas para destrabar una sola duda, con alguien que ya pasó por la materia.'],
  ['Zona: lo que hicimos', 'Biblioteca de materiales', 'Para llevar', 'Letras móviles, regletas y juegos de memoria que se prestan para las prácticas.'],
  ['Zona: lo que hicimos', 'Semana sin apuros', 'Antes de exámenes', 'Mesas de estudio en silencio, pausas guiadas y un taller para armar resúmenes.'],
  ['Zona: en curso', 'Un rincón de lectura fácil', 'Accesibilidad', 'Reescribimos textos difíciles de la carrera en lenguaje claro y pedimos a estudiantes de otras carreras que nos digan qué no se entiende.'],
  ['Semillas: en la universidad', 'Taller de liderazgo estudiantil', 'Desarrollo de habilidades', 'Dinámicas y ejercicios para practicar el trabajo en equipo, hablar en público y tomar decisiones.'],
  ['Semillas: en la universidad', 'Feria de investigación científica', 'Promoción académica', 'Estudiantes de varias áreas presentan sus proyectos y responden preguntas del público.'],
  ['Semillas: en la universidad', 'Seminario de actualización', 'Formación continua', 'Charlas con profesionales sobre herramientas nuevas para el aula y la consulta.'],
  ['Semillas: en el departamento', 'Jornada de integración', 'Trabajo en equipo', 'Un día de juegos y actividades al aire libre con equipos de distintas unidades.'],
  ['Semillas: en el departamento', 'Sesión de entrenamiento', 'Capacitación', 'Talleres prácticos para docentes y equipos que acompañan a comunidades.'],
  ['Semillas: en el departamento', 'Tormenta de ideas', 'Ideas nuevas', 'Una mesa abierta para proponer proyectos y elegir cuáles empezar.'],
  ['Semillas: en otros países', 'Conferencia internacional', 'Intercambio de conocimientos', 'Charlas y mesas redondas con educadores de otros países, para comparar experiencias.'],
  ['Semillas: en otros países', 'Intercambio cultural', 'Culturas', 'Estudiantes de distintos lugares comparten idiomas, costumbres y maneras de enseñar.'],
  ['Semillas: en otros países', 'Proyecto de cooperación', 'Colaboración', 'Trabajo conjunto con organizaciones de otros países en educación y cuidado del ambiente.'],
  ['Obras sociales', 'Conferencia Episcopal Boliviana', 'Coordinación pastoral', 'Reúne a los obispos del país y coordina el trabajo pastoral y social de la Iglesia católica.', '/obras/ceb.webp'],
  ['Obras sociales', 'Conferencia Boliviana de Religiosas y Religiosos', 'Vida consagrada', 'Reúne a las congregaciones religiosas que trabajan en Bolivia.', '/obras/cbr.webp'],
  ['Obras sociales', 'Escuelas de Cristo', 'Educación', 'Nacieron en Potosí en 1907, con el padre José Zampa, para niños de minas y comunidades que no tenían escuela.', '/obras/escuelas-cristo.webp'],
  ['Obras sociales', 'Fundación Arco Iris', 'Niñez y juventud', 'Trabaja en La Paz desde 1994 con niños, niñas y jóvenes que viven o trabajan en la calle.', '/obras/arcoiris.webp'],
  ['Obras sociales', 'Fundación Levántate Mujer', 'Formación para mujeres', 'Ofrece cursos con los que mujeres aprenden un oficio y generan sus propios ingresos.', '/obras/levantate-mujer.webp'],
  ['Obras sociales', 'Fundación Munasim Kullakita', 'Protección', 'Acompaña en El Alto a niñas y adolescentes que sufrieron violencia sexual, con refugio, escucha y apoyo para volver a estudiar.', '/obras/munasim.webp'],
  ['Obras sociales', 'Comedor San Calixto', 'Alimentación', 'Sirve almuerzos en La Paz a niños, personas mayores y gente en situación de calle.', '/obras/sanca.webp'],
  ['Obras sociales', 'Biblioteca Waliña', 'Lectura', 'Una biblioteca para niñas y niños.', '/obras/walina.webp'],
  ['Obras sociales', 'Fe y Alegría', 'Educación popular', 'Movimiento de educación popular con escuelas y formación técnica en Bolivia y otros países.', '/obras/feyalegria.webp'],
];
