import {Component, type ErrorInfo, type ReactNode} from 'react';
import {Download, RefreshCw, ShieldAlert} from 'lucide-react';
import {createBackupData, downloadTextFile} from '../lib/storage';

interface ErrorBoundaryProps {
  children: ReactNode;
}

interface ErrorBoundaryState {
  hasError: boolean;
}

/**
 * Límite de errores sin detalles internos (Guía §5.1 SEC14 y §8).
 * Evita pantallas en blanco y permite guardar copia JSON con calma.
 */
export class ErrorBoundary extends Component<ErrorBoundaryProps, ErrorBoundaryState> {
  state: ErrorBoundaryState = {hasError: false};

  static getDerivedStateFromError(): ErrorBoundaryState {
    return {hasError: true};
  }

  componentDidCatch(_error: Error, _info: ErrorInfo): void {
    // No se envían datos ni trazas a servicios externos (perfil 100% OFFLINE).
  }

  private handleSaveBackup = () => {
    try {
      const payload = createBackupData();
      const dateStamp = new Date().toISOString().slice(0, 10);
      downloadTextFile(
        `blue-codet-respaldo-${dateStamp}.json`,
        JSON.stringify(payload, null, 2),
        'application/json',
      );
    } catch {
      // Silencioso: no exponer detalles internos en la pantalla de recuperación.
    }
  };

  private handleReload = () => {
    window.location.reload();
  };

  render(): ReactNode {
    if (!this.state.hasError) {
      return this.props.children;
    }

    return (
      <div
        role="alert"
        className="flex min-h-dvh items-center justify-center p-6"
        style={{backgroundColor: 'var(--bg-canvas)', color: 'var(--text-primary)'}}
      >
        <div className="calm-surface w-full max-w-md rounded-3xl p-6 text-center sm:p-8">
          <div
            className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl"
            style={{backgroundColor: 'var(--accent-soft)', color: 'var(--accent-text)'}}
          >
            <ShieldAlert className="h-6 w-6" aria-hidden="true" />
          </div>
          <h1 className="mt-4 text-xl font-bold tracking-tight">
            Algo se interrumpió, pero tus datos siguen a salvo
          </h1>
          <p className="mt-2 text-sm leading-relaxed" style={{color: 'var(--text-secondary)'}}>
            No borres nada. Puedes guardar una copia de seguridad ahora y recargar la pantalla
            para seguir trabajando con tranquilidad.
          </p>
          <div className="mt-6 flex flex-col gap-2.5 sm:flex-row sm:justify-center">
            <button
              type="button"
              onClick={this.handleSaveBackup}
              className="flex min-h-[46px] items-center justify-center gap-2 rounded-xl border px-4 text-sm font-semibold"
              style={{
                backgroundColor: 'var(--bg-surface)',
                borderColor: 'var(--border-hairline)',
                color: 'var(--text-primary)',
              }}
            >
              <Download className="h-4 w-4 shrink-0" aria-hidden="true" />
              Guardar copia JSON
            </button>
            <button
              type="button"
              onClick={this.handleReload}
              className="flex min-h-[46px] items-center justify-center gap-2 rounded-xl px-4 text-sm font-semibold text-white"
              style={{backgroundColor: 'var(--accent)'}}
            >
              <RefreshCw className="h-4 w-4 shrink-0" aria-hidden="true" />
              Recargar Blue Codet
            </button>
          </div>
        </div>
      </div>
    );
  }
}
