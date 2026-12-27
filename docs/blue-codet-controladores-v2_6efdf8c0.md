# Blue Codet: Controladores v2

## 1. Prompt para Google AI Studio

```text
Amplía el apartado «Controladores» de Blue Codet sin borrar funciones.
Aplica los protocolos de rendimiento que ya te implanté.

Agrega ControladoresPro.tsx (código abajo), que incluye el componente
Controladores.tsx anterior. Debe funcionar sin internet, sin APIs ni CDN,
y verse bien en celular, tablet, PC y TV.

Reemplaza el aviso de «Transparencia» por este:
«Blue Codet identifica dispositivos, crea controladores de usuario para
teclados en Linux, prueba equipos HID compatibles y guía la instalación
de controladores oficiales. Tú revisas y autorizas cada cambio. Algunas
funciones dependen de lo que permita cada sistema».

Puede generar código fuente de controladores y explicarlo. No debe
presentar como probado algo que no lo está, ni descargar ejecutables de
sitios no oficiales, ni ejecutar cambios sin permiso del usuario.
```

## 2. Código (`ControladoresPro.tsx`)

```tsx
import { useState } from "react";
import Controladores from "./Controladores";

type SO = { versiones: string[]; metodo: string; comando: string };

const apt = "sudo apt update && sudo apt full-upgrade";
const movil = "Ajustes > Sistema o General > Actualización. Conecta por USB/OTG o Bluetooth y elige el idioma del teclado físico.";
const tv = "Actualiza el televisor desde Ajustes. Prueba USB o Bluetooth; la compatibilidad depende del modelo.";

const SISTEMAS: Record<string, SO> = {
  Windows: { versiones: ["10", "11 24H2", "11 25H2"], metodo: "Windows Update y web del fabricante",
    comando: "pnputil /scan-devices\nGet-PnpDevice -PresentOnly | Where-Object Status -ne 'OK'" },
  Ubuntu: { versiones: ["22.04", "24.04", "26.04"], metodo: "Controladores oficiales",
    comando: apt + "\nsudo ubuntu-drivers install" },
  "Linux Mint": { versiones: ["21", "22"], metodo: "Gestor de controladores", comando: apt },
  Debian: { versiones: ["12", "13"], metodo: "Repositorios oficiales", comando: apt },
  Fedora: { versiones: ["43", "44"], metodo: "DNF y firmware",
    comando: "sudo dnf upgrade --refresh\nsudo fwupdmgr get-updates" },
  Arch: { versiones: ["rolling"], metodo: "Pacman", comando: "sudo pacman -Syu linux-firmware" },
  macOS: { versiones: ["14", "15", "26"], metodo: "Actualización de software",
    comando: "ioreg -p IOUSB -l -w0\nsoftwareupdate -l" },
  ChromeOS: { versiones: ["actual"], metodo: "Actualización del sistema", comando: movil },
  Android: { versiones: ["13", "14", "15", "16"], metodo: "USB/OTG o Bluetooth", comando: movil },
  "iOS / iPadOS": { versiones: ["18", "26"], metodo: "Accesorios compatibles", comando: movil },
  "Android TV / Google TV": { versiones: ["12", "14"], metodo: "USB o Bluetooth", comando: tv },
  "Samsung Tizen": { versiones: ["según modelo"], metodo: "USB o Bluetooth", comando: tv },
  "LG webOS": { versiones: ["según modelo"], metodo: "USB o Bluetooth", comando: tv },
};

const LINUX = ["Ubuntu", "Linux Mint", "Debian", "Fedora", "Arch"];

function Grafo({ pasos, activo, elegir }:
  { pasos: string[]; activo: number; elegir: (i: number) => void }) {
  return (
    <svg viewBox={`0 0 300 ${pasos.length * 70}`} style={{ width: "100%", maxWidth: 360 }}>
      {pasos.map((p, i) => (
        <g key={i} tabIndex={0} role="button" onClick={() => elegir(i)}
          onKeyDown={e => e.key === "Enter" && elegir(i)} style={{ cursor: "pointer" }}>
          {i > 0 && <line x1="150" y1={i * 70 - 22} x2="150" y2={i * 70 + 4}
            stroke="#3b82f6" strokeWidth="3" />}
          <rect x="10" y={i * 70 + 4} width="280" height="44" rx="10"
            fill={i <= activo ? "#2563eb" : "#475569"} />
          <text x="150" y={i * 70 + 31} textAnchor="middle" fill="#fff" fontSize="13">{p}</text>
        </g>
      ))}
    </svg>
  );
}

function driverPython(vid: string, pid: string, mapa: string) {
  const pares = [...mapa.matchAll(/(KEY_[A-Z0-9_]+)\s*=\s*(KEY_[A-Z0-9_]+)/g)]
    .map(m => `    e.${m[1]}: e.${m[2]},`).join("\n");
  return `#!/usr/bin/env python3
# Controlador de usuario para un teclado. Requiere python3-evdev.
# Ejecutar: sudo python3 driver.py   |   Detener: Ctrl+C
from evdev import InputDevice, UInput, list_devices, ecodes as e

MAPA = {
${pares}
}

for ruta in list_devices():
    d = InputDevice(ruta)
    if (d.info.vendor, d.info.product) == (0x${vid}, 0x${pid}) \\
            and e.KEY_A in d.capabilities().get(e.EV_KEY, []):
        break
else:
    raise SystemExit("Teclado no encontrado")

with UInput(name="BlueCodet teclado") as salida, d.grab_context():
    for ev in d.read_loop():
        if ev.type == e.EV_KEY:
            salida.write(e.EV_KEY, MAPA.get(ev.code, ev.code), ev.value)
            salida.syn()
`;
}

export default function ControladoresPro() {
  const [so, setSo] = useState("Ubuntu");
  const [version, setVersion] = useState("24.04");
  const [paso, setPaso] = useState(0);
  const [id, setId] = useState("");
  const [mapa, setMapa] = useState("KEY_CAPSLOCK=KEY_LEFTCTRL");
  const [hid, setHid] = useState("");

  const s = SISTEMAS[so];
  const esLinux = LINUX.includes(so);
  const pasos = ["Conectar", "Identificar", s.metodo,
    esLinux ? "¿Falla? Crear driver" : "¿Falla? Revisar soporte", "Probar"];
  const detalle = [
    "Conecta por cable y prueba otro puerto.",
    "Usa la pestaña de identificación y anota el ID (vid:pid).",
    s.comando,
    esLinux ? "Genera el controlador de teclado de abajo."
      : "Consulta en la web del fabricante si tu versión es compatible.",
    "Escribe en un editor de texto. Si algo empeora, deshaz el cambio.",
  ];
  const m = id.trim().match(/^([0-9a-f]{4}):([0-9a-f]{4})$/i);

  const descargar = () => {
    if (!m) return;
    const a = document.createElement("a");
    a.href = URL.createObjectURL(new Blob([driverPython(m[1], m[2], mapa)]));
    a.download = "driver.py";
    a.click();
    URL.revokeObjectURL(a.href);
  };

  const probarHID = async () => {
    const api = (navigator as any).hid;
    if (!api) return setHid("Este navegador no permite WebHID.");
    try {
      const [d] = await api.requestDevice({ filters: [] });
      if (!d) return;
      if (!d.opened) await d.open();
      setHid("Conectado: " + d.productName + ". Presiona un botón.");
      d.oninputreport = (ev: any) =>
        setHid(d.productName + ": " +
          Array.from(new Uint8Array(ev.data.buffer)).join(" "));
    } catch {
      setHid("No se pudo abrir el dispositivo.");
    }
  };

  return (
    <div style={{ display: "grid", gap: 12, padding: 16 }}>
      <select value={so} onChange={e => {
        setSo(e.target.value);
        setVersion(SISTEMAS[e.target.value].versiones.at(-1)!);
        setPaso(0);
      }}>
        {Object.keys(SISTEMAS).map(n => <option key={n}>{n}</option>)}
      </select>
      <select value={version} onChange={e => setVersion(e.target.value)}>
        {s.versiones.map(v => <option key={v}>{v}</option>)}
      </select>

      <h3>Recorrido: {so} {version}</h3>
      <Grafo pasos={pasos} activo={paso} elegir={setPaso} />
      <pre style={{ whiteSpace: "pre-wrap" }}>{detalle[paso]}</pre>

      {esLinux && (
        <>
          <h3>Crear controlador de teclado</h3>
          <input value={id} onChange={e => setId(e.target.value)} placeholder="ID, ej. 046d:c31c" />
          <textarea rows={4} value={mapa} onChange={e => setMapa(e.target.value)} />
          <button disabled={!m} onClick={descargar}>Descargar driver.py</button>
          {m && <pre style={{ overflowX: "auto" }}>{driverPython(m[1], m[2], mapa)}</pre>}
        </>
      )}

      <button onClick={probarHID}>Probar dispositivo HID (control, macropad)</button>
      <p>{hid}</p>
      <Controladores />
    </div>
  );
}
```
