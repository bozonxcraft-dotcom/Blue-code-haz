import {getLocalItem, removeLocalItem, setLocalItem} from './localDb';

export const USB_IDS_URL = 'https://raw.githubusercontent.com/usbids/usbids/master/usb.ids';
export const USB_IDS_STORAGE_KEY = 'navaja-usbids';
export const USB_IDS_META_KEY = 'navaja-usbids-meta';

const IDB_NAME = 'bluecodet-drivers';
const IDB_STORE = 'usbids';
const IDB_KEY = 'db';
const FETCH_TIMEOUT_MS = 8000;
const MAX_USB_IDS_BYTES = 10 * 1024 * 1024;

export interface UsbIdsMeta {
  source: 'online' | 'manual' | 'builtin';
  updatedAt: string;
  sizeBytes: number;
  vendorCount: number;
  productCount: number;
}

export interface UsbIdsIndex {
  vendors: Map<string, string>;
  products: Map<string, string>; // key: `${vid}:${pid}`
  vendorCount: number;
  productCount: number;
}

export interface DetectedUsbDevice {
  vid: string;
  pid: string;
  rawName: string;
  bus?: string;
  device?: string;
  vendor: string;
  model: string;
  fromDatabase: boolean;
}

export type LinuxKeyboardLayout = 'latam' | 'es' | 'us' | 'br' | 'pt' | 'fr' | 'de' | 'gb' | 'it';

export interface KeyboardLayoutOption {
  code: LinuxKeyboardLayout;
  label: string;
}

export const LINUX_LAYOUT_OPTIONS: ReadonlyArray<KeyboardLayoutOption> = [
  {code: 'latam', label: 'Español latinoamericano (latam)'},
  {code: 'es', label: 'Español de España (es)'},
  {code: 'us', label: 'Inglés EE. UU. (us)'},
  {code: 'br', label: 'Portugués Brasil (br)'},
  {code: 'pt', label: 'Portugués Portugal (pt)'},
  {code: 'fr', label: 'Francés (fr)'},
  {code: 'de', label: 'Alemán (de)'},
  {code: 'gb', label: 'Inglés Reino Unido (gb)'},
  {code: 'it', label: 'Italiano (it)'},
];

const ALLOWED_LAYOUTS = new Set<string>(LINUX_LAYOUT_OPTIONS.map((o) => o.code));
const HEX4_REGEX = /^[0-9a-f]{4}$/i;
const LSUSB_LINE_REGEX =
  /(?:Bus\s+(\d+)\s+Device\s+(\d+):\s+)?ID\s+([0-9a-f]{4}):([0-9a-f]{4})(?:\s+(.+))?/gi;

export interface GeneratedDriverScript {
  id: string;
  title: string;
  filename: string;
  summary: string;
  undo: string;
  safetyNote: string;
  code: string;
}

export const SAMPLE_LSUSB_OUTPUT = `Bus 001 Device 002: ID 046d:c52b Logitech, Inc. Unifying Receiver
Bus 001 Device 003: ID 05ac:024f Apple, Inc. Aluminium Keyboard (ANSI)
Bus 001 Device 004: ID 045e:07f8 Microsoft Corp. Wired Keyboard 600
Bus 001 Device 005: ID 3434:0121 Keychron Q2
Bus 002 Device 001: ID 1d6b:0003 Linux Foundation 3.0 root hub`;

/** Base integrada mínima (funciona 100% sin internet antes de bajar usb.ids) */
const BUILTIN_USB_IDS = `045e  Microsoft Corp.
\t07a5  Wireless Receiver 1461C
\t07b2  2.4GHz Transceiver v8.0
\t07f8  Wired Keyboard 600
\t028e  Xbox360 Controller
046d  Logitech, Inc.
\tc077  M105 Optical Mouse
\tc31c  Keyboard K120
\tc52b  Unifying Receiver
\tc534  Unifying Receiver (Nano)
\tc53f  USB Receiver (Lightspeed)
\tc548  Logi Bolt Receiver
04f2  Chicony Electronics Co., Ltd
05ac  Apple, Inc.
\t024f  Aluminium Keyboard (ANSI)
\t0250  Aluminium Keyboard (ISO)
\t0267  Magic Keyboard
054c  Sony Corp.
\t09cc  DualShock 4 Wireless Controller
\t0ce6  DualSense wireless controller
057e  Nintendo Co., Ltd
\t2009  Switch Pro Controller
0b05  ASUSTek Computer, Inc.
0bda  Realtek Semiconductor Corp.
0cf3  Qualcomm Atheros Communications
0e8d  MediaTek Inc.
1038  SteelSeries ApS
1532  Razer USA, Ltd
\t0084  DeathAdder V2
\t022a  Cynosa Chroma Keyboard
17ef  Lenovo
1b1c  Corsair
1d6b  Linux Foundation
\t0002  2.0 root hub
\t0003  3.0 root hub
2357  TP-Link
258a  Sino Wealth Electronic Ltd. (Keyboards)
25a7  Areson Technology Corp (2.4G Wireless)
2dc8  8BitDo
\t3106  Ultimate Wireless Controller
3434  Keychron
\t0121  Keychron Q2
413c  Dell Computer Corp.
\t2113  KB216 Wired Keyboard
8087  Intel Corp.
`;

/** Convierte texto usb.ids en un índice Map O(n) para búsquedas O(1) */
export function buildUsbIdsIndex(raw: string): UsbIdsIndex {
  const vendors = new Map<string, string>();
  const products = new Map<string, string>();
  if (!raw) return {vendors, products, vendorCount: 0, productCount: 0};

  let currentVendor = '';
  let start = 0;
  const len = raw.length;

  while (start < len) {
    let end = raw.indexOf('\n', start);
    if (end === -1) end = len;
    let lineEnd = end;
    if (lineEnd > start && raw.charCodeAt(lineEnd - 1) === 13) lineEnd -= 1;

    if (lineEnd > start) {
      const c0 = raw.charCodeAt(start);
      // Comentarios (#) y fin de sección USB (C XX)
      if (c0 === 35) {
        start = end + 1;
        continue;
      }
      if (c0 === 67 && lineEnd > start + 1 && raw.charCodeAt(start + 1) === 32) {
        break;
      }

      // Producto: empieza con una sola tabulación (\t) seguido de 4 hex + espacio
      if (c0 === 9 && currentVendor) {
        if (
          lineEnd - start >= 7 &&
          raw.charCodeAt(start + 1) !== 9 &&
          isHexCode(raw.charCodeAt(start + 1)) &&
          isHexCode(raw.charCodeAt(start + 2)) &&
          isHexCode(raw.charCodeAt(start + 3)) &&
          isHexCode(raw.charCodeAt(start + 4))
        ) {
          const pid = raw.slice(start + 1, start + 5).toLowerCase();
          const name = raw.slice(start + 5, lineEnd).trim();
          if (name) products.set(`${currentVendor}:${pid}`, name);
        }
      } else if (
        lineEnd - start >= 6 &&
        isHexCode(raw.charCodeAt(start)) &&
        isHexCode(raw.charCodeAt(start + 1)) &&
        isHexCode(raw.charCodeAt(start + 2)) &&
        isHexCode(raw.charCodeAt(start + 3)) &&
        raw.charCodeAt(start + 4) === 32
      ) {
        const vid = raw.slice(start, start + 4).toLowerCase();
        const name = raw.slice(start + 5, lineEnd).trim();
        currentVendor = vid;
        if (name) vendors.set(vid, name);
      }
    }
    start = end + 1;
  }

  return {
    vendors,
    products,
    vendorCount: vendors.size,
    productCount: products.size,
  };
}

function isHexCode(c: number): boolean {
  return (c >= 48 && c <= 57) || (c >= 65 && c <= 70) || (c >= 97 && c <= 102);
}

const BUILTIN_INDEX = buildUsbIdsIndex(BUILTIN_USB_IDS);

export function lookupUsbDevice(
  index: UsbIdsIndex,
  vid: string,
  pid: string,
): {vendor: string; model: string; fromDatabase: boolean} {
  const v = vid.toLowerCase();
  const p = pid.toLowerCase();
  const vendor = index.vendors.get(v) || BUILTIN_INDEX.vendors.get(v) || '';
  const model = index.products.get(`${v}:${p}`) || BUILTIN_INDEX.products.get(`${v}:${p}`) || '';
  return {
    vendor,
    model,
    fromDatabase: Boolean(vendor || model),
  };
}

/** Extrae equipos USB de la salida de lsusb y resuelve fabricante y modelo en O(1) */
export function parseLsusbOutput(lsusbText: string, index: UsbIdsIndex): DetectedUsbDevice[] {
  if (!lsusbText.trim()) return [];
  const results: DetectedUsbDevice[] = [];
  LSUSB_LINE_REGEX.lastIndex = 0;
  let match: RegExpExecArray | null;

  while ((match = LSUSB_LINE_REGEX.exec(lsusbText)) !== null) {
    const bus = match[1] || undefined;
    const device = match[2] || undefined;
    const vid = match[3].toLowerCase();
    const pid = match[4].toLowerCase();
    const rawName = (match[5] || '').trim();
    const found = lookupUsbDevice(index, vid, pid);
    results.push({
      vid,
      pid,
      rawName,
      bus,
      device,
      vendor: found.vendor,
      model: found.model,
      fromDatabase: found.fromDatabase,
    });
  }
  return results;
}

export function buildDiagnosticScript(): GeneratedDriverScript {
  return {
    id: 'diagnostico',
    title: 'Diagnóstico seguro (solo lectura)',
    filename: 'navaja-diagnostico.sh',
    summary: 'Muestra la versión del kernel, los dispositivos USB conectados, entradas detectadas y los últimos mensajes del sistema.',
    undo: 'No requiere deshacer nada: este script únicamente lee información y no modifica ningún archivo.',
    safetyNote: 'Solo usa comandos de lectura. Puedes revisar cada línea antes de ejecutarlo en tu terminal.',
    code: `#!/bin/sh
# Solo lee información, no cambia ningún archivo ni instala nada.
echo "=== Kernel ==="
uname -r
echo "=== Dispositivos USB (lsusb) ==="
lsusb
echo "=== Entradas detectadas ==="
cat /proc/bus/input/devices
echo "=== Últimos 30 avisos del sistema ==="
dmesg | tail -n 30 2>/dev/null || journalctl -k -n 30 --no-pager
`,
  };
}

export function buildLayoutScript(layout: LinuxKeyboardLayout): GeneratedDriverScript {
  const safeLayout = ALLOWED_LAYOUTS.has(layout) ? layout : 'latam';
  const label = LINUX_LAYOUT_OPTIONS.find((o) => o.code === safeLayout)?.label ?? safeLayout;
  return {
    id: `layout-${safeLayout}`,
    title: `Distribución de teclado: ${label}`,
    filename: `navaja-teclado-${safeLayout}.sh`,
    summary: `Cambia la distribución del teclado a "${safeLayout}" en la sesión actual (X11) e incluye la guía para Wayland y cambio permanente.`,
    undo: 'Ejecuta "setxkbmap <tu_idioma_anterior>" (por ejemplo: setxkbmap us) o reinicia sesión en X11.',
    safetyNote: 'No modifica el kernel ni requiere descargar archivos. En Wayland cámbialo en Ajustes → Teclado.',
    code: `#!/bin/sh
# Cambia la distribución en esta sesión (X11).
# En Wayland (GNOME/KDE): ve a Ajustes > Teclado > Fuentes de entrada.
# Opcional permanente con systemd: sudo localectl set-x11-keymap ${safeLayout}
# Deshacer en esta sesión: setxkbmap us (o tu distribución anterior).
# Deshacer permanente: sudo localectl set-x11-keymap <anterior>
setxkbmap ${safeLayout}
`,
  };
}

export function buildFnKeysScript(): GeneratedDriverScript {
  return {
    id: 'fn-keys',
    title: 'Arreglar teclas de función F1–F12 (hid_apple)',
    filename: 'navaja-teclas-fn.sh',
    summary: 'Hace que F1–F12 funcionen directamente sin mantener pulsada Fn en teclados que usan hid_apple (Apple y compatibles).',
    undo: 'Ejecuta: sudo rm -f /etc/modprobe.d/navaja-apple.conf y reinicia el computador.',
    safetyNote: 'Solo escribe una opción estándar de configuración de hid_apple; no crea ni instala módulos de kernel.',
    code: `#!/bin/sh
# Para teclados que usan hid_apple (Apple y algunos mecánicos compatibles).
# fnmode=2: F1-F12 actúan como teclas de función directas (Fn + F = multimedia).
# Revisa antes con: lsmod | grep hid_apple
echo 'options hid_apple fnmode=2' | sudo tee /etc/modprobe.d/navaja-apple.conf
if [ -w /sys/module/hid_apple/parameters/fnmode ]; then
  echo 2 | sudo tee /sys/module/hid_apple/parameters/fnmode
fi
# Deshacer:
# sudo rm -f /etc/modprobe.d/navaja-apple.conf
# y reinicia el equipo.
`,
  };
}

export function buildCapsToCtrlScript(vid: string, pid: string): GeneratedDriverScript {
  if (!HEX4_REGEX.test(vid) || !HEX4_REGEX.test(pid)) {
    throw new Error('Los identificadores VID y PID deben tener exactamente 4 dígitos hexadecimales.');
  }
  const safeVid = vid.toLowerCase();
  const safePid = pid.toLowerCase();
  const upperVid = safeVid.toUpperCase();
  const upperPid = safePid.toUpperCase();
  const ruleFile = `/etc/udev/hwdb.d/90-navaja-${safeVid}-${safePid}.hwdb`;

  return {
    id: `caps-${safeVid}-${safePid}`,
    title: `Bloq Mayús → Ctrl (${safeVid}:${safePid})`,
    filename: `navaja-bloq-ctrl-${safeVid}-${safePid}.sh`,
    summary: `Crea una regla local udev hwdb para que Bloq Mayús funcione como Ctrl izquierdo únicamente en el teclado USB ${safeVid}:${safePid}.`,
    undo: `Ejecuta: sudo rm -f ${ruleFile} && sudo systemd-hwdb update && sudo udevadm trigger --subsystem-match=input (o reinicia).`,
    safetyNote: 'Afecta solo a ese VID:PID específico; otros teclados no cambian. No instala ejecutables ni toca el kernel.',
    code: `#!/bin/sh
# Bloq Mayús funciona como Ctrl izquierdo solo en el teclado USB ${safeVid}:${safePid}.
printf 'evdev:input:b0003v${upperVid}p${upperPid}*\\n KEYBOARD_KEY_70039=leftctrl\\n' | sudo tee ${ruleFile}
sudo systemd-hwdb update
sudo udevadm trigger --subsystem-match=input
# Deshacer:
# sudo rm -f ${ruleFile}
# sudo systemd-hwdb update
# sudo udevadm trigger --subsystem-match=input
# (o reinicia el equipo)
`,
  };
}

export function buildSwapAltSuperScript(vid: string, pid: string): GeneratedDriverScript {
  if (!HEX4_REGEX.test(vid) || !HEX4_REGEX.test(pid)) {
    throw new Error('Los identificadores VID y PID deben tener exactamente 4 dígitos hexadecimales.');
  }
  const safeVid = vid.toLowerCase();
  const safePid = pid.toLowerCase();
  const upperVid = safeVid.toUpperCase();
  const upperPid = safePid.toUpperCase();
  const ruleFile = `/etc/udev/hwdb.d/91-navaja-alt-super-${safeVid}-${safePid}.hwdb`;

  return {
    id: `altsuper-${safeVid}-${safePid}`,
    title: `Intercambiar Alt ↔ Super (${safeVid}:${safePid})`,
    filename: `navaja-alt-super-${safeVid}-${safePid}.sh`,
    summary: `Útil cuando conectas un teclado de Mac en Linux (o viceversa) y quieres invertir Alt y Super/Cmd solo en ${safeVid}:${safePid}.`,
    undo: `Ejecuta: sudo rm -f ${ruleFile} && sudo systemd-hwdb update && sudo udevadm trigger --subsystem-match=input.`,
    safetyNote: 'Regla hwdb reversible y limitada únicamente al dispositivo indicado.',
    code: `#!/bin/sh
# Intercambia Alt izquierdo (700e2) y Super/Cmd izquierdo (700e3) solo en ${safeVid}:${safePid}.
printf 'evdev:input:b0003v${upperVid}p${upperPid}*\\n KEYBOARD_KEY_700e2=leftmeta\\n KEYBOARD_KEY_700e3=leftalt\\n' | sudo tee ${ruleFile}
sudo systemd-hwdb update
sudo udevadm trigger --subsystem-match=input
# Deshacer:
# sudo rm -f ${ruleFile}
# sudo systemd-hwdb update
# sudo udevadm trigger --subsystem-match=input
`,
  };
}

export function buildKeydConfigSample(): GeneratedDriverScript {
  return {
    id: 'keyd-sample',
    title: 'Plantilla opcional para keyd (/etc/keyd/default.conf)',
    filename: 'navaja-keyd-default.conf',
    summary: 'Ejemplo de configuración para reasignación avanzada en Linux (Funciona tanto en X11 como en Wayland si ya tienes keyd instalado).',
    undo: 'Borra tu bloque o archivo en /etc/keyd/ y ejecuta "sudo keyd reload" (o desactiva el servicio keyd).',
    safetyNote: 'Blue Codet NO instala ni descarga keyd. Úsalo solo si ya lo instalaste desde el repositorio oficial de tu distribución.',
    code: `# Ejemplo para /etc/keyd/default.conf (NO se instala automáticamente)
# Requiere el paquete oficial rvaiya/keyd en tu Linux.
[ids]
*

[main]
# Pulsar rápido = Escape; mantener pulsado = Control
capslock = overload(control, esc)

# Deshacer:
# quita estas líneas y ejecuta: sudo keyd reload
`,
  };
}

/* ---------- Persistencia localStorage con respaldo IndexedDB ---------- */

function openDriversDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    if (typeof indexedDB === 'undefined') {
      reject(new Error('IndexedDB no disponible'));
      return;
    }
    const req = indexedDB.open(IDB_NAME, 1);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(IDB_STORE)) {
        db.createObjectStore(IDB_STORE);
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error ?? new Error('No se pudo abrir IndexedDB'));
  });
}

async function idbGetUsbIds(): Promise<string> {
  try {
    const db = await openDriversDb();
    return await new Promise<string>((resolve) => {
      const tx = db.transaction(IDB_STORE, 'readonly');
      const req = tx.objectStore(IDB_STORE).get(IDB_KEY);
      req.onsuccess = () => resolve(typeof req.result === 'string' ? req.result : '');
      req.onerror = () => resolve('');
    });
  } catch {
    return '';
  }
}

async function idbSetUsbIds(raw: string): Promise<boolean> {
  try {
    const db = await openDriversDb();
    return await new Promise<boolean>((resolve) => {
      const tx = db.transaction(IDB_STORE, 'readwrite');
      tx.objectStore(IDB_STORE).put(raw, IDB_KEY);
      tx.oncomplete = () => resolve(true);
      tx.onerror = () => resolve(false);
    });
  } catch {
    return false;
  }
}

async function idbDeleteUsbIds(): Promise<void> {
  try {
    const db = await openDriversDb();
    await new Promise<void>((resolve) => {
      const tx = db.transaction(IDB_STORE, 'readwrite');
      tx.objectStore(IDB_STORE).delete(IDB_KEY);
      tx.oncomplete = () => resolve();
      tx.onerror = () => resolve();
    });
  } catch {
    // Sin bloqueo
  }
}

export function readStoredUsbIdsSync(): {raw: string; meta: UsbIdsMeta} {
  let raw = '';
  try {
    raw = getLocalItem(USB_IDS_STORAGE_KEY) ?? '';
  } catch {
    raw = '';
  }

  let meta: UsbIdsMeta | null = null;
  try {
    const metaRaw = getLocalItem(USB_IDS_META_KEY);
    if (metaRaw) meta = JSON.parse(metaRaw) as UsbIdsMeta;
  } catch {
    meta = null;
  }

  if (!raw) {
    return {
      raw: BUILTIN_USB_IDS,
      meta: meta?.source === 'builtin' ? meta : {
        source: 'builtin',
        updatedAt: '',
        sizeBytes: BUILTIN_USB_IDS.length,
        vendorCount: BUILTIN_INDEX.vendorCount,
        productCount: BUILTIN_INDEX.productCount,
      },
    };
  }

  const idx = buildUsbIdsIndex(raw);
  return {
    raw,
    meta: meta ?? {
      source: 'manual',
      updatedAt: '',
      sizeBytes: raw.length,
      vendorCount: idx.vendorCount,
      productCount: idx.productCount,
    },
  };
}

export async function readStoredUsbIdsAsync(): Promise<{raw: string; meta: UsbIdsMeta} | null> {
  const fromIdb = await idbGetUsbIds();
  if (!fromIdb) return null;
  const idx = buildUsbIdsIndex(fromIdb);
  let meta: UsbIdsMeta | null = null;
  try {
    const metaRaw = getLocalItem(USB_IDS_META_KEY);
    if (metaRaw) meta = JSON.parse(metaRaw) as UsbIdsMeta;
  } catch {
    meta = null;
  }
  return {
    raw: fromIdb,
    meta: meta ?? {
      source: 'online',
      updatedAt: '',
      sizeBytes: fromIdb.length,
      vendorCount: idx.vendorCount,
      productCount: idx.productCount,
    },
  };
}

export async function saveUsbIds(
  raw: string,
  source: 'online' | 'manual',
): Promise<{meta: UsbIdsMeta; storage: 'localStorage' | 'indexedDB' | 'memory'}> {
  if (raw.length > MAX_USB_IDS_BYTES) {
    throw new Error('El archivo usb.ids supera el límite seguro de 10 MB.');
  }
  const index = buildUsbIdsIndex(raw);
  if (index.vendorCount === 0) {
    throw new Error('El archivo no parece ser una lista usb.ids válida.');
  }

  const meta: UsbIdsMeta = {
    source,
    updatedAt: new Date().toISOString(),
    sizeBytes: raw.length,
    vendorCount: index.vendorCount,
    productCount: index.productCount,
  };

  setLocalItem(USB_IDS_META_KEY, JSON.stringify(meta));

  // Guardar directamente en IndexedDB para no saturar los 5 MB de localStorage
  const idbOk = await idbSetUsbIds(raw);
  if (idbOk) {
    removeLocalItem(USB_IDS_STORAGE_KEY);
    return {meta, storage: 'indexedDB'};
  }

  const savedFallback = setLocalItem(USB_IDS_STORAGE_KEY, raw);
  return {meta, storage: savedFallback ? 'localStorage' : 'memory'};
}

export async function clearStoredUsbIds(): Promise<void> {
  removeLocalItem(USB_IDS_STORAGE_KEY);
  removeLocalItem(USB_IDS_META_KEY);
  await idbDeleteUsbIds();
}

export async function fetchUsbIdsOnline(): Promise<string> {
  const controller = new AbortController();
  const timer = window.setTimeout(() => controller.abort(), FETCH_TIMEOUT_MS);
  try {
    const res = await fetch(USB_IDS_URL, {signal: controller.signal, cache: 'no-store'});
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const text = await res.text();
    if (!text || text.length > MAX_USB_IDS_BYTES) {
      throw new Error('Respuesta inesperada de usb.ids');
    }
    return text;
  } finally {
    window.clearTimeout(timer);
  }
}

/* ---------- Guías sin conexión para otros dispositivos ---------- */

export type DevicePlatformId = 'windows' | 'android' | 'apple' | 'smarttv';

export interface PlatformGuide {
  id: DevicePlatformId;
  label: string;
  subtitle: string;
  connection: ReadonlyArray<string>;
  keyboardLanguage: ReadonlyArray<string>;
  updatesAndFixes: ReadonlyArray<string>;
  limits: ReadonlyArray<string>;
}

export const PLATFORM_GUIDES: ReadonlyArray<PlatformGuide> = [
  {
    id: 'windows',
    label: 'Windows 10 / 11',
    subtitle: 'PC y portátil',
    connection: [
      'USB o receptor 2.4 GHz: Windows lo detecta automáticamente en pocos segundos; si falla, prueba otro puerto USB (evita hubs sin energía).',
      'Bluetooth: Configuración → Bluetooth y dispositivos → Agregar dispositivo → activa el modo emparejamiento del teclado/ratón.',
      'En portátiles, las teclas F1–F12 suelen alternarse con Fn + Esc o desde la BIOS/UEFI (Action Keys / Fn Lock).',
    ],
    keyboardLanguage: [
      'Configuración → Hora e idioma → Idioma y región → Opciones del idioma → agrega «Español (Latinoamérica)» o «Español (España)».',
      'Atajo rápido para cambiar de idioma: Windows + Espacio (evita confundir @, ñ y signos).',
    ],
    updatesAndFixes: [
      'Administrador de dispositivos (Win + X): despliega «Teclados» o «Mouse», revisa si hay un triángulo amarillo y usa «Actualizar controlador».',
      'Ejecuta Windows Update → Opciones avanzadas → Actualizaciones opcionales si un receptor o mando necesita un controlador oficial.',
    ],
    limits: [
      'Una web no puede instalar archivos .inf/.exe ni tocar el Registro de Windows.',
      'Descarga siempre utilidades del fabricante únicamente desde su sitio oficial HTTPS.',
    ],
  },
  {
    id: 'android',
    label: 'Android',
    subtitle: 'Celular y tablet',
    connection: [
      'Con cable USB: necesitas un adaptador USB-C OTG (o Micro-USB OTG). Algunos teclados mecánicos con luces RGB piden demasiada energía; apaga las luces o usa un hub con corriente.',
      'Por Bluetooth: Ajustes → Dispositivos conectados → Vincular dispositivo nuevo.',
      'Ratón USB o Bluetooth: aparece un puntero automáticamente en pantalla; botón derecho suele actuar como Atrás.',
    ],
    keyboardLanguage: [
      'Ajustes → Sistema → Idiomas e introducción → Teclado físico → selecciona tu teclado y elige «Español (Latinoamérica)» o el diseño real.',
      'Si no aparece la «ñ», revisa la distribución física asignada al teclado externo (no solo el idioma del celular).',
    ],
    updatesAndFixes: [
      'Reinicia el celular si el adaptador OTG deja de responder y verifica que el modo OTG esté activo en Ajustes (en algunas marcas como Oppo/Realme/OnePlus se apaga solo tras 10 minutos).',
      'En Gboard o Samsung Keyboard, mantén actualizado el teclado desde la tienda oficial para evitar cortes de atajos.',
    ],
    limits: [
      'Android no permite instalar controladores de kernel ni scripts udev desde el usuario normal.',
      'La reasignación profunda de teclas depende de cada fabricante o apps oficiales del teclado.',
    ],
  },
  {
    id: 'apple',
    label: 'iPad / iPhone',
    subtitle: 'iOS y iPadOS',
    connection: [
      'Bluetooth: Ajustes → Bluetooth → selecciona tu teclado o ratón en modo emparejamiento.',
      'Por cable: en iPad con USB-C suele funcionar directo; con puerto Lightning muchos teclados piden el adaptador oficial con entrada de corriente extra.',
      'Para ratón/trackpad en iPhone: Ajustes → Accesibilidad → Tocar → AssistiveTouch (activar). En iPad funciona de forma nativa.',
    ],
    keyboardLanguage: [
      'Ajustes → General → Teclado → Teclado de hardware → elige el idioma/distribución correcta (por ejemplo «Español (Latinoamérica)»).',
      'Puedes cambiar entre distribuciones activas con Globo/Fn o Ctrl + Espacio.',
    ],
    updatesAndFixes: [
      'En Teclado de hardware → «Teclas modificadoras» puedes intercambiar Bloq Mayús, Control, Opción y Comando de forma oficial y sin apps extras.',
      'Si el Bluetooth se desconecta, pulsa «Olvidar este dispositivo», reinicia el iPad/iPhone y vuelve a emparejar.',
    ],
    limits: [
      'iOS y iPadOS no admiten controladores externos ni scripts de sistema.',
      'Algunos botones multimedia de teclados genéricos pueden no tener equivalente en pantalla táctil.',
    ],
  },
  {
    id: 'smarttv',
    label: 'Smart TV',
    subtitle: 'Android TV, Tizen, webOS, Roku',
    connection: [
      'USB con receptor 2.4 GHz (mini dongle): suele ser la opción más compatible en casi todos los televisores y se maneja bien junto al control remoto.',
      'Bluetooth: entra en Ajustes → Controles y accesorios / Dispositivos externos. Algunos modelos económicos solo aceptan Bluetooth para audio y no para teclados.',
      'Consejo de manejo en TV: usa cruceta (flechas) para mover el foco visible, Enter/OK para elegir y Atrás para volver.',
    ],
    keyboardLanguage: [
      'Ajustes → Sistema / General → Idioma y teclado → Teclado externo o físico → selecciona «Español (Latinoamérica)» o «Español».',
      'Algunas apps internas del TV (como YouTube o navegadores antiguos) usan su propio teclado en pantalla y pueden ignorar la distribución física.',
    ],
    updatesAndFixes: [
      'Si el teclado no responde tras encender el TV, desconecta el receptor USB 5 segundos y vuelve a conectarlo en otro puerto USB (no el marcado solo «Service»).',
      'Mantén actualizado el firmware del televisor desde Ajustes → Soporte → Actualización de software para mejorar compatibilidad HID.',
    ],
    limits: [
      'Los televisores inteligentes no permiten instalar drivers de terceros ni ejecutar scripts de Linux.',
      'Los botones de volumen/encendido de teclados externos a veces no funcionan y requieren el control remoto original.',
    ],
  },
];

export const OPTIONAL_REPOS: ReadonlyArray<{
  name: string;
  description: string;
}> = [
  {
    name: 'usbids/usbids',
    description: 'Lista pública de nombres de fabricantes y modelos USB (para identificar salidas de lsusb sin internet tras guardarla).',
  },
  {
    name: 'rvaiya/keyd',
    description: 'Herramienta opcional para reasignación avanzada de teclas en Linux (X11 y Wayland). Se instala solo desde el repositorio oficial de tu distribución.',
  },
];
