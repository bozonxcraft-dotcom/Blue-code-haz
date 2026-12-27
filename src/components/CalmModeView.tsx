import React, {useState} from 'react';
import {CheckCircle2, Download, HeartHandshake, LifeBuoy} from 'lucide-react';

interface CalmModeViewProps {
  onSaveEverything: () => void;
  onFixUrgent: () => void;
  onExitCalmMode: () => void;
}

export const CalmModeView: React.FC<CalmModeViewProps> = ({
  onSaveEverything,
  onFixUrgent,
  onExitCalmMode,
}) => {
  const [savedNotice, setSavedNotice] = useState(false);

  const handleSave = () => {
    onSaveEverything();
    setSavedNotice(true);
    window.setTimeout(() => setSavedNotice(false), 3800);
  };

  return (
    <div
      className="flex min-h-dvh flex-col items-center justify-center px-5 py-12"
      style={{backgroundColor: 'var(--bg-canvas)'}}
    >
      <div className="w-full max-w-xl text-center">
        <span
          className="mx-auto flex h-16 w-16 items-center justify-center rounded-3xl"
          style={{
            backgroundColor: 'var(--accent-soft)',
            color: 'var(--accent-text)',
          }}
        >
          <HeartHandshake className="h-8 w-8" aria-hidden="true" />
        </span>

        <h1
          className="mt-6 text-2xl leading-snug font-bold tracking-tight sm:text-4xl"
          style={{color: 'var(--text-primary)', textWrap: 'balance'}}
        >
          Tranquilo, guarda, respira, no borres nada.
        </h1>
        <p
          className="mt-3 text-base leading-relaxed sm:text-lg"
          style={{color: 'var(--text-secondary)'}}
        >
          Vamos paso a paso, yo te ayudo. Aquí solo tienes dos botones importantes:
        </p>

        <div className="mt-8 grid grid-cols-1 gap-4 sm:grid-cols-2">
          <button
            type="button"
            onClick={handleSave}
            className="flex min-h-[120px] flex-col items-center justify-center gap-3 rounded-3xl px-6 py-7 text-lg font-bold text-white transition-opacity hover:opacity-95"
            style={{backgroundColor: 'var(--accent)'}}
          >
            <Download className="h-8 w-8 shrink-0" aria-hidden="true" />
            <span>Guardar todo</span>
          </button>

          <button
            type="button"
            onClick={onFixUrgent}
            className="calm-button-card flex min-h-[120px] flex-col items-center justify-center gap-3 rounded-3xl px-6 py-7 text-lg font-bold"
            style={{color: 'var(--text-primary)'}}
          >
            <LifeBuoy className="h-8 w-8 shrink-0" style={{color: 'var(--accent-text)'}} aria-hidden="true" />
            <span>Arreglar lo urgente</span>
          </button>
        </div>

        {savedNotice && (
          <p
            role="status"
            aria-live="polite"
            className="mt-6 flex items-center justify-center gap-2 rounded-2xl px-4 py-3 text-sm font-semibold"
            style={{
              backgroundColor: 'var(--success-bg)',
              color: 'var(--success-text)',
            }}
          >
            <CheckCircle2 className="h-5 w-5 shrink-0" aria-hidden="true" />
            Copia de seguridad JSON guardada en tu dispositivo. Nada se perdió.
          </p>
        )}

        <button
          type="button"
          onClick={onExitCalmMode}
          className="mt-10 min-h-[44px] rounded-xl px-4 text-sm font-medium underline underline-offset-4"
          style={{color: 'var(--text-secondary)'}}
        >
          Ya estoy más tranquilo, volver a la app completa
        </button>
      </div>
    </div>
  );
};
