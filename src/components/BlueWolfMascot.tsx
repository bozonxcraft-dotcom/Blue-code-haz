import React, {useCallback, useEffect, useRef, useState} from 'react';
import {
  ChevronRight,
  EyeOff,
  Lock,
  Move,
  ShieldCheck,
  Sparkles,
  X,
} from 'lucide-react';
import {agentLogin, probeAgentStatus} from '../lib/agentClient';
import {useDialogA11y} from '../lib/useDialogA11y';
import {
  WOLF_UPDATED_EVENT,
  clampWolfPosition,
  getDayGreeting,
  getToneMeta,
  getToolAdvice,
  getTrivialPhrases,
  loadWolfState,
  pickRandomPhrase,
  saveWolfState,
  type WolfGender,
  type WolfMascotState,
  type WolfTone,
} from '../lib/wolfMascot';
import type {AppView} from './AppHeader';
import {BlueWolfSvg} from './BlueWolfAvatar';

export interface BlueWolfCompanionProps {
  activeView: AppView;
  agentAwake: boolean;
  desktopMode: boolean;
  adminActive: boolean;
  onAdminToken: (token: string) => void;
  onOpenAdminPanel: () => void;
}

const TONE_OPTIONS: ReadonlyArray<WolfTone> = ['amable', 'equilibrado', 'acido'];

const SAFE_SPOTS: ReadonlyArray<{xPct: number; yPct: number}> = [
  {xPct: 4, yPct: 80},
  {xPct: 4, yPct: 16},
  {xPct: 84, yPct: 16},
  {xPct: 4, yPct: 50},
];

export const BlueWolfCompanion: React.FC<BlueWolfCompanionProps> = ({
  activeView,
  desktopMode,
  adminActive,
  onAdminToken,
  onOpenAdminPanel,
}) => {
  const [state, setState] = useState<WolfMascotState>(() => loadWolfState());
  const [onboardingOpen, setOnboardingOpen] = useState<boolean>(
    () => !loadWolfState().setupDone && !loadWolfState().dismissed,
  );
  const [pendingGender, setPendingGender] = useState<WolfGender>(() => loadWolfState().gender);
  const [pendingTone, setPendingTone] = useState<WolfTone>(() => loadWolfState().tone);

  const [bubbleOpen, setBubbleOpen] = useState(false);
  const [phrase, setPhrase] = useState('');
  const [phraseKind, setPhraseKind] = useState<'dia' | 'herramienta' | 'trivial'>('dia');

  // Triple llamada para abrir la barra segura de acceso administrador
  const callTimestampsRef = useRef<number[]>([]);
  const [adminBarOpen, setAdminBarOpen] = useState(false);
  const [adminInput, setAdminInput] = useState('');
  const [adminBusy, setAdminBusy] = useState(false);
  const [adminMsg, setAdminMsg] = useState<{type: 'ok' | 'error' | 'info'; text: string} | null>(null);

  // Arrastre suave (mouse/táctil) con última posición exacta en ref
  const dragRef = useRef<{
    pointerId: number;
    startX: number;
    startY: number;
    originXPct: number;
    originYPct: number;
    lastX: number;
    lastY: number;
    moved: boolean;
  } | null>(null);
  const wolfBtnRef = useRef<HTMLButtonElement | null>(null);
  const onboardRef = useRef<HTMLDivElement | null>(null);

  const persist = useCallback((next: WolfMascotState) => {
    setState(next);
    saveWolfState(next);
  }, []);

  // Sincronización en vivo cuando el usuario cambia ajustes en «Configurar mascota»
  useEffect(() => {
    const onUpdated = (e: Event) => {
      const custom = e as CustomEvent<WolfMascotState>;
      if (custom.detail) setState(custom.detail);
      else setState(loadWolfState());
    };
    window.addEventListener(WOLF_UPDATED_EVENT, onUpdated);
    return () => window.removeEventListener(WOLF_UPDATED_EVENT, onUpdated);
  }, []);

  const closeOnboarding = useCallback(() => {
    setOnboardingOpen(false);
    persist({...state, dismissed: true});
  }, [persist, state]);

  useDialogA11y(onboardingOpen, onboardRef, closeOnboarding);

  const refreshPhrase = useCallback(
    (kind: 'dia' | 'herramienta' | 'trivial', st: WolfMascotState = state, exclude?: string) => {
      setPhraseKind(kind);
      if (kind === 'dia') {
        setPhrase(getDayGreeting(st.gender, st.tone));
      } else if (kind === 'herramienta') {
        setPhrase(pickRandomPhrase(getToolAdvice(activeView, st.gender, st.tone), exclude));
      } else {
        setPhrase(pickRandomPhrase(getTrivialPhrases(st.gender, st.tone), exclude));
      }
    },
    [activeView, state],
  );

  // Actualiza el consejo al cambiar de vista, perfil o tono con la burbuja abierta
  useEffect(() => {
    if (!bubbleOpen) return;
    setPhrase(getToolAdvice(activeView, state.gender, state.tone)[0]);
    setPhraseKind('herramienta');
  }, [activeView, state.gender, state.tone, bubbleOpen]);

  const handleConfirmOnboarding = () => {
    const next: WolfMascotState = {
      ...state,
      setupDone: true,
      dismissed: false,
      visible: true,
      gender: pendingGender,
      tone: pendingTone,
    };
    persist(next);
    setOnboardingOpen(false);
    setBubbleOpen(true);
    setPhrase(getDayGreeting(next.gender, next.tone));
    setPhraseKind('dia');
  };

  const handleWolfCall = () => {
    const now = Date.now();
    const recent = callTimestampsRef.current.filter((t) => now - t < 2500);
    recent.push(now);
    callTimestampsRef.current = recent;

    if (recent.length >= 3) {
      callTimestampsRef.current = [];
      setBubbleOpen(true);
      setAdminBarOpen(true);
      setAdminMsg({
        type: 'info',
        text: 'Escribe la contraseña de tu servidor local para activar el modo administrador.',
      });
      return;
    }

    if (!bubbleOpen) {
      setBubbleOpen(true);
      refreshPhrase('dia');
    } else {
      refreshPhrase(phraseKind === 'trivial' ? 'herramienta' : 'trivial', state, phrase);
    }
  };

  const handleCycleSpot = () => {
    const idx = SAFE_SPOTS.findIndex(
      (s) => Math.abs(s.xPct - state.xPct) < 8 && Math.abs(s.yPct - state.yPct) < 8,
    );
    const nextSpot = SAFE_SPOTS[(idx + 1) % SAFE_SPOTS.length];
    const pos = clampWolfPosition(nextSpot.xPct, nextSpot.yPct, desktopMode);
    persist({...state, xPct: pos.xPct, yPct: pos.yPct});
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLButtonElement>) => {
    if (e.button !== 0 && e.pointerType === 'mouse') return;
    dragRef.current = {
      pointerId: e.pointerId,
      startX: e.clientX,
      startY: e.clientY,
      originXPct: state.xPct,
      originYPct: state.yPct,
      lastX: state.xPct,
      lastY: state.yPct,
      moved: false,
    };
    e.currentTarget.setPointerCapture(e.pointerId);
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLButtonElement>) => {
    const drag = dragRef.current;
    if (!drag || drag.pointerId !== e.pointerId) return;
    const dx = e.clientX - drag.startX;
    const dy = e.clientY - drag.startY;
    if (Math.hypot(dx, dy) > 6) drag.moved = true;
    if (!drag.moved) return;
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
    if (e.currentTarget.hasPointerCapture(e.pointerId)) {
      e.currentTarget.releasePointerCapture(e.pointerId);
    }
    if (drag.moved) {
      const next = {...state, xPct: drag.lastX, yPct: drag.lastY};
      persist(next);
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
    const pos = clampWolfPosition(state.xPct + dx, state.yPct + dy, desktopMode);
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
          text: 'Servidor local apagado aquí. Inicia «npm run agent» en tu PC.',
        });
        return;
      }
      if (!probe.authConfigured) {
        setAdminMsg({
          type: 'info',
          text: 'Configura tu contraseña primero desde Ajustes → Agente.',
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

  const openLeftSide = state.xPct > 52;
  const openBelow = state.yPct < 36;

  // Pantalla de elección inicial (Hombre / Mujer) antes de activar a Robetbot
  if (onboardingOpen) {
    return (
      <div
        className="fixed inset-0 z-50 flex items-center justify-center bg-black/65 p-4"
        role="presentation"
        onClick={closeOnboarding}
      >
        <div
          ref={onboardRef}
          role="dialog"
          aria-modal="true"
          aria-labelledby="wolf-onboard-title"
          className="calm-surface b3-panel-in w-full max-w-sm p-6 shadow-2xl"
          style={{borderRadius: 'var(--radius-card)'}}
          onClick={(e) => e.stopPropagation()}
        >
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <BlueWolfSvg tone={pendingTone} size={46} />
              <div>
                <h2 id="wolf-onboard-title" className="text-base font-bold" style={{color: 'var(--text-primary)'}}>
                  Robetbot
                </h2>
                <p className="text-xs" style={{color: 'var(--text-muted)'}}>
                  Tu acompañante azul offline
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={closeOnboarding}
              aria-label="Cerrar presentación"
              className="flex h-9 w-9 items-center justify-center rounded-lg"
              style={{color: 'var(--text-secondary)'}}
            >
              <X className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>

          <p className="mt-4 text-sm leading-relaxed" style={{color: 'var(--text-secondary)'}}>
            Elige cómo quieres que te hable. Luego podrás cambiarlo en Ajustes → Mascota.
          </p>

          <div className="mt-4 grid grid-cols-2 gap-2.5" role="group" aria-label="Elegir perfil">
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
                  className="flex min-h-[54px] flex-col items-center justify-center border px-3 py-2 text-center transition-colors"
                  style={{
                    backgroundColor: active ? 'var(--accent-soft)' : 'var(--bg-subtle)',
                    borderColor: active ? 'var(--accent)' : 'var(--border-hairline)',
                    borderRadius: 'var(--radius-btn)',
                    color: active ? 'var(--accent-text)' : 'var(--text-primary)',
                  }}
                >
                  <span className="text-sm font-semibold">{opt.label}</span>
                  <span className="text-[11px]" style={{color: 'var(--text-muted)'}}>
                    {opt.sub}
                  </span>
                </button>
              );
            })}
          </div>

          <div className="mt-3 grid grid-cols-3 gap-2" role="group" aria-label="Elegir tono inicial">
            {TONE_OPTIONS.map((t) => {
              const active = pendingTone === t;
              return (
                <button
                  key={t}
                  type="button"
                  aria-pressed={active}
                  onClick={() => setPendingTone(t)}
                  className={`min-h-[40px] border px-2 text-xs font-semibold transition-colors ${active ? 'text-white' : ''}`}
                  style={{
                    backgroundColor: active ? 'var(--accent)' : 'var(--bg-subtle)',
                    borderColor: active ? 'var(--accent)' : 'var(--border-hairline)',
                    borderRadius: 'var(--radius-sm)',
                    color: active ? undefined : 'var(--text-primary)',
                  }}
                >
                  {getToneMeta(t).short}
                </button>
              );
            })}
          </div>

          <div className="mt-5 flex gap-2">
            <button
              type="button"
              onClick={handleConfirmOnboarding}
              className="btn-primary min-h-[44px] flex-1 text-sm font-semibold"
            >
              Activar
            </button>
            <button
              type="button"
              onClick={closeOnboarding}
              className="min-h-[44px] border px-4 text-xs font-semibold"
              style={{
                backgroundColor: 'var(--bg-subtle)',
                borderColor: 'var(--border-hairline)',
                borderRadius: 'var(--radius-btn)',
                color: 'var(--text-secondary)',
              }}
            >
              Ahora no
            </button>
          </div>
        </div>
      </div>
    );
  }

  // Botón discreto para mostrar de nuevo a Robetbot si fue ocultado
  if (!state.setupDone || !state.visible) {
    return (
      <button
        type="button"
        onClick={() => {
          if (!state.setupDone) setOnboardingOpen(true);
          else persist({...state, visible: true});
        }}
        aria-label="Mostrar mascota Robetbot"
        title="Mostrar Robetbot"
        className={`fixed left-3 z-30 flex h-10 items-center gap-1.5 border px-2.5 text-xs font-medium transition-opacity hover:opacity-100 ${
          desktopMode
            ? 'bottom-[calc(4.25rem+env(safe-area-inset-bottom,0px))]'
            : 'bottom-[calc(0.9rem+env(safe-area-inset-bottom,0px))]'
        }`}
        style={{
          backgroundColor: 'var(--bg-surface)',
          borderColor: 'var(--border-hairline)',
          borderRadius: 'var(--radius-btn)',
          color: 'var(--accent-text)',
          opacity: 0.9,
        }}
      >
        <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
        <span className="hidden sm:inline">Robetbot</span>
      </button>
    );
  }

  return (
    <div
      className="fixed z-30"
      style={{
        left: `${state.xPct}%`,
        top: `${state.yPct}%`,
        touchAction: 'none',
      }}
    >
      {bubbleOpen && (
        <div
          role="dialog"
          aria-label="Mensaje de Robetbot"
          onKeyDown={(e) => {
            if (e.key === 'Escape') {
              setBubbleOpen(false);
              wolfBtnRef.current?.focus();
            }
          }}
          className={`calm-surface b3-panel-in absolute w-[min(88vw,280px)] space-y-2.5 p-3 shadow-2xl ${
            openLeftSide ? 'right-0' : 'left-0'
          } ${openBelow ? 'top-12' : 'bottom-12'}`}
          style={{
            backgroundColor: 'var(--bg-surface)',
            borderColor: adminActive ? '#10B981' : 'var(--border-hairline)',
            borderRadius: 'var(--radius-card)',
          }}
        >
          {/* Nombre + tono + 3 iconos (mover, ocultar, cerrar) */}
          <div className="flex items-center justify-between gap-2">
            <div className="flex min-w-0 items-center gap-1.5">
              <span className="truncate text-xs font-bold" style={{color: 'var(--text-primary)'}}>
                Robetbot
              </span>
              <span className="text-[11px]" style={{color: 'var(--accent-text)'}}>
                · {getToneMeta(state.tone).short}
              </span>
              {adminActive && (
                <ShieldCheck className="h-3.5 w-3.5 shrink-0 text-emerald-500" aria-label="Administrador activo" />
              )}
            </div>

            <div className="flex shrink-0 items-center gap-1">
              <button
                type="button"
                onClick={handleCycleSpot}
                aria-label="Mover mascota a otra esquina"
                title="Mover"
                className="flex h-9 w-9 items-center justify-center rounded-lg border transition-colors hover:border-[var(--border-strong)]"
                style={{
                  backgroundColor: 'var(--bg-subtle)',
                  borderColor: 'var(--border-hairline)',
                  color: 'var(--text-secondary)',
                }}
              >
                <Move className="h-4 w-4" aria-hidden="true" />
              </button>
              <button
                type="button"
                onClick={() => persist({...state, visible: false})}
                aria-label="Ocultar mascota"
                title="Ocultar"
                className="flex h-9 w-9 items-center justify-center rounded-lg border transition-colors hover:border-[var(--border-strong)]"
                style={{
                  backgroundColor: 'var(--bg-subtle)',
                  borderColor: 'var(--border-hairline)',
                  color: 'var(--text-secondary)',
                }}
              >
                <EyeOff className="h-4 w-4" aria-hidden="true" />
              </button>
              <button
                type="button"
                onClick={() => {
                  setBubbleOpen(false);
                  wolfBtnRef.current?.focus();
                }}
                aria-label="Cerrar mensaje"
                title="Cerrar"
                className="flex h-9 w-9 items-center justify-center rounded-lg border transition-colors hover:border-[var(--border-strong)]"
                style={{
                  backgroundColor: 'var(--bg-subtle)',
                  borderColor: 'var(--border-hairline)',
                  color: 'var(--text-secondary)',
                }}
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>
          </div>

          <p
            aria-live="polite"
            className="text-xs leading-relaxed"
            style={{color: 'var(--text-secondary)'}}
          >
            {phrase || getDayGreeting(state.gender, state.tone)}
          </p>

          {/* Barra segura de modo administrador (tras llamarla 3 veces) */}
          {adminBarOpen && (
            <form
              onSubmit={(e) => void handleAdminSubmit(e)}
              className="space-y-2 border-t pt-2.5"
              style={{borderColor: 'var(--border-hairline)'}}
            >
              <label className="flex items-center gap-1.5 text-[11px] font-semibold" style={{color: 'var(--text-primary)'}}>
                <Lock className="h-3 w-3" aria-hidden="true" />
                Acceso administrador
              </label>
              <div className="flex gap-1.5">
                <input
                  type="password"
                  autoComplete="current-password"
                  value={adminInput}
                  onChange={(e) => setAdminInput(e.target.value)}
                  placeholder="Contraseña local"
                  aria-label="Contraseña de administrador del servidor local"
                  className="min-h-[34px] min-w-0 flex-1 border px-2.5 text-xs"
                  style={{
                    backgroundColor: 'var(--bg-subtle)',
                    borderColor: 'var(--border-hairline)',
                    borderRadius: 'var(--radius-sm)',
                    color: 'var(--text-primary)',
                  }}
                />
                <button
                  type="submit"
                  disabled={adminBusy}
                  className="btn-primary min-h-[34px] px-3 text-xs font-semibold disabled:opacity-60"
                >
                  Entrar
                </button>
              </div>
              {adminMsg && (
                <p
                  role="status"
                  className="text-[11px] leading-snug"
                  style={{
                    color:
                      adminMsg.type === 'ok'
                        ? 'var(--success-text)'
                        : adminMsg.type === 'error'
                          ? 'var(--danger-text)'
                          : 'var(--text-muted)',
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
              className="flex min-h-[34px] w-full items-center justify-center gap-1 rounded-lg bg-emerald-600 px-3 text-xs font-semibold text-white hover:bg-emerald-700"
            >
              <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
              Panel admin
              <ChevronRight className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
          )}
        </div>
      )}

      {/* Mascota pequeña, sin círculo, con brillo suave flotando sobre el fondo liso */}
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
        className="flex h-11 w-11 cursor-grab items-center justify-center rounded-lg bg-transparent p-0 transition-transform active:cursor-grabbing active:scale-95 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent)]"
      >
        <BlueWolfSvg tone={state.tone} adminActive={adminActive} size={40} />
      </button>
    </div>
  );
};
