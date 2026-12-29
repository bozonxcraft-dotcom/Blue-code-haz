import React, {useEffect, useRef, useState} from 'react';
import {createPortal} from 'react-dom';
import {
  Bot,
  Check,
  ChevronDown,
  Cloud,
  Download,
  Home,
  Menu,
  Monitor,
  Moon,
  Music,
  Search,
  Settings,
  SlidersHorizontal,
  Sun,
  Volume2,
  VolumeX,
  X,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import type {AdaptiveLevel, AdaptiveState} from '../lib/adaptive';
import {
  AMBIENT_PRESETS,
  TEXT_SCALE_STEPS,
  type AmbientPreset,
  type ComfortState,
} from '../lib/comfort';
import type {LearningState} from '../lib/learning';
import type {ThemeMode} from '../lib/storage';
import {LevelBanner} from './LevelBanner';
import {ToolCosmicIcon, type CosmicToolIconId} from './ToolCosmicIcon';

export type AppView =
  | 'home'
  | 'converter'
  | 'qr'
  | 'formatter'
  | 'doctor'
  | 'legal'
  | 'learn'
  | 'toolbox'
  | 'containment'
  | 'files'
  | 'bolsa'
  | 'settings';

export type ActiveOverlay = 'none' | 'comfort' | 'menu' | 'palette' | 'settings' | 'wolf';

interface AppHeaderProps {
  activeView: AppView;
  onNavigate: (view: AppView) => void;
  theme: ThemeMode;
  onToggleTheme: () => void;
  comfort: ComfortState;
  onToggleSound: () => void;
  onToggleMusic: () => void;
  onSelectMusicPreset: (preset: AmbientPreset) => void;
  onChangeMusicVolume: (volume: number) => void;
  onToggleWolfOverlay: () => void;
  onChangeTextScale: (direction: -1 | 1) => void;
  onResetTextScale: () => void;
  adaptive: AdaptiveState;
  learning: LearningState;
  onSelectLevelMode: (mode: 'auto' | 'manual', level?: AdaptiveLevel) => void;
  showInstallButton: boolean;
  onInstallClick: () => void;
  desktopMode?: boolean;
  onToggleDesktopMode?: () => void;
  activeOverlay: ActiveOverlay;
  onToggleOverlay: (overlay: Exclude<ActiveOverlay, 'none'>) => void;
  onCloseOverlay: () => void;
  onExportBackup?: () => void;
  onOpenSettingsTab?: (tab: 'mascota') => void;
}

export interface MenuGroupItem {
  id: AppView;
  label: string;
  iconId?: CosmicToolIconId;
  cosmicPos?: string;
}

export interface MenuGroup {
  id: 'proteger' | 'crear' | 'aprender' | 'mas';
  label: string;
  items: ReadonlyArray<MenuGroupItem>;
}

export const MENU_GROUPS: ReadonlyArray<MenuGroup> = [
  {
    id: 'proteger',
    label: 'Proteger',
    items: [
      {id: 'doctor', label: 'Doctor de Seguridad', iconId: 'doctor', cosmicPos: '52% 40%'},
      {id: 'legal', label: 'Doctor Legal', iconId: 'legal', cosmicPos: '32% 58%'},
      {id: 'containment', label: 'Contención / Ayuda', iconId: 'containment', cosmicPos: '20% 66%'},
    ],
  },
  {
    id: 'crear',
    label: 'Crear',
    items: [
      {id: 'converter', label: 'Convertidor', iconId: 'converter', cosmicPos: '24% 26%'},
      {id: 'qr', label: 'Generador de QR', iconId: 'qr', cosmicPos: '46% 36%'},
      {id: 'formatter', label: 'Formateador', iconId: 'formatter', cosmicPos: '68% 48%'},
    ],
  },
  {
    id: 'aprender',
    label: 'Aprender',
    items: [
      {id: 'learn', label: 'Aprende', iconId: 'learn', cosmicPos: '62% 32%'},
      {id: 'bolsa', label: 'Bolsa de Valores', iconId: 'bolsa', cosmicPos: '58% 44%'},
    ],
  },
  {
    id: 'mas',
    label: 'Más',
    items: [
      {id: 'toolbox', label: 'Navaja Completa', iconId: 'toolbox', cosmicPos: '78% 28%'},
      {id: 'files', label: 'Mis Archivos', iconId: 'files', cosmicPos: '44% 62%'},
      {id: 'settings', label: 'Ajustes'},
    ],
  },
];

function findGroupForView(view: AppView): MenuGroup['id'] | null {
  for (const g of MENU_GROUPS) {
    if (g.items.some((item) => item.id === view)) return g.id;
  }
  return null;
}

const MenuItemIcon: React.FC<{iconId?: CosmicToolIconId; cosmicPos?: string; compact?: boolean}> = ({
  iconId,
  cosmicPos,
  compact,
}) =>
  iconId && cosmicPos ? (
    <ToolCosmicIcon
      id={iconId}
      cosmicPos={cosmicPos}
      sizeClass={compact ? 'h-7 w-7' : 'h-8 w-8'}
      imgClassName={compact ? 'rounded-[6px]' : 'rounded-[8px]'}
    />
  ) : (
    <span
      className={`flex shrink-0 items-center justify-center border ${compact ? 'h-7 w-7 rounded-[6px]' : 'h-8 w-8 rounded-[8px]'}`}
      style={{
        backgroundColor: 'var(--bg-subtle)',
        borderColor: 'var(--border-hairline)',
        color: 'var(--accent-text)',
      }}
    >
      <Settings className={compact ? 'h-3.5 w-3.5' : 'h-4 w-4'} aria-hidden="true" />
    </span>
  );

const SheetCheck: React.FC<{active: boolean}> = ({active}) =>
  active ? <Check className="h-4 w-4 shrink-0" aria-hidden="true" /> : null;

export const AppHeader: React.FC<AppHeaderProps> = ({
  activeView,
  onNavigate,
  theme,
  onToggleTheme,
  comfort,
  onToggleSound,
  onToggleMusic,
  onSelectMusicPreset,
  onChangeMusicVolume,
  onToggleWolfOverlay,
  onChangeTextScale,
  onResetTextScale,
  adaptive,
  learning,
  onSelectLevelMode,
  showInstallButton,
  onInstallClick,
  desktopMode = false,
  onToggleDesktopMode,
  activeOverlay,
  onToggleOverlay,
  onCloseOverlay,
  onExportBackup,
  onOpenSettingsTab,
}) => {
  const [openGroup, setOpenGroup] = useState<MenuGroup['id'] | null>(null);
  const [mobileOpenGroup, setMobileOpenGroup] = useState<MenuGroup['id'] | 'all'>('all');
  const headerRef = useRef<HTMLElement | null>(null);
  const menuBtnRef = useRef<HTMLButtonElement | null>(null);
  const comfortBtnRef = useRef<HTMLButtonElement | null>(null);
  const settingsBtnRef = useRef<HTMLButtonElement | null>(null);
  const groupBtnRefs = useRef<Partial<Record<MenuGroup['id'], HTMLButtonElement | null>>>({});

  const menuOpen = activeOverlay === 'menu';
  const comfortOpen = activeOverlay === 'comfort';
  const settingsOpen = activeOverlay === 'settings';

  const minScale = TEXT_SCALE_STEPS[0];
  const maxScale = TEXT_SCALE_STEPS[TEXT_SCALE_STEPS.length - 1];
  const canShrink = comfort.textScale > minScale;
  const canGrow = comfort.textScale < maxScale;
  const activeGroupId = findGroupForView(activeView);

  useEffect(() => {
    if (!openGroup && activeOverlay === 'none') return;

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        if (openGroup) {
          const prev = openGroup;
          setOpenGroup(null);
          groupBtnRefs.current[prev]?.focus();
          return;
        }
        if (menuOpen) {
          onCloseOverlay();
          menuBtnRef.current?.focus();
        } else if (comfortOpen) {
          onCloseOverlay();
          comfortBtnRef.current?.focus();
        } else if (settingsOpen) {
          onCloseOverlay();
          settingsBtnRef.current?.focus();
        }
      }
    };

    const handlePointerDown = (e: MouseEvent | TouchEvent) => {
      if (openGroup && headerRef.current && !headerRef.current.contains(e.target as Node)) {
        setOpenGroup(null);
      }
    };

    document.addEventListener('keydown', handleKeyDown);
    document.addEventListener('mousedown', handlePointerDown);
    document.addEventListener('touchstart', handlePointerDown);
    return () => {
      document.removeEventListener('keydown', handleKeyDown);
      document.removeEventListener('mousedown', handlePointerDown);
      document.removeEventListener('touchstart', handlePointerDown);
    };
  }, [activeOverlay, comfortOpen, menuOpen, onCloseOverlay, openGroup, settingsOpen]);

  const handleSelect = (view: AppView) => {
    setOpenGroup(null);
    onCloseOverlay();
    onNavigate(view);
  };

  const renderBackdrop = (
    id: string,
    title: string,
    closeAria: string,
    onCloseFocus: () => void,
    body: React.ReactNode,
    footer?: React.ReactNode,
  ) => {
    if (typeof document === 'undefined') return null;
    return createPortal(
      <div
        className="bc-glass-backdrop bc-fade-in"
        role="presentation"
        onMouseDown={(e) => {
          if (e.target === e.currentTarget) {
            onCloseOverlay();
            onCloseFocus();
          }
        }}
      >
        <div
          id={id}
          role="dialog"
          aria-modal="true"
          aria-label={title}
          className="bc-glass-sheet bc-sheet-in"
        >
          <div className="bc-sheet-handle" aria-hidden="true" />
          <div className="bc-sheet-header">
            <h2 className="text-base font-bold tracking-tight" style={{color: 'var(--text-primary)'}}>
              {title}
            </h2>
            <button
              type="button"
              onClick={() => {
                onCloseOverlay();
                onCloseFocus();
              }}
              aria-label={closeAria}
              className="bc-icon-btn"
            >
              <X className="h-5 w-5" aria-hidden="true" />
            </button>
          </div>
          <div className="bc-sheet-body">{body}</div>
          {footer && <div className="bc-sheet-footer">{footer}</div>}
        </div>
      </div>,
      document.body,
    );
  };

  return (
    <>
      <header
        ref={headerRef}
        className="bc-glass-header sticky top-0 z-30 border-b"
      >
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-3 px-4 sm:px-6">
          <button
            type="button"
            onClick={() => handleSelect('home')}
            className="flex min-h-[44px] shrink-0 items-center gap-2 rounded-xl pr-2 text-left transition-opacity hover:opacity-85 whitespace-nowrap"
            aria-label="Blue Codet, ir al inicio"
          >
            <span className="cosmic-brand-mark" aria-hidden="true">
              <svg
                width="30"
                height="30"
                viewBox="0 0 32 32"
                aria-hidden="true"
                className="shrink-0"
              >
                <path
                  d="M12.5 11.5 L8 16 L12.5 20.5"
                  fill="none"
                  stroke="#FFFFFF"
                  strokeWidth="2.4"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
                <path
                  d="M19.5 11.5 L24 16 L19.5 20.5"
                  fill="none"
                  stroke="#FFFFFF"
                  strokeWidth="2.4"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
                <line
                  x1="17.2"
                  y1="10.5"
                  x2="14.8"
                  y2="21.5"
                  stroke="#C6DEFF"
                  strokeWidth="2"
                  strokeLinecap="round"
                />
              </svg>
            </span>
            <span
              className="text-lg font-bold tracking-tight whitespace-nowrap"
              style={{color: 'var(--text-primary)'}}
            >
              Blue Codet
            </span>
          </button>

          <nav
            aria-label="Herramientas"
            className={`hidden items-center md:flex md:gap-4 ${desktopMode ? 'lg:gap-6' : 'lg:hidden'}`}
          >
            <button
              type="button"
              onClick={() => handleSelect('home')}
              aria-current={activeView === 'home' ? 'page' : undefined}
              className="relative min-h-[44px] shrink-0 px-1 text-sm font-medium whitespace-nowrap transition-colors"
              style={{
                color: activeView === 'home' ? 'var(--accent-text)' : 'var(--text-secondary)',
              }}
            >
              Inicio
              {activeView === 'home' && (
                <span
                  aria-hidden="true"
                  className="absolute right-0 bottom-1.5 left-0 h-0.5 rounded-full"
                  style={{backgroundColor: 'var(--accent)'}}
                />
              )}
            </button>

            {MENU_GROUPS.map((group) => {
              const isOpen = openGroup === group.id;
              const isGroupActive = activeGroupId === group.id;
              return (
                <div key={group.id} className="relative">
                  <button
                    ref={(el) => {
                      groupBtnRefs.current[group.id] = el;
                    }}
                    type="button"
                    onClick={() => {
                      onCloseOverlay();
                      setOpenGroup((prev) => (prev === group.id ? null : group.id));
                    }}
                    aria-expanded={isOpen}
                    aria-haspopup="menu"
                    aria-controls={`menu-grupo-${group.id}`}
                    className="relative flex min-h-[44px] shrink-0 items-center gap-1 px-1 text-sm font-medium whitespace-nowrap transition-colors"
                    style={{
                      color: isGroupActive || isOpen ? 'var(--accent-text)' : 'var(--text-secondary)',
                    }}
                  >
                    <span>{group.label}</span>
                    <ChevronDown
                      className={`h-3.5 w-3.5 shrink-0 transition-transform duration-150 ${isOpen ? 'rotate-180' : ''}`}
                      aria-hidden="true"
                    />
                    {isGroupActive && (
                      <span
                        aria-hidden="true"
                        className="absolute right-0 bottom-1.5 left-0 h-0.5 rounded-full"
                        style={{backgroundColor: 'var(--accent)'}}
                      />
                    )}
                  </button>

                  {isOpen && (
                    <div
                      id={`menu-grupo-${group.id}`}
                      role="menu"
                      aria-label={`Opciones de ${group.label}`}
                      className="bc-glass-panel bc-sheet-in absolute top-full left-0 z-40 mt-2 w-72 p-2"
                    >
                      {group.items.map(({id, label, iconId, cosmicPos}) => {
                        const isActive = activeView === id;
                        return (
                          <button
                            key={id}
                            type="button"
                            role="menuitem"
                            onClick={() => handleSelect(id)}
                            className={`bc-choice-btn bc-choice-btn--left mt-1 first:mt-0 ${isActive ? 'bc-choice-btn--active' : ''}`}
                          >
                            <MenuItemIcon iconId={iconId} cosmicPos={cosmicPos} compact />
                            <span className="min-w-0 flex-1 truncate text-sm font-semibold">
                              {label}
                            </span>
                            <SheetCheck active={isActive} />
                          </button>
                        );
                      })}
                    </div>
                  )}
                </div>
              );
            })}
          </nav>

          <div className="flex shrink-0 items-center gap-2">
            <button
              type="button"
              onClick={() => {
                setOpenGroup(null);
                onToggleOverlay('palette');
              }}
              aria-label="Buscar herramienta o acción rápida (Ctrl+K)"
              title="Buscar rápido (Ctrl+K)"
              aria-pressed={activeOverlay === 'palette'}
              className={`hidden sm:inline-flex bc-icon-btn ${activeOverlay === 'palette' ? 'bc-choice-btn--active' : ''}`}
            >
              <Search className="h-4 w-4 shrink-0" aria-hidden="true" />
            </button>

            {showInstallButton && (
              <button
                type="button"
                onClick={onInstallClick}
                className="btn-primary flex min-h-[44px] shrink-0 items-center gap-2 px-3 text-sm font-semibold whitespace-nowrap"
              >
                <Download className="h-4 w-4 shrink-0" aria-hidden="true" />
                <span className="hidden sm:inline">Instalar</span>
              </button>
            )}

            <button
              ref={comfortBtnRef}
              type="button"
              data-comfort-control="true"
              onClick={() => {
                setOpenGroup(null);
                onToggleOverlay('comfort');
              }}
              aria-expanded={comfortOpen}
              aria-controls="panel-rapido"
              aria-label={comfortOpen ? 'Cerrar panel rápido' : 'Abrir panel rápido'}
              className={`flex min-h-[44px] min-w-[44px] shrink-0 items-center justify-center gap-2 rounded-xl border px-3 text-sm font-semibold whitespace-nowrap transition-colors ${
                comfortOpen ? 'bc-choice-btn--active' : ''
              }`}
              style={
                comfortOpen
                  ? undefined
                  : {
                      backgroundColor: 'var(--bc-glass-bg-subtle)',
                      borderColor: 'var(--bc-glass-border)',
                      color: 'var(--text-primary)',
                    }
              }
            >
              <SlidersHorizontal className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span className="hidden sm:inline">Panel</span>
            </button>

            <button
              ref={settingsBtnRef}
              type="button"
              onClick={() => {
                setOpenGroup(null);
                onToggleOverlay('settings');
              }}
              aria-expanded={settingsOpen}
              aria-controls="panel-ajustes-rapidos"
              aria-label="Abrir ajustes rápidos"
              title="Ajustes"
              className={`bc-icon-btn ${settingsOpen || activeView === 'settings' ? 'bc-choice-btn--active' : ''}`}
            >
              <Settings className="h-4 w-4 shrink-0" aria-hidden="true" />
            </button>

            <button
              ref={menuBtnRef}
              type="button"
              onClick={() => {
                setOpenGroup(null);
                onToggleOverlay('menu');
              }}
              aria-expanded={menuOpen}
              aria-controls="menu-movil"
              aria-label={menuOpen ? 'Cerrar menú' : 'Abrir menú de herramientas'}
              className={`bc-icon-btn md:hidden ${menuOpen ? 'bc-choice-btn--active' : ''}`}
            >
              {menuOpen ? (
                <X className="h-5 w-5" aria-hidden="true" />
              ) : (
                <Menu className="h-5 w-5" aria-hidden="true" />
              )}
            </button>
          </div>
        </div>
      </header>

      {/* PANEL RÁPIDO (vidrio, 2 columnas parejas >=44px, hoja inferior <=85dvh en celular) */}
      {comfortOpen &&
        renderBackdrop(
          'panel-rapido',
          'Panel rápido',
          'Cerrar panel rápido',
          () => comfortBtnRef.current?.focus(),
          <>
            <section aria-label="Apariencia y controles rápidos" className="space-y-2">
              <p className="bc-section-label">Apariencia y sonido</p>
              <div className="bc-grid-2">
                <button
                  type="button"
                  data-comfort-control="true"
                  onClick={onToggleTheme}
                  aria-pressed={theme === 'dark'}
                  className={`bc-choice-btn ${theme === 'dark' ? 'bc-choice-btn--active' : ''}`}
                >
                  <SheetCheck active={theme === 'dark'} />
                  {theme === 'dark' ? (
                    <Moon className="h-4 w-4 shrink-0" aria-hidden="true" />
                  ) : (
                    <Sun className="h-4 w-4 shrink-0" aria-hidden="true" />
                  )}
                  <span>{theme === 'dark' ? 'Oscuro' : 'Claro'}</span>
                </button>

                <button
                  type="button"
                  data-comfort-control="true"
                  onClick={onToggleSound}
                  aria-pressed={comfort.soundEnabled}
                  className={`bc-choice-btn ${comfort.soundEnabled ? 'bc-choice-btn--active' : ''}`}
                >
                  <SheetCheck active={comfort.soundEnabled} />
                  {comfort.soundEnabled ? (
                    <Volume2 className="h-4 w-4 shrink-0" aria-hidden="true" />
                  ) : (
                    <VolumeX className="h-4 w-4 shrink-0" aria-hidden="true" />
                  )}
                  <span>Sonido</span>
                </button>

                <button
                  type="button"
                  data-comfort-control="true"
                  onClick={onToggleMusic}
                  aria-pressed={comfort.musicEnabled}
                  className={`bc-choice-btn ${comfort.musicEnabled ? 'bc-choice-btn--active' : ''}`}
                >
                  <SheetCheck active={comfort.musicEnabled} />
                  <Music className="h-4 w-4 shrink-0" aria-hidden="true" />
                  <span>Música</span>
                </button>

                <button
                  type="button"
                  data-comfort-control="true"
                  onClick={onToggleWolfOverlay}
                  aria-pressed={comfort.wolfOverlayEnabled}
                  className={`bc-choice-btn ${comfort.wolfOverlayEnabled ? 'bc-choice-btn--active' : ''}`}
                >
                  <SheetCheck active={comfort.wolfOverlayEnabled} />
                  <span>Lobo: {comfort.wolfOverlayEnabled ? 'sí' : 'no'}</span>
                </button>

                {onToggleDesktopMode && (
                  <button
                    type="button"
                    data-comfort-control="true"
                    onClick={onToggleDesktopMode}
                    aria-pressed={desktopMode}
                    className={`bc-choice-btn ${desktopMode ? 'bc-choice-btn--active' : ''}`}
                  >
                    <SheetCheck active={desktopMode} />
                    <Monitor className="h-4 w-4 shrink-0" aria-hidden="true" />
                    <span>Escritorio</span>
                  </button>
                )}

                <div
                  role="group"
                  aria-label="Tamaño de letra"
                  className="flex min-h-[44px] items-center justify-between overflow-hidden rounded-[12px] border"
                  style={{
                    backgroundColor: 'var(--bc-glass-bg-subtle)',
                    borderColor: 'var(--bc-glass-border)',
                  }}
                >
                  <button
                    type="button"
                    data-comfort-control="true"
                    onClick={() => onChangeTextScale(-1)}
                    disabled={!canShrink}
                    aria-label="Reducir letra"
                    className="flex min-h-[44px] min-w-[40px] items-center justify-center transition-opacity disabled:opacity-40"
                    style={{color: 'var(--text-primary)'}}
                  >
                    <ZoomOut className="h-4 w-4" aria-hidden="true" />
                  </button>
                  <button
                    type="button"
                    data-comfort-control="true"
                    onClick={onResetTextScale}
                    aria-label={`Zoom ${comfort.textScale} por ciento. Toca para restablecer`}
                    className="font-code flex min-h-[44px] flex-1 items-center justify-center border-x text-xs font-bold tabular-nums"
                    style={{
                      borderColor: 'var(--bc-glass-border)',
                      color: comfort.textScale === 100 ? 'var(--text-primary)' : 'var(--accent-text)',
                    }}
                  >
                    {comfort.textScale}%
                  </button>
                  <button
                    type="button"
                    data-comfort-control="true"
                    onClick={() => onChangeTextScale(1)}
                    disabled={!canGrow}
                    aria-label="Aumentar letra"
                    className="flex min-h-[44px] min-w-[40px] items-center justify-center transition-opacity disabled:opacity-40"
                    style={{color: 'var(--text-primary)'}}
                  >
                    <ZoomIn className="h-4 w-4" aria-hidden="true" />
                  </button>
                </div>
              </div>
            </section>

            <section aria-label="Ambiente sonoro" className="space-y-2">
              <p className="bc-section-label">Ambiente</p>
              <div className="bc-grid-2">
                {AMBIENT_PRESETS.map((preset) => {
                  const selected = comfort.musicPreset === preset.id;
                  return (
                    <button
                      key={preset.id}
                      type="button"
                      data-comfort-control="true"
                      onClick={() => onSelectMusicPreset(preset.id)}
                      aria-pressed={comfort.musicEnabled && selected}
                      title={preset.description}
                      className={`bc-choice-btn ${selected ? 'bc-choice-btn--active' : ''}`}
                    >
                      <SheetCheck active={selected} />
                      <span>{preset.label}</span>
                    </button>
                  );
                })}
              </div>

              <label
                className="flex min-h-[44px] flex-col gap-1 pt-2 text-xs font-semibold"
                style={{color: 'var(--text-secondary)'}}
              >
                <span className="flex items-center justify-between">
                  <span>Volumen</span>
                  <span className="font-code font-bold tabular-nums" style={{color: 'var(--text-primary)'}}>
                    {comfort.musicVolume}%
                  </span>
                </span>
                <input
                  type="range"
                  min={0}
                  max={100}
                  step={5}
                  value={comfort.musicVolume}
                  onChange={(e) => onChangeMusicVolume(Number(e.target.value))}
                  aria-label="Volumen de la música ambiental"
                  className="h-8 w-full cursor-pointer accent-[#2563EB]"
                />
              </label>
            </section>

            <LevelBanner
              embedded
              adaptive={adaptive}
              learning={learning}
              onSelectMode={onSelectLevelMode}
            />
          </>,
        )}

      {/* AJUSTES RÁPIDOS (vidrio, 2 columnas parejas >=44px, 1 CTA principal) */}
      {settingsOpen &&
        renderBackdrop(
          'panel-ajustes-rapidos',
          'Ajustes',
          'Cerrar ajustes rápidos',
          () => settingsBtnRef.current?.focus(),
          <>
            <section aria-label="Preferencias rápidas" className="space-y-2">
              <p className="bc-section-label">Acceso rápido</p>
              <div className="bc-grid-2">
                <button
                  type="button"
                  onClick={onToggleTheme}
                  aria-pressed={theme === 'dark'}
                  className={`bc-choice-btn ${theme === 'dark' ? 'bc-choice-btn--active' : ''}`}
                >
                  <SheetCheck active={theme === 'dark'} />
                  {theme === 'dark' ? (
                    <Moon className="h-4 w-4 shrink-0" aria-hidden="true" />
                  ) : (
                    <Sun className="h-4 w-4 shrink-0" aria-hidden="true" />
                  )}
                  <span>{theme === 'dark' ? 'Oscuro' : 'Claro'}</span>
                </button>

                {onToggleDesktopMode && (
                  <button
                    type="button"
                    onClick={onToggleDesktopMode}
                    aria-pressed={desktopMode}
                    className={`bc-choice-btn ${desktopMode ? 'bc-choice-btn--active' : ''}`}
                  >
                    <SheetCheck active={desktopMode} />
                    <Monitor className="h-4 w-4 shrink-0" aria-hidden="true" />
                    <span>Escritorio</span>
                  </button>
                )}

                <button
                  type="button"
                  onClick={() => {
                    onCloseOverlay();
                    onOpenSettingsTab?.('mascota');
                  }}
                  className="bc-choice-btn"
                >
                  <Bot className="h-4 w-4 shrink-0" aria-hidden="true" />
                  <span>Mascota</span>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    if (onExportBackup) {
                      onExportBackup();
                    }
                    onCloseOverlay();
                  }}
                  className="bc-choice-btn"
                >
                  <Download className="h-4 w-4 shrink-0" aria-hidden="true" />
                  <span>Respaldo JSON</span>
                </button>
              </div>
            </section>

            <section aria-label="Herramientas del sistema" className="space-y-2">
              <p className="bc-section-label">Sistema</p>
              <div className="bc-grid-2">
                <button
                  type="button"
                  onClick={() => {
                    onToggleOverlay('comfort');
                  }}
                  className="bc-choice-btn"
                >
                  <SlidersHorizontal className="h-4 w-4 shrink-0" aria-hidden="true" />
                  <span>Panel rápido</span>
                </button>
                <button
                  type="button"
                  onClick={() => handleSelect('settings')}
                  className="bc-choice-btn"
                >
                  <Cloud className="h-4 w-4 shrink-0" aria-hidden="true" />
                  <span>Agente y nube</span>
                </button>
              </div>
            </section>
          </>,
          <button
            type="button"
            onClick={() => handleSelect('settings')}
            className="btn-primary flex min-h-[44px] w-full items-center justify-center gap-2 px-4 text-sm font-semibold"
          >
            <Settings className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span>Abrir Ajustes completos</span>
          </button>,
        )}

      {/* MENÚ MÓVIL (hoja inferior vidrio <=85dvh, 2 columnas parejas >=44px) */}
      {menuOpen &&
        renderBackdrop(
          'menu-movil',
          'Menú',
          'Cerrar menú',
          () => menuBtnRef.current?.focus(),
          <>
            <div className="bc-grid-2">
              <button
                type="button"
                onClick={() => handleSelect('home')}
                aria-current={activeView === 'home' ? 'page' : undefined}
                className={`bc-choice-btn ${activeView === 'home' ? 'bc-choice-btn--active' : ''}`}
              >
                <SheetCheck active={activeView === 'home'} />
                <Home className="h-4 w-4 shrink-0" aria-hidden="true" />
                <span>Inicio</span>
              </button>
              <button
                type="button"
                onClick={() => onToggleOverlay('palette')}
                className="bc-choice-btn"
              >
                <Search className="h-4 w-4 shrink-0" aria-hidden="true" />
                <span>Buscar</span>
              </button>
            </div>

            <div className="space-y-3">
              {MENU_GROUPS.map((group) => {
                const expanded = mobileOpenGroup === 'all' || mobileOpenGroup === group.id;
                return (
                  <section key={group.id} aria-label={group.label} className="space-y-2">
                    <button
                      type="button"
                      onClick={() =>
                        setMobileOpenGroup((prev) =>
                          prev === 'all' ? group.id : prev === group.id ? 'all' : group.id,
                        )
                      }
                      aria-expanded={expanded}
                      className="flex min-h-[44px] w-full items-center justify-between border-b pb-1 text-left"
                      style={{borderColor: 'var(--bc-glass-border)'}}
                    >
                      <span className="bc-section-label">{group.label}</span>
                      <ChevronDown
                        className={`h-4 w-4 shrink-0 transition-transform duration-150 ${expanded ? 'rotate-180' : ''}`}
                        style={{color: 'var(--text-secondary)'}}
                        aria-hidden="true"
                      />
                    </button>

                    {expanded && (
                      <div className="bc-grid-2">
                        {group.items.map(({id, label, iconId, cosmicPos}) => {
                          const isActive = activeView === id;
                          return (
                            <button
                              key={id}
                              type="button"
                              onClick={() => handleSelect(id)}
                              aria-current={isActive ? 'page' : undefined}
                              className={`bc-choice-btn bc-choice-btn--left min-h-[52px] ${
                                isActive ? 'bc-choice-btn--active' : ''
                              }`}
                            >
                              <MenuItemIcon iconId={iconId} cosmicPos={cosmicPos} compact />
                              <span className="min-w-0 flex-1 text-xs font-semibold leading-tight">
                                {isActive ? `✓ ${label}` : label}
                              </span>
                            </button>
                          );
                        })}
                      </div>
                    )}
                  </section>
                );
              })}
            </div>
          </>,
        )}
    </>
  );
};
