import React, {lazy, Suspense, useEffect, useState} from 'react';
import {
  Activity,
  BookOpen,
  Cloud,
  Download,
  FlaskConical,
  Monitor,
  Moon,
  Power,
  RefreshCw,
  Sparkles,
  Sun,
} from 'lucide-react';
import type {ThemeMode} from '../lib/storage';

const CloudSyncPanel = lazy(() =>
  import('./CloudSyncPanel').then((m) => ({default: m.CloudSyncPanel})),
);

export type SettingsQuickTab = 'bucle' | 'habilidades' | 'biblioteca' | 'practica' | 'nube';

export interface SettingsControlPanelProps {
  fullRepoMode: boolean;
  agentAvailable: boolean;
  checking: boolean;
  onToggleFullRepo: (next: boolean) => void;
  onRetryAgent: () => void;
  onJumpTab: (tab: SettingsQuickTab) => void;
  desktopMode?: boolean;
  onToggleDesktopMode?: () => void;
  theme?: ThemeMode;
  onToggleTheme?: () => void;
  onExportBackup?: () => void;
}

const FOCUS_RING =
  'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent)]';

export const SettingsControlPanel: React.FC<SettingsControlPanelProps> = ({
  fullRepoMode,
  agentAvailable,
  checking,
  onToggleFullRepo,
  onRetryAgent,
  onJumpTab,
  desktopMode,
  onToggleDesktopMode,
  theme,
  onToggleTheme,
  onExportBackup,
}) => {
  const [online, setOnline] = useState(() =>
    typeof navigator === 'undefined' ? true : navigator.onLine,
  );
  const [firebaseOpen, setFirebaseOpen] = useState(false);

  useEffect(() => {
    const sync = () => setOnline(navigator.onLine);
    window.addEventListener('online', sync);
    window.addEventListener('offline', sync);
    return () => {
      window.removeEventListener('online', sync);
      window.removeEventListener('offline', sync);
    };
  }, []);

  const agentLabel = fullRepoMode
    ? agentAvailable
      ? 'Conectado'
      : 'Sin respuesta'
    : 'Dormido';

  return (
    <div className="space-y-4">
      <section
        aria-label="Panel de control de Agente y Firebase"
        className="b3-stagger grid grid-cols-1 gap-3 md:grid-cols-3"
      >
        {/* Agente local */}
        <article className="calm-surface flex flex-col justify-between gap-4 rounded-2xl p-5">
          <div className="space-y-1.5">
            <div className="flex items-center justify-between gap-2">
              <h2 className="text-sm font-bold sm:text-base" style={{color: 'var(--text-primary)'}}>
                Agente local
              </h2>
              <span
                className="rounded-lg px-2 py-0.5 text-[11px] font-bold"
                style={{
                  backgroundColor:
                    fullRepoMode && agentAvailable
                      ? 'var(--success-bg)'
                      : fullRepoMode
                        ? 'var(--warning-bg)'
                        : 'var(--bg-subtle)',
                  color:
                    fullRepoMode && agentAvailable
                      ? 'var(--success-text)'
                      : fullRepoMode
                        ? 'var(--warning-text)'
                        : 'var(--text-secondary)',
                }}
              >
                {agentLabel}
              </span>
            </div>
            <p className="text-xs leading-relaxed" style={{color: 'var(--text-secondary)'}}>
              Servidor local con Ollama y memoria SQLite en tu computador. Sin claves ni uso en la nube.
            </p>
          </div>

          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => onToggleFullRepo(!fullRepoMode)}
              aria-pressed={fullRepoMode}
              className={`b3-tab-btn flex min-h-[40px] flex-1 items-center justify-center gap-1.5 rounded-xl px-3 text-xs font-bold whitespace-nowrap ${FOCUS_RING}`}
              style={{
                backgroundColor: fullRepoMode ? 'var(--accent)' : 'var(--bg-subtle)',
                color: fullRepoMode ? '#FFFFFF' : 'var(--text-primary)',
                border: `1px solid ${fullRepoMode ? 'var(--accent)' : 'var(--border-hairline)'}`,
              }}
            >
              <Power className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              {fullRepoMode ? 'Dormir agente' : 'Activar repo local'}
            </button>
            <button
              type="button"
              disabled={!fullRepoMode || checking}
              onClick={onRetryAgent}
              aria-label="Probar conexión del agente local"
              className={`b3-tab-btn flex min-h-[40px] items-center justify-center gap-1.5 rounded-xl border px-3 text-xs font-semibold disabled:opacity-45 ${FOCUS_RING}`}
              style={{
                backgroundColor: 'var(--bg-surface)',
                borderColor: 'var(--border-hairline)',
                color: 'var(--accent-text)',
              }}
            >
              <RefreshCw className={`h-3.5 w-3.5 ${checking ? 'animate-spin' : ''}`} aria-hidden="true" />
              Probar
            </button>
          </div>
        </article>

        {/* Firebase (Nube privada) */}
        <article className="calm-surface flex flex-col justify-between gap-4 rounded-2xl p-5">
          <div className="space-y-1.5">
            <div className="flex items-center justify-between gap-2">
              <h2 className="text-sm font-bold sm:text-base" style={{color: 'var(--text-primary)'}}>
                Firebase (Nube)
              </h2>
              <span
                className="rounded-lg px-2 py-0.5 text-[11px] font-bold"
                style={{
                  backgroundColor: online ? 'var(--accent-soft)' : 'var(--bg-subtle)',
                  color: online ? 'var(--accent-text)' : 'var(--text-secondary)',
                }}
              >
                {online ? 'Red lista' : 'Sin conexión'}
              </span>
            </div>
            <p className="text-xs leading-relaxed" style={{color: 'var(--text-secondary)'}}>
              Conecta con Google para guardar y exportar fichas del agente o notas en tu espacio privado.
            </p>
          </div>

          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              aria-expanded={firebaseOpen}
              onClick={() => setFirebaseOpen((v) => !v)}
              className={`b3-tab-btn flex min-h-[40px] flex-1 items-center justify-center gap-1.5 rounded-xl px-3 text-xs font-bold text-white whitespace-nowrap ${FOCUS_RING}`}
              style={{backgroundColor: 'var(--accent)'}}
            >
              <Cloud className="h-4 w-4 shrink-0" aria-hidden="true" />
              {firebaseOpen ? 'Ocultar panel nube' : 'Conectar Firebase'}
            </button>
            <button
              type="button"
              onClick={() => onJumpTab('nube')}
              className={`b3-tab-btn flex min-h-[40px] items-center justify-center rounded-xl border px-3 text-xs font-semibold whitespace-nowrap ${FOCUS_RING}`}
              style={{
                backgroundColor: 'var(--bg-surface)',
                borderColor: 'var(--border-hairline)',
                color: 'var(--text-primary)',
              }}
            >
              Abrir pestaña
            </button>
          </div>
        </article>

        {/* Interfaz y respaldo */}
        <article className="calm-surface flex flex-col justify-between gap-4 rounded-2xl p-5">
          <div className="space-y-1.5">
            <h2 className="text-sm font-bold sm:text-base" style={{color: 'var(--text-primary)'}}>
              Entorno y respaldo
            </h2>
            <p className="text-xs leading-relaxed" style={{color: 'var(--text-secondary)'}}>
              Configura el modo Escritorio, tema visual y tu copia local JSON desde un solo lugar.
            </p>
          </div>

          <div className="flex flex-wrap gap-2">
            {onToggleDesktopMode && (
              <button
                type="button"
                aria-pressed={Boolean(desktopMode)}
                onClick={onToggleDesktopMode}
                className={`b3-tab-btn flex min-h-[40px] items-center gap-1.5 rounded-xl border px-3 text-xs font-semibold whitespace-nowrap ${FOCUS_RING}`}
                style={{
                  backgroundColor: desktopMode ? 'var(--accent-soft)' : 'var(--bg-surface)',
                  borderColor: desktopMode ? 'var(--accent)' : 'var(--border-hairline)',
                  color: desktopMode ? 'var(--accent-text)' : 'var(--text-primary)',
                }}
              >
                <Monitor className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                Escritorio: {desktopMode ? 'ON' : 'OFF'}
              </button>
            )}
            {onToggleTheme && (
              <button
                type="button"
                onClick={onToggleTheme}
                className={`b3-tab-btn flex min-h-[40px] items-center gap-1.5 rounded-xl border px-3 text-xs font-semibold whitespace-nowrap ${FOCUS_RING}`}
                style={{
                  backgroundColor: 'var(--bg-surface)',
                  borderColor: 'var(--border-hairline)',
                  color: 'var(--text-primary)',
                }}
              >
                {theme === 'dark' ? (
                  <Sun className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                ) : (
                  <Moon className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                )}
                {theme === 'dark' ? 'Claro' : 'Oscuro'}
              </button>
            )}
            {onExportBackup && (
              <button
                type="button"
                onClick={onExportBackup}
                className={`b3-tab-btn flex min-h-[40px] items-center gap-1.5 rounded-xl border px-3 text-xs font-semibold whitespace-nowrap ${FOCUS_RING}`}
                style={{
                  backgroundColor: 'var(--bg-surface)',
                  borderColor: 'var(--border-hairline)',
                  color: 'var(--text-primary)',
                }}
              >
                <Download className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                Respaldo JSON
              </button>
            )}
          </div>
        </article>
      </section>

      {/* Panel de Firebase incrustado allí mismo cuando el usuario lo abre */}
      {firebaseOpen && (
        <div className="b3-panel-in">
          <Suspense
            fallback={
              <div className="calm-surface rounded-2xl p-6 text-center text-sm" style={{color: 'var(--text-secondary)'}}>
                Cargando Firebase…
              </div>
            }
          >
            <CloudSyncPanel />
          </Suspense>
        </div>
      )}

      {/* Accesos rápidos a las secciones del agente */}
      <nav
        aria-label="Accesos rápidos de configuración del agente"
        className="grid grid-cols-2 gap-2.5 sm:grid-cols-4"
      >
        {(
          [
            {id: 'bucle', label: 'Bucle / Tools', Icon: Activity},
            {id: 'habilidades', label: 'Habilidades', Icon: Sparkles},
            {id: 'biblioteca', label: 'Biblioteca', Icon: BookOpen},
            {id: 'practica', label: 'Práctica', Icon: FlaskConical},
          ] as const
        ).map(({id, label, Icon}) => (
          <button
            key={id}
            type="button"
            onClick={() => onJumpTab(id)}
            className={`b3-card-lift flex min-h-[48px] items-center justify-center gap-2 rounded-2xl border px-3 py-2.5 text-xs font-semibold sm:text-sm ${FOCUS_RING}`}
            style={{
              backgroundColor: 'var(--bg-surface)',
              borderColor: 'var(--border-hairline)',
              color: 'var(--text-primary)',
            }}
          >
            <Icon className="h-4 w-4 shrink-0" style={{color: 'var(--accent-text)'}} aria-hidden="true" />
            <span className="truncate">{label}</span>
          </button>
        ))}
      </nav>
    </div>
  );
};
