import React from 'react';
import {Home, Search, Settings} from 'lucide-react';
import {MENU_GROUPS, type AppView} from './AppHeader';
import {ToolCosmicIcon} from './ToolCosmicIcon';

interface DesktopSidebarProps {
  activeView: AppView;
  onNavigate: (view: AppView) => void;
  onOpenCommandPalette?: () => void;
}

/** Menú lateral izquierdo fijo desde 1024 px (lg:), oculto en celular y en Modo Escritorio. */
export const DesktopSidebar: React.FC<DesktopSidebarProps> = ({
  activeView,
  onNavigate,
  onOpenCommandPalette,
}) => (
  <aside
    aria-label="Navegación lateral"
    className="hidden shrink-0 flex-col border-r px-3 py-4 lg:sticky lg:top-16 lg:flex lg:h-[calc(100dvh-4rem)] lg:w-60 lg:overflow-y-auto xl:w-64"
    style={{
      backgroundColor: 'var(--bg-canvas)',
      borderColor: 'var(--border-hairline)',
    }}
  >
    <div className="space-y-1.5">
      <button
        type="button"
        onClick={() => onNavigate('home')}
        aria-current={activeView === 'home' ? 'page' : undefined}
        className="flex min-h-[42px] w-full items-center gap-3 px-3 text-left text-sm font-semibold transition-colors"
        style={{
          backgroundColor: activeView === 'home' ? 'var(--accent-soft)' : 'transparent',
          borderRadius: 'var(--radius-btn)',
          color: activeView === 'home' ? 'var(--accent-text)' : 'var(--text-primary)',
        }}
      >
        <Home className="h-4 w-4 shrink-0" aria-hidden="true" />
        <span>Inicio</span>
      </button>

      {onOpenCommandPalette && (
        <button
          type="button"
          onClick={onOpenCommandPalette}
          aria-label="Abrir búsqueda rápida (Ctrl+K)"
          className="flex min-h-[40px] w-full items-center justify-between gap-2 border px-3 text-xs font-medium transition-colors hover:border-[var(--border-strong)]"
          style={{
            backgroundColor: 'var(--bg-surface)',
            borderColor: 'var(--border-hairline)',
            borderRadius: 'var(--radius-btn)',
            color: 'var(--text-muted)',
          }}
        >
          <span className="flex items-center gap-2">
            <Search className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            <span>Buscar…</span>
          </span>
          <kbd
            className="font-code rounded px-1.5 py-0.5 text-[10px]"
            style={{backgroundColor: 'var(--bg-subtle)', color: 'var(--text-secondary)'}}
          >
            Ctrl+K
          </kbd>
        </button>
      )}
    </div>

    <nav aria-label="Herramientas por categoría" className="mt-5 space-y-5">
      {MENU_GROUPS.map((group) => (
        <div key={group.id} className="space-y-1">
          <p
            className="px-3 text-[11px] font-semibold uppercase tracking-wider"
            style={{color: 'var(--text-muted)'}}
          >
            {group.label}
          </p>
          <ul className="space-y-0.5">
            {group.items.map(({id, label, iconId, cosmicPos}) => {
              const isActive = activeView === id;
              return (
                <li key={id}>
                  <button
                    type="button"
                    onClick={() => onNavigate(id)}
                    aria-current={isActive ? 'page' : undefined}
                    className="group flex min-h-[40px] w-full items-center gap-2.5 px-3 py-1.5 text-left text-sm font-medium transition-colors hover:bg-[var(--bg-subtle)]"
                    style={{
                      backgroundColor: isActive ? 'var(--accent-soft)' : 'transparent',
                      borderRadius: 'var(--radius-btn)',
                      color: isActive ? 'var(--accent-text)' : 'var(--text-secondary)',
                    }}
                  >
                    {iconId && cosmicPos ? (
                      <ToolCosmicIcon
                        id={iconId}
                        cosmicPos={cosmicPos}
                        sizeClass="h-6 w-6"
                        imgClassName="rounded-[6px]"
                      />
                    ) : (
                      <span
                        className="flex h-6 w-6 shrink-0 items-center justify-center rounded-[6px] border"
                        style={{
                          backgroundColor: 'var(--bg-subtle)',
                          borderColor: 'var(--border-hairline)',
                          color: 'var(--accent-text)',
                        }}
                      >
                        <Settings className="h-3.5 w-3.5" aria-hidden="true" />
                      </span>
                    )}
                    <span className="truncate">{label}</span>
                  </button>
                </li>
              );
            })}
          </ul>
        </div>
      ))}
    </nav>
  </aside>
);
