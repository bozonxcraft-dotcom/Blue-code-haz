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
    className="bc-glass-header hidden shrink-0 flex-col border-r px-3 py-4 lg:sticky lg:top-16 lg:flex lg:h-[calc(100dvh-4rem)] lg:w-60 lg:overflow-y-auto xl:w-64"
  >
    <div className="space-y-2">
      <button
        type="button"
        onClick={() => onNavigate('home')}
        aria-current={activeView === 'home' ? 'page' : undefined}
        className={`bc-choice-btn bc-choice-btn--left ${activeView === 'home' ? 'bc-choice-btn--active' : ''}`}
      >
        <Home className="h-4 w-4 shrink-0" aria-hidden="true" />
        <span className="truncate">{activeView === 'home' ? '✓ Inicio' : 'Inicio'}</span>
      </button>

      {onOpenCommandPalette && (
        <button
          type="button"
          onClick={onOpenCommandPalette}
          aria-label="Abrir búsqueda rápida (Ctrl+K)"
          className="bc-choice-btn bc-choice-btn--left justify-between text-xs"
          style={{color: 'var(--text-secondary)'}}
        >
          <span className="flex items-center gap-2">
            <Search className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span>Buscar…</span>
          </span>
          <kbd
            className="font-code rounded px-1.5 py-0.5 text-[10px]"
            style={{backgroundColor: 'var(--bg-surface)', color: 'var(--text-primary)'}}
          >
            Ctrl+K
          </kbd>
        </button>
      )}
    </div>

    <nav aria-label="Herramientas por categoría" className="mt-5 space-y-4">
      {MENU_GROUPS.map((group) => (
        <div key={group.id} className="space-y-1">
          <p className="bc-section-label px-2">{group.label}</p>
          <ul className="space-y-1">
            {group.items.map(({id, label, iconId, cosmicPos}) => {
              const isActive = activeView === id;
              return (
                <li key={id}>
                  <button
                    type="button"
                    onClick={() => onNavigate(id)}
                    aria-current={isActive ? 'page' : undefined}
                    className={`bc-choice-btn bc-choice-btn--left px-2.5 text-sm ${
                      isActive ? 'bc-choice-btn--active' : 'border-transparent bg-transparent'
                    }`}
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
                    <span className="truncate">{isActive ? `✓ ${label}` : label}</span>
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
