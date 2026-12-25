import type { Area } from './carrera';

export const TERMINOS: { nombre: string; area: Area; texto: string; ayuda: string }[] = [
  { nombre: 'Adaptación curricular', area: 'educativa', texto: 'Cambio en lo que se enseña, en cómo se enseña o en cómo se evalúa, para que un estudiante pueda participar y avanzar.', ayuda: 'Dar más tiempo o aceptar respuestas orales ya es una adaptación.' },
  { nombre: 'Aprendizaje significativo', area: 'educativa', texto: 'Ocurre cuando lo nuevo se conecta con algo que la persona ya sabe. La idea es de David Ausubel.', ayuda: 'Antes de explicar, pregunta qué saben del tema.' },
  { nombre: 'Conciencia fonológica', area: 'clinica', texto: 'Capacidad de reconocer y manejar los sonidos del habla: rimas, sílabas y fonemas. Ayuda a aprender a leer.', ayuda: 'Jugar a encontrar palabras que riman la ejercita.' },
  { nombre: 'Discalculia', area: 'clinica', texto: 'Dificultad persistente para comprender los números y calcular, que no se explica por falta de enseñanza ni de esfuerzo.', ayuda: 'Los objetos y las rectas numéricas ayudan más que repetir la tabla.' },
  { nombre: 'Dislexia', area: 'clinica', texto: 'Dificultad persistente para leer con precisión y fluidez. No tiene que ver con la inteligencia.', ayuda: 'No obligues a leer en voz alta sin preparación.' },
  { nombre: 'Educación inclusiva', area: 'educativa', texto: 'Enfoque que cambia la escuela para que todos aprendan juntos, en vez de pedirle a cada estudiante que se adapte solo.', ayuda: 'Empieza por preguntar qué barrera hay en la actividad.' },
  { nombre: 'Funciones ejecutivas', area: 'clinica', texto: 'Habilidades para planificar, mantener la atención, controlar impulsos y cambiar de estrategia.', ayuda: 'Dividir una tarea larga en pasos visibles les quita carga.' },
  { nombre: 'Metacognición', area: 'educativa', texto: 'Darse cuenta de cómo uno piensa y aprende, y ajustar la manera de estudiar según eso.', ayuda: 'Al terminar, pregunta: ¿qué te funcionó y qué harías distinto?' },
  { nombre: 'Orientación vocacional', area: 'laboral', texto: 'Acompañamiento para decidir qué estudiar o en qué trabajar, a partir de intereses, habilidades y posibilidades.', ayuda: 'Conversar con alguien del oficio enseña más que un folleto.' },
  { nombre: 'TDAH', area: 'clinica', texto: 'Trastorno por déficit de atención e hiperactividad. Aparece en la infancia, puede seguir en la adultez y lo diagnostica un profesional de salud.', ayuda: 'Instrucciones cortas, de una en una, y pausas para moverse.' },
  { nombre: 'Zona de desarrollo próximo', area: 'educativa', texto: 'La distancia entre lo que alguien hace solo y lo que logra con ayuda. Es un concepto de Lev Vygotski.', ayuda: 'Da la ayuda justa y retírala de a poco.' },
];
