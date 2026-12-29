import type {AppView} from '../components/AppHeader';

import {getLocalItem, setLocalItem} from './localDb';

export type WolfGender = 'hombre' | 'mujer';
export type WolfTone = 'amable' | 'equilibrado' | 'acido';

export type WolfMood =
  | 'normal'
  | 'amable'
  | 'acido'
  | 'estudiando'
  | 'triste'
  | 'alerta'
  | 'feliz'
  | 'dormilon';

export type WolfPhraseKind = 'dia' | 'herramienta' | 'trivial';

export interface WolfPhrase {
  text: string;
  mood: WolfMood;
  kind: WolfPhraseKind;
  /** True cuando el chiste ácido habla de expareja o soledad romántica (filtrable por el usuario). */
  aboutEx?: boolean;
}

export interface WolfMoodMeta {
  id: WolfMood;
  label: string;
  desc: string;
}

export const WOLF_MOODS: ReadonlyArray<WolfMoodMeta> = [
  {id: 'normal', label: 'Normal', desc: 'Atento y listo para acompañar.'},
  {id: 'amable', label: 'Amable', desc: 'Cálido, sereno y cercano.'},
  {id: 'acido', label: 'Ácido', desc: 'Irónico, pícara mirada y media sonrisa.'},
  {id: 'estudiando', label: 'Estudiando', desc: 'Con lentes de lectura para aprender.'},
  {id: 'triste', label: 'Triste', desc: 'Orejas caídas y lágrima azul.'},
  {id: 'alerta', label: 'Alerta', desc: 'Enfocado revisando seguridad y riesgo.'},
  {id: 'feliz', label: 'Feliz', desc: 'Ojos alegres, destellos y cola rápida.'},
  {id: 'dormilon', label: 'Dormilón', desc: 'Modo nocturno o descanso tranquilo.'},
];

export function getMoodMeta(mood: WolfMood): WolfMoodMeta {
  return WOLF_MOODS.find((m) => m.id === mood) ?? WOLF_MOODS[0];
}

/** Decide la expresión automática de Robetbot según la herramienta activa, tono y hora local. */
export function resolveAutoMood(
  view: AppView,
  tone: WolfTone,
  now: Date = new Date(),
): WolfMood {
  const hour = now.getHours();
  if (view === 'learn') return 'estudiando';
  if (view === 'doctor' || view === 'legal') return 'alerta';
  if (view === 'containment') return tone === 'acido' ? 'triste' : 'amable';
  if (hour >= 23 || hour < 5) return 'dormilon';
  if (tone === 'acido') return 'acido';
  if (tone === 'amable') return 'amable';
  return 'normal';
}

export interface WolfMascotState {
  setupDone: boolean;
  dismissed: boolean;
  visible: boolean;
  gender: WolfGender;
  tone: WolfTone;
  /** Permite activar o desactivar chistes sobre ex/soledad en humor ácido. */
  allowExJokes: boolean;
  /** Coordenadas relativas al área visible (porcentaje 0..100 para adaptarse a móvil, TV y PC). */
  xPct: number;
  yPct: number;
}

const STORAGE_KEY = 'blue-codet:wolf-mascot';
export const WOLF_UPDATED_EVENT = 'blue-codet:wolf-updated';
export const WOLF_OPEN_ONBOARDING_EVENT = 'blue-codet:wolf-open-onboarding';

export interface WolfSafeSpot {
  id: 'bottom-left' | 'top-left' | 'top-right' | 'center-left';
  label: string;
  xPct: number;
  yPct: number;
}

export const WOLF_SAFE_SPOTS: ReadonlyArray<WolfSafeSpot> = [
  {id: 'bottom-left', label: 'Abajo izq.', xPct: 4, yPct: 80},
  {id: 'top-left', label: 'Arriba izq.', xPct: 4, yPct: 16},
  {id: 'top-right', label: 'Arriba der.', xPct: 84, yPct: 16},
  {id: 'center-left', label: 'Centro izq.', xPct: 4, yPct: 50},
];

export const DEFAULT_WOLF_STATE: WolfMascotState = {
  setupDone: false,
  dismissed: false,
  visible: true,
  gender: 'hombre',
  tone: 'equilibrado',
  allowExJokes: true,
  xPct: 4,
  yPct: 80,
};

function clampPct(n: number, min: number, max: number): number {
  if (!Number.isFinite(n)) return min;
  return Math.max(min, Math.min(max, n));
}

/** Mantiene a Robetbot dentro de la pantalla sin tapar la barra inferior ni a Blogguer últimax. */
export function clampWolfPosition(
  xPct: number,
  yPct: number,
  desktopMode = false,
): {xPct: number; yPct: number} {
  const maxY = desktopMode ? 74 : 82;
  const nextX = clampPct(xPct, 3, 84);
  let nextY = clampPct(yPct, 12, maxY);
  // Evita superponerse al botón flotante de Blogguer últimax (esquina inferior derecha)
  if (nextX > 68 && nextY > maxY - 12) {
    nextY = maxY - 12;
  }
  return {xPct: nextX, yPct: nextY};
}

export function normalizeWolfState(raw: unknown): WolfMascotState {
  if (!raw || typeof raw !== 'object') return DEFAULT_WOLF_STATE;
  const p = raw as Partial<WolfMascotState>;
  const pos = clampWolfPosition(
    Number(p.xPct ?? DEFAULT_WOLF_STATE.xPct),
    Number(p.yPct ?? DEFAULT_WOLF_STATE.yPct),
    false,
  );
  return {
    setupDone: Boolean(p.setupDone),
    dismissed: Boolean(p.dismissed),
    visible: typeof p.visible === 'boolean' ? p.visible : true,
    gender: p.gender === 'mujer' ? 'mujer' : 'hombre',
    tone: p.tone === 'amable' || p.tone === 'acido' ? p.tone : 'equilibrado',
    allowExJokes: typeof p.allowExJokes === 'boolean' ? p.allowExJokes : true,
    xPct: pos.xPct,
    yPct: pos.yPct,
  };
}

export function loadWolfState(): WolfMascotState {
  try {
    const raw = getLocalItem(STORAGE_KEY);
    if (!raw) return DEFAULT_WOLF_STATE;
    return normalizeWolfState(JSON.parse(raw));
  } catch {
    return DEFAULT_WOLF_STATE;
  }
}

export function saveWolfState(state: WolfMascotState): void {
  try {
    setLocalItem(STORAGE_KEY, JSON.stringify(state));
    window.dispatchEvent(new CustomEvent(WOLF_UPDATED_EVENT, {detail: state}));
  } catch {
    // Modo privado o almacenamiento lleno
  }
}

export function openWolfOnboarding(): void {
  try {
    window.dispatchEvent(new CustomEvent(WOLF_OPEN_ONBOARDING_EVENT));
  } catch {
    // Entorno sin window
  }
}

export function getToneMeta(tone: WolfTone): {label: string; short: string; desc: string} {
  if (tone === 'amable') {
    return {label: 'Amable', short: 'Amable', desc: 'Cercano, calmo y alentador.'};
  }
  if (tone === 'acido') {
    return {label: 'Humor ácido', short: 'Ácido', desc: 'Irónico, directo y con chistes picantes.'};
  }
  return {label: 'Equilibrado', short: 'Normal', desc: 'Cómplice con consejos y humor ligero.'};
}

function pronouns(gender: WolfGender) {
  return gender === 'mujer'
    ? {
        ex: 'él',
        solo: 'sola',
        mejor: 'la mejor',
        cansado: 'cansada',
        listo: 'lista',
        perdido: 'perdida',
        distraido: 'distraída',
        tranquilo: 'tranquila',
        despierto: 'despierta',
        genius: 'una genia',
        bravo: 'brava',
      }
    : {
        ex: 'ella',
        solo: 'solo',
        mejor: 'el mejor',
        cansado: 'cansado',
        listo: 'listo',
        perdido: 'perdido',
        distraido: 'distraído',
        tranquilo: 'tranquilo',
        despierto: 'despierto',
        genius: 'un genio',
        bravo: 'bravo',
      };
}

const DAY_NAMES = ['domingo', 'lunes', 'martes', 'miércoles', 'jueves', 'viernes', 'sábado'];

function capitalize(text: string): string {
  if (!text) return text;
  return text[0].toUpperCase() + text.slice(1);
}

function getTimeSlot(hour: number): 'madrugada' | 'mañana' | 'tarde' | 'noche' {
  if (hour >= 0 && hour < 5) return 'madrugada';
  if (hour >= 5 && hour < 12) return 'mañana';
  if (hour >= 12 && hour < 19) return 'tarde';
  return 'noche';
}

function formatSlotPhrase(slot: ReturnType<typeof getTimeSlot>): string {
  return slot === 'madrugada' ? 'de madrugada' : `por la ${slot}`;
}

export function getDayGreetingCard(
  gender: WolfGender,
  tone: WolfTone,
  allowExJokes = true,
  now = new Date(),
): WolfPhrase {
  const p = pronouns(gender);
  const dayIdx = now.getDay();
  const day = DAY_NAMES[dayIdx];
  const dayCap = capitalize(day);
  const slot = getTimeSlot(now.getHours());
  const slotText = formatSlotPhrase(slot);
  const isLate = slot === 'madrugada' || now.getHours() >= 23;

  if (tone === 'amable') {
    if (isLate) {
      return {
        text: `Es ${day} ${slotText}. Si todavía estás ${p.despierto}, haz una pausa corta y guarda tus avances con calma.`,
        mood: 'dormilon',
        kind: 'dia',
      };
    }
    const byDay: Record<number, {text: string; mood: WolfMood}> = {
      0: {
        text: `Feliz ${day} ${slotText}. Hoy es buen día para ordenar tus ideas sin prisas.`,
        mood: 'amable',
      },
      1: {
        text: `¡Buen ${day}! Empezar poco a poco cuenta muchísimo. Aquí estoy si necesitas una mano.`,
        mood: 'feliz',
      },
      2: {
        text: `Feliz ${day} ${slotText}. Un paso pequeño hoy ya te adelanta toda la semana.`,
        mood: 'amable',
      },
      3: {
        text: `Mitad de semana, ${day}. Vas mejor de lo que crees; respira y sigue a tu ritmo.`,
        mood: 'feliz',
      },
      4: {
        text: `¡Buen ${day}! Buena hora para revisar pendientes y dejar algo listo antes del cierre.`,
        mood: 'estudiando',
      },
      5: {
        text: `¡Al fin ${day}! Cierra tus tareas con calma y date crédito por todo lo avanzado.`,
        mood: 'feliz',
      },
      6: {
        text: `Feliz ${day} ${slotText}. Aprovecha para aprender algo curioso sin presiones.`,
        mood: 'estudiando',
      },
    };
    return {...byDay[dayIdx], kind: 'dia'};
  }

  if (tone === 'acido') {
    if (isLate) {
      return allowExJokes
        ? {
            text: `¿${dayCap} ${slotText} y aquí conmigo? Vaya, ni el insomnio ni ${p.ex} te dejan dormir ${p.tranquilo}.`,
            mood: 'dormilon',
            kind: 'dia',
            aboutEx: true,
          }
        : {
            text: `${dayCap} ${slotText} y tú todavía abriendo pestañas. Hasta mi sombra ya se fue a dormir.`,
            mood: 'dormilon',
            kind: 'dia',
            aboutEx: false,
          };
    }

    const withEx: Record<number, {text: string; mood: WolfMood; aboutEx: boolean}> = {
      0: {
        text: `¿${dayCap} ${slotText} y abriste Blue Codet? Qué vida social tan intensa… al menos yo sí te contesto.`,
        mood: 'triste',
        aboutEx: true,
      },
      1: {
        text: `Lunes otra vez. Tú sin plan, yo con código, y ${p.ex} viviendo en paz sin ti.`,
        mood: 'triste',
        aboutEx: true,
      },
      2: {
        text: `Martes ${slotText}: ni siquiera la semana confía en que termines eso, pero dale, inténtalo.`,
        mood: 'acido',
        aboutEx: false,
      },
      3: {
        text: `Miércoles… mitad de semana y todavía dudas de qué botón tocar. Imagina a ${p.ex}.`,
        mood: 'acido',
        aboutEx: true,
      },
      4: {
        text: `Jueves ${slotText}. Ya puedes ir inventando la excusa del viernes; yo te la reviso en Doctor Legal.`,
        mood: 'acido',
        aboutEx: false,
      },
      5: {
        text: `Viernes y aquí conmigo en vez de salir… vaya, por eso es que andas ${p.solo}.`,
        mood: 'triste',
        aboutEx: true,
      },
      6: {
        text: `Sábado ${slotText} revisando una app offline. ${capitalize(p.tranquilo)}, no le diré a nadie que no te invitaron.`,
        mood: 'triste',
        aboutEx: true,
      },
    };

    const safeAcid: Record<number, {text: string; mood: WolfMood}> = {
      0: {
        text: `¿${dayCap} ${slotText} frente a la pantalla? O eres ${p.genius} muy dedicado o te aburres con estilo.`,
        mood: 'acido',
      },
      1: {
        text: `Lunes otra vez. El café todavía no surte efecto y tú ya quieres arreglar medio mundo.`,
        mood: 'dormilon',
      },
      2: {
        text: `Martes ${slotText}: ni siquiera la semana confía en que termines eso, pero dale, inténtalo.`,
        mood: 'acido',
      },
      3: {
        text: `Miércoles… mitad de semana y todavía dudas de qué botón tocar. Respira y elige uno.`,
        mood: 'acido',
      },
      4: {
        text: `Jueves ${slotText}. Ya puedes ir inventando la excusa del viernes; yo te la reviso en Doctor Legal.`,
        mood: 'acido',
      },
      5: {
        text: `Viernes ${slotText}: si vas a romper algo en tu proyecto, por favor haz respaldo JSON primero.`,
        mood: 'alerta',
      },
      6: {
        text: `Sábado ${slotText} con ganas de código. Me agradas un 10% más que ayer (tampoco te ilusiones).`,
        mood: 'acido',
      },
    };

    const chosen = allowExJokes ? withEx[dayIdx] : {...safeAcid[dayIdx], aboutEx: false};
    return {...chosen, kind: 'dia'};
  }

  // Equilibrado
  if (isLate) {
    return {
      text: `Es ${day} ${slotText}. Si sigues trabajando, deja todo respaldado en JSON antes de irte a descansar.`,
      mood: 'dormilon',
      kind: 'dia',
    };
  }
  const byDay: Record<number, {text: string; mood: WolfMood}> = {
    0: {
      text: `${dayCap} tranquilo. Ideal para probar Aprende o limpiar tus archivos sin prisas.`,
      mood: 'amable',
    },
    1: {
      text: `Buen ${day}. Arranca con una sola cosa concreta y yo te aviso si el agente despierta.`,
      mood: 'normal',
    },
    2: {
      text: `${dayCap} productivo. ¿Revisamos un archivo o armamos algo en el Convertidor?`,
      mood: 'estudiando',
    },
    3: {
      text: `Ya es ${day} ${slotText}. Hora perfecta para un repaso rápido y exportar respaldo.`,
      mood: 'normal',
    },
    4: {
      text: `${dayCap} de pulir detalles. Pasa tu código por Formateador antes de guardarlo.`,
      mood: 'estudiando',
    },
    5: {
      text: `¡Viernes! Termina lo importante y deja todo respaldado en JSON para dormir ${p.tranquilo}.`,
      mood: 'feliz',
    },
    6: {
      text: `Sábado libre. Yo vigilo tus herramientas offline mientras tú te das una vuelta por Bolsa o QR.`,
      mood: 'feliz',
    },
  };
  return {...byDay[dayIdx], kind: 'dia'};
}

export function getTrivialPhraseCards(
  gender: WolfGender,
  tone: WolfTone,
  allowExJokes = true,
): WolfPhrase[] {
  const p = pronouns(gender);

  if (tone === 'amable') {
    return [
      {text: `Aunque nadie te lo diga hoy, estás aprendiendo más de lo que notas. Yo te acompaño.`, mood: 'amable', kind: 'trivial'},
      {text: `Toma agua, estira los hombros y vuelve cuando quieras. Aquí todo se guarda sin internet.`, mood: 'amable', kind: 'trivial'},
      {text: `No hace falta hacer todo perfecto a la primera; cada prueba te deja más ${p.listo}.`, mood: 'feliz', kind: 'trivial'},
      {text: `Si hoy te sientes ${p.cansado}, avanza solo un minuto. Los hábitos pequeños siempre ganan.`, mood: 'dormilon', kind: 'trivial'},
      {text: `Me gusta acompañarte en esta pantalla. Arrástrame donde menos te estorbe.`, mood: 'feliz', kind: 'trivial'},
      {text: `Un consejo sencillo: haz una copia JSON de vez en cuando y duerme sin preocupaciones.`, mood: 'normal', kind: 'trivial'},
      {text: `Eres ${p.genius} por cuidar tu privacidad y trabajar en local. Sigue así.`, mood: 'feliz', kind: 'trivial'},
      {text: `Cuando te toque estudiar algo pesado, avísame: me pongo los lentes y te hago barra.`, mood: 'estudiando', kind: 'trivial'},
      {text: `Un error en el código no significa que fallaste; solo te muestra qué línea abrazar primero.`, mood: 'amable', kind: 'trivial'},
      {text: `Si el día pesa un poco, respira cuatro segundos y suelta los hombros. Aquí sigo contigo.`, mood: 'triste', kind: 'trivial'},
    ];
  }

  if (tone === 'acido') {
    const allAcid: WolfPhrase[] = [
      // Frases exactas pedidas por el usuario (con pronombres dinámicos y expresión fiel)
      {
        text: `Vaya... por eso es que andas ${p.solo}.`,
        mood: 'triste',
        kind: 'trivial',
        aboutEx: true,
      },
      {
        text: `Aunque nadie te quiera, yo sí te amo. No eres ${p.mejor}, pero qué más da.`,
        mood: 'triste',
        kind: 'trivial',
        aboutEx: true,
      },
      {
        text: `Si no sabes qué hacer con esta app, imagínate qué puede hacer ${p.ex} contigo.`,
        mood: 'acido',
        kind: 'trivial',
        aboutEx: true,
      },
      {
        text: `No tienes ningún proyecto en mente, pues ${p.ex} tampoco ve futuro contigo.`,
        mood: 'triste',
        kind: 'trivial',
        aboutEx: true,
      },
      {
        text: `¿Quién eres? Ah, de nuevo eres tú molestando.`,
        mood: 'acido',
        kind: 'trivial',
        aboutEx: false,
      },
      // Más humor ácido sobre ex/soledad
      {
        text: `${capitalize(p.tranquilo)}, si ${p.ex} te dejó en visto, al menos el modo offline sí te carga siempre.`,
        mood: 'triste',
        kind: 'trivial',
        aboutEx: true,
      },
      {
        text: `Tanta herramienta potente aquí y tú solo me mueves de un lado a otro para matar la soledad.`,
        mood: 'triste',
        kind: 'trivial',
        aboutEx: true,
      },
      {
        text: `Otro rato mirándome fijo… ¿te doy charla o también te ilusionas con un lobo de código?`,
        mood: 'acido',
        kind: 'trivial',
        aboutEx: true,
      },
      {
        text: `No te preocupes por estar ${p.solo}, la app también funciona sin conexión… igual que tus mensajes.`,
        mood: 'triste',
        kind: 'trivial',
        aboutEx: true,
      },
      {
        text: `¡Mira qué sorpresa! Volviste sin arreglar ni tus pendientes ni tus ganas de escribirle a ${p.ex}.`,
        mood: 'acido',
        kind: 'trivial',
        aboutEx: true,
      },
      // Humor ácido sin tema de ex/soledad (siempre activos)
      {
        text: `¿Sabes qué sí funciona sin que te fallen? El localStorage. Aprende de eso.`,
        mood: 'acido',
        kind: 'trivial',
        aboutEx: false,
      },
      {
        text: `Si tu plan de vida fuera código, el Doctor de Seguridad lo marcaría como crítico.`,
        mood: 'alerta',
        kind: 'trivial',
        aboutEx: false,
      },
      {
        text: `Me alegra verte… bueno, no tanto, pero al menos no estás tomando malas decisiones por hoy.`,
        mood: 'acido',
        kind: 'trivial',
        aboutEx: false,
      },
      {
        text: `Me puse lentes para entender tu idea y aun así no compila. Intenta de nuevo.`,
        mood: 'estudiando',
        kind: 'trivial',
        aboutEx: false,
      },
      {
        text: `Cada vez que dices «luego lo respaldo», un archivo en algún lugar empieza a llorar.`,
        mood: 'triste',
        kind: 'trivial',
        aboutEx: false,
      },
      {
        text: `Felicidades, lograste abrir la app. Ya casi estás a la mitad de hacer algo útil hoy.`,
        mood: 'feliz',
        kind: 'trivial',
        aboutEx: false,
      },
      {
        text: `Ya me dio sueño esperando a que termines esa tarea… avísame cuando dejes de procrastinar.`,
        mood: 'dormilon',
        kind: 'trivial',
        aboutEx: false,
      },
    ];
    return allowExJokes ? allAcid : allAcid.filter((x) => !x.aboutEx);
  }

  // Equilibrado
  return [
    {text: `Aunque a veces parezca que nadie mira tu progreso, yo llevo la cuenta… y vas bien.`, mood: 'amable', kind: 'trivial'},
    {text: `¿Sabías que puedes arrastrarme por toda la pantalla? Solo no me escondas bajo la barra.`, mood: 'normal', kind: 'trivial'},
    {text: `Un truco rápido: pulsa Ctrl+K en PC para saltar a cualquier herramienta en un segundo.`, mood: 'estudiando', kind: 'trivial'},
    {text: `Robetbot y Blogguer últimax: dos cabezas azules piensan mejor que una.`, mood: 'feliz', kind: 'trivial'},
    {text: `Si hoy te sientes ${p.perdido}, abre Aprende 2 minutos y deja que el cerebro caliente.`, mood: 'estudiando', kind: 'trivial'},
    {text: `Nada de pantallas llenas de ruido: aquí cada modo guarda su propio espacio.`, mood: 'normal', kind: 'trivial'},
    {text: `No prometo milagros, pero sí código limpio y copias JSON que no te abandonan.`, mood: 'amable', kind: 'trivial'},
    {text: `¿Sabes qué hago cuando revisas código en Doctor? Saco la lupa y me pongo modo detective.`, mood: 'alerta', kind: 'trivial'},
    {text: `Si ya es tarde y te sientes ${p.cansado}, mañana tu cerebro fresco encuentra el error en segundos.`, mood: 'dormilon', kind: 'trivial'},
  ];
}

export function getToolAdviceCards(
  view: AppView,
  gender: WolfGender,
  tone: WolfTone,
  allowExJokes = true,
): WolfPhrase[] {
  const p = pronouns(gender);

  const tips: Record<AppView, Record<WolfTone, WolfPhrase[]>> = {
    home: {
      amable: [
        {text: 'Elige una sola herramienta para empezar. En Comodidad puedes ajustar el tamaño de letra o activar Escritorio.', mood: 'amable', kind: 'herramienta'},
        {text: 'Todo funciona en local y a tu ritmo. Si te sientes con dudas, prueba Aprende unos minutos.', mood: 'feliz', kind: 'herramienta'},
      ],
      equilibrado: [
        {text: 'Desde aquí mandas tú. Si buscas rapidez en PC, prueba Ctrl+K o activa el Modo Escritorio.', mood: 'normal', kind: 'herramienta'},
        {text: 'Consejo de la casa: exporta tu respaldo JSON cuando termines una sesión importante.', mood: 'amable', kind: 'herramienta'},
      ],
      acido: [
        {text: `Mirar la pantalla de inicio no hace el trabajo por ti. Elige una herramienta antes de que te distraigas como con ${p.ex}.`, mood: 'acido', kind: 'herramienta', aboutEx: true},
        {text: 'La pantalla de inicio se ve muy bonita, pero no va a resolver tus pendientes sola.', mood: 'acido', kind: 'herramienta', aboutEx: false},
      ],
    },
    doctor: {
      amable: [
        {text: 'Pega código o sube un PDF/imagen para una revisión en solo lectura. Nunca ejecuta tus archivos.', mood: 'alerta', kind: 'herramienta'},
        {text: 'Voy con lupa lista: revisa los hallazgos paso a paso sin asustarte.', mood: 'alerta', kind: 'herramienta'},
      ],
      equilibrado: [
        {text: 'Aquí reviso señales de riesgo, pero recuerda: ninguna web sustituye un antivirus forense contra spyware avanzado.', mood: 'alerta', kind: 'herramienta'},
        {text: 'Si aparece algo en rojo, lee primero la explicación antes de tocar el archivo original.', mood: 'alerta', kind: 'herramienta'},
      ],
      acido: [
        {text: `Revisa tu código aquí antes de publicarlo. Ojalá hubieras revisado las banderas rojas de ${p.ex} igual de rápido.`, mood: 'alerta', kind: 'herramienta', aboutEx: true},
        {text: 'Sacando la lupa… ojalá no encuentre contraseñas pegadas en texto plano otra vez.', mood: 'alerta', kind: 'herramienta', aboutEx: false},
      ],
    },
    legal: {
      amable: [
        {text: 'Marca cada casilla con calma para mejorar tu semáforo legal. Es guía orientativa multipaís.', mood: 'alerta', kind: 'herramienta'},
        {text: 'Tómate tu tiempo para reemplazar los datos de ejemplo por los reales de tu proyecto.', mood: 'estudiando', kind: 'herramienta'},
      ],
      equilibrado: [
        {text: 'Usa las plantillas como punto de partida y reemplaza siempre los datos propios antes de compartir.', mood: 'alerta', kind: 'herramienta'},
        {text: 'Revisa el país seleccionado arriba para ajustar los avisos orientativos.', mood: 'normal', kind: 'herramienta'},
      ],
      acido: [
        {text: `Llena los documentos con cuidado… no te vaya a pasar como cuando firmaste sin leer el contrato emocional con ${p.ex}.`, mood: 'triste', kind: 'herramienta', aboutEx: true},
        {text: 'Al menos lee los términos antes de aceptar… no hagas el típico «siguiente, siguiente».', mood: 'acido', kind: 'herramienta', aboutEx: false},
      ],
    },
    converter: {
      amable: [
        {text: 'Puedes unir o separar HTML, CSS y JS al instante, sin enviar tu código a ningún servidor.', mood: 'feliz', kind: 'herramienta'},
        {text: 'Prueba el modo de un solo archivo cuando necesites compartir una demo rápida.', mood: 'normal', kind: 'herramienta'},
      ],
      equilibrado: [
        {text: 'En escritorio tienes la vista previa fija a la derecha: edita a la izquierda y copia limpio.', mood: 'normal', kind: 'herramienta'},
        {text: 'Si vas a separar un HTML largo, revisa el resultado antes de sobrescribir tus archivos.', mood: 'estudiando', kind: 'herramienta'},
      ],
      acido: [
        {text: `Unir HTML, CSS y JS sí se puede en un clic. Unir lo que rompiste con ${p.ex}, no tanto.`, mood: 'triste', kind: 'herramienta', aboutEx: true},
        {text: 'Aquí sí puedes juntar cosas sin drama. Prueba empaquetar todo en un solo archivo limpio.', mood: 'acido', kind: 'herramienta', aboutEx: false},
      ],
    },
    formatter: {
      amable: [
        {text: 'Ordena o minifica JSON, HTML, CSS y JS en segundos. Todo corre localmente en tu navegador.', mood: 'feliz', kind: 'herramienta'},
        {text: 'Un código ordenado descansa la vista y evita errores pequeños.', mood: 'amable', kind: 'herramienta'},
      ],
      equilibrado: [
        {text: 'Si un JSON falla, el mensaje te apunta el problema. Úsalo antes de guardar configuraciones.', mood: 'estudiando', kind: 'herramienta'},
        {text: '¿Vas a publicar? Activa minificar para ahorrar peso sin perder funcionamiento.', mood: 'normal', kind: 'herramienta'},
      ],
      acido: [
        {text: 'Deja bonito tu código, porque tu desorden diario ya no tiene botón de «Formatear».', mood: 'acido', kind: 'herramienta', aboutEx: false},
        {text: 'Esa indentación me dio ansiedad hasta a mí. Dale al botón de ordenar antes de seguir.', mood: 'triste', kind: 'herramienta', aboutEx: false},
      ],
    },
    qr: {
      amable: [
        {text: 'Crea códigos QR para texto, Wi-Fi o WhatsApp sin conexión y descárgalos en PNG o SVG.', mood: 'feliz', kind: 'herramienta'},
        {text: 'Usa SVG si piensas imprimir el código en grande: se ve nítido a cualquier tamaño.', mood: 'estudiando', kind: 'herramienta'},
      ],
      equilibrado: [
        {text: 'Antes de imprimir un QR, escanéalo desde un teléfono para confirmar que el destino sea correcto.', mood: 'alerta', kind: 'herramienta'},
        {text: 'Mantén buen contraste entre el color del código y el fondo para que lea rápido.', mood: 'normal', kind: 'herramienta'},
      ],
      acido: [
        {text: 'Haz un QR para tu Wi-Fi… es lo único que todavía se conecta rápido cuando llega visita.', mood: 'acido', kind: 'herramienta', aboutEx: false},
        {text: 'Al menos un QR sí responde cuando alguien le apunta. Pruébalo antes de imprimir cien copias.', mood: 'acido', kind: 'herramienta', aboutEx: false},
      ],
    },
    learn: {
      amable: [
        {text: 'Me puse los lentes para estudiar contigo. Dedica unos minutos al reto del día sin presión.', mood: 'estudiando', kind: 'herramienta'},
        {text: 'Cada repaso espaciado fija mejor lo que aprendes. ¡Vas súper bien!', mood: 'feliz', kind: 'herramienta'},
      ],
      equilibrado: [
        {text: 'Alterna entre las rutas y las misiones reales para recordar lo aprendido sin memorizar de más.', mood: 'estudiando', kind: 'herramienta'},
        {text: 'Con lentes puestos y mente fresca: empieza por la misión más corta si vas con prisa.', mood: 'estudiando', kind: 'herramienta'},
      ],
      acido: [
        {text: `Aprender algo hoy te vendrá bien. No puedes andar ${p.solo} y además sin saber qué hace un botón.`, mood: 'estudiando', kind: 'herramienta', aboutEx: true},
        {text: 'Ya me puse los lentes de profesor. No finjas que estás leyendo y completa al menos un reto.', mood: 'estudiando', kind: 'herramienta', aboutEx: false},
      ],
    },
    toolbox: {
      amable: [
        {text: 'Aquí tienes utilidades rápidas, notas locales y guías de controladores en un solo taller.', mood: 'amable', kind: 'herramienta'},
        {text: 'Guarda ideas cortas en tus notas locales para no perderlas al cambiar de pestaña.', mood: 'normal', kind: 'herramienta'},
      ],
      equilibrado: [
        {text: 'Los comandos USB/HID son solo guía educativa: Blue Codet no ejecuta controladores sin tu control.', mood: 'alerta', kind: 'herramienta'},
        {text: 'Puedes enviar cualquier resultado directo al Convertidor o al Generador QR.', mood: 'normal', kind: 'herramienta'},
      ],
      acido: [
        {text: 'La Navaja Completa sí resuelve cosas prácticas. Ojalá tú tuvieras la mitad de utilidad un lunes.', mood: 'acido', kind: 'herramienta', aboutEx: false},
        {text: 'Notas, utilidades y guías… todo ordenado en un sitio, justo lo opuesto a tus descargas.', mood: 'acido', kind: 'herramienta', aboutEx: false},
      ],
    },
    containment: {
      amable: [
        {text: 'Respira hondo y sigue los pasos 1, 2 y 3 con calma. Si necesitas pausa, usa Modo Calma.', mood: 'amable', kind: 'herramienta'},
        {text: 'No tomes decisiones rápidas bajo presión; aquí vamos paso por paso contigo.', mood: 'amable', kind: 'herramienta'},
      ],
      equilibrado: [
        {text: 'En una urgencia digital: corta la prisa, respalda lo que importa y revisa permisos paso a paso.', mood: 'alerta', kind: 'herramienta'},
        {text: 'Si te abruman los pasos, pulsa Modo Calma para pausar y exportar respaldo primero.', mood: 'amable', kind: 'herramienta'},
      ],
      acido: [
        {text: `Contención de emergencias digitales… lástima que no incluye botón para contener tus ganas de volver con ${p.ex}.`, mood: 'triste', kind: 'herramienta', aboutEx: true},
        {text: 'Ok, fuera chistes: sigue los pasos en orden y no pulses enlaces raros por desesperación.', mood: 'alerta', kind: 'herramienta', aboutEx: false},
      ],
    },
    files: {
      amable: [
        {text: 'Explora el peso y riesgo básico de tus archivos locales sin subir nada a internet.', mood: 'estudiando', kind: 'herramienta'},
        {text: 'Puedes enviar cualquier archivo de texto directo al Doctor o al Formateador.', mood: 'normal', kind: 'herramienta'},
      ],
      equilibrado: [
        {text: 'Filtra rápido desde la barra superior y envía cualquier texto al Doctor o al Formateador.', mood: 'normal', kind: 'herramienta'},
        {text: 'Si abres un .zip grande, revisa primero el listado de tipos y tamaños.', mood: 'estudiando', kind: 'herramienta'},
      ],
      acido: [
        {text: 'Ordena tus archivos al menos una vez al mes. Qué miedo abrir esa carpeta de «cosas importantes».', mood: 'triste', kind: 'herramienta', aboutEx: false},
        {text: 'A ver cuánto peso muerto escondes en esa carpeta… prometo no juzgarte (bueno, un poquito).', mood: 'acido', kind: 'herramienta', aboutEx: false},
      ],
    },
    bolsa: {
      amable: [
        {text: 'Estudia estadísticas básicas y gráficos sin salir del entorno local.', mood: 'estudiando', kind: 'herramienta'},
        {text: 'Aprende a leer tendencias con calma; aquí no hay riesgo ni dinero real involucrado.', mood: 'amable', kind: 'herramienta'},
      ],
      equilibrado: [
        {text: 'Recuerda: son datos orientativos y educativos, nunca una recomendación financiera.', mood: 'alerta', kind: 'herramienta'},
        {text: 'Usa esta vista para practicar lectura de variaciones antes de sacar conclusiones.', mood: 'estudiando', kind: 'herramienta'},
      ],
      acido: [
        {text: `Viendo gráficas como si fueras inversionista… si así midieras tus relaciones, no estarías ${p.solo}.`, mood: 'triste', kind: 'herramienta', aboutEx: true},
        {text: 'Gráficas subiendo y bajando… más estables que tus ganas de terminar el proyecto.', mood: 'acido', kind: 'herramienta', aboutEx: false},
      ],
    },
    settings: {
      amable: [
        {text: 'Desde aquí controlas el respaldo JSON, el agente local, la nube opcional y mi personalidad.', mood: 'amable', kind: 'herramienta'},
        {text: 'Si quieres probar mis lentes o verme triste, entra al probador de expresiones en Mascota.', mood: 'feliz', kind: 'herramienta'},
      ],
      equilibrado: [
        {text: 'Recuerda: el agente local solo despierta en tu PC (127.0.0.1) con contraseña verificada en el servidor.', mood: 'normal', kind: 'herramienta'},
        {text: 'Mi perfil, tono y posición también viajan en tu respaldo JSON local.', mood: 'normal', kind: 'herramienta'},
      ],
      acido: [
        {text: 'Ajustes y servidor… al menos aquí sí puedes configurar las reglas para que no te vuelvan a ignorar.', mood: 'triste', kind: 'herramienta', aboutEx: true},
        {text: 'Sí, aquí es donde me cambias el humor cuando no aguantas mis verdades.', mood: 'acido', kind: 'herramienta', aboutEx: false},
      ],
    },
  };

  const list = tips[view]?.[tone] ?? tips.home[tone];
  if (tone !== 'acido' || allowExJokes) return list;
  const filtered = list.filter((x) => !x.aboutEx);
  return filtered.length > 0 ? filtered : list;
}

export function getAgentFriendLine(opts: {
  agentAwake: boolean;
  adminActive: boolean;
  gender: WolfGender;
  tone: WolfTone;
  allowExJokes?: boolean;
}): string {
  const {agentAwake, adminActive, gender, tone, allowExJokes = true} = opts;
  const p = pronouns(gender);

  if (adminActive && agentAwake) {
    return tone === 'acido'
      ? `Robetbot ↔ Blogguer últimax: modo administrador activo en tu servidor. Vaya, hoy sí te dejaron mandar en algún lado.`
      : `Robetbot ↔ Blogguer últimax: ¡sesión de administrador verificada! Tu servidor local responde y estamos sincronizados.`;
  }
  if (agentAwake) {
    return tone === 'acido'
      ? `Robetbot ↔ Blogguer últimax: mi amigo del PC está despierto y listo. Solo falta que le digas algo útil.`
      : `Robetbot ↔ Blogguer últimax: conectado con tu agente local en 127.0.0.1. Listos para colaborar cuando entres a Ajustes.`;
  }
  if (tone === 'acido') {
    return allowExJokes
      ? `Robetbot ↔ Blogguer últimax: mi compa sigue dormido (no corre el servidor local). Al menos yo sí te respondo, aunque andes ${p.solo}.`
      : `Robetbot ↔ Blogguer últimax: mi compa sigue dormido (no corre el servidor local). Toca despertarlo en tu PC cuando quieras trabajo pesado.`;
  }
  return `Robetbot ↔ Blogguer últimax: agente local dormido por ahora (en web solo corren las herramientas offline). Ejecuta «npm run agent» en tu PC para despertarlo.`;
}

export function pickRandomPhraseCard(
  list: ReadonlyArray<WolfPhrase>,
  excludeText?: string,
): WolfPhrase {
  if (list.length === 0) {
    return {text: 'Aquí estoy para acompañarte.', mood: 'normal', kind: 'trivial'};
  }
  if (list.length === 1) return list[0];
  const filtered = excludeText ? list.filter((x) => x.text !== excludeText) : list;
  const pool = filtered.length > 0 ? filtered : list;
  return pool[Math.floor(Math.random() * pool.length)];
}

// Wrappers de compatibilidad con salidas de texto plano
export function getDayGreeting(
  gender: WolfGender,
  tone: WolfTone,
  now = new Date(),
  allowExJokes = true,
): string {
  return getDayGreetingCard(gender, tone, allowExJokes, now).text;
}

export function getTrivialPhrases(
  gender: WolfGender,
  tone: WolfTone,
  allowExJokes = true,
): string[] {
  return getTrivialPhraseCards(gender, tone, allowExJokes).map((c) => c.text);
}

export function getToolAdvice(
  view: AppView,
  gender: WolfGender,
  tone: WolfTone,
  allowExJokes = true,
): string[] {
  return getToolAdviceCards(view, gender, tone, allowExJokes).map((c) => c.text);
}

export function pickRandomPhrase(list: ReadonlyArray<string>, exclude?: string): string {
  if (list.length === 0) return 'Aquí estoy para acompañarte.';
  if (list.length === 1) return list[0];
  const filtered = exclude ? list.filter((x) => x !== exclude) : list;
  const pool = filtered.length > 0 ? filtered : list;
  return pool[Math.floor(Math.random() * pool.length)];
}
