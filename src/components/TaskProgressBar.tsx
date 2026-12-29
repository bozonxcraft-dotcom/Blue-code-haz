import React from 'react';
import {X} from 'lucide-react';

export interface WorkerTaskProgress {
  label: string;
  progress: number; // 0..100
}

interface TaskProgressBarProps {
  task: WorkerTaskProgress | null;
  onCancel: () => void;
  className?: string;
}

export const TaskProgressBar: React.FC<TaskProgressBarProps> = ({
  task,
  onCancel,
  className = '',
}) => {
  if (!task) return null;
  const pct = Math.max(0, Math.min(100, Math.round(task.progress)));

  return (
    <div
      role="status"
      aria-live="polite"
      className={`rounded-xl border px-3.5 py-2.5 ${className}`}
      style={{
        backgroundColor: 'var(--bg-subtle)',
        borderColor: 'var(--border-hairline)',
        color: 'var(--text-primary)',
      }}
    >
      <div className="flex items-center justify-between gap-3">
        <div className="min-w-0 flex-1">
          <div className="flex items-center justify-between gap-2 text-xs font-semibold">
            <span className="truncate">{task.label}</span>
            <span className="font-code shrink-0" style={{color: 'var(--accent-text)'}}>
              {pct}%
            </span>
          </div>
          <div
            className="mt-1.5 h-2 w-full overflow-hidden rounded-full"
            style={{backgroundColor: 'var(--border-hairline)'}}
            aria-hidden="true"
          >
            <div
              className="h-full rounded-full transition-[width] duration-150 ease-out"
              style={{width: `${Math.max(4, pct)}%`, backgroundColor: 'var(--accent)'}}
            />
          </div>
        </div>
        <button
          type="button"
          onClick={onCancel}
          className="flex min-h-[36px] shrink-0 items-center gap-1 rounded-lg border px-2.5 text-xs font-semibold whitespace-nowrap"
          style={{
            backgroundColor: 'var(--bg-surface)',
            borderColor: 'var(--border-strong)',
            color: 'var(--text-primary)',
          }}
          aria-label="Cancelar tarea en proceso"
        >
          <X className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
          Cancelar
        </button>
      </div>
    </div>
  );
};
