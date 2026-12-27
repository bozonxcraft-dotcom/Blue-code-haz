# Navaja completa: apartado «Controladores»

## 1. Prompt para Google AI Studio

```text
Agrega a mi app «Navaja completa» un apartado llamado «Controladores».
No cambies ni borres las funciones que ya existen.

IMPORTANTE: aplica también a este apartado los protocolos de rendimiento
que ya te implanté.

Objetivo: ayudar a que un dispositivo (teclado, ratón, etc.) funcione en
PC, portátil, celular, tablet o televisor inteligente.

Reglas:
- Sin APIs ni llaves. Todo debe funcionar sin internet (PWA con service
  worker y todos los recursos incluidos en la app, sin CDN).
- Internet es opcional: solo para descargar la lista pública usb.ids y
  guardarla en el dispositivo.
- Sé honesto: una app web no puede instalar ni inventar controladores.
  Diagnostica, explica y genera configuraciones o scripts que el usuario
  revisa antes de ejecutar.
- Cada script debe explicar qué hace y cómo deshacerlo.
- No generes módulos de kernel ni descargues ejecutables desconocidos.

Pestañas:
1. Identificar: pegar la salida de lsusb y mostrar fabricante y modelo.
2. Reparar teclado en Linux: distribución, teclas de función y reasignación.
3. Otros dispositivos: guías sin conexión para Windows, Android, iPad/iPhone
   y Smart TV (conexión USB/OTG/Bluetooth, idioma del teclado,
   actualizaciones y límites de cada sistema).

Usa el código que te paso como base, intégralo al diseño actual, hazlo
adaptable a celular y manejable con control remoto en TV (foco visible).
```

## 2. Código base (`Controladores.tsx`, React + TypeScript)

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

## 3. Repositorios útiles (opcionales)

- `usbids/usbids`: nombres de dispositivos USB.
- `rvaiya/keyd`: reasignación avanzada de teclas en Linux.
