import React, {useRef} from 'react';
import {Share, SquarePlus, X} from 'lucide-react';
import {useDialogA11y} from '../lib/useDialogA11y';

interface IOSInstallModalProps {
  open: boolean;
  onClose: () => void;
}

export const IOSInstallModal: React.FC<IOSInstallModalProps> = ({open, onClose}) => {
  const dialogRef = useRef<HTMLDivElement | null>(null);
  useDialogA11y(open, dialogRef, onClose);

  if (!open) return null;

  return (
    <div
      className="bc-glass-backdrop bc-glass-backdrop--center bc-fade-in"
      onClick={onClose}
    >
      <div
        ref={dialogRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby="ios-install-title"
        className="bc-glass-sheet bc-sheet-in max-w-sm"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="bc-sheet-handle" aria-hidden="true" />
        <div className="bc-sheet-header">
          <h2
            id="ios-install-title"
            className="text-base font-bold"
            style={{color: 'var(--text-primary)'}}
          >
            Instalar en iPhone o iPad
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Cerrar"
            className="bc-icon-btn shrink-0"
          >
            <X className="h-5 w-5" aria-hidden="true" />
          </button>
        </div>

        <div className="bc-sheet-body">
          <ol className="space-y-3 text-sm leading-relaxed" style={{color: 'var(--text-secondary)'}}>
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
        </div>

        <div className="bc-sheet-footer">
          <button
            type="button"
            onClick={onClose}
            className="btn-primary min-h-[44px] w-full text-sm font-semibold"
          >
            Entendido
          </button>
        </div>
      </div>
    </div>
  );
};
