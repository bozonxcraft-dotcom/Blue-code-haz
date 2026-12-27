import React, {useState} from 'react';
import {SlidersHorizontal} from 'lucide-react';
import {
  buildAdaptiveReason,
  getEffectiveLevel,
  LEVEL_META,
  type AdaptiveLevel,
  type AdaptiveState,
} from '../lib/adaptive';
import type {LearningState} from '../lib/learning';

interface LevelBannerProps {
  adaptive: AdaptiveState;
  learning: LearningState;
  onSelectMode: (mode: 'auto' | 'manual', level?: AdaptiveLevel) => void;
  embedded?: boolean;
}

const LEVELS: ReadonlyArray<AdaptiveLevel> = ['basico', 'normal', 'avanzado'];

export const LevelBanner: React.FC<LevelBannerProps> = ({
  adaptive,
  learning,
  onSelectMode,
  embedded = false,
}) => {
  const [open, setOpen] = useState(false);
  const current = getEffectiveLevel(adaptive);
  const reason = buildAdaptiveReason(adaptive, learning);

  const handleChoose = (mode: 'auto' | 'manual', level?: AdaptiveLevel) => {
    onSelectMode(mode, level);
    setOpen(false);
  };

  return (
    <div
      className={embedded ? 'w-full border-t pt-2.5' : 'border-b'}
      style={{
        backgroundColor: embedded ? 'transparent' : 'var(--bg-subtle)',
        borderColor: 'var(--border-hairline)',
      }}
    >
      <div className={embedded ? 'w-full' : 'mx-auto max-w-6xl px-4 py-2.5 sm:px-6'}>
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="min-w-0 flex-1">
            <p className="text-xs leading-snug sm:text-sm" style={{color: 'var(--text-primary)'}}>
              <span className="font-semibold">
                Tu nivel actual es:{' '}
                <span style={{color: 'var(--accent-text)'}}>{LEVEL_META[current].label}</span>
              </span>
              {adaptive.mode === 'auto' ? (
                <span style={{color: 'var(--text-muted)'}}> · Automático</span>
              ) : (
                <span style={{color: 'var(--text-muted)'}}> · Manual</span>
              )}
            </p>
            <p className="mt-0.5 text-xs leading-snug" style={{color: 'var(--text-secondary)'}}>
              {reason}
            </p>
          </div>

          <button
            type="button"
            onClick={() => setOpen((v) => !v)}
            aria-expanded={open}
            className="flex min-h-[38px] shrink-0 items-center gap-1.5 rounded-xl border px-3 text-xs font-semibold whitespace-nowrap transition-colors"
            style={{
              backgroundColor: 'var(--bg-surface)',
              borderColor: 'var(--border-hairline)',
              color: 'var(--text-primary)',
            }}
          >
            <SlidersHorizontal className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            Cambiar nivel
          </button>
        </div>

        {open && (
          <div
            role="region"
            aria-label="Selector manual de nivel"
            className="mt-3 flex flex-wrap items-center gap-2 border-t pt-3"
            style={{borderColor: 'var(--border-hairline)'}}
          >
            <button
              type="button"
              onClick={() => handleChoose('auto')}
              aria-pressed={adaptive.mode === 'auto'}
              className="min-h-[40px] rounded-xl border px-3.5 text-xs font-semibold whitespace-nowrap"
              style={{
                backgroundColor:
                  adaptive.mode === 'auto' ? 'var(--accent)' : 'var(--bg-surface)',
                borderColor:
                  adaptive.mode === 'auto' ? 'var(--accent)' : 'var(--border-hairline)',
                color: adaptive.mode === 'auto' ? '#FFFFFF' : 'var(--text-primary)',
              }}
            >
              Automático (recomendado)
            </button>

            {LEVELS.map((lvl) => {
              const selected = adaptive.mode === 'manual' && adaptive.manualLevel === lvl;
              return (
                <button
                  key={lvl}
                  type="button"
                  onClick={() => handleChoose('manual', lvl)}
                  aria-pressed={selected}
                  className="min-h-[40px] rounded-xl border px-3.5 text-xs font-semibold whitespace-nowrap"
                  style={{
                    backgroundColor: selected ? 'var(--accent)' : 'var(--bg-surface)',
                    borderColor: selected ? 'var(--accent)' : 'var(--border-hairline)',
                    color: selected ? '#FFFFFF' : 'var(--text-primary)',
                  }}
                >
                  {LEVEL_META[lvl].label}
                </button>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
};
