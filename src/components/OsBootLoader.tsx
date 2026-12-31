import React, {useEffect, useState} from 'react';

export const BLUE_CODET_BOOT_SRC = '/assets/aistudio/1798680702973_fe3ed0e0.jpg';
export type SignalLoadState = 'IDLE' | 'LOADING_RUNNING' | 'APPROACHING' | 'COMPLETED';

interface OsBootLoaderProps {
  onDone?: () => void;
  durationMs?: number;
  label?: string;
  compact?: boolean;
  taskLabel?: string;
}

const TRACK = 'M58 92C145 24,205 26,250 52C300 84,365 144,415 118C465 92,508 66,558 66';
const META: Record<SignalLoadState, [number, string]> = {
  IDLE: [6, 'Octágono </>'],
  LOADING_RUNNING: [48, 'Joint A → Joint B'],
  APPROACHING: [84, 'Llegando al Agente'],
  COMPLETED: [100, 'Agente listo'],
};

const SignalSvg: React.FC<{phase: SignalLoadState; dur: number; h: number}> = ({phase, dur, h}) => {
  const [pct] = META[phase];
  const done = phase === 'COMPLETED';
  return (
    <svg viewBox="0 0 620 156" className="block w-full" style={{maxHeight: h}} aria-hidden="true">
      <defs>
        <g id="b">
          <path d="M0-12v4M-4 6l-2 4M4 6l2 4" stroke="#38BDF8" strokeWidth="2" strokeLinecap="round" />
          <circle cy="-12" r="2" fill="#7DD3FC" />
          <rect x="-9" y="-8" width="18" height="14" rx="5" fill="#16294D" stroke="#38BDF8" strokeWidth="2" />
          <circle cx="-3.5" cy="-1.5" r="1.7" fill="#7DD3FC" />
          <circle cx="3.5" cy="-1.5" r="1.7" fill="#7DD3FC" />
        </g>
      </defs>
      <polygon points="40,56 76,56 96,76 96,108 76,128 40,128 20,108 20,76" fill="#102a50" stroke="#38BDF8" strokeWidth="2.4" />
      <text x="58" y="97" textAnchor="middle" fill="#7DD3FC" fontSize="17" fontWeight="700" fontFamily="monospace">&lt;/&gt;</text>
      <path d={TRACK} fill="none" stroke="#38BDF833" strokeWidth="9" strokeLinecap="round" />
      <path d={TRACK} fill="none" stroke="#7DD3FC66" strokeWidth="2" strokeDasharray="7 8" />
      <path d={TRACK} pathLength={100} fill="none" stroke="#38BDF8" strokeWidth="3.5" strokeDasharray="100" strokeDashoffset={100 - pct} className="bcos-tp" />
      <g className={phase !== 'IDLE' ? 'bcos-jon' : ''}><circle cx="250" cy="52" r="9" fill="#0B1730" stroke="#38BDF8" strokeWidth="2" /><circle cx="250" cy="52" r="3" fill="#7DD3FC" /></g>
      <g className={phase === 'APPROACHING' || done ? 'bcos-jon' : ''}><circle cx="415" cy="118" r="9" fill="#0B1730" stroke="#38BDF8" strokeWidth="2" /><circle cx="415" cy="118" r="3" fill="#7DD3FC" /></g>
      <g className={done ? 'bcos-bdn' : ''}><circle cx="562" cy="66" r="29" fill="#16294D" stroke="#7DD3FC" strokeWidth={done ? 3 : 2} /><use href="#b" transform="translate(562 67) scale(1.65)" /></g>
      {!done && <use href="#b" className="bcos-pr" style={{offsetPath: `path('${TRACK}')`, animationDuration: `${Math.max(700, Math.round(dur * 0.88))}ms`}} />}
    </svg>
  );
};

export const OsBootLoader: React.FC<OsBootLoaderProps> = ({onDone, durationMs = 1550, label = 'Blue Codet OS', compact, taskLabel}) => {
  const [phase, setPhase] = useState<SignalLoadState>('LOADING_RUNNING');
  const [pct, txt] = META[phase];

  useEffect(() => {
    const r = typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (r && onDone) { setPhase('COMPLETED'); const t = setTimeout(onDone, 90); return () => clearTimeout(t); }
    const a = setTimeout(() => setPhase('APPROACHING'), Math.round(durationMs * 0.56));
    const b = setTimeout(() => setPhase('COMPLETED'), Math.round(durationMs * 0.82));
    const c = onDone ? setTimeout(onDone, durationMs) : undefined;
    return () => { clearTimeout(a); clearTimeout(b); if (c) clearTimeout(c); };
  }, [durationMs, onDone]);

  if (compact) return <div role="status" className="bcos-sig-cmp"><SignalSvg phase={phase} dur={durationMs} h={78} /><p className="font-code text-xs" style={{color: '#7DD3FC'}}>{taskLabel ?? label} · {txt}</p></div>;

  return (
    <div role="status" aria-live="polite" className={`bcos-boot-grid bcos-boot-wrap ${phase === 'COMPLETED' ? 'bcos-bo' : ''}`}>
      <div className="bcos-boot-frame relative flex w-full max-w-3xl flex-col gap-3 p-4">
        <span aria-hidden="true" className="bcos-hud-corner top-0 left-0 border-t-2 border-l-2" />
        <span aria-hidden="true" className="bcos-hud-corner top-0 right-0 border-t-2 border-r-2" />
        <span aria-hidden="true" className="bcos-hud-corner bottom-0 left-0 border-b-2 border-l-2" />
        <span aria-hidden="true" className="bcos-hud-corner right-0 bottom-0 border-r-2 border-b-2" />
        <div className="flex items-center justify-between gap-2">
          <div><p className="text-sm font-bold" style={{color: '#F1F5F9'}}>{label}</p><p className="font-code text-xs" style={{color: '#7DD3FC'}}>{phase}</p></div>
          <span className="font-code bcos-act bcos-act--pri">{pct}%</span>
        </div>
        <div className="bcos-sig-box"><SignalSvg phase={phase} dur={durationMs} h={168} /></div>
        <div className="flex items-center justify-between gap-2">
          <p className="text-xs font-semibold" style={{color: '#CBD5E1'}}>{txt}</p>
          <div className="flex items-center gap-2">
            <div className="h-2 w-28 overflow-hidden rounded-full" style={{background: '#16294D'}}><div className="bcos-pipe-fill h-full" style={{width: `${pct}%`, transition: 'width .3s'}} /></div>
            {onDone && <button type="button" onClick={onDone} className="bcos-act min-h-[36px] px-3">Entrar</button>}
          </div>
        </div>
      </div>
    </div>
  );
};
