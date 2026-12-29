/**
 * Preferencias de comodidad (sonido suave, música ambiental y tamaño de texto)
 * 100% offline con Web Audio API (sin archivos externos ni CDN).
 */

import {getLocalItem, setLocalItem} from './localDb';

export type AmbientPreset = 'cosmos' | 'rain' | 'focus' | 'waves';

export interface AmbientPresetMeta {
  id: AmbientPreset;
  label: string;
  description: string;
}

export const AMBIENT_PRESETS: ReadonlyArray<AmbientPresetMeta> = [
  {id: 'cosmos', label: 'Cosmos', description: 'Pad espacial suave con destellos lejanos'},
  {id: 'rain', label: 'Lluvia', description: 'Lluvia tranquila con fondo cálido'},
  {id: 'focus', label: 'Enfoque', description: 'Acordes serenos para estudiar o programar'},
  {id: 'waves', label: 'Brisa', description: 'Olas lentas y aire suave'},
];

export interface ComfortState {
  soundEnabled: boolean;
  musicEnabled: boolean;
  musicPreset: AmbientPreset;
  /** Volumen de la música ambiental: 0 a 100 */
  musicVolume: number;
  /** Porcentaje base del texto: 85, 100, 112, 125, 138, 150 */
  textScale: number;
  /** Si la barra de comodidad está expandida */
  barOpen: boolean;
  /** Mostrar el lobo de Code Galaxi superpuesto sobre la galaxia */
  wolfOverlayEnabled: boolean;
}

export const TEXT_SCALE_STEPS = [85, 100, 112, 125, 138, 150] as const;

const STORAGE_KEY = 'bluecodet:comfort';

export const DEFAULT_COMFORT_STATE: ComfortState = {
  soundEnabled: false,
  musicEnabled: false,
  musicPreset: 'cosmos',
  musicVolume: 65,
  textScale: 100,
  barOpen: false,
  wolfOverlayEnabled: true,
};

function sanitizeScale(value: unknown): number {
  const num = typeof value === 'number' ? value : 100;
  if (TEXT_SCALE_STEPS.includes(num as (typeof TEXT_SCALE_STEPS)[number])) {
    return num;
  }
  return 100;
}

function sanitizePreset(value: unknown): AmbientPreset {
  if (value === 'cosmos' || value === 'rain' || value === 'focus' || value === 'waves') {
    return value;
  }
  return 'cosmos';
}

function sanitizeVolume(value: unknown): number {
  if (typeof value !== 'number' || Number.isNaN(value)) return 65;
  return Math.max(0, Math.min(100, Math.round(value)));
}

export function loadComfortState(): ComfortState {
  try {
    const raw = getLocalItem(STORAGE_KEY);
    if (!raw) return {...DEFAULT_COMFORT_STATE};
    const parsed = JSON.parse(raw) as Partial<ComfortState>;
    return {
      soundEnabled: Boolean(parsed.soundEnabled),
      musicEnabled: Boolean(parsed.musicEnabled),
      musicPreset: sanitizePreset(parsed.musicPreset),
      musicVolume: sanitizeVolume(parsed.musicVolume),
      textScale: sanitizeScale(parsed.textScale),
      barOpen: typeof parsed.barOpen === 'boolean' ? parsed.barOpen : false,
      wolfOverlayEnabled:
        typeof parsed.wolfOverlayEnabled === 'boolean' ? parsed.wolfOverlayEnabled : true,
    };
  } catch {
    return {...DEFAULT_COMFORT_STATE};
  }
}

export function saveComfortState(state: ComfortState): void {
  try {
    setLocalItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Ignore storage write errors in restricted modes
  }
}

export function applyTextScale(scale: number): void {
  const safe = sanitizeScale(scale);
  // Base 16px scaled by percentage (rem-based UI scales cleanly everywhere)
  document.documentElement.style.fontSize = safe === 100 ? '' : `${safe}%`;
}

export function stepTextScale(current: number, direction: -1 | 1): number {
  const idx = TEXT_SCALE_STEPS.indexOf(
    sanitizeScale(current) as (typeof TEXT_SCALE_STEPS)[number],
  );
  const safeIdx = idx === -1 ? 1 : idx;
  const nextIdx = Math.max(0, Math.min(TEXT_SCALE_STEPS.length - 1, safeIdx + direction));
  return TEXT_SCALE_STEPS[nextIdx];
}

// --- Motor de audio suave offline (Web Audio API) ---

let sharedCtx: AudioContext | null = null;
let pinkNoiseBuffer: AudioBuffer | null = null;

function getAudioContext(): AudioContext | null {
  try {
    if (!sharedCtx) {
      const AudioCtor =
        window.AudioContext ||
        (window as unknown as {webkitAudioContext?: typeof AudioContext})
          .webkitAudioContext;
      if (!AudioCtor) return null;
      sharedCtx = new AudioCtor();
    }
    if (sharedCtx.state === 'suspended') {
      void sharedCtx.resume();
    }
    return sharedCtx;
  } catch {
    return null;
  }
}

function getPinkNoiseBuffer(ctx: AudioContext): AudioBuffer {
  if (pinkNoiseBuffer && pinkNoiseBuffer.sampleRate === ctx.sampleRate) {
    return pinkNoiseBuffer;
  }
  const length = ctx.sampleRate * 4;
  const buffer = ctx.createBuffer(2, length, ctx.sampleRate);
  for (let ch = 0; ch < 2; ch += 1) {
    const output = buffer.getChannelData(ch);
    let b0 = 0;
    let b1 = 0;
    let b2 = 0;
    let b3 = 0;
    let b4 = 0;
    let b5 = 0;
    let b6 = 0;
    for (let i = 0; i < length; i += 1) {
      const white = Math.random() * 2 - 1;
      b0 = 0.99886 * b0 + white * 0.0555179;
      b1 = 0.99332 * b1 + white * 0.0750759;
      b2 = 0.96900 * b2 + white * 0.1538520;
      b3 = 0.86650 * b3 + white * 0.3104856;
      b4 = 0.55000 * b4 + white * 0.5329522;
      b5 = -0.7616 * b5 - white * 0.0168980;
      output[i] = (b0 + b1 + b2 + b3 + b4 + b5 + b6 + white * 0.5362) * 0.06;
      b6 = white * 0.115926;
    }
  }
  pinkNoiseBuffer = buffer;
  return buffer;
}

function volumeToGain(volume: number, preset: AmbientPreset): number {
  const normalized = sanitizeVolume(volume) / 100;
  const baseScale =
    preset === 'rain'
      ? 0.55
      : preset === 'waves'
        ? 0.52
        : preset === 'cosmos'
          ? 0.24
          : 0.22;
  return Math.max(0.0001, Math.pow(normalized, 1.3) * baseScale);
}

export type SoftSoundKind = 'tap' | 'toggleOn' | 'toggleOff' | 'scale';

export function playSoftSound(kind: SoftSoundKind = 'tap'): void {
  const ctx = getAudioContext();
  if (!ctx) return;

  const now = ctx.currentTime;

  const playTone = (freq: number, startOffset: number, duration: number, peak: number) => {
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(freq, now + startOffset);
    gain.gain.setValueAtTime(0.0001, now + startOffset);
    gain.gain.exponentialRampToValueAtTime(peak, now + startOffset + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + startOffset + duration);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now + startOffset);
    osc.stop(now + startOffset + duration + 0.02);
  };

  if (kind === 'tap') {
    playTone(460, 0, 0.09, 0.032);
  } else if (kind === 'scale') {
    playTone(523.25, 0, 0.11, 0.036);
  } else if (kind === 'toggleOn') {
    playTone(392.0, 0, 0.14, 0.038); // G4
    playTone(523.25, 0.07, 0.22, 0.042); // C5
  } else {
    playTone(440.0, 0, 0.13, 0.032); // A4
    playTone(329.63, 0.06, 0.2, 0.028); // E4
  }
}

// Acordes serenos (Cmaj7 -> Fmaj7 -> Amin7 -> G6)
const FOCUS_CHORDS: ReadonlyArray<ReadonlyArray<number>> = [
  [130.81, 196.0, 246.94, 329.63], // C3, G3, B3, E4
  [174.61, 220.0, 261.63, 329.63], // F3, A3, C4, E4
  [110.0, 164.81, 220.0, 261.63], // A2, E3, A3, C4
  [146.83, 196.0, 246.94, 329.63], // D3/G6
];

// Acordes espaciales flotantes (Am9 -> Fmaj9 -> Cmaj9 -> Em7)
const COSMOS_CHORDS: ReadonlyArray<ReadonlyArray<number>> = [
  [55.0, 110.0, 164.81, 246.94, 329.63], // A1, A2, E3, B3, E4
  [87.31, 130.81, 164.81, 220.0, 329.63], // F2, C3, E3, A3, E4
  [65.41, 130.81, 196.0, 246.94, 293.66], // C2, C3, G3, B3, D4
  [82.41, 123.47, 164.81, 246.94, 293.66], // E2, B2, E3, B3, D4
];

// Notas pentatónicas cristalinas para destellos cósmicos
const STAR_CHIMES = [523.25, 587.33, 659.25, 783.99, 880.0, 987.77, 1174.66];

interface AmbientSession {
  preset: AmbientPreset;
  master: GainNode;
  sources: Array<OscillatorNode | AudioBufferSourceNode>;
  nodes: AudioNode[];
  timers: number[];
  disposed: boolean;
}

let ambient: AmbientSession | null = null;
let lastVolume = 65;

function disposeSession(session: AmbientSession, fadeSeconds = 0.25): void {
  if (session.disposed) return;
  session.disposed = true;
  session.timers.forEach((id) => window.clearInterval(id));
  session.timers.forEach((id) => window.clearTimeout(id));
  if (!sharedCtx) return;

  const now = sharedCtx.currentTime;
  try {
    session.master.gain.cancelScheduledValues(now);
    session.master.gain.setTargetAtTime(0.0001, now, fadeSeconds);
  } catch {
    // Ignore teardown errors
  }

  window.setTimeout(() => {
    session.sources.forEach((src) => {
      try {
        src.stop();
        src.disconnect();
      } catch {
        // Already stopped
      }
    });
    session.nodes.forEach((node) => {
      try {
        node.disconnect();
      } catch {
        // Already disconnected
      }
    });
    try {
      session.master.disconnect();
    } catch {
      // Already disconnected
    }
  }, Math.round(fadeSeconds * 4200));
}

function buildCosmosSession(ctx: AudioContext, master: GainNode): AmbientSession {
  const now = ctx.currentTime;
  const sources: Array<OscillatorNode | AudioBufferSourceNode> = [];
  const nodes: AudioNode[] = [];
  const timers: number[] = [];

  const filter = ctx.createBiquadFilter();
  filter.type = 'lowpass';
  filter.frequency.setValueAtTime(460, now);
  filter.Q.setValueAtTime(0.9, now);
  filter.connect(master);
  nodes.push(filter);

  // LFO lento para dar respiración espacial al filtro
  const lfo = ctx.createOscillator();
  const lfoGain = ctx.createGain();
  lfo.type = 'sine';
  lfo.frequency.setValueAtTime(0.06, now);
  lfoGain.gain.setValueAtTime(190, now);
  lfo.connect(lfoGain);
  lfoGain.connect(filter.frequency);
  lfo.start(now);
  sources.push(lfo);
  nodes.push(lfoGain);

  const padOscs: OscillatorNode[] = [];
  COSMOS_CHORDS[0].forEach((freq, idx) => {
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = idx <= 1 ? 'sine' : 'triangle';
    osc.frequency.setValueAtTime(freq, now);
    osc.detune.setValueAtTime(idx === 0 ? 0 : idx % 2 === 0 ? 6 : -6, now);
    g.gain.setValueAtTime(idx === 0 ? 0.34 : idx === 1 ? 0.24 : 0.14, now);
    osc.connect(g);
    g.connect(filter);
    osc.start(now);
    padOscs.push(osc);
    sources.push(osc);
    nodes.push(g);
  });

  // Cambio lento y sedoso de acordes cada 10s
  let chordIndex = 0;
  const chordTimer = window.setInterval(() => {
    if (!sharedCtx || session.disposed) return;
    chordIndex = (chordIndex + 1) % COSMOS_CHORDS.length;
    const nextChord = COSMOS_CHORDS[chordIndex];
    const t = sharedCtx.currentTime;
    padOscs.forEach((osc, i) => {
      osc.frequency.setTargetAtTime(nextChord[i], t, 2.1);
    });
  }, 10000);
  timers.push(chordTimer);

  // Destellos cristalinos ocasionales (estrellas sonoras suaves)
  const playChime = () => {
    if (!sharedCtx || session.disposed) return;
    const t = sharedCtx.currentTime;
    const freq = STAR_CHIMES[Math.floor(Math.random() * STAR_CHIMES.length)];
    const chimeOsc = sharedCtx.createOscillator();
    const chimeGain = sharedCtx.createGain();
    chimeOsc.type = 'sine';
    chimeOsc.frequency.setValueAtTime(freq, t);
    chimeGain.gain.setValueAtTime(0.0001, t);
    chimeGain.gain.exponentialRampToValueAtTime(0.085, t + 0.08);
    chimeGain.gain.exponentialRampToValueAtTime(0.0001, t + 3.4);
    chimeOsc.connect(chimeGain);
    chimeGain.connect(master);
    chimeOsc.start(t);
    chimeOsc.stop(t + 3.5);
  };

  const scheduleNextChime = () => {
    if (session.disposed) return;
    const delay = 4200 + Math.random() * 4400;
    const tid = window.setTimeout(() => {
      playChime();
      scheduleNextChime();
    }, delay);
    timers.push(tid);
  };

  const session: AmbientSession = {
    preset: 'cosmos',
    master,
    sources,
    nodes,
    timers,
    disposed: false,
  };

  timers.push(window.setTimeout(() => playChime(), 1600));
  scheduleNextChime();
  return session;
}

function buildFocusSession(ctx: AudioContext, master: GainNode): AmbientSession {
  const now = ctx.currentTime;
  const sources: Array<OscillatorNode | AudioBufferSourceNode> = [];
  const nodes: AudioNode[] = [];
  const timers: number[] = [];

  const filter = ctx.createBiquadFilter();
  filter.type = 'lowpass';
  filter.frequency.setValueAtTime(560, now);
  filter.Q.setValueAtTime(0.7, now);
  filter.connect(master);
  nodes.push(filter);

  const lfo = ctx.createOscillator();
  const lfoGain = ctx.createGain();
  lfo.type = 'sine';
  lfo.frequency.setValueAtTime(0.1, now);
  lfoGain.gain.setValueAtTime(110, now);
  lfo.connect(lfoGain);
  lfoGain.connect(filter.frequency);
  lfo.start(now);
  sources.push(lfo);
  nodes.push(lfoGain);

  const oscs = FOCUS_CHORDS[0].map((freq, idx) => {
    const osc = ctx.createOscillator();
    const voiceGain = ctx.createGain();
    osc.type = idx === 0 ? 'sine' : 'triangle';
    osc.frequency.setValueAtTime(freq, now);
    osc.detune.setValueAtTime(idx === 0 ? 0 : idx % 2 === 0 ? 5 : -5, now);
    voiceGain.gain.setValueAtTime(idx === 0 ? 0.38 : 0.22, now);
    osc.connect(voiceGain);
    voiceGain.connect(filter);
    osc.start(now);
    sources.push(osc);
    nodes.push(voiceGain);
    return osc;
  });

  let chordIndex = 0;
  const chordTimer = window.setInterval(() => {
    if (!sharedCtx || session.disposed) return;
    chordIndex = (chordIndex + 1) % FOCUS_CHORDS.length;
    const chord = FOCUS_CHORDS[chordIndex];
    const t = sharedCtx.currentTime;
    oscs.forEach((osc, i) => {
      osc.frequency.setTargetAtTime(chord[i], t, 1.5);
    });
  }, 7500);
  timers.push(chordTimer);

  const session: AmbientSession = {
    preset: 'focus',
    master,
    sources,
    nodes,
    timers,
    disposed: false,
  };
  return session;
}

function buildRainSession(ctx: AudioContext, master: GainNode): AmbientSession {
  const now = ctx.currentTime;
  const sources: Array<OscillatorNode | AudioBufferSourceNode> = [];
  const nodes: AudioNode[] = [];

  const rainSrc = ctx.createBufferSource();
  rainSrc.buffer = getPinkNoiseBuffer(ctx);
  rainSrc.loop = true;

  const highpass = ctx.createBiquadFilter();
  highpass.type = 'highpass';
  highpass.frequency.setValueAtTime(180, now);

  const lowpass = ctx.createBiquadFilter();
  lowpass.type = 'lowpass';
  lowpass.frequency.setValueAtTime(1350, now);

  const rainGain = ctx.createGain();
  rainGain.gain.setValueAtTime(0.85, now);

  rainSrc.connect(highpass);
  highpass.connect(lowpass);
  lowpass.connect(rainGain);
  rainGain.connect(master);
  rainSrc.start(now);

  // Pequeña variación natural de intensidad de lluvia
  const lfo = ctx.createOscillator();
  const lfoGain = ctx.createGain();
  lfo.type = 'sine';
  lfo.frequency.setValueAtTime(0.11, now);
  lfoGain.gain.setValueAtTime(280, now);
  lfo.connect(lfoGain);
  lfoGain.connect(lowpass.frequency);
  lfo.start(now);

  // Cama cálida muy suave detrás de la lluvia
  const warm = ctx.createOscillator();
  const warmGain = ctx.createGain();
  warm.type = 'sine';
  warm.frequency.setValueAtTime(110, now);
  warmGain.gain.setValueAtTime(0.06, now);
  warm.connect(warmGain);
  warmGain.connect(master);
  warm.start(now);

  sources.push(rainSrc, lfo, warm);
  nodes.push(highpass, lowpass, rainGain, lfoGain, warmGain);

  return {
    preset: 'rain',
    master,
    sources,
    nodes,
    timers: [],
    disposed: false,
  };
}

function buildWavesSession(ctx: AudioContext, master: GainNode): AmbientSession {
  const now = ctx.currentTime;
  const sources: Array<OscillatorNode | AudioBufferSourceNode> = [];
  const nodes: AudioNode[] = [];

  const noise = ctx.createBufferSource();
  noise.buffer = getPinkNoiseBuffer(ctx);
  noise.loop = true;

  const filter = ctx.createBiquadFilter();
  filter.type = 'lowpass';
  filter.frequency.setValueAtTime(420, now);
  filter.Q.setValueAtTime(0.6, now);

  const waveGain = ctx.createGain();
  waveGain.gain.setValueAtTime(0.58, now);

  // Olas lentas de ~11 segundos
  const waveLfo = ctx.createOscillator();
  const waveFreqMod = ctx.createGain();
  const waveAmpMod = ctx.createGain();
  waveLfo.type = 'sine';
  waveLfo.frequency.setValueAtTime(0.09, now);
  waveFreqMod.gain.setValueAtTime(360, now);
  waveAmpMod.gain.setValueAtTime(0.32, now);

  waveLfo.connect(waveFreqMod);
  waveFreqMod.connect(filter.frequency);
  waveLfo.connect(waveAmpMod);
  waveAmpMod.connect(waveGain.gain);

  noise.connect(filter);
  filter.connect(waveGain);
  waveGain.connect(master);

  noise.start(now);
  waveLfo.start(now);

  sources.push(noise, waveLfo);
  nodes.push(filter, waveGain, waveFreqMod, waveAmpMod);

  return {
    preset: 'waves',
    master,
    sources,
    nodes,
    timers: [],
    disposed: false,
  };
}

export function updateAmbientVolume(volume: number): void {
  lastVolume = sanitizeVolume(volume);
  if (!ambient || !sharedCtx || ambient.disposed) return;
  const now = sharedCtx.currentTime;
  ambient.master.gain.cancelScheduledValues(now);
  ambient.master.gain.setTargetAtTime(volumeToGain(lastVolume, ambient.preset), now, 0.12);
}

export function setAmbientMusic(
  enabled: boolean,
  preset: AmbientPreset = 'cosmos',
  volume = lastVolume,
): void {
  const safePreset = sanitizePreset(preset);
  lastVolume = sanitizeVolume(volume);

  if (!enabled) {
    if (!ambient) return;
    const active = ambient;
    ambient = null;
    disposeSession(active, 0.25);
    return;
  }

  const ctx = getAudioContext();
  if (!ctx) return;

  // Mismo preset ya sonando: solo ajusta suavemente el volumen
  if (ambient && ambient.preset === safePreset && !ambient.disposed) {
    const now = ctx.currentTime;
    ambient.master.gain.cancelScheduledValues(now);
    ambient.master.gain.setTargetAtTime(volumeToGain(lastVolume, safePreset), now, 0.35);
    return;
  }

  // Cambio de preset: fade-out del anterior y arranque suave del nuevo
  if (ambient) {
    const previous = ambient;
    ambient = null;
    disposeSession(previous, 0.2);
  }

  const now = ctx.currentTime;
  const master = ctx.createGain();
  master.gain.setValueAtTime(0.0001, now);
  master.connect(ctx.destination);

  if (safePreset === 'cosmos') {
    ambient = buildCosmosSession(ctx, master);
  } else if (safePreset === 'rain') {
    ambient = buildRainSession(ctx, master);
  } else if (safePreset === 'waves') {
    ambient = buildWavesSession(ctx, master);
  } else {
    ambient = buildFocusSession(ctx, master);
  }

  // Entrada progresiva suave y agradable
  master.gain.setTargetAtTime(volumeToGain(lastVolume, safePreset), now, 0.65);
}
