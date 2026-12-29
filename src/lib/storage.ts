import {
  DEFAULT_ADAPTIVE_STATE,
  type AdaptiveLevel,
  type AdaptiveState,
} from './adaptive';
import {DEFAULT_CONTAINMENT_STATE, type ContainmentState} from './containment';
import {DEFAULT_LEARNING_STATE, type LearningState} from './learning';
import {
  getCachedStorageUsage,
  getLocalItem,
  getStorageEngine,
  setLocalItem,
} from './localDb';
import type {LegalCountryCode} from './legalDoctor';
import {DEFAULT_TOOLBOX_STATE, type ToolboxState} from './toolbox';
import {
  loadWolfState,
  normalizeWolfState,
  saveWolfState,
  type WolfMascotState,
} from './wolfMascot';

export type ThemeMode = 'light' | 'dark';

export type ConvertMode =
  | 'html-to-js'
  | 'bundle-single'
  | 'split-single'
  | 'css-to-inline'
  | 'inline-to-css';

export type JsWrapStyle = 'template' | 'dom' | 'inner-html';

export interface ConverterState {
  mode: ConvertMode;
  jsStyle: JsWrapStyle;
  htmlInput: string;
  cssInput: string;
  jsInput: string;
  singleInput: string;
}

export type QrKind = 'text' | 'wifi' | 'email' | 'phone' | 'whatsapp';

export interface QrHistoryItem {
  id: string;
  label: string;
  kind: QrKind;
  payload: string;
  color: string;
  bgColor: string;
  createdAt: string;
}

export interface QrState {
  kind: QrKind;
  text: string;
  wifiSsid: string;
  wifiPassword: string;
  wifiSecurity: 'WPA' | 'WEP' | 'nopass';
  emailTo: string;
  emailSubject: string;
  emailBody: string;
  phone: string;
  waPhone: string;
  waMessage: string;
  color: string;
  bgColor: string;
  size: 512 | 1024 | 1536;
  margin: 1 | 2 | 4;
  level: 'L' | 'M' | 'Q' | 'H';
  history: QrHistoryItem[];
}

export type FormatLanguage = 'auto' | 'html' | 'css' | 'js' | 'json';
export type FormatAction = 'beautify' | 'minify';
export type IndentStyle = '2' | '4' | 'tab';

export interface FormatterState {
  language: FormatLanguage;
  action: FormatAction;
  indent: IndentStyle;
  removeComments: boolean;
  input: string;
}

export interface DoctorScanRecord {
  id: string;
  label: string;
  redCount: number;
  yellowCount: number;
  totalIssues: number;
  light: 'green' | 'yellow' | 'red';
  createdAt: string;
}

export interface DoctorState {
  projectName: string;
  code: string;
  history: DoctorScanRecord[];
}

export interface LegalDoctorState {
  country: LegalCountryCode;
  businessName: string;
  nit: string;
  email: string;
  city: string;
  address: string;
  phone: string;
  website: string;
  usesNonEssentialCookies: boolean;
  checklist: {
    hasTerms: boolean;
    hasPrivacyPolicy: boolean;
    hasConsentButton: boolean;
    hasVisibleNit: boolean;
    knowsStoredData: boolean;
  };
}

export interface BackupPayload {
  app: 'Blue Codet';
  schemaVersion: 1;
  exportedAt: string;
  theme: ThemeMode;
  converter: ConverterState;
  qr: QrState;
  formatter: FormatterState;
  doctor?: DoctorState;
  legal?: LegalDoctorState;
  learning?: LearningState;
  adaptive?: AdaptiveState;
  toolbox?: ToolboxState;
  containment?: ContainmentState;
  wolf?: WolfMascotState;
}

const KEYS = {
  theme: 'bluecodet:theme',
  converter: 'bluecodet:converter',
  qr: 'bluecodet:qr',
  formatter: 'bluecodet:formatter',
  doctor: 'bluecodet:doctor',
  legal: 'bluecodet:legal',
  learning: 'bluecodet:learning',
  adaptive: 'bluecodet:adaptive',
  toolbox: 'bluecodet:toolbox',
  containment: 'bluecodet:containment',
} as const;

export const DEFAULT_CONVERTER_STATE: ConverterState = {
  mode: 'bundle-single',
  jsStyle: 'template',
  htmlInput: `<section class="tarjeta">\n  <h2>Hola desde Blue Codet</h2>\n  <p>Todo se procesa en tu dispositivo, sin internet.</p>\n  <button id="saludar" type="button">Probar acción</button>\n</section>`,
  cssInput: `.tarjeta {\n  max-width: 420px;\n  padding: 24px;\n  border-radius: 16px;\n  background: #eaf2fa;\n  color: #0f223d;\n  font-family: system-ui, sans-serif;\n}\n\n.tarjeta h2 {\n  margin: 0 0 8px;\n}\n\n#saludar {\n  margin-top: 12px;\n  padding: 10px 18px;\n  border: 0;\n  border-radius: 10px;\n  background: #1e5fc9;\n  color: #ffffff;\n  cursor: pointer;\n}`,
  jsInput: `const boton = document.getElementById('saludar');\nif (boton) {\n  boton.addEventListener('click', () => {\n    boton.textContent = 'Listo';\n  });\n}`,
  singleInput: `<!doctype html>\n<html lang="es">\n<head>\n  <meta charset="UTF-8">\n  <title>Ejemplo</title>\n  <style>\n    body { background: #f4f8fc; color: #0f223d; font-family: system-ui; }\n    .nota { padding: 16px; border-radius: 12px; background: #fff; }\n  </style>\n</head>\n<body>\n  <div class="nota">Contenido listo para separar.</div>\n  <script>\n    console.log('Hola Blue Codet');\n  </script>\n</body>\n</html>`,
};

export const DEFAULT_QR_STATE: QrState = {
  kind: 'text',
  text: 'https://bluecodet.local',
  wifiSsid: '',
  wifiPassword: '',
  wifiSecurity: 'WPA',
  emailTo: '',
  emailSubject: '',
  emailBody: '',
  phone: '',
  waPhone: '',
  waMessage: '',
  color: '#0F3F8C',
  bgColor: '#FFFFFF',
  size: 1024,
  margin: 2,
  level: 'M',
  history: [],
};

export const DEFAULT_FORMATTER_STATE: FormatterState = {
  language: 'auto',
  action: 'beautify',
  indent: '2',
  removeComments: false,
  input: `<div class="caja"><h1>Ejemplo rápido</h1><p>Pega aquí tu HTML, CSS, JS o JSON.</p><button type="button" id="btn">Aceptar</button></div>`,
};

export const DEFAULT_DOCTOR_STATE: DoctorState = {
  projectName: 'Mi proyecto',
  code: '',
  history: [],
};

export const DEFAULT_LEGAL_STATE: LegalDoctorState = {
  country: 'CO',
  businessName: '',
  nit: '',
  email: '',
  city: '',
  address: '',
  phone: '',
  website: '',
  usesNonEssentialCookies: false,
  checklist: {
    hasTerms: false,
    hasPrivacyPolicy: false,
    hasConsentButton: false,
    hasVisibleNit: false,
    knowsStoredData: false,
  },
};

export type StorageWarningKind = 'near' | 'full';
type StorageWarningListener = (kind: StorageWarningKind, usedPercent: number) => void;

const STORAGE_QUOTA_BYTES = 5 * 1024 * 1024; // 5 MB fallback localStorage cap
const IDB_SOFT_REF_BYTES = 50 * 1024 * 1024; // 50 MB visual reference for IndexedDB
const storageListeners = new Set<StorageWarningListener>();
let lastEmittedKind: StorageWarningKind | null = null;

export function subscribeStorageWarning(listener: StorageWarningListener): () => void {
  storageListeners.add(listener);
  return () => {
    storageListeners.delete(listener);
  };
}

function emitStorageWarning(kind: StorageWarningKind, usedPercent: number): void {
  if (kind === 'near' && lastEmittedKind === 'near') return;
  lastEmittedKind = kind;
  storageListeners.forEach((fn) => fn(kind, usedPercent));
}

export function estimateLocalStorageUsage(): {
  usedBytes: number;
  percent: number;
  engine: 'indexedDB' | 'localStorage';
  quotaBytes: number;
} {
  try {
    const info = getCachedStorageUsage();
    const quotaBytes = info.engine === 'indexedDB' ? IDB_SOFT_REF_BYTES : STORAGE_QUOTA_BYTES;
    const percent = Math.min(100, Math.round((info.usedBytes / quotaBytes) * 100));
    return {usedBytes: info.usedBytes, percent, engine: info.engine, quotaBytes};
  } catch {
    return {usedBytes: 0, percent: 0, engine: getStorageEngine(), quotaBytes: STORAGE_QUOTA_BYTES};
  }
}

export function readStorage<T>(key: string, fallback: T): T {
  try {
    const raw = getLocalItem(key);
    if (!raw) return fallback;
    const parsed = JSON.parse(raw) as Partial<T>;
    if (parsed && typeof parsed === 'object' && !Array.isArray(parsed) && typeof fallback === 'object') {
      return {...fallback, ...parsed};
    }
    return parsed as T;
  } catch {
    return fallback;
  }
}

export function writeStorage<T>(key: string, value: T): boolean {
  try {
    const ok = setLocalItem(key, JSON.stringify(value));
    if (!ok) {
      emitStorageWarning('full', 100);
      return false;
    }
    const {percent} = estimateLocalStorageUsage();
    if (percent >= 80) {
      emitStorageWarning('near', percent);
    } else if (lastEmittedKind === 'near') {
      lastEmittedKind = null;
    }
    return true;
  } catch (err) {
    const e = err as {name?: string; code?: number} | null;
    const isQuota =
      e?.name === 'QuotaExceededError' ||
      e?.name === 'NS_ERROR_DOM_QUOTA_REACHED' ||
      e?.code === 22 ||
      e?.code === 1014;
    if (isQuota) {
      emitStorageWarning('full', 100);
    }
    return false;
  }
}

export function loadTheme(): ThemeMode {
  try {
    const saved = getLocalItem(KEYS.theme);
    if (saved === 'light' || saved === 'dark') return saved;
    if (window.matchMedia('(prefers-color-scheme: dark)').matches) return 'dark';
  } catch {
    // Fallback to calm light theme when storage is unavailable
  }
  return 'light';
}

export function saveTheme(theme: ThemeMode): void {
  try {
    setLocalItem(KEYS.theme, theme);
  } catch {
    // Ignore storage quota errors
  }
}

export function loadConverterState(): ConverterState {
  return readStorage(KEYS.converter, DEFAULT_CONVERTER_STATE);
}

export function saveConverterState(state: ConverterState): void {
  writeStorage(KEYS.converter, state);
}

export function loadQrState(): QrState {
  return readStorage(KEYS.qr, DEFAULT_QR_STATE);
}

export function saveQrState(state: QrState): void {
  writeStorage(KEYS.qr, state);
}

export function loadFormatterState(): FormatterState {
  return readStorage(KEYS.formatter, DEFAULT_FORMATTER_STATE);
}

export function saveFormatterState(state: FormatterState): void {
  writeStorage(KEYS.formatter, state);
}

export function loadDoctorState(): DoctorState {
  const loaded = readStorage(KEYS.doctor, DEFAULT_DOCTOR_STATE);
  return {
    projectName: typeof loaded.projectName === 'string' ? loaded.projectName : 'Mi proyecto',
    code: typeof loaded.code === 'string' ? loaded.code : '',
    history: Array.isArray(loaded.history) ? loaded.history.slice(0, 20) : [],
  };
}

export function saveDoctorState(state: DoctorState): void {
  writeStorage(KEYS.doctor, state);
}

function normalizeLegalCountry(value: unknown): LegalCountryCode {
  return value === 'CO' ||
    value === 'US' ||
    value === 'VE' ||
    value === 'UK' ||
    value === 'EU' ||
    value === 'CN'
    ? value
    : 'CO';
}

export function loadLegalState(): LegalDoctorState {
  const loaded = readStorage(KEYS.legal, DEFAULT_LEGAL_STATE);
  return {
    ...DEFAULT_LEGAL_STATE,
    ...loaded,
    country: normalizeLegalCountry(loaded.country),
    checklist: {
      ...DEFAULT_LEGAL_STATE.checklist,
      ...(loaded.checklist && typeof loaded.checklist === 'object' ? loaded.checklist : {}),
    },
  };
}

export function saveLegalState(state: LegalDoctorState): void {
  writeStorage(KEYS.legal, state);
}

export function loadLearningState(): LearningState {
  const loaded = readStorage<LearningState>(KEYS.learning, DEFAULT_LEARNING_STATE);
  return {
    points: typeof loaded.points === 'number' ? loaded.points : 0,
    completedDailyDates: Array.isArray(loaded.completedDailyDates) ? loaded.completedDailyDates : [],
    completedMissions: Array.isArray(loaded.completedMissions) ? loaded.completedMissions : [],
    skillScores: {
      ...DEFAULT_LEARNING_STATE.skillScores,
      ...(loaded.skillScores && typeof loaded.skillScores === 'object' ? loaded.skillScores : {}),
    },
    reviews: loaded.reviews && typeof loaded.reviews === 'object' ? loaded.reviews : {},
    activeMissionId: typeof loaded.activeMissionId === 'string' ? loaded.activeMissionId : null,
    termsOpened: Array.isArray(loaded.termsOpened) ? loaded.termsOpened : [],
  };
}

export function saveLearningState(state: LearningState): void {
  writeStorage(KEYS.learning, state);
}

export function loadAdaptiveState(): AdaptiveState {
  const loaded = readStorage<AdaptiveState>(KEYS.adaptive, DEFAULT_ADAPTIVE_STATE);
  const validLevel = (val: unknown, fallback: AdaptiveLevel): AdaptiveLevel =>
    val === 'basico' || val === 'normal' || val === 'avanzado' ? val : fallback;
  const currentLevel = validLevel(loaded.currentLevel, 'basico');
  return {
    mode: loaded.mode === 'manual' ? 'manual' : 'auto',
    manualLevel: validLevel(loaded.manualLevel, 'normal'),
    currentLevel,
    nivelContenido: validLevel(loaded.nivelContenido, currentLevel),
    nivelVista: validLevel(loaded.nivelVista, currentLevel),
    probs: {
      ...DEFAULT_ADAPTIVE_STATE.probs,
      ...(loaded.probs && typeof loaded.probs === 'object' ? loaded.probs : {}),
    },
    toolUsage: loaded.toolUsage && typeof loaded.toolUsage === 'object' ? loaded.toolUsage : {},
    mistakes: typeof loaded.mistakes === 'number' ? loaded.mistakes : 0,
    successes: typeof loaded.successes === 'number' ? loaded.successes : 0,
    securityErrorsFixed:
      typeof loaded.securityErrorsFixed === 'number' ? loaded.securityErrorsFixed : 0,
    recentEvents: Array.isArray(loaded.recentEvents) ? loaded.recentEvents.slice(-12) : [],
  };
}

export function saveAdaptiveState(state: AdaptiveState): void {
  writeStorage(KEYS.adaptive, state);
}

export function loadToolboxState(): ToolboxState {
  const loaded = readStorage<ToolboxState>(KEYS.toolbox, DEFAULT_TOOLBOX_STATE);
  return {
    translatorMode:
      loaded.translatorMode === 'text-to-html' ? 'text-to-html' : 'html-to-text',
    translatorInput:
      typeof loaded.translatorInput === 'string'
        ? loaded.translatorInput
        : DEFAULT_TOOLBOX_STATE.translatorInput,
    notes: Array.isArray(loaded.notes) ? loaded.notes : DEFAULT_TOOLBOX_STATE.notes,
  };
}

export function saveToolboxState(state: ToolboxState): void {
  writeStorage(KEYS.toolbox, state);
}

export function loadContainmentState(): ContainmentState {
  const loaded = readStorage<ContainmentState>(KEYS.containment, DEFAULT_CONTAINMENT_STATE);
  return {
    ...DEFAULT_CONTAINMENT_STATE,
    ...loaded,
    checkedSteps: {
      ...DEFAULT_CONTAINMENT_STATE.checkedSteps,
      ...(loaded.checkedSteps && typeof loaded.checkedSteps === 'object' ? loaded.checkedSteps : {}),
    },
    calmMode: Boolean(loaded.calmMode),
  };
}

export function saveContainmentState(state: ContainmentState): void {
  writeStorage(KEYS.containment, state);
}

export function createBackupData(): BackupPayload {
  return {
    app: 'Blue Codet',
    schemaVersion: 1,
    exportedAt: new Date().toISOString(),
    theme: loadTheme(),
    converter: loadConverterState(),
    qr: loadQrState(),
    formatter: loadFormatterState(),
    doctor: loadDoctorState(),
    legal: loadLegalState(),
    learning: loadLearningState(),
    adaptive: loadAdaptiveState(),
    toolbox: loadToolboxState(),
    containment: loadContainmentState(),
    wolf: loadWolfState(),
  };
}

export function parseBackupFile(raw: string): BackupPayload {
  const data = JSON.parse(raw) as Partial<BackupPayload>;
  if (!data || data.app !== 'Blue Codet' || data.schemaVersion !== 1) {
    throw new Error('Este archivo no corresponde a un respaldo de Blue Codet.');
  }

  const theme: ThemeMode = data.theme === 'dark' ? 'dark' : 'light';
  const converter: ConverterState = {
    ...DEFAULT_CONVERTER_STATE,
    ...(data.converter && typeof data.converter === 'object' ? data.converter : {}),
  };
  const qr: QrState = {
    ...DEFAULT_QR_STATE,
    ...(data.qr && typeof data.qr === 'object' ? data.qr : {}),
    history: Array.isArray(data.qr?.history) ? data.qr.history.slice(0, 12) : [],
  };
  const formatter: FormatterState = {
    ...DEFAULT_FORMATTER_STATE,
    ...(data.formatter && typeof data.formatter === 'object' ? data.formatter : {}),
  };
  const doctor: DoctorState = {
    ...DEFAULT_DOCTOR_STATE,
    ...(data.doctor && typeof data.doctor === 'object' ? data.doctor : {}),
    history: Array.isArray(data.doctor?.history) ? data.doctor.history.slice(0, 20) : [],
  };
  const legal: LegalDoctorState = {
    ...DEFAULT_LEGAL_STATE,
    ...(data.legal && typeof data.legal === 'object' ? data.legal : {}),
    country: normalizeLegalCountry(data.legal?.country),
    checklist: {
      ...DEFAULT_LEGAL_STATE.checklist,
      ...(data.legal?.checklist && typeof data.legal.checklist === 'object' ? data.legal.checklist : {}),
    },
  };
  const learning: LearningState = {
    ...DEFAULT_LEARNING_STATE,
    ...(data.learning && typeof data.learning === 'object' ? data.learning : {}),
    skillScores: {
      ...DEFAULT_LEARNING_STATE.skillScores,
      ...(data.learning?.skillScores && typeof data.learning.skillScores === 'object'
        ? data.learning.skillScores
        : {}),
    },
    reviews:
      data.learning?.reviews && typeof data.learning.reviews === 'object' ? data.learning.reviews : {},
  };

  const rawAdaptive: Partial<AdaptiveState> =
    data.adaptive && typeof data.adaptive === 'object' ? data.adaptive : {};
  const importedCurrent =
    rawAdaptive.currentLevel === 'basico' ||
    rawAdaptive.currentLevel === 'normal' ||
    rawAdaptive.currentLevel === 'avanzado'
      ? rawAdaptive.currentLevel
      : DEFAULT_ADAPTIVE_STATE.currentLevel;
  const adaptive: AdaptiveState = {
    ...DEFAULT_ADAPTIVE_STATE,
    ...rawAdaptive,
    currentLevel: importedCurrent,
    nivelContenido:
      rawAdaptive.nivelContenido === 'basico' ||
      rawAdaptive.nivelContenido === 'normal' ||
      rawAdaptive.nivelContenido === 'avanzado'
        ? rawAdaptive.nivelContenido
        : importedCurrent,
    nivelVista:
      rawAdaptive.nivelVista === 'basico' ||
      rawAdaptive.nivelVista === 'normal' ||
      rawAdaptive.nivelVista === 'avanzado'
        ? rawAdaptive.nivelVista
        : importedCurrent,
    probs: {
      ...DEFAULT_ADAPTIVE_STATE.probs,
      ...(rawAdaptive.probs && typeof rawAdaptive.probs === 'object'
        ? rawAdaptive.probs
        : {}),
    },
    toolUsage:
      rawAdaptive.toolUsage && typeof rawAdaptive.toolUsage === 'object'
        ? rawAdaptive.toolUsage
        : {},
    recentEvents: Array.isArray(rawAdaptive.recentEvents)
      ? rawAdaptive.recentEvents.slice(-12)
      : [],
  };
  const toolbox: ToolboxState = {
    ...DEFAULT_TOOLBOX_STATE,
    ...(data.toolbox && typeof data.toolbox === 'object' ? data.toolbox : {}),
    notes: Array.isArray(data.toolbox?.notes)
      ? data.toolbox.notes
      : DEFAULT_TOOLBOX_STATE.notes,
  };

  const containment: ContainmentState = {
    ...DEFAULT_CONTAINMENT_STATE,
    ...(data.containment && typeof data.containment === 'object' ? data.containment : {}),
    checkedSteps: {
      ...DEFAULT_CONTAINMENT_STATE.checkedSteps,
      ...(data.containment?.checkedSteps && typeof data.containment.checkedSteps === 'object'
        ? data.containment.checkedSteps
        : {}),
    },
    calmMode: Boolean(data.containment?.calmMode),
  };

  const wolf = data.wolf ? normalizeWolfState(data.wolf) : undefined;

  return {
    app: 'Blue Codet',
    schemaVersion: 1,
    exportedAt: typeof data.exportedAt === 'string' ? data.exportedAt : new Date().toISOString(),
    theme,
    converter,
    qr,
    formatter,
    doctor,
    legal,
    learning,
    adaptive,
    toolbox,
    containment,
    ...(wolf ? {wolf} : {}),
  };
}

export function applyBackupData(backup: BackupPayload): void {
  saveTheme(backup.theme);
  saveConverterState(backup.converter);
  saveQrState(backup.qr);
  saveFormatterState(backup.formatter);
  if (backup.doctor) saveDoctorState(backup.doctor);
  if (backup.legal) saveLegalState(backup.legal);
  if (backup.learning) saveLearningState(backup.learning);
  if (backup.adaptive) saveAdaptiveState(backup.adaptive);
  if (backup.toolbox) saveToolboxState(backup.toolbox);
  if (backup.containment) saveContainmentState(backup.containment);
  if (backup.wolf) saveWolfState(backup.wolf);
}

export async function requestPersistentStorage(): Promise<boolean> {
  try {
    if (navigator.storage && typeof navigator.storage.persist === 'function') {
      return await navigator.storage.persist();
    }
  } catch {
    return false;
  }
  return false;
}

export function downloadTextFile(filename: string, content: string, mimeType: string): void {
  const blob = new Blob([content], {type: `${mimeType};charset=utf-8`});
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

export function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  const kb = bytes / 1024;
  if (kb < 1024) return `${kb.toFixed(kb >= 100 ? 0 : 1)} KB`;
  return `${(kb / 1024).toFixed(2)} MB`;
}

export function byteSize(text: string): number {
  return new TextEncoder().encode(text).length;
}
