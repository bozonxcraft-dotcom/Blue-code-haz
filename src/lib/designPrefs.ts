/**
 * Preferencias de diseño de Blue Codet (Fase 2: Ajustes > Diseño).
 * - 100% offline: fuentes locales @fontsource, variables CSS y fondo WebP en IndexedDB.
 * - Ajusta automáticamente los colores derivados del acento para mantener contraste WCAG AA
 *   en tema claro y oscuro, incluso cuando el usuario elige un color o imagen muy clara.
 */

import {getLocalItem, removeLocalItem, setLocalItem} from './localDb';
import type {ThemeMode} from './storage';

export type DesignBgType = 'cosmos' | 'solid' | 'gradient' | 'image';
export type DesignGradientId = 'aurora' | 'ocean' | 'dusk' | 'forest' | 'slate' | 'amber';
export type DesignFontId = 'jakarta' | 'dm-sans' | 'atkinson' | 'mono';

export interface DesignPrefs {
  bgType: DesignBgType;
  bgSolidColor: string;
  bgGradientId: DesignGradientId;
  /** Opacidad de la capa oscura protectora (0.25 a 0.85). Por defecto 0.60. */
  scrimOpacity: number;
  /** Desenfoque del fondo en píxeles (0 a 24). */
  bgBlur: number;
  /** Color principal en formato #RRGGBB. */
  accentColor: string;
  /** Única familia tipográfica activa de la interfaz. */
  fontId: DesignFontId;
  /** Metadatos ligeros si el usuario guardó una imagen personalizada en IndexedDB. */
  customImageMeta?: {
    width: number;
    height: number;
    bytes: number;
  } | null;
}

export const DESIGN_STORAGE_KEY = 'blue-codet:design-prefs';
export const DESIGN_UPDATED_EVENT = 'blue-codet:design-updated';

const MEDIA_DB_NAME = 'blue-codet-media';
const MEDIA_DB_VERSION = 1;
const MEDIA_STORE_NAME = 'backgrounds';
const CUSTOM_BG_KEY = 'custom-bg';
const MAX_BG_DIMENSION = 1600;
const MAX_INPUT_BYTES = 25 * 1024 * 1024;

export const DEFAULT_DESIGN_PREFS: DesignPrefs = {
  bgType: 'cosmos',
  bgSolidColor: '#0B1730',
  bgGradientId: 'aurora',
  scrimOpacity: 0.86,
  bgBlur: 0,
  accentColor: '#38BDF8',
  fontId: 'jakarta',
  customImageMeta: null,
};

export interface AccentSwatch {
  id: string;
  label: string;
  hex: string;
}

export const ACCENT_SWATCHES: ReadonlyArray<AccentSwatch> = [
  {id: 'sky', label: 'Cielo', hex: '#38BDF8'},
  {id: 'blue', label: 'Azul', hex: '#2563EB'},
  {id: 'emerald', label: 'Esmeralda', hex: '#10B981'},
  {id: 'violet', label: 'Violeta', hex: '#8B5CF6'},
  {id: 'rose', label: 'Coral', hex: '#F43F5E'},
  {id: 'amber', label: 'Ámbar', hex: '#F59E0B'},
];

export interface SolidBgPreset {
  id: string;
  label: string;
  hex: string;
}

export const SOLID_BG_PRESETS: ReadonlyArray<SolidBgPreset> = [
  {id: 'navy', label: 'Noche', hex: '#0B1630'},
  {id: 'carbon', label: 'Grafito', hex: '#181E2A'},
  {id: 'deep-teal', label: 'Petróleo', hex: '#0A2530'},
  {id: 'indigo', label: 'Índigo', hex: '#1B1740'},
  {id: 'sky-paper', label: 'Cielo claro', hex: '#DCE8F8'},
  {id: 'warm-paper', label: 'Papel cálido', hex: '#EDE9DF'},
];

export interface GradientPreset {
  id: DesignGradientId;
  label: string;
  css: string;
}

export const DESIGN_GRADIENTS: ReadonlyArray<GradientPreset> = [
  {
    id: 'aurora',
    label: 'Aurora',
    css: 'linear-gradient(135deg, #06142E 0%, #153166 48%, #2E1F5E 100%)',
  },
  {
    id: 'ocean',
    label: 'Océano',
    css: 'linear-gradient(135deg, #041F2D 0%, #0C4A6E 52%, #0F766E 100%)',
  },
  {
    id: 'dusk',
    label: 'Crepúsculo',
    css: 'linear-gradient(135deg, #1E1B4B 0%, #581C87 52%, #9D174D 100%)',
  },
  {
    id: 'forest',
    label: 'Bosque',
    css: 'linear-gradient(135deg, #052E16 0%, #065F46 52%, #134E4A 100%)',
  },
  {
    id: 'slate',
    label: 'Pizarra',
    css: 'linear-gradient(135deg, #0F172A 0%, #334155 56%, #475569 100%)',
  },
  {
    id: 'amber',
    label: 'Atardecer',
    css: 'linear-gradient(135deg, #1C1917 0%, #7C2D12 52%, #B45309 100%)',
  },
];

export interface FontOption {
  id: DesignFontId;
  label: string;
  note: string;
  family: string;
  cssStack: string;
}

export const DESIGN_FONTS: ReadonlyArray<FontOption> = [
  {
    id: 'jakarta',
    label: 'Plus Jakarta Sans',
    note: 'Equilibrada y moderna',
    family: 'Plus Jakarta Sans',
    cssStack: '"Plus Jakarta Sans", system-ui, -apple-system, sans-serif',
  },
  {
    id: 'dm-sans',
    label: 'DM Sans',
    note: 'Geométrica y limpia',
    family: 'DM Sans',
    cssStack: '"DM Sans", system-ui, -apple-system, sans-serif',
  },
  {
    id: 'atkinson',
    label: 'Atkinson Hyperlegible',
    note: 'Máxima legibilidad',
    family: 'Atkinson Hyperlegible',
    cssStack: '"Atkinson Hyperlegible", system-ui, -apple-system, sans-serif',
  },
  {
    id: 'mono',
    label: 'JetBrains Mono',
    note: 'Estilo código',
    family: 'JetBrains Mono',
    cssStack: '"JetBrains Mono", ui-monospace, SFMono-Regular, Menlo, monospace',
  },
];

interface Rgb {
  r: number;
  g: number;
  b: number;
}

export function normalizeHex(input: unknown, fallback = '#2563EB'): string {
  if (typeof input !== 'string') return fallback;
  const trimmed = input.trim();
  if (/^#[0-9a-fA-F]{6}$/.test(trimmed)) return trimmed.toUpperCase();
  if (/^#[0-9a-fA-F]{3}$/.test(trimmed)) {
    const [, r, g, b] = trimmed;
    return `#${r}${r}${g}${g}${b}${b}`.toUpperCase();
  }
  return fallback;
}

function hexToRgb(hex: string): Rgb {
  const clean = normalizeHex(hex).slice(1);
  return {
    r: parseInt(clean.slice(0, 2), 16),
    g: parseInt(clean.slice(2, 4), 16),
    b: parseInt(clean.slice(4, 6), 16),
  };
}

function rgbToHex({r, g, b}: Rgb): string {
  const clamp = (n: number) => Math.max(0, Math.min(255, Math.round(n)));
  return (
    '#' +
    [clamp(r), clamp(g), clamp(b)]
      .map((n) => n.toString(16).padStart(2, '0'))
      .join('')
      .toUpperCase()
  );
}

function mixRgb(a: Rgb, b: Rgb, ratioB: number): Rgb {
  const t = Math.max(0, Math.min(1, ratioB));
  return {
    r: a.r + (b.r - a.r) * t,
    g: a.g + (b.g - a.g) * t,
    b: a.b + (b.b - a.b) * t,
  };
}

function relativeLuminance({r, g, b}: Rgb): number {
  const f = (v: number) => {
    const s = v / 255;
    return s <= 0.03928 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4);
  };
  return 0.2126 * f(r) + 0.7152 * f(g) + 0.0722 * f(b);
}

export function contrastRatio(c1: Rgb, c2: Rgb): number {
  const l1 = relativeLuminance(c1);
  const l2 = relativeLuminance(c2);
  return (Math.max(l1, l2) + 0.05) / (Math.min(l1, l2) + 0.05);
}

const WHITE_RGB: Rgb = {r: 255, g: 255, b: 255};
const DARK_INK_RGB: Rgb = {r: 11, g: 23, b: 48};
const LIGHT_GLASS_RGB: Rgb = {r: 248, g: 251, b: 255};
const DARK_GLASS_RGB: Rgb = {r: 22, g: 41, b: 77};

function ensureContrastAgainst(color: Rgb, bg: Rgb, minRatio: number, target: Rgb): Rgb {
  let current = color;
  if (contrastRatio(current, bg) >= minRatio) return current;
  for (let i = 1; i <= 18; i += 1) {
    current = mixRgb(color, target, i / 18);
    if (contrastRatio(current, bg) >= minRatio) return current;
  }
  return target;
}

export interface ComputedAccentTokens {
  accent: string;
  accentHover: string;
  accentFg: string;
  accentText: string;
  accentSoft: string;
  activeBg: string;
  activeBorder: string;
  glassBorderStrong: string;
  buttonContrast: number;
  textContrast: number;
}

export function computeAccessibleAccentTokens(
  accentHex: string,
  theme: ThemeMode,
): ComputedAccentTokens {
  const baseHex = normalizeHex(accentHex, DEFAULT_DESIGN_PREFS.accentColor);
  const base = hexToRgb(baseHex);
  const whiteContrast = contrastRatio(base, WHITE_RGB);
  const darkContrast = contrastRatio(base, DARK_INK_RGB);
  const useWhiteFg = whiteContrast >= darkContrast;
  const fgRgb = useWhiteFg ? WHITE_RGB : DARK_INK_RGB;
  const buttonContrast = Math.max(whiteContrast, darkContrast);

  const hoverRgb = useWhiteFg
    ? mixRgb(base, DARK_INK_RGB, 0.16)
    : mixRgb(base, WHITE_RGB, 0.16);

  const surfaceBg = theme === 'dark' ? DARK_GLASS_RGB : LIGHT_GLASS_RGB;
  const textRgb = ensureContrastAgainst(
    base,
    surfaceBg,
    4.6,
    theme === 'dark' ? WHITE_RGB : DARK_INK_RGB,
  );
  const textContrast = contrastRatio(textRgb, surfaceBg);

  const activeBorderRgb = ensureContrastAgainst(
    base,
    surfaceBg,
    3.2,
    theme === 'dark' ? WHITE_RGB : DARK_INK_RGB,
  );

  return {
    accent: baseHex,
    accentHover: rgbToHex(hoverRgb),
    accentFg: useWhiteFg ? '#FFFFFF' : '#0B1730',
    accentText: rgbToHex(textRgb),
    accentSoft: `rgba(${base.r}, ${base.g}, ${base.b}, ${theme === 'dark' ? 0.22 : 0.14})`,
    activeBg: `rgba(${base.r}, ${base.g}, ${base.b}, ${theme === 'dark' ? 0.24 : 0.14})`,
    activeBorder: rgbToHex(activeBorderRgb),
    glassBorderStrong: `rgba(${base.r}, ${base.g}, ${base.b}, ${theme === 'dark' ? 0.62 : 0.52})`,
    buttonContrast: Number(buttonContrast.toFixed(2)),
    textContrast: Number(textContrast.toFixed(2)),
  };
}

export function getGradientCss(id: DesignGradientId): string {
  return DESIGN_GRADIENTS.find((g) => g.id === id)?.css ?? DESIGN_GRADIENTS[0].css;
}

export function getFontOption(id: DesignFontId): FontOption {
  return DESIGN_FONTS.find((f) => f.id === id) ?? DESIGN_FONTS[0];
}

export function sanitizeDesignPrefs(raw: Partial<DesignPrefs> | null | undefined): DesignPrefs {
  if (!raw || typeof raw !== 'object') return {...DEFAULT_DESIGN_PREFS};
  const bgType: DesignBgType =
    raw.bgType === 'cosmos' ||
    raw.bgType === 'solid' ||
    raw.bgType === 'gradient' ||
    raw.bgType === 'image'
      ? raw.bgType
      : 'cosmos';

  const bgGradientId: DesignGradientId = DESIGN_GRADIENTS.some((g) => g.id === raw.bgGradientId)
    ? (raw.bgGradientId as DesignGradientId)
    : 'aurora';

  const fontId: DesignFontId = DESIGN_FONTS.some((f) => f.id === raw.fontId)
    ? (raw.fontId as DesignFontId)
    : 'jakarta';

  const rawScrim = typeof raw.scrimOpacity === 'number' && !Number.isNaN(raw.scrimOpacity)
    ? raw.scrimOpacity
    : DEFAULT_DESIGN_PREFS.scrimOpacity;
  const scrimOpacity = Math.round(Math.max(0.25, Math.min(0.85, rawScrim)) * 100) / 100;

  const rawBlur = typeof raw.bgBlur === 'number' && !Number.isNaN(raw.bgBlur)
    ? raw.bgBlur
    : DEFAULT_DESIGN_PREFS.bgBlur;
  const bgBlur = Math.round(Math.max(0, Math.min(24, rawBlur)));

  const customImageMeta =
    raw.customImageMeta &&
    typeof raw.customImageMeta.width === 'number' &&
    typeof raw.customImageMeta.height === 'number' &&
    typeof raw.customImageMeta.bytes === 'number'
      ? {
          width: raw.customImageMeta.width,
          height: raw.customImageMeta.height,
          bytes: raw.customImageMeta.bytes,
        }
      : null;

  return {
    bgType,
    bgSolidColor: normalizeHex(raw.bgSolidColor, DEFAULT_DESIGN_PREFS.bgSolidColor),
    bgGradientId,
    scrimOpacity,
    bgBlur,
    accentColor: normalizeHex(raw.accentColor, DEFAULT_DESIGN_PREFS.accentColor),
    fontId,
    customImageMeta,
  };
}

export function loadDesignPrefs(): DesignPrefs {
  try {
    const raw = getLocalItem(DESIGN_STORAGE_KEY);
    if (!raw) return {...DEFAULT_DESIGN_PREFS};
    return sanitizeDesignPrefs(JSON.parse(raw) as Partial<DesignPrefs>);
  } catch {
    return {...DEFAULT_DESIGN_PREFS};
  }
}

export function saveDesignPrefs(prefs: DesignPrefs): void {
  try {
    setLocalItem(DESIGN_STORAGE_KEY, JSON.stringify(prefs));
  } catch {
    // Fallback silencioso
  }
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new CustomEvent(DESIGN_UPDATED_EVENT, {detail: prefs}));
  }
}

export function clearDesignPrefs(): DesignPrefs {
  removeLocalItem(DESIGN_STORAGE_KEY);
  const next = {...DEFAULT_DESIGN_PREFS};
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new CustomEvent(DESIGN_UPDATED_EVENT, {detail: next}));
  }
  return next;
}

export function applyDesignPrefs(prefs: DesignPrefs, theme: ThemeMode): void {
  if (typeof document === 'undefined') return;
  const root = document.documentElement;
  const tokens = computeAccessibleAccentTokens(prefs.accentColor, theme);
  const font = getFontOption(prefs.fontId);

  root.style.setProperty('--bc-scrim-opacity', String(prefs.scrimOpacity));
  root.style.setProperty('--bc-bg-blur', `${prefs.bgBlur}px`);
  root.style.setProperty('--accent', tokens.accent);
  root.style.setProperty('--accent-hover', tokens.accentHover);
  root.style.setProperty('--accent-fg', tokens.accentFg);
  root.style.setProperty('--accent-text', tokens.accentText);
  root.style.setProperty('--accent-soft', tokens.accentSoft);
  root.style.setProperty('--bc-active-bg', tokens.activeBg);
  root.style.setProperty('--bc-active-border', tokens.activeBorder);
  root.style.setProperty('--bc-glass-border-strong', tokens.glassBorderStrong);
  root.style.setProperty('--font-sans', font.cssStack);
  root.dataset.bcFont = font.id;
  root.dataset.bcBgType = prefs.bgType;
}

/**
 * Calcula contraste real WCAG AA del texto principal/secundario de paneles de vidrio
 * suponiendo el peor caso: una imagen de fondo completamente blanca (#FFFFFF).
 */
export function evaluateWorstCasePanelContrast(
  scrimOpacity: number,
  theme: ThemeMode,
): {headingRatio: number; bodyRatio: number} {
  const blend = (fg: Rgb & {a: number}, bg: Rgb): Rgb => ({
    r: fg.r * fg.a + bg.r * (1 - fg.a),
    g: fg.g * fg.a + bg.g * (1 - fg.a),
    b: fg.b * fg.a + bg.b * (1 - fg.a),
  });
  const afterScrim = blend({r: 11, g: 23, b: 48, a: scrimOpacity}, WHITE_RGB);
  const panelRgb =
    theme === 'dark'
      ? blend({r: 22, g: 41, b: 77, a: 0.90}, afterScrim)
      : blend({r: 248, g: 251, b: 255, a: 0.92}, afterScrim);

  const headingRgb = theme === 'dark' ? hexToRgb('#F1F5F9') : hexToRgb('#0B1730');
  const bodyRgb = theme === 'dark' ? hexToRgb('#B6C6DC') : hexToRgb('#334A6E');

  return {
    headingRatio: Number(contrastRatio(headingRgb, panelRgb).toFixed(2)),
    bodyRatio: Number(contrastRatio(bodyRgb, panelRgb).toFixed(2)),
  };
}

// =========================================================================
// IndexedDB dedicado para la imagen personalizada en WebP (máx. 1600px)
// =========================================================================

function openMediaDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    if (typeof window === 'undefined' || !window.indexedDB) {
      reject(new Error('IndexedDB no disponible en este navegador.'));
      return;
    }
    const req = window.indexedDB.open(MEDIA_DB_NAME, MEDIA_DB_VERSION);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(MEDIA_STORE_NAME)) {
        db.createObjectStore(MEDIA_STORE_NAME);
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error ?? new Error('No se pudo abrir la base de fondos.'));
  });
}

async function decodeImageSource(file: File): Promise<{
  width: number;
  height: number;
  draw: (ctx: CanvasRenderingContext2D, w: number, h: number) => void;
  cleanup: () => void;
}> {
  if (typeof createImageBitmap === 'function') {
    const bmp = await createImageBitmap(file);
    return {
      width: bmp.width,
      height: bmp.height,
      draw: (ctx, w, h) => ctx.drawImage(bmp, 0, 0, w, h),
      cleanup: () => bmp.close(),
    };
  }
  const tempUrl = URL.createObjectURL(file);
  const img = await new Promise<HTMLImageElement>((resolve, reject) => {
    const el = new Image();
    el.onload = () => resolve(el);
    el.onerror = () => reject(new Error('No se pudo leer la imagen.'));
    el.src = tempUrl;
  });
  return {
    width: img.naturalWidth,
    height: img.naturalHeight,
    draw: (ctx, w, h) => ctx.drawImage(img, 0, 0, w, h),
    cleanup: () => URL.revokeObjectURL(tempUrl),
  };
}

export async function processAndSaveBackgroundImage(file: File): Promise<{
  width: number;
  height: number;
  bytes: number;
  objectUrl: string;
}> {
  if (!file.type.startsWith('image/')) {
    throw new Error('Selecciona un archivo de imagen válido (JPG, PNG, WebP, GIF o AVIF).');
  }
  if (file.size > MAX_INPUT_BYTES) {
    throw new Error('La imagen supera el límite de 25 MB.');
  }

  const decoded = await decodeImageSource(file);
  try {
    const maxSide = Math.max(decoded.width, decoded.height);
    const scale = maxSide > MAX_BG_DIMENSION ? MAX_BG_DIMENSION / maxSide : 1;
    const targetW = Math.max(1, Math.round(decoded.width * scale));
    const targetH = Math.max(1, Math.round(decoded.height * scale));

    const canvas = document.createElement('canvas');
    canvas.width = targetW;
    canvas.height = targetH;
    const ctx = canvas.getContext('2d');
    if (!ctx) {
      throw new Error('Tu navegador no permite procesar imágenes en lienzo.');
    }
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = 'high';
    decoded.draw(ctx, targetW, targetH);

    const blob = await new Promise<Blob>((resolve, reject) => {
      canvas.toBlob(
        (b) => {
          if (b) resolve(b);
          else reject(new Error('No se pudo comprimir la imagen a WebP.'));
        },
        'image/webp',
        0.82,
      );
    });

    const db = await openMediaDb();
    try {
      await new Promise<void>((resolve, reject) => {
        const tx = db.transaction(MEDIA_STORE_NAME, 'readwrite');
        tx.objectStore(MEDIA_STORE_NAME).put(blob, CUSTOM_BG_KEY);
        tx.oncomplete = () => resolve();
        tx.onerror = () => reject(tx.error ?? new Error('No se pudo guardar el fondo en IndexedDB.'));
      });
    } finally {
      db.close();
    }

    const objectUrl = URL.createObjectURL(blob);
    return {width: targetW, height: targetH, bytes: blob.size, objectUrl};
  } finally {
    decoded.cleanup();
  }
}

export async function loadBackgroundImageUrl(): Promise<string | null> {
  try {
    const db = await openMediaDb();
    try {
      const blob = await new Promise<Blob | null>((resolve, reject) => {
        const tx = db.transaction(MEDIA_STORE_NAME, 'readonly');
        const req = tx.objectStore(MEDIA_STORE_NAME).get(CUSTOM_BG_KEY);
        req.onsuccess = () => resolve(req.result instanceof Blob ? req.result : null);
        req.onerror = () => reject(req.error ?? new Error('Error leyendo el fondo guardado.'));
      });
      return blob ? URL.createObjectURL(blob) : null;
    } finally {
      db.close();
    }
  } catch {
    return null;
  }
}

export async function deleteBackgroundImage(): Promise<void> {
  try {
    const db = await openMediaDb();
    try {
      await new Promise<void>((resolve, reject) => {
        const tx = db.transaction(MEDIA_STORE_NAME, 'readwrite');
        tx.objectStore(MEDIA_STORE_NAME).delete(CUSTOM_BG_KEY);
        tx.oncomplete = () => resolve();
        tx.onerror = () => reject(tx.error ?? new Error('No se pudo borrar el fondo.'));
      });
    } finally {
      db.close();
    }
  } catch {
    // Silencioso si no existe IndexedDB
  }
}

export function formatBytesCompact(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}
