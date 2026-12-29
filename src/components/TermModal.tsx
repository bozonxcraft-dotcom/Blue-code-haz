import React, {useRef} from 'react';
import {HelpCircle, X} from 'lucide-react';
import type {PlainTerm} from '../lib/learning';
import {useDialogA11y} from '../lib/useDialogA11y';

interface TermModalProps {
  term: PlainTerm | null;
  onClose: () => void;
}

export const TermModal: React.FC<TermModalProps> = ({term, onClose}) => {
  const dialogRef = useRef<HTMLDivElement | null>(null);
  useDialogA11y(Boolean(term), dialogRef, onClose);

  if (!term) return null;

  return (
    <div
      className="bc-glass-backdrop bc-glass-backdrop--center bc-fade-in"
      onClick={onClose}
    >
      <div
        ref={dialogRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby="plain-term-title"
        className="bc-glass-sheet bc-sheet-in max-w-md"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="bc-sheet-handle" aria-hidden="true" />
        <div className="bc-sheet-header">
          <div>
            <p className="text-xs font-semibold" style={{color: 'var(--accent-text)'}}>
              En fácil (como a un niño de 10 años)
            </p>
            <h2
              id="plain-term-title"
              className="mt-0.5 text-lg font-bold"
              style={{color: 'var(--text-primary)'}}
            >
              {term.shortTitle}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Cerrar explicación"
            className="bc-icon-btn shrink-0"
          >
            <X className="h-5 w-5" aria-hidden="true" />
          </button>
        </div>

        <div className="bc-sheet-body">
          <p
            className="text-base leading-relaxed"
            style={{color: 'var(--text-primary)'}}
          >
            {term.explanation10yo}
          </p>

          <div
            className="rounded-xl border p-4 text-sm leading-relaxed"
            style={{
              backgroundColor: 'var(--bc-glass-bg-subtle)',
              borderColor: 'var(--bc-glass-border)',
              color: 'var(--text-secondary)',
            }}
          >
            <strong style={{color: 'var(--text-primary)'}}>Ejemplo fácil:</strong> {term.example}
          </div>
        </div>

        <div className="bc-sheet-footer">
          <button
            type="button"
            onClick={onClose}
            className="btn-primary min-h-[44px] w-full text-sm font-semibold"
          >
            ¡Entendido!
          </button>
        </div>
      </div>
    </div>
  );
};

interface TermLinkProps {
  label: string;
  onClick: () => void;
}

export const TermLink: React.FC<TermLinkProps> = ({label, onClick}) => (
  <button
    type="button"
    onClick={onClick}
    className="inline-flex min-h-[36px] items-center gap-1 rounded-lg px-2 text-xs font-semibold underline decoration-dotted underline-offset-4 transition-opacity hover:opacity-80"
    style={{color: 'var(--accent-text)'}}
    aria-label={`Explicar ${label} en palabras fáciles`}
  >
    <HelpCircle className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
    <span>{label}</span>
  </button>
);
