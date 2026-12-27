import React, {useEffect, useState} from 'react';
import {Check, X} from 'lucide-react';
import type {CurriculumMission} from '../lib/curriculum';
import type {PracticeMission} from '../lib/learning';

interface ActiveMissionBannerProps {
  mission: PracticeMission | CurriculumMission;
  onComplete: () => void;
  onDismiss: () => void;
}

export const ActiveMissionBanner: React.FC<ActiveMissionBannerProps> = ({
  mission,
  onComplete,
  onDismiss,
}) => {
  const [checked, setChecked] = useState<boolean[]>(() => mission.steps.map(() => false));

  useEffect(() => {
    setChecked(mission.steps.map(() => false));
  }, [mission.id, mission.steps]);

  const toggleStep = (index: number) => {
    setChecked((prev) => prev.map((val, i) => (i === index ? !val : val)));
  };

  const doneCount = checked.filter(Boolean).length;
  const totalSteps = mission.steps.length;
  const isAdvanced = 'level' in mission && mission.level === 'avanzado';

  return (
    <div className="mx-auto w-full max-w-6xl px-4 pt-4 sm:px-6">
      <div
        role="region"
        aria-label="Reto activo de Aprende Haciendo"
        className="rounded-2xl border p-4 sm:p-5"
        style={{
          backgroundColor: 'var(--accent-soft)',
          borderColor: 'var(--border-strong)',
        }}
      >
        <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
          <div className="min-w-0 flex-1">
            <p className="text-xs font-semibold" style={{color: 'var(--accent-text)'}}>
              Aprende Haciendo · {doneCount}/{totalSteps}{' '}
              {totalSteps === 1 ? 'paso' : 'pasos'} · +{mission.points} pts
              {isAdvanced ? ' · Sin ayudas' : ''}
            </p>
            <p className="mt-0.5 text-base font-bold" style={{color: 'var(--text-primary)'}}>
              {mission.title}
            </p>

            <ol className="mt-3 space-y-2">
              {mission.steps.map((stepText, idx) => {
                const isDone = Boolean(checked[idx]);
                return (
                  <li key={`${mission.id}-${idx}`}>
                    <button
                      type="button"
                      onClick={() => toggleStep(idx)}
                      aria-pressed={isDone}
                      className="flex min-h-[38px] w-full items-start gap-2.5 rounded-xl px-2.5 py-1.5 text-left text-sm transition-colors"
                      style={{
                        backgroundColor: isDone ? 'var(--success-bg)' : 'var(--bg-surface)',
                        color: isDone ? 'var(--success-text)' : 'var(--text-primary)',
                      }}
                    >
                      <span
                        className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-md border text-xs font-bold"
                        style={{
                          backgroundColor: isDone ? 'var(--success-text)' : 'transparent',
                          borderColor: isDone ? 'var(--success-text)' : 'var(--border-strong)',
                          color: isDone ? '#FFFFFF' : 'var(--accent-text)',
                        }}
                      >
                        {isDone ? <Check className="h-3.5 w-3.5" aria-hidden="true" /> : idx + 1}
                      </span>
                      <span className={isDone ? 'line-through opacity-85' : ''}>{stepText}</span>
                    </button>
                  </li>
                );
              })}
            </ol>

            {!isAdvanced && mission.verifyHint && (
              <p className="mt-2.5 text-xs" style={{color: 'var(--text-secondary)'}}>
                Pista: {mission.verifyHint}
              </p>
            )}
          </div>

          <div className="flex shrink-0 items-center gap-2 sm:pt-1">
            <button
              type="button"
              onClick={onComplete}
              className="flex min-h-[44px] items-center gap-1.5 rounded-xl px-4 text-sm font-semibold text-white whitespace-nowrap"
              style={{backgroundColor: 'var(--accent)'}}
            >
              <Check className="h-4 w-4 shrink-0" aria-hidden="true" />
              Completar reto
            </button>
            <button
              type="button"
              onClick={onDismiss}
              aria-label="Cerrar reto activo"
              className="flex min-h-[44px] min-w-[44px] items-center justify-center rounded-xl"
              style={{color: 'var(--text-secondary)'}}
            >
              <X className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
