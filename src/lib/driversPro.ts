export const CONTROLADORES_TRANSPARENCY_NOTICE =
  'Blue Codet identifica dispositivos, crea controladores de usuario para teclados en Linux, prueba equipos HID compatibles y guía la instalación de controladores oficiales. Tú revisas y autorizas cada cambio. Algunas funciones dependen de lo que permita cada sistema.';

export interface OperatingSystemGuide {
  versiones: ReadonlyArray<string>;
  metodo: string;
  comando: string;
}

const APT_UPDATE = 'sudo apt update && sudo apt full-upgrade';
const MOVIL_GUIDE =
  'Ajustes > Sistema o General > Actualización. Conecta por USB/OTG o Bluetooth y elige el idioma del teclado físico.';
const TV_GUIDE =
  'Actualiza el televisor desde Ajustes. Prueba USB o Bluetooth; la compatibilidad depende del modelo.';

export const OPERATING_SYSTEMS: Readonly<Record<string, OperatingSystemGuide>> = {
  Windows: {
    versiones: ['10', '11 24H2', '11 25H2'],
    metodo: 'Windows Update y web del fabricante',
    comando: "pnputil /scan-devices\nGet-PnpDevice -PresentOnly | Where-Object Status -ne 'OK'",
  },
  Ubuntu: {
    versiones: ['22.04', '24.04', '26.04'],
    metodo: 'Controladores oficiales',
    comando: `${APT_UPDATE}\nsudo ubuntu-drivers install`,
  },
  'Linux Mint': {
    versiones: ['21', '22'],
    metodo: 'Gestor de controladores',
    comando: APT_UPDATE,
  },
  Debian: {
    versiones: ['12', '13'],
    metodo: 'Repositorios oficiales',
    comando: APT_UPDATE,
  },
  Fedora: {
    versiones: ['43', '44'],
    metodo: 'DNF y firmware',
    comando: 'sudo dnf upgrade --refresh\nsudo fwupdmgr get-updates',
  },
  Arch: {
    versiones: ['rolling'],
    metodo: 'Pacman',
    comando: 'sudo pacman -Syu linux-firmware',
  },
  macOS: {
    versiones: ['14', '15', '26'],
    metodo: 'Actualización de software',
    comando: 'ioreg -p IOUSB -l -w0\nsoftwareupdate -l',
  },
  ChromeOS: {
    versiones: ['actual'],
    metodo: 'Actualización del sistema',
    comando: MOVIL_GUIDE,
  },
  Android: {
    versiones: ['13', '14', '15', '16'],
    metodo: 'USB/OTG o Bluetooth',
    comando: MOVIL_GUIDE,
  },
  'iOS / iPadOS': {
    versiones: ['18', '26'],
    metodo: 'Accesorios compatibles',
    comando: MOVIL_GUIDE,
  },
  'Android TV / Google TV': {
    versiones: ['12', '14'],
    metodo: 'USB o Bluetooth',
    comando: TV_GUIDE,
  },
  'Samsung Tizen': {
    versiones: ['según modelo'],
    metodo: 'USB o Bluetooth',
    comando: TV_GUIDE,
  },
  'LG webOS': {
    versiones: ['según modelo'],
    metodo: 'USB o Bluetooth',
    comando: TV_GUIDE,
  },
};

export const OS_NAMES: ReadonlyArray<string> = Object.keys(OPERATING_SYSTEMS);
export const LINUX_OS_SET = new Set<string>(['Ubuntu', 'Linux Mint', 'Debian', 'Fedora', 'Arch']);

const VID_PID_REGEX = /^([0-9a-f]{4}):([0-9a-f]{4})$/i;
const KEY_MAPPING_REGEX = /^(KEY_[A-Z0-9_]+)\s*=\s*(KEY_[A-Z0-9_]+)$/;

export interface KeyMappingPair {
  from: string;
  to: string;
}

export function parseVidPid(input: string): {vid: string; pid: string} | null {
  const match = input.trim().match(VID_PID_REGEX);
  if (!match) return null;
  return {vid: match[1].toLowerCase(), pid: match[2].toLowerCase()};
}

/** Valida estrictamente cada línea KEY_ORIGEN=KEY_DESTINO (anti-inyección) */
export function parseKeyMappings(raw: string): {
  valid: KeyMappingPair[];
  ignoredLines: number;
} {
  const valid: KeyMappingPair[] = [];
  let ignoredLines = 0;
  for (const line of raw.split(/\r?\n/)) {
    const clean = line.trim();
    if (!clean || clean.startsWith('#')) continue;
    const match = clean.match(KEY_MAPPING_REGEX);
    if (match) {
      valid.push({from: match[1], to: match[2]});
    } else {
      ignoredLines += 1;
    }
  }
  return {valid, ignoredLines};
}

export function buildPythonKeyboardDriver(
  vid: string,
  pid: string,
  mappingText: string,
): {code: string; pairCount: number; ignoredLines: number} {
  const parsedId = parseVidPid(`${vid}:${pid}`);
  if (!parsedId) {
    throw new Error('El identificador debe tener el formato VID:PID (ej. 046d:c31c).');
  }
  const {valid, ignoredLines} = parseKeyMappings(mappingText);
  const mapLines =
    valid.length > 0
      ? valid.map((pair) => `    e.${pair.from}: e.${pair.to},`).join('\n')
      : '    # Agrega pares con formato KEY_ORIGEN=KEY_DESTINO';

  const code = `#!/usr/bin/env python3
# Controlador de usuario para un teclado en Linux. Requiere: python3-evdev
# Código fuente generado localmente por Blue Codet: revísalo antes de ejecutarlo.
# Ejecutar: sudo python3 driver.py
# Deshacer / detener: pulsa Ctrl+C (el teclado vuelve a su comportamiento normal al salir).
from evdev import InputDevice, UInput, list_devices, ecodes as e

MAPA = {
${mapLines}
}

dispositivo = None
for ruta in list_devices():
    d = InputDevice(ruta)
    if (d.info.vendor, d.info.product) == (0x${parsedId.vid}, 0x${parsedId.pid}) \\
            and e.KEY_A in d.capabilities().get(e.EV_KEY, []):
        dispositivo = d
        break

if dispositivo is None:
    raise SystemExit("Teclado ${parsedId.vid}:${parsedId.pid} no encontrado")

with UInput(name="BlueCodet teclado") as salida, dispositivo.grab_context():
    for ev in dispositivo.read_loop():
        if ev.type == e.EV_KEY:
            salida.write(e.EV_KEY, MAPA.get(ev.code, ev.code), ev.value)
            salida.syn()
`;

  return {code, pairCount: valid.length, ignoredLines};
}

export function getOsFlowSteps(osName: string): {
  steps: ReadonlyArray<string>;
  details: ReadonlyArray<string>;
  isLinux: boolean;
} {
  const info = OPERATING_SYSTEMS[osName] ?? OPERATING_SYSTEMS.Ubuntu;
  const isLinux = LINUX_OS_SET.has(osName);
  return {
    isLinux,
    steps: [
      'Conectar',
      'Identificar',
      info.metodo,
      isLinux ? '¿Falla? Crear driver' : '¿Falla? Revisar soporte',
      'Probar',
    ],
    details: [
      'Conecta el equipo por cable y prueba otro puerto USB (o activa el emparejamiento Bluetooth).',
      'Usa la pestaña «Identificar» más abajo y anota el ID exacto en formato vid:pid.',
      info.comando,
      isLinux
        ? 'Genera y revisa el controlador de usuario Python (driver.py) justo aquí abajo.'
        : 'Consulta en el sitio oficial del fabricante si tu versión exacta del sistema es compatible.',
      'Escribe en un editor de texto o pulsa teclas para confirmar. Si algo empeora, pulsa Ctrl+C o deshaz el cambio.',
    ],
  };
}
