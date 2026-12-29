import React, {useEffect, useMemo, useRef, useState} from 'react';
import {getLocalItem, setLocalItem} from '../lib/localDb';
import {
  Bluetooth,
  Keyboard,
  Network,
  Pause,
  Play,
  Radio,
  Sigma,
  Sparkles,
  Waves,
  Wifi,
} from 'lucide-react';
import {
  CONNECTOR_SCENES,
  renderConnectorScene,
  type ConnectorSceneId,
} from '../lib/howItWorksEngine';

const SCENE_ICONS: Record<ConnectorSceneId, React.ComponentType<{className?: string}>> = {
  driver: Keyboard,
  wifi: Wifi,
  bt: Bluetooth,
  em: Waves,
  radio: Radio,
  spectrum: Sparkles,
  network: Network,
};

const MATH_PREF_KEY = 'bluecodet_drivers_show_math';
const CANVAS_HEIGHT = 380;

function loadShowMathPref(): boolean {
  try {
    return getLocalItem(MATH_PREF_KEY) !== '0';
  } catch {
    return true;
  }
}

function saveShowMathPref(show: boolean): void {
  try {
    setLocalItem(MATH_PREF_KEY, show ? '1' : '0');
  } catch {
    // Modo privado o almacenamiento bloqueado
  }
}

export const HowItWorksPanel: React.FC = () => {
  const [sceneId, setSceneId] = useState<ConnectorSceneId>('driver');
  const [playing, setPlaying] = useState<boolean>(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return true;
    return !window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  });
  const [speed, setSpeed] = useState<number>(0.7);
  const [value, setValue] = useState<number>(8);
  const [option, setOption] = useState<string>('A');
  const [showMath, setShowMath] = useState<boolean>(() => loadShowMathPref());
  const [isDark, setIsDark] = useState<boolean>(() =>
    typeof document !== 'undefined' ? document.documentElement.classList.contains('dark') : false,
  );

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const wrapRef = useRef<HTMLDivElement | null>(null);
  const liveFormulaRef = useRef<HTMLParagraphElement | null>(null);

  const timeRef = useRef<number>(0);
  const stateRef = useRef({sceneId, playing, speed, value, option, isDark});
  stateRef.current = {sceneId, playing, speed, value, option, isDark};

  const activeScene = useMemo(
    () => CONNECTOR_SCENES.find((s) => s.id === sceneId) ?? CONNECTOR_SCENES[0],
    [sceneId],
  );

  const handleSelectScene = (id: ConnectorSceneId) => {
    const next = CONNECTOR_SCENES.find((s) => s.id === id) ?? CONNECTOR_SCENES[0];
    setSceneId(id);
    setValue(next.control ? next.control.defaultValue : 0);
    setOption(next.options?.[0]?.id ?? '');
    timeRef.current = 0;
  };

  const handleToggleMath = () => {
    setShowMath((prev) => {
      const next = !prev;
      saveShowMathPref(next);
      return next;
    });
  };

  // Sincroniza paleta del canvas con el modo claro/oscuro de Blue Codet
  useEffect(() => {
    const root = document.documentElement;
    const sync = () => setIsDark(root.classList.contains('dark'));
    sync();
    const obs = new MutationObserver(sync);
    obs.observe(root, {attributes: true, attributeFilter: ['class']});
    return () => obs.disconnect();
  }, []);

  // Bucle de animación optimizado: DPR <= 2, pausa en pestaña oculta, texto throttled sin re-renders
  useEffect(() => {
    const canvas = canvasRef.current;
    const wrap = wrapRef.current;
    if (!canvas || !wrap) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let width = Math.max(280, Math.round(wrap.clientWidth));
    const applySize = () => {
      const dpr = Math.min(2, window.devicePixelRatio || 1);
      width = Math.max(280, Math.round(wrap.clientWidth));
      canvas.width = Math.round(width * dpr);
      canvas.height = Math.round(CANVAS_HEIGHT * dpr);
      canvas.style.height = `${CANVAS_HEIGHT}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    applySize();

    const ro = new ResizeObserver(applySize);
    ro.observe(wrap);

    let rafId = 0;
    let lastTs = performance.now();
    let lastFormulaUpdate = 0;
    let lastFormulaText = '';
    let docHidden = document.hidden;

    const onVisibility = () => {
      docHidden = document.hidden;
      lastTs = performance.now();
    };
    document.addEventListener('visibilitychange', onVisibility);

    const drawFrame = (now: number) => {
      const dt = Math.min(0.05, Math.max(0, (now - lastTs) / 1000));
      lastTs = now;
      const s = stateRef.current;
      if (s.playing && !docHidden) {
        timeRef.current += dt * s.speed;
      }
      const formulaText = renderConnectorScene({
        scene: s.sceneId,
        ctx,
        width,
        height: CANVAS_HEIGHT,
        t: timeRef.current,
        dark: s.isDark,
        value: s.value,
        option: s.option,
      });
      if (
        liveFormulaRef.current &&
        formulaText !== lastFormulaText &&
        now - lastFormulaUpdate > 120
      ) {
        liveFormulaRef.current.textContent = formulaText;
        lastFormulaText = formulaText;
        lastFormulaUpdate = now;
      }
      rafId = window.requestAnimationFrame(drawFrame);
    };

    rafId = window.requestAnimationFrame(drawFrame);
    return () => {
      window.cancelAnimationFrame(rafId);
      ro.disconnect();
      document.removeEventListener('visibilitychange', onVisibility);
    };
  }, []);

  const displayControlValue = activeScene.control
    ? activeScene.control.format
      ? activeScene.control.format(value)
      : `${value.toFixed(activeScene.control.step < 1 ? 1 : 0)} ${activeScene.control.unit}`.trim()
    : '';

  return (
    <div className="mt-5 space-y-5">
      {/* Selector de 7 animaciones interactivas */}
      <div
        role="tablist"
        aria-label="Animaciones de cómo funciona"
        className="flex flex-wrap gap-2"
      >
        {CONNECTOR_SCENES.map((s) => {
          const Icon = SCENE_ICONS[s.id];
          const active = s.id === sceneId;
          return (
            <button
              key={s.id}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => handleSelectScene(s.id)}
              className="flex min-h-[42px] items-center gap-1.5 rounded-xl border px-3 text-xs font-semibold whitespace-nowrap transition-colors sm:text-sm"
              style={{
                backgroundColor: active ? 'var(--accent)' : 'var(--bg-canvas)',
                borderColor: active ? 'var(--accent)' : 'var(--border-hairline)',
                color: active ? '#FFFFFF' : 'var(--text-primary)',
              }}
            >
              <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
              {s.shortLabel}
            </button>
          );
        })}
      </div>

      {/* Controles principales + interruptor de funciones matemáticas */}
      <div
        className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border p-3.5"
        style={{backgroundColor: 'var(--bg-subtle)', borderColor: 'var(--border-hairline)'}}
      >
        <div className="flex flex-wrap items-center gap-3">
          <button
            type="button"
            onClick={() => setPlaying((p) => !p)}
            aria-pressed={!playing}
            className="flex min-h-[40px] items-center gap-1.5 rounded-xl px-3.5 text-xs font-bold text-white"
            style={{backgroundColor: 'var(--accent)'}}
          >
            {playing ? <Pause className="h-4 w-4" aria-hidden="true" /> : <Play className="h-4 w-4" aria-hidden="true" />}
            {playing ? 'Pausar' : 'Seguir'}
          </button>

          <label className="flex items-center gap-2 text-xs font-semibold" style={{color: 'var(--text-secondary)'}}>
            Velocidad
            <input
              type="range"
              min={0.1}
              max={2}
              step={0.1}
              value={speed}
              onChange={(e) => setSpeed(Number(e.target.value))}
              className="w-24 accent-[var(--accent)]"
            />
            <span className="font-code w-8" style={{color: 'var(--text-primary)'}}>
              {speed.toFixed(1)}x
            </span>
          </label>

          {activeScene.control && (
            <label className="flex items-center gap-2 text-xs font-semibold" style={{color: 'var(--text-secondary)'}}>
              {activeScene.control.label}
              <input
                type="range"
                min={activeScene.control.min}
                max={activeScene.control.max}
                step={activeScene.control.step}
                value={value}
                onChange={(e) => setValue(Number(e.target.value))}
                className="w-28 accent-[var(--accent)] sm:w-36"
              />
              <span className="font-code min-w-[54px]" style={{color: 'var(--accent-text)'}}>
                {displayControlValue}
              </span>
            </label>
          )}
        </div>

        <button
          type="button"
          onClick={handleToggleMath}
          aria-pressed={showMath}
          className="flex min-h-[40px] items-center gap-1.5 rounded-xl border px-3 text-xs font-bold whitespace-nowrap transition-colors"
          style={{
            backgroundColor: showMath ? 'var(--accent-soft)' : 'var(--bg-surface)',
            borderColor: showMath ? 'var(--accent)' : 'var(--border-hairline)',
            color: showMath ? 'var(--accent-text)' : 'var(--text-secondary)',
          }}
        >
          <Sigma className="h-4 w-4 shrink-0" aria-hidden="true" />
          {showMath ? 'Con fórmulas matemáticas' : 'Sin fórmulas matemáticas'}
        </button>
      </div>

      {/* Sub-opciones contextuales (tecla, banda Wi-Fi, interferencia BT, polarización EM, medio de red) */}
      {activeScene.options && (
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-xs font-bold" style={{color: 'var(--text-muted)'}}>
            {activeScene.optionsLabel}:
          </span>
          {activeScene.options.map((opt) => {
            const selected = opt.id === option;
            return (
              <button
                key={opt.id}
                type="button"
                onClick={() => setOption(opt.id)}
                aria-pressed={selected}
                className="min-h-[36px] rounded-xl border px-3 text-xs font-semibold transition-colors"
                style={{
                  backgroundColor: selected ? 'var(--accent-soft)' : 'var(--bg-surface)',
                  borderColor: selected ? 'var(--accent)' : 'var(--border-hairline)',
                  color: selected ? 'var(--accent-text)' : 'var(--text-secondary)',
                }}
              >
                {opt.label}
              </button>
            );
          })}
        </div>
      )}

      {/* Lienzo animado 100% offline */}
      <div
        ref={wrapRef}
        className="w-full overflow-hidden rounded-3xl border"
        style={{borderColor: 'var(--border-hairline)', backgroundColor: 'var(--bg-canvas)'}}
      >
        <canvas
          ref={canvasRef}
          className="block w-full"
          aria-label={`Animación interactiva: ${activeScene.title}`}
        />
      </div>

      {/* Explicación clara + panel matemático opcional */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <article
          className="rounded-2xl border p-4 sm:p-5"
          style={{backgroundColor: 'var(--bg-surface)', borderColor: 'var(--border-hairline)'}}
        >
          <h3 className="text-sm font-bold sm:text-base" style={{color: 'var(--text-primary)'}}>
            {activeScene.title}
          </h3>
          <p className="mt-2 text-xs leading-relaxed sm:text-sm" style={{color: 'var(--text-secondary)'}}>
            {activeScene.plainSummary}
          </p>
          <p
            className="mt-3 rounded-xl px-3 py-2 text-xs leading-relaxed"
            style={{backgroundColor: 'var(--bg-subtle)', color: 'var(--text-primary)'}}
          >
            <strong>En palabras simples:</strong> {activeScene.analogy}
          </p>
        </article>

        {showMath ? (
          <article
            className="rounded-2xl border p-4 sm:p-5"
            style={{backgroundColor: 'var(--bg-code)', borderColor: 'var(--border-hairline)'}}
          >
            <p className="text-xs font-bold sm:text-sm" style={{color: 'var(--accent-text)'}}>
              Cálculo en vivo y fórmulas exactas
            </p>
            <p
              ref={liveFormulaRef}
              className="font-code mt-2 rounded-xl border px-3 py-2.5 text-xs font-semibold leading-relaxed"
              style={{
                backgroundColor: 'var(--bg-surface)',
                borderColor: 'var(--border-hairline)',
                color: 'var(--text-primary)',
              }}
            >
              Calculando…
            </p>
            <ul className="font-code mt-3 space-y-1.5 text-[11px] leading-relaxed" style={{color: 'var(--text-secondary)'}}>
              {activeScene.mathNotes.map((line) => (
                <li key={line}>• {line}</li>
              ))}
            </ul>
          </article>
        ) : (
          <article
            className="flex flex-col justify-center rounded-2xl border p-4 sm:p-5"
            style={{backgroundColor: 'var(--bg-subtle)', borderColor: 'var(--border-hairline)'}}
          >
            <p className="text-sm font-bold" style={{color: 'var(--text-primary)'}}>
              Modo visual sin fórmulas
            </p>
            <p className="mt-1.5 text-xs leading-relaxed sm:text-sm" style={{color: 'var(--text-secondary)'}}>
              Las ecuaciones están ocultas para explorar con calma solo la animación y la explicación sencilla. Activa{' '}
              <strong>Con fórmulas matemáticas</strong> cuando quieras ver λ, E = h·f, FSPL y las demás expresiones en vivo.
            </p>
          </article>
        )}
      </div>
    </div>
  );
};
