export type SkillKey = 'html' | 'qr' | 'format' | 'security' | 'legal';

export type ReviewStage = 0 | 1 | 2 | 3;

export interface ReviewCardDef {
  id: string;
  skill: SkillKey;
  question: string;
  answer: string;
  tip: string;
}

export interface ReviewProgress {
  cardId: string;
  stage: ReviewStage; // 0 = nueva/fallo (2 días), 1 = 5 días, 2 = 10 días, 3 = dominada
  dueAt: string; // ISO date
  lastResult: 'right' | 'wrong' | null;
  attempts: number;
}

export interface PracticeMission {
  id: string;
  skill: SkillKey;
  targetView: 'converter' | 'qr' | 'formatter' | 'doctor' | 'legal';
  title: string;
  instruction: string;
  steps: readonly [string, string, string];
  ctaLabel: string;
  points: number;
  verifyHint: string;
  featured?: boolean;
}

export interface DailyChallenge {
  id: string;
  skill: SkillKey;
  targetView: 'converter' | 'qr' | 'formatter' | 'doctor' | 'legal';
  title: string;
  shortPrompt: string;
  durationLabel: string;
  points: number;
}

export interface PlainTerm {
  id: string;
  term: string;
  shortTitle: string;
  explanation10yo: string;
  example: string;
}

export interface LearningState {
  points: number;
  completedDailyDates: string[]; // YYYY-MM-DD
  completedMissions: string[];
  skillScores: Record<SkillKey, number>; // 0..100
  reviews: Record<string, ReviewProgress>;
  activeMissionId: string | null;
  termsOpened: string[];
}

export const SKILL_LABELS: Record<SkillKey, string> = {
  html: 'HTML',
  qr: 'QR',
  format: 'Limpieza',
  security: 'Seguridad',
  legal: 'Legal',
};

export const ENCOURAGING_MESSAGES: ReadonlyArray<string> = [
  '¡Muy bien! Un pasito tranquilo hoy vale muchísimo.',
  '¡Excelente trabajo! Aprendiste haciendo, sin afán.',
  '¡Genial! Cada práctica suma confianza en tu código.',
  '¡Buen ritmo! Ya puedes descansar tranquilo por hoy.',
];

export const PLAIN_TERMS: ReadonlyArray<PlainTerm> = [
  {
    id: 'ley-1581',
    term: 'Ley 1581',
    shortTitle: 'Ley 1581 de Colombia',
    explanation10yo:
      'Es una regla de Colombia que cuida tus datos personales (tu nombre, correo o teléfono). Dice que nadie puede guardarlos o usarlos sin pedirte permiso claro primero.',
    example: 'Como cuando un amigo pide permiso antes de anotar tu número en su libreta.',
  },
  {
    id: 'cadenas-markov',
    term: 'Cadenas de Markov',
    shortTitle: 'Cadenas de Markov',
    explanation10yo:
      'Es una forma de adivinar qué puede pasar después mirando SOLO dónde estás ahora. No necesita recordar toda la historia vieja.',
    example: 'Como si el clima de mañana dependiera solo de si hoy llueve o hace sol.',
  },
  {
    id: 'phishing',
    term: 'Phishing',
    shortTitle: 'Engaño de pesca (Phishing)',
    explanation10yo:
      'Es cuando alguien te manda un mensaje falso fingiendo ser un banco o amigo para sacarte tu clave. Usa un anzuelo para que caigas por susto o prisa.',
    example: 'Un correo que dice "tu cuenta se bloqueará hoy, escribe tu contraseña aquí".',
  },
  {
    id: 'xss',
    term: 'XSS',
    shortTitle: 'Código infiltrado (XSS)',
    explanation10yo:
      'Pasa cuando alguien mete un pedacito de código tramposo dentro de un formulario o mensaje, y la página lo obedece sin darse cuenta.',
    example: 'Como si te pasaran una nota en clase y tú la leyeras en voz alta sin mirar si era una broma.',
  },
  {
    id: 'csrf',
    term: 'CSRF',
    shortTitle: 'Envío falso (CSRF)',
    explanation10yo:
      'Es cuando otra página engañosa manda una orden a tu cuenta sin que tú quieras, aprovechando que dejaste la sesión abierta.',
    example: 'Como si alguien firmara un papel con tu nombre mientras fuiste al baño.',
  },
  {
    id: 'cors',
    term: 'CORS',
    shortTitle: 'Permiso entre páginas (CORS)',
    explanation10yo:
      'Es la lista de invitados que le dice a tu servidor desde qué páginas sí se vale pedir datos y desde cuáles no.',
    example: 'Como un portero que solo deja entrar a quienes están en la lista.',
  },
  {
    id: 'https',
    term: 'HTTPS',
    shortTitle: 'Candado seguro (HTTPS)',
    explanation10yo:
      'Es una forma de enviar mensajes por internet dentro de un sobre cerrado para que nadie en el camino pueda leerlos.',
    example: 'http es una postal abierta; https es una carta en sobre sellado.',
  },
  {
    id: 'nit',
    term: 'NIT',
    shortTitle: 'Número de negocio (NIT)',
    explanation10yo:
      'Es como la cédula de una empresa o negocio en Colombia. Sirve para saber exactamente quién responde si compras algo.',
    example: 'Así como tú tienes un documento, una tienda formal tiene su NIT.',
  },
  {
    id: 'rnbd',
    term: 'RNBD',
    shortTitle: 'Registro de bases de datos (RNBD)',
    explanation10yo:
      'Es un cuaderno oficial del gobierno donde algunas empresas grandes anotan qué listas de datos de personas tienen.',
    example: 'No todas las páginas pequeñas tienen que anotarse; depende del tamaño del negocio.',
  },
  {
    id: 'cookies',
    term: 'Cookies',
    shortTitle: 'Cookies del navegador',
    explanation10yo:
      'Son papelitos chiquitos que una página guarda en tu navegador para recordar cosas, como si elegiste modo oscuro.',
    example: 'Algunas solo sirven para que la página funcione; otras siguen tus clics y sí necesitan permiso.',
  },
  {
    id: 'minificar',
    term: 'Minificar',
    shortTitle: 'Hacer liviano (minificar)',
    explanation10yo:
      'Es quitar espacios, saltos de línea y notas que solo leemos los humanos, para que el archivo pese menos y cargue más rápido.',
    example: 'Como doblar bien la ropa para que quepa mejor en la maleta, sin botar ninguna prenda.',
  },
  {
    id: 'pwa',
    term: 'PWA',
    shortTitle: 'App web instalable (PWA)',
    explanation10yo:
      'Es una página web tan bien hecha que la puedes instalar en el celular o computador y usarla como una app, hasta sin internet.',
    example: 'Blue Codet es una PWA: se abre desde un ícono en tu pantalla.',
  },
  {
    id: 'localstorage',
    term: 'LocalStorage',
    shortTitle: 'Cajón local (localStorage)',
    explanation10yo:
      'Es un cajoncito dentro de tu mismo navegador donde la página guarda tus borradores para que no se pierdan al cerrar.',
    example: 'Como una libreta en tu escritorio: no sale de tu cuarto.',
  },
  {
    id: 'espectro-em',
    term: 'Espectro EM',
    shortTitle: 'Espectro electromagnético',
    explanation10yo:
      'Es la familia completa de ondas de energía: radio, Wi-Fi, calor, luz que vemos, UV, rayos X y gamma. Solo cambia qué tan rápido vibran.',
    example: 'De todo ese piano gigante, tus ojos solo ven una pequeña tecla de colores.',
  },
  {
    id: 'csma-ca',
    term: 'CSMA/CA',
    shortTitle: 'Escuchar antes de hablar (Wi-Fi)',
    explanation10yo:
      'Es la regla del Wi-Fi para que dos equipos no hablen al mismo tiempo. Primero escucha si el aire está libre y luego manda su mensaje.',
    example: 'Como levantar la mano en clase en vez de gritar todos a la vez.',
  },
  {
    id: 'fhss-afh',
    term: 'FHSS / AFH',
    shortTitle: 'Salto de canales (Bluetooth)',
    explanation10yo:
      'Bluetooth cambia muy rápido entre 79 canales para esquivar el ruido. Con AFH marca los canales ocupados por Wi-Fi y los evita.',
    example: 'Como cambiar de carril en una vía para evitar el trancón.',
  },
  {
    id: 'am-fm',
    term: 'AM y FM',
    shortTitle: 'Radio AM y FM',
    explanation10yo:
      'Dos formas de montar sonido en una onda: AM cambia qué tan alta es la ola y FM cambia qué tan pegadas van sus crestas.',
    example: 'AM sube/baja el volumen de un silbido; FM sube/baja la nota.',
  },
  {
    id: 'usb-hid',
    term: 'USB HID',
    shortTitle: 'Informe de teclado USB',
    explanation10yo:
      'Cuando pulsas una tecla, el teclado manda un paquete chiquito de 8 bytes por el cable USB y el sistema traduce ese número a una letra.',
    example: 'El número 0x04 significa la tecla A antes de aplicar tu idioma.',
  },
  {
    id: 'capas-red',
    term: 'Capas de red',
    shortTitle: 'Encapsulación (App → TCP → IP → MAC)',
    explanation10yo:
      'Antes de viajar por aire, fibra o cobre, cada capa le pone su propia etiqueta al mensaje; al llegar, el otro equipo las quita en orden inverso.',
    example: 'Una carta dentro de un sobre, y ese sobre dentro de una caja con dirección.',
  },
  {
    id: 'bucle-agente',
    term: 'Bucle acotado',
    shortTitle: 'Bucle corto y 3 velocidades',
    explanation10yo:
      'El agente resuelve en pocos pasos (1 a 6): lo exacto sin IA (Nivel 0), lo normal con modelo pequeño (Nivel 1) y lo difícil bajo demanda (Nivel 2).',
    example: 'Así es rápido y liviano en tu PC sin adivinar.',
  },
];

export const PRACTICE_MISSIONS: ReadonlyArray<PracticeMission> = [
  {
    id: 'mission-button',
    skill: 'html',
    targetView: 'converter',
    title: 'Crear mi primer HTML',
    instruction: 'Arma una tarjeta simple con un botón azul en el mismo Convertidor.',
    steps: [
      'Abre el Convertidor y cambia el título dentro de <h2> por tu propio mensaje.',
      'Edita el texto del botón <button> para que diga algo tuyo.',
      'Pulsa convertir y mira tu página unida en un solo archivo.',
    ],
    ctaLabel: 'Hacer lección',
    points: 15,
    verifyHint: 'Marca los 3 pasos cuando pruebes tu HTML en el Convertidor.',
    featured: true,
  },
  {
    id: 'mission-qr',
    skill: 'qr',
    targetView: 'qr',
    title: 'Crear mi primer QR',
    instruction: 'Genera tu propio código QR y míralo listo para descargar.',
    steps: [
      'Elige el tipo de QR (enlace, texto o Wi-Fi) en el Generador.',
      'Escribe tu contenido y comprueba que el QR tenga buen contraste.',
      'Descarga tu imagen PNG en tu dispositivo.',
    ],
    ctaLabel: 'Hacer lección',
    points: 15,
    verifyHint: 'Marca los 3 pasos al generar y descargar tu QR.',
    featured: true,
  },
  {
    id: 'mission-doctor',
    skill: 'security',
    targetView: 'doctor',
    title: 'Arreglar mi primer error de seguridad',
    instruction: 'Encuentra y corrige un problema real usando el Doctor de Seguridad.',
    steps: [
      'En el Doctor de Seguridad, carga el ejemplo y pulsa "Revisar mi proyecto".',
      'Lee un aviso rojo o amarillo y sigue el paso 1 para corregirlo en el código.',
      'Vuelve a revisar para ver cómo baja el número de errores.',
    ],
    ctaLabel: 'Hacer lección',
    points: 20,
    verifyHint: 'Marca los 3 pasos después de tu segunda revisión.',
    featured: true,
  },
  {
    id: 'mission-clean',
    skill: 'format',
    targetView: 'formatter',
    title: 'Deja un código liviano',
    instruction: 'Prueba ordenar y minificar un bloque en el Formateador.',
    steps: [
      'Pega o usa el ejemplo cargado en el Formateador.',
      'Elige "Liviano (minificar)" para quitar espacios innecesarios.',
      'Compara cuántos bytes ahorraste antes y después.',
    ],
    ctaLabel: 'Hacer lección',
    points: 15,
    verifyHint: 'Toca "Ya lo hice" tras probar el modo limpio o liviano.',
  },
  {
    id: 'mission-legal',
    skill: 'legal',
    targetView: 'legal',
    title: 'Prepara tus datos legales',
    instruction: 'Llena tus datos básicos y revisa la plantilla Ley 1581.',
    steps: [
      'Entra al Doctor Legal y escribe el nombre de tu negocio o proyecto.',
      'Marca al menos una casilla que ya tengas lista en el checklist.',
      'Revisa el texto generado de Política de Privacidad Ley 1581.',
    ],
    ctaLabel: 'Hacer lección',
    points: 20,
    verifyHint: 'Toca "Ya lo hice" cuando quieras sumar este paso.',
  },
];

export const DAILY_CHALLENGES: ReadonlyArray<DailyChallenge> = [
  {
    id: 'daily-qr',
    skill: 'qr',
    targetView: 'qr',
    title: 'Haz un QR',
    shortPrompt: 'Crea un código QR para tu enlace favorito o tu Wi-Fi y guárdalo en PNG.',
    durationLabel: '3 min',
    points: 10,
  },
  {
    id: 'daily-sec',
    skill: 'security',
    targetView: 'doctor',
    title: 'Arregla este error de seguridad',
    shortPrompt: 'Abre el Doctor de Seguridad, cambia la clave "123456" del ejemplo y vuelve a revisar.',
    durationLabel: '3 min',
    points: 10,
  },
  {
    id: 'daily-html',
    skill: 'html',
    targetView: 'converter',
    title: 'Arma un botoncito',
    shortPrompt: 'Crea una tarjetita simple con un botón azul en el Convertidor y mira su vista previa.',
    durationLabel: '3 min',
    points: 10,
  },
  {
    id: 'daily-fmt',
    skill: 'format',
    targetView: 'formatter',
    title: 'Vuelve liviano un CSS',
    shortPrompt: 'Pega un bloque de CSS y míralo limpio primero y minificado después.',
    durationLabel: '2 min',
    points: 10,
  },
  {
    id: 'daily-legal',
    skill: 'legal',
    targetView: 'legal',
    title: 'Revisa un punto legal',
    shortPrompt: 'Entra al Doctor Legal y marca una casilla que ya tengas lista en tu proyecto.',
    durationLabel: '2 min',
    points: 10,
  },
];

export const REVIEW_CARDS: ReadonlyArray<ReviewCardDef> = [
  {
    id: 'rev-https',
    skill: 'security',
    question: '¿Qué diferencia hay entre http:// y https://?',
    answer: 'https:// manda los datos en sobre cerrado (cifrados). http:// los deja visibles.',
    tip: 'Usa siempre https:// en enlaces y formularios.',
  },
  {
    id: 'rev-password-code',
    skill: 'security',
    question: '¿Se puede escribir una contraseña real dentro del HTML o JS?',
    answer: 'No. Cualquiera que abra tu página puede leerla. Va en variables privadas (.env) en el servidor.',
    tip: 'Si se subió por error, cámbiala por una nueva.',
  },
  {
    id: 'rev-ley-1581',
    skill: 'legal',
    question: '¿Qué pide la Ley 1581 antes de guardar datos personales?',
    answer: 'Pedir permiso previo, claro e informado, con casilla sin marcar de antemano.',
    tip: 'Cuenta para qué vas a usar esos datos.',
  },
  {
    id: 'rev-minify',
    skill: 'format',
    question: '¿Para qué sirve minificar el código?',
    answer: 'Para quitar espacios y notas innecesarias, haciendo el archivo más liviano y rápido.',
    tip: 'El programa funciona igual, solo pesa menos.',
  },
  {
    id: 'rev-qr-contrast',
    skill: 'qr',
    question: '¿Por qué un QR necesita buen contraste entre código y fondo?',
    answer: 'Para que la cámara del celular lo lea fácil en cualquier luz.',
    tip: 'Azul oscuro o negro sobre blanco siempre funcionan bien.',
  },
  {
    id: 'rev-blank-rel',
    skill: 'html',
    question: '¿Qué debes añadir junto a target="_blank" en un enlace externo?',
    answer: 'rel="noopener noreferrer", para proteger tu página al abrir una pestaña nueva.',
    tip: 'Es un hábito chiquito que evita huecos.',
  },
  {
    id: 'rev-spectrum',
    skill: 'security',
    question: '¿Qué parte del espectro electromagnético podemos ver con los ojos?',
    answer: 'Solo una franja diminuta (380–750 nm). Radio, microondas, IR, UV, rayos X y gamma son invisibles.',
    tip: 'Desde rayos X hacia arriba la radiación es ionizante.',
  },
  {
    id: 'rev-am-fm',
    skill: 'format',
    question: '¿En qué se diferencian la radio AM y la FM?',
    answer: 'AM varía la altura (amplitud) de la portadora; FM varía su frecuencia y resiste mejor el ruido.',
    tip: 'Puedes activar o desactivar las fórmulas en «Cómo funciona».',
  },
  {
    id: 'rev-agent-speeds',
    skill: 'security',
    question: '¿Cómo mantiene velocidad y poca RAM el agente local de Blue Codet?',
    answer: 'Con 3 velocidades: Nivel 0 sin modelo, Nivel 1 rápido y Nivel 2 de código solo bajo demanda (y duerme al desconectar).',
    tip: 'Antes de tocar archivos importantes pide aprobación y guarda respaldo.',
  },
  {
    id: 'rev-usb-hid',
    skill: 'html',
    question: '¿Qué envía un teclado USB clásico al sistema cuando pulsas A?',
    answer: 'Un informe HID de 8 bytes con el código 0x04; el sistema luego aplica el idioma del teclado.',
    tip: 'Lo ves animado en Controladores → Cómo funciona.',
  },
];

export const DEFAULT_LEARNING_STATE: LearningState = {
  points: 0,
  completedDailyDates: [],
  completedMissions: [],
  skillScores: {
    html: 15,
    qr: 10,
    format: 10,
    security: 0,
    legal: 0,
  },
  reviews: {},
  activeMissionId: null,
  termsOpened: [],
};

export function todayKey(date = new Date()): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function getTodayChallenge(date = new Date()): DailyChallenge {
  const start = new Date(date.getFullYear(), 0, 0);
  const diffDays = Math.floor((date.getTime() - start.getTime()) / (1000 * 60 * 60 * 24));
  return DAILY_CHALLENGES[Math.abs(diffDays) % DAILY_CHALLENGES.length];
}

// Peaceful spaced repetition: wrong -> +2 days, right stage 0 -> +5 days, stage 1 -> +10 days, mastered -> +30 days
export function schedulePeacefulReview(
  prev: ReviewProgress | undefined,
  cardId: string,
  gotIt: boolean,
  now = new Date(),
): {next: ReviewProgress; waitDays: number} {
  let stage: ReviewStage = 0;
  let waitDays = 2;

  if (!gotIt) {
    stage = 0;
    waitDays = 2;
  } else {
    const prevStage = prev?.stage ?? 0;
    if (prevStage === 0 && prev?.lastResult === 'wrong') {
      stage = 1;
      waitDays = 5;
    } else if (prevStage === 0) {
      stage = 1;
      waitDays = 5;
    } else if (prevStage === 1) {
      stage = 2;
      waitDays = 10;
    } else {
      stage = 3;
      waitDays = 30;
    }
  }

  const due = new Date(now.getTime() + waitDays * 24 * 60 * 60 * 1000);
  return {
    next: {
      cardId,
      stage,
      dueAt: due.toISOString(),
      lastResult: gotIt ? 'right' : 'wrong',
      attempts: (prev?.attempts ?? 0) + 1,
    },
    waitDays,
  };
}

export function getDueReviewCards(state: LearningState, now = new Date()): ReviewCardDef[] {
  const nowMs = now.getTime();
  return REVIEW_CARDS.filter((card) => {
    const progress = state.reviews[card.id];
    if (!progress) return true;
    return new Date(progress.dueAt).getTime() <= nowMs;
  });
}

export function getUpcomingReviewInfo(state: LearningState, now = new Date()): {
  nextCardTitle: string;
  daysLeft: number;
} | null {
  const nowMs = now.getTime();
  let best: {card: ReviewCardDef; dueMs: number} | null = null;
  for (const card of REVIEW_CARDS) {
    const progress = state.reviews[card.id];
    if (!progress) continue;
    const dueMs = new Date(progress.dueAt).getTime();
    if (dueMs > nowMs && (!best || dueMs < best.dueMs)) {
      best = {card, dueMs};
    }
  }
  if (!best) return null;
  const daysLeft = Math.max(1, Math.ceil((best.dueMs - nowMs) / (1000 * 60 * 60 * 24)));
  return {nextCardTitle: best.card.question, daysLeft};
}

export interface UpcomingReviewItem {
  cardId: string;
  skill: SkillKey;
  question: string;
  daysLeft: number;
  lastResult: 'right' | 'wrong' | null;
}

export function getUpcomingReviewList(state: LearningState, now = new Date()): UpcomingReviewItem[] {
  const nowMs = now.getTime();
  const list: UpcomingReviewItem[] = [];
  for (const card of REVIEW_CARDS) {
    const progress = state.reviews[card.id];
    if (!progress) continue;
    const dueMs = new Date(progress.dueAt).getTime();
    if (dueMs > nowMs) {
      list.push({
        cardId: card.id,
        skill: card.skill,
        question: card.question,
        daysLeft: Math.max(1, Math.ceil((dueMs - nowMs) / (1000 * 60 * 60 * 24))),
        lastResult: progress.lastResult,
      });
    }
  }
  return list.sort((a, b) => a.daysLeft - b.daysLeft);
}

function normalizeSearchText(text: string): string {
  return text
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .trim();
}

export function searchPlainTerms(query: string): ReadonlyArray<PlainTerm> {
  const q = normalizeSearchText(query);
  if (!q) return PLAIN_TERMS;
  return PLAIN_TERMS.filter((item) => {
    const hay = normalizeSearchText(`${item.term} ${item.shortTitle} ${item.explanation10yo} ${item.example}`);
    return hay.includes(q);
  });
}

export function getEncouragingMessage(seed = 0): string {
  return ENCOURAGING_MESSAGES[Math.abs(seed) % ENCOURAGING_MESSAGES.length];
}

export function findPlainTerm(termIdOrName: string): PlainTerm | undefined {
  const needle = normalizeSearchText(termIdOrName);
  return PLAIN_TERMS.find(
    (item) => item.id === needle || normalizeSearchText(item.term) === needle,
  );
}

export function bumpSkillScore(state: LearningState, skill: SkillKey, delta: number): LearningState {
  const nextScore = Math.max(0, Math.min(100, (state.skillScores[skill] ?? 0) + delta));
  return {
    ...state,
    skillScores: {
      ...state.skillScores,
      [skill]: nextScore,
    },
  };
}

export function buildProgressHeadline(scores: Record<SkillKey, number>): string {
  const entries = (Object.entries(scores) as Array<[SkillKey, number]>).sort((a, b) => b[1] - a[1]);
  const [topSkill, topVal] = entries[0];
  const [lowSkill, lowVal] = entries[entries.length - 1];

  const topPart =
    topVal >= 80
      ? `Ya dominas ${SKILL_LABELS[topSkill]}`
      : `Vas en ${topVal}% en ${SKILL_LABELS[topSkill]}`;
  const lowPart =
    lowVal >= 80
      ? 'todo va muy parejo'
      : `te falta ${SKILL_LABELS[lowSkill]}`;
  return `${topPart}, ${lowPart}.`;
}

export function getSkillStatusText(score: number): string {
  if (score >= 85) return 'Dominado';
  if (score >= 55) return 'Buen avance';
  if (score >= 20) return 'En camino';
  return 'Por empezar';
}
