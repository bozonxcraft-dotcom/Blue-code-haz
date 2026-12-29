import React from 'react';
import {RefreshCw, WifiOff} from 'lucide-react';

interface PWABannersProps {
  isOnline: boolean;
  updateReady: boolean;
  onApplyUpdate: () => void;
  liftForTaskbar?: boolean;
}

export const PWABanners: React.FC<PWABannersProps> = ({
  isOnline,
  updateReady,
  onApplyUpdate,
  liftForTaskbar = false,
}) => {
  if (isOnline && !updateReady) return null;

  return (
    <div
      className={`fixed right-4 left-4 z-40 mx-auto flex max-w-md flex-col gap-2 sm:left-auto${
        liftForTaskbar
          ? ' bottom-[calc(5rem+env(safe-area-inset-bottom,0px))]'
          : ' bottom-[calc(1rem+env(safe-area-inset-bottom,0px))]'
      }`}
    >
      {updateReady && (
        <div
          role="status"
          aria-live="polite"
          className="calm-surface flex items-center justify-between gap-3 rounded-2xl px-4 py-3 shadow-sm"
        >
          <span className="text-sm font-medium" style={{color: 'var(--text-primary)'}}>
            Hay una versión nueva disponible.
          </span>
          <button
            type="button"
            onClick={onApplyUpdate}
            className="flex min-h-[40px] shrink-0 items-center gap-1.5 rounded-xl px-3.5 text-sm font-semibold text-white whitespace-nowrap"
            style={{backgroundColor: 'var(--accent)'}}
          >
            <RefreshCw className="h-4 w-4" aria-hidden="true" />
            Actualizar
          </button>
        </div>
      )}

      {!isOnline && (
        <div
          role="status"
          aria-live="polite"
          className="calm-surface flex items-center gap-2.5 rounded-2xl px-4 py-2.5 text-sm font-medium shadow-sm"
          style={{color: 'var(--text-secondary)'}}
        >
          <WifiOff className="h-4 w-4 shrink-0" style={{color: 'var(--accent-text)'}} aria-hidden="true" />
          Sin conexión · Todo sigue funcionando localmente.
        </div>
      )}
    </div>
  );
};
