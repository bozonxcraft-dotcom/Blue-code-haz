import React, {useCallback, useEffect, useRef, useState} from 'react';
import {createPortal} from 'react-dom';
import {
  ChevronRight,
  EyeOff,
  Lock,
  Move,
  RefreshCw,
  Settings,
  ShieldCheck,
  Sparkles,
  X,
} from 'lucide-react';
import {agentLogin, probeAgentStatus} from '../lib/agentClient';
import {useDialogA11y} from '../lib/useDialogA11y';
import {
  WOLF_OPEN_ONBOARDING_EVENT,
  WOLF_SAFE_SPOTS,
  WOLF_UPDATED_EVENT,
  clampWolfPosition,
  getDayGreetingCard,
  getMoodMeta,
  getToneMeta,
  getToolAdviceCards,
  getTrivialPhraseCards,
  loadWolfState,
  pickRandomPhraseCard,
  resolveAutoMood,
  saveWolfState,
  type WolfGender,
  type WolfMascotState,
  type WolfMood,
  type WolfPhrase,
  type WolfPhraseKind,
  type WolfTone,
} from '../lib/wolfMascot';
import type {AppView} from './AppHeader';
import {BlueWolfSvg, type WolfIdleAction, type WolfReaction} from './BlueWolfAvatar';

export interface BlueWolfCompanionProps {
  activeView: AppView;
  agentAwake: boolean;
  desktopMode: boolean;
  adminActive: boolean;
  overlayBlocked?: boolean;
  hideLauncher?: boolean;
  dialogOpen?: boolean;
  onDialogOpenChange?: (open: boolean) => void;
  onAdminToken: (token: string) => void;
  onOpenAdminPanel: () => void;
  onOpenMascotSettings: () => void;
}

const TONE_OPTIONS: ReadonlyArray<WolfTone> = ['amable', 'equilibrado', 'acido'];

const CURIOUS_FACTS: ReadonlyArray<string> = [
  '¿Sabías? Los lobos pueden oler hasta 100 veces mejor que una persona.',
  'Dato curioso: el primer «bug» de computadora fue una polilla real en 1947.',
  '¿Sabías? Una contraseña de 14 caracteres al azar es miles de veces más fuerte que una de 8.',
  'Dato curioso: el nombre «Wi-Fi» no significa nada técnico; solo se eligió para sonar pegajoso.',
  '¿Sabías? Un lobo puede mover sus orejas hacia un sonido en menos de un segundo.',
  'Dato curioso: Blue Codet guarda tus herramientas en el navegador para abrir sin internet.',
  '¿Sabías? Los perros y lobos sueñan igual que nosotros y a veces mueven las patas dormidos.',
  'Dato curioso: el 90% de los errores en código empiezan por una coma, llave o espacio.',
];

const REACTION_LINES: Record<Exclude<WolfReaction, 'none'>, Record<WolfTone, ReadonlyArray<string>>> = {
  mareado: {
    amable: ['¡Uy! Todo me da vueltas…', '¡Despacio, que me mareo!'],
    equilibrado: ['¡Quieto! Me confundiste con una licuadora.', '¡Uff! Veo dos botones de guardar…'],
    acido: ['¿Ya terminaste de batirme o falta azúcar?', 'Si así tratas tus archivos, con razón fallan.'],
  },
  enojado: {
    amable: ['¡Oye! Eso sí me dio coraje.', 'Trátame con cariño, por favor.'],
    equilibrado: ['¡Basta de sacudirme! ¡Grrr!', 'Un tirón más y me siento encima de tu menú.'],
    acido: ['¡Suéltame antes de que te esconda el respaldo!', '¡Grrr! Ya entendí quién es el problema aquí.'],
  },
  asustado: {
    amable: ['¡Ayy! ¡Qué susto me diste!', '¡Cuidado, casi me caigo!'],
    equilibrado: ['¡Whoa! ¡Eso fue demasiado rápido!', '¡Mis orejas se quedaron atrás del susto!'],
    acido: ['¡Me lanzaste como archivo temporal!', '¡Casi me desinstalas del susto!'],
  },
};

const hitR = (x: number, y: number, r: DOMRect) => x + 52 > r.left && x < r.right + 4 && y + 52 > r.top && y < r.bottom + 4;
const blockedRs = () => typeof document === 'undefined' ? [] : [...document.querySelectorAll('.bcos-topbar,.bcos-dock,.bcos-sidebar--open,[role="dialog"],button[aria-label*="Blogguer"]')].map((e) => e.getBoundingClientRect()).filter((r) => r.width > 0);
const sideMinX = (vw: number) => {
  const s = vw >= 768 ? document.querySelector('.bcos-sidebar') : null;
  return s ? s.getBoundingClientRect().right + 8 : 8;
};

function avoidCollisions(xPct: number, yPct: number, desktopMode: boolean): {xPct: number; yPct: number} {
  const b = clampWolfPosition(xPct, yPct, desktopMode);
  if (typeof window === 'undefined') return b;
  const vw = window.innerWidth || 1024, vh = window.innerHeight || 768, mx = sideMinX(vw);
  let x = Math.max(mx, Math.min(vw - 58, (b.xPct / 100) * vw)), y = (b.yPct / 100) * vh;
  for (const r of blockedRs()) {
    if (!hitR(x, y, r)) continue;
    if (r.top > vh * 0.5) y = Math.min(y, r.top - 56);
    else if (r.bottom < vh * 0.25) y = Math.max(y, r.bottom + 8);
    else x = x + 24 < r.left + r.width / 2 ? Math.max(mx, r.left - 56) : Math.min(vw - 58, r.right + 8);
  }
  return clampWolfPosition((x / vw) * 100, (y / vh) * 100, desktopMode);
}

function findCardPerch(cur: {xPct: number; yPct: number}, desktopMode: boolean): {xPct: number; yPct: number} | null {
  if (typeof document === 'undefined') return null;
  const vw = window.innerWidth || 1024, vh = window.innerHeight || 768, mx = sideMinX(vw), br = blockedRs();
  const raw: Array<[number, number]> = [[mx,66],[vw-60,66],[vw/2-24,66],[mx,vh*.44],[vw-60,vh*.44],[mx,vh*.68],[vw-60,vh*.64]];
  document.querySelectorAll('.bcos-window,main section,main article').forEach((n) => {
    if (n.closest('[role="dialog"],[role="menu"]')) return;
    const r = n.getBoundingClientRect();
    if (r.width >= 110 && r.height >= 56 && r.top >= 54 && r.top <= vh - 120)
      raw.push([r.left + 12, Math.max(58, r.top - 48)], [r.right - 72, Math.max(58, r.top - 48)], [r.left - 56, r.top + 8], [r.right + 8, r.top + 8]);
  });
  const ok = raw
    .filter(([x, y]) => x >= mx - 2 && x <= vw - 56 && y >= 54 && y <= vh - 110 && !br.some((r) => hitR(x, y, r)))
    .map(([x, y]) => clampWolfPosition((x / vw) * 100, (y / vh) * 100, desktopMode))
    .filter((c) => Math.hypot(c.xPct - cur.xPct, c.yPct - cur.yPct) >= 12);
  return ok.length ? ok[Math.floor(Math.random() * ok.length)] : null;
}

function pickLine(list: ReadonlyArray<string>): string {
  return list[Math.floor(Math.random() * list.length)] ?? list[0] ?? '';
}

export const BlueWolfCompanion: React.FC<BlueWolfCompanionProps> = ({
  activeView,
  desktopMode,
  adminActive,
  overlayBlocked = false,
  hideLauncher = false,
  dialogOpen,
  onDialogOpenChange,
  onAdminToken,
  onOpenAdminPanel,
  onOpenMascotSettings,
}) => {
  const [state, setState] = useState<WolfMascotState>(() => loadWolfState());
  const [onboardingOpen, setOnboardingOpen] = useState<boolean>(
    () => !loadWolfState().setupDone && !loadWolfState().dismissed,
  );
  const [pendingGender, setPendingGender] = useState<WolfGender>(() => loadWolfState().gender);
  const [pendingTone, setPendingTone] = useState<WolfTone>(() => loadWolfState().tone);

  const [internalBubbleOpen, setInternalBubbleOpen] = useState(false);
  const bubbleOpen = typeof dialogOpen === 'boolean' ? dialogOpen : internalBubbleOpen;
  const setBubbleOpen = useCallback(
    (next: boolean) => {
      if (typeof dialogOpen !== 'boolean') setInternalBubbleOpen(next);
      onDialogOpenChange?.(next);
    },
    [dialogOpen, onDialogOpenChange],
  );
  const [tonePickerOpen, setTonePickerOpen] = useState(false);
  const [clockTick, setClockTick] = useState(0);
  const [phraseCard, setPhraseCard] = useState<WolfPhrase | null>(null);
  const [idleAction, setIdleAction] = useState<WolfIdleAction>('none');
  const [idlePaused, setIdlePaused] = useState(false);
  const [wanderPos, setWanderPos] = useState<{xPct: number; yPct: number} | null>(null);
  const [facingLeft, setFacingLeft] = useState(false);
  const [isDragging, setIsDragging] = useState(false);
  const [reactMood, setReactMood] = useState<WolfMood | null>(null);
  const [reaction, setReaction] = useState<WolfReaction>('none');
  const [miniToast, setMiniToast] = useState<{
    tag: string;
    text: string;
    mood: WolfMood;
  } | null>(null);
  const [tabVisible, setTabVisible] = useState<boolean>(
    () => typeof document === 'undefined' || document.visibilityState === 'visible',
  );
  const lastIdleActionRef = useRef<string>('none');
  const idleCountRef = useRef(0);
  const lastFactRef = useRef('');
  const lastGestureAtRef = useRef(0);
  const lastToastAtRef = useRef(0);
  const reactionTimerRef = useRef(0);
  const emotionResetRef = useRef(0);
  const toastTimerRef = useRef(0);
  const wanderPosRef = useRef<{xPct: number; yPct: number} | null>(null);
  wanderPosRef.current = wanderPos;
  const stateRef = useRef<WolfMascotState>(state);
  stateRef.current = state;
  const idlePausedRef = useRef(idlePaused);
  idlePausedRef.current = idlePaused;
  const bubbleOpenRef = useRef(bubbleOpen);
  bubbleOpenRef.current = bubbleOpen;
  const adminBarOpenRef = useRef(false);
  const onboardingOpenRef = useRef(onboardingOpen);
  onboardingOpenRef.current = onboardingOpen;
  const prevContextRef = useRef<{
    view: AppView;
    gender: WolfGender;
    tone: WolfTone;
    allowExJokes: boolean;
  }>({
    view: activeView,
    gender: state.gender,
    tone: state.tone,
    allowExJokes: state.allowExJokes,
  });

  // Triple llamada para abrir la barra segura de acceso administrador
  const callTimestampsRef = useRef<number[]>([]);
  const [adminBarOpen, setAdminBarOpen] = useState(false);
  const [adminInput, setAdminInput] = useState('');
  const [adminBusy, setAdminBusy] = useState(false);
  const [adminMsg, setAdminMsg] = useState<{type: 'ok' | 'error' | 'info'; text: string} | null>(null);
  adminBarOpenRef.current = adminBarOpen;

  // Arrastre suave (mouse/táctil) con detección de sacudida, velocidad y posición exacta
  const dragRef = useRef<{
    pointerId: number;
    startX: number;
    startY: number;
    originXPct: number;
    originYPct: number;
    lastX: number;
    lastY: number;
    prevClientX: number;
    prevClientY: number;
    prevTime: number;
    lastDirX: number;
    lastDirY: number;
    shakeCount: number;
    lastSpeed: number;
    liveEmotion: WolfReaction;
    moved: boolean;
  } | null>(null);
  const wolfBtnRef = useRef<HTMLButtonElement | null>(null);
  const onboardRef = useRef<HTMLDivElement | null>(null);

  const persist = useCallback((next: WolfMascotState) => {
    setState(next);
    saveWolfState(next);
  }, []);

  // Sincronización en vivo cuando el usuario cambia ajustes o repite la bienvenida desde «Mascota»
  useEffect(() => {
    const onUpdated = (e: Event) => {
      const custom = e as CustomEvent<WolfMascotState>;
      const next = custom.detail ?? loadWolfState();
      const prev = stateRef.current;
      if (!next.visible) {
        setIdleAction('none');
        setIdlePaused(true);
        setWanderPos(null);
      } else if (!prev.visible && next.visible) {
        setIdlePaused(false);
      }
      if (prev.xPct !== next.xPct || prev.yPct !== next.yPct) {
        setWanderPos(null);
      }
      setState(next);
    };
    const onOpenOnboarding = () => {
      const latest = loadWolfState();
      setState(latest);
      setPendingGender(latest.gender);
      setPendingTone(latest.tone);
      setBubbleOpen(false);
      setIdleAction('none');
      setIdlePaused(false);
      setWanderPos(null);
      setOnboardingOpen(true);
    };
    window.addEventListener(WOLF_UPDATED_EVENT, onUpdated);
    window.addEventListener(WOLF_OPEN_ONBOARDING_EVENT, onOpenOnboarding);
    return () => {
      window.removeEventListener(WOLF_UPDATED_EVENT, onUpdated);
      window.removeEventListener(WOLF_OPEN_ONBOARDING_EVENT, onOpenOnboarding);
    };
  }, [setBubbleOpen]);

  // Pausa las animaciones autónomas cuando la pestaña queda oculta
  useEffect(() => {
    const onVisibility = () => {
      const visible = document.visibilityState === 'visible';
      setTabVisible(visible);
      if (!visible) setIdleAction('none');
    };
    document.addEventListener('visibilitychange', onVisibility);
    return () => document.removeEventListener('visibilitychange', onVisibility);
  }, []);

  // Reajusta la posición si cambia Modo Escritorio o el tamaño de ventana
  useEffect(() => {
    const syncBounds = () => {
      setWanderPos(null);
      const latest = stateRef.current;
      const clamped = clampWolfPosition(latest.xPct, latest.yPct, desktopMode);
      if (clamped.xPct !== latest.xPct || clamped.yPct !== latest.yPct) {
        persist({...latest, xPct: clamped.xPct, yPct: clamped.yPct});
      }
    };
    syncBounds();
    window.addEventListener('resize', syncBounds);
    return () => window.removeEventListener('resize', syncBounds);
  }, [desktopMode, persist]);

  const clearMiniToast = useCallback(() => {
    window.clearTimeout(toastTimerRef.current);
    window.clearTimeout(emotionResetRef.current);
    toastTimerRef.current = 0;
    emotionResetRef.current = 0;
    setMiniToast(null);
    setReactMood(null);
    setReaction('none');
  }, []);

  const showMiniToast = useCallback(
    (tag: string, text: string, mood: WolfMood, durationMs = 5600) => {
      window.clearTimeout(toastTimerRef.current);
      setMiniToast({tag, text, mood});
      setReactMood(mood);
      lastToastAtRef.current = Date.now();
      toastTimerRef.current = window.setTimeout(() => {
        toastTimerRef.current = 0;
        setMiniToast(null);
        setReactMood(null);
      }, durationMs);
    },
    [],
  );

  const reducedMotion = useCallback(
    () =>
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches,
    [],
  );

  const triggerMove = useCallback(
    (mode: 'walk' | 'run', minStep: number, maxStep: number, durationMs: number) => {
      if (reducedMotion()) return false;
      const curr = wanderPosRef.current ?? {
        xPct: stateRef.current.xPct,
        yPct: stateRef.current.yPct,
      };
      const goLeft = curr.xPct > 56 ? true : curr.xPct < 24 ? false : Math.random() < 0.5;
      const stepX = minStep + Math.random() * (maxStep - minStep);
      const target = avoidCollisions(
        curr.xPct + (goLeft ? -stepX : stepX),
        curr.yPct + (Math.random() - 0.5) * 28,
        desktopMode,
      );
      if (Math.hypot(target.xPct - curr.xPct, target.yPct - curr.yPct) < 5) return false;
      window.clearTimeout(reactionTimerRef.current);
      setFacingLeft(target.xPct < curr.xPct);
      setWanderPos(target);
      setIdleAction(mode);
      reactionTimerRef.current = window.setTimeout(() => {
        setIdleAction('none');
      }, durationMs);
      return true;
    },
    [desktopMode, reducedMotion],
  );

  const triggerGesture = useCallback(
    (action: WolfIdleAction, mood?: WolfMood, durationMs = 1900) => {
      if (mood) setReactMood(mood);
      if (!reducedMotion()) {
        window.clearTimeout(reactionTimerRef.current);
        setIdleAction(action);
        reactionTimerRef.current = window.setTimeout(() => {
          setIdleAction('none');
          if (!toastTimerRef.current) setReactMood(null);
        }, durationMs);
      } else if (mood) {
        window.clearTimeout(reactionTimerRef.current);
        reactionTimerRef.current = window.setTimeout(() => setReactMood(null), durationMs);
      }
      lastGestureAtRef.current = Date.now();
    },
    [reducedMotion],
  );

  const triggerEmotion = useCallback(
    (next: Exclude<WolfReaction, 'none'>, durationMs = 3200, customText?: string) => {
      window.clearTimeout(emotionResetRef.current);
      setReaction(next);
      setIdleAction('none');
      const tone = stateRef.current.tone;
      const tag = next === 'enojado' ? '¡Enojado!' : next === 'mareado' ? '¡Mareado!' : '¡Qué susto!';
      const mood: WolfMood = next === 'enojado' ? 'acido' : next === 'asustado' ? 'alerta' : 'triste';
      showMiniToast(tag, customText ?? pickLine(REACTION_LINES[next][tone]), mood, durationMs);
      emotionResetRef.current = window.setTimeout(() => {
        setReaction('none');
      }, durationMs);
    },
    [showMiniToast],
  );

  useEffect(() => {
    return () => {
      window.clearTimeout(reactionTimerRef.current);
      window.clearTimeout(toastTimerRef.current);
      window.clearTimeout(emotionResetRef.current);
    };
  }, []);

  // Observa acciones del usuario (clics, copiar, archivos, Ctrl+K, scroll) para reaccionar con emociones y gestos
  useEffect(() => {
    const canReact = () =>
      stateRef.current.setupDone &&
      stateRef.current.visible &&
      !idlePausedRef.current &&
      !bubbleOpenRef.current &&
      !adminBarOpenRef.current &&
      !onboardingOpenRef.current &&
      !dragRef.current;

    const onDocClick = (e: MouseEvent) => {
      if (!canReact()) return;
      const el = (e.target as HTMLElement | null)?.closest?.('button, a, [role="tab"]');
      if (!el || wolfBtnRef.current?.contains(el)) return;
      const now = Date.now();
      if (now - lastGestureAtRef.current < 1500) return;

      const label = `${el.getAttribute('aria-label') || ''} ${el.textContent || ''}`
        .trim()
        .toLowerCase();
      const tone = stateRef.current.tone;

      if (/borrar|eliminar|limpiar|quitar|cerrar/.test(label)) {
        triggerGesture('scratch', tone === 'acido' ? 'acido' : 'alerta', 1700);
        if (now - lastToastAtRef.current > 8000) {
          showMiniToast(
            '¡Ojo!',
            tone === 'acido'
              ? 'Borrando sin miedo… espero que hayas hecho respaldo.'
              : 'Buen cuidado al limpiar: verifica antes de borrar.',
            'alerta',
            4400,
          );
        }
      } else if (/copiar|descargar|exportar|guardar/.test(label)) {
        triggerGesture('hop', 'feliz', 1600);
        if (now - lastToastAtRef.current > 7500) {
          showMiniToast(
            '¡Bien!',
            tone === 'acido'
              ? 'Por fin guardas algo. Ya me estaba dando ansiedad.'
              : '¡Excelente! Respaldar y guardar te ahorra sustos.',
            'feliz',
            4400,
          );
        }
      } else if (/analizar|escanear|verificar|revisar|auditar|doctor/.test(label)) {
        triggerGesture('wave', 'alerta', 1700);
        if (now - lastToastAtRef.current > 8000) {
          showMiniToast(
            'Observando',
            tone === 'acido'
              ? 'Sacando la lupa… a ver qué sorpresas escondes hoy.'
              : 'Revisando contigo paso a paso con la lupa lista.',
            'alerta',
            4400,
          );
        }
      } else if (/generar|formatear|minificar|unir|separar|convertir/.test(label)) {
        triggerGesture('hop', 'estudiando', 1500);
      } else if (/tema|calma|escritorio|modo/.test(label)) {
        triggerGesture('wave', 'amable', 1500);
      } else {
        triggerGesture(Math.random() < 0.5 ? 'hop' : 'wave', undefined, 1300);
      }
    };

    const onCopy = () => {
      if (!canReact()) return;
      triggerGesture('hop', 'feliz', 1500);
      if (Date.now() - lastToastAtRef.current > 8000) {
        showMiniToast('¡Copiado!', 'Listo en tu portapapeles.', 'feliz', 3200);
      }
    };

    const onFileChange = (e: Event) => {
      if (!canReact()) return;
      const target = e.target as HTMLInputElement | null;
      if (target?.type !== 'file' || !target.files?.length) return;
      triggerGesture('bark', 'alerta', 1800);
      const tone = stateRef.current.tone;
      showMiniToast(
        'Archivo detectado',
        tone === 'acido'
          ? '¡Guau! Archivo nuevo. Mejor pásalo por el Doctor antes.'
          : '¡Guau! Vi un archivo nuevo; revísalo con calma antes de abrir.',
        'alerta',
        5000,
      );
    };

    const onKeyDown = (e: KeyboardEvent) => {
      if (!canReact()) return;
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        triggerGesture('hop', 'estudiando', 1500);
        if (Date.now() - lastToastAtRef.current > 9000) {
          showMiniToast('Atajo pro', 'Ctrl+K abierto: salta rápido entre modos.', 'estudiando', 3600);
        }
      }
    };

    let lastScroll = 0;
    const onScroll = () => {
      if (!canReact()) return;
      const now = Date.now();
      if (now - lastScroll < 14000 || now - lastGestureAtRef.current < 4000) return;
      lastScroll = now;
      triggerGesture(Math.random() < 0.5 ? 'scratch' : 'wave', undefined, 1500);
    };

    document.addEventListener('click', onDocClick, {passive: true});
    document.addEventListener('copy', onCopy, {passive: true});
    document.addEventListener('change', onFileChange, {passive: true});
    document.addEventListener('keydown', onKeyDown, {passive: true});
    window.addEventListener('scroll', onScroll, {passive: true});
    return () => {
      document.removeEventListener('click', onDocClick);
      document.removeEventListener('copy', onCopy);
      document.removeEventListener('change', onFileChange);
      document.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('scroll', onScroll);
    };
  }, [showMiniToast, triggerGesture]);

  // Acciones autónomas en reposo: correr, caminar, saludar, rascarse la oreja, ladrar y chistes esporádicos.
  // Se detienen por completo al ocultar/minimizar, cerrar (X), abrir burbuja o arrastrar.
  useEffect(() => {
    const canAct =
      state.setupDone &&
      state.visible &&
      !bubbleOpen &&
      !overlayBlocked &&
      !adminBarOpen &&
      !onboardingOpen &&
      !idlePaused &&
      !isDragging &&
      tabVisible;

    if (!canAct) {
      setIdleAction('none');
      return;
    }

    let nextTimer = 0;
    let endTimer = 0;
    let cancelled = false;

    const scheduleNext = (delayMs: number) => {
      nextTimer = window.setTimeout(() => {
        if (cancelled) return;
        idleCountRef.current += 1;

        // Cada ~3 ciclos lanza un dato curioso o un chiste en el tono elegido
        if (idleCountRef.current % 3 === 0) {
          const st = stateRef.current;
          const sendFact = idleCountRef.current % 6 === 0;
          if (sendFact) {
            const candidates = CURIOUS_FACTS.filter((f) => f !== lastFactRef.current);
            const fact = pickLine(candidates.length > 0 ? candidates : CURIOUS_FACTS);
            lastFactRef.current = fact;
            showMiniToast('Dato curioso', fact, 'estudiando', 6200);
          } else {
            const card = pickRandomPhraseCard(
              getTrivialPhraseCards(st.gender, st.tone, st.allowExJokes),
              phraseCard?.text,
            );
            setPhraseCard(card);
            showMiniToast(
              `Humor · ${getToneMeta(st.tone).short}`,
              card.text,
              card.mood,
              6400,
            );
          }
          if (!reducedMotion()) {
            setIdleAction(sendFact ? 'wave' : 'hop');
            endTimer = window.setTimeout(() => {
              if (cancelled) return;
              setIdleAction('none');
              scheduleNext(6200 + Math.random() * 2400);
            }, 1900);
          } else {
            scheduleNext(7800 + Math.random() * 2400);
          }
          return;
        }

        if (reducedMotion()) {
          scheduleNext(7000);
          return;
        }

        const pool: ReadonlyArray<WolfIdleAction> = ['jump', 'run', 'walk', 'scratch', 'bark', 'wave'];
        const options = pool.filter((act) => act !== lastIdleActionRef.current);
        let picked = options[Math.floor(Math.random() * options.length)] ?? 'jump';

        if (picked === 'jump') {
          const curr = wanderPosRef.current ?? {
            xPct: stateRef.current.xPct,
            yPct: stateRef.current.yPct,
          };
          const perch = findCardPerch(curr, desktopMode);
          if (perch) {
            setFacingLeft(perch.xPct < curr.xPct);
            setWanderPos(perch);
            setIdleAction('jump');
            lastIdleActionRef.current = 'jump';
            if (Math.random() < 0.45 && Date.now() - lastToastAtRef.current > 9000) {
              showMiniToast(
                'Explorando',
                pickLine([
                  '¡Salto de bloque en bloque!',
                  'Desde aquí arriba vigilo mejor.',
                  '¡Aterrizaje perfecto!',
                ]),
                'feliz',
                3400,
              );
            }
            endTimer = window.setTimeout(() => {
              if (cancelled) return;
              setIdleAction('none');
              scheduleNext(5000 + Math.random() * 2200);
            }, 900);
            return;
          }
          picked = 'run';
        }

        if (picked === 'run' || picked === 'walk') {
          const isRun = picked === 'run';
          const moved = triggerMove(
            picked,
            isRun ? 20 : 11,
            isRun ? 34 : 20,
            isRun ? 2000 : 2450,
          );
          if (moved) {
            lastIdleActionRef.current = picked;
            endTimer = window.setTimeout(() => {
              if (cancelled) return;
              scheduleNext(5400 + Math.random() * 2400);
            }, isRun ? 2100 : 2550);
            return;
          }
          picked = 'bark';
        }

        lastIdleActionRef.current = picked;
        setIdleAction(picked);
        const duration = picked === 'scratch' ? 2100 : 1750;
        endTimer = window.setTimeout(() => {
          if (cancelled) return;
          setIdleAction('none');
          scheduleNext(3600 + Math.random() * 1900);
        }, duration);
      }, delayMs);
    };

    scheduleNext(1600);
    return () => {
      cancelled = true;
      window.clearTimeout(nextTimer);
      window.clearTimeout(endTimer);
    };
  }, [
    state.setupDone,
    state.visible,
    bubbleOpen,
    overlayBlocked,
    adminBarOpen,
    onboardingOpen,
    idlePaused,
    isDragging,
    tabVisible,
    desktopMode,
    phraseCard?.text,
    reducedMotion,
    showMiniToast,
    triggerMove,
  ]);

  // Refresco liviano cada 5 min para transición natural a modo dormilón de noche
  useEffect(() => {
    const id = window.setInterval(() => setClockTick((n) => n + 1), 300_000);
    return () => window.clearInterval(id);
  }, []);

  // Regla de una sola superposición abierta: cierra bienvenida si se abre otro panel
  useEffect(() => {
    if (overlayBlocked && onboardingOpen) {
      setOnboardingOpen(false);
    }
  }, [overlayBlocked, onboardingOpen]);

  const closeOnboarding = useCallback(() => {
    setOnboardingOpen(false);
    persist({...state, dismissed: true});
  }, [persist, state]);

  useDialogA11y(onboardingOpen, onboardRef, closeOnboarding);

  const refreshPhrase = useCallback(
    (kind: WolfPhraseKind, st: WolfMascotState = stateRef.current, exclude?: string) => {
      if (kind === 'dia') {
        setPhraseCard(getDayGreetingCard(st.gender, st.tone, st.allowExJokes));
      } else if (kind === 'herramienta') {
        setPhraseCard(
          pickRandomPhraseCard(
            getToolAdviceCards(activeView, st.gender, st.tone, st.allowExJokes),
            exclude,
          ),
        );
      } else {
        setPhraseCard(
          pickRandomPhraseCard(
            getTrivialPhraseCards(st.gender, st.tone, st.allowExJokes),
            exclude,
          ),
        );
      }
    },
    [activeView],
  );

  // Observa el cambio de función activa o tono: actualiza emoción, corre y da consejo breve incluso con la burbuja cerrada
  useEffect(() => {
    const prev = prevContextRef.current;
    const viewChanged = prev.view !== activeView;
    const prefsChanged =
      prev.gender !== state.gender ||
      prev.tone !== state.tone ||
      prev.allowExJokes !== state.allowExJokes;

    prevContextRef.current = {
      view: activeView,
      gender: state.gender,
      tone: state.tone,
      allowExJokes: state.allowExJokes,
    };

    if (viewChanged) {
      const tip = pickRandomPhraseCard(
        getToolAdviceCards(activeView, state.gender, state.tone, state.allowExJokes),
      );
      setPhraseCard(tip);
      if (state.setupDone && state.visible && !idlePaused && !bubbleOpen) {
        triggerMove('run', 16, 30, 1950);
        showMiniToast('Consejo', tip.text, tip.mood, 5800);
      }
    } else if (prefsChanged) {
      const currentKind = phraseCard?.kind ?? 'dia';
      if (bubbleOpen) {
        refreshPhrase(currentKind, state);
      } else if (state.setupDone && state.visible && !idlePaused) {
        const card = getDayGreetingCard(state.gender, state.tone, state.allowExJokes);
        setPhraseCard(card);
        showMiniToast(`Tono · ${getToneMeta(state.tone).short}`, card.text, card.mood, 5000);
      }
    }
  }, [
    activeView,
    state.gender,
    state.tone,
    state.allowExJokes,
    state.setupDone,
    state.visible,
    idlePaused,
    bubbleOpen,
    phraseCard?.kind,
    refreshPhrase,
    showMiniToast,
    triggerMove,
    state,
  ]);

  const handleConfirmOnboarding = () => {
    const latest = stateRef.current;
    const next: WolfMascotState = {
      ...latest,
      setupDone: true,
      dismissed: false,
      visible: true,
      gender: pendingGender,
      tone: pendingTone,
    };
    prevContextRef.current = {
      view: activeView,
      gender: next.gender,
      tone: next.tone,
      allowExJokes: next.allowExJokes,
    };
    persist(next);
    setIdleAction('none');
    setIdlePaused(false);
    setWanderPos(null);
    clearMiniToast();
    setOnboardingOpen(false);
    setPhraseCard(getDayGreetingCard(next.gender, next.tone, next.allowExJokes));
    setBubbleOpen(true);
  };

  const handleWolfCall = () => {
    const now = Date.now();
    const recent = callTimestampsRef.current.filter((t) => now - t < 2500);
    recent.push(now);
    callTimestampsRef.current = recent;

    if (recent.length >= 3) {
      callTimestampsRef.current = [];
      clearMiniToast();
      setBubbleOpen(true);
      setAdminBarOpen(true);
      setAdminMsg({
        type: 'info',
        text: 'Escribe la contraseña de tu servidor local para activar el modo administrador.',
      });
      return;
    }

    if (!bubbleOpen) {
      clearMiniToast();
      refreshPhrase('dia', stateRef.current);
      setBubbleOpen(true);
    } else {
      const nextKind: WolfPhraseKind =
        phraseCard?.kind === 'trivial' ? 'herramienta' : 'trivial';
      refreshPhrase(nextKind, stateRef.current, phraseCard?.text);
    }
  };

  const handleCycleSpot = () => {
    const base = wanderPosRef.current ?? {xPct: state.xPct, yPct: state.yPct};
    const idx = WOLF_SAFE_SPOTS.findIndex(
      (s) => Math.abs(s.xPct - base.xPct) < 8 && Math.abs(s.yPct - base.yPct) < 8,
    );
    const nextSpot = WOLF_SAFE_SPOTS[(idx + 1) % WOLF_SAFE_SPOTS.length];
    const pos = clampWolfPosition(nextSpot.xPct, nextSpot.yPct, desktopMode);
    setIdleAction('none');
    setIdlePaused(false);
    setWanderPos(null);
    persist({...state, xPct: pos.xPct, yPct: pos.yPct});
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLButtonElement>) => {
    if (e.button !== 0 && e.pointerType === 'mouse') return;
    const startPos = wanderPosRef.current ?? {
      xPct: stateRef.current.xPct,
      yPct: stateRef.current.yPct,
    };
    setIdleAction('none');
    dragRef.current = {
      pointerId: e.pointerId,
      startX: e.clientX,
      startY: e.clientY,
      originXPct: startPos.xPct,
      originYPct: startPos.yPct,
      lastX: startPos.xPct,
      lastY: startPos.yPct,
      prevClientX: e.clientX,
      prevClientY: e.clientY,
      prevTime: performance.now(),
      lastDirX: 0,
      lastDirY: 0,
      shakeCount: 0,
      lastSpeed: 0,
      liveEmotion: 'none',
      moved: false,
    };
    e.currentTarget.setPointerCapture(e.pointerId);
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLButtonElement>) => {
    const drag = dragRef.current;
    if (!drag || drag.pointerId !== e.pointerId) return;
    const dx = e.clientX - drag.startX;
    const dy = e.clientY - drag.startY;
    if (!drag.moved && Math.hypot(dx, dy) > 6) {
      drag.moved = true;
      setWanderPos(null);
      setIsDragging(true);
    }
    if (!drag.moved) return;

    // Física de sacudida: detecta cambios bruscos de dirección y velocidad
    const now = performance.now();
    const stepX = e.clientX - drag.prevClientX;
    const stepY = e.clientY - drag.prevClientY;
    const dt = Math.max(8, now - drag.prevTime);
    drag.lastSpeed = Math.hypot(stepX, stepY) / dt;
    if (Math.abs(stepX) > 10) {
      const dirX = Math.sign(stepX);
      if (drag.lastDirX !== 0 && dirX !== drag.lastDirX) drag.shakeCount += 1;
      drag.lastDirX = dirX;
      drag.prevClientX = e.clientX;
      drag.prevTime = now;
    }
    if (Math.abs(stepY) > 10) {
      const dirY = Math.sign(stepY);
      if (drag.lastDirY !== 0 && dirY !== drag.lastDirY) drag.shakeCount += 1;
      drag.lastDirY = dirY;
      drag.prevClientY = e.clientY;
      drag.prevTime = now;
    }
    if (drag.shakeCount >= 6 && drag.liveEmotion !== 'enojado') {
      drag.liveEmotion = 'enojado';
      triggerEmotion('enojado', 3400);
    } else if (drag.shakeCount >= 3 && drag.liveEmotion === 'none') {
      drag.liveEmotion = 'mareado';
      triggerEmotion('mareado', 3200);
    }

    const vw = window.innerWidth || 1024;
    const vh = window.innerHeight || 768;
    const pos = clampWolfPosition(
      drag.originXPct + (dx / vw) * 100,
      drag.originYPct + (dy / vh) * 100,
      desktopMode,
    );
    drag.lastX = pos.xPct;
    drag.lastY = pos.yPct;
    setState((prev) => ({...prev, xPct: pos.xPct, yPct: pos.yPct}));
  };

  const handlePointerUp = (e: React.PointerEvent<HTMLButtonElement>) => {
    const drag = dragRef.current;
    if (!drag || drag.pointerId !== e.pointerId) return;
    dragRef.current = null;
    setIsDragging(false);
    if (e.currentTarget.hasPointerCapture(e.pointerId)) {
      e.currentTarget.releasePointerCapture(e.pointerId);
    }
    if (drag.moved) {
      const next = {...stateRef.current, xPct: drag.lastX, yPct: drag.lastY};
      setIdlePaused(false);
      persist(next);
      if (drag.liveEmotion === 'enojado') {
        triggerEmotion('enojado', 3400);
      } else if (drag.liveEmotion === 'mareado') {
        triggerEmotion('mareado', 3200);
      } else if (drag.lastSpeed > 1.25 || drag.lastY < 22) {
        triggerEmotion('asustado', 2900);
      }
    } else {
      handleWolfCall();
    }
  };

  const handleArrowNudge = (e: React.KeyboardEvent<HTMLButtonElement>) => {
    const step = e.shiftKey ? 8 : 3;
    let dx = 0;
    let dy = 0;
    if (e.key === 'ArrowLeft') dx = -step;
    else if (e.key === 'ArrowRight') dx = step;
    else if (e.key === 'ArrowUp') dy = -step;
    else if (e.key === 'ArrowDown') dy = step;
    else return;
    e.preventDefault();
    const base = wanderPosRef.current ?? {xPct: state.xPct, yPct: state.yPct};
    const pos = clampWolfPosition(base.xPct + dx, base.yPct + dy, desktopMode);
    setIdleAction('none');
    setIdlePaused(false);
    setWanderPos(null);
    persist({...state, xPct: pos.xPct, yPct: pos.yPct});
  };

  const handleAdminSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const value = adminInput.trim();
    if (!value) {
      setAdminMsg({type: 'error', text: 'Escribe la contraseña de tu servidor local.'});
      return;
    }
    setAdminBusy(true);
    setAdminMsg(null);
    try {
      const probe = await probeAgentStatus(null);
      if (!probe.available) {
        setAdminMsg({
          type: 'info',
          text: 'En web o Netlify no corre el servidor local. Ejecuta «npm run agent» en tu PC.',
        });
        return;
      }
      if (!probe.authConfigured) {
        setAdminMsg({
          type: 'info',
          text: 'Primero crea tu contraseña en Ajustes → Agente (mínimo 8 caracteres).',
        });
        return;
      }
      const nextToken = await agentLogin(value);
      setAdminInput('');
      onAdminToken(nextToken);
      setAdminMsg({
        type: 'ok',
        text: 'Modo administrador activo.',
      });
    } catch (err) {
      setAdminMsg({
        type: 'error',
        text: err instanceof Error ? err.message : 'No se pudo verificar el acceso.',
      });
    } finally {
      setAdminBusy(false);
    }
  };

  const handleQuickTone = (nextTone: WolfTone) => {
    const latest = stateRef.current;
    if (latest.tone === nextTone) return;
    const next: WolfMascotState = {
      ...latest,
      setupDone: true,
      dismissed: false,
      tone: nextTone,
    };
    persist(next);
    const currentKind = phraseCard?.kind ?? 'dia';
    refreshPhrase(currentKind, next);
  };

  const renderedPos = wanderPos ?? {xPct: state.xPct, yPct: state.yPct};
  const openLeftSide = renderedPos.xPct >= 78;
  const openBelow = renderedPos.yPct < 38;

  // clockTick fuerza reevaluación nocturna cada 5 min sin escribir en disco
  const nowDate = clockTick >= 0 ? new Date() : new Date();
  const autoMood = resolveAutoMood(activeView, state.tone, nowDate);
  const currentMood = bubbleOpen && phraseCard ? phraseCard.mood : autoMood;
  const onboardingMood = resolveAutoMood(activeView, pendingTone, nowDate);
  const activeKind: WolfPhraseKind = phraseCard?.kind ?? 'dia';
  const kindLabel =
    activeKind === 'dia'
      ? 'Saludo del día'
      : activeKind === 'herramienta'
        ? 'Consejo'
        : 'Frase trivial';

  // Pantalla de elección inicial (Hombre / Mujer) antes de activar a Robetbot
  if (onboardingOpen && !overlayBlocked) {
    return (
      <div
        className="bc-glass-backdrop bc-glass-backdrop--center bc-fade-in"
        role="presentation"
        onClick={closeOnboarding}
      >
        <div
          ref={onboardRef}
          role="dialog"
          aria-modal="true"
          aria-labelledby="wolf-onboard-title"
          className="bc-glass-sheet bc-sheet-in max-w-sm"
          onClick={(e) => e.stopPropagation()}
        >
          <div className="bc-sheet-handle" aria-hidden="true" />
          <div className="bc-sheet-header">
            <div className="flex items-center gap-3">
              <BlueWolfSvg tone={pendingTone} mood={onboardingMood} size={44} />
              <div>
                <h2 id="wolf-onboard-title" className="text-base font-bold" style={{color: 'var(--text-primary)'}}>
                  Robetbot
                </h2>
                <p className="text-xs" style={{color: 'var(--text-secondary)'}}>
                  Tu acompañante azul offline
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={closeOnboarding}
              aria-label="Cerrar presentación"
              className="bc-icon-btn"
            >
              <X className="h-5 w-5" aria-hidden="true" />
            </button>
          </div>

          <div className="bc-sheet-body">
            <p className="text-sm leading-relaxed" style={{color: 'var(--text-secondary)'}}>
              Elige cómo quieres que te hable. Luego podrás cambiarlo en Ajustes → Mascota.
            </p>

            <div className="space-y-2">
              <p className="bc-section-label">Perfil</p>
              <div className="bc-grid-2" role="group" aria-label="Elegir perfil">
                {([
                  {id: 'hombre', label: 'Hombre', sub: '«ella»'},
                  {id: 'mujer', label: 'Mujer', sub: '«él»'},
                ] as const).map((opt) => {
                  const active = pendingGender === opt.id;
                  return (
                    <button
                      key={opt.id}
                      type="button"
                      aria-pressed={active}
                      onClick={() => setPendingGender(opt.id)}
                      className={`bc-choice-btn flex-col gap-0.5 py-2.5 ${active ? 'bc-choice-btn--active' : ''}`}
                    >
                      <span className="text-sm font-semibold">
                        {active ? `✓ ${opt.label}` : opt.label}
                      </span>
                      <span className="text-xs font-normal" style={{color: 'var(--text-secondary)'}}>
                        {opt.sub}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="space-y-2">
              <p className="bc-section-label">Tono</p>
              <div className="grid grid-cols-3 gap-2" role="group" aria-label="Elegir tono inicial">
                {TONE_OPTIONS.map((t) => {
                  const active = pendingTone === t;
                  return (
                    <button
                      key={t}
                      type="button"
                      aria-pressed={active}
                      onClick={() => setPendingTone(t)}
                      className={`bc-choice-btn px-2 text-xs ${active ? 'bc-choice-btn--active' : ''}`}
                    >
                      {active ? `✓ ${getToneMeta(t).short}` : getToneMeta(t).short}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          <div className="bc-sheet-footer bc-grid-2">
            <button
              type="button"
              onClick={closeOnboarding}
              className="bc-choice-btn"
            >
              Ahora no
            </button>
            <button
              type="button"
              onClick={handleConfirmOnboarding}
              className="btn-primary min-h-[44px] w-full text-sm font-semibold"
            >
              Activar
            </button>
          </div>
        </div>
      </div>
    );
  }

  // Botón discreto para mostrar de nuevo a Robetbot si fue ocultado
  if (!state.setupDone || !state.visible) {
    if (hideLauncher && !bubbleOpen) return null;
    return (
      <button
        type="button"
        onClick={() => {
          if (!state.setupDone) setOnboardingOpen(true);
          else {
            setIdleAction('none');
            setIdlePaused(false);
            persist({...state, visible: true});
          }
        }}
        aria-hidden={overlayBlocked || undefined}
        tabIndex={overlayBlocked ? -1 : undefined}
        aria-label="Mostrar mascota Robetbot"
        title="Mostrar Robetbot"
        className={`bc-glass-panel fixed left-3 z-30 flex min-h-[48px] items-center gap-2 px-3 text-xs font-semibold transition-all duration-150 ${
          desktopMode
            ? 'bottom-[calc(4.75rem+env(safe-area-inset-bottom,0px))]'
            : 'bottom-[calc(5.25rem+env(safe-area-inset-bottom,0px))] lg:bottom-5'
        } ${overlayBlocked ? 'pointer-events-none scale-95 opacity-0' : 'opacity-100'}`}
        style={{
          color: 'var(--accent-text)',
        }}
      >
        <Sparkles className="h-4 w-4 shrink-0" aria-hidden="true" />
        <span className="hidden sm:inline">Robetbot</span>
      </button>
    );
  }

  return (
    <div
      aria-hidden={overlayBlocked || undefined}
      className={`fixed z-30 transition-opacity duration-150 ${
        overlayBlocked ? 'pointer-events-none opacity-0' : 'opacity-100'
      }`}
      style={{
        left: `${renderedPos.xPct}%`,
        top: `${renderedPos.yPct}%`,
        touchAction: 'none',
        transition:
          !isDragging && idleAction === 'jump'
            ? 'left 0.82s cubic-bezier(0.22, 1, 0.36, 1), top 0.82s cubic-bezier(0.22, 1, 0.36, 1), opacity 150ms ease'
            : !isDragging && idleAction === 'run'
              ? 'left 1.85s cubic-bezier(0.35, 0, 0.25, 1), top 1.85s ease-in-out, opacity 150ms ease'
              : !isDragging && idleAction === 'walk'
                ? 'left 2.3s ease-in-out, top 2.3s ease-in-out, opacity 150ms ease'
                : 'opacity 150ms ease',
      }}
    >
      {bubbleOpen &&
        typeof document !== 'undefined' &&
        createPortal(
          <div
            className="bc-glass-backdrop bc-glass-backdrop--center bc-fade-in"
            role="presentation"
            onMouseDown={(e) => {
              if (e.target === e.currentTarget) {
                setIdleAction('none');
                setIdlePaused(true);
                clearMiniToast();
                setTonePickerOpen(false);
                setBubbleOpen(false);
                wolfBtnRef.current?.focus();
              }
            }}
          >
            <div
              role="dialog"
              aria-modal="true"
              aria-label="Robetbot"
              onKeyDown={(e) => {
                if (e.key === 'Escape') {
                  if (tonePickerOpen) {
                    setTonePickerOpen(false);
                    return;
                  }
                  setIdleAction('none');
                  setIdlePaused(true);
                  clearMiniToast();
                  setBubbleOpen(false);
                  wolfBtnRef.current?.focus();
                }
              }}
              className="bc-glass-sheet bc-sheet-in"
              style={{
                borderColor: adminActive ? '#10B981' : 'var(--bc-glass-border)',
              }}
            >
              <div className="bc-sheet-handle" aria-hidden="true" />
              <div className="bc-sheet-header">
                <div className="flex min-w-0 items-center gap-3">
                  <BlueWolfSvg tone={state.tone} mood={currentMood} size={40} />
                  <div className="min-w-0">
                    <div className="flex items-center gap-1.5">
                      <h2 className="truncate text-base font-bold" style={{color: 'var(--text-primary)'}}>
                        Robetbot
                      </h2>
                      {adminActive && (
                        <ShieldCheck className="h-4 w-4 shrink-0 text-emerald-500" aria-label="Administrador activo" />
                      )}
                    </div>
                    <p className="truncate text-xs" style={{color: 'var(--text-secondary)'}}>
                      {getToneMeta(state.tone).short} · {getMoodMeta(currentMood).label} · {kindLabel}
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setIdleAction('none');
                    setIdlePaused(true);
                    clearMiniToast();
                    setTonePickerOpen(false);
                    setBubbleOpen(false);
                    wolfBtnRef.current?.focus();
                  }}
                  aria-label="Cerrar mensaje de Robetbot"
                  className="bc-icon-btn shrink-0"
                >
                  <X className="h-5 w-5" aria-hidden="true" />
                </button>
              </div>

              <div className="bc-sheet-body">
                {/* Mensaje con contraste WCAG AA */}
                <p
                  key={phraseCard?.text ?? 'default'}
                  aria-live="polite"
                  className="rounded-xl border p-4 text-sm leading-relaxed"
                  style={{
                    backgroundColor: 'var(--bc-glass-bg-subtle)',
                    borderColor: 'var(--bc-glass-border)',
                    color: 'var(--text-primary)',
                  }}
                >
                  {phraseCard?.text ??
                    getDayGreetingCard(state.gender, state.tone, state.allowExJokes).text}
                </p>

                {/* Acciones principales en cuadrícula pareja de 2 columnas (>=44px) */}
                <section aria-label="Frases de Robetbot" className="space-y-2">
                  <p className="bc-section-label">Frases</p>
                  <div className="bc-grid-2">
                    <button
                      type="button"
                      aria-pressed={activeKind === 'dia'}
                      onClick={() => refreshPhrase('dia', stateRef.current)}
                      className={`bc-choice-btn ${activeKind === 'dia' ? 'bc-choice-btn--active' : ''}`}
                    >
                      <span>{activeKind === 'dia' ? '✓ Día' : 'Día'}</span>
                    </button>
                    <button
                      type="button"
                      aria-pressed={activeKind === 'herramienta'}
                      onClick={() => refreshPhrase('herramienta', stateRef.current, phraseCard?.text)}
                      className={`bc-choice-btn ${activeKind === 'herramienta' ? 'bc-choice-btn--active' : ''}`}
                    >
                      <span>{activeKind === 'herramienta' ? '✓ Consejo' : 'Consejo'}</span>
                    </button>
                    <button
                      type="button"
                      aria-pressed={activeKind === 'trivial'}
                      onClick={() => refreshPhrase('trivial', stateRef.current, phraseCard?.text)}
                      className={`bc-choice-btn ${activeKind === 'trivial' ? 'bc-choice-btn--active' : ''}`}
                    >
                      <RefreshCw className="h-4 w-4 shrink-0" aria-hidden="true" />
                      <span>{activeKind === 'trivial' ? '✓ Otra frase' : 'Otra frase'}</span>
                    </button>
                    <button
                      type="button"
                      aria-expanded={tonePickerOpen}
                      onClick={() => setTonePickerOpen((v) => !v)}
                      className={`bc-choice-btn ${tonePickerOpen ? 'bc-choice-btn--active' : ''}`}
                    >
                      <span>{tonePickerOpen ? '✓ Tono' : 'Cambiar tono'}</span>
                    </button>
                  </div>
                </section>

                {tonePickerOpen && (
                  <div
                    className="grid grid-cols-3 gap-2"
                    role="group"
                    aria-label="Cambiar tono rápido"
                  >
                    {TONE_OPTIONS.map((t) => {
                      const active = state.tone === t;
                      return (
                        <button
                          key={t}
                          type="button"
                          aria-pressed={active}
                          onClick={() => handleQuickTone(t)}
                          className={`bc-choice-btn px-2 text-xs ${active ? 'bc-choice-btn--active' : ''}`}
                        >
                          {active ? `✓ ${getToneMeta(t).short}` : getToneMeta(t).short}
                        </button>
                      );
                    })}
                  </div>
                )}

                {/* Controles de posición y ajustes en 2 columnas */}
                <section aria-label="Opciones de mascota" className="space-y-2">
                  <p className="bc-section-label">Opciones</p>
                  <div className="bc-grid-2">
                    <button
                      type="button"
                      onClick={handleCycleSpot}
                      className="bc-choice-btn"
                    >
                      <Move className="h-4 w-4 shrink-0" aria-hidden="true" />
                      <span>Mover</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setBubbleOpen(false);
                        setTonePickerOpen(false);
                        onOpenMascotSettings();
                      }}
                      className="bc-choice-btn"
                    >
                      <Settings className="h-4 w-4 shrink-0" aria-hidden="true" />
                      <span>Configurar</span>
                    </button>
                  </div>
                </section>

                {/* Barra segura de modo administrador (tras llamarla 3 veces) */}
                {adminBarOpen && (
                  <form
                    onSubmit={(e) => void handleAdminSubmit(e)}
                    className="space-y-2 border-t pt-3"
                    style={{borderColor: 'var(--bc-glass-border)'}}
                  >
                    <label className="flex items-center gap-1.5 text-xs font-semibold" style={{color: 'var(--text-primary)'}}>
                      <Lock className="h-3.5 w-3.5" aria-hidden="true" />
                      Acceso administrador
                    </label>
                    <div className="flex gap-2">
                      <input
                        type="password"
                        autoComplete="current-password"
                        value={adminInput}
                        onChange={(e) => setAdminInput(e.target.value)}
                        placeholder="Contraseña local"
                        aria-label="Contraseña de administrador del servidor local"
                        className="min-h-[44px] min-w-0 flex-1 rounded-xl border px-3 text-sm"
                        style={{
                          backgroundColor: 'var(--bc-glass-bg-subtle)',
                          borderColor: 'var(--bc-glass-border)',
                          color: 'var(--text-primary)',
                        }}
                      />
                      <button
                        type="submit"
                        disabled={adminBusy}
                        className="btn-primary min-h-[44px] px-4 text-sm font-semibold disabled:opacity-60"
                      >
                        Entrar
                      </button>
                    </div>
                    {adminMsg && (
                      <p
                        role="status"
                        className="text-xs leading-snug"
                        style={{
                          color:
                            adminMsg.type === 'ok'
                              ? 'var(--success-text)'
                              : adminMsg.type === 'error'
                                ? 'var(--danger-text)'
                                : 'var(--text-secondary)',
                        }}
                      >
                        {adminMsg.text}
                      </p>
                    )}
                  </form>
                )}

                {adminActive && (
                  <button
                    type="button"
                    onClick={() => {
                      setBubbleOpen(false);
                      onOpenAdminPanel();
                    }}
                    className="flex min-h-[44px] w-full items-center justify-center gap-1.5 rounded-xl bg-emerald-600 px-4 text-sm font-semibold text-white hover:bg-emerald-700"
                  >
                    <ShieldCheck className="h-4 w-4" aria-hidden="true" />
                    Panel admin
                    <ChevronRight className="h-4 w-4" aria-hidden="true" />
                  </button>
                )}
              </div>

              <div className="bc-sheet-footer">
                <button
                  type="button"
                  onClick={() => {
                    setIdleAction('none');
                    setIdlePaused(true);
                    setWanderPos(null);
                    clearMiniToast();
                    setTonePickerOpen(false);
                    setBubbleOpen(false);
                    persist({...state, visible: false});
                  }}
                  className="bc-choice-btn w-full"
                >
                  <EyeOff className="h-4 w-4 shrink-0" aria-hidden="true" />
                  <span>Ocultar mascota</span>
                </button>
              </div>
            </div>
          </div>,
          document.body,
        )}

      {/* Mini globo no bloqueante para consejos, reacciones y chistes esporádicos */}
      {miniToast && !bubbleOpen && !overlayBlocked && (
        <div
          aria-live="polite"
          className={`bc-glass-panel b3-popover-in pointer-events-none absolute z-10 w-[min(68vw,230px)] px-3 py-2 ${
            renderedPos.xPct > 45 ? 'right-0' : 'left-0'
          } ${openBelow ? 'top-[54px]' : 'bottom-[54px]'}`}
          style={{
            borderColor: 'var(--bc-active-border)',
          }}
        >
          <p className="text-[10px] font-bold tracking-wide uppercase" style={{color: 'var(--accent-text)'}}>
            {miniToast.tag}
          </p>
          <p className="mt-0.5 text-xs leading-snug" style={{color: 'var(--text-primary)'}}>
            {miniToast.text}
          </p>
        </div>
      )}

      {/* Aviso visual breve de ladrido (fuera del espejo horizontal para leerse siempre bien) */}
      {idleAction === 'bark' && !bubbleOpen && !miniToast && !overlayBlocked && (
        <span
          aria-hidden="true"
          className={`wolf-guau-pop pointer-events-none absolute -top-6 z-10 rounded-full border px-2 py-0.5 text-[11px] font-bold whitespace-nowrap shadow-sm ${
            openLeftSide ? 'right-0' : 'left-0'
          }`}
          style={{
            backgroundColor: 'var(--bg-surface)',
            borderColor: 'var(--accent)',
            color: 'var(--accent-text)',
          }}
        >
          ¡Guau!
        </span>
      )}

      {/* Nubecitas de polvo al correr por la pantalla */}
      {idleAction === 'run' && !bubbleOpen && !overlayBlocked && (
        <span
          aria-hidden="true"
          className={`pointer-events-none absolute bottom-1 z-0 flex items-end ${
            facingLeft ? '-right-3' : '-left-3'
          }`}
        >
          <span
            className="wolf-dust h-2 w-2 rounded-full"
            style={{backgroundColor: 'var(--accent)', opacity: 0.48}}
          />
          <span
            className="wolf-dust-2 -ml-1 mb-1 h-1.5 w-1.5 rounded-full"
            style={{backgroundColor: 'var(--accent)', opacity: 0.35}}
          />
        </span>
      )}

      {/* Mascota pequeña, sin círculo, con brillo suave flotando sobre el fondo liso */}
      {!hideLauncher && (
      <button
        ref={wolfBtnRef}
        type="button"
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onKeyDown={handleArrowNudge}
        aria-expanded={bubbleOpen}
        aria-label="Robetbot. Pulsa para hablar, arrastra para mover, pulsa 3 veces para acceso admin."
        title="Robetbot · Pulsa para hablar, arrastra para mover"
        className="flex h-12 w-12 cursor-grab items-center justify-center rounded-lg bg-transparent p-0 transition-transform active:cursor-grabbing active:scale-95 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent)]"
      >
        <span
          className="inline-flex transition-transform duration-300"
          style={{transform: facingLeft ? 'scaleX(-1)' : undefined}}
        >
          <BlueWolfSvg
            tone={state.tone}
            mood={reactMood ?? currentMood}
            idleAction={idleAction}
            reaction={reaction}
            adminActive={adminActive}
            size={48}
          />
        </span>
      </button>
      )}
    </div>
  );
};
