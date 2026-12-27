import React, {useEffect} from 'react';
import {Share, SquarePlus, X} from 'lucide-react';

interface IOSInstallModalProps {
  open: boolean;
  onClose: () => void;
}

export const IOSInstallModal: React.FC<IOSInstallModalProps> = ({open, onClose}) => {
  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-xs"
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="ios-install-title"
        className="calm-surface w-full max-w-sm rounded-3xl p-6"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-3">
          <h2
            id="ios-install-title"
            className="text-lg font-bold"
            style={{color: 'var(--text-primary)'}}
          >
            Instalar en iPhone o iPad
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Cerrar"
            className="flex min-h-[40px] min-w-[40px] items-center justify-center rounded-xl"
            style={{color: 'var(--text-secondary)'}}
          >
            <X className="h-5 w-5" aria-hidden="true" />
          </button>
        </div>

        <ol className="mt-4 space-y-3 text-sm leading-relaxed" style={{color: 'var(--text-secondary)'}}>
          <li className="flex items-start gap-3">
            <Share className="mt-0.5 h-5 w-5 shrink-0" style={{color: 'var(--accent-text)'}} aria-hidden="true" />
            <span>
              Toca el botón <strong style={{color: 'var(--text-primary)'}}>Compartir</strong> en la barra de Safari.
            </span>
          </li>
          <li className="flex items-start gap-3">
            <SquarePlus className="mt-0.5 h-5 w-5 shrink-0" style={{color: 'var(--accent-text)'}} aria-hidden="true" />
            <span>
              Elige <strong style={{color: 'var(--text-primary)'}}>Añadir a pantalla de inicio</strong> y confirma.
            </span>
          </li>
        </ol>

        <button
          type="button"
          onClick={onClose}
          className="mt-6 min-h-[48px] w-full rounded-xl text-sm font-semibold text-white"
          style={{backgroundColor: 'var(--accent)'}}
        >
          Entendido
        </button>
      </div>
    </div>
  );
};
