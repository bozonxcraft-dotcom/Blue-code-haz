import {LEVEL_META, type AdaptiveLevel} from './adaptive';
import type {LearningState} from './learning';

export type HostingOption = 'netlify' | 'cloudflare' | 'github-pages' | 'vercel' | 'otro';
export type DamageKind =
  | 'carpeta-vacia'
  | 'error-404'
  | 'no-carga'
  | 'no-instala-pwa'
  | 'otro';

export interface DamageGuide {
  id: DamageKind;
  label: string;
  summary: string;
  steps: readonly string[];
}

export interface ContainmentState {
  projectName: string;
  currentPhase: string;
  hosting: HostingOption;
  pendingWork: string;
  currentError: string;
  alreadyTried: string;
  selectedDamage: DamageKind;
  checkedSteps: Record<DamageKind, string[]>;
  calmMode: boolean;
}

export const HOSTING_LABELS: Record<HostingOption, string> = {
  netlify: 'Netlify',
  cloudflare: 'Cloudflare Pages',
  'github-pages': 'GitHub Pages',
  vercel: 'Vercel',
  otro: 'Otro hosting',
};

export const DAMAGE_GUIDES: ReadonlyArray<DamageGuide> = [
  {
    id: 'carpeta-vacia',
    label: 'Carpeta vacía',
    summary: 'El hosting dice que no encontró archivos o que la carpeta de publicación está vacía.',
    steps: [
      'Primero: revisa que la carpeta que subiste sí tenga el archivo index.html adentro (no dentro de otra subcarpeta).',
      'Segundo: confirma que corriste "npm run build" y que estás publicando la carpeta "dist" (en Vite) y no "src".',
      'Tercero: verifica en tu hosting que "Publish directory" / "Output directory" diga exactamente "dist".',
      'Cuarto: guarda tu copia JSON antes de mover o borrar archivos.',
    ],
  },
  {
    id: 'error-404',
    label: 'Error 404',
    summary: 'La página dice "No encontrada" al abrir un enlace o al recargar.',
    steps: [
      'Primero: comprueba que el archivo index.html exista en la raíz de la carpeta publicada.',
      'Segundo: en Netlify revisa que exista netlify.toml con la regla que manda rutas a /index.html; en Cloudflare Pages deja activado el modo SPA.',
      'Tercero: revisa mayúsculas y minúsculas en el nombre de archivos e íconos (el servidor distingue "Logo.png" de "logo.png").',
      'Cuarto: abre la dirección principal (sin rutas extra) para confirmar si carga la portada.',
    ],
  },
  {
    id: 'no-carga',
    label: 'No carga la página',
    summary: 'Sale pantalla en blanco, se queda cargando o muestra error de red.',
    steps: [
      'Primero: abre la página en ventana privada o borra la caché vieja del navegador (a veces quedó guardado un Service Worker antiguo).',
      'Segundo: revisa si el dominio usa https:// y si el DNS ya terminó de actualizarse (puede tardar minutos u horas).',
      'Tercero: abre las herramientas del navegador (F12 → Consola) y copia el PRIMER mensaje en rojo si aparece.',
      'Cuarto: no borres tu proyecto todavía; prueba primero tu respaldo local o la versión anterior en tu hosting.',
    ],
  },
  {
    id: 'no-instala-pwa',
    label: 'No se instala la PWA',
    summary: 'No aparece el botón de instalar en celular o computador.',
    steps: [
      'Primero: confirma que la página esté publicada con https:// (en http:// normal el navegador no deja instalar).',
      'Segundo: revisa que existan manifest.webmanifest, sw.js y los íconos PNG de 192×192 y 512×512 en la carpeta publicada.',
      'Tercero: asegúrate de que el hosting sirva sw.js sin caché eterna (Cache-Control: no-cache).',
      'Cuarto: en iPhone/iPad usa Safari → botón Compartir → "Agregar a pantalla de inicio".',
    ],
  },
  {
    id: 'otro',
    label: 'Otro',
    summary: 'Pasó un problema distinto y quieres ir con calma.',
    steps: [
      'Primero: respira y guarda tu copia de seguridad JSON ahora mismo para no perder ningún avance.',
      'Segundo: copia el mensaje exacto del error (una foto o texto corto) sin borrar todavía nada.',
      'Tercero: piensa cuál fue el ÚLTIMO cambio que hiciste antes de que dejara de funcionar.',
      'Cuarto: usa "Generar mensaje de ayuda" para llevar todo explicado y en orden a soporte o a una IA.',
    ],
  },
];

export const DEFAULT_CONTAINMENT_STATE: ContainmentState = {
  projectName: 'Blue Codet',
  currentPhase: 'Fase 6 (0.6.3)',
  hosting: 'netlify',
  pendingWork: '',
  currentError: '',
  alreadyTried: '',
  selectedDamage: 'carpeta-vacia',
  checkedSteps: {
    'carpeta-vacia': [],
    'error-404': [],
    'no-carga': [],
    'no-instala-pwa': [],
    otro: [],
  },
  calmMode: false,
};

export interface ContextSnapshot {
  level: AdaptiveLevel;
  levelMode: 'auto' | 'manual';
  learning: LearningState;
  qrCount: number;
  doctorScans: number;
  securityErrorsFixed: number;
  legalCheckedCount: number;
  notesCount: number;
}

export function getDamageGuide(kind: DamageKind): DamageGuide {
  return DAMAGE_GUIDES.find((g) => g.id === kind) ?? DAMAGE_GUIDES[0];
}

export function generateContextExport(
  state: ContainmentState,
  snapshot: ContextSnapshot,
): string {
  const guide = getDamageGuide(state.selectedDamage);
  const doneItems: string[] = [];

  if (snapshot.qrCount > 0) doneItems.push(`${snapshot.qrCount} QR guardados en historial`);
  if (snapshot.doctorScans > 0) {
    doneItems.push(`${snapshot.doctorScans} revisiones en Doctor de Seguridad`);
  }
  if (snapshot.securityErrorsFixed > 0) {
    doneItems.push(`${snapshot.securityErrorsFixed} errores de seguridad corregidos`);
  }
  if (snapshot.legalCheckedCount > 0) {
    doneItems.push(`${snapshot.legalCheckedCount}/5 casillas marcadas en Doctor Legal`);
  }
  if (snapshot.learning.completedMissions.length > 0) {
    doneItems.push(`${snapshot.learning.completedMissions.length} mini lecciones completadas`);
  }
  if (snapshot.learning.completedDailyDates.length > 0) {
    doneItems.push(`${snapshot.learning.completedDailyDates.length} retos diarios hechos`);
  }
  if (snapshot.notesCount > 0) {
    doneItems.push(`${snapshot.notesCount} notas rápidas guardadas`);
  }

  const checkedList = state.checkedSteps[state.selectedDamage] ?? [];
  const triedLines: string[] = [];
  if (state.alreadyTried.trim()) triedLines.push(state.alreadyTried.trim());
  if (checkedList.length > 0) {
    triedLines.push(`Pasos revisados en "${guide.label}": ${checkedList.join(' | ')}`);
  }

  const lines = [
    '=== CONTEXTO DE MI PROYECTO (Blue Codet) ===',
    `Proyecto: ${state.projectName.trim() || 'Blue Codet'}`,
    `Fase actual: ${state.currentPhase.trim() || 'Fase 6 (0.6.3)'}`,
    `Nivel actual: ${LEVEL_META[snapshot.level].label} (${snapshot.levelMode === 'auto' ? 'automático' : 'manual'})`,
    `Hosting: ${HOSTING_LABELS[state.hosting]}`,
    `Modo: Offline, sin API ni CDN (PWA con guardado local)`,
    '',
    'Qué ya hice:',
    doneItems.length > 0
      ? doneItems.map((item) => `- ${item}`).join('\n')
      : '- Proyecto iniciado con herramientas de Blue Codet.',
    '',
    `Qué me falta: ${state.pendingWork.trim() || '(por definir)'}`,
    `Error actual: ${state.currentError.trim() || `Sin detalle escrito (categoría: ${guide.label})`}`,
    `Qué ya intenté: ${triedLines.length > 0 ? triedLines.join(' — ') : 'Todavía no he probado cambios.'}`,
    '',
    'Por favor respóndeme en español simple, paso a paso, sin borrar lo que ya funciona.',
  ];

  return lines.join('\n');
}

export function generateHelpMessage(state: ContainmentState): string {
  const guide = getDamageGuide(state.selectedDamage);
  const checked = state.checkedSteps[state.selectedDamage] ?? [];

  const lines = [
    `Hola, necesito ayuda con mi proyecto "${state.projectName.trim() || 'Blue Codet'}" en ${HOSTING_LABELS[state.hosting]}.`,
    `Qué se dañó: ${guide.label} (${guide.summary})`,
    `Error o síntoma exacto: ${state.currentError.trim() || '(describe aquí qué ves en pantalla)'}`,
    '',
    checked.length > 0
      ? `Ya revisé estos pasos:\n${checked.map((s) => `- ${s}`).join('\n')}`
      : 'Aún no marco pasos en el checklist de emergencia.',
    state.alreadyTried.trim()
      ? `\nTambién ya intenté: ${state.alreadyTried.trim()}`
      : '',
    '',
    '¿Me puedes indicar qué revisar primero, paso a paso y en español sencillo, sin borrar lo que ya funciona?',
  ];

  return lines.filter((line, idx, arr) => !(line === '' && arr[idx - 1] === '')).join('\n');
}
