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
      className={embedded ? 'w-full border-t pt-4' : 'border-b'}
      style={{
        backgroundColor: embedded ? 'transparent' : 'var(--bg-subtle)',
        borderColor: 'var(--bc-glass-border)',
      }}
    >
      <div className={embedded ? 'w-full space-y-3' : 'mx-auto max-w-6xl px-4 py-3 sm:px-6 space-y-3'}>
        <div className="space-y-1">
          <p className="text-sm font-semibold leading-snug" style={{color: 'var(--text-primary)'}}>
            Tu nivel:{' '}
            <span style={{color: 'var(--accent-text)'}}>{LEVEL_META[current].label}</span>
            <span className="font-normal" style={{color: 'var(--text-secondary)'}}>
              {adaptive.mode === 'auto' ? ' · Automático' : ' · Manual'}
            </span>
          </p>
          <p className="text-xs leading-snug" style={{color: 'var(--text-secondary)'}}>
            {reason}
          </p>
        </div>

        <button
          type="button"
          onClick={() => setOpen((v) => !v)}
          aria-expanded={open}
          className="btn-primary flex min-h-[44px] w-full items-center justify-center gap-2 px-4 text-sm font-semibold whitespace-nowrap"
        >
          <SlidersHorizontal className="h-4 w-4 shrink-0" aria-hidden="true" />
          <span>{open ? 'Ocultar niveles' : 'Cambiar nivel'}</span>
        </button>

        {open && (
          <div
            role="region"
            aria-label="Selector manual de nivel"
            className="bc-grid-2 border-t pt-3"
            style={{borderColor: 'var(--bc-glass-border)'}}
          >
            <button
              type="button"
              onClick={() => handleChoose('auto')}
              aria-pressed={adaptive.mode === 'auto'}
              className={`bc-choice-btn ${adaptive.mode === 'auto' ? 'bc-choice-btn--active' : ''}`}
            >
              <span>{adaptive.mode === 'auto' ? '✓ Automático' : 'Automático'}</span>
            </button>

            {LEVELS.map((lvl) => {
              const selected = adaptive.mode === 'manual' && adaptive.manualLevel === lvl;
              return (
                <button
                  key={lvl}
                  type="button"
                  onClick={() => handleChoose('manual', lvl)}
                  aria-pressed={selected}
                  className={`bc-choice-btn ${selected ? 'bc-choice-btn--active' : ''}`}
                >
                  <span>{selected ? `✓ ${LEVEL_META[lvl].label}` : LEVEL_META[lvl].label}</span>
                </button>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
};
