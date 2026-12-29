import type {AppView} from '../components/AppHeader';

export type WolfGender = 'hombre' | 'mujer';
export type WolfTone = 'amable' | 'equilibrado' | 'acido';

export interface WolfMascotState {
  setupDone: boolean;
  dismissed: boolean;
  visible: boolean;
  gender: WolfGender;
  tone: WolfTone;
  /** Coordenadas relativas al área visible (porcentaje 0..100 para adaptarse a móvil, TV y PC) */
  xPct: number;
  yPct: number;
}

const STORAGE_KEY = 'blue-codet:wolf-mascot';
export const WOLF_UPDATED_EVENT = 'blue-codet:wolf-updated';

export const DEFAULT_WOLF_STATE: WolfMascotState = {
  setupDone: false,
  dismissed: false,
  visible: true,
  gender: 'hombre',
  tone: 'equilibrado',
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
  let nextX = clampPct(xPct, 3, 84);
  let nextY = clampPct(yPct, 12, maxY);
  // Evita superponerse al botón flotante de Blogguer últimax (esquina inferior derecha)
  if (nextX > 68 && nextY > maxY - 12) {
    nextY = maxY - 12;
  }
  return {xPct: nextX, yPct: nextY};
}

export function loadWolfState(): WolfMascotState {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return DEFAULT_WOLF_STATE;
    const p = JSON.parse(raw) as Partial<WolfMascotState>;
    const pos = clampWolfPosition(Number(p.xPct ?? 4), Number(p.yPct ?? 80), false);
    return {
      setupDone: Boolean(p.setupDone),
      dismissed: Boolean(p.dismissed),
      visible: typeof p.visible === 'boolean' ? p.visible : true,
      gender: p.gender === 'mujer' ? 'mujer' : 'hombre',
      tone: p.tone === 'amable' || p.tone === 'acido' ? p.tone : 'equilibrado',
      xPct: pos.xPct,
      yPct: pos.yPct,
    };
  } catch {
    return DEFAULT_WOLF_STATE;
  }
}

export function saveWolfState(state: WolfMascotState): void {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    window.dispatchEvent(new CustomEvent(WOLF_UPDATED_EVENT, {detail: state}));
  } catch {
    // Modo privado o almacenamiento lleno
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
    ? {ex: 'él', solo: 'sola', mejor: 'la mejor', cansado: 'cansada', listo: 'lista', perdido: 'perdida', distraido: 'distraída', genius: 'una genia', cracked: 'brava'}
    : {ex: 'ella', solo: 'solo', mejor: 'el mejor', cansado: 'cansado', listo: 'listo', perdido: 'perdido', distraido: 'distraído', genius: 'un genio', cracked: 'bravo'};
}

const DAY_NAMES = ['domingo', 'lunes', 'martes', 'miércoles', 'jueves', 'viernes', 'sábado'];

function getTimeSlot(hour: number): 'mañana' | 'tarde' | 'noche' {
  if (hour >= 5 && hour < 12) return 'mañana';
  if (hour >= 12 && hour < 19) return 'tarde';
  return 'noche';
}

export function getDayGreeting(gender: WolfGender, tone: WolfTone, now = new Date()): string {
  const p = pronouns(gender);
  const dayIdx = now.getDay();
  const day = DAY_NAMES[dayIdx];
  const slot = getTimeSlot(now.getHours());

  if (tone === 'amable') {
    const byDay: Record<number, string> = {
      0: `Feliz ${day} por la ${slot}. Hoy es buen día para ordenar tus ideas con calma.`,
      1: `¡Buen ${day}! Empezar poco a poco cuenta mucho. Aquí estoy si necesitas una mano.`,
      2: `Feliz ${day} por la ${slot}. Un paso pequeño hoy ya te adelanta toda la semana.`,
      3: `Mitad de semana, ${day}. Vas mejor de lo que crees; respira y sigue a tu ritmo.`,
      4: `¡Buen ${day}! Buena hora para revisar pendientes y dejar algo listo antes del cierre.`,
      5: `¡Al fin ${day}! Cierra tus tareas con calma y date crédito por lo avanzado.`,
      6: `Feliz ${day} por la ${slot}. Aprovecha para aprender algo curioso sin presiones.`,
    };
    return byDay[dayIdx];
  }

  if (tone === 'acido') {
    const byDay: Record<number, string> = {
      0: `¿${day} por la ${slot} y abriste Blue Codet? Qué vida social tan intensa… al menos yo sí te contesto.`,
      1: `Lunes otra vez. Tú sin plan, yo con código, y ${p.ex} viviendo en paz sin ti.`,
      2: `Martes por la ${slot}: ni siquiera la semana confía en que termines eso, pero dale, inténtalo.`,
      3: `Miércoles… mitad de semana y todavía dudas de qué botón tocar. Imagina a ${p.ex}.`,
      4: `Jueves por la ${slot}. Ya puedes ir inventando la excusa del viernes; yo te la reviso en Doctor Legal.`,
      5: `Viernes y aquí conmigo en vez de salir… vaya, por eso es que andas ${p.solo}.`,
      6: `Sábado por la ${slot} revisando una app offline. Tranquilo, no le diré a nadie que no te invitaron.`,
    };
    return byDay[dayIdx];
  }

  const byDay: Record<number, string> = {
    0: `${day[0].toUpperCase()}${day.slice(1)} tranquilo. Ideal para probar Aprende o limpiar tus archivos.`,
    1: `Buen ${day}. Arranca con una sola cosa concreta y yo te aviso si el agente despierta.`,
    2: `${day[0].toUpperCase()}${day.slice(1)} productivo. ¿Revisamos un archivo o armamos algo en el Convertidor?`,
    3: `Ya es ${day} por la ${slot}. Hora perfecta para un repaso rápido y exportar respaldo.`,
    4: `${day[0].toUpperCase()}${day.slice(1)} de pulir detalles. Pasa tu código por Formateador antes de guardarlo.`,
    5: `¡Viernes! Termina lo importante y deja todo respaldado en JSON para dormir tranquilo.`,
    6: `Sábado libre. Yo vigilo tus herramientas offline mientras tú te das una vuelta por Bolsa o QR.`,
  };
  return byDay[dayIdx];
}

export function getTrivialPhrases(gender: WolfGender, tone: WolfTone): string[] {
  const p = pronouns(gender);
  if (tone === 'amable') {
    return [
      `Aunque nadie te lo diga hoy, estás aprendiendo más de lo que notas. Yo te acompaño.`,
      `Toma agua, estira los hombros y vuelve cuando quieras. Aquí todo se guarda sin internet.`,
      `No hace falta hacer todo perfecto a la primera; cada prueba te deja más ${p.listo}.`,
      `Si hoy te sientes ${p.cansado}, avanza solo un minuto. Los hábitos pequeños ganan.`,
      `Me gusta acompañarte en esta pantalla. Arrástrame donde menos te estorbe.`,
      `Un consejo sencillo: haz una copia JSON de vez en cuando y duerme sin preocupaciones.`,
      `Eres ${p.genius} por cuidar tu privacidad y trabajar en local. Sigue así.`,
    ];
  }

  if (tone === 'acido') {
    return [
      `Vaya… por eso es que andas ${p.solo}.`,
      `Aunque nadie te quiera, yo sí te amo. No eres ${p.mejor}, pero qué más da.`,
      `Si no sabes qué hacer con esta app, imagínate qué puede hacer ${p.ex} contigo.`,
      `¿No tienes ningún proyecto en mente? Pues ${p.ex} tampoco ve futuro contigo.`,
      `¿Quién eres? Ah… de nuevo eres tú molestando.`,
      `Tranquilo, si ${p.ex} te dejó en visto, al menos el modo offline sí te carga siempre.`,
      `Tanta herramienta potente aquí y tú solo me mueves de un lado a otro para matar la soledad.`,
      `¿Sabes qué sí funciona sin que te fallen? El localStorage. Aprende de eso.`,
      `Otro rato mirándome fijo… ¿te doy charla o también te ilusionas con un lobo de código?`,
      `Si tu plan de vida fuera código, el Doctor de Seguridad lo marcaría como crítico.`,
      `No te preocupes por estar ${p.solo}, la app también funciona sin conexión… igual que tus mensajes.`,
      `¡Mira qué sorpresa! Volviste sin arreglar ni tus pendientes ni tus ganas de escribirle a ${p.ex}.`,
      `Me alegra verte… bueno, no tanto, pero al menos no estás tomando malas decisiones por hoy.`,
    ];
  }

  return [
    `Aunque a veces parezca que nadie mira tu progreso, yo llevo la cuenta… y vas bien.`,
    `¿Sabías que puedes arrastrarme por toda la pantalla? Solo no me escondas bajo la barra.`,
    `Un truco rápido: pulsa Ctrl+K en PC para saltar a cualquier herramienta en un segundo.`,
    `Robetbot y Blogguer últimax: dos cabezas azules piensan mejor que una.`,
    `Si hoy te sientes ${p.perdido}, abre Aprende 2 minutos y deja que el cerebro caliente.`,
    `Nada de pantallas llenas de ruido: aquí cada modo guarda su propio espacio.`,
    `No prometo milagros, pero sí código limpio y copias JSON que no te abandonan.`,
  ];
}

export function getToolAdvice(view: AppView, gender: WolfGender, tone: WolfTone): string[] {
  const p = pronouns(gender);
  const tips: Record<AppView, Record<WolfTone, string>> = {
    home: {
      amable: 'Elige una sola herramienta para empezar. En Comodidad puedes cambiar el tamaño de letra o activar Escritorio.',
      equilibrado: 'Desde aquí mandas tú. Si buscas rapidez en PC, prueba Ctrl+K o activa el Modo Escritorio.',
      acido: `Mirar la pantalla de inicio no hace el trabajo por ti. Elige una herramienta antes de que te distraigas como con ${p.ex}.`,
    },
    doctor: {
      amable: 'Pega código o sube un PDF/imagen para una revisión en solo lectura. Nunca ejecuta tus archivos.',
      equilibrado: 'Aquí reviso señales de riesgo, pero recuerda: ninguna web sustituye un antivirus forense contra spyware avanzado.',
      acido: `Revisa tu código aquí antes de publicarlo. Ojalá hubieras revisado las banderas rojas de ${p.ex} igual de rápido.`,
    },
    legal: {
      amable: 'Marca cada casilla con calma para mejorar tu semáforo legal. Es guía orientativa multipaís.',
      equilibrado: 'Usa las plantillas como punto de partida y reemplaza siempre los datos propios antes de compartir.',
      acido: `Llena los documentos con cuidado… no te vaya a pasar como cuando firmaste sin leer el contrato emocional con ${p.ex}.`,
    },
    converter: {
      amable: 'Puedes unir o separar HTML, CSS y JS al instante, sin enviar tu código a ningún servidor.',
      equilibrado: 'En escritorio tienes la vista previa fija a la derecha: edita a la izquierda y copia limpio.',
      acido: `Unir HTML, CSS y JS sí se puede en un clic. Unir lo que rompiste con ${p.ex}, no tanto.`,
    },
    formatter: {
      amable: 'Ordena o minifica JSON, HTML, CSS y JS en segundos. Todo corre localmente en tu navegador.',
      equilibrado: 'Si un JSON falla, el mensaje te apunta el problema. Úsalo antes de guardar configuraciones.',
      acido: `Deja bonito tu código, porque tu desorden diario ya no tiene botón de «Formatear».`,
    },
    qr: {
      amable: 'Crea códigos QR para texto, Wi-Fi o WhatsApp sin conexión y descárgalos en PNG o SVG.',
      equilibrado: 'Antes de imprimir un QR, escanéalo desde un teléfono para confirmar que el destino sea correcto.',
      acido: `Haz un QR para tu Wi-Fi… es lo único que todavía se conecta rápido cuando llega visita.`,
    },
    learn: {
      amable: 'Dedica unos minutos al reto del día y los repasos espaciados. Cada avance suma sin presión.',
      equilibrado: 'Alterna entre las rutas y las misiones reales para recordar lo aprendido sin memorizar de más.',
      acido: `Aprender algo hoy te vendrá bien. No puedes andar ${p.solo} y además sin saber qué hace un botón.`,
    },
    toolbox: {
      amable: 'Aquí tienes utilidades rápidas, notas locales y guías de controladores en un solo taller.',
      equilibrado: 'Los comandos USB/HID son solo guía educativa: Blue Codet no ejecuta controladores sin tu control.',
      acido: `La Navaja Completa sí resuelve cosas prácticas. Ojalá tú tuvieras la mitad de utilidad un lunes.`,
    },
    containment: {
      amable: 'Respira hondo y sigue los pasos 1, 2 y 3 con calma. Si necesitas pausa, usa Modo Calma.',
      equilibrado: 'En una urgencia digital: corta la prisa, respalda lo que importa y revisa permisos paso a paso.',
      acido: `Contención de emergencias digitales… lástima que no incluye botón para contener tus ganas de volver con ${p.ex}.`,
    },
    files: {
      amable: 'Explora el peso y riesgo básico de tus archivos locales sin subir nada a internet.',
      equilibrado: 'Filtra rápido desde la barra superior y envía cualquier texto al Doctor o al Formateador.',
      acido: `Ordena tus archivos al menos una vez al mes. Qué miedo abrir esa carpeta de «cosas importantes».`,
    },
    bolsa: {
      amable: 'Estudia estadísticas básicas y gráficos sin salir del entorno local.',
      equilibrado: 'Recuerda: son datos orientativos y educativos, nunca una recomendación financiera.',
      acido: `Viendo gráficas como si fueras inversionista… si así midieras tus relaciones, no estarías ${p.solo}.`,
    },
    settings: {
      amable: 'Desde aquí controlas el respaldo JSON, el agente local en tu PC y la sincronización opcional con Firebase.',
      equilibrado: 'Recuerda: el agente local solo despierta en tu PC (127.0.0.1) con contraseña verificada en el servidor.',
      acido: `Ajustes y servidor… al menos aquí sí puedes configurar las reglas para que no te vuelvan a ignorar.`,
    },
  };

  return [tips[view]?.[tone] ?? tips.home[tone]];
}

export function getAgentFriendLine(opts: {
  agentAwake: boolean;
  adminActive: boolean;
  gender: WolfGender;
  tone: WolfTone;
}): string {
  const {agentAwake, adminActive, gender, tone} = opts;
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
  return tone === 'acido'
    ? `Robetbot ↔ Blogguer últimax: mi compa sigue dormido (no corre el servidor local). Como tus ganas de salir un viernes, ${p.solo} yo.`
    : `Robetbot ↔ Blogguer últimax: agente local dormido por ahora (en web solo corren las herramientas offline). Ejecuta «npm run agent» en tu PC para despertarlo.`;
}

export function pickRandomPhrase(list: ReadonlyArray<string>, exclude?: string): string {
  if (list.length === 0) return 'Aquí estoy para acompañarte.';
  if (list.length === 1) return list[0];
  const filtered = exclude ? list.filter((x) => x !== exclude) : list;
  const pool = filtered.length > 0 ? filtered : list;
  return pool[Math.floor(Math.random() * pool.length)];
}
