import React, {useCallback, useEffect, useState} from 'react';
import {Bot, Eye, EyeOff, Loader2, MapPin, RefreshCw, RotateCcw, Sparkles} from 'lucide-react';
import {
  DEFAULT_WOLF_STATE,
  WOLF_MOODS,
  WOLF_SAFE_SPOTS,
  WOLF_UPDATED_EVENT,
  clampWolfPosition,
  getAgentFriendLine,
  getDayGreetingCard,
  getMoodMeta,
  getToneMeta,
  getToolAdviceCards,
  getTrivialPhraseCards,
  loadWolfState,
  openWolfOnboarding,
  pickRandomPhraseCard,
  saveWolfState,
  type WolfGender,
  type WolfMascotState,
  type WolfMood,
  type WolfPhrase,
  type WolfPhraseKind,
  type WolfSafeSpot,
  type WolfTone,
} from '../lib/wolfMascot';
import {BlueWolfSvg, WolfRunToAgentTrack} from './BlueWolfAvatar';
import {SleepingAgentMascot} from './SleepingAgentBadge';

interface MascotSettingsPanelProps {
  agentAwake: boolean;
  adminActive: boolean;
  desktopMode?: boolean;
}

const TONES: ReadonlyArray<WolfTone> = ['amable', 'equilibrado', 'acido'];

export const MascotSettingsPanel: React.FC<MascotSettingsPanelProps> = ({
  agentAwake,
  adminActive,
  desktopMode = false,
}) => {
  const [state, setState] = useState<WolfMascotState>(() => loadWolfState());
  const [phraseCard, setPhraseCard] = useState<WolfPhrase>(() => {
    const initial = loadWolfState();
    return getDayGreetingCard(initial.gender, initial.tone, initial.allowExJokes);
  });
  const [previewMood, setPreviewMood] = useState<WolfMood | null>(null);
  const [previewLoading, setPreviewLoading] = useState(false);

  useEffect(() => {
    const onUpdated = (e: Event) => {
      const custom = e as CustomEvent<WolfMascotState>;
      if (custom.detail) setState(custom.detail);
      else setState(loadWolfState());
    };
    window.addEventListener(WOLF_UPDATED_EVENT, onUpdated);
    return () => window.removeEventListener(WOLF_UPDATED_EVENT, onUpdated);
  }, []);

  const persist = useCallback((next: WolfMascotState) => {
    setState(next);
    saveWolfState(next);
  }, []);

  const refreshPhrase = useCallback(
    (kind: WolfPhraseKind, st: WolfMascotState = state, exclude?: string) => {
      if (kind === 'dia') {
        setPhraseCard(getDayGreetingCard(st.gender, st.tone, st.allowExJokes));
      } else if (kind === 'herramienta') {
        setPhraseCard(
          pickRandomPhraseCard(
            getToolAdviceCards('settings', st.gender, st.tone, st.allowExJokes),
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
    [state],
  );

  const handleTone = (tone: WolfTone) => {
    const next: WolfMascotState = {...state, setupDone: true, dismissed: false, tone};
    persist(next);
    refreshPhrase(phraseCard.kind, next);
  };

  const handleGender = (gender: WolfGender) => {
    const next: WolfMascotState = {...state, setupDone: true, dismissed: false, gender};
    persist(next);
    refreshPhrase(phraseCard.kind, next);
  };

  const handleToggleExJokes = () => {
    const next: WolfMascotState = {
      ...state,
      setupDone: true,
      dismissed: false,
      allowExJokes: !state.allowExJokes,
    };
    persist(next);
    refreshPhrase(phraseCard.kind, next);
  };

  const handleMoveToSpot = (spot: WolfSafeSpot) => {
    const pos = clampWolfPosition(spot.xPct, spot.yPct, desktopMode);
    persist({
      ...state,
      setupDone: true,
      dismissed: false,
      visible: true,
      xPct: pos.xPct,
      yPct: pos.yPct,
    });
  };

  const handleResetPosition = () => {
    const pos = clampWolfPosition(
      DEFAULT_WOLF_STATE.xPct,
      DEFAULT_WOLF_STATE.yPct,
      desktopMode,
    );
    persist({
      ...state,
      setupDone: true,
      dismissed: false,
      visible: true,
      xPct: pos.xPct,
      yPct: pos.yPct,
    });
  };

  const handleReplayWelcome = () => {
    openWolfOnboarding();
  };

  const activePreviewMood = previewMood ?? phraseCard.mood;

  const friendLine = getAgentFriendLine({
    agentAwake,
    adminActive,
    gender: state.gender,
    tone: state.tone,
    allowExJokes: state.allowExJokes,
  });

  return (
    <section
      aria-label="Configurar mascota Robetbot"
      className="calm-surface space-y-6 p-5 sm:p-6"
      style={{borderRadius: 'var(--radius-card)'}}
    >
      {/* Cabecera compacta con vista previa animada */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3.5">
          <div className="relative flex flex-col items-center">
            <BlueWolfSvg
              tone={state.tone}
              mood={activePreviewMood}
              loading={previewLoading}
              adminActive={adminActive}
              size={68}
            />
            {previewLoading && (
              <span
                aria-hidden="true"
                className="wolf-shadow-pulse -mt-1 h-1.5 w-10 rounded-full"
                style={{backgroundColor: 'var(--accent)'}}
              />
            )}
          </div>
          <div>
            <h2 className="text-base font-bold sm:text-lg" style={{color: 'var(--text-primary)'}}>
              Configurar mascota
            </h2>
            <p className="text-xs sm:text-sm" style={{color: 'var(--text-secondary)'}}>
              Robetbot · {getToneMeta(state.tone).short} · {getMoodMeta(activePreviewMood).label} · {state.visible ? 'Visible' : 'Oculta'}
            </p>
          </div>
        </div>

        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => persist({...state, setupDone: true, dismissed: false, visible: !state.visible})}
            className={
              state.visible
                ? 'flex min-h-[42px] items-center gap-1.5 border px-3.5 text-xs font-semibold transition-colors hover:border-[var(--border-strong)] sm:text-sm'
                : 'btn-primary flex min-h-[42px] items-center gap-1.5 px-3.5 text-xs font-semibold sm:text-sm'
            }
            style={
              state.visible
                ? {
                    backgroundColor: 'var(--bg-subtle)',
                    borderColor: 'var(--border-hairline)',
                    borderRadius: 'var(--radius-btn)',
                    color: 'var(--text-primary)',
                  }
                : undefined
            }
          >
            {state.visible ? (
              <>
                <EyeOff className="h-4 w-4 shrink-0" aria-hidden="true" />
                Ocultar
              </>
            ) : (
              <>
                <Eye className="h-4 w-4 shrink-0" aria-hidden="true" />
                Volver a mostrar
              </>
            )}
          </button>

          <button
            type="button"
            onClick={handleReplayWelcome}
            className="flex min-h-[44px] items-center gap-1.5 border px-3.5 text-xs font-semibold whitespace-nowrap transition-colors hover:border-[var(--border-strong)] sm:text-sm"
            style={{
              backgroundColor: 'var(--bg-subtle)',
              borderColor: 'var(--border-hairline)',
              borderRadius: 'var(--radius-btn)',
              color: 'var(--accent-text)',
            }}
          >
            <Sparkles className="h-4 w-4 shrink-0" aria-hidden="true" />
            Repetir bienvenida
          </button>

          <button
            type="button"
            onClick={handleResetPosition}
            aria-label="Mover a posición segura inferior izquierda"
            className="flex min-h-[44px] items-center gap-1.5 border px-3.5 text-xs font-semibold whitespace-nowrap transition-colors hover:border-[var(--border-strong)] sm:text-sm"
            style={{
              backgroundColor: 'var(--bg-subtle)',
              borderColor: 'var(--border-hairline)',
              borderRadius: 'var(--radius-btn)',
              color: 'var(--text-secondary)',
            }}
          >
            <RotateCcw className="h-4 w-4 shrink-0" aria-hidden="true" />
            Posición segura
          </button>
        </div>
      </div>

      {previewLoading && (
        <div
          className="b3-popover-in border px-4 py-3 text-center"
          style={{
            backgroundColor: 'var(--bg-subtle)',
            borderColor: 'var(--border-hairline)',
            borderRadius: 'var(--radius-btn)',
          }}
        >
          <WolfRunToAgentTrack
            mood={activePreviewMood}
            tone={state.tone}
            agentAwake={agentAwake}
            adminActive={adminActive}
            compact
          />
          <p className="mt-1 text-xs" style={{color: 'var(--text-secondary)'}}>
            Así corre Robetbot hacia Blogguer últimax cuando una herramienta está cargando.
          </p>
        </div>
      )}

      {/* Perfil (él / ella) */}
      <div className="space-y-2.5">
        <p className="text-xs font-semibold uppercase tracking-wide" style={{color: 'var(--text-muted)'}}>
          Perfil
        </p>
        <div className="grid grid-cols-2 gap-2.5" role="group" aria-label="Elegir perfil">
          {([
            {id: 'hombre', label: 'Hombre', sub: 'Frases con «ella»'},
            {id: 'mujer', label: 'Mujer', sub: 'Frases con «él»'},
          ] as const).map((opt) => {
            const active = state.gender === opt.id;
            return (
              <button
                key={opt.id}
                type="button"
                aria-pressed={active}
                onClick={() => handleGender(opt.id)}
                className="b3-tab-btn flex min-h-[56px] flex-col items-center justify-center border px-3 py-2 text-center"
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
      </div>

      {/* Tono: Amable / Normal / Ácido */}
      <div className="space-y-2.5">
        <p className="text-xs font-semibold uppercase tracking-wide" style={{color: 'var(--text-muted)'}}>
          Tono
        </p>
        <div className="grid grid-cols-3 gap-2.5" role="group" aria-label="Elegir tono de la mascota">
          {TONES.map((t) => {
            const active = state.tone === t;
            const meta = getToneMeta(t);
            return (
              <button
                key={t}
                type="button"
                aria-pressed={active}
                onClick={() => handleTone(t)}
                className={`b3-tab-btn min-h-[44px] border px-3 text-xs font-semibold sm:text-sm ${
                  active ? 'text-white' : ''
                }`}
                style={{
                  backgroundColor: active ? 'var(--accent)' : 'var(--bg-subtle)',
                  borderColor: active ? 'var(--accent)' : 'var(--border-hairline)',
                  borderRadius: 'var(--radius-btn)',
                  color: active ? undefined : 'var(--text-primary)',
                }}
              >
                {meta.short}
              </button>
            );
          })}
        </div>
        <p className="text-xs" style={{color: 'var(--text-muted)'}}>
          {getToneMeta(state.tone).desc}
        </p>

        {/* Interruptor opcional para bromas sobre ex/soledad en tono ácido */}
        <div
          className="flex flex-wrap items-center justify-between gap-3 border p-3.5"
          style={{
            backgroundColor: 'var(--bg-subtle)',
            borderColor: 'var(--border-hairline)',
            borderRadius: 'var(--radius-btn)',
          }}
        >
          <div className="min-w-0 flex-1 space-y-0.5">
            <p className="text-xs font-semibold sm:text-sm" style={{color: 'var(--text-primary)'}}>
              Bromas sobre ex y soledad
            </p>
            <p className="text-xs" style={{color: 'var(--text-muted)'}}>
              Solo aplica en humor ácido · {state.allowExJokes ? 'Activas' : 'Desactivadas (solo ironía ligera)'}
            </p>
          </div>
          <button
            type="button"
            role="switch"
            aria-checked={state.allowExJokes}
            onClick={handleToggleExJokes}
            className="min-h-[40px] shrink-0 border px-3.5 text-xs font-semibold whitespace-nowrap transition-colors hover:border-[var(--border-strong)]"
            style={{
              backgroundColor: state.allowExJokes ? 'var(--accent)' : 'var(--bg-surface)',
              borderColor: state.allowExJokes ? 'var(--accent)' : 'var(--border-hairline)',
              borderRadius: 'var(--radius-sm)',
              color: state.allowExJokes ? '#FFFFFF' : 'var(--text-primary)',
            }}
          >
            {state.allowExJokes ? 'Activado' : 'Desactivado'}
          </button>
        </div>
      </div>

      {/* Probador interactivo de expresiones y animación de carga */}
      <div className="space-y-3 border-t pt-5" style={{borderColor: 'var(--border-hairline)'}}>
        <div className="flex flex-wrap items-center justify-between gap-2">
          <p className="text-xs font-semibold uppercase tracking-wide" style={{color: 'var(--text-muted)'}}>
            Expresiones y animaciones
          </p>
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              aria-pressed={previewMood === null}
              onClick={() => setPreviewMood(null)}
              className="min-h-[38px] border px-3 text-xs font-semibold whitespace-nowrap transition-colors hover:border-[var(--border-strong)]"
              style={{
                backgroundColor: previewMood === null ? 'var(--accent-soft)' : 'var(--bg-subtle)',
                borderColor: previewMood === null ? 'var(--accent)' : 'var(--border-hairline)',
                borderRadius: 'var(--radius-sm)',
                color: previewMood === null ? 'var(--accent-text)' : 'var(--text-secondary)',
              }}
            >
              Auto
            </button>
            <button
              type="button"
              aria-pressed={previewLoading}
              onClick={() => setPreviewLoading((v) => !v)}
              className="flex min-h-[38px] items-center gap-1.5 border px-3 text-xs font-semibold whitespace-nowrap transition-colors hover:border-[var(--border-strong)]"
              style={{
                backgroundColor: previewLoading ? 'var(--accent)' : 'var(--bg-subtle)',
                borderColor: previewLoading ? 'var(--accent)' : 'var(--border-hairline)',
                borderRadius: 'var(--radius-sm)',
                color: previewLoading ? '#FFFFFF' : 'var(--text-primary)',
              }}
            >
              <Loader2 className={`h-3.5 w-3.5 shrink-0 ${previewLoading ? 'animate-spin' : ''}`} aria-hidden="true" />
              {previewLoading ? 'Detener carga' : 'Probar carga'}
            </button>
          </div>
        </div>

        <div
          className="grid grid-cols-2 gap-2 sm:grid-cols-4"
          role="group"
          aria-label="Probar expresiones de Robetbot"
        >
          {WOLF_MOODS.map((m) => {
            const active = activePreviewMood === m.id && previewMood !== null;
            return (
              <button
                key={m.id}
                type="button"
                aria-pressed={active}
                onClick={() => setPreviewMood(m.id)}
                className="b3-tab-btn flex min-h-[44px] items-center justify-center border px-2.5 text-xs font-semibold whitespace-nowrap hover:border-[var(--border-strong)] sm:text-sm"
                style={{
                  backgroundColor: active ? 'var(--accent-soft)' : 'var(--bg-subtle)',
                  borderColor: active ? 'var(--accent)' : 'var(--border-hairline)',
                  borderRadius: 'var(--radius-btn)',
                  color: active ? 'var(--accent-text)' : 'var(--text-primary)',
                }}
              >
                {m.label}
              </button>
            );
          })}
        </div>
        <p className="text-xs" style={{color: 'var(--text-muted)'}}>
          {getMoodMeta(activePreviewMood).desc} · En Aprende se pone lentes, en Doctor/Legal saca su lupa y de noche se vuelve dormilón.
        </p>
      </div>

      {/* Posición rápida en pantalla */}
      <div className="space-y-2.5">
        <p className="text-xs font-semibold uppercase tracking-wide" style={{color: 'var(--text-muted)'}}>
          Posición rápida
        </p>
        <div
          className="grid grid-cols-2 gap-2.5 sm:grid-cols-4"
          role="group"
          aria-label="Elegir posición rápida de la mascota"
        >
          {WOLF_SAFE_SPOTS.map((spot) => {
            const clamped = clampWolfPosition(spot.xPct, spot.yPct, desktopMode);
            const active =
              state.visible &&
              Math.abs(state.xPct - clamped.xPct) < 8 &&
              Math.abs(state.yPct - clamped.yPct) < 8;
            return (
              <button
                key={spot.id}
                type="button"
                aria-pressed={active}
                onClick={() => handleMoveToSpot(spot)}
                className="b3-tab-btn flex min-h-[44px] items-center justify-center gap-1.5 border px-3 text-xs font-semibold whitespace-nowrap hover:border-[var(--border-strong)] sm:text-sm"
                style={{
                  backgroundColor: active ? 'var(--accent-soft)' : 'var(--bg-subtle)',
                  borderColor: active ? 'var(--accent)' : 'var(--border-hairline)',
                  borderRadius: 'var(--radius-btn)',
                  color: active ? 'var(--accent-text)' : 'var(--text-primary)',
                }}
              >
                <MapPin className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                {spot.label}
              </button>
            );
          })}
        </div>
        <p className="text-xs" style={{color: 'var(--text-muted)'}}>
          También puedes arrastrarla libremente en pantalla o moverla con las flechas del teclado.
        </p>
      </div>

      {/* Frases: Día / Consejo / Otra frase */}
      <div className="space-y-3 border-t pt-5" style={{borderColor: 'var(--border-hairline)'}}>
        <div className="flex flex-wrap items-center justify-between gap-2">
          <p className="text-xs font-semibold uppercase tracking-wide" style={{color: 'var(--text-muted)'}}>
            Frases
          </p>
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => refreshPhrase('dia')}
              className="min-h-[40px] border px-3 text-xs font-semibold whitespace-nowrap"
              style={{
                backgroundColor: phraseCard.kind === 'dia' ? 'var(--accent-soft)' : 'var(--bg-subtle)',
                borderColor: phraseCard.kind === 'dia' ? 'var(--accent)' : 'var(--border-hairline)',
                borderRadius: 'var(--radius-sm)',
                color: phraseCard.kind === 'dia' ? 'var(--accent-text)' : 'var(--text-secondary)',
              }}
            >
              Día
            </button>
            <button
              type="button"
              onClick={() => refreshPhrase('herramienta', state, phraseCard.text)}
              className="min-h-[40px] border px-3 text-xs font-semibold whitespace-nowrap"
              style={{
                backgroundColor: phraseCard.kind === 'herramienta' ? 'var(--accent-soft)' : 'var(--bg-subtle)',
                borderColor: phraseCard.kind === 'herramienta' ? 'var(--accent)' : 'var(--border-hairline)',
                borderRadius: 'var(--radius-sm)',
                color: phraseCard.kind === 'herramienta' ? 'var(--accent-text)' : 'var(--text-secondary)',
              }}
            >
              Consejo
            </button>
            <button
              type="button"
              onClick={() => refreshPhrase('trivial', state, phraseCard.text)}
              className="flex min-h-[40px] items-center gap-1.5 border px-3 text-xs font-semibold whitespace-nowrap"
              style={{
                backgroundColor: phraseCard.kind === 'trivial' ? 'var(--accent-soft)' : 'var(--bg-subtle)',
                borderColor: phraseCard.kind === 'trivial' ? 'var(--accent)' : 'var(--border-hairline)',
                borderRadius: 'var(--radius-sm)',
                color: phraseCard.kind === 'trivial' ? 'var(--accent-text)' : 'var(--text-secondary)',
              }}
            >
              <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
              Otra frase
            </button>
          </div>
        </div>

        <div
          className="space-y-1.5 border p-4"
          style={{
            backgroundColor: 'var(--bg-subtle)',
            borderColor: 'var(--border-hairline)',
            borderRadius: 'var(--radius-btn)',
          }}
        >
          <p className="text-[11px] font-medium" style={{color: 'var(--text-muted)'}}>
            {phraseCard.kind === 'dia'
              ? 'Saludo del día'
              : phraseCard.kind === 'herramienta'
                ? 'Consejo de herramienta'
                : 'Frase trivial'}{' '}
            · Expresión: {getMoodMeta(phraseCard.mood).label}
          </p>
          <p
            key={phraseCard.text}
            aria-live="polite"
            className="b3-panel-in text-sm leading-relaxed"
            style={{color: 'var(--text-primary)'}}
          >
            {phraseCard.text}
          </p>
        </div>
      </div>

      {/* Enlace con el agente local */}
      <div
        className="flex items-start gap-3 border p-4 text-xs leading-relaxed"
        style={{
          backgroundColor: 'var(--bg-code)',
          borderColor: 'var(--border-hairline)',
          borderRadius: 'var(--radius-btn)',
          color: 'var(--text-secondary)',
        }}
      >
        <SleepingAgentMascot awake={agentAwake} size={28} />
        <div className="min-w-0 flex-1 space-y-0.5">
          <p className="font-semibold" style={{color: 'var(--text-primary)'}}>
            <Bot className="mr-1 inline h-3.5 w-3.5" aria-hidden="true" />
            {agentAwake ? 'En línea con Blogguer últimax' : 'Esperando a Blogguer últimax'}
          </p>
          <p>{friendLine}</p>
        </div>
      </div>

      <p className="text-xs" style={{color: 'var(--text-muted)'}}>
        Tu perfil, tono y posición se incluyen al exportar o restaurar tu respaldo JSON · Toca 3 veces a Robetbot para abrir el acceso administrador del servidor local.
      </p>
    </section>
  );
};
