import React, {useRef, useState} from 'react';
import {
  Check,
  ImagePlus,
  Moon,
  Palette,
  RotateCcw,
  Sparkles,
  Sun,
  Trash2,
  Type,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import {TEXT_SCALE_STEPS} from '../lib/comfort';
import {
  ACCENT_SWATCHES,
  computeAccessibleAccentTokens,
  DEFAULT_DESIGN_PREFS,
  DESIGN_FONTS,
  DESIGN_GRADIENTS,
  evaluateWorstCasePanelContrast,
  formatBytesCompact,
  getFontOption,
  getGradientCss,
  SOLID_BG_PRESETS,
  type DesignBgType,
  type DesignPrefs,
} from '../lib/designPrefs';
import type {ThemeMode} from '../lib/storage';

interface DesignSettingsPanelProps {
  prefs: DesignPrefs;
  customBgUrl: string | null;
  theme: ThemeMode;
  onToggleTheme?: () => void;
  textScale: number;
  onChangeTextScale?: (direction: -1 | 1) => void;
  onResetTextScale?: () => void;
  onUpdatePrefs: (patch: Partial<DesignPrefs>) => void;
  onUploadImage: (file: File) => Promise<void>;
  onRemoveImage: () => Promise<void>;
  onResetDesign: () => Promise<void>;
  density?: 'comfortable' | 'compact';
  onChangeDensity?: (density: 'comfortable' | 'compact') => void;
}

const BG_OPTIONS: ReadonlyArray<{id: DesignBgType; label: string}> = [
  {id: 'cosmos', label: 'Cosmos'},
  {id: 'solid', label: 'Color sólido'},
  {id: 'gradient', label: 'Degradado'},
  {id: 'image', label: 'Subir mi imagen'},
];

export const DesignSettingsPanel: React.FC<DesignSettingsPanelProps> = ({
  prefs,
  customBgUrl,
  theme,
  onToggleTheme,
  textScale,
  onChangeTextScale,
  onResetTextScale,
  onUpdatePrefs,
  onUploadImage,
  onRemoveImage,
  onResetDesign,
  density = 'comfortable',
  onChangeDensity,
}) => {
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [uploading, setUploading] = useState(false);
  const [confirmReset, setConfirmReset] = useState(false);
  const [statusMsg, setStatusMsg] = useState<{type: 'ok' | 'error'; text: string} | null>(null);

  const minScale = TEXT_SCALE_STEPS[0];
  const maxScale = TEXT_SCALE_STEPS[TEXT_SCALE_STEPS.length - 1];
  const canShrink = textScale > minScale;
  const canGrow = textScale < maxScale;

  const accentTokens = computeAccessibleAccentTokens(prefs.accentColor, theme);
  const panelContrast = evaluateWorstCasePanelContrast(prefs.scrimOpacity, theme);
  const activeFont = getFontOption(prefs.fontId);
  const isDefault =
    prefs.bgType === DEFAULT_DESIGN_PREFS.bgType &&
    prefs.bgSolidColor === DEFAULT_DESIGN_PREFS.bgSolidColor &&
    prefs.bgGradientId === DEFAULT_DESIGN_PREFS.bgGradientId &&
    prefs.scrimOpacity === DEFAULT_DESIGN_PREFS.scrimOpacity &&
    prefs.bgBlur === DEFAULT_DESIGN_PREFS.bgBlur &&
    prefs.accentColor === DEFAULT_DESIGN_PREFS.accentColor &&
    prefs.fontId === DEFAULT_DESIGN_PREFS.fontId &&
    !customBgUrl &&
    textScale === 100;

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setUploading(true);
    setStatusMsg(null);
    try {
      await onUploadImage(file);
      setStatusMsg({
        type: 'ok',
        text: 'Imagen guardada en WebP (máx. 1600 px) en este dispositivo.',
      });
    } catch (err) {
      setStatusMsg({
        type: 'error',
        text: err instanceof Error ? err.message : 'No se pudo procesar la imagen.',
      });
    } finally {
      setUploading(false);
    }
  };

  const handleSelectBgType = (bgType: DesignBgType) => {
    if (bgType === 'image' && !customBgUrl) {
      onUpdatePrefs({bgType: 'image'});
      fileInputRef.current?.click();
      return;
    }
    onUpdatePrefs({bgType});
  };

  const handleReset = async () => {
    setConfirmReset(false);
    setStatusMsg(null);
    await onResetDesign();
    setStatusMsg({type: 'ok', text: 'Diseño restaurado a los valores originales.'});
  };

  const scrimPct = Math.round(prefs.scrimOpacity * 100);
  const contrastPass = panelContrast.headingRatio >= 4.5 && panelContrast.bodyRatio >= 4.5;

  return (
    <div className="space-y-4">
      <input
        ref={fileInputRef}
        type="file"
        accept="image/*"
        className="sr-only"
        aria-label="Subir imagen de fondo"
        onChange={(e) => void handleFileChange(e)}
      />

      {/* Vista previa instantánea con tarjeta de vidrio y lectura WCAG AA */}
      <section aria-label="Vista previa del diseño" className="bc-glass-panel overflow-hidden p-4 sm:p-5">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Sparkles className="h-4 w-4 shrink-0" style={{color: 'var(--accent-text)'}} aria-hidden="true" />
            <h2 className="text-sm font-bold sm:text-base" style={{color: 'var(--text-primary)'}}>
              Vista previa al instante
            </h2>
          </div>
          <span
            className="font-code rounded-full border px-2.5 py-1 text-xs font-bold tabular-nums"
            style={{
              backgroundColor: contrastPass ? 'var(--success-bg)' : 'var(--warning-bg)',
              borderColor: contrastPass ? 'var(--success-text)' : 'var(--warning-text)',
              color: contrastPass ? 'var(--success-text)' : 'var(--warning-text)',
            }}
          >
            {contrastPass ? 'AA ✓' : 'Revisar'} {panelContrast.bodyRatio}:1
          </span>
        </div>

        <div
          className="relative overflow-hidden rounded-[16px] border p-4 sm:p-5"
          style={{borderColor: 'var(--bc-glass-border)'}}
        >
          {/* Capa de fondo simulando el resultado real */}
          <div aria-hidden="true" className="absolute inset-0 overflow-hidden bg-[#050A1A]">
            {(prefs.bgType === 'cosmos' || (prefs.bgType === 'image' && !customBgUrl)) && (
              <img
                src="/cosmos.webp"
                alt=""
                className="cosmos-fixed-img"
              />
            )}
            {prefs.bgType === 'image' && customBgUrl && (
              <img
                src={customBgUrl}
                alt=""
                className="cosmos-fixed-img"
              />
            )}
            {prefs.bgType === 'solid' && (
              <div
                className="cosmos-fixed-surface"
                style={{backgroundColor: prefs.bgSolidColor}}
              />
            )}
            {prefs.bgType === 'gradient' && (
              <div
                className="cosmos-fixed-surface"
                style={{backgroundImage: getGradientCss(prefs.bgGradientId)}}
              />
            )}
            <div className="cosmos-fixed-scrim" />
          </div>

          <div
            className="relative z-10 mx-auto flex max-w-xl flex-col gap-3 rounded-[16px] border p-4"
            style={{
              backgroundColor: 'var(--bc-glass-bg)',
              borderColor: 'var(--bc-glass-border)',
              backdropFilter: 'blur(var(--bc-glass-blur))',
              WebkitBackdropFilter: 'blur(var(--bc-glass-blur))',
              color: 'var(--text-primary)',
            }}
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="min-w-0">
                <p className="text-base font-bold leading-tight sm:text-lg" style={{color: 'var(--text-primary)'}}>
                  Blue Codet
                </p>
                <p className="text-xs sm:text-sm" style={{color: 'var(--text-secondary)'}}>
                  {activeFont.label} · {textScale}% · Oscuridad {scrimPct}%
                </p>
              </div>
              {onToggleTheme && (
                <button
                  type="button"
                  onClick={onToggleTheme}
                  className="bc-choice-btn shrink-0 px-3"
                  style={{width: 'auto', height: 'auto'}}
                  aria-label={`Cambiar a tema ${theme === 'dark' ? 'claro' : 'oscuro'}`}
                >
                  {theme === 'dark' ? (
                    <Sun className="h-4 w-4 shrink-0" aria-hidden="true" />
                  ) : (
                    <Moon className="h-4 w-4 shrink-0" aria-hidden="true" />
                  )}
                  <span>{theme === 'dark' ? 'Ver claro' : 'Ver oscuro'}</span>
                </button>
              )}
            </div>

            <div className="bc-grid-2">
              <div
                className="flex min-h-[44px] items-center justify-center gap-2 rounded-[12px] border-2 px-3 text-xs font-semibold sm:text-sm"
                style={{
                  backgroundColor: 'var(--bc-active-bg)',
                  borderColor: 'var(--bc-active-border)',
                  color: theme === 'dark' ? '#FFFFFF' : 'var(--accent-text)',
                }}
              >
                <Check className="h-4 w-4 shrink-0" aria-hidden="true" />
                <span>Estado activo</span>
              </div>
              <div
                className="flex min-h-[44px] items-center justify-center rounded-[12px] px-3 text-xs font-semibold sm:text-sm"
                style={{
                  backgroundColor: 'var(--accent)',
                  color: 'var(--accent-fg, #FFFFFF)',
                }}
              >
                Botón principal
              </div>
            </div>
          </div>
        </div>

        <p className="mt-3 text-xs leading-relaxed" style={{color: 'var(--text-secondary)'}}>
          Todos los cambios se guardan al instante en este dispositivo y funcionan sin internet.
          Contraste sobre fondo blanco puro: título <strong className="font-code">{panelContrast.headingRatio}:1</strong>,
          cuerpo <strong className="font-code">{panelContrast.bodyRatio}:1</strong>.
        </p>

        {statusMsg && (
          <p
            role={statusMsg.type === 'error' ? 'alert' : 'status'}
            className="mt-3 rounded-[12px] border px-3 py-2 text-xs font-semibold sm:text-sm"
            style={{
              backgroundColor: statusMsg.type === 'ok' ? 'var(--success-bg)' : 'var(--danger-bg)',
              borderColor: statusMsg.type === 'ok' ? 'var(--success-text)' : 'var(--danger-text)',
              color: statusMsg.type === 'ok' ? 'var(--success-text)' : 'var(--danger-text)',
            }}
          >
            {statusMsg.text}
          </p>
        )}
      </section>

      {/* Fondo */}
      <section aria-label="Tipo de fondo" className="bc-glass-panel space-y-4 p-4 sm:p-5">
        <div className="flex items-center justify-between gap-2">
          <p className="bc-section-label">Fondo</p>
          <span className="font-code text-xs" style={{color: 'var(--text-secondary)'}}>
            Máx. 1600 px · WebP
          </span>
        </div>

        <div className="bc-grid-2">
          {BG_OPTIONS.map((opt) => {
            const active = prefs.bgType === opt.id;
            return (
              <button
                key={opt.id}
                type="button"
                aria-pressed={active}
                onClick={() => handleSelectBgType(opt.id)}
                className={`bc-choice-btn ${active ? 'bc-choice-btn--active' : ''}`}
              >
                {active && <Check className="h-4 w-4 shrink-0" aria-hidden="true" />}
                {opt.id === 'image' && !active && (
                  <ImagePlus className="h-4 w-4 shrink-0" aria-hidden="true" />
                )}
                <span>{opt.label}</span>
              </button>
            );
          })}
        </div>

        {prefs.bgType === 'solid' && (
          <div className="space-y-3 border-t pt-3" style={{borderColor: 'var(--bc-glass-border)'}}>
            <div className="bc-grid-2 sm:grid-cols-3">
              {SOLID_BG_PRESETS.map((preset) => {
                const active = prefs.bgSolidColor.toUpperCase() === preset.hex.toUpperCase();
                return (
                  <button
                    key={preset.id}
                    type="button"
                    aria-pressed={active}
                    onClick={() => onUpdatePrefs({bgSolidColor: preset.hex})}
                    className={`bc-choice-btn bc-choice-btn--left ${active ? 'bc-choice-btn--active' : ''}`}
                  >
                    <span
                      aria-hidden="true"
                      className="h-5 w-5 shrink-0 rounded-md border"
                      style={{
                        backgroundColor: preset.hex,
                        borderColor: 'var(--border-strong)',
                      }}
                    />
                    <span className="min-w-0 flex-1 truncate text-xs sm:text-sm">
                      {active ? `✓ ${preset.label}` : preset.label}
                    </span>
                  </button>
                );
              })}
            </div>
            <label className="flex min-h-[44px] cursor-pointer items-center justify-between gap-3 rounded-[12px] border px-3"
              style={{
                backgroundColor: 'var(--bc-glass-bg-subtle)',
                borderColor: 'var(--bc-glass-border)',
              }}
            >
              <span className="text-xs font-semibold sm:text-sm" style={{color: 'var(--text-primary)'}}>
                Color personalizado
              </span>
              <span className="flex items-center gap-2">
                <span className="font-code text-xs font-bold" style={{color: 'var(--text-secondary)'}}>
                  {prefs.bgSolidColor}
                </span>
                <input
                  type="color"
                  value={prefs.bgSolidColor}
                  onChange={(e) => onUpdatePrefs({bgSolidColor: e.target.value.toUpperCase()})}
                  aria-label="Elegir color sólido de fondo"
                  className="h-8 w-10 cursor-pointer rounded border-0 bg-transparent p-0"
                />
              </span>
            </label>
          </div>
        )}

        {prefs.bgType === 'gradient' && (
          <div className="bc-grid-2 border-t pt-3 sm:grid-cols-3" style={{borderColor: 'var(--bc-glass-border)'}}>
            {DESIGN_GRADIENTS.map((grad) => {
              const active = prefs.bgGradientId === grad.id;
              return (
                <button
                  key={grad.id}
                  type="button"
                  aria-pressed={active}
                  onClick={() => onUpdatePrefs({bgGradientId: grad.id})}
                  className={`bc-choice-btn bc-choice-btn--left ${active ? 'bc-choice-btn--active' : ''}`}
                >
                  <span
                    aria-hidden="true"
                    className="h-6 w-6 shrink-0 rounded-md border"
                    style={{
                      backgroundImage: grad.css,
                      borderColor: 'rgba(255,255,255,0.28)',
                    }}
                  />
                  <span className="min-w-0 flex-1 truncate text-xs sm:text-sm">
                    {active ? `✓ ${grad.label}` : grad.label}
                  </span>
                </button>
              );
            })}
          </div>
        )}

        {prefs.bgType === 'image' && (
          <div className="space-y-3 border-t pt-3" style={{borderColor: 'var(--bc-glass-border)'}}>
            {prefs.customImageMeta && customBgUrl && (
              <p className="text-xs" style={{color: 'var(--text-secondary)'}}>
                Guardada en IndexedDB:{' '}
                <strong className="font-code" style={{color: 'var(--text-primary)'}}>
                  {prefs.customImageMeta.width}×{prefs.customImageMeta.height} px ·{' '}
                  {formatBytesCompact(prefs.customImageMeta.bytes)}
                </strong>
              </p>
            )}
            <div className="bc-grid-2">
              <button
                type="button"
                disabled={uploading}
                onClick={() => fileInputRef.current?.click()}
                className="bc-choice-btn"
              >
                <ImagePlus className="h-4 w-4 shrink-0" aria-hidden="true" />
                <span>{uploading ? 'Optimizando…' : customBgUrl ? 'Cambiar imagen' : 'Elegir imagen'}</span>
              </button>
              <button
                type="button"
                disabled={!customBgUrl || uploading}
                onClick={() => {
                  setStatusMsg(null);
                  void onRemoveImage().then(() => {
                    setStatusMsg({type: 'ok', text: 'Imagen eliminada. Volviste a Cosmos.'});
                  });
                }}
                className="bc-choice-btn disabled:opacity-45"
              >
                <Trash2 className="h-4 w-4 shrink-0" aria-hidden="true" />
                <span>Quitar imagen</span>
              </button>
            </div>
          </div>
        )}

        {/* Controles de oscuridad y desenfoque */}
        <div className="grid gap-4 border-t pt-4 sm:grid-cols-2" style={{borderColor: 'var(--bc-glass-border)'}}>
          <label className="flex min-h-[44px] flex-col gap-2 text-xs font-semibold sm:text-sm" style={{color: 'var(--text-primary)'}}>
            <span className="flex items-center justify-between gap-2">
              <span>Oscuridad del fondo</span>
              <span className="font-code tabular-nums" style={{color: 'var(--accent-text)'}}>
                {scrimPct}%
              </span>
            </span>
            <input
              type="range"
              min={25}
              max={85}
              step={1}
              value={scrimPct}
              onChange={(e) => onUpdatePrefs({scrimOpacity: Number(e.target.value) / 100})}
              aria-label="Oscuridad del fondo"
              className="h-8 w-full cursor-pointer"
              style={{accentColor: 'var(--accent)'}}
            />
          </label>

          <label className="flex min-h-[44px] flex-col gap-2 text-xs font-semibold sm:text-sm" style={{color: 'var(--text-primary)'}}>
            <span className="flex items-center justify-between gap-2">
              <span>Desenfoque del fondo</span>
              <span className="font-code tabular-nums" style={{color: 'var(--accent-text)'}}>
                {prefs.bgBlur} px
              </span>
            </span>
            <input
              type="range"
              min={0}
              max={24}
              step={1}
              value={prefs.bgBlur}
              onChange={(e) => onUpdatePrefs({bgBlur: Number(e.target.value)})}
              aria-label="Desenfoque del fondo"
              className="h-8 w-full cursor-pointer"
              style={{accentColor: 'var(--accent)'}}
            />
          </label>
        </div>
      </section>

      {/* Color principal: 6 muestras + selector libre */}
      <section aria-label="Color principal" className="bc-glass-panel space-y-4 p-4 sm:p-5">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Palette className="h-4 w-4 shrink-0" style={{color: 'var(--accent-text)'}} aria-hidden="true" />
            <p className="bc-section-label">Color principal</p>
          </div>
          <span className="font-code text-xs" style={{color: 'var(--text-secondary)'}}>
            Botón {accentTokens.buttonContrast}:1 · Texto {accentTokens.textContrast}:1
          </span>
        </div>

        <div className="bc-grid-2 sm:grid-cols-3">
          {ACCENT_SWATCHES.map((sw) => {
            const active = prefs.accentColor.toUpperCase() === sw.hex.toUpperCase();
            return (
              <button
                key={sw.id}
                type="button"
                aria-pressed={active}
                onClick={() => onUpdatePrefs({accentColor: sw.hex})}
                className={`bc-choice-btn bc-choice-btn--left ${active ? 'bc-choice-btn--active' : ''}`}
              >
                <span
                  aria-hidden="true"
                  className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full border border-white/30"
                  style={{backgroundColor: sw.hex}}
                >
                  {active && <Check className="h-3.5 w-3.5 text-white" aria-hidden="true" />}
                </span>
                <span className="min-w-0 flex-1 truncate">{sw.label}</span>
              </button>
            );
          })}
        </div>

        <label
          className="flex min-h-[44px] cursor-pointer items-center justify-between gap-3 rounded-[12px] border px-3"
          style={{
            backgroundColor: 'var(--bc-glass-bg-subtle)',
            borderColor: 'var(--bc-glass-border)',
          }}
        >
          <span className="text-xs font-semibold sm:text-sm" style={{color: 'var(--text-primary)'}}>
            Selector libre de color
          </span>
          <span className="flex items-center gap-2">
            <span className="font-code text-xs font-bold" style={{color: 'var(--text-secondary)'}}>
              {prefs.accentColor}
            </span>
            <input
              type="color"
              value={prefs.accentColor}
              onChange={(e) => onUpdatePrefs({accentColor: e.target.value.toUpperCase()})}
              aria-label="Selector libre de color principal"
              className="h-8 w-10 cursor-pointer rounded border-0 bg-transparent p-0"
            />
          </span>
        </label>
      </section>

      {/* Tipografía: 4 fuentes locales + tamaño de letra */}
      <section aria-label="Tipografía y tamaño de letra" className="bc-glass-panel space-y-4 p-4 sm:p-5">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Type className="h-4 w-4 shrink-0" style={{color: 'var(--accent-text)'}} aria-hidden="true" />
            <p className="bc-section-label">Tipografía local (sin CDN)</p>
          </div>
          <span className="text-xs" style={{color: 'var(--text-secondary)'}}>
            1 activa a la vez
          </span>
        </div>

        <div className="bc-grid-2">
          {DESIGN_FONTS.map((font) => {
            const active = prefs.fontId === font.id;
            return (
              <button
                key={font.id}
                type="button"
                aria-pressed={active}
                onClick={() => onUpdatePrefs({fontId: font.id})}
                className={`bc-choice-btn bc-choice-btn--left min-h-[60px] flex-col items-start gap-0.5 ${
                  active ? 'bc-choice-btn--active' : ''
                }`}
              >
                <span className="flex w-full items-center justify-between gap-2">
                  <span
                    className="truncate text-sm font-bold"
                    style={{fontFamily: font.cssStack}}
                  >
                    Aa · {font.label}
                  </span>
                  {active && <Check className="h-4 w-4 shrink-0" aria-hidden="true" />}
                </span>
                <span className="text-xs font-normal" style={{color: 'var(--text-secondary)'}}>
                  {font.note}
                </span>
              </button>
            );
          })}
        </div>

        {onChangeTextScale && onResetTextScale && (
          <div
            className="flex flex-wrap items-center justify-between gap-3 border-t pt-4"
            style={{borderColor: 'var(--bc-glass-border)'}}
          >
            <div className="min-w-0">
              <p className="text-xs font-bold sm:text-sm" style={{color: 'var(--text-primary)'}}>
                Tamaño de letra
              </p>
              <p className="text-xs" style={{color: 'var(--text-secondary)'}}>
                Sincronizado con el Panel rápido (85% – 150%).
              </p>
            </div>
            <div
              role="group"
              aria-label="Control de tamaño de letra"
              className="flex min-h-[48px] items-center overflow-hidden rounded-[12px] border"
              style={{
                backgroundColor: 'var(--bc-glass-bg-subtle)',
                borderColor: 'var(--bc-glass-border)',
              }}
            >
              <button
                type="button"
                onClick={() => onChangeTextScale(-1)}
                disabled={!canShrink}
                aria-label="Reducir tamaño de letra"
                className="flex min-h-[48px] min-w-[48px] items-center justify-center transition-opacity disabled:opacity-40"
                style={{color: 'var(--text-primary)'}}
              >
                <ZoomOut className="h-4 w-4" aria-hidden="true" />
              </button>
              <button
                type="button"
                onClick={onResetTextScale}
                aria-label={`Tamaño actual ${textScale} por ciento. Pulsa para volver a 100%`}
                className="font-code flex min-h-[48px] min-w-[64px] items-center justify-center border-x px-3 text-xs font-bold tabular-nums"
                style={{
                  borderColor: 'var(--bc-glass-border)',
                  color: textScale === 100 ? 'var(--text-primary)' : 'var(--accent-text)',
                }}
              >
                {textScale}%
              </button>
              <button
                type="button"
                onClick={() => onChangeTextScale(1)}
                disabled={!canGrow}
                aria-label="Aumentar tamaño de letra"
                className="flex min-h-[48px] min-w-[48px] items-center justify-center transition-opacity disabled:opacity-40"
                style={{color: 'var(--text-primary)'}}
              >
                <ZoomIn className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>
          </div>
        )}
      </section>

      {/* Densidad de interfaz */}
      {onChangeDensity && (
        <section aria-label="Densidad de interfaz" className="bc-glass-panel space-y-3 p-4 sm:p-5">
          <p className="bc-section-label">Densidad del sistema</p>
          <div className="bc-grid-2">
            {([
              {id: 'comfortable', label: 'Cómoda'},
              {id: 'compact', label: 'Compacta'},
            ] as const).map((opt) => {
              const active = density === opt.id;
              return (
                <button
                  key={opt.id}
                  type="button"
                  aria-pressed={active}
                  onClick={() => onChangeDensity(opt.id)}
                  className={`bc-choice-btn ${active ? 'bc-choice-btn--active' : ''}`}
                >
                  {active && <Check className="h-4 w-4 shrink-0" aria-hidden="true" />}
                  <span>{opt.label}</span>
                </button>
              );
            })}
          </div>
        </section>
      )}

      {/* Única acción principal de la vista con confirmación en 2 pasos */}
      <div className="bc-glass-panel space-y-3 p-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <p className="min-w-0 text-xs sm:text-sm" style={{color: 'var(--text-secondary)'}}>
            {isDefault
              ? 'Estás usando el diseño original de Blue Codet.'
              : 'Tienes ajustes personalizados guardados en este equipo.'}
          </p>
          {!confirmReset && (
            <button
              type="button"
              onClick={() => setConfirmReset(true)}
              disabled={isDefault}
              className="btn-primary flex min-h-[48px] shrink-0 items-center justify-center gap-2 px-4 text-sm font-semibold disabled:opacity-45"
            >
              <RotateCcw className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span>Restaurar diseño</span>
            </button>
          )}
        </div>

        {confirmReset && (
          <div
            role="alertdialog"
            aria-label="Confirmar restauración de diseño"
            className="space-y-2.5 rounded-[12px] border p-3"
            style={{
              backgroundColor: 'var(--warning-bg)',
              borderColor: 'var(--warning-text)',
              color: 'var(--warning-text)',
            }}
          >
            <p className="text-xs font-semibold sm:text-sm">
              ¿Restaurar colores, fuente, tamaño de texto y quitar la imagen de fondo guardada?
            </p>
            <div className="bc-grid-2">
              <button
                type="button"
                onClick={() => setConfirmReset(false)}
                className="bc-choice-btn"
              >
                Cancelar
              </button>
              <button
                type="button"
                onClick={() => void handleReset()}
                className="bc-choice-btn"
                style={{
                  backgroundColor: 'var(--danger-bg)',
                  borderColor: 'var(--danger-text)',
                  color: 'var(--danger-text)',
                }}
              >
                Confirmar restauración
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
