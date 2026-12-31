/**
 * Kernel y Estado Global de Blue Codet OS:
 * registro modular de apps, gestor de ventanas (zIndex, posición, tamaño, snap, minimizar/maximizar),
 * posiciones de iconos arrastrables, densidad y cola de notificaciones.
 */

import type {AppView} from '../components/AppHeader';
import type {CosmicToolIconId} from '../components/ToolCosmicIcon';
import {getLocalItem, setLocalItem} from './localDb';

export type OsWindowStateMode = 'normal' | 'minimized' | 'maximized' | 'split-left' | 'split-right';
export type OsDensity = 'comfortable' | 'compact';

export interface OsWindow {
  id: string;
  appId: AppView;
  title: string;
  position: {x: number; y: number};
  size: {w: number; h: number};
  focused: boolean;
  zIndex: number;
  state: OsWindowStateMode;
  customLayout?: boolean;
}

export interface OsNotification {
  id: string;
  title: string;
  body: string;
  time: string;
  read: boolean;
}

export interface OsAppMeta {
  appId: AppView;
  title: string;
  shortTitle: string;
  subtitle?: string;
  group: 'proteger' | 'crear' | 'aprender' | 'sistema';
  iconId?: CosmicToolIconId;
  cosmicPos?: string;
  defaultSize: {w: number; h: number};
  featured?: boolean;
  keywords: string;
  botTip: string;
}

export interface OsIconPosition {
  x: number;
  y: number;
}

export interface OsKernelSnapshot {
  windows: OsWindow[];
  nextZ: number;
  density: OsDensity;
  iconPositions: Record<string, OsIconPosition>;
}

const KERNEL_KEY = 'bluecodet:os-kernel:v3';

export const OS_APP_REGISTRY: ReadonlyArray<OsAppMeta> = [
  {
    appId: 'files',
    title: 'Mis Archivos',
    shortTitle: 'Mis Archivos',
    subtitle: '> Proyectos / Código',
    group: 'sistema',
    iconId: 'files',
    cosmicPos: '44% 62%',
    defaultSize: {w: 580, h: 490},
    featured: true,
    keywords: 'carpetas vfs zip rar 7z archivos',
    botTip: 'Usa el árbol VFS para crear carpetas y enviar archivos directo al Formateador.',
  },
  {
    appId: 'formatter',
    title: 'JSON Formatter',
    shortTitle: 'JSON Formatter',
    group: 'crear',
    iconId: 'formatter',
    cosmicPos: '68% 48%',
    defaultSize: {w: 590, h: 490},
    featured: true,
    keywords: 'json html css js ordenar minificar errores',
    botTip: 'Formatea JSON o código y guárdalo en el espacio virtual (VFS) desde la barra superior.',
  },
  {
    appId: 'learn',
    title: 'Aprende',
    shortTitle: 'Aprende',
    group: 'aprender',
    iconId: 'learn',
    cosmicPos: '62% 32%',
    defaultSize: {w: 720, h: 520},
    featured: true,
    keywords: 'guias retos repaso progreso',
    botTip: 'Completa el reto diario para subir tu nivel adaptativo.',
  },
  {
    appId: 'doctor',
    title: 'Doctor de Seguridad',
    shortTitle: 'Seguridad',
    group: 'proteger',
    iconId: 'doctor',
    cosmicPos: '52% 40%',
    defaultSize: {w: 720, h: 520},
    featured: true,
    keywords: 'seguridad malware api zip sombreros',
    botTip: 'Escanea tu código o paquetes ZIP de forma 100% offline.',
  },
  {
    appId: 'converter',
    title: 'Convertidor',
    shortTitle: 'Convertidor',
    group: 'crear',
    iconId: 'converter',
    cosmicPos: '24% 26%',
    defaultSize: {w: 680, h: 480},
    keywords: 'html css js unir separar',
    botTip: 'Une o separa HTML, CSS y JS sin salir de la ventana.',
  },
  {
    appId: 'qr',
    title: 'Generador QR',
    shortTitle: 'QR',
    group: 'crear',
    iconId: 'qr',
    cosmicPos: '46% 36%',
    defaultSize: {w: 560, h: 480},
    keywords: 'qr png enlace wifi',
    botTip: 'Crea códigos QR de texto, Wi-Fi o enlaces al instante.',
  },
  {
    appId: 'legal',
    title: 'Doctor Legal',
    shortTitle: 'Legal',
    group: 'proteger',
    iconId: 'legal',
    cosmicPos: '32% 58%',
    defaultSize: {w: 680, h: 500},
    keywords: 'ley 1581 privacidad paises',
    botTip: 'Revisa listas de privacidad y cumplimiento normativo.',
  },
  {
    appId: 'toolbox',
    title: 'Navaja Completa',
    shortTitle: 'Navaja',
    group: 'sistema',
    iconId: 'toolbox',
    cosmicPos: '78% 28%',
    defaultSize: {w: 680, h: 500},
    keywords: 'utilidades html texto notas controladores',
    botTip: 'Atajos de texto, notas y utilidades de sistema en un solo lugar.',
  },
  {
    appId: 'containment',
    title: 'Contención / Ayuda',
    shortTitle: 'Contención',
    group: 'proteger',
    iconId: 'containment',
    cosmicPos: '20% 66%',
    defaultSize: {w: 640, h: 480},
    keywords: 'emergencia calma checklist',
    botTip: 'Activa Modo Calma si necesitas pausar y asegurar tu respaldo.',
  },
  {
    appId: 'bolsa',
    title: 'Bolsa de Valores',
    shortTitle: 'Bolsa',
    group: 'aprender',
    iconId: 'bolsa',
    cosmicPos: '58% 44%',
    defaultSize: {w: 740, h: 520},
    keywords: 'acciones simulador proyeccion',
    botTip: 'Simula portafolios y proyecciones financieras offline.',
  },
  {
    appId: 'settings',
    title: 'Ajustes del Sistema',
    shortTitle: 'Ajustes',
    group: 'sistema',
    defaultSize: {w: 720, h: 520},
    keywords: 'tema fondo acento densidad mascota agente',
    botTip: 'Personaliza tema, fondo, fuente, densidad y mascota del sistema.',
  },
];

export const OS_APP_MAP = new Map<AppView, OsAppMeta>(
  OS_APP_REGISTRY.map((meta) => [meta.appId, meta]),
);

export function getAppMeta(appId: AppView): OsAppMeta {
  return (
    OS_APP_MAP.get(appId) ?? {
      appId,
      title: 'Blue Codet OS',
      shortTitle: 'App',
      group: 'sistema',
      defaultSize: {w: 640, h: 480},
      keywords: '',
      botTip: 'Listo para programar offline.',
    }
  );
}

export function loadOsKernel(): OsKernelSnapshot {
  try {
    const raw = getLocalItem(KERNEL_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<OsKernelSnapshot>;
      if (parsed && Array.isArray(parsed.windows)) {
        return {
          windows: parsed.windows,
          nextZ: typeof parsed.nextZ === 'number' ? parsed.nextZ : 10,
          density: parsed.density === 'compact' ? 'compact' : 'comfortable',
          iconPositions: parsed.iconPositions ?? {},
        };
      }
    }
  } catch {
    // ignore storage errors
  }
  return {
    windows: [],
    nextZ: 10,
    density: 'comfortable',
    iconPositions: {},
  };
}

export function saveOsKernel(snapshot: OsKernelSnapshot): void {
  try {
    setLocalItem(KERNEL_KEY, JSON.stringify(snapshot));
  } catch {
    // ignore quota errors
  }
}

export function openOsWindow(snapshot: OsKernelSnapshot, appId: AppView): OsKernelSnapshot {
  const existing = snapshot.windows.find((w) => w.appId === appId);
  const nextZ = snapshot.nextZ + 1;
  if (existing) {
    return {
      ...snapshot,
      nextZ,
      windows: snapshot.windows.map((w) =>
        w.id === existing.id
          ? {
              ...w,
              focused: true,
              zIndex: nextZ,
              state: w.state === 'minimized' ? 'normal' : w.state,
            }
          : {...w, focused: false},
      ),
    };
  }
  const meta = getAppMeta(appId);
  const offset = (snapshot.windows.length % 5) * 28;
  const newWin: OsWindow = {
    id: `win-${appId}`,
    appId,
    title: meta.title,
    position: {x: 24 + offset, y: 78 + offset},
    size: {...meta.defaultSize},
    focused: true,
    zIndex: nextZ,
    state: 'normal',
  };
  return {
    ...snapshot,
    nextZ,
    windows: [...snapshot.windows.map((w) => ({...w, focused: false})), newWin],
  };
}

export function focusOsWindow(snapshot: OsKernelSnapshot, windowId: string): OsKernelSnapshot {
  const nextZ = snapshot.nextZ + 1;
  return {
    ...snapshot,
    nextZ,
    windows: snapshot.windows.map((w) =>
      w.id === windowId ? {...w, focused: true, zIndex: nextZ, state: w.state === 'minimized' ? 'normal' : w.state} : {...w, focused: false},
    ),
  };
}

export function setOsWindowMode(
  snapshot: OsKernelSnapshot,
  windowId: string,
  state: OsWindowStateMode,
): OsKernelSnapshot {
  const nextZ = state === 'minimized' ? snapshot.nextZ : snapshot.nextZ + 1;
  return {
    ...snapshot,
    nextZ,
    windows: snapshot.windows.map((w) =>
      w.id === windowId
        ? {...w, state, focused: state !== 'minimized', zIndex: state === 'minimized' ? w.zIndex : nextZ}
        : state === 'minimized'
          ? w
          : {...w, focused: false},
    ),
  };
}

export function moveOsWindow(
  snapshot: OsKernelSnapshot,
  windowId: string,
  position: {x: number; y: number},
): OsKernelSnapshot {
  return {
    ...snapshot,
    windows: snapshot.windows.map((w) =>
      w.id === windowId
        ? {...w, position: {x: Math.max(0, Math.round(position.x)), y: Math.max(0, Math.round(position.y))}, customLayout: true}
        : w,
    ),
  };
}

export function resizeOsWindow(
  snapshot: OsKernelSnapshot,
  windowId: string,
  size: {w: number; h: number},
): OsKernelSnapshot {
  return {
    ...snapshot,
    windows: snapshot.windows.map((w) =>
      w.id === windowId
        ? {...w, size: {w: Math.max(360, Math.round(size.w)), h: Math.max(260, Math.round(size.h))}, customLayout: true}
        : w,
    ),
  };
}

export function closeOsWindow(snapshot: OsKernelSnapshot, windowId: string): OsKernelSnapshot {
  const remaining = snapshot.windows.filter((w) => w.id !== windowId);
  const top = [...remaining]
    .filter((w) => w.state !== 'minimized')
    .sort((a, b) => b.zIndex - a.zIndex)[0];
  return {
    ...snapshot,
    windows: remaining.map((w) => ({...w, focused: top ? w.id === top.id : false})),
  };
}

export function applyOsDensity(density: OsDensity): void {
  if (typeof document === 'undefined') return;
  document.documentElement.dataset.osDensity = density;
}

export function makeNotification(title: string, body: string): OsNotification {
  const time = new Date().toLocaleTimeString('es', {hour: '2-digit', minute: '2-digit', hour12: false});
  return {
    id: `n-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 5)}`,
    title,
    body,
    time,
    read: false,
  };
}
