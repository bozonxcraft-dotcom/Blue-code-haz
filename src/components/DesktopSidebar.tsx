import React from 'react';
import {FolderOpen, Home, LayoutGrid, Search, Settings} from 'lucide-react';
import type {ActiveOverlay, AppView} from './AppHeader';

interface DesktopSidebarProps {
  activeView: AppView;
  activeOverlay?: ActiveOverlay;
  onNavigate: (view: AppView) => void;
  onToggleApps?: () => void;
  onOpenCommandPalette?: () => void;
}

/**
 * Riel lateral compacto (72 px) para computador (>= lg), inspirado en la consola
 * estructurada: 4 accesos principales (Inicio, Archivos, Apps, Ajustes) + búsqueda rápida.
 */
export const DesktopSidebar: React.FC<DesktopSidebarProps> = ({
  activeView,
  activeOverlay = 'none',
  onNavigate,
  onToggleApps,
  onOpenCommandPalette,
}) => {
  const appsOpen = activeOverlay === 'apps' || activeOverlay === 'menu';

  const navItems: ReadonlyArray<{
    id: 'home' | 'files' | 'apps' | 'settings';
    label: string;
    active: boolean;
    Icon: React.FC<{className?: string; 'aria-hidden'?: boolean}>;
    onClick: () => void;
  }> = [
    {
      id: 'home',
      label: 'Inicio',
      active: activeView === 'home' && !appsOpen,
      Icon: Home,
      onClick: () => onNavigate('home'),
    },
    {
      id: 'files',
      label: 'Archivos',
      active: activeView === 'files' && !appsOpen,
      Icon: FolderOpen,
      onClick: () => onNavigate('files'),
    },
    {
      id: 'apps',
      label: 'Apps',
      active: appsOpen,
      Icon: LayoutGrid,
      onClick: () => (onToggleApps ? onToggleApps() : onNavigate('toolbox')),
    },
    {
      id: 'settings',
      label: 'Ajustes',
      active: activeView === 'settings' && !appsOpen,
      Icon: Settings,
      onClick: () => onNavigate('settings'),
    },
  ];

  return (
    <aside
      aria-label="Navegación lateral"
      className="bc-glass-header hidden shrink-0 flex-col items-center gap-3 border-r py-4 lg:sticky lg:top-16 lg:flex lg:h-[calc(100dvh-4rem)] lg:w-[72px]"
    >
      <nav aria-label="Accesos principales" className="flex flex-1 flex-col items-center gap-3">
        {navItems.map(({id, label, active, Icon, onClick}) => (
          <button
            key={id}
            type="button"
            onClick={onClick}
            aria-label={label}
            title={label}
            aria-current={id !== 'apps' && active ? 'page' : undefined}
            aria-expanded={id === 'apps' ? appsOpen : undefined}
            className={`bc-rail-btn ${active ? 'bc-rail-btn--active' : ''}`}
          >
            <Icon className="h-5 w-5 shrink-0" aria-hidden />
          </button>
        ))}
      </nav>

      {onOpenCommandPalette && (
        <button
          type="button"
          onClick={onOpenCommandPalette}
          aria-label="Buscar herramienta (Ctrl+K)"
          title="Buscar (Ctrl+K)"
          className="bc-rail-btn mt-auto"
        >
          <Search className="h-5 w-5 shrink-0" aria-hidden />
        </button>
      )}
    </aside>
  );
};
