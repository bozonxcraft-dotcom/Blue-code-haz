import React, {useMemo, useRef, useState} from 'react';
import {
  AlertTriangle,
  ArrowRight,
  BookOpen,
  ChevronDown,
  Download,
  FolderOpen,
  Layers,
  Minus,
  Plus,
  Settings,
  Shield,
  Sparkles,
  Upload,
  Wrench,
} from 'lucide-react';
import {LEVEL_META, type AdaptiveLevel} from '../lib/adaptive';
import {TEXT_SCALE_STEPS, type ComfortState} from '../lib/comfort';
import type {ThemeMode} from '../lib/storage';
import type {AppView} from './AppHeader';
import {ToolCosmicIcon, type CosmicToolIconId} from './ToolCosmicIcon';

interface HomeViewProps {
  onSelectTool: (view: AppView) => void;
  onExportBackup: () => void;
  onImportBackup: (file: File) => void;
  backupMessage: {type: 'ok' | 'error'; text: string} | null;
  level?: AdaptiveLevel;
  theme?: ThemeMode;
  onToggleTheme?: () => void;
  comfort?: ComfortState;
  onToggleSound?: () => void;
  onToggleMusic?: () => void;
  onToggleWolfOverlay?: () => void;
  onChangeTextScale?: (direction: -1 | 1) => void;
  onResetTextScale?: () => void;
  onOpenSettingsTab?: (tab: 'mascota' | 'diseno') => void;
}

type CategoryId = 'all' | 'proteger' | 'crear' | 'aprender' | 'sistema';

interface ToolItem {
  id: CosmicToolIconId;
  title: string;
  category: Exclude<CategoryId, 'all'>;
  status: string;
  cosmicPos: string;
  featured?: boolean;
  topMobile?: boolean;
}

const TOOLS: ReadonlyArray<ToolItem> = [
  {id: 'doctor', title: 'Seguridad', category: 'proteger', status: 'Listo · Offline', cosmicPos: '52% 40%', featured: true, topMobile: true},
  {id: 'files', title: 'Mis Archivos', category: 'sistema', status: 'ZIP · RAR · 7z', cosmicPos: '44% 62%', featured: true, topMobile: true},
  {id: 'converter', title: 'Convertidor', category: 'crear', status: 'HTML · CSS · JS', cosmicPos: '24% 26%', topMobile: true},
  {id: 'formatter', title: 'Formateador', category: 'crear', status: 'Ordenar · JSON', cosmicPos: '68% 48%', topMobile: true},
  {id: 'qr', title: 'Generador QR', category: 'crear', status: 'PNG · WiFi', cosmicPos: '46% 36%', topMobile: true},
  {id: 'learn', title: 'Aprende', category: 'aprender', status: 'Guía y retos', cosmicPos: '62% 32%', featured: true, topMobile: true},
  {id: 'legal', title: 'Doctor Legal', category: 'proteger', status: 'Ley 1581', cosmicPos: '32% 58%'},
  {id: 'toolbox', title: 'Navaja', category: 'sistema', status: 'Utilidades', cosmicPos: '78% 28%'},
  {id: 'containment', title: 'Contención', category: 'proteger', status: 'Calma · Ayuda', cosmicPos: '20% 66%'},
  {id: 'bolsa', title: 'Bolsa', category: 'aprender', status: 'Simulador', cosmicPos: '58% 44%'},
];

const CATEGORIES: ReadonlyArray<{
  id: CategoryId;
  label: string;
  heading: string;
  Icon: React.FC<{className?: string; 'aria-hidden'?: boolean}>;
}> = [
  {id: 'all', label: 'Todo', heading: 'Todas las herramientas', Icon: Layers},
  {id: 'proteger', label: 'Proteger', heading: 'Protección y seguridad', Icon: Shield},
  {id: 'crear', label: 'Crear', heading: 'Creación y código', Icon: Wrench},
  {id: 'aprender', label: 'Aprender', heading: 'Aprendizaje y práctica', Icon: BookOpen},
  {id: 'sistema', label: 'Sistema', heading: 'Archivos y sistema', Icon: FolderOpen},
];

const MOBILE_TOP_TOOLS = TOOLS.filter((t) => t.topMobile);
const MOBILE_EXTRA_TOOLS = TOOLS.filter((t) => !t.topMobile);

interface SwitchRowProps {
  label: string;
  checked: boolean;
  onToggle: () => void;
}

const SwitchRow: React.FC<SwitchRowProps> = ({label, checked, onToggle}) => (
  <button
    type="button"
    role="switch"
    aria-checked={checked}
    onClick={onToggle}
    className="flex min-h-[48px] w-full items-center justify-between gap-3 rounded-[10px] px-1 text-left transition-colors hover:bg-[var(--bg-subtle)]"
  >
    <span className="text-sm font-semibold" style={{color: 'var(--text-primary)'}}>
      {label}
    </span>
    <span
      aria-hidden="true"
      className={`bc-switch ${checked ? 'bc-switch--on' : ''}`}
    >
      <span className="bc-switch-thumb" />
    </span>
  </button>
);

export const HomeView: React.FC<HomeViewProps> = ({
  onSelectTool,
  onExportBackup,
  onImportBackup,
  backupMessage,
  level = 'basico',
  theme = 'dark',
  onToggleTheme,
  comfort,
  onToggleSound,
  onToggleMusic,
  onToggleWolfOverlay,
  onChangeTextScale,
  onResetTextScale,
  onOpenSettingsTab,
}) => {
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [selectedCategory, setSelectedCategory] = useState<CategoryId>('all');
  const [confirmImport, setConfirmImport] = useState(false);

  // Acordeones móviles (detalles ocultos por defecto para evitar scroll en 390x844)
  const [mobileMoreOpen, setMobileMoreOpen] = useState(false);
  const [mobileCmdsOpen, setMobileCmdsOpen] = useState(false);
  const [mobileBackupOpen, setMobileBackupOpen] = useState(false);

  // Acordeones columna derecha en computador
  const [deskOpenSection, setDeskOpenSection] = useState<'backup' | 'level' | 'design' | null>(null);

  const visibleDesktopTools = useMemo(() => {
    if (selectedCategory === 'all') return TOOLS;
    return TOOLS.filter((t) => t.category === selectedCategory);
  }, [selectedCategory]);

  const activeCategoryMeta =
    CATEGORIES.find((c) => c.id === selectedCategory) ?? CATEGORIES[0];

  const textScale = comfort?.textScale ?? 100;
  const minScale = TEXT_SCALE_STEPS[0];
  const maxScale = TEXT_SCALE_STEPS[TEXT_SCALE_STEPS.length - 1];
  const canShrink = textScale > minScale;
  const canGrow = textScale < maxScale;
  const levelMeta = LEVEL_META[level];

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) onImportBackup(file);
    e.target.value = '';
    setConfirmImport(false);
  };

  const renderBackupControls = () => (
    <div className="space-y-2.5 pt-2">
      <div className="bc-grid-2">
        <button
          type="button"
          onClick={onExportBackup}
          className="bc-choice-btn whitespace-nowrap"
        >
          <Download className="h-4 w-4 shrink-0" aria-hidden="true" />
          <span>Exportar</span>
        </button>
        <button
          type="button"
          onClick={() => setConfirmImport(true)}
          className="bc-choice-btn whitespace-nowrap"
        >
          <Upload className="h-4 w-4 shrink-0" aria-hidden="true" />
          <span>Importar</span>
        </button>
      </div>

      {confirmImport && (
        <div
          role="alertdialog"
          aria-label="Confirmar importación de respaldo"
          className="space-y-2.5 rounded-[12px] border p-3"
          style={{
            backgroundColor: 'var(--warning-bg)',
            borderColor: 'var(--warning-text)',
            color: 'var(--warning-text)',
          }}
        >
          <p className="flex items-start gap-2 text-xs font-semibold leading-snug">
            <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
            <span>Importar un respaldo reemplazará tus datos guardados en este equipo.</span>
          </p>
          <div className="bc-grid-2">
            <button
              type="button"
              onClick={() => setConfirmImport(false)}
              className="bc-choice-btn"
            >
              Cancelar
            </button>
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="bc-choice-btn"
              style={{
                backgroundColor: 'var(--danger-bg)',
                borderColor: 'var(--danger-text)',
                color: 'var(--danger-text)',
              }}
            >
              Elegir JSON
            </button>
          </div>
        </div>
      )}
    </div>
  );

  const renderSwitches = () => (
    <div className="space-y-0.5">
      {onToggleTheme && (
        <SwitchRow
          label="Tema oscuro"
          checked={theme === 'dark'}
          onToggle={onToggleTheme}
        />
      )}
      {comfort && onToggleSound && (
        <SwitchRow
          label="Sonido"
          checked={comfort.soundEnabled}
          onToggle={onToggleSound}
        />
      )}
      {comfort && onToggleMusic && (
        <SwitchRow
          label="Música"
          checked={comfort.musicEnabled}
          onToggle={onToggleMusic}
        />
      )}
      {comfort && onToggleWolfOverlay && (
        <SwitchRow
          label="Lobo guía"
          checked={comfort.wolfOverlayEnabled}
          onToggle={onToggleWolfOverlay}
        />
      )}
    </div>
  );

  const renderZoomBox = () => (
    <div className="flex items-center gap-3">
      <button
        type="button"
        onClick={onResetTextScale}
        aria-label={`Zoom de texto ${textScale} por ciento. Pulsa para volver a 100%`}
        className="flex min-h-[72px] flex-1 flex-col items-center justify-center rounded-[12px] border px-3 transition-colors hover:border-[var(--bc-glass-border-strong)]"
        style={{
          backgroundColor: 'var(--bg-surface)',
          borderColor: 'var(--border-strong)',
          color: 'var(--text-primary)',
        }}
      >
        <span className="font-code text-2xl font-bold leading-none tabular-nums">
          {textScale}%
        </span>
        <span className="mt-1 text-xs" style={{color: 'var(--text-secondary)'}}>
          Tamaño letra
        </span>
      </button>
      {onChangeTextScale && (
        <div className="flex flex-col gap-2">
          <button
            type="button"
            onClick={() => onChangeTextScale(1)}
            disabled={!canGrow}
            aria-label="Aumentar tamaño de letra"
            className="bc-icon-btn disabled:opacity-40"
          >
            <Plus className="h-5 w-5" aria-hidden="true" />
          </button>
          <button
            type="button"
            onClick={() => onChangeTextScale(-1)}
            disabled={!canShrink}
            aria-label="Reducir tamaño de letra"
            className="bc-icon-btn disabled:opacity-40"
          >
            <Minus className="h-5 w-5" aria-hidden="true" />
          </button>
        </div>
      )}
    </div>
  );

  return (
    <div className="relative flex w-full flex-1 flex-col">
      <input
        ref={fileInputRef}
        type="file"
        accept=".json,application/json"
        onChange={handleFileChange}
        className="hidden"
        aria-label="Seleccionar archivo de respaldo JSON"
      />

      {/* Encabezado limpio + única acción principal de la pantalla */}
      <div className="mx-auto flex w-full max-w-[1440px] flex-1 flex-col gap-3 px-4 pt-3 pb-4 sm:px-6 lg:gap-6 lg:pt-6">
        <div className="flex items-center justify-between gap-3">
          <div className="flex min-w-0 items-center gap-3">
            <h1
              className="truncate text-2xl font-bold tracking-tight lg:text-3xl"
              style={{color: 'var(--text-primary)'}}
            >
              Inicio
            </h1>
            <span
              className="hidden text-sm lg:inline"
              style={{color: 'var(--text-secondary)'}}
            >
              Consola offline
            </span>
          </div>

          <button
            type="button"
            onClick={() => onSelectTool('learn')}
            className="btn-primary inline-flex min-h-[48px] shrink-0 items-center gap-2 px-4 text-sm font-bold whitespace-nowrap lg:px-5"
          >
            <span>Abrir Aprende</span>
            <ArrowRight className="h-4 w-4 shrink-0" aria-hidden="true" />
          </button>
        </div>

        {/* ============================================================
            CELULAR (< lg): 2 columnas compactas sin scroll para lo principal
            + detalles ocultos en paneles desplegables
           ============================================================ */}
        <div className="flex flex-col gap-3 lg:hidden">
          <section aria-label="Herramientas más usadas">
            <div className="grid grid-cols-2 gap-2.5">
              {MOBILE_TOP_TOOLS.map(({id, title, status, cosmicPos, featured}) => (
                <button
                  key={id}
                  type="button"
                  onClick={() => onSelectTool(id)}
                  className={`bc-device-card min-h-[96px] gap-1.5 px-2.5 py-3 ${
                    featured ? 'bc-device-card--featured' : ''
                  }`}
                >
                  <ToolCosmicIcon
                    id={id}
                    cosmicPos={cosmicPos}
                    sizeClass="h-9 w-9"
                  />
                  <span
                    className="text-sm font-bold leading-tight"
                    style={{color: featured ? 'var(--accent-text)' : 'var(--text-primary)'}}
                  >
                    {title}
                  </span>
                  <span
                    className="text-[11px] font-medium leading-tight"
                    style={{color: 'var(--text-secondary)'}}
                  >
                    {status}
                  </span>
                </button>
              ))}
            </div>
          </section>

          <div
            className="rounded-[14px] border px-3.5"
            style={{
              backgroundColor: 'var(--bc-glass-bg)',
              borderColor: 'var(--bc-glass-border)',
            }}
          >
            <button
              type="button"
              onClick={() => setMobileMoreOpen((v) => !v)}
              aria-expanded={mobileMoreOpen}
              className="bc-accordion-row"
            >
              <span>Más apps ({MOBILE_EXTRA_TOOLS.length})</span>
              <ChevronDown
                className={`h-4 w-4 shrink-0 transition-transform duration-150 ${mobileMoreOpen ? 'rotate-180' : ''}`}
                style={{color: 'var(--text-secondary)'}}
                aria-hidden="true"
              />
            </button>
            {mobileMoreOpen && (
              <div className="grid grid-cols-2 gap-2.5 py-3">
                {MOBILE_EXTRA_TOOLS.map(({id, title, status, cosmicPos}) => (
                  <button
                    key={id}
                    type="button"
                    onClick={() => onSelectTool(id)}
                    className="bc-device-card min-h-[84px] gap-1.5 px-2.5 py-2.5"
                  >
                    <ToolCosmicIcon id={id} cosmicPos={cosmicPos} sizeClass="h-8 w-8" />
                    <span
                      className="text-sm font-semibold leading-tight"
                      style={{color: 'var(--text-primary)'}}
                    >
                      {title}
                    </span>
                    <span
                      className="text-[11px] leading-tight"
                      style={{color: 'var(--text-secondary)'}}
                    >
                      {status}
                    </span>
                  </button>
                ))}
              </div>
            )}

            <button
              type="button"
              onClick={() => setMobileCmdsOpen((v) => !v)}
              aria-expanded={mobileCmdsOpen}
              className="bc-accordion-row"
            >
              <span>Comandos rápidos</span>
              <ChevronDown
                className={`h-4 w-4 shrink-0 transition-transform duration-150 ${mobileCmdsOpen ? 'rotate-180' : ''}`}
                style={{color: 'var(--text-secondary)'}}
                aria-hidden="true"
              />
            </button>
            {mobileCmdsOpen && (
              <div className="space-y-3 py-3">
                {renderZoomBox()}
                {renderSwitches()}
              </div>
            )}

            <button
              type="button"
              onClick={() => setMobileBackupOpen((v) => !v)}
              aria-expanded={mobileBackupOpen}
              className="bc-accordion-row bc-accordion-row--last"
            >
              <span>Respaldo y datos</span>
              <ChevronDown
                className={`h-4 w-4 shrink-0 transition-transform duration-150 ${mobileBackupOpen ? 'rotate-180' : ''}`}
                style={{color: 'var(--text-secondary)'}}
                aria-hidden="true"
              />
            </button>
            {mobileBackupOpen && <div className="pb-3">{renderBackupControls()}</div>}
          </div>
        </div>

        {/* ============================================================
            COMPUTADOR (>= lg): 3 columnas estilo consola estructurada
           ============================================================ */}
        <div className="hidden lg:grid lg:flex-1 lg:grid-cols-[224px_minmax(0,1fr)_284px] lg:gap-5 xl:grid-cols-[248px_minmax(0,1fr)_316px] xl:gap-6">
          {/* Columna 1: Módulos / Categorías */}
          <aside
            aria-label="Categorías de módulos"
            className="flex flex-col gap-3 rounded-2xl border p-4"
            style={{
              backgroundColor: 'rgba(11, 23, 48, 0.56)',
              borderColor: 'var(--bc-glass-border)',
            }}
          >
            <p className="bc-section-label px-1">Módulos</p>
            <div className="flex flex-col gap-2.5">
              {CATEGORIES.map(({id, label, Icon}) => {
                const active = selectedCategory === id;
                return (
                  <button
                    key={id}
                    type="button"
                    onClick={() => setSelectedCategory(id)}
                    aria-pressed={active}
                    className={`bc-cat-btn ${active ? 'bc-cat-btn--active' : ''}`}
                  >
                    <Icon className="h-5 w-5 shrink-0" aria-hidden />
                    <span className="truncate">{label}</span>
                  </button>
                );
              })}
            </div>
          </aside>

          {/* Columna 2: Panel central con marco y cuadrícula de 2 columnas */}
          <section
            aria-label={activeCategoryMeta.heading}
            className="flex min-w-0 flex-col gap-4 rounded-2xl border p-5"
            style={{
              backgroundColor: 'rgba(11, 23, 48, 0.52)',
              borderColor: 'var(--border-strong)',
            }}
          >
            <div className="flex items-center justify-between gap-2">
              <p className="bc-section-label">{activeCategoryMeta.heading}</p>
              <span className="font-code text-xs" style={{color: 'var(--text-secondary)'}}>
                {visibleDesktopTools.length} apps
              </span>
            </div>

            <div className="grid grid-cols-2 gap-4">
              {visibleDesktopTools.map(({id, title, status, cosmicPos, featured}) => (
                <button
                  key={id}
                  type="button"
                  onClick={() => onSelectTool(id)}
                  className={`bc-device-card min-h-[118px] gap-2.5 px-4 py-4 ${
                    featured ? 'bc-device-card--featured' : ''
                  }`}
                >
                  <ToolCosmicIcon
                    id={id}
                    cosmicPos={cosmicPos}
                    sizeClass="h-11 w-11"
                  />
                  <span
                    className="text-base font-bold leading-tight"
                    style={{color: featured ? 'var(--accent-text)' : 'var(--text-primary)'}}
                  >
                    {title}
                  </span>
                  <span
                    className="text-xs font-medium leading-tight"
                    style={{color: featured ? 'var(--text-primary)' : 'var(--text-secondary)'}}
                  >
                    {status}
                  </span>
                </button>
              ))}
            </div>
          </section>

          {/* Columna 3: Comandos generales */}
          <aside
            aria-label="Comandos generales"
            className="flex flex-col gap-5 rounded-2xl border p-5"
            style={{
              backgroundColor: 'rgba(11, 23, 48, 0.56)',
              borderColor: 'var(--bc-glass-border)',
            }}
          >
            <h2
              className="text-lg font-bold tracking-tight"
              style={{color: 'var(--text-primary)'}}
            >
              Comandos generales
            </h2>

            <div className="space-y-2.5">
              <p className="bc-section-label">Escala y lectura</p>
              {renderZoomBox()}
            </div>

            <div
              className="space-y-2 border-t pt-4"
              style={{borderColor: 'var(--bc-glass-border)'}}
            >
              <p className="bc-section-label">Sistema</p>
              {renderSwitches()}
            </div>

            <div
              className="border-t pt-2"
              style={{borderColor: 'var(--bc-glass-border)'}}
            >
              <p className="bc-section-label mb-1">Más opciones</p>

              <button
                type="button"
                onClick={() => setDeskOpenSection((s) => (s === 'backup' ? null : 'backup'))}
                aria-expanded={deskOpenSection === 'backup'}
                className="bc-accordion-row"
              >
                <span>Respaldo y datos</span>
                <ChevronDown
                  className={`h-4 w-4 shrink-0 transition-transform duration-150 ${deskOpenSection === 'backup' ? 'rotate-180' : ''}`}
                  style={{color: 'var(--text-secondary)'}}
                  aria-hidden="true"
                />
              </button>
              {deskOpenSection === 'backup' && (
                <div className="pb-3">{renderBackupControls()}</div>
              )}

              <button
                type="button"
                onClick={() => setDeskOpenSection((s) => (s === 'level' ? null : 'level'))}
                aria-expanded={deskOpenSection === 'level'}
                className="bc-accordion-row"
              >
                <span>Nivel adaptativo</span>
                <ChevronDown
                  className={`h-4 w-4 shrink-0 transition-transform duration-150 ${deskOpenSection === 'level' ? 'rotate-180' : ''}`}
                  style={{color: 'var(--text-secondary)'}}
                  aria-hidden="true"
                />
              </button>
              {deskOpenSection === 'level' && (
                <div className="space-y-2.5 py-3 text-xs" style={{color: 'var(--text-secondary)'}}>
                  <p className="flex items-center gap-2 font-semibold" style={{color: 'var(--text-primary)'}}>
                    <Sparkles className="h-4 w-4 shrink-0" style={{color: 'var(--accent-text)'}} aria-hidden="true" />
                    <span>Nivel actual: {levelMeta.label}</span>
                  </p>
                  <p className="leading-relaxed">{levelMeta.uiHint}</p>
                </div>
              )}

              <button
                type="button"
                onClick={() => setDeskOpenSection((s) => (s === 'design' ? null : 'design'))}
                aria-expanded={deskOpenSection === 'design'}
                className="bc-accordion-row bc-accordion-row--last"
              >
                <span>Diseño y apariencia</span>
                <ChevronDown
                  className={`h-4 w-4 shrink-0 transition-transform duration-150 ${deskOpenSection === 'design' ? 'rotate-180' : ''}`}
                  style={{color: 'var(--text-secondary)'}}
                  aria-hidden="true"
                />
              </button>
              {deskOpenSection === 'design' && (
                <div className="pt-2 pb-1">
                  <button
                    type="button"
                    onClick={() =>
                      onOpenSettingsTab ? onOpenSettingsTab('diseno') : onSelectTool('settings')
                    }
                    className="bc-choice-btn w-full"
                  >
                    <Settings className="h-4 w-4 shrink-0" aria-hidden="true" />
                    <span>Abrir Ajustes &gt; Diseño</span>
                  </button>
                </div>
              )}
            </div>
          </aside>
        </div>

        {backupMessage && (
          <div
            role="status"
            aria-live="polite"
            className="border px-4 py-3 text-center text-sm font-medium"
            style={{
              backgroundColor:
                backupMessage.type === 'ok' ? 'var(--success-bg)' : 'var(--danger-bg)',
              borderColor: 'var(--border-hairline)',
              borderRadius: 'var(--radius-btn)',
              color:
                backupMessage.type === 'ok' ? 'var(--success-text)' : 'var(--danger-text)',
            }}
          >
            {backupMessage.text}
          </div>
        )}
      </div>
    </div>
  );
};
