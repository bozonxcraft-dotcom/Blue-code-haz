# Blue Codet: paquete completo

## Instrucciones para Google AI Studio (prioridad sobre cualquier comentario del código)

Convierte Blue Codet completo en un micro sistema operativo web: él es el escritorio, con inicio de sesión, ventanas, barra de tareas, ajustes y explorador de archivos. No borres funciones existentes. Aplica mis protocolos de rendimiento.

Integra los archivos de abajo como apps:
- Controladores: Controladores.tsx y ControladoresPro.tsx, con la pestaña «Cómo funciona» (conectores-animados.html).
- Rendimiento de archivos > Graficar: graficador-3d.html.
- Convertidor de código > Almanaque, y biblioteca «Lo que sabe mi agente»: bibliotecas.html. Sustituye las fichas de ejemplo por capacidades reales y envía contextoAgente() al agente en cada consulta.

Agrega Firebase (Firestore y Authentication con Google). Guarda los datos en usuarios/{uid}/elementos/{id}, incluidas las fichas del agente, con reglas para que cada usuario acceda solo a lo suyo. PWA, adaptado a móvil y TV. Las herramientas deben funcionar sin internet; Firebase solo sincroniza cuando hay conexión.

Aviso de controladores: «Blue Codet identifica dispositivos, crea controladores de usuario para teclados en Linux, prueba equipos HID compatibles y guía la instalación de controladores oficiales. Tú revisas y autorizas cada cambio».

respaldo.js NO forma parte de la app web: es para ejecutarlo en mi PC.

## Controladores.tsx

```tsx
import { useState } from "react";

const URL_IDS = "https://raw.githubusercontent.com/usbids/usbids/master/usb.ids";
const CLAVE = "navaja-usbids";

function leer(): string {
  try { return localStorage.getItem(CLAVE) ?? ""; } catch { return ""; }
}

function buscar(db: string, vid: string, pid: string) {
  let fabricante = "", modelo = "", dentro = false;
  for (const l of db.split("\n")) {
    if (l.startsWith("C ")) break;
    if (/^[0-9a-f]{4} /.test(l)) {
      if (dentro) break;
      dentro = l.startsWith(vid);
      if (dentro) fabricante = l.slice(6);
    } else if (dentro && l.startsWith("\t" + pid)) {
      modelo = l.slice(7);
      break;
    }
  }
  return { fabricante, modelo };
}

const diagnostico = `#!/bin/sh
# Solo lee información, no cambia nada
uname -r
lsusb
cat /proc/bus/input/devices
sudo dmesg | tail -n 30
`;

function distribucion(idioma: string) {
  return `#!/bin/sh
# Cambia la distribución en esta sesión (X11).
# En Wayland: Ajustes > Teclado.
# Deshacer: ejecutar con tu distribución anterior.
setxkbmap ${idioma}
`;
}

const teclasF = `#!/bin/sh
# Para teclados que usan el módulo hid_apple (Apple y algunos compatibles)
echo 'options hid_apple fnmode=2' | sudo tee /etc/modprobe.d/navaja-apple.conf
echo 2 | sudo tee /sys/module/hid_apple/parameters/fnmode
# Deshacer: sudo rm /etc/modprobe.d/navaja-apple.conf y reiniciar
`;

function mayusACtrl(vid: string, pid: string) {
  return `#!/bin/sh
# Bloq Mayús funciona como Ctrl, solo en este teclado USB
printf 'evdev:input:b0003v${vid.toUpperCase()}p${pid.toUpperCase()}*\\n KEYBOARD_KEY_70039=leftctrl\\n' | sudo tee /etc/udev/hwdb.d/90-navaja.hwdb
sudo systemd-hwdb update
sudo udevadm trigger --subsystem-match=input
# Deshacer: borrar ese archivo, repetir "systemd-hwdb update" y reiniciar
`;
}

export default function Controladores() {
  const [db, setDb] = useState(leer);
  const [texto, setTexto] = useState("");
  const [idioma, setIdioma] = useState("latam");
  const [script, setScript] = useState("");
  const [aviso, setAviso] = useState("");

  const equipos = [...texto.matchAll(/ID ([0-9a-f]{4}):([0-9a-f]{4}) ?(.*)/gi)]
    .map(m => {
      const vid = m[1].toLowerCase(), pid = m[2].toLowerCase();
      return { vid, pid, nombre: m[3], ...buscar(db, vid, pid) };
    });

  const guardar = (t: string) => {
    setDb(t);
    try {
      localStorage.setItem(CLAVE, t);
      setAviso("Base guardada para usar sin internet.");
    } catch {
      setAviso("Base cargada, pero no se pudo guardar.");
    }
  };

  const actualizar = async () => {
    try {
      const r = await fetch(URL_IDS);
      if (!r.ok) throw new Error();
      guardar(await r.text());
    } catch {
      setAviso("Sin conexión. Puedes cargar el archivo usb.ids a mano.");
    }
  };

  const descargar = () => {
    const a = document.createElement("a");
    a.href = URL.createObjectURL(new Blob([script], { type: "text/x-sh" }));
    a.download = "navaja-teclado.sh";
    a.click();
    URL.revokeObjectURL(a.href);
  };

  return (
    <section style={{ display: "grid", gap: 12, padding: 16 }}>
      <h2>Controladores</h2>
      <button onClick={actualizar}>Actualizar base (opcional)</button>
      <label>
        Cargar usb.ids:{" "}
        <input type="file" onChange={async e => {
          const f = e.target.files?.[0];
          if (f) guardar(await f.text());
        }} />
      </label>
      <p>{aviso}</p>

      <button onClick={() => setScript(diagnostico)}>Script de diagnóstico</button>

      <textarea rows={5} value={texto} onChange={e => setTexto(e.target.value)}
        placeholder="Pega aquí el resultado de lsusb" />
      {equipos.map((d, i) => (
        <div key={i}>
          <b>{d.fabricante || "Fabricante desconocido"}</b>{" "}
          {d.modelo || d.nombre} ({d.vid}:{d.pid}){" "}
          <button onClick={() => setScript(mayusACtrl(d.vid, d.pid))}>
            Bloq Mayús → Ctrl
          </button>
        </div>
      ))}

      <select value={idioma} onChange={e => setIdioma(e.target.value)}>
        <option value="latam">Español latinoamericano</option>
        <option value="es">Español de España</option>
        <option value="us">Inglés (EE. UU.)</option>
      </select>
      <button onClick={() => setScript(distribucion(idioma))}>Corregir distribución</button>
      <button onClick={() => setScript(teclasF)}>Arreglar teclas F1–F12</button>

      {script && (
        <>
          <pre style={{ overflowX: "auto" }}>{script}</pre>
          <button onClick={descargar}>Descargar script</button>
        </>
      )}
    </section>
  );
}
```

## ControladoresPro.tsx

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

## graficador-3d.html

```html
<!doctype html>
<html lang="es">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Graficador 3D</title>
<style>
body{margin:0;padding:12px;background:#0b1220;color:#e2e8f0;font:16px system-ui,sans-serif;color-scheme:dark}
select,input{font:inherit;margin:4px 4px 4px 0;max-width:100%}
canvas{width:100%;height:65vh;touch-action:none;border:1px solid #334155;border-radius:10px}
</style>
</head>
<body>
<select id="modelo">
<option value="hiper">Hiperauto</option>
<option value="cuna">Deportivo cuña</option>
<option value="carrera">Auto de carreras</option>
<option value="cubo">Cubo</option>
<option value="piramide">Pirámide</option>
<option value="esfera">Esfera</option>
</select>
<select id="parte">
<option value="todo">Todo</option>
<option value="ruedas">Ruedas</option>
<option value="carroceria">Carrocería</option>
<option value="cabina">Cabina</option>
<option value="aleron">Alerón (carreras)</option>
</select>
<label>Zoom <input id="zoom" type="range" min="0.5" max="2.5" step="0.1" value="1"></label>
<label>Abrir .obj <input id="archivo" type="file" accept=".obj"></label>
<canvas id="c" tabindex="0"></canvas>
<p id="info"></p>
<script>
const $ = id => document.getElementById(id);
const c = $("c"), g = c.getContext("2d");
let lineas = [], giro = 0.7, incl = 0.3, archivo = "";

const linea = (a, b, p = "todo", d = false) => lineas.push({a, b, p, d});
const camino = (pts, p, d) => pts.slice(1).forEach((q, i) => linea(pts[i], q, p, d));
const circulo = (x, y, z, r, n) => Array.from({length: n + 1}, (_, i) => {
  const t = i / n * Math.PI * 2;
  return [x + r * Math.cos(t), y + r * Math.sin(t), z];
});

function superficie(perfil, ancho, p) {
  const zs = [-1, -0.5, 0, 0.5, 1].map(k => k * ancho);
  zs.forEach((z, i) => camino(perfil.map(q => [q[0], q[1], z]), p, i % 2 === 1));
  perfil.forEach((q, i) => {
    camino(zs.map(z => [q[0], q[1], z]), p);
    const s = perfil[i + 1];
    if (s) camino(zs.map(z => [(q[0] + s[0]) / 2, (q[1] + s[1]) / 2, z]), p, true);
  });
}

const AUTOS = {
  hiper: {w: .85, cuerpo: [[-2,.3],[-1.7,.55],[-.7,.7],[1.1,.75],[1.9,.65],[2,.3]],
    cabina: [[-.7,.7],[-.15,1.1],[.5,1.12],[1.1,.75]]},
  cuna: {w: .95, cuerpo: [[-2.1,.25],[-1,.5],[1,.72],[2,.7],[2,.3]],
    cabina: [[-.8,.55],[0,.95],[.5,.95],[1.2,.72]]},
  carrera: {w: .95, ala: true, cuerpo: [[-2,.25],[-1.9,.5],[-.8,.72],[1.4,.78],[1.9,.7],[2,.3]],
    cabina: [[-.8,.72],[-.25,1.2],[.7,1.2],[1.4,.78]]}
};

function auto(m) {
  superficie(m.cuerpo, m.w, "carroceria");
  superficie(m.cabina, m.w * .7, "cabina");
  for (const z of [-m.w, m.w]) {
    linea([m.cuerpo[0][0], .3, z], [2, .3, z], "carroceria");
    for (const x of [-1.3, 1.3]) {
      const fuera = z * 1.12;
      for (const zz of [z, fuera]) camino(circulo(x, .3, zz, .38, 28), "ruedas");
      camino(circulo(x, .3, fuera, .25, 28), "ruedas", true);
      circulo(x, .3, fuera, .25, 10).forEach(q => linea([x, .3, fuera], q, "ruedas", true));
      circulo(x, .3, z, .38, 14).forEach(q => linea(q, [q[0], q[1], fuera], "ruedas", true));
    }
  }
  if (m.ala) {
    for (const z of [-.6, .6]) linea([1.7, .75, z], [1.85, 1.15, z], "aleron");
    for (const x of [1.75, 2.1]) linea([x, 1.15, -1], [x, 1.15, 1], "aleron");
    for (const z of [-1, 0, 1]) linea([1.75, 1.15, z], [2.1, 1.15, z], "aleron");
  }
}

function objeto(tipo) {
  if (tipo === "esfera") {
    for (let i = 1; i < 10; i++) {
      const t = i / 10 * Math.PI;
      camino(circulo(0, 0, 0, 1.4 * Math.sin(t), 30)
        .map(([x, z]) => [x, 1.4 * Math.cos(t), z]), "todo");
    }
    for (let i = 0; i < 8; i++) {
      const a = i / 8 * Math.PI;
      camino(circulo(0, 0, 0, 1.4, 30)
        .map(([x, y]) => [x * Math.cos(a), y, x * Math.sin(a)]), "todo");
    }
    return;
  }
  const base = [[-1,-1,-1],[1,-1,-1],[1,-1,1],[-1,-1,1]];
  base.forEach((v, i) => {
    linea(v, base[(i + 1) % 4]);
    if (tipo === "cubo") {
      linea(v, [v[0], 1, v[2]]);
      linea([v[0], 1, v[2]], [base[(i + 1) % 4][0], 1, base[(i + 1) % 4][2]]);
    } else linea(v, [0, 1.2, 0]);
  });
}

function leerObj(texto) {
  const v = [];
  lineas = [];
  for (const l of texto.split("\n")) {
    const [t, ...r] = l.trim().split(/\s+/);
    if (t === "v") v.push(r.slice(0, 3).map(Number));
    if (t === "f" || t === "l") {
      const ids = r.map(s => { const n = parseInt(s); return v[n < 0 ? v.length + n : n - 1]; })
        .filter(Boolean);
      if (t === "f") ids.push(ids[0]);
      camino(ids, "todo");
    }
  }
  if (!v.length) return;
  const min = [0,1,2].map(i => v.reduce((m, p) => Math.min(m, p[i]), Infinity));
  const max = [0,1,2].map(i => v.reduce((m, p) => Math.max(m, p[i]), -Infinity));
  const k = 4 / (Math.max(...max.map((m, i) => m - min[i])) || 1);
  v.forEach(p => p.forEach((n, i) => p[i] = (n - (min[i] + max[i]) / 2) * k));
}

function proyectar([x, y, z]) {
  const x1 = x * Math.cos(giro) - z * Math.sin(giro);
  const z1 = x * Math.sin(giro) + z * Math.cos(giro);
  const y0 = y - (AUTOS[$("modelo").value] && !archivo ? .55 : 0);
  const y1 = y0 * Math.cos(incl) - z1 * Math.sin(incl);
  const z2 = y0 * Math.sin(incl) + z1 * Math.cos(incl);
  const s = 7 / (7 + z2), k = Math.min(c.width / 5, c.height / 3) * $("zoom").value;
  return [c.width / 2 + x1 * s * k, c.height / 2 - y1 * s * k, z2];
}

function dibujar() {
  const t0 = performance.now(), sel = $("parte").value;
  c.width = c.clientWidth; c.height = c.clientHeight;
  for (const {a, b, p, d} of lineas) {
    const activa = sel === "todo" || p === sel || p === "todo";
    if (d && (!activa || sel === "todo")) continue;
    const A = proyectar(a), B = proyectar(b);
    g.globalAlpha = Math.max(.25, Math.min(1, .7 - (A[2] + B[2]) / 8));
    g.strokeStyle = g.fillStyle = activa && sel !== "todo" ? "#facc15" : "#38bdf8";
    if (activa) {
      g.beginPath(); g.moveTo(A[0], A[1]); g.lineTo(B[0], B[1]); g.stroke();
    } else {
      for (let i = 0; i <= 3; i++)
        g.fillRect(A[0] + (B[0] - A[0]) * i / 3, A[1] + (B[1] - A[1]) * i / 3, 2, 2);
    }
  }
  $("info").textContent = (archivo || "Modelo interno") + " · " + lineas.length +
    " líneas · " + (performance.now() - t0).toFixed(1) + " ms";
}

function cargar() {
  archivo = ""; lineas = [];
  const m = $("modelo").value;
  AUTOS[m] ? auto(AUTOS[m]) : objeto(m);
  dibujar();
}

$("modelo").onchange = cargar;
$("parte").onchange = $("zoom").oninput = onresize = dibujar;
$("archivo").onchange = async e => {
  const f = e.target.files[0];
  if (!f) return;
  leerObj(await f.text());
  archivo = f.name + " (" + (f.size / 1024).toFixed(1) + " KB)";
  $("parte").value = "todo";
  dibujar();
};
c.onpointerdown = e => c.setPointerCapture(e.pointerId);
c.onpointermove = e => {
  if (!e.buttons) return;
  giro += e.movementX / 100; incl += e.movementY / 100; dibujar();
};
c.onkeydown = e => {
  const m = {ArrowLeft: [-.15, 0], ArrowRight: [.15, 0], ArrowUp: [0, -.15], ArrowDown: [0, .15]}[e.key];
  if (!m) return;
  e.preventDefault(); giro += m[0]; incl += m[1]; dibujar();
};
cargar();
</script>
</body>
</html>
```

## conectores-animados.html

```html
<!doctype html>
<html lang="es">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Conectores animados</title>
<style>
body{margin:0;padding:12px;background:#0b1220;color:#e2e8f0;font:16px system-ui,sans-serif;color-scheme:dark}
select,input,button{font:inherit;margin:4px 4px 4px 0}
canvas{width:100%;height:380px;border:1px solid #334155;border-radius:10px}
#mate{font-family:monospace;color:#facc15}
</style>
</head>
<body>
<select id="escena">
<option value="driver">Controlador de teclado</option>
<option value="wifi">Red Wi-Fi</option>
<option value="bt">Bluetooth</option>
<option value="em">Onda electromagnética</option>
<option value="radio">Radio AM y FM</option>
</select>
<button id="pausa">Pausa</button>
<label>Velocidad <input id="vel" type="range" min="0.1" max="2" step="0.1" value="0.7"></label>
<label id="ctl"><span id="nombre"></span> <input id="x" type="range"></label>
<canvas id="c"></canvas>
<p id="texto"></p>
<p id="mate"></p>
<script>
const $ = id => document.getElementById(id);
const c = $("c"), g = c.getContext("2d");
const C = 299792458, H = 380;
let W = 360, t = 0, antes = 0, activo = true;

const escribir = (s, x, y, color = "#e2e8f0") => {
  g.fillStyle = color; g.font = "13px system-ui"; g.textAlign = "center"; g.fillText(s, x, y);
};
const caja = (s, x, y, on, ancho = 190) => {
  g.fillStyle = on ? "#2563eb" : "#1e293b";
  g.fillRect(x - ancho / 2, y - 19, ancho, 38);
  escribir(s, x, y + 5);
};
const punto = (x, y, color, r = 6) => {
  g.fillStyle = color; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill();
};
const curva = (f, color, x0 = 10, x1 = W - 10) => {
  g.strokeStyle = color; g.lineWidth = 2; g.beginPath();
  for (let x = x0; x <= x1; x++) x === x0 ? g.moveTo(x, f(x)) : g.lineTo(x, f(x));
  g.stroke();
};

const ESCENAS = {
  driver: {
    texto: "Al pulsar A, el teclado responde a la consulta del equipo con un informe. El controlador lo traduce y el sistema aplica el idioma del teclado.",
    dibujar() {
      const pasos = ["1. Tecla A pulsada", "2. Informe USB: código 0x04", "3. Controlador usbhid (Linux)",
        "4. Evento KEY_A", "5. Distribución de teclado", "6. Aparece «a»"];
      const fase = t * .8 % pasos.length, i = Math.floor(fase);
      pasos.forEach((p, n) => caja(p, W / 2, 35 + n * 62, n === i, 260));
      if (i < 5) punto(W / 2, 54 + i * 62 + (fase - i) * 24, "#facc15");
      return "Informe de 8 bytes: 00 00 04 00 00 00 00 00";
    }
  },
  wifi: {
    texto: "El equipo escucha que el canal esté libre, envía una trama y el router confirma con un ACK. Más distancia o frecuencia significa más pérdida.",
    control: ["Distancia (m)", 1, 40, 8],
    dibujar(d) {
      const fase = t * .5 % 1, ida = fase < .7, x0 = 55, x1 = W - 55;
      for (let n = 0; n < 4; n++) {
        const r = (t * 50 + n * 40) % 160;
        g.strokeStyle = `rgba(56,189,248,${1 - r / 160})`;
        g.beginPath(); g.arc(x1, 180, r, 0, 7); g.stroke();
      }
      caja("Equipo", x0, 180, ida, 90); caja("Router", x1, 180, !ida, 90);
      const k = ida ? fase / .7 : 1 - (fase - .7) / .3;
      punto(x0 + (x1 - x0) * k, 180, ida ? "#facc15" : "#4ade80", 9);
      escribir(ida ? "Trama de datos →" : "← ACK (recibido)", W / 2, 260);
      const perdida = 20 * Math.log10(d) + 20 * Math.log10(2.4e9) - 147.55;
      return `Espacio libre, 2.4 GHz: 20·log10(d) + 20·log10(f) − 147.55 = ${perdida.toFixed(1)} dB`;
    }
  },
  bt: {
    texto: "Bluetooth clásico salta entre 79 canales, hasta 1600 veces por segundo, para esquivar interferencias. Aquí va mucho más lento y el orden de saltos es ilustrativo.",
    dibujar() {
      const salto = Math.floor(t * 4), canal = n => (n * 37 + 11) % 79;
      const px = k => 20 + k / 78 * (W - 40);
      for (let k = 0; k < 79; k++) { g.fillStyle = "#1e293b"; g.fillRect(px(k) - 1, 90, 2, 230); }
      for (let n = 0; n < 12 && salto - n >= 0; n++)
        punto(px(canal(salto - n)), 100 + n * 19, n ? "#38bdf8" : "#facc15", n ? 4 : 7);
      caja("Teclado", 60, 40, salto % 2 === 0, 90); caja("Equipo", W - 60, 40, salto % 2 === 1, 90);
      escribir("2402 MHz", 40, 345); escribir("2480 MHz", W - 40, 345);
      const k = canal(salto);
      return `Canal ${k}: f = 2402 + ${k} = ${2402 + k} MHz`;
    }
  },
  em: {
    texto: "El campo eléctrico E (azul) y el magnético B (rosa) oscilan en fase, perpendiculares entre sí y a la dirección de avance. B se dibuja inclinado para simular profundidad.",
    control: ["Frecuencia (GHz)", .5, 6, 2.4],
    dibujar(f) {
      const onda = x => Math.sin(x * f / 30 - t * 4);
      curva(x => 190, "#475569");
      curva(x => 190 - 90 * onda(x), "#38bdf8");
      g.strokeStyle = "#f472b6"; g.beginPath();
      for (let x = 10; x < W - 10; x++) {
        const b = 55 * onda(x);
        x === 10 ? g.moveTo(x + b, 190 + b * .7) : g.lineTo(x + b, 190 + b * .7);
      }
      g.stroke();
      for (let x = 20; x < W - 10; x += 18) {
        g.strokeStyle = "#38bdf866"; g.beginPath(); g.moveTo(x, 190); g.lineTo(x, 190 - 90 * onda(x)); g.stroke();
      }
      escribir("E", 25, 80, "#38bdf8"); escribir("B", 25, 300, "#f472b6"); escribir("avance →", W - 50, 350);
      return `λ = c / f = ${(C / (f * 1e9) * 100).toFixed(1)} cm`;
    }
  },
  radio: {
    texto: "En AM el mensaje cambia la altura de la onda portadora. En FM cambia su frecuencia. Las frecuencias del dibujo están reducidas para poder verlas.",
    control: ["Intensidad", 0, 1, .7],
    dibujar(m) {
      const msg = x => Math.sin(x / 35 - t * 3);
      escribir("Mensaje", W / 2, 25); curva(x => 65 - 28 * msg(x), "#facc15");
      escribir("AM", W / 2, 125);
      curva(x => 185 - 25 * (1 + m * msg(x)) * Math.sin(x / 4 - t * 12), "#38bdf8");
      escribir("FM", W / 2, 260);
      curva(x => 320 - 40 * Math.sin(x / 5 - t * 12 - m * 9 * Math.cos(x / 35 - t * 3)), "#4ade80");
      return `AM: (1 + ${m}·msg)·sin(ωt)    FM: sin(ωt + β·∫msg), intensidad ${m}`;
    }
  }
};

function preparar() {
  const e = ESCENAS[$("escena").value];
  $("texto").textContent = e.texto;
  $("ctl").hidden = !e.control;
  if (e.control) {
    const [n, min, max, v] = e.control;
    $("nombre").textContent = n;
    Object.assign($("x"), {min, max, step: (max - min) / 100, value: v});
  }
  t = 0;
}

function cuadro(ahora) {
  const dt = Math.min(.05, (ahora - antes) / 1000 || 0);
  antes = ahora;
  if (activo) t += dt * $("vel").value;
  const r = devicePixelRatio || 1;
  W = Math.round(c.clientWidth);
  if (c.width !== Math.round(W * r)) { c.width = Math.round(W * r); c.height = H * r; }
  g.setTransform(r, 0, 0, r, 0, 0);
  g.clearRect(0, 0, W, H);
  g.lineWidth = 2;
  const texto = ESCENAS[$("escena").value].dibujar(Number((+$("x").value).toFixed(2)));
  if ($("mate").textContent !== texto) $("mate").textContent = texto;
  requestAnimationFrame(cuadro);
}

$("escena").onchange = preparar;
$("pausa").onclick = () => { activo = !activo; $("pausa").textContent = activo ? "Pausa" : "Seguir"; };
preparar();
requestAnimationFrame(cuadro);
</script>
</body>
</html>
```

## bibliotecas.html

```html
<!doctype html>
<html lang="es">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Bibliotecas</title>
<style>
body{margin:0;padding:12px;background:#0b1220;color:#e2e8f0;font:16px system-ui,sans-serif;color-scheme:dark}
button,input,textarea,select{font:inherit;margin:4px 4px 4px 0;padding:6px;border-radius:8px}
input,textarea{box-sizing:border-box;width:100%}
article{border:1px solid #334155;border-radius:10px;padding:10px;margin:8px 0}
pre{overflow-x:auto;background:#020617;padding:10px;border-radius:8px;white-space:pre-wrap}
iframe{width:100%;height:120px;background:#fff;border:0;border-radius:8px}
</style>
</head>
<body>
<button id="bCod">Almanaque de códigos</button>
<button id="bSab">Lo que sabe mi agente</button>

<section id="cod">
<select id="lenguaje"></select>
<p id="uso"></p>
<pre id="codigo"></pre>
<button id="copiar">Copiar</button>
<button id="probar">Probar (HTML y JS)</button>
<iframe id="vista" sandbox="allow-scripts" hidden></iframe>
</section>

<section id="sab" hidden>
<input id="buscar" placeholder="Buscar conocimiento">
<div id="lista"></div>
<h3>Enseñar algo nuevo</h3>
<input id="tema" placeholder="Tema">
<textarea id="detalle" rows="4" placeholder="Explicación"></textarea>
<button id="aprender">Aprender</button>
<button id="exportar">Exportar</button>
<label>Importar <input id="importar" type="file" accept=".json"></label>
<p id="aviso"></p>
</section>

<script>
const $ = id => document.getElementById(id);
const CODIGOS = {
  "HTML": ["Guarda como index.html y ábrelo en el navegador.",
    `<h1>Hola</h1>\n<button onclick="this.textContent='¡Funciona!'">Pulsa</button>`],
  "JavaScript": ["Se ejecuta en el navegador o con: node app.js",
    `const notas = [4, 5, 3];\nconst total = notas.reduce((a, b) => a + b, 0);\nconsole.log("Promedio:", total / notas.length);`],
  "Python": ["Ejecutar: python3 app.py",
    `nombre = input("Tu nombre: ")\nprint(f"Hola, {nombre}")`],
  "C++": ["Compilar: g++ app.cpp -o app   Ejecutar: ./app",
    `#include <iostream>\nint main() {\n  for (int i = 1; i <= 5; i++) std::cout << i << "\\n";\n}`],
  "Java": ["Guarda como Main.java. Ejecutar: java Main.java",
    `public class Main {\n  public static void main(String[] args) {\n    System.out.println("Hola");\n  }\n}`],
  "C#": ["En un proyecto de consola: dotnet run",
    `using System;\nConsole.WriteLine("Hola");`],
  "PHP": ["Ejecutar: php app.php",
    `<?php\n$frutas = ["manzana", "pera"];\nforeach ($frutas as $f) echo $f . PHP_EOL;`],
  "Go": ["Ejecutar: go run app.go",
    `package main\nimport "fmt"\nfunc main() {\n  fmt.Println("Hola")\n}`],
  "Rust": ["Compilar: rustc app.rs   Ejecutar: ./app",
    `fn main() {\n    println!("Hola");\n}`],
  "SQL": ["Pruébalo en SQLite: sqlite3 datos.db",
    `CREATE TABLE tareas (id INTEGER PRIMARY KEY, titulo TEXT);\nINSERT INTO tareas (titulo) VALUES ('Estudiar');\nSELECT * FROM tareas;`]
};

for (const n of Object.keys(CODIGOS)) $("lenguaje").add(new Option(n));
function mostrarCodigo() {
  const [uso, codigo] = CODIGOS[$("lenguaje").value];
  $("uso").textContent = uso;
  $("codigo").textContent = codigo;
  $("probar").hidden = !["HTML", "JavaScript"].includes($("lenguaje").value);
  $("vista").hidden = true;
}
$("lenguaje").onchange = mostrarCodigo;
$("copiar").onclick = () => navigator.clipboard?.writeText($("codigo").textContent);
$("probar").onclick = () => {
  const codigo = $("codigo").textContent;
  $("vista").srcdoc = $("lenguaje").value === "HTML" ? codigo :
    `<pre id="o"></pre><script>console.log=(...a)=>o.textContent+=a.join(" ")+"\\n";\n${codigo}<\/script>`;
  $("vista").hidden = false;
};

const CLAVE = "bluecodet-saber";
let saber = [
  {tema: "Controladores", detalle: "Identificar dispositivos y preparar ajustes de teclado en Linux."},
  {tema: "Graficador", detalle: "Dibujar modelos con perspectiva 3D."},
  {tema: "Conectores", detalle: "Explicar Wi-Fi, Bluetooth y ondas con animaciones."},
  {tema: "Códigos", detalle: "Ejemplos básicos en " + Object.keys(CODIGOS).join(", ") + "."}
];
try { saber = JSON.parse(localStorage.getItem(CLAVE)) || saber; } catch {}

function guardar() {
  try { localStorage.setItem(CLAVE, JSON.stringify(saber)); $("aviso").textContent = "Guardado."; }
  catch { $("aviso").textContent = "No se pudo guardar; usa Exportar."; }
}
function pintar() {
  const q = $("buscar").value.toLowerCase();
  $("lista").replaceChildren(...saber
    .filter(s => (s.tema + " " + s.detalle).toLowerCase().includes(q))
    .map(s => {
      const a = document.createElement("article");
      const h = document.createElement("b"), p = document.createElement("p"), x = document.createElement("button");
      h.textContent = s.tema; p.textContent = s.detalle; x.textContent = "Olvidar";
      x.onclick = () => { saber = saber.filter(o => o !== s); guardar(); pintar(); };
      a.append(h, p, x);
      return a;
    }));
}
// Tu agente debe recibir este texto junto con cada pregunta
window.contextoAgente = () => saber.map(s => `- ${s.tema}: ${s.detalle}`).join("\n");

$("aprender").onclick = () => {
  const tema = $("tema").value.trim(), detalle = $("detalle").value.trim();
  if (!tema || !detalle) return $("aviso").textContent = "Escribe el tema y la explicación.";
  saber.push({tema, detalle});
  $("tema").value = $("detalle").value = "";
  guardar(); pintar();
};
$("exportar").onclick = () => {
  const a = document.createElement("a");
  a.href = URL.createObjectURL(new Blob([JSON.stringify(saber, null, 2)]));
  a.download = "conocimientos.json";
  a.click();
};
$("importar").onchange = async e => {
  try {
    const datos = JSON.parse(await e.target.files[0].text());
    const nuevos = datos.filter(d => typeof d.tema === "string" && typeof d.detalle === "string");
    saber.push(...nuevos);
    guardar(); pintar();
  } catch { $("aviso").textContent = "Archivo no válido."; }
};
$("buscar").oninput = pintar;
$("bCod").onclick = () => { $("cod").hidden = false; $("sab").hidden = true; };
$("bSab").onclick = () => { $("cod").hidden = true; $("sab").hidden = false; };
mostrarCodigo();
pintar();
</script>
</body>
</html>
```

## respaldo.js

```js
const { initializeApp, cert } = require("firebase-admin/app");
const { getFirestore } = require("firebase-admin/firestore");
const fs = require("fs");

initializeApp({ credential: cert(require("./clave.json")) });
const db = getFirestore("ID_DE_TU_BASE");

db.collectionGroup("elementos").onSnapshot(s => {
  const datos = s.docs.map(d => ({ ruta: d.ref.path, ...d.data() }));
  fs.writeFileSync("respaldo.json", JSON.stringify(datos, null, 2));
  console.log("Copia actualizada:", datos.length);
}, console.error);
```
