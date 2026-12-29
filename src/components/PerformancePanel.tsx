import React, {lazy, Suspense, useMemo, useState} from 'react';
import {
  BarChart3,
  Box,
  Clock,
  FolderOpen,
  HardDrive,
  PieChart,
  ShieldAlert,
  ShieldCheck,
} from 'lucide-react';
import type {VirtualFileEntry} from '../lib/myFiles';
import {
  calculateProjectMetrics,
  formatLoadSeconds,
  loadChartViewPref,
  saveChartViewPref,
  type ChartViewMode,
} from '../lib/performanceMetrics';
import {
  estimateLocalStorageUsage,
  formatBytes,
  type DoctorScanRecord,
} from '../lib/storage';
import {SiteHealthSection} from './SiteHealthSection';

const Graficador3D = lazy(() =>
  import('./Graficador3D').then((m) => ({default: m.Graficador3D})),
);

interface PerformancePanelProps {
  entries: VirtualFileEntry[];
  sourceLabel: string;
  latestDoctorScan: DoctorScanRecord | null;
  onOpenExplorer: () => void;
  onOpenDoctor: () => void;
}

export const PerformancePanel: React.FC<PerformancePanelProps> = ({
  entries,
  sourceLabel,
  latestDoctorScan,
  onOpenExplorer,
  onOpenDoctor,
}) => {
  const [chartMode, setChartMode] = useState<ChartViewMode>(() => loadChartViewPref());

  const metrics = useMemo(() => calculateProjectMetrics(entries), [entries]);
  const storageInfo = useMemo(() => estimateLocalStorageUsage(), [entries, latestDoctorScan]);

  const activeCategories = useMemo(
    () => metrics.categories.filter((c) => c.bytes > 0),
    [metrics.categories],
  );

  const handleSetChartMode = (mode: ChartViewMode) => {
    setChartMode(mode);
    saveChartViewPref(mode);
  };

  // SVG Donut geometry
  const radius = 64;
  const strokeWidth = 24;
  const circumference = 2 * Math.PI * radius;

  const donutSegments = useMemo(() => {
    if (metrics.totalBytes <= 0) return [];
    let offset = 0;
    return activeCategories.map((cat) => {
      const fraction = cat.bytes / metrics.totalBytes;
      const dash = fraction * circumference;
      const seg = {
        ...cat,
        dashArray: `${dash} ${circumference - dash}`,
        dashOffset: -offset,
      };
      offset += dash;
      return seg;
    });
  }, [activeCategories, circumference, metrics.totalBytes]);

  const maxCategoryBytes = useMemo(
    () => Math.max(1, ...metrics.categories.map((c) => c.bytes)),
    [metrics.categories],
  );

  const doctorBadgeColor = !latestDoctorScan
    ? {bg: 'var(--bg-subtle)', fg: 'var(--text-secondary)', label: 'Sin revisiones aún'}
    : latestDoctorScan.light === 'red'
      ? {bg: 'var(--danger-bg)', fg: 'var(--danger-text)', label: 'Rojo · Atención'}
      : latestDoctorScan.light === 'yellow'
        ? {bg: 'var(--warning-bg)', fg: 'var(--warning-text)', label: 'Amarillo · Ojo'}
        : {bg: 'var(--success-bg)', fg: 'var(--success-text)', label: 'Verde · Seguro'};

  return (
    <div className="mt-6 space-y-6">
      {/* Tarjetas de datos reales */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {/* Peso total */}
        <article className="calm-surface rounded-3xl p-5">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-semibold" style={{color: 'var(--text-muted)'}}>
              Peso total del proyecto
            </span>
            <FolderOpen className="h-4 w-4 shrink-0" style={{color: 'var(--accent-text)'}} aria-hidden="true" />
          </div>
          <p className="font-code mt-2 text-2xl font-bold" style={{color: 'var(--text-primary)'}}>
            {formatBytes(metrics.totalBytes)}
          </p>
          <p className="mt-1 text-xs" style={{color: 'var(--text-secondary)'}}>
            {metrics.totalFiles > 0
              ? `${metrics.totalFiles} ${metrics.totalFiles === 1 ? 'archivo' : 'archivos'} en ${sourceLabel || 'tu selección'}`
              : 'Abre una carpeta o .zip para medir.'}
          </p>
        </article>

        {/* Tiempo de carga estimado */}
        <article className="calm-surface rounded-3xl p-5">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-semibold" style={{color: 'var(--text-muted)'}}>
              Carga estimada (4G)
            </span>
            <Clock className="h-4 w-4 shrink-0" style={{color: 'var(--accent-text)'}} aria-hidden="true" />
          </div>
          <p className="font-code mt-2 text-2xl font-bold" style={{color: 'var(--text-primary)'}}>
            {formatLoadSeconds(metrics.loadTime4gSec)}
          </p>
          <p className="mt-1 text-xs" style={{color: 'var(--text-secondary)'}}>
            {metrics.totalBytes > 0
              ? `Wi-Fi: ${formatLoadSeconds(metrics.loadTimeWifiSec)} · 3G: ${formatLoadSeconds(metrics.loadTime3gSec)}`
              : 'Calculado sobre archivos reales abiertos.'}
          </p>
        </article>

        {/* Espacio guardado local */}
        <article className="calm-surface rounded-3xl p-5">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-semibold" style={{color: 'var(--text-muted)'}}>
              Espacio en {storageInfo.engine === 'indexedDB' ? 'IndexedDB' : 'localStorage'}
            </span>
            <HardDrive className="h-4 w-4 shrink-0" style={{color: 'var(--accent-text)'}} aria-hidden="true" />
          </div>
          <p className="font-code mt-2 text-2xl font-bold" style={{color: 'var(--text-primary)'}}>
            {formatBytes(storageInfo.usedBytes)}
          </p>
          <div
            className="mt-2 h-2 w-full overflow-hidden rounded-full"
            role="progressbar"
            aria-label={`Porcentaje usado en ${storageInfo.engine === 'indexedDB' ? 'IndexedDB' : 'localStorage'}`}
            aria-valuenow={storageInfo.percent}
            aria-valuemin={0}
            aria-valuemax={100}
            style={{backgroundColor: 'var(--border-hairline)'}}
          >
            <div
              className="h-full rounded-full"
              style={{
                width: `${Math.max(2, storageInfo.percent)}%`,
                backgroundColor:
                  storageInfo.percent >= 80 ? 'var(--danger-text)' : 'var(--accent)',
              }}
            />
          </div>
          <p className="mt-1 text-xs" style={{color: 'var(--text-secondary)'}}>
            {storageInfo.percent}% de ~{Math.round(storageInfo.quotaBytes / (1024 * 1024))} MB de referencia
          </p>
        </article>

        {/* Errores pendientes del Doctor */}
        <article className="calm-surface rounded-3xl p-5">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-semibold" style={{color: 'var(--text-muted)'}}>
              Errores del Doctor
            </span>
            {latestDoctorScan && latestDoctorScan.totalIssues > 0 ? (
              <ShieldAlert className="h-4 w-4 shrink-0" style={{color: doctorBadgeColor.fg}} aria-hidden="true" />
            ) : (
              <ShieldCheck className="h-4 w-4 shrink-0" style={{color: doctorBadgeColor.fg}} aria-hidden="true" />
            )}
          </div>
          <p className="font-code mt-2 text-2xl font-bold" style={{color: 'var(--text-primary)'}}>
            {latestDoctorScan ? latestDoctorScan.totalIssues : '—'}
          </p>
          <div className="mt-1 flex items-center justify-between gap-2">
            <span
              className="text-xs font-semibold"
              style={{color: doctorBadgeColor.fg}}
            >
              {doctorBadgeColor.label}
            </span>
            <button
              type="button"
              onClick={onOpenDoctor}
              className="text-xs font-semibold underline whitespace-nowrap"
              style={{color: 'var(--accent-text)'}}
            >
              Abrir Doctor
            </button>
          </div>
        </article>
      </div>

      {/* Gráfica intercambiable Circular / Barra */}
      <section aria-label="Peso por tipo de archivo" className="calm-surface rounded-3xl p-5 sm:p-7">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-lg font-bold sm:text-xl" style={{color: 'var(--text-primary)'}}>
              {chartMode === '3d' ? 'Graficador 3D' : 'Peso por tipo de archivo'}
            </h2>
            <p className="mt-0.5 text-xs sm:text-sm" style={{color: 'var(--text-secondary)'}}>
              {chartMode === '3d'
                ? 'Modelos 3D integrados y archivos .obj locales en Canvas 2D sin internet ni APIs.'
                : 'Datos reales de HTML, CSS, JS, imágenes, fuentes y otros archivos abiertos.'}
            </p>
          </div>

          <div
            role="group"
            aria-label="Cambiar tipo de gráfica"
            className="flex items-center gap-1 rounded-2xl p-1"
            style={{backgroundColor: 'var(--bg-subtle)'}}
          >
            <button
              type="button"
              onClick={() => handleSetChartMode('donut')}
              aria-pressed={chartMode === 'donut'}
              className="flex min-h-[40px] items-center gap-1.5 rounded-xl px-3.5 text-xs font-semibold whitespace-nowrap transition-colors sm:text-sm"
              style={{
                backgroundColor: chartMode === 'donut' ? 'var(--bg-surface)' : 'transparent',
                color: chartMode === 'donut' ? 'var(--accent-text)' : 'var(--text-secondary)',
              }}
            >
              <PieChart className="h-4 w-4 shrink-0" aria-hidden="true" />
              Circular
            </button>
            <button
              type="button"
              onClick={() => handleSetChartMode('bar')}
              aria-pressed={chartMode === 'bar'}
              className="flex min-h-[40px] items-center gap-1.5 rounded-xl px-3.5 text-xs font-semibold whitespace-nowrap transition-colors sm:text-sm"
              style={{
                backgroundColor: chartMode === 'bar' ? 'var(--bg-surface)' : 'transparent',
                color: chartMode === 'bar' ? 'var(--accent-text)' : 'var(--text-secondary)',
              }}
            >
              <BarChart3 className="h-4 w-4 shrink-0" aria-hidden="true" />
              Barra
            </button>
            <button
              type="button"
              onClick={() => handleSetChartMode('3d')}
              aria-pressed={chartMode === '3d'}
              className="flex min-h-[40px] items-center gap-1.5 rounded-xl px-3.5 text-xs font-semibold whitespace-nowrap transition-colors sm:text-sm"
              style={{
                backgroundColor: chartMode === '3d' ? 'var(--bg-surface)' : 'transparent',
                color: chartMode === '3d' ? 'var(--accent-text)' : 'var(--text-secondary)',
              }}
            >
              <Box className="h-4 w-4 shrink-0" aria-hidden="true" />
              Graficar
            </button>
          </div>
        </div>

        {chartMode === '3d' ? (
          <Suspense
            fallback={
              <div
                className="mt-6 rounded-2xl border p-8 text-center text-sm"
                style={{
                  backgroundColor: 'var(--bg-subtle)',
                  borderColor: 'var(--border-hairline)',
                  color: 'var(--text-secondary)',
                }}
              >
                Cargando Graficador 3D...
              </div>
            }
          >
            <Graficador3D entries={entries} />
          </Suspense>
        ) : metrics.totalBytes === 0 ? (
          <div
            className="mt-6 rounded-2xl border p-8 text-center"
            style={{
              backgroundColor: 'var(--bg-subtle)',
              borderColor: 'var(--border-hairline)',
            }}
          >
            <p className="text-sm font-semibold" style={{color: 'var(--text-primary)'}}>
              Aún no hay archivos abiertos para graficar.
            </p>
            <p className="mt-1 text-xs sm:text-sm" style={{color: 'var(--text-secondary)'}}>
              Abre una carpeta, archivos sueltos o un .zip para ver las medidas reales (no inventadas).
            </p>
            <button
              type="button"
              onClick={onOpenExplorer}
              className="mt-4 inline-flex min-h-[44px] items-center gap-2 rounded-xl px-4 text-sm font-semibold text-white"
              style={{backgroundColor: 'var(--accent)'}}
            >
              <FolderOpen className="h-4 w-4 shrink-0" aria-hidden="true" />
              Ir al Explorador
            </button>
          </div>
        ) : chartMode === 'donut' ? (
          <div className="mt-6 grid grid-cols-1 items-center gap-6 md:grid-cols-[240px_1fr]">
            <div className="mx-auto flex flex-col items-center">
              <svg
                width="196"
                height="196"
                viewBox="0 0 180 180"
                role="img"
                aria-label={`Gráfica circular de peso por tipo. Total ${formatBytes(metrics.totalBytes)}`}
              >
                <circle
                  cx="90"
                  cy="90"
                  r={radius}
                  fill="none"
                  stroke="var(--border-hairline)"
                  strokeWidth={strokeWidth}
                />
                <g transform="rotate(-90 90 90)">
                  {donutSegments.map((seg) => (
                    <circle
                      key={seg.key}
                      cx="90"
                      cy="90"
                      r={radius}
                      fill="none"
                      stroke={seg.color}
                      strokeWidth={strokeWidth}
                      strokeDasharray={seg.dashArray}
                      strokeDashoffset={seg.dashOffset}
                      className="calm-transition transition-[stroke-dasharray,stroke-dashoffset] duration-300"
                    >
                      <title>
                        {seg.label}: {formatBytes(seg.bytes)} ({seg.percent}%)
                      </title>
                    </circle>
                  ))}
                </g>
                <text
                  x="90"
                  y="86"
                  textAnchor="middle"
                  className="font-code text-sm font-bold"
                  fill="var(--text-primary)"
                >
                  {formatBytes(metrics.totalBytes)}
                </text>
                <text
                  x="90"
                  y="105"
                  textAnchor="middle"
                  className="text-[11px]"
                  fill="var(--text-muted)"
                >
                  {metrics.totalFiles} archivos
                </text>
              </svg>
            </div>

            <ul className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
              {metrics.categories.map((cat) => (
                <li
                  key={cat.key}
                  className="flex items-center justify-between gap-3 rounded-2xl px-4 py-3"
                  style={{backgroundColor: 'var(--bg-subtle)'}}
                >
                  <div className="flex min-w-0 items-center gap-2.5">
                    <span
                      className="h-3.5 w-3.5 shrink-0 rounded-full"
                      style={{backgroundColor: cat.color}}
                      aria-hidden="true"
                    />
                    <div className="min-w-0">
                      <p className="truncate text-sm font-bold" style={{color: 'var(--text-primary)'}}>
                        {cat.label}
                      </p>
                      <p className="text-[11px]" style={{color: 'var(--text-muted)'}}>
                        {cat.count} {cat.count === 1 ? 'archivo' : 'archivos'}
                      </p>
                    </div>
                  </div>
                  <div className="text-right">
                    <p className="font-code text-sm font-bold" style={{color: 'var(--text-primary)'}}>
                      {formatBytes(cat.bytes)}
                    </p>
                    <p className="font-code text-[11px]" style={{color: 'var(--accent-text)'}}>
                      {cat.percent}%
                    </p>
                  </div>
                </li>
              ))}
            </ul>
          </div>
        ) : (
          <div className="mt-6 space-y-3.5" role="img" aria-label={`Gráfica de barras de peso por tipo. Total ${formatBytes(metrics.totalBytes)}`}>
            {metrics.categories.map((cat) => {
              const barPct = cat.bytes > 0 ? Math.max(2, (cat.bytes / maxCategoryBytes) * 100) : 0;
              return (
                <div key={cat.key} className="space-y-1.5">
                  <div className="flex flex-wrap items-baseline justify-between gap-2 text-xs sm:text-sm">
                    <span className="flex items-center gap-2 font-bold" style={{color: 'var(--text-primary)'}}>
                      <span
                        className="h-3 w-3 shrink-0 rounded-sm"
                        style={{backgroundColor: cat.color}}
                        aria-hidden="true"
                      />
                      {cat.label}
                      <span className="text-xs font-normal" style={{color: 'var(--text-muted)'}}>
                        ({cat.count})
                      </span>
                    </span>
                    <span className="font-code font-semibold" style={{color: 'var(--text-primary)'}}>
                      {formatBytes(cat.bytes)}{' '}
                      <span style={{color: 'var(--accent-text)'}}>· {cat.percent}%</span>
                    </span>
                  </div>
                  <div
                    className="h-3.5 w-full overflow-hidden rounded-full"
                    style={{backgroundColor: 'var(--bg-subtle)'}}
                  >
                    <div
                      className="calm-transition h-full rounded-full transition-[width] duration-300"
                      style={{
                        width: `${barPct}%`,
                        backgroundColor: cat.color,
                      }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>

      <SiteHealthSection />
    </div>
  );
};
