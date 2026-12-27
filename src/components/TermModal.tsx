import React, {useEffect} from 'react';
import {HelpCircle, X} from 'lucide-react';
import type {PlainTerm} from '../lib/learning';

interface TermModalProps {
  term: PlainTerm | null;
  onClose: () => void;
}

export const TermModal: React.FC<TermModalProps> = ({term, onClose}) => {
  useEffect(() => {
    if (!term) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [term, onClose]);

  if (!term) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-xs"
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="plain-term-title"
        className="calm-surface w-full max-w-md rounded-3xl p-6 sm:p-7"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-3">
          <div>
            <p className="text-xs font-semibold" style={{color: 'var(--accent-text)'}}>
              En fácil (como a un niño de 10 años)
            </p>
            <h2
              id="plain-term-title"
              className="mt-1 text-xl font-bold"
              style={{color: 'var(--text-primary)'}}
            >
              {term.shortTitle}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Cerrar explicación"
            className="flex min-h-[40px] min-w-[40px] shrink-0 items-center justify-center rounded-xl"
            style={{color: 'var(--text-secondary)'}}
          >
            <X className="h-5 w-5" aria-hidden="true" />
          </button>
        </div>

        <p
          className="mt-4 text-base leading-relaxed"
          style={{color: 'var(--text-primary)'}}
        >
          {term.explanation10yo}
        </p>

        <div
          className="mt-4 rounded-2xl p-4 text-sm leading-relaxed"
          style={{
            backgroundColor: 'var(--bg-subtle)',
            color: 'var(--text-secondary)',
          }}
        >
          <strong style={{color: 'var(--text-primary)'}}>Ejemplo fácil:</strong> {term.example}
        </div>

        <button
          type="button"
          onClick={onClose}
          className="mt-6 min-h-[48px] w-full rounded-xl text-sm font-semibold text-white"
          style={{backgroundColor: 'var(--accent)'}}
        >
          ¡Entendido!
        </button>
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
