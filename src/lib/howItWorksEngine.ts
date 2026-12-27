/**
 * Motor gráfico y físico offline para la pestaña «Cómo funciona» de Controladores.
 * - Conserva las 5 escenas y fórmulas de conectores-animados.html.
 * - Mejora el detalle visual y añade Espectro electromagnético completo e Interconexión de redes.
 * - Cero dependencias externas, cero APIs, compatible con modo claro y oscuro.
 */

export const SPEED_OF_LIGHT = 299792458; // m/s
export const PLANCK_EV_S = 4.135667696e-15; // eV·s

export type ConnectorSceneId =
  | 'driver'
  | 'wifi'
  | 'bt'
  | 'em'
  | 'radio'
  | 'spectrum'
  | 'network';

export interface SceneControlSpec {
  label: string;
  min: number;
  max: number;
  step: number;
  defaultValue: number;
  unit: string;
  format?: (v: number) => string;
}

export interface SceneOptionSpec {
  id: string;
  label: string;
}

export interface SceneMeta {
  id: ConnectorSceneId;
  shortLabel: string;
  title: string;
  plainSummary: string;
  analogy: string;
  control?: SceneControlSpec;
  optionsLabel?: string;
  options?: ReadonlyArray<SceneOptionSpec>;
  mathNotes: ReadonlyArray<string>;
}

export interface SpectrumBand {
  id: string;
  name: string;
  short: string;
  logMin: number;
  logMax: number;
  color: string;
  visible: boolean;
  ionizing: boolean;
  sizeRef: string;
  uses: string;
}

export const SPECTRUM_BANDS: ReadonlyArray<SpectrumBand> = [
  {id: 'radio', name: 'Ondas de radio', short: 'Radio', logMin: 3, logMax: 8.5, color: '#38BDF8', visible: false, ionizing: false, sizeRef: 'Edificios a personas', uses: 'AM, onda corta, FM, TV, radioaficionados'},
  {id: 'micro', name: 'Microondas', short: 'Microondas', logMin: 8.5, logMax: 11.5, color: '#6366F1', visible: false, ionizing: false, sizeRef: 'Centímetros a milímetros', uses: 'Wi-Fi (2.4/5/6 GHz), Bluetooth, radar, satélites'},
  {id: 'ir', name: 'Infrarrojo (IR)', short: 'IR', logMin: 11.5, logMax: 14.6, color: '#F43F5E', visible: false, ionizing: false, sizeRef: 'Punta de aguja a célula', uses: 'Controles remotos, fibra óptica, cámaras térmicas'},
  {id: 'vis', name: 'Espectro visible', short: 'Visible', logMin: 14.6, logMax: 14.9, color: '#22C55E', visible: true, ionizing: false, sizeRef: '380–750 nm (bacteria)', uses: 'La única franja que percibe el ojo humano (violeta a rojo)'},
  {id: 'uv', name: 'Ultravioleta (UV)', short: 'UV', logMin: 14.9, logMax: 16.5, color: '#A855F7', visible: false, ionizing: false, sizeRef: 'Virus y moléculas', uses: 'Luz solar, esterilización, detección forense'},
  {id: 'xray', name: 'Rayos X', short: 'Rayos X', logMin: 16.5, logMax: 19.5, color: '#06B6D4', visible: false, ionizing: true, sizeRef: 'Tamaño de un átomo', uses: 'Radiografías médicas, escáneres de equipaje'},
  {id: 'gamma', name: 'Rayos Gamma (γ)', short: 'Gamma', logMin: 19.5, logMax: 22, color: '#FACC15', visible: false, ionizing: true, sizeRef: 'Núcleo atómico', uses: 'Física nuclear, radioterapia, astronomía extrema'},
];

export const CONNECTOR_SCENES: ReadonlyArray<SceneMeta> = [
  {
    id: 'driver',
    shortLabel: 'Teclado USB',
    title: 'Controlador de teclado y proceso HID',
    plainSummary:
      'Cuando pulsas una tecla, el chip del teclado filtra el rebote mecánico, arma un paquete de 8 bytes, lo envía por los hilos diferenciales D+ y D− al controlador usbhid del sistema y este traduce el código según el idioma de tu teclado.',
    analogy: 'Es como un mensajero que primero limpia la nota, la mete en un sobre numerado (8 bytes) y un traductor decide si ese número significa «a», «ñ» o espacio.',
    optionsLabel: 'Tecla',
    options: [
      {id: 'A', label: 'Tecla A (0x04)'},
      {id: 'M', label: 'Tecla M (0x10)'},
      {id: 'SP', label: 'Espacio (0x2C)'},
    ],
    mathNotes: [
      'Informe USB HID boot: 8 bytes → [Modificadores, Reservado, Tecla1…Tecla6]',
      'Tasa de consulta típica (polling): f = 1000 Hz ⇒ T = 1/f = 1 ms por revisión',
      'Voltaje diferencial USB: V_diff = V(D+) − V(D−) (resistente al ruido eléctrico)',
    ],
  },
  {
    id: 'wifi',
    shortLabel: 'Wi-Fi y ruta',
    title: 'Red Wi-Fi (CSMA/CA) y salto hacia internet',
    plainSummary:
      'Antes de transmitir, tu equipo escucha si el aire está libre para evitar choques (CSMA/CA), envía la trama al router, espera el ACK de confirmación y el router enruta el paquete por módem/fibra hasta el servidor.',
    analogy: 'Igual que una conversación ordenada en una sala: primero escuchas que nadie hable, dices tu mensaje y el otro confirma con un «recibido» antes de seguir.',
    control: {label: 'Distancia', min: 1, max: 40, step: 0.5, defaultValue: 8, unit: 'm'},
    optionsLabel: 'Banda',
    options: [
      {id: '2.4', label: '2.4 GHz'},
      {id: '5', label: '5 GHz'},
      {id: '6', label: '6 GHz'},
    ],
    mathNotes: [
      'Pérdida en espacio libre: FSPL = 20·log10(d) + 20·log10(f) − 147.55 (dB)',
      'Longitud de onda: λ = c / f (más frecuencia = onda más corta y menor alcance)',
      'Capacidad teórica (Shannon-Hartley): C = B · log2(1 + SNR)',
    ],
  },
  {
    id: 'bt',
    shortLabel: 'Bluetooth',
    title: 'Bluetooth: salto de frecuencia adaptativo (FHSS/AFH)',
    plainSummary:
      'Bluetooth clásico divide la banda de 2.4 GHz en 79 canales y salta rápidamente entre ellos (hasta 1600 saltos/s) alternando envío y recepción. Si detecta interferencia de un router Wi-Fi, marca esos canales y los esquiva.',
    analogy: 'Como dos amigos cambiando de carril constantemente en una autopista para evitar los carriles llenos de tráfico.',
    optionsLabel: 'Interferencia Wi-Fi',
    options: [
      {id: 'clean', label: 'Sin ruido'},
      {id: 'jam', label: 'Canal Wi-Fi 6 activo'},
    ],
    mathNotes: [
      'Frecuencia por canal: f_k = 2402 + k MHz (para k = 0 … 78)',
      'Ranura de tiempo (time-slot): 625 µs ⇒ 1600 saltos por segundo',
      'Ancho total ocupado: 79 canales × 1 MHz ≈ 79 MHz en banda ISM',
    ],
  },
  {
    id: 'em',
    shortLabel: 'Onda EM 3D',
    title: 'Onda electromagnética en el espacio (campos E y B)',
    plainSummary:
      'Una onda de radio o de luz no necesita cables: es una danza de un campo eléctrico E y un campo magnético B que oscilan siempre en fase, perpendiculares entre sí y a la dirección en la que viaja la energía.',
    analogy: 'Piensa en dos manos agitándose en ángulo recto (una arriba-abajo, otra lado-lado) mientras avanzan juntas por el aire a la velocidad de la luz.',
    control: {label: 'Frecuencia', min: 0.5, max: 6, step: 0.1, defaultValue: 2.4, unit: 'GHz'},
    optionsLabel: 'Polarización',
    options: [
      {id: 'linear', label: 'Lineal'},
      {id: 'circular', label: 'Circular'},
    ],
    mathNotes: [
      'E(x, t) = E₀ · sin(k·x − ω·t)   y   B(x, t) = B₀ · sin(k·x − ω·t)',
      'λ = c / f,   k = 2π / λ,   ω = 2π · f,   E₀ / B₀ = c',
      'Vector de Poynting (flujo de energía): S = (1 / μ₀) · (E × B)',
    ],
  },
  {
    id: 'radio',
    shortLabel: 'Radio AM / FM',
    title: 'Modulación AM y FM + espectro de bandas',
    plainSummary:
      'Para enviar voz o música por radio se monta el mensaje sobre una onda rápida llamada portadora. AM cambia la altura (amplitud) de la onda; FM cambia qué tan juntas o separadas van sus crestas (frecuencia), siendo mucho más inmune al ruido.',
    analogy: 'AM es subir y bajar el volumen de un silbido constante. FM es subir y bajar la nota del silbido sin cambiar su volumen.',
    control: {label: 'Intensidad', min: 0, max: 1, step: 0.02, defaultValue: 0.7, unit: ''},
    mathNotes: [
      'AM: s(t) = A_c · [1 + m · msg(t)] · sin(ω_c · t)  → bandas en f_c ± f_m',
      'FM: s(t) = A_c · sin(ω_c · t + β · ∫msg(t) dt)  → más β, más ancho de banda',
      'Regla de Carson (ancho FM aprox.): BW ≈ 2 · (Δf + f_m)',
    ],
  },
  {
    id: 'spectrum',
    shortLabel: 'Espectro EM',
    title: 'Espectro electromagnético completo (visible e invisible)',
    plainSummary:
      'Todo lo que viaja por ondas de radio, Wi-Fi, calor infrarrojo, luz solar, rayos UV, rayos X y rayos gamma es la misma familia física: solo cambia su frecuencia. Nuestros ojos solo ven una diminuta rendija (violeta a rojo); todo lo demás es invisible.',
    analogy: 'Si el espectro fuera un piano gigante de 60 octavas, la luz que pueden ver tus ojos sería apenas una sola tecla.',
    control: {
      label: 'Log10(f)',
      min: 3,
      max: 22,
      step: 0.1,
      defaultValue: 9.4,
      unit: '',
      format: (v) => formatFreq(Math.pow(10, v)),
    },
    mathNotes: [
      'Relación universal: c = λ · f   ⇒   λ = c / f',
      'Energía de un fotón: E = h · f  (h = 4.136 × 10⁻¹⁵ eV·s)',
      'A mayor frecuencia: onda más corta, más energía y desde rayos X puede ionizar átomos.',
    ],
  },
  {
    id: 'network',
    shortLabel: 'Redes en capas',
    title: 'Interconexión de redes y encapsulación de procesos',
    plainSummary:
      'Cuando envías un dato por red, cada capa le pone su propia etiqueta (encapsulación): la aplicación crea los datos, TCP/UDP los ordena en segmentos, IP añade origen y destino, el enlace agrega la MAC y el medio físico lo convierte en ondas, luz o voltaje.',
    analogy: 'Es como mandar una carta dentro de un sobre postal, luego dentro de una caja de envío y finalmente subirla a un avión, tren o camión según el camino.',
    control: {label: 'Distancia ruta', min: 10, max: 3000, step: 10, defaultValue: 450, unit: 'km'},
    optionsLabel: 'Medio físico',
    options: [
      {id: 'wifi', label: 'Wi-Fi (aire)'},
      {id: 'fiber', label: 'Fibra óptica (luz)'},
      {id: 'copper', label: 'Ethernet (cobre)'},
    ],
    mathNotes: [
      'Tiempo de propagación: t_prop = d / v   (aire ≈ c, fibra ≈ 0.67·c, cobre ≈ 0.65·c)',
      'Latencia total aprox.: L = t_prop + t_trans + t_proc + t_cola',
      'Sobrecarga de cabeceras (MTU 1500 B): payload útil ≈ 1460 B (~97.3% eficiencia)',
    ],
  },
];

export function formatFreq(hz: number): string {
  if (hz >= 1e18) return `${(hz / 1e18).toFixed(1)} EHz`;
  if (hz >= 1e15) return `${(hz / 1e15).toFixed(2)} PHz`;
  if (hz >= 1e12) return `${(hz / 1e12).toFixed(2)} THz`;
  if (hz >= 1e9) return `${(hz / 1e9).toFixed(2)} GHz`;
  if (hz >= 1e6) return `${(hz / 1e6).toFixed(1)} MHz`;
  if (hz >= 1e3) return `${(hz / 1e3).toFixed(1)} kHz`;
  return `${hz.toFixed(0)} Hz`;
}

export function formatWavelength(m: number): string {
  if (m >= 1000) return `${(m / 1000).toFixed(2)} km`;
  if (m >= 1) return `${m.toFixed(2)} m`;
  if (m >= 1e-2) return `${(m * 100).toFixed(1)} cm`;
  if (m >= 1e-3) return `${(m * 1e3).toFixed(2)} mm`;
  if (m >= 1e-6) return `${(m * 1e6).toFixed(1)} µm`;
  if (m >= 1e-9) return `${(m * 1e9).toFixed(1)} nm`;
  if (m >= 1e-12) return `${(m * 1e12).toFixed(2)} pm`;
  return `${(m * 1e15).toFixed(2)} fm`;
}

export function getSpectrumBand(logF: number): SpectrumBand {
  return (
    SPECTRUM_BANDS.find((b) => logF >= b.logMin && logF < b.logMax) ??
    SPECTRUM_BANDS[SPECTRUM_BANDS.length - 1]
  );
}

interface Palette {
  bg: string;
  surface: string;
  surfaceAlt: string;
  border: string;
  text: string;
  muted: string;
  accent: string;
  accentGlow: string;
  cyan: string;
  pink: string;
  green: string;
  amber: string;
  violet: string;
  red: string;
}

function getPalette(dark: boolean): Palette {
  return dark
    ? {
        bg: '#0B1626',
        surface: '#112036',
        surfaceAlt: '#162A46',
        border: '#2B4468',
        text: '#ECF3FC',
        muted: '#94AFCE',
        accent: '#3B82F6',
        accentGlow: 'rgba(59,130,246,0.34)',
        cyan: '#38BDF8',
        pink: '#F472B6',
        green: '#4ADE80',
        amber: '#FACC15',
        violet: '#A78BFA',
        red: '#FB7185',
      }
    : {
        bg: '#F8FBFF',
        surface: '#FFFFFF',
        surfaceAlt: '#EAF2FA',
        border: '#C5D7EC',
        text: '#0F223D',
        muted: '#4A6587',
        accent: '#1E5FC9',
        accentGlow: 'rgba(30,95,201,0.18)',
        cyan: '#0284C7',
        pink: '#DB2777',
        green: '#0F766E',
        amber: '#B45309',
        violet: '#6D28D9',
        red: '#BE123C',
      };
}

function roundRect(
  g: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r = 10,
) {
  const rad = Math.min(r, w / 2, h / 2);
  g.beginPath();
  g.moveTo(x + rad, y);
  g.arcTo(x + w, y, x + w, y + h, rad);
  g.arcTo(x + w, y + h, x, y + h, rad);
  g.arcTo(x, y + h, x, y, rad);
  g.arcTo(x, y, x + w, y, rad);
  g.closePath();
}

function txt(
  g: CanvasRenderingContext2D,
  s: string,
  x: number,
  y: number,
  color: string,
  size = 12,
  weight = '600',
  align: CanvasTextAlign = 'center',
  mono = false,
) {
  g.fillStyle = color;
  g.font = `${weight} ${size}px ${mono ? '"JetBrains Mono", ui-monospace, monospace' : '"Plus Jakarta Sans", system-ui, sans-serif'}`;
  g.textAlign = align;
  g.textBaseline = 'middle';
  g.fillText(s, x, y);
}

function dot(g: CanvasRenderingContext2D, x: number, y: number, r: number, color: string, halo?: string) {
  if (halo) {
    g.fillStyle = halo;
    g.beginPath();
    g.arc(x, y, r * 2.1, 0, Math.PI * 2);
    g.fill();
  }
  g.fillStyle = color;
  g.beginPath();
  g.arc(x, y, r, 0, Math.PI * 2);
  g.fill();
}

function arrow(g: CanvasRenderingContext2D, x1: number, y1: number, x2: number, y2: number, color: string, width = 1.6) {
  const angle = Math.atan2(y2 - y1, x2 - x1);
  g.strokeStyle = color;
  g.lineWidth = width;
  g.beginPath();
  g.moveTo(x1, y1);
  g.lineTo(x2, y2);
  g.stroke();
  const len = 6;
  g.fillStyle = color;
  g.beginPath();
  g.moveTo(x2, y2);
  g.lineTo(x2 - len * Math.cos(angle - 0.5), y2 - len * Math.sin(angle - 0.5));
  g.lineTo(x2 - len * Math.cos(angle + 0.5), y2 - len * Math.sin(angle + 0.5));
  g.closePath();
  g.fill();
}

function drawGrid(g: CanvasRenderingContext2D, W: number, H: number, p: Palette) {
  g.strokeStyle = p.border;
  g.globalAlpha = 0.22;
  g.lineWidth = 1;
  const step = 36;
  g.beginPath();
  for (let x = step; x < W; x += step) {
    g.moveTo(x, 0);
    g.lineTo(x, H);
  }
  for (let y = step; y < H; y += step) {
    g.moveTo(0, y);
    g.lineTo(W, y);
  }
  g.stroke();
  g.globalAlpha = 1;
}

function nodeBox(
  g: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  title: string,
  sub: string,
  active: boolean,
  p: Palette,
) {
  if (active) {
    g.fillStyle = p.accentGlow;
    roundRect(g, x - w / 2 - 4, y - h / 2 - 4, w + 8, h + 8, 14);
    g.fill();
  }
  g.fillStyle = active ? p.accent : p.surface;
  g.strokeStyle = active ? p.accent : p.border;
  g.lineWidth = active ? 2 : 1.2;
  roundRect(g, x - w / 2, y - h / 2, w, h, 10);
  g.fill();
  g.stroke();
  txt(g, title, x, sub ? y - 7 : y, active ? '#FFFFFF' : p.text, 12, '700');
  if (sub) {
    txt(g, sub, x, y + 10, active ? '#DBEAFE' : p.muted, 10, '500', 'center', true);
  }
}

export interface RenderParams {
  scene: ConnectorSceneId;
  ctx: CanvasRenderingContext2D;
  width: number;
  height: number;
  t: number;
  dark: boolean;
  value: number;
  option: string;
}

/** Dibuja un fotograma detallado y devuelve la lectura matemática exacta (throttleada en la vista). */
export function renderConnectorScene({
  scene,
  ctx: g,
  width: W,
  height: H,
  t,
  dark,
  value,
  option,
}: RenderParams): string {
  const p = getPalette(dark);
  g.clearRect(0, 0, W, H);
  g.fillStyle = p.bg;
  g.fillRect(0, 0, W, H);
  drawGrid(g, W, H, p);

  if (scene === 'driver') {
    const keyMap: Record<string, {hex: string; ev: string; out: string; label: string}> = {
      A: {hex: '04', ev: 'KEY_A', out: '«a»', label: 'A'},
      M: {hex: '10', ev: 'KEY_M', out: '«m»', label: 'M'},
      SP: {hex: '2C', ev: 'KEY_SPACE', out: '«␣»', label: '␣'},
    };
    const k = keyMap[option] ?? keyMap.A;
    const stages = [
      {t: `1. Tecla ${k.label}`, s: 'Rebote < 5 ms'},
      {t: '2. Matriz MCU', s: `Usage 0x${k.hex}`},
      {t: '3. Bus USB D+/D−', s: '8 B · 1000 Hz'},
      {t: '4. Driver usbhid', s: 'Cola ring buffer'},
      {t: '5. Evento evdev', s: k.ev},
      {t: '6. Pantalla SO', s: `Sale ${k.out}`},
    ];
    const phase = (t * 0.85) % stages.length;
    const active = Math.floor(phase);
    const wide = W >= 620;

    if (wide) {
      const boxW = Math.min(130, (W - 90) / 3);
      const colX = [W * 0.2, W * 0.5, W * 0.8];
      const rowY = [H * 0.27, H * 0.62];
      const coords = [
        {x: colX[0], y: rowY[0]},
        {x: colX[1], y: rowY[0]},
        {x: colX[2], y: rowY[0]},
        {x: colX[2], y: rowY[1]},
        {x: colX[1], y: rowY[1]},
        {x: colX[0], y: rowY[1]},
      ];
      // Conectores
      for (let i = 0; i < 5; i++) {
        arrow(g, coords[i].x, coords[i].y, coords[i + 1].x, coords[i + 1].y, i === active ? p.amber : p.border, i === active ? 2.4 : 1.4);
      }
      stages.forEach((st, i) => nodeBox(g, coords[i].x, coords[i].y, boxW, 56, st.t, st.s, i === active, p));
      if (active < 5) {
        const f = phase - active;
        const px = coords[active].x + (coords[active + 1].x - coords[active].x) * f;
        const py = coords[active].y + (coords[active + 1].y - coords[active].y) * f;
        dot(g, px, py, 6, p.amber, 'rgba(250,204,21,0.35)');
      }
    } else {
      const boxW = Math.min(280, W - 44);
      stages.forEach((st, i) => {
        const y = 38 + i * 48;
        if (i < 5) arrow(g, W / 2, y + 20, W / 2, y + 28, i === active ? p.amber : p.border, 1.8);
        nodeBox(g, W / 2, y, boxW, 38, st.t, st.s, i === active, p);
      });
    }

    // Mini osciloscopio diferencial USB D+ / D- en la parte inferior
    const wy = H - 62;
    const wx0 = 24;
    const wx1 = W - 24;
    roundRect(g, wx0, wy - 26, wx1 - wx0, 56, 10);
    g.fillStyle = p.surfaceAlt;
    g.fill();
    g.strokeStyle = p.border;
    g.lineWidth = 1;
    g.stroke();
    txt(g, 'Señal diferencial D+/D−', wx0 + 10, wy - 14, p.muted, 10, '600', 'left');
    txt(g, `Paquete HID: [00 00 ${k.hex} 00 00 00 00 00]`, wx1 - 10, wy - 14, p.accent, 10, '700', 'right', true);

    const bits = [0, 1, 0, 1, 1, 0, 0, 1, 0, 0, 1, 0, 1, 1, 0, 1];
    const segW = (wx1 - wx0 - 20) / bits.length;
    g.strokeStyle = p.cyan;
    g.lineWidth = 2;
    g.beginPath();
    bits.forEach((b, i) => {
      const idx = (i + Math.floor(t * 7)) % bits.length;
      const val = bits[idx];
      const bx = wx0 + 10 + i * segW;
      const by = val ? wy - 1 : wy + 13;
      if (i === 0) g.moveTo(bx, by);
      else g.lineTo(bx, by);
      g.lineTo(bx + segW, by);
    });
    g.stroke();

    g.strokeStyle = p.pink;
    g.lineWidth = 1.6;
    g.beginPath();
    bits.forEach((_, i) => {
      const idx = (i + Math.floor(t * 7)) % bits.length;
      const val = 1 - bits[idx];
      const bx = wx0 + 10 + i * segW;
      const by = val ? wy - 1 : wy + 13;
      if (i === 0) g.moveTo(bx, by);
      else g.lineTo(bx, by);
      g.lineTo(bx + segW, by);
    });
    g.stroke();

    return `Informe HID (8 bytes): 00 00 ${k.hex} 00 00 00 00 00 · T_poll = 1.0 ms (1000 Hz)`;
  }

  if (scene === 'wifi') {
    const fGhz = Number(option) || 2.4;
    const d = Math.max(1, value);
    const fHz = fGhz * 1e9;
    const fspl = 20 * Math.log10(d) + 20 * Math.log10(fHz) - 147.55;
    const lambdaCm = (SPEED_OF_LIGHT / fHz) * 100;

    // Fase CSMA/CA: escucha (0-0.18), DATA (0.18-0.62), SIFS (0.62-0.72), ACK (0.72-0.95)
    const phase = (t * 0.45) % 1;
    const sensing = phase < 0.18;
    const sendingData = phase >= 0.18 && phase < 0.62;
    const sendingAck = phase >= 0.72 && phase < 0.95;

    const eqX = Math.max(66, W * 0.16);
    const rtX = W * 0.5;
    const srvX = Math.min(W - 66, W * 0.84);
    const midY = H * 0.46;

    // Ondas concéntricas de propagación Wi-Fi desde el router
    const maxR = Math.min(200, (rtX - eqX) * 1.15);
    const waveSpeed = 48 + fGhz * 8;
    for (let n = 0; n < 5; n++) {
      const r = (t * waveSpeed + n * (maxR / 5)) % maxR;
      const alpha = (1 - r / maxR) * Math.max(0.18, 1 - d / 55);
      g.strokeStyle = dark ? `rgba(56,189,248,${alpha})` : `rgba(2,132,199,${alpha})`;
      g.lineWidth = 1.6;
      g.beginPath();
      g.arc(rtX, midY, r, 0, Math.PI * 2);
      g.stroke();
    }

    // Ruta LAN/WAN hacia internet
    g.setLineDash([5, 5]);
    g.strokeStyle = p.border;
    g.lineWidth = 2;
    g.beginPath();
    g.moveTo(rtX + 44, midY);
    g.lineTo(srvX - 44, midY);
    g.stroke();
    g.setLineDash([]);

    // Pulso de datos hacia el servidor tras el ACK
    const wanT = (t * 0.65) % 1;
    dot(g, rtX + 44 + (srvX - rtX - 88) * wanT, midY, 5, p.violet, 'rgba(167,139,250,0.3)');

    // Trama Wi-Fi ida / vuelta
    if (sensing) {
      txt(g, 'CSMA/CA: escuchando canal libre…', (eqX + rtX) / 2, midY - 46, p.amber, 11, '700');
    } else if (sendingData) {
      const k = (phase - 0.18) / 0.44;
      const px = eqX + 42 + (rtX - eqX - 84) * k;
      dot(g, px, midY, 8, p.amber, 'rgba(250,204,21,0.35)');
      txt(g, 'DATA (trama 802.11) →', (eqX + rtX) / 2, midY - 46, p.amber, 11, '700');
    } else if (sendingAck) {
      const k = (phase - 0.72) / 0.23;
      const px = rtX - 42 - (rtX - eqX - 84) * k;
      dot(g, px, midY, 7, p.green, 'rgba(74,222,128,0.35)');
      txt(g, '← ACK (confirmado)', (eqX + rtX) / 2, midY - 46, p.green, 11, '700');
    } else {
      txt(g, 'Espera SIFS (10–16 µs)', (eqX + rtX) / 2, midY - 46, p.muted, 11, '600');
    }

    txt(g, 'Fibra / ISP →', (rtX + srvX) / 2, midY - 26, p.violet, 10, '600');

    nodeBox(g, eqX, midY, 86, 52, 'Equipo', `${d.toFixed(0)} m`, sendingData || sensing, p);
    nodeBox(g, rtX, midY, 86, 52, 'Router', `${fGhz} GHz`, sendingAck, p);
    nodeBox(g, srvX, midY, 88, 52, 'Servidor', 'TCP / IP', wanT > 0.75, p);

    // Barra de línea de tiempo CSMA/CA abajo
    const bx = 24;
    const bw = W - 48;
    const by = H - 64;
    const segs = [
      {label: 'DIFS / Backoff', f: 0.18, col: p.amber},
      {label: 'DATA', f: 0.44, col: p.accent},
      {label: 'SIFS', f: 0.1, col: p.muted},
      {label: 'ACK', f: 0.28, col: p.green},
    ];
    let cx = bx;
    segs.forEach((s) => {
      const sw = bw * s.f;
      g.fillStyle = s.col;
      g.globalAlpha = 0.22;
      roundRect(g, cx, by, sw - 3, 28, 6);
      g.fill();
      g.globalAlpha = 1;
      txt(g, s.label, cx + (sw - 3) / 2, by + 14, p.text, 10, '700');
      cx += sw;
    });
    const cursorX = bx + bw * phase;
    g.strokeStyle = p.text;
    g.lineWidth = 2;
    g.beginPath();
    g.moveTo(cursorX, by - 5);
    g.lineTo(cursorX, by + 33);
    g.stroke();

    txt(g, `λ = ${lambdaCm.toFixed(1)} cm · Pérdida libre ≈ ${fspl.toFixed(1)} dB`, W / 2, H - 16, p.muted, 11, '600', 'center', true);
    return `FSPL (${fGhz} GHz, ${d.toFixed(1)} m) = 20·log10(d) + 20·log10(f) − 147.55 = ${fspl.toFixed(1)} dB · λ = ${lambdaCm.toFixed(2)} cm`;
  }

  if (scene === 'bt') {
    const jamOn = option === 'jam';
    const isJammed = (ch: number) => jamOn && ch >= 25 && ch <= 46;
    const rawChannel = (n: number) => (n * 37 + 11) % 79;
    const pickChannel = (n: number) => {
      let c = rawChannel(n);
      let tries = 0;
      while (isJammed(c) && tries < 80) {
        c = (c + 13) % 79;
        tries += 1;
      }
      return c;
    };

    const salto = Math.floor(t * 4.5);
    const px = (k: number) => 28 + (k / 78) * (W - 56);
    const topY = 98;
    const botY = H - 72;

    // Fondo de banda de interferencia Wi-Fi
    if (jamOn) {
      g.fillStyle = dark ? 'rgba(251,113,133,0.16)' : 'rgba(190,18,60,0.1)';
      g.fillRect(px(25), topY - 12, px(46) - px(25), botY - topY + 24);
      txt(g, 'Ruido Wi-Fi canal 6 (AFH evita)', (px(25) + px(46)) / 2, topY - 22, p.red, 10, '700');
    }

    // 79 canales reales (2402–2480 MHz)
    for (let k = 0; k < 79; k++) {
      g.fillStyle = isJammed(k)
        ? dark
          ? 'rgba(251,113,133,0.45)'
          : 'rgba(190,18,60,0.35)'
        : p.border;
      g.globalAlpha = isJammed(k) ? 0.65 : 0.45;
      g.fillRect(px(k) - 1, topY, 2, botY - topY);
    }
    g.globalAlpha = 1;

    // Estela de saltos recientes
    const trail = 12;
    for (let n = 0; n < trail && salto - n >= 0; n++) {
      const ch = pickChannel(salto - n);
      const y = topY + 12 + (n / (trail - 1)) * (botY - topY - 24);
      if (n > 0) {
        const prevCh = pickChannel(salto - n + 1);
        const prevY = topY + 12 + ((n - 1) / (trail - 1)) * (botY - topY - 24);
        g.strokeStyle = dark ? 'rgba(56,189,248,0.35)' : 'rgba(2,132,199,0.35)';
        g.lineWidth = 1.5;
        g.beginPath();
        g.moveTo(px(prevCh), prevY);
        g.lineTo(px(ch), y);
        g.stroke();
      }
      dot(g, px(ch), y, n === 0 ? 7.5 : 4, n === 0 ? p.amber : p.cyan, n === 0 ? 'rgba(250,204,21,0.35)' : undefined);
    }

    const activeCh = pickChannel(salto);
    const freq = 2402 + activeCh;
    const isTx = salto % 2 === 0;
    nodeBox(g, 74, 40, 108, 42, 'Teclado BT', isTx ? 'TX · 625 µs' : 'RX · escucha', isTx, p);
    nodeBox(g, W - 74, 40, 108, 42, 'Equipo', !isTx ? 'TX · ACK' : 'RX · escucha', !isTx, p);
    arrow(
      g,
      isTx ? 132 : W - 132,
      40,
      isTx ? W - 132 : 132,
      40,
      isTx ? p.amber : p.green,
      2,
    );
    txt(g, `Salto #${salto} → Canal ${activeCh} (${freq} MHz)`, W / 2, 24, p.text, 11, '700');

    txt(g, '2402 MHz (ch 0)', 64, H - 36, p.muted, 10, '600', 'left', true);
    txt(g, '2441 MHz', W / 2, H - 36, p.muted, 10, '600', 'center', true);
    txt(g, '2480 MHz (ch 78)', W - 64, H - 36, p.muted, 10, '600', 'right', true);
    txt(
      g,
      jamOn ? 'AFH activo: saltando canales con interferencia' : '79 canales · hasta 1600 saltos/s (ralentizado para ver)',
      W / 2,
      H - 14,
      p.accent,
      11,
      '600',
    );
    return `Canal k = ${activeCh} ⇒ f = 2402 + ${activeCh} = ${freq} MHz · slot = 625 µs (1600 saltos/s)`;
  }

  if (scene === 'em') {
    const f = Math.max(0.5, value);
    const circular = option === 'circular';
    const x0 = 42;
    const x1 = W - 36;
    const axisY = H * 0.52;
    const ampE = Math.min(92, H * 0.25);
    const ampB = ampE * 0.62;
    const kVisual = (f * 0.036);
    const omegaT = t * 3.8;

    // Eje de propagación
    arrow(g, x0 - 12, axisY, x1 + 14, axisY, p.muted, 1.8);
    txt(g, 'avance (c)', x1 - 12, axisY + 20, p.muted, 11, '600', 'right');

    // Plano y vectores del campo magnético B (inclinado en perspectiva 3D)
    const bx = (bVal: number) => bVal * 0.88;
    const by = (bVal: number) => bVal * 0.54;

    g.fillStyle = dark ? 'rgba(244,114,182,0.12)' : 'rgba(219,39,119,0.09)';
    g.beginPath();
    g.moveTo(x0, axisY);
    for (let x = x0; x <= x1; x += 4) {
      const ph = (x - x0) * kVisual - omegaT;
      const bVal = ampB * (circular ? Math.cos(ph) : Math.sin(ph));
      g.lineTo(x + bx(bVal), axisY + by(bVal));
    }
    g.lineTo(x1, axisY);
    g.closePath();
    g.fill();

    // Plano y vectores del campo eléctrico E (vertical)
    g.fillStyle = dark ? 'rgba(56,189,248,0.14)' : 'rgba(2,132,199,0.11)';
    g.beginPath();
    g.moveTo(x0, axisY);
    for (let x = x0; x <= x1; x += 4) {
      const ph = (x - x0) * kVisual - omegaT;
      const eVal = ampE * Math.sin(ph);
      g.lineTo(x, axisY - eVal);
    }
    g.lineTo(x1, axisY);
    g.closePath();
    g.fill();

    // Vectores ortogonales
    const step = Math.max(16, Math.round((x1 - x0) / 26));
    for (let x = x0 + 6; x <= x1 - 6; x += step) {
      const ph = (x - x0) * kVisual - omegaT;
      const eVal = ampE * Math.sin(ph);
      const bVal = ampB * (circular ? Math.cos(ph) : Math.sin(ph));
      g.strokeStyle = p.cyan;
      g.globalAlpha = 0.65;
      g.lineWidth = 1.6;
      g.beginPath();
      g.moveTo(x, axisY);
      g.lineTo(x, axisY - eVal);
      g.stroke();

      g.strokeStyle = p.pink;
      g.beginPath();
      g.moveTo(x, axisY);
      g.lineTo(x + bx(bVal), axisY + by(bVal));
      g.stroke();
    }
    g.globalAlpha = 1;

    // Envolvente E
    g.strokeStyle = p.cyan;
    g.lineWidth = 2.6;
    g.beginPath();
    for (let x = x0; x <= x1; x += 2) {
      const y = axisY - ampE * Math.sin((x - x0) * kVisual - omegaT);
      if (x === x0) g.moveTo(x, y);
      else g.lineTo(x, y);
    }
    g.stroke();

    // Envolvente B
    g.strokeStyle = p.pink;
    g.lineWidth = 2.4;
    g.beginPath();
    for (let x = x0; x <= x1; x += 2) {
      const ph = (x - x0) * kVisual - omegaT;
      const bVal = ampB * (circular ? Math.cos(ph) : Math.sin(ph));
      const px = x + bx(bVal);
      const py = axisY + by(bVal);
      if (x === x0) g.moveTo(px, py);
      else g.lineTo(px, py);
    }
    g.stroke();

    // Marcador de longitud de onda λ (una cresta a otra)
    const lambdaPx = (Math.PI * 2) / kVisual;
    if (x0 + lambdaPx < x1 - 10) {
      const yBr = 42;
      g.strokeStyle = p.amber;
      g.lineWidth = 1.8;
      g.beginPath();
      g.moveTo(x0 + 20, yBr + 6);
      g.lineTo(x0 + 20, yBr);
      g.lineTo(x0 + 20 + lambdaPx, yBr);
      g.lineTo(x0 + 20 + lambdaPx, yBr + 6);
      g.stroke();
      txt(g, 'λ (1 ciclo)', x0 + 20 + lambdaPx / 2, yBr - 12, p.amber, 11, '700');
    }

    txt(g, 'E (eléctrico, 90°)', 24, 34, p.cyan, 12, '700', 'left');
    txt(g, 'B (magnético, 90°)', 24, H - 24, p.pink, 12, '700', 'left');
    txt(
      g,
      circular ? 'Polarización circular (E y B rotan 90°)' : 'Polarización lineal (E y B en fase)',
      W - 24,
      34,
      p.muted,
      11,
      '600',
      'right',
    );

    const lambdaCm = (SPEED_OF_LIGHT / (f * 1e9)) * 100;
    const kVal = (2 * Math.PI) / (lambdaCm / 100);
    return `λ = c / f = ${lambdaCm.toFixed(1)} cm · k = ${kVal.toFixed(1)} rad/m · f = ${f.toFixed(1)} GHz`;
  }

  if (scene === 'radio') {
    const m = Math.max(0, Math.min(1, value));
    const plotW = W >= 560 ? W - 185 : W - 28;
    const x0 = 16;
    const x1 = x0 + plotW;
    const msg = (x: number) => Math.sin((x - x0) / 34 - t * 3);

    // 1. Mensaje de audio
    const yMsg = 58;
    txt(g, '1. Mensaje (voz / música)', x0 + 6, yMsg - 30, p.amber, 11, '700', 'left');
    g.strokeStyle = p.border;
    g.lineWidth = 1;
    g.beginPath();
    g.moveTo(x0, yMsg);
    g.lineTo(x1, yMsg);
    g.stroke();
    g.strokeStyle = p.amber;
    g.lineWidth = 2.2;
    g.beginPath();
    for (let x = x0; x <= x1; x += 2) {
      const y = yMsg - 22 * msg(x);
      if (x === x0) g.moveTo(x, y);
      else g.lineTo(x, y);
    }
    g.stroke();

    // 2. AM (con envolvente punteada)
    const yAm = 178;
    txt(g, `2. AM (cambia altura · m = ${m.toFixed(2)})`, x0 + 6, yAm - 44, p.cyan, 11, '700', 'left');
    g.setLineDash([4, 4]);
    g.strokeStyle = p.amber;
    g.globalAlpha = 0.7;
    g.lineWidth = 1.4;
    for (const sgn of [-1, 1]) {
      g.beginPath();
      for (let x = x0; x <= x1; x += 3) {
        const y = yAm + sgn * 22 * (1 + m * msg(x));
        if (x === x0) g.moveTo(x, y);
        else g.lineTo(x, y);
      }
      g.stroke();
    }
    g.globalAlpha = 1;
    g.setLineDash([]);
    g.strokeStyle = p.cyan;
    g.lineWidth = 2;
    g.beginPath();
    for (let x = x0; x <= x1; x += 1) {
      const y = yAm - 22 * (1 + m * msg(x)) * Math.sin((x - x0) / 4.2 - t * 11);
      if (x === x0) g.moveTo(x, y);
      else g.lineTo(x, y);
    }
    g.stroke();

    // 3. FM (frecuencia variable)
    const yFm = 300;
    txt(g, `3. FM (cambia frecuencia · β = ${(m * 9).toFixed(1)})`, x0 + 6, yFm - 44, p.green, 11, '700', 'left');
    g.strokeStyle = p.green;
    g.lineWidth = 2.1;
    g.beginPath();
    for (let x = x0; x <= x1; x += 1) {
      const y = yFm - 32 * Math.sin((x - x0) / 5.2 - t * 11 - m * 9 * Math.cos((x - x0) / 34 - t * 3));
      if (x === x0) g.moveTo(x, y);
      else g.lineTo(x, y);
    }
    g.stroke();

    // Panel lateral de espectro AM vs FM (en pantallas amplias)
    if (W >= 560) {
      const sx = x1 + 18;
      const sw = W - sx - 16;
      roundRect(g, sx, 22, sw, H - 44, 12);
      g.fillStyle = p.surfaceAlt;
      g.fill();
      g.strokeStyle = p.border;
      g.lineWidth = 1;
      g.stroke();
      txt(g, 'Espectro', sx + sw / 2, 42, p.text, 11, '700');

      // AM: portadora + 2 bandas laterales
      const amBase = 178;
      txt(g, 'AM (3 picos)', sx + sw / 2, 82, p.cyan, 10, '700');
      const cx = sx + sw / 2;
      g.strokeStyle = p.border;
      g.beginPath();
      g.moveTo(sx + 12, amBase);
      g.lineTo(sx + sw - 12, amBase);
      g.stroke();
      const sbH = 38 * m;
      g.fillStyle = p.cyan;
      g.fillRect(cx - 4, amBase - 68, 8, 68);
      g.fillStyle = p.amber;
      g.fillRect(cx - 32, amBase - sbH, 6, sbH);
      g.fillRect(cx + 26, amBase - sbH, 6, sbH);
      txt(g, 'fc', cx, amBase + 14, p.muted, 9, '600', 'center', true);

      // FM: bandas Bessel múltiples según β
      const fmBase = 308;
      txt(g, 'FM (más ancho)', sx + sw / 2, 220, p.green, 10, '700');
      g.strokeStyle = p.border;
      g.beginPath();
      g.moveTo(sx + 12, fmBase);
      g.lineTo(sx + sw - 12, fmBase);
      g.stroke();
      for (let i = -4; i <= 4; i++) {
        const spread = Math.max(0.15, m);
        const hBar =
          i === 0
            ? Math.max(12, 62 * (1 - spread * 0.65))
            : Math.max(0, 56 * Math.exp(-((Math.abs(i) - spread * 2.2) ** 2) / (1.8 + spread * 2)));
        g.fillStyle = i === 0 ? p.green : p.cyan;
        g.fillRect(cx + i * 13 - 3, fmBase - hBar, 6, hBar);
      }
      txt(g, 'fc ± n·fm', cx, fmBase + 14, p.muted, 9, '600', 'center', true);
    }

    return `AM: (1 + ${m.toFixed(2)}·msg)·sin(ωt)   |   FM: sin(ωt + ${(m * 9).toFixed(1)}·∫msg)`;
  }

  if (scene === 'spectrum') {
    const logF = Math.max(3, Math.min(22, value));
    const freqHz = Math.pow(10, logF);
    const lambdaM = SPEED_OF_LIGHT / freqHz;
    const energyEv = PLANCK_EV_S * freqHz;
    const band = getSpectrumBand(logF);

    // 1. Onda animada cuya densidad crece con log(f)
    const waveY = 90;
    const cycles = 1.6 + ((logF - 3) / 19) * 18;
    const waveColor = band.visible
      ? `hsl(${270 - ((logF - 14.6) / 0.3) * 265}, 85%, 56%)`
      : band.color;

    g.strokeStyle = p.border;
    g.lineWidth = 1;
    g.beginPath();
    g.moveTo(20, waveY);
    g.lineTo(W - 20, waveY);
    g.stroke();

    g.strokeStyle = waveColor;
    g.lineWidth = 3;
    g.beginPath();
    const x0 = 24;
    const span = W - 48;
    for (let x = x0; x <= x0 + span; x += 1) {
      const ph = ((x - x0) / span) * cycles * Math.PI * 2 - t * (2 + logF * 0.14);
      const y = waveY - 38 * Math.sin(ph);
      if (x === x0) g.moveTo(x, y);
      else g.lineTo(x, y);
    }
    g.stroke();

    txt(
      g,
      `${band.name} · ${band.visible ? 'VISIBLE POR EL OJO HUMANO' : 'INVISIBLE AL OJO HUMANO'}`,
      W / 2,
      26,
      band.visible ? p.green : p.text,
      12,
      '700',
    );
    txt(
      g,
      band.ionizing ? 'Radiación ionizante (alta energía)' : 'Radiación no ionizante',
      W / 2,
      152,
      band.ionizing ? p.red : p.green,
      11,
      '700',
    );

    // 2. Barra logarítmica completa del espectro (10³ → 10²² Hz)
    const bx = 24;
    const bw = W - 48;
    const by = 180;
    const bh = 54;
    const toX = (lf: number) => bx + ((lf - 3) / 19) * bw;

    SPECTRUM_BANDS.forEach((b) => {
      const sx = toX(b.logMin);
      const ex = toX(b.logMax);
      if (b.id === 'vis') {
        const grad = g.createLinearGradient(sx, 0, ex + 4, 0);
        grad.addColorStop(0, '#8B5CF6');
        grad.addColorStop(0.25, '#3B82F6');
        grad.addColorStop(0.5, '#22C55E');
        grad.addColorStop(0.75, '#FACC15');
        grad.addColorStop(1, '#EF4444');
        g.fillStyle = grad;
        g.fillRect(sx, by, Math.max(8, ex - sx), bh);
      } else {
        g.fillStyle = b.color;
        g.globalAlpha = b.id === band.id ? 0.92 : 0.42;
        g.fillRect(sx, by, ex - sx, bh);
        g.globalAlpha = 1;
      }
      g.strokeStyle = p.bg;
      g.lineWidth = 1.5;
      g.strokeRect(sx, by, Math.max(2, ex - sx), bh);
      if (ex - sx > 44) {
        txt(g, b.short, (sx + ex) / 2, by + bh / 2, '#0B1626', 10, '700');
      }
    });

    // Cursor del usuario en el espectro
    const curX = toX(logF);
    g.strokeStyle = p.text;
    g.lineWidth = 3;
    g.beginPath();
    g.moveTo(curX, by - 10);
    g.lineTo(curX, by + bh + 10);
    g.stroke();
    dot(g, curX, by - 10, 5, p.amber);

    // Marcadores de escala
    txt(g, '10³ Hz (Radio)', bx, by + bh + 22, p.muted, 9.5, '600', 'left', true);
    txt(g, 'Visible ≈ 400–790 THz', toX(14.75), by + bh + 22, p.green, 9.5, '700', 'center');
    txt(g, '10²² Hz (γ)', bx + bw, by + bh + 22, p.muted, 9.5, '600', 'right', true);

    // Tarjeta informativa dentro del canvas (escala y usos reales)
    const cy = H - 72;
    roundRect(g, 24, cy - 28, W - 48, 72, 12);
    g.fillStyle = p.surfaceAlt;
    g.fill();
    g.strokeStyle = p.border;
    g.lineWidth = 1;
    g.stroke();
    txt(g, `Tamaño aprox. de onda: ${band.sizeRef}`, 40, cy - 8, p.text, 11.5, '700', 'left');
    txt(g, `Usos reales: ${band.uses}`, 40, cy + 16, p.muted, 11, '500', 'left');
    txt(g, `λ = ${formatWavelength(lambdaM)}`, W - 40, cy - 8, p.accent, 12, '700', 'right', true);
    txt(g, `f = ${formatFreq(freqHz)}`, W - 40, cy + 16, p.muted, 11, '600', 'right', true);

    return `f = ${formatFreq(freqHz)} · λ = c / f = ${formatWavelength(lambdaM)} · E = h·f = ${energyEv >= 1e6 ? `${(energyEv / 1e6).toFixed(2)} MeV` : energyEv >= 1e3 ? `${(energyEv / 1e3).toFixed(2)} keV` : energyEv >= 0.1 ? `${energyEv.toFixed(2)} eV` : `${energyEv.toExponential(2)} eV`}`;
  }

  // Escena 7: Interconexión de redes y encapsulación de procesos
  const distKm = Math.max(10, value);
  const mediumInfo: Record<string, {label: string; speedFactor: number; color: string; signal: string}> = {
    wifi: {label: 'Wi-Fi (aire)', speedFactor: 0.99, color: p.cyan, signal: 'Onda EM 2.4/5 GHz'},
    fiber: {label: 'Fibra óptica', speedFactor: 0.67, color: p.amber, signal: 'Pulsos láser IR'},
    copper: {label: 'Ethernet (cobre)', speedFactor: 0.65, color: p.green, signal: 'Voltaje diferencial'},
  };
  const med = mediumInfo[option] ?? mediumInfo.wifi;
  const vKmPerMs = (SPEED_OF_LIGHT * med.speedFactor) / 1e6;
  const tPropMs = distKm / vKmPerMs;

  const layers = [
    {label: 'App', sub: 'HTTP', col: p.violet},
    {label: 'TCP', sub: 'Puerto', col: p.accent},
    {label: 'IP', sub: 'Ruta', col: p.cyan},
    {label: 'MAC', sub: 'Trama', col: p.green},
  ];
  const leftX = Math.max(60, W * 0.18);
  const rightX = Math.min(W - 60, W * 0.82);
  const layerW = Math.min(130, W * 0.24);
  const startY = 58;
  const gapY = 50;

  // Dibujar pilas de capas Emisor y Receptor
  const cycle = (t * 0.34) % 1;
  const downPhase = cycle < 0.34;
  const wirePhase = cycle >= 0.34 && cycle < 0.66;
  const activeDown = downPhase ? Math.floor((cycle / 0.34) * layers.length) : -1;
  const activeUp = !downPhase && !wirePhase ? layers.length - 1 - Math.floor(((cycle - 0.66) / 0.34) * layers.length) : -1;

  txt(g, 'Emisor (encapsula ↓)', leftX, 24, p.text, 11.5, '700');
  txt(g, 'Receptor (desencapsula ↑)', rightX, 24, p.text, 11.5, '700');

  layers.forEach((lay, i) => {
    const y = startY + i * gapY;
    nodeBox(g, leftX, y, layerW, 38, lay.label, lay.sub, i === activeDown, p);
    nodeBox(g, rightX, y, layerW, 38, lay.label, lay.sub, i === activeUp, p);
  });

  // Cable / medio físico inferior conectando emisor y receptor
  const wireY = startY + 4 * gapY + 24;
  g.strokeStyle = p.border;
  g.lineWidth = 4;
  g.beginPath();
  g.moveTo(leftX, wireY - 26);
  g.lineTo(leftX, wireY);
  g.lineTo(rightX, wireY);
  g.lineTo(rightX, wireY - 26);
  g.stroke();

  // Señal física viajando por el medio
  g.strokeStyle = med.color;
  g.lineWidth = 2.2;
  g.beginPath();
  for (let x = leftX + 8; x <= rightX - 8; x += 3) {
    const ph = (x - leftX) / 14 - t * 10;
    const y =
      option === 'fiber'
        ? wireY - (Math.sin(ph) > 0.2 ? 9 : 0)
        : option === 'copper'
          ? wireY + (Math.sin(ph) > 0 ? -6 : 6)
          : wireY + Math.sin(ph) * 8;
    if (x === leftX + 8) g.moveTo(x, y);
    else g.lineTo(x, y);
  }
  g.stroke();

  if (wirePhase) {
    const k = (cycle - 0.34) / 0.32;
    dot(g, leftX + (rightX - leftX) * k, wireY, 7, p.amber, 'rgba(250,204,21,0.35)');
  }

  // Vista central en vivo del paquete encapsulado
  const midX = W / 2;
  const pktY = H * 0.4;
  const headerCount = downPhase ? activeDown + 1 : wirePhase ? 4 : Math.max(1, activeUp + 1);
  roundRect(g, midX - 88, pktY - 26, 176, 52, 12);
  g.fillStyle = p.surfaceAlt;
  g.fill();
  g.strokeStyle = p.border;
  g.lineWidth = 1;
  g.stroke();
  txt(g, 'Paquete en vivo', midX, pktY - 40, p.muted, 10, '700');

  const chips = [
    {t: 'MAC', c: p.green},
    {t: 'IP', c: p.cyan},
    {t: 'TCP', c: p.accent},
    {t: 'DATO', c: p.violet},
  ];
  const visible = chips.slice(4 - headerCount);
  const cw = 38;
  const startCx = midX - (visible.length * cw + (visible.length - 1) * 4) / 2;
  visible.forEach((ch, idx) => {
    const cx = startCx + idx * (cw + 4);
    g.fillStyle = ch.c;
    roundRect(g, cx, pktY - 12, cw, 24, 6);
    g.fill();
    txt(g, ch.t, cx + cw / 2, pktY, '#FFFFFF', 9.5, '700', 'center', true);
  });

  txt(g, `${med.label} · ${med.signal}`, midX, wireY + 24, med.color, 11, '700');
  txt(g, `Distancia: ${distKm.toFixed(0)} km · t_prop = ${tPropMs.toFixed(2)} ms`, midX, H - 22, p.muted, 11, '600', 'center', true);

  return `t_prop = d / v = ${distKm.toFixed(0)} km / ${vKmPerMs.toFixed(0)} km/ms = ${tPropMs.toFixed(2)} ms · MTU 1500 B (≈97.3% útil)`;
}
