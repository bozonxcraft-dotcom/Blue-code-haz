import React, {useEffect, useMemo, useRef, useState} from 'react';
import {
  Download,
  Home,
  LayoutGrid,
  LogOut,
  Maximize2,
  Minimize2,
  Minus,
  Moon,
  Settings,
  Sun,
  Upload,
  X,
} from 'lucide-react';
import type {ThemeMode} from '../lib/storage';
import {MENU_GROUPS, type AppView, type MenuGroupItem} from './AppHeader';
import {ToolCosmicIcon} from './ToolCosmicIcon';

interface ShortcutEntry extends MenuGroupItem {
  groupLabel: string;
}

const ALL_SHORTCUTS: ReadonlyArray<ShortcutEntry> = MENU_GROUPS.flatMap((group) =>
  group.items.map((item) => ({...item, groupLabel: group.label})),
);

const SHORTCUT_BY_ID = new Map<AppView, ShortcutEntry>(
  ALL_SHORTCUTS.map((entry) => [entry.id, entry]),
);

const ShortcutIcon: React.FC<{item: MenuGroupItem; size?: 'lg' | 'sm'}> = ({item, size = 'lg'}) => {
  const isSm = size === 'sm';
  if (item.iconId && item.cosmicPos) {
    return (
      <ToolCosmicIcon
        id={item.iconId}
        cosmicPos={item.cosmicPos}
        sizeClass={isSm ? 'h-5 w-5' : 'h-12 w-12'}
        imgClassName={isSm ? 'rounded-[5px]' : 'rounded-[12px]'}
      />
    );
  }
  return (
    <span
      className={`flex shrink-0 items-center justify-center border ${
        isSm ? 'h-5 w-5 rounded-[5px]' : 'h-12 w-12 rounded-[12px]'
      }`}
      style={{
        backgroundColor: 'var(--bg-subtle)',
        borderColor: 'var(--border-hairline)',
        color: 'var(--accent-text)',
      }}
    >
      <Settings className={isSm ? 'h-3 w-3' : 'h-6 w-6'} aria-hidden="true" />
    </span>
  );
};

export interface DesktopHomeProps {
  onSelectTool: (view: AppView) => void;
  onExportBackup: () => void;
  onImportBackup: (file: File) => void;
  backupMessage: {type: 'ok' | 'error'; text: string} | null;
  onExitDesktopMode: () => void;
  openWindows?: ReadonlyArray<AppView>;
  minimizedWindows?: ReadonlyArray<AppView>;
}

export const DesktopHome: React.FC<DesktopHomeProps> = ({
  onSelectTool,
  onExportBackup,
  onImportBackup,
  backupMessage,
  onExitDesktopMode,
  openWindows = [],
  minimizedWindows = [],
}) => {
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  return (
    <section
      aria-label="Escritorio Blue Codet"
      className="b3-panel-in mx-auto flex w-full max-w-6xl flex-1 flex-col gap-5 px-4 py-6 sm:px-6 sm:py-8"
    >
      <div
        className="flex flex-wrap items-center justify-between gap-3 border px-4 py-3"
        style={{
          backgroundColor: 'var(--bg-surface)',
          borderColor: 'var(--border-hairline)',
          borderRadius: 'var(--radius-card)',
        }}
      >
        <div className="min-w-0">
          <h1
            className="text-lg font-bold tracking-tight sm:text-xl"
            style={{color: 'var(--text-primary)'}}
          >
            Escritorio
          </h1>
          <p className="text-xs sm:text-sm" style={{color: 'var(--text-secondary)'}}>
            Abre cualquier herramienta desde los accesos directos o la barra inferior.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={onExportBackup}
            className="flex min-h-[40px] items-center gap-1.5 rounded-xl border px-3 text-xs font-semibold transition-colors hover:opacity-90"
            style={{
              backgroundColor: 'var(--bg-subtle)',
              borderColor: 'var(--border-hairline)',
              color: 'var(--text-primary)',
            }}
          >
            <Download className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            <span>Exportar</span>
          </button>

          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="flex min-h-[40px] items-center gap-1.5 rounded-xl border px-3 text-xs font-semibold transition-colors hover:opacity-90"
            style={{
              backgroundColor: 'var(--bg-subtle)',
              borderColor: 'var(--border-hairline)',
              color: 'var(--text-primary)',
            }}
          >
            <Upload className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            <span>Importar</span>
          </button>
          <input
            ref={fileInputRef}
            type="file"
            accept="application/json,.json"
            className="sr-only"
            aria-label="Importar copia de respaldo JSON"
            onChange={(e) => {
              const file = e.target.files?.[0];
              if (file) onImportBackup(file);
              e.target.value = '';
            }}
          />

          <button
            type="button"
            onClick={onExitDesktopMode}
            className="flex min-h-[40px] items-center gap-1.5 rounded-xl border px-3 text-xs font-semibold transition-colors hover:opacity-90"
            style={{
              backgroundColor: 'var(--accent-soft)',
              borderColor: 'var(--accent)',
              color: 'var(--accent-text)',
            }}
          >
            <LogOut className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            <span>Inicio clásico</span>
          </button>
        </div>
      </div>

      {backupMessage && (
        <div
          role="status"
          aria-live="polite"
          className="rounded-xl border px-4 py-2.5 text-xs font-semibold sm:text-sm"
          style={{
            backgroundColor:
              backupMessage.type === 'ok' ? 'var(--accent-soft)' : 'var(--danger-bg)',
            borderColor:
              backupMessage.type === 'ok' ? 'var(--accent)' : 'var(--danger-text)',
            color:
              backupMessage.type === 'ok' ? 'var(--accent-text)' : 'var(--danger-text)',
          }}
        >
          {backupMessage.text}
        </div>
      )}

      <div
        role="list"
        aria-label="Accesos directos de herramientas"
        className="b3-stagger grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6"
      >
        {ALL_SHORTCUTS.map((item) => {
          const isOpen = openWindows.includes(item.id);
          const isMin = minimizedWindows.includes(item.id);
          return (
            <div key={item.id} role="listitem">
              <button
                type="button"
                onClick={() => onSelectTool(item.id)}
                className="b3-card-lift relative flex h-full min-h-[118px] w-full flex-col items-center justify-center gap-2.5 border p-3.5 text-center transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent)]"
                style={{
                  backgroundColor: 'var(--bg-surface)',
                  borderColor: isOpen ? 'var(--accent)' : 'var(--border-hairline)',
                  borderRadius: 'var(--radius-card)',
                }}
              >
                {isOpen && (
                  <span
                    aria-label={isMin ? 'Ventana minimizada' : 'Ventana abierta'}
                    title={isMin ? 'Minimizada' : 'Abierta'}
                    className="absolute top-2.5 right-2.5 h-2.5 w-2.5 rounded-full"
                    style={{
                      backgroundColor: isMin ? 'transparent' : 'var(--accent)',
                      border: '2px solid var(--accent)',
                    }}
                  />
                )}
                <ShortcutIcon item={item} size="lg" />
                <span className="flex flex-col items-center gap-0.5">
                  <span
                    className="line-clamp-2 text-xs font-semibold leading-tight sm:text-sm"
                    style={{color: 'var(--text-primary)'}}
                  >
                    {item.label}
                  </span>
                  <span className="text-[11px]" style={{color: 'var(--text-muted)'}}>
                    {isMin ? 'Minimizada' : item.groupLabel}
                  </span>
                </span>
              </button>
            </div>
          );
        })}
      </div>
    </section>
  );
};

export interface DesktopWindowFrameProps {
  view: AppView;
  maximized: boolean;
  onMinimize: () => void;
  onToggleMaximize: () => void;
  onClose: () => void;
  children: React.ReactNode;
}

export const DesktopWindowFrame: React.FC<DesktopWindowFrameProps> = ({
  view,
  maximized,
  onMinimize,
  onToggleMaximize,
  onClose,
  children,
}) => {
  const entry = SHORTCUT_BY_ID.get(view);
  const title = entry?.label ?? 'Herramienta';

  return (
    <div
      className={
        maximized
          ? 'flex w-full flex-1 flex-col'
          : 'flex w-full flex-1 flex-col md:px-4 md:pt-4 md:pb-3 lg:px-6'
      }
    >
      <div
        role="region"
        aria-label={`Ventana: ${title}`}
        className={
          maximized
            ? 'flex w-full flex-1 flex-col md:border-y'
            : 'b3-panel-in mx-auto flex w-full max-w-6xl flex-1 flex-col md:overflow-hidden md:rounded-2xl md:border md:shadow-2xl'
        }
        style={{borderColor: 'var(--border-hairline)'}}
      >
        <div
          onDoubleClick={onToggleMaximize}
          className="hidden h-11 shrink-0 select-none items-center justify-between gap-2 border-b px-3 backdrop-blur-md md:flex"
          style={{
            backgroundColor: 'color-mix(in srgb, var(--bg-surface) 92%, transparent)',
            borderColor: 'var(--border-hairline)',
          }}
        >
          <div className="flex min-w-0 items-center gap-2">
            {entry && <ShortcutIcon item={entry} size="sm" />}
            <span
              className="truncate text-xs font-bold tracking-tight"
              style={{color: 'var(--text-primary)'}}
            >
              {title}
            </span>
          </div>

          <div className="flex shrink-0 items-center gap-1">
            <button
              type="button"
              onClick={onMinimize}
              aria-label={`Minimizar ${title}`}
              title="Minimizar al escritorio"
              className="flex h-8 w-8 items-center justify-center rounded-lg transition-colors hover:bg-[var(--bg-subtle)]"
              style={{color: 'var(--text-secondary)'}}
            >
              <Minus className="h-4 w-4" aria-hidden="true" />
            </button>
            <button
              type="button"
              onClick={onToggleMaximize}
              aria-label={maximized ? `Restaurar ${title}` : `Maximizar ${title}`}
              title={maximized ? 'Restaurar ventana' : 'Maximizar ventana'}
              className="flex h-8 w-8 items-center justify-center rounded-lg transition-colors hover:bg-[var(--bg-subtle)]"
              style={{color: 'var(--text-secondary)'}}
            >
              {maximized ? (
                <Minimize2 className="h-3.5 w-3.5" aria-hidden="true" />
              ) : (
                <Maximize2 className="h-3.5 w-3.5" aria-hidden="true" />
              )}
            </button>
            <button
              type="button"
              onClick={onClose}
              aria-label={`Cerrar ${title}`}
              title="Cerrar ventana"
              className="flex h-8 w-8 items-center justify-center rounded-lg transition-colors hover:bg-[var(--danger-bg)] hover:text-[var(--danger-text)]"
              style={{color: 'var(--text-secondary)'}}
            >
              <X className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>
        </div>

        <div className="flex flex-1 flex-col md:bg-[color-mix(in_srgb,var(--bg-canvas)_82%,transparent)] md:backdrop-blur-sm">{children}</div>
      </div>
    </div>
  );
};

export interface DesktopTaskbarProps {
  activeView: AppView;
  openWindows: ReadonlyArray<AppView>;
  minimizedWindows: ReadonlyArray<AppView>;
  onNavigate: (view: AppView) => void;
  onSelectWindow: (view: AppView) => void;
  onCloseWindow: (view: AppView) => void;
  theme: ThemeMode;
  onToggleTheme: () => void;
  onExportBackup: () => void;
  onExitDesktopMode: () => void;
}

function formatClock(now: Date): {time: string; label: string} {
  const time = now.toLocaleTimeString('es', {hour: '2-digit', minute: '2-digit', hour12: false});
  const date = now.toLocaleDateString('es', {weekday: 'short', day: 'numeric', month: 'short'});
  return {time, label: `${date}, ${time}`};
}

export const DesktopTaskbar: React.FC<DesktopTaskbarProps> = ({
  activeView,
  openWindows,
  minimizedWindows,
  onNavigate,
  onSelectWindow,
  onCloseWindow,
  theme,
  onToggleTheme,
  onExportBackup,
  onExitDesktopMode,
}) => {
  const [startOpen, setStartOpen] = useState(false);
  const [clock, setClock] = useState(() => formatClock(new Date()));
  const rootRef = useRef<HTMLDivElement | null>(null);
  const startBtnRef = useRef<HTMLButtonElement | null>(null);
  const startMenuRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const id = window.setInterval(() => {
      setClock(formatClock(new Date()));
    }, 15_000);
    return () => window.clearInterval(id);
  }, []);

  useEffect(() => {
    if (!startOpen) return;
    const rafId = window.requestAnimationFrame(() => {
      const first = startMenuRef.current?.querySelector<HTMLButtonElement>('button:not([disabled])');
      first?.focus();
    });
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setStartOpen(false);
        startBtnRef.current?.focus();
      }
    };
    const onPointer = (e: MouseEvent | TouchEvent) => {
      if (rootRef.current && !rootRef.current.contains(e.target as Node)) {
        setStartOpen(false);
      }
    };
    document.addEventListener('keydown', onKey);
    document.addEventListener('mousedown', onPointer);
    document.addEventListener('touchstart', onPointer);
    return () => {
      window.cancelAnimationFrame(rafId);
      document.removeEventListener('keydown', onKey);
      document.removeEventListener('mousedown', onPointer);
      document.removeEventListener('touchstart', onPointer);
    };
  }, [startOpen]);

  const taskbarItems = useMemo(
    () =>
      openWindows
        .map((id) => SHORTCUT_BY_ID.get(id))
        .filter((entry): entry is ShortcutEntry => Boolean(entry)),
    [openWindows],
  );

  const pickView = (view: AppView) => {
    setStartOpen(false);
    onNavigate(view);
  };

  return (
    <div
      ref={rootRef}
      className="fixed right-0 bottom-0 left-0 z-30"
      style={{paddingBottom: 'env(safe-area-inset-bottom, 0px)'}}
    >
      {startOpen && (
        <div
          ref={startMenuRef}
          id="desktop-start-menu"
          role="dialog"
          aria-label="Menú Inicio de escritorio"
          className="b3-panel-in fixed bottom-[calc(62px+env(safe-area-inset-bottom,0px))] left-3 right-3 z-40 max-h-[min(72dvh,520px)] overflow-y-auto rounded-2xl border p-4 shadow-2xl backdrop-blur-xl sm:right-auto sm:w-[440px]"
          style={{
            backgroundColor: 'color-mix(in srgb, var(--bg-surface) 95%, transparent)',
            borderColor: 'var(--border-hairline)',
          }}
        >
          <div className="mb-3 flex items-center justify-between gap-2 border-b pb-2.5" style={{borderColor: 'var(--border-hairline)'}}>
            <span className="text-sm font-bold" style={{color: 'var(--text-primary)'}}>
              Blue Codet
            </span>
            <button
              type="button"
              onClick={() => pickView('home')}
              className="flex min-h-[34px] items-center gap-1.5 rounded-lg border px-2.5 text-xs font-semibold"
              style={{
                backgroundColor: activeView === 'home' ? 'var(--accent-soft)' : 'var(--bg-subtle)',
                borderColor: activeView === 'home' ? 'var(--accent)' : 'var(--border-hairline)',
                color: activeView === 'home' ? 'var(--accent-text)' : 'var(--text-primary)',
              }}
            >
              <Home className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Escritorio</span>
            </button>
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            {MENU_GROUPS.map((group) => (
              <div key={group.id}>
                <p
                  className="mb-1.5 px-1 text-[11px] font-bold uppercase tracking-wide"
                  style={{color: 'var(--text-muted)'}}
                >
                  {group.label}
                </p>
                <div className="flex flex-col gap-1">
                  {group.items.map((item) => {
                    const active = activeView === item.id;
                    return (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => pickView(item.id)}
                        aria-current={active ? 'page' : undefined}
                        className="flex min-h-[38px] items-center gap-2 rounded-xl border px-2 py-1 text-left text-xs font-semibold transition-colors"
                        style={{
                          backgroundColor: active ? 'var(--accent-soft)' : 'transparent',
                          borderColor: active ? 'var(--accent)' : 'transparent',
                          color: active ? 'var(--accent-text)' : 'var(--text-primary)',
                        }}
                      >
                        <ShortcutIcon item={item} size="sm" />
                        <span className="truncate">{item.label}</span>
                      </button>
                    );
                  })}
                </div>
              </div>
            ))}
          </div>

          <div
            className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t pt-3"
            style={{borderColor: 'var(--border-hairline)'}}
          >
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => {
                  onToggleTheme();
                }}
                className="flex min-h-[36px] items-center gap-1.5 rounded-xl border px-2.5 text-xs font-semibold"
                style={{
                  backgroundColor: 'var(--bg-subtle)',
                  borderColor: 'var(--border-hairline)',
                  color: 'var(--text-primary)',
                }}
              >
                {theme === 'dark' ? (
                  <Sun className="h-3.5 w-3.5" aria-hidden="true" />
                ) : (
                  <Moon className="h-3.5 w-3.5" aria-hidden="true" />
                )}
                <span>{theme === 'dark' ? 'Claro' : 'Oscuro'}</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  setStartOpen(false);
                  onExportBackup();
                }}
                className="flex min-h-[36px] items-center gap-1.5 rounded-xl border px-2.5 text-xs font-semibold"
                style={{
                  backgroundColor: 'var(--bg-subtle)',
                  borderColor: 'var(--border-hairline)',
                  color: 'var(--text-primary)',
                }}
              >
                <Download className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Respaldo</span>
              </button>
            </div>

            <button
              type="button"
              onClick={() => {
                setStartOpen(false);
                onExitDesktopMode();
              }}
              className="flex min-h-[36px] items-center gap-1.5 rounded-xl border px-2.5 text-xs font-semibold"
              style={{
                backgroundColor: 'var(--accent-soft)',
                borderColor: 'var(--accent)',
                color: 'var(--accent-text)',
              }}
            >
              <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Modo clásico</span>
            </button>
          </div>
        </div>
      )}

      <nav
        aria-label="Barra de tareas de escritorio"
        className="flex h-14 items-center justify-between gap-2 border-t px-2.5 backdrop-blur-md sm:px-4"
        style={{
          backgroundColor: 'color-mix(in srgb, var(--bg-canvas) 92%, transparent)',
          borderColor: 'var(--border-hairline)',
        }}
      >
        <div className="flex min-w-0 flex-1 items-center gap-2">
          <button
            ref={startBtnRef}
            type="button"
            onClick={() => setStartOpen((v) => !v)}
            aria-expanded={startOpen}
            aria-controls="desktop-start-menu"
            className="flex min-h-[40px] shrink-0 items-center gap-1.5 rounded-xl border px-3 text-xs font-bold whitespace-nowrap transition-colors"
            style={{
              backgroundColor: startOpen ? 'var(--accent)' : 'var(--accent-soft)',
              borderColor: 'var(--accent)',
              color: startOpen ? '#FFFFFF' : 'var(--accent-text)',
            }}
          >
            <LayoutGrid className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span>Inicio</span>
          </button>

          <button
            type="button"
            onClick={() => pickView('home')}
            aria-label="Ir al escritorio"
            aria-current={activeView === 'home' ? 'page' : undefined}
            className="flex min-h-[40px] min-w-[40px] shrink-0 items-center justify-center rounded-xl border transition-colors"
            style={{
              backgroundColor: activeView === 'home' ? 'var(--accent-soft)' : 'var(--bg-surface)',
              borderColor: activeView === 'home' ? 'var(--accent)' : 'var(--border-hairline)',
              color: activeView === 'home' ? 'var(--accent-text)' : 'var(--text-secondary)',
            }}
          >
            <Home className="h-4 w-4" aria-hidden="true" />
          </button>

          {taskbarItems.length > 0 && (
            <div className="b3-hstrip flex min-w-0 flex-1 items-center gap-1.5 overflow-x-auto py-1">
              {taskbarItems.map((item) => {
                const active = activeView === item.id;
                const minimized = minimizedWindows.includes(item.id);
                return (
                  <div
                    key={item.id}
                    className="relative flex min-h-[38px] max-w-[180px] shrink-0 items-center rounded-xl border transition-colors"
                    style={{
                      backgroundColor: active ? 'var(--accent-soft)' : 'var(--bg-surface)',
                      borderColor: active ? 'var(--accent)' : 'var(--border-hairline)',
                      borderStyle: minimized && !active ? 'dashed' : 'solid',
                      opacity: minimized && !active ? 0.85 : 1,
                    }}
                  >
                    <button
                      type="button"
                      onClick={() => onSelectWindow(item.id)}
                      aria-current={active ? 'page' : undefined}
                      title={active ? `Minimizar ${item.label}` : `Abrir ${item.label}`}
                      className="flex min-h-[36px] min-w-0 flex-1 items-center gap-1.5 px-2.5 text-xs font-semibold whitespace-nowrap"
                      style={{
                        color: active ? 'var(--accent-text)' : 'var(--text-secondary)',
                      }}
                    >
                      <ShortcutIcon item={item} size="sm" />
                      <span className="truncate">{item.label}</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => onCloseWindow(item.id)}
                      aria-label={`Cerrar ${item.label}`}
                      title={`Cerrar ${item.label}`}
                      className="mr-1 hidden h-6 w-6 shrink-0 items-center justify-center rounded-md transition-colors hover:bg-[var(--danger-bg)] hover:text-[var(--danger-text)] sm:flex"
                      style={{color: 'var(--text-muted)'}}
                    >
                      <X className="h-3 w-3" aria-hidden="true" />
                    </button>
                    {active && (
                      <span
                        aria-hidden="true"
                        className="pointer-events-none absolute right-2.5 bottom-0 left-2.5 h-0.5 rounded-full"
                        style={{backgroundColor: 'var(--accent)'}}
                      />
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>

        <div className="flex shrink-0 items-center gap-2">
          <button
            type="button"
            onClick={onExitDesktopMode}
            title="Volver al modo clásico"
            className="hidden min-h-[38px] items-center gap-1 rounded-xl border px-2.5 text-xs font-semibold whitespace-nowrap sm:flex"
            style={{
              backgroundColor: 'var(--bg-surface)',
              borderColor: 'var(--border-hairline)',
              color: 'var(--text-secondary)',
            }}
          >
            <LogOut className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            <span>Clásico</span>
          </button>

          <time
            aria-label={`Hora local: ${clock.label}`}
            title={clock.label}
            className="flex min-h-[38px] items-center rounded-xl border px-2.5 text-xs font-bold tabular-nums"
            style={{
              backgroundColor: 'var(--bg-surface)',
              borderColor: 'var(--border-hairline)',
              color: 'var(--text-primary)',
            }}
          >
            {clock.time}
          </time>
        </div>
      </nav>
    </div>
  );
};
