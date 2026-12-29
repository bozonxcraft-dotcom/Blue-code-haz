import React, {useEffect, useRef, useState} from 'react';
import {
  ChevronDown,
  Download,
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

interface AppHeaderProps {
  activeView: AppView;
  onNavigate: (view: AppView) => void;
  theme: ThemeMode;
  onToggleTheme: () => void;
  comfort: ComfortState;
  onToggleComfortBar: () => void;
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
  onOpenCommandPalette?: () => void;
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
      {id: 'files', label: 'Mis Archivos y Rendimiento', iconId: 'files', cosmicPos: '44% 62%'},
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
      sizeClass={compact ? 'h-7 w-7' : 'h-9 w-9'}
      imgClassName={compact ? 'rounded-[6px]' : 'rounded-[7px]'}
    />
  ) : (
    <span
      className={`flex shrink-0 items-center justify-center border ${compact ? 'h-7 w-7 rounded-[6px]' : 'h-9 w-9 rounded-[9px]'}`}
      style={{backgroundColor: 'var(--bg-subtle)', borderColor: 'var(--border-hairline)', color: 'var(--accent-text)'}}
    >
      <Settings className={compact ? 'h-3.5 w-3.5' : 'h-4 w-4'} aria-hidden="true" />
    </span>
  );

export const AppHeader: React.FC<AppHeaderProps> = ({
  activeView,
  onNavigate,
  theme,
  onToggleTheme,
  comfort,
  onToggleComfortBar,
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
  onOpenCommandPalette,
}) => {
  const [menuOpen, setMenuOpen] = useState(false);
  const [openGroup, setOpenGroup] = useState<MenuGroup['id'] | null>(null);
  const [mobileOpenGroup, setMobileOpenGroup] = useState<MenuGroup['id'] | null>(
    () => findGroupForView(activeView) ?? 'proteger',
  );
  const headerRef = useRef<HTMLElement | null>(null);
  const menuBtnRef = useRef<HTMLButtonElement | null>(null);
  const groupBtnRefs = useRef<Partial<Record<MenuGroup['id'], HTMLButtonElement | null>>>({});

  const minScale = TEXT_SCALE_STEPS[0];
  const maxScale = TEXT_SCALE_STEPS[TEXT_SCALE_STEPS.length - 1];
  const canShrink = comfort.textScale > minScale;
  const canGrow = comfort.textScale < maxScale;
  const activeGroupId = findGroupForView(activeView);

  useEffect(() => {
    if (!menuOpen && !openGroup) return;

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        if (openGroup) {
          const prev = openGroup;
          setOpenGroup(null);
          groupBtnRefs.current[prev]?.focus();
        }
        if (menuOpen) {
          setMenuOpen(false);
          menuBtnRef.current?.focus();
        }
      }
    };

    const handlePointerDown = (e: MouseEvent | TouchEvent) => {
      if (headerRef.current && !headerRef.current.contains(e.target as Node)) {
        setMenuOpen(false);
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
  }, [menuOpen, openGroup]);

  const handleSelect = (view: AppView) => {
    setMenuOpen(false);
    setOpenGroup(null);
    const nextGroup = findGroupForView(view);
    if (nextGroup) setMobileOpenGroup(nextGroup);
    onNavigate(view);
  };

  return (
    <header
      ref={headerRef}
      className="sticky top-0 z-30 border-b"
      style={{
        backgroundColor: 'var(--bg-canvas)',
        borderColor: 'var(--border-hairline)',
      }}
    >
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-3 px-4 sm:px-6">
        <button
          type="button"
          onClick={() => handleSelect('home')}
          className="flex min-h-[44px] shrink-0 items-center gap-2.5 rounded-xl pr-2 text-left transition-opacity hover:opacity-85 whitespace-nowrap"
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
            className="relative min-h-[44px] shrink-0 px-0.5 text-sm font-medium whitespace-nowrap transition-colors"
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
                  onClick={() => setOpenGroup((prev) => (prev === group.id ? null : group.id))}
                  aria-expanded={isOpen}
                  aria-haspopup="menu"
                  aria-controls={`menu-grupo-${group.id}`}
                  className="relative flex min-h-[44px] shrink-0 items-center gap-1 px-0.5 text-sm font-medium whitespace-nowrap transition-colors"
                  style={{
                    color: isGroupActive || isOpen ? 'var(--accent-text)' : 'var(--text-secondary)',
                  }}
                >
                  <span>{group.label}</span>
                  <ChevronDown
                    className={`h-3.5 w-3.5 shrink-0 transition-transform ${isOpen ? 'rotate-180' : ''}`}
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
                    className="calm-surface absolute top-full left-0 z-40 mt-2 w-72 rounded-2xl p-2 shadow-lg"
                  >
                    {group.items.map(({id, label, iconId, cosmicPos}) => {
                      const isActive = activeView === id;
                      return (
                        <button
                          key={id}
                          type="button"
                          role="menuitem"
                          onClick={() => handleSelect(id)}
                          className="group flex w-full items-center gap-3 rounded-xl px-3 py-2 text-left transition-colors hover:bg-[var(--bg-subtle)]"
                          style={{
                            backgroundColor: isActive ? 'var(--accent-soft)' : 'transparent',
                            color: isActive ? 'var(--accent-text)' : 'var(--text-primary)',
                          }}
                        >
                          <MenuItemIcon iconId={iconId} cosmicPos={cosmicPos} />
                          <span className="min-w-0 text-sm font-semibold">{label}</span>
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
          {onOpenCommandPalette && (
            <button
              type="button"
              onClick={onOpenCommandPalette}
              aria-label="Buscar herramienta o acción rápida (Ctrl+K)"
              title="Buscar rápido (Ctrl+K)"
              className="hidden min-h-[44px] min-w-[44px] shrink-0 items-center justify-center rounded-xl border transition-colors sm:flex"
              style={{
                backgroundColor: 'var(--bg-surface)',
                borderColor: 'var(--border-hairline)',
                color: 'var(--text-primary)',
              }}
            >
              <Search className="h-4 w-4 shrink-0" aria-hidden="true" />
            </button>
          )}
          {showInstallButton && (
            <button
              type="button"
              onClick={onInstallClick}
              className="flex min-h-[44px] shrink-0 items-center gap-2 rounded-xl px-3 text-sm font-semibold text-white whitespace-nowrap transition-colors"
              style={{backgroundColor: 'var(--accent)'}}
            >
              <Download className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span className="hidden sm:inline">Instalar</span>
            </button>
          )}
          <button
            type="button"
            data-comfort-control="true"
            onClick={onToggleMusic}
            aria-pressed={comfort.musicEnabled}
            aria-label={
              comfort.musicEnabled
                ? 'Apagar música ambiental'
                : 'Activar música ambiental relajante'
            }
            title={comfort.musicEnabled ? 'Música ambiental activa (clic para apagar)' : 'Música ambiental sin internet'}
            className="hidden min-h-[44px] min-w-[44px] shrink-0 items-center justify-center gap-1.5 rounded-xl border px-2.5 text-sm font-medium whitespace-nowrap transition-colors sm:flex"
            style={{
              backgroundColor: comfort.musicEnabled ? 'var(--accent-soft)' : 'var(--bg-surface)',
              borderColor: comfort.musicEnabled ? 'var(--accent)' : 'var(--border-hairline)',
              color: comfort.musicEnabled ? 'var(--accent-text)' : 'var(--text-primary)',
            }}
          >
            <Music className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span className="hidden lg:inline">{comfort.musicEnabled ? 'Música sí' : 'Música'}</span>
          </button>

          <button
            type="button"
            data-comfort-control="true"
            onClick={onToggleComfortBar}
            aria-expanded={comfort.barOpen}
            aria-controls="barra-comodidad"
            aria-label={
              comfort.barOpen ? 'Ocultar barra de comodidad' : 'Mostrar barra de comodidad'
            }
            className="flex min-h-[44px] min-w-[44px] shrink-0 items-center justify-center gap-2 rounded-xl border px-3 text-sm font-medium whitespace-nowrap transition-colors"
            style={{
              backgroundColor: comfort.barOpen ? 'var(--accent-soft)' : 'var(--bg-surface)',
              borderColor: comfort.barOpen ? 'var(--accent)' : 'var(--border-hairline)',
              color: comfort.barOpen ? 'var(--accent-text)' : 'var(--text-primary)',
            }}
          >
            <SlidersHorizontal className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span className="hidden sm:inline">Comodidad</span>
            <ChevronDown
              className={`hidden h-3.5 w-3.5 shrink-0 transition-transform sm:inline ${
                comfort.barOpen ? 'rotate-180' : ''
              }`}
              aria-hidden="true"
            />
          </button>

          <button
            type="button"
            onClick={() => handleSelect('settings')}
            aria-label="Ajustes y Administración del agente local"
            aria-current={activeView === 'settings' ? 'page' : undefined}
            title="Ajustes"
            className="flex min-h-[44px] min-w-[44px] shrink-0 items-center justify-center rounded-xl border transition-colors"
            style={{
              backgroundColor: activeView === 'settings' ? 'var(--accent-soft)' : 'var(--bg-surface)',
              borderColor: activeView === 'settings' ? 'var(--accent)' : 'var(--border-hairline)',
              color: activeView === 'settings' ? 'var(--accent-text)' : 'var(--text-primary)',
            }}
          >
            <Settings className="h-4 w-4 shrink-0" aria-hidden="true" />
          </button>

          <button
            ref={menuBtnRef}
            type="button"
            onClick={() => setMenuOpen((prev) => !prev)}
            aria-expanded={menuOpen}
            aria-controls="menu-movil"
            aria-label={menuOpen ? 'Cerrar menú' : 'Abrir menú de herramientas'}
            className="flex min-h-[44px] min-w-[44px] shrink-0 items-center justify-center rounded-xl border md:hidden"
            style={{
              backgroundColor: 'var(--bg-surface)',
              borderColor: 'var(--border-hairline)',
              color: 'var(--text-primary)',
            }}
          >
            {menuOpen ? (
              <X className="h-5 w-5" aria-hidden="true" />
            ) : (
              <Menu className="h-5 w-5" aria-hidden="true" />
            )}
          </button>
        </div>
      </div>

      {comfort.barOpen && (
        <div
          id="barra-comodidad"
          role="toolbar"
          aria-label="Barra de comodidad: brillo, sonido, música, tamaño de letra y nivel"
          className="border-t"
          style={{
            backgroundColor: 'var(--bg-subtle)',
            borderColor: 'var(--border-hairline)',
          }}
        >
          <div className="mx-auto max-w-6xl space-y-2.5 px-4 py-2.5 sm:px-6">
            <div className="flex flex-wrap items-center justify-between gap-2 sm:justify-end sm:gap-2.5">
              <span
                className="mr-auto hidden text-xs font-semibold sm:inline"
                style={{color: 'var(--text-muted)'}}
              >
                Comodidad
              </span>

              <div className="flex flex-1 flex-wrap items-center justify-between gap-1.5 sm:flex-none sm:justify-end sm:gap-2">
                {/* Oscuro / Claro */}
                <button
                  type="button"
                  data-comfort-control="true"
                  onClick={onToggleTheme}
                  aria-pressed={theme === 'dark'}
                  aria-label={
                    theme === 'dark' ? 'Cambiar a modo claro brillante' : 'Cambiar a modo oscuro'
                  }
                  className="flex min-h-[38px] items-center justify-center gap-1.5 rounded-xl border px-2.5 text-xs font-semibold whitespace-nowrap transition-colors"
                  style={{
                    backgroundColor:
                      theme === 'dark' ? 'var(--accent-soft)' : 'var(--bg-surface)',
                    borderColor:
                      theme === 'dark' ? 'var(--accent)' : 'var(--border-hairline)',
                    color: theme === 'dark' ? 'var(--accent-text)' : 'var(--text-primary)',
                  }}
                >
                  {theme === 'dark' ? (
                    <>
                      <Moon className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                      <span>Oscuro</span>
                    </>
                  ) : (
                    <>
                      <Sun className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                      <span>Claro</span>
                    </>
                  )}
                </button>

                {/* Sonido de clics suaves */}
                <button
                  type="button"
                  data-comfort-control="true"
                  onClick={onToggleSound}
                  aria-pressed={comfort.soundEnabled}
                  aria-label={
                    comfort.soundEnabled
                      ? 'Silenciar sonidos de la app'
                      : 'Activar sonidos suaves'
                  }
                  className="flex min-h-[38px] items-center justify-center gap-1.5 rounded-xl border px-2.5 text-xs font-semibold whitespace-nowrap transition-colors"
                  style={{
                    backgroundColor: comfort.soundEnabled
                      ? 'var(--accent-soft)'
                      : 'var(--bg-surface)',
                    borderColor: comfort.soundEnabled
                      ? 'var(--accent)'
                      : 'var(--border-hairline)',
                    color: comfort.soundEnabled
                      ? 'var(--accent-text)'
                      : 'var(--text-secondary)',
                  }}
                >
                  {comfort.soundEnabled ? (
                    <Volume2 className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                  ) : (
                    <VolumeX className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                  )}
                  <span>Sonido</span>
                </button>

                {/* Música ambiental tranquila */}
                <button
                  type="button"
                  data-comfort-control="true"
                  onClick={onToggleMusic}
                  aria-pressed={comfort.musicEnabled}
                  aria-label={
                    comfort.musicEnabled
                      ? 'Apagar música relajante'
                      : 'Activar música relajante sin internet'
                  }
                  className="flex min-h-[38px] items-center justify-center gap-1.5 rounded-xl border px-2.5 text-xs font-semibold whitespace-nowrap transition-colors"
                  style={{
                    backgroundColor: comfort.musicEnabled
                      ? 'var(--accent-soft)'
                      : 'var(--bg-surface)',
                    borderColor: comfort.musicEnabled
                      ? 'var(--accent)'
                      : 'var(--border-hairline)',
                    color: comfort.musicEnabled
                      ? 'var(--accent-text)'
                      : 'var(--text-secondary)',
                  }}
                >
                  <Music className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                  <span>{comfort.musicEnabled ? 'Música sí' : 'Música'}</span>
                </button>

                {/* Mostrar lobo superpuesto ON / OFF */}
                <button
                  type="button"
                  data-comfort-control="true"
                  onClick={onToggleWolfOverlay}
                  aria-pressed={comfort.wolfOverlayEnabled}
                  aria-label={`Mostrar lobo superpuesto ${comfort.wolfOverlayEnabled ? 'ON' : 'OFF'}`}
                  title="Mostrar lobo superpuesto ON / OFF"
                  className="flex min-h-[38px] items-center justify-center gap-1.5 rounded-xl border px-2.5 text-xs font-semibold whitespace-nowrap transition-colors"
                  style={{
                    backgroundColor: comfort.wolfOverlayEnabled
                      ? 'var(--accent-soft)'
                      : 'var(--bg-surface)',
                    borderColor: comfort.wolfOverlayEnabled
                      ? 'var(--accent)'
                      : 'var(--border-hairline)',
                    color: comfort.wolfOverlayEnabled
                      ? 'var(--accent-text)'
                      : 'var(--text-secondary)',
                  }}
                >
                  <span>Lobo: {comfort.wolfOverlayEnabled ? 'ON' : 'OFF'}</span>
                </button>

                {onToggleDesktopMode && (
                  <button
                    type="button"
                    data-comfort-control="true"
                    onClick={onToggleDesktopMode}
                    aria-pressed={desktopMode}
                    aria-label={`Modo escritorio ${desktopMode ? 'activado' : 'desactivado'}`}
                    title="Activar o desactivar Modo Escritorio opcional"
                    className="flex min-h-[38px] items-center justify-center gap-1.5 rounded-xl border px-2.5 text-xs font-semibold whitespace-nowrap transition-colors"
                    style={{
                      backgroundColor: desktopMode ? 'var(--accent-soft)' : 'var(--bg-surface)',
                      borderColor: desktopMode ? 'var(--accent)' : 'var(--border-hairline)',
                      color: desktopMode ? 'var(--accent-text)' : 'var(--text-secondary)',
                    }}
                  >
                    <Monitor className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                    <span>Escritorio: {desktopMode ? 'ON' : 'OFF'}</span>
                  </button>
                )}

                {/* Tamaño de letra (más pequeño / restablecer / más grande) */}
                <div
                  role="group"
                  aria-label="Tamaño de letra"
                  className="flex min-h-[38px] items-center overflow-hidden rounded-xl border"
                  style={{
                    backgroundColor: 'var(--bg-surface)',
                    borderColor: 'var(--border-hairline)',
                  }}
                >
                  <button
                    type="button"
                    data-comfort-control="true"
                    onClick={() => onChangeTextScale(-1)}
                    disabled={!canShrink}
                    aria-label="Ver letra más pequeña"
                    title="Más pequeño"
                    className="flex h-[36px] min-w-[34px] items-center justify-center px-2 transition-colors disabled:opacity-40"
                    style={{color: 'var(--text-primary)'}}
                  >
                    <ZoomOut className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                  </button>
                  <button
                    type="button"
                    data-comfort-control="true"
                    onClick={onResetTextScale}
                    aria-label={`Tamaño actual ${comfort.textScale} por ciento. Toca para volver a 100 por ciento`}
                    title="Volver a 100%"
                    className="flex h-[36px] min-w-[44px] items-center justify-center border-x px-1.5 text-xs font-bold tabular-nums whitespace-nowrap transition-colors"
                    style={{
                      borderColor: 'var(--border-hairline)',
                      color:
                        comfort.textScale === 100
                          ? 'var(--text-secondary)'
                          : 'var(--accent-text)',
                    }}
                  >
                    {comfort.textScale}%
                  </button>
                  <button
                    type="button"
                    data-comfort-control="true"
                    onClick={() => onChangeTextScale(1)}
                    disabled={!canGrow}
                    aria-label="Ver letra más grande"
                    title="Más grande"
                    className="flex h-[36px] min-w-[34px] items-center justify-center px-2 transition-colors disabled:opacity-40"
                    style={{color: 'var(--text-primary)'}}
                  >
                    <ZoomIn className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                  </button>
                </div>
              </div>
            </div>

            {/* Selector rápido de ambiente sonoro y volumen (100% offline) */}
            <div
              className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border px-3 py-2"
              style={{
                backgroundColor: 'var(--bg-surface)',
                borderColor: 'var(--border-hairline)',
              }}
            >
              <div className="flex flex-wrap items-center gap-1.5">
                <span
                  className="mr-1 text-xs font-semibold whitespace-nowrap"
                  style={{color: 'var(--text-muted)'}}
                >
                  Ambiente:
                </span>
                {AMBIENT_PRESETS.map((preset) => {
                  const active = comfort.musicEnabled && comfort.musicPreset === preset.id;
                  const selected = comfort.musicPreset === preset.id;
                  return (
                    <button
                      key={preset.id}
                      type="button"
                      data-comfort-control="true"
                      onClick={() => onSelectMusicPreset(preset.id)}
                      aria-pressed={active}
                      title={preset.description}
                      className="min-h-[34px] rounded-xl border px-2.5 text-xs font-semibold whitespace-nowrap transition-colors"
                      style={{
                        backgroundColor: active
                          ? 'var(--accent)'
                          : selected
                            ? 'var(--accent-soft)'
                            : 'var(--bg-subtle)',
                        borderColor: active || selected ? 'var(--accent)' : 'var(--border-hairline)',
                        color: active
                          ? '#FFFFFF'
                          : selected
                            ? 'var(--accent-text)'
                            : 'var(--text-secondary)',
                      }}
                    >
                      {preset.label}
                    </button>
                  );
                })}
              </div>

              <label
                className="flex items-center gap-2 text-xs font-semibold whitespace-nowrap"
                style={{color: 'var(--text-secondary)'}}
              >
                <span>Volumen</span>
                <input
                  type="range"
                  min={0}
                  max={100}
                  step={5}
                  value={comfort.musicVolume}
                  onChange={(e) => onChangeMusicVolume(Number(e.target.value))}
                  aria-label="Volumen de la música ambiental"
                  className="h-2 w-24 cursor-pointer accent-[#1E5FC9] sm:w-28"
                />
                <span className="font-code w-8 text-right tabular-nums" style={{color: 'var(--text-primary)'}}>
                  {comfort.musicVolume}%
                </span>
              </label>
            </div>

            {/* Nivel adaptativo integrado dentro de Comodidad */}
            <LevelBanner
              embedded
              adaptive={adaptive}
              learning={learning}
              onSelectMode={onSelectLevelMode}
            />
          </div>
        </div>
      )}

      {menuOpen && (
        <nav
          id="menu-movil"
          aria-label="Menú rápido móvil"
          className="max-h-[calc(100dvh-4.5rem)] overflow-y-auto border-t px-4 py-3 md:hidden"
          style={{
            backgroundColor: 'var(--bg-surface)',
            borderColor: 'var(--border-hairline)',
          }}
        >
          <button
            type="button"
            onClick={() => handleSelect('home')}
            aria-current={activeView === 'home' ? 'page' : undefined}
            className="mb-2 flex min-h-[44px] w-full items-center rounded-xl px-4 text-left text-sm font-semibold transition-colors"
            style={{
              backgroundColor: activeView === 'home' ? 'var(--accent-soft)' : 'var(--bg-subtle)',
              color: activeView === 'home' ? 'var(--accent-text)' : 'var(--text-primary)',
            }}
          >
            Inicio
          </button>

          {onOpenCommandPalette && (
            <button
              type="button"
              onClick={() => {
                setMenuOpen(false);
                onOpenCommandPalette();
              }}
              className="mb-2 flex min-h-[44px] w-full items-center gap-2.5 rounded-xl border px-4 text-left text-sm font-semibold transition-colors"
              style={{
                backgroundColor: 'var(--bg-surface)',
                borderColor: 'var(--border-hairline)',
                color: 'var(--accent-text)',
              }}
            >
              <Search className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span>Buscar herramienta o acción</span>
            </button>
          )}

          <div className="space-y-1.5">
            {MENU_GROUPS.map((group) => {
              const expanded = mobileOpenGroup === group.id;
              const isGroupActive = activeGroupId === group.id;
              return (
                <div
                  key={group.id}
                  className="overflow-hidden rounded-xl border"
                  style={{borderColor: 'var(--border-hairline)'}}
                >
                  <button
                    type="button"
                    onClick={() =>
                      setMobileOpenGroup((prev) => (prev === group.id ? null : group.id))
                    }
                    aria-expanded={expanded}
                    aria-controls={`movil-grupo-${group.id}`}
                    className="flex min-h-[44px] w-full items-center justify-between px-4 text-left text-sm font-bold transition-colors"
                    style={{
                      backgroundColor: expanded || isGroupActive ? 'var(--bg-subtle)' : 'var(--bg-surface)',
                      color: isGroupActive ? 'var(--accent-text)' : 'var(--text-primary)',
                    }}
                  >
                    <span>{group.label}</span>
                    <ChevronDown
                      className={`h-4 w-4 shrink-0 transition-transform ${expanded ? 'rotate-180' : ''}`}
                      aria-hidden="true"
                    />
                  </button>

                  {expanded && (
                    <ul id={`movil-grupo-${group.id}`} className="space-y-1 p-1.5">
                      {group.items.map(({id, label, iconId, cosmicPos}) => {
                        const isActive = activeView === id;
                        return (
                          <li key={id}>
                            <button
                              type="button"
                              onClick={() => handleSelect(id)}
                              aria-current={isActive ? 'page' : undefined}
                              className="group flex min-h-[44px] w-full items-center gap-2.5 rounded-lg px-3 text-left text-sm font-medium transition-colors"
                              style={{
                                backgroundColor: isActive ? 'var(--accent-soft)' : 'transparent',
                                color: isActive ? 'var(--accent-text)' : 'var(--text-primary)',
                              }}
                            >
                              <MenuItemIcon iconId={iconId} cosmicPos={cosmicPos} compact />
                              <span>{label}</span>
                            </button>
                          </li>
                        );
                      })}
                    </ul>
                  )}
                </div>
              );
            })}
          </div>
        </nav>
      )}
    </header>
  );
};
