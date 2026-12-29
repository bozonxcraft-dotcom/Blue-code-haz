import React, {useEffect, useMemo, useRef, useState} from 'react';
import {
  Download,
  Home,
  Monitor,
  Moon,
  Music,
  Search,
  Settings,
  SlidersHorizontal,
  Sun,
  X,
} from 'lucide-react';
import type {ThemeMode} from '../lib/storage';
import {useDialogA11y} from '../lib/useDialogA11y';
import {MENU_GROUPS, type AppView} from './AppHeader';
import {ToolCosmicIcon} from './ToolCosmicIcon';

interface CommandItem {
  id: string;
  label: string;
  hint: string;
  keywords: string;
  group: 'Herramientas' | 'Acciones rápidas';
  icon: React.ReactNode;
  run: () => void;
}

export interface CommandPaletteProps {
  open: boolean;
  onClose: () => void;
  onNavigate: (view: AppView) => void;
  theme: ThemeMode;
  onToggleTheme: () => void;
  desktopMode: boolean;
  onToggleDesktopMode: () => void;
  onToggleComfortBar: () => void;
  musicEnabled: boolean;
  onToggleMusic: () => void;
  onExportBackup: () => void;
}

function normalize(text: string): string {
  return text
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '');
}

export const CommandPalette: React.FC<CommandPaletteProps> = ({
  open,
  onClose,
  onNavigate,
  theme,
  onToggleTheme,
  desktopMode,
  onToggleDesktopMode,
  onToggleComfortBar,
  musicEnabled,
  onToggleMusic,
  onExportBackup,
}) => {
  const [query, setQuery] = useState('');
  const [activeIndex, setActiveIndex] = useState(0);
  const inputRef = useRef<HTMLInputElement | null>(null);
  const dialogRef = useRef<HTMLDivElement | null>(null);
  const itemRefs = useRef<Array<HTMLButtonElement | null>>([]);
  useDialogA11y(open, dialogRef, onClose, {autoFocus: false});

  useEffect(() => {
    if (!open) return;
    setQuery('');
    setActiveIndex(0);
    const id = window.requestAnimationFrame(() => inputRef.current?.focus());
    return () => window.cancelAnimationFrame(id);
  }, [open]);

  const items = useMemo<CommandItem[]>(() => {
    const toolItems: CommandItem[] = [
      {
        id: 'nav-home',
        label: desktopMode ? 'Escritorio' : 'Inicio',
        hint: 'Vista principal',
        keywords: 'inicio home escritorio principal',
        group: 'Herramientas',
        icon: <Home className="h-4 w-4" aria-hidden="true" />,
        run: () => onNavigate('home'),
      },
      ...MENU_GROUPS.flatMap((group) =>
        group.items.map((item) => ({
          id: `nav-${item.id}`,
          label: item.label,
          hint: group.label,
          keywords: `${item.label} ${group.label} ${item.id}`,
          group: 'Herramientas' as const,
          icon:
            item.iconId && item.cosmicPos ? (
              <ToolCosmicIcon
                id={item.iconId}
                cosmicPos={item.cosmicPos}
                sizeClass="h-6 w-6"
                imgClassName="rounded-[6px]"
              />
            ) : (
              <Settings className="h-4 w-4" aria-hidden="true" />
            ),
          run: () => onNavigate(item.id),
        })),
      ),
    ];

    const quickItems: CommandItem[] = [
      {
        id: 'act-theme',
        label: theme === 'dark' ? 'Cambiar a modo claro' : 'Cambiar a modo oscuro',
        hint: 'Apariencia',
        keywords: 'tema claro oscuro brillo luz noche dark light',
        group: 'Acciones rápidas',
        icon:
          theme === 'dark' ? (
            <Sun className="h-4 w-4" aria-hidden="true" />
          ) : (
            <Moon className="h-4 w-4" aria-hidden="true" />
          ),
        run: onToggleTheme,
      },
      {
        id: 'act-desktop',
        label: desktopMode ? 'Salir de Modo Escritorio' : 'Activar Modo Escritorio',
        hint: 'Ventanas',
        keywords: 'escritorio ventanas barra tareas clasico desktop',
        group: 'Acciones rápidas',
        icon: <Monitor className="h-4 w-4" aria-hidden="true" />,
        run: onToggleDesktopMode,
      },
      {
        id: 'act-comfort',
        label: 'Mostrar u ocultar barra de comodidad',
        hint: 'Comodidad',
        keywords: 'comodidad letra tamano sonido lobo nivel',
        group: 'Acciones rápidas',
        icon: <SlidersHorizontal className="h-4 w-4" aria-hidden="true" />,
        run: onToggleComfortBar,
      },
      {
        id: 'act-music',
        label: musicEnabled ? 'Apagar música ambiental' : 'Encender música ambiental',
        hint: 'Offline',
        keywords: 'musica ambiente sonido lluvia relax audio',
        group: 'Acciones rápidas',
        icon: <Music className="h-4 w-4" aria-hidden="true" />,
        run: onToggleMusic,
      },
      {
        id: 'act-backup',
        label: 'Exportar respaldo JSON local',
        hint: 'Respaldo',
        keywords: 'exportar respaldo copia json guardar backup',
        group: 'Acciones rápidas',
        icon: <Download className="h-4 w-4" aria-hidden="true" />,
        run: onExportBackup,
      },
    ];

    return [...toolItems, ...quickItems];
  }, [
    desktopMode,
    musicEnabled,
    onExportBackup,
    onNavigate,
    onToggleComfortBar,
    onToggleDesktopMode,
    onToggleMusic,
    onToggleTheme,
    theme,
  ]);

  const filtered = useMemo(() => {
    const q = normalize(query.trim());
    if (!q) return items;
    return items.filter(
      (item) => normalize(item.label).includes(q) || normalize(item.keywords).includes(q),
    );
  }, [items, query]);

  useEffect(() => {
    setActiveIndex(0);
  }, [query]);

  useEffect(() => {
    if (!open) return;
    itemRefs.current[activeIndex]?.scrollIntoView({block: 'nearest'});
  }, [activeIndex, open]);

  if (!open) return null;

  const execute = (item: CommandItem | undefined) => {
    if (!item) return;
    onClose();
    item.run();
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Escape') {
      e.preventDefault();
      onClose();
      return;
    }
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      if (filtered.length > 0) setActiveIndex((i) => (i + 1) % filtered.length);
      return;
    }
    if (e.key === 'ArrowUp') {
      e.preventDefault();
      if (filtered.length > 0) setActiveIndex((i) => (i - 1 + filtered.length) % filtered.length);
      return;
    }
    if (e.key === 'Enter') {
      e.preventDefault();
      execute(filtered[activeIndex]);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-start justify-center bg-black/50 p-4 pt-[12dvh] backdrop-blur-xs"
      role="presentation"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
      onKeyDown={handleKeyDown}
    >
      <div
        ref={dialogRef}
        role="dialog"
        aria-modal="true"
        aria-label="Buscador rápido de herramientas y acciones"
        className="b3-panel-in flex max-h-[min(74dvh,540px)] w-full max-w-lg flex-col overflow-hidden rounded-2xl border shadow-2xl"
        style={{
          backgroundColor: 'var(--bg-surface)',
          borderColor: 'var(--border-hairline)',
        }}
      >
        <div
          className="flex items-center gap-2.5 border-b px-4 py-3"
          style={{borderColor: 'var(--border-hairline)'}}
        >
          <Search className="h-4 w-4 shrink-0" style={{color: 'var(--text-muted)'}} aria-hidden="true" />
          <input
            ref={inputRef}
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Ir a herramienta o acción rápida..."
            aria-label="Buscar herramienta o acción"
            className="min-w-0 flex-1 bg-transparent text-sm outline-none"
            style={{color: 'var(--text-primary)'}}
          />
          <button
            type="button"
            onClick={onClose}
            aria-label="Cerrar buscador rápido"
            className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border"
            style={{
              backgroundColor: 'var(--bg-subtle)',
              borderColor: 'var(--border-hairline)',
              color: 'var(--text-secondary)',
            }}
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-2">
          {filtered.length === 0 ? (
            <p className="px-3 py-8 text-center text-sm" style={{color: 'var(--text-muted)'}}>
              Sin resultados para «{query}».
            </p>
          ) : (
            <ul role="listbox" aria-label="Resultados de búsqueda" className="space-y-1">
              {filtered.map((item, idx) => {
                const active = idx === activeIndex;
                return (
                  <li key={item.id} role="option" aria-selected={active}>
                    <button
                      ref={(el) => {
                        itemRefs.current[idx] = el;
                      }}
                      type="button"
                      onMouseEnter={() => setActiveIndex(idx)}
                      onClick={() => execute(item)}
                      className="flex min-h-[44px] w-full items-center justify-between gap-3 rounded-xl px-3 py-2 text-left transition-colors"
                      style={{
                        backgroundColor: active ? 'var(--accent-soft)' : 'transparent',
                        color: active ? 'var(--accent-text)' : 'var(--text-primary)',
                      }}
                    >
                      <span className="flex min-w-0 items-center gap-2.5">
                        <span
                          className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg"
                          style={{
                            backgroundColor: active ? 'var(--bg-surface)' : 'var(--bg-subtle)',
                            color: active ? 'var(--accent-text)' : 'var(--text-secondary)',
                          }}
                        >
                          {item.icon}
                        </span>
                        <span className="truncate text-sm font-semibold">{item.label}</span>
                      </span>
                      <span
                        className="shrink-0 text-[11px] font-semibold"
                        style={{color: 'var(--text-muted)'}}
                      >
                        {item.hint}
                      </span>
                    </button>
                  </li>
                );
              })}
            </ul>
          )}
        </div>

        <div
          className="flex items-center justify-between border-t px-4 py-2 text-[11px]"
          style={{
            backgroundColor: 'var(--bg-subtle)',
            borderColor: 'var(--border-hairline)',
            color: 'var(--text-muted)',
          }}
        >
          <span>↑↓ navegar · Enter abrir · Esc cerrar</span>
          <span className="font-code font-semibold">Ctrl+K</span>
        </div>
      </div>
    </div>
  );
};
