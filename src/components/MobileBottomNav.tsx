import React from 'react';
import {FolderOpen, Home, LayoutGrid, Settings} from 'lucide-react';
import type {ActiveOverlay, AppView} from './AppHeader';

interface MobileBottomNavProps {
  activeView: AppView;
  activeOverlay: ActiveOverlay;
  onNavigate: (view: AppView) => void;
  onToggleApps: () => void;
}

/** Barra inferior fija para celular (< lg) con 4 accesos >= 48px al alcance del pulgar. */
export const MobileBottomNav: React.FC<MobileBottomNavProps> = ({
  activeView,
  activeOverlay,
  onNavigate,
  onToggleApps,
}) => {
  const appsOpen = activeOverlay === 'apps' || activeOverlay === 'menu';
  const isHome = activeView === 'home' && !appsOpen;
  const isFiles = activeView === 'files' && !appsOpen;
  const isSettings = activeView === 'settings' && !appsOpen;

  const items: ReadonlyArray<{
    id: 'home' | 'files' | 'apps' | 'settings';
    label: string;
    active: boolean;
    Icon: React.FC<{className?: string; 'aria-hidden'?: boolean}>;
    onClick: () => void;
    ariaControls?: string;
    ariaExpanded?: boolean;
  }> = [
    {
      id: 'home',
      label: 'Inicio',
      active: isHome,
      Icon: Home,
      onClick: () => onNavigate('home'),
    },
    {
      id: 'files',
      label: 'Archivos',
      active: isFiles,
      Icon: FolderOpen,
      onClick: () => onNavigate('files'),
    },
    {
      id: 'apps',
      label: 'Apps',
      active: appsOpen,
      Icon: LayoutGrid,
      onClick: onToggleApps,
      ariaControls: 'panel-apps',
      ariaExpanded: appsOpen,
    },
    {
      id: 'settings',
      label: 'Ajustes',
      active: isSettings,
      Icon: Settings,
      onClick: () => onNavigate('settings'),
    },
  ];

  return (
    <nav aria-label="Navegación principal móvil" className="bc-bottom-nav lg:hidden">
      <div className="mx-auto grid max-w-lg grid-cols-4 gap-1 px-2 py-1.5">
        {items.map(({id, label, active, Icon, onClick, ariaControls, ariaExpanded}) => (
          <button
            key={id}
            type="button"
            onClick={onClick}
            aria-current={id !== 'apps' && active ? 'page' : undefined}
            aria-controls={ariaControls}
            aria-expanded={ariaExpanded}
            className={`bc-bottom-nav-btn ${active ? 'bc-bottom-nav-btn--active' : ''}`}
          >
            <Icon className="h-5 w-5 shrink-0" aria-hidden />
            <span>{label}</span>
          </button>
        ))}
      </div>
    </nav>
  );
};
