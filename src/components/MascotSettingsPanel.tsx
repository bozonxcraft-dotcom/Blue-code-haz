import React, {useCallback, useEffect, useState} from 'react';
import {Bot, Eye, EyeOff, RefreshCw, RotateCcw} from 'lucide-react';
import {
  DEFAULT_WOLF_STATE,
  WOLF_UPDATED_EVENT,
  getAgentFriendLine,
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
import {BlueWolfSvg} from './BlueWolfAvatar';
import {SleepingAgentMascot} from './SleepingAgentBadge';

interface MascotSettingsPanelProps {
  agentAwake: boolean;
  adminActive: boolean;
}

const TONES: ReadonlyArray<WolfTone> = ['amable', 'equilibrado', 'acido'];

export const MascotSettingsPanel: React.FC<MascotSettingsPanelProps> = ({
  agentAwake,
  adminActive,
}) => {
  const [state, setState] = useState<WolfMascotState>(() => loadWolfState());
  const [phraseKind, setPhraseKind] = useState<'dia' | 'herramienta' | 'trivial'>('dia');
  const [phrase, setPhrase] = useState<string>(() => {
    const initial = loadWolfState();
    return getDayGreeting(initial.gender, initial.tone);
  });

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
    (kind: 'dia' | 'herramienta' | 'trivial', st: WolfMascotState = state, exclude?: string) => {
      setPhraseKind(kind);
      if (kind === 'dia') {
        setPhrase(getDayGreeting(st.gender, st.tone));
      } else if (kind === 'herramienta') {
        setPhrase(pickRandomPhrase(getToolAdvice('settings', st.gender, st.tone), exclude));
      } else {
        setPhrase(pickRandomPhrase(getTrivialPhrases(st.gender, st.tone), exclude));
      }
    },
    [state],
  );

  const handleTone = (tone: WolfTone) => {
    const next: WolfMascotState = {...state, setupDone: true, dismissed: false, tone};
    persist(next);
    refreshPhrase(phraseKind, next);
  };

  const handleGender = (gender: WolfGender) => {
    const next: WolfMascotState = {...state, setupDone: true, dismissed: false, gender};
    persist(next);
    refreshPhrase(phraseKind, next);
  };

  const handleResetPosition = () => {
    persist({
      ...state,
      setupDone: true,
      dismissed: false,
      visible: true,
      xPct: DEFAULT_WOLF_STATE.xPct,
      yPct: DEFAULT_WOLF_STATE.yPct,
    });
  };

  const friendLine = getAgentFriendLine({
    agentAwake,
    adminActive,
    gender: state.gender,
    tone: state.tone,
  });

  return (
    <section
      aria-label="Configurar mascota Robetbot"
      className="calm-surface space-y-6 p-5 sm:p-6"
      style={{borderRadius: 'var(--radius-card)'}}
    >
      {/* Cabecera compacta con vista previa flotante sin círculo */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3.5">
          <BlueWolfSvg tone={state.tone} adminActive={adminActive} size={52} />
          <div>
            <h2 className="text-base font-bold sm:text-lg" style={{color: 'var(--text-primary)'}}>
              Configurar mascota
            </h2>
            <p className="text-xs sm:text-sm" style={{color: 'var(--text-secondary)'}}>
              Robetbot · Tono {getToneMeta(state.tone).short.toLowerCase()} · {state.visible ? 'Visible' : 'Oculta'}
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
            onClick={handleResetPosition}
            aria-label="Mover a posición segura inferior izquierda"
            className="flex min-h-[42px] items-center gap-1.5 border px-3.5 text-xs font-semibold transition-colors hover:border-[var(--border-strong)] sm:text-sm"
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
                className="flex min-h-[56px] flex-col items-center justify-center border px-3 py-2 text-center transition-colors"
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
                className={`min-h-[44px] border px-3 text-xs font-semibold transition-colors sm:text-sm ${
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
              className="min-h-[38px] border px-3 text-xs font-semibold"
              style={{
                backgroundColor: phraseKind === 'dia' ? 'var(--accent-soft)' : 'var(--bg-subtle)',
                borderColor: phraseKind === 'dia' ? 'var(--accent)' : 'var(--border-hairline)',
                borderRadius: 'var(--radius-sm)',
                color: phraseKind === 'dia' ? 'var(--accent-text)' : 'var(--text-secondary)',
              }}
            >
              Día
            </button>
            <button
              type="button"
              onClick={() => refreshPhrase('herramienta')}
              className="min-h-[38px] border px-3 text-xs font-semibold"
              style={{
                backgroundColor: phraseKind === 'herramienta' ? 'var(--accent-soft)' : 'var(--bg-subtle)',
                borderColor: phraseKind === 'herramienta' ? 'var(--accent)' : 'var(--border-hairline)',
                borderRadius: 'var(--radius-sm)',
                color: phraseKind === 'herramienta' ? 'var(--accent-text)' : 'var(--text-secondary)',
              }}
            >
              Consejo
            </button>
            <button
              type="button"
              onClick={() => refreshPhrase('trivial', state, phrase)}
              className="flex min-h-[38px] items-center gap-1.5 border px-3 text-xs font-semibold"
              style={{
                backgroundColor: phraseKind === 'trivial' ? 'var(--accent-soft)' : 'var(--bg-subtle)',
                borderColor: phraseKind === 'trivial' ? 'var(--accent)' : 'var(--border-hairline)',
                borderRadius: 'var(--radius-sm)',
                color: phraseKind === 'trivial' ? 'var(--accent-text)' : 'var(--text-secondary)',
              }}
            >
              <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
              Otra frase
            </button>
          </div>
        </div>

        <p
          aria-live="polite"
          className="border p-4 text-sm leading-relaxed"
          style={{
            backgroundColor: 'var(--bg-subtle)',
            borderColor: 'var(--border-hairline)',
            borderRadius: 'var(--radius-btn)',
            color: 'var(--text-primary)',
          }}
        >
          {phrase}
        </p>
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
        Toca 3 veces a Robetbot en pantalla para abrir el acceso administrador del servidor local.
      </p>
    </section>
  );
};
