/**
 * Cálculo real de métricas de rendimiento a partir de archivos abiertos localmente.
 * Sin datos inventados ni librerías externas.
 */
import {getLocalItem, setLocalItem} from './localDb';
import type {VirtualFileEntry} from './myFiles';

export type ChartViewMode = 'donut' | 'bar' | '3d';

export type AssetCategoryKey = 'html' | 'css' | 'js' | 'images' | 'fonts' | 'other';

export interface AssetCategoryMetric {
  key: AssetCategoryKey;
  label: string;
  bytes: number;
  count: number;
  percent: number;
  color: string;
}

export interface ProjectMetrics {
  totalBytes: number;
  totalFiles: number;
  categories: AssetCategoryMetric[];
  loadTime4gSec: number;
  loadTime3gSec: number;
  loadTimeWifiSec: number;
}

const CHART_PREF_KEY = 'bluecodet:perf-chart';

const IMAGE_EXTS = new Set(['.png', '.jpg', '.jpeg', '.webp', '.gif', '.svg', '.avif', '.ico', '.bmp']);
const FONT_EXTS = new Set(['.woff2', '.woff', '.ttf', '.otf', '.eot']);
const JS_EXTS = new Set(['.js', '.mjs', '.cjs', '.ts', '.tsx', '.jsx']);
const HTML_EXTS = new Set(['.html', '.htm']);
const CSS_EXTS = new Set(['.css']);

const CATEGORY_META: ReadonlyArray<{
  key: AssetCategoryKey;
  label: string;
  color: string;
}> = [
  {key: 'html', label: 'HTML', color: '#1E5FC9'},
  {key: 'css', label: 'CSS', color: '#0EA5E9'},
  {key: 'js', label: 'JS', color: '#F59E0B'},
  {key: 'images', label: 'Imágenes', color: '#10B981'},
  {key: 'fonts', label: 'Fuentes', color: '#8B5CF6'},
  {key: 'other', label: 'Otros', color: '#64748B'},
];

export function categorizeExtension(ext: string): AssetCategoryKey {
  const e = ext.toLowerCase();
  if (HTML_EXTS.has(e)) return 'html';
  if (CSS_EXTS.has(e)) return 'css';
  if (JS_EXTS.has(e)) return 'js';
  if (IMAGE_EXTS.has(e)) return 'images';
  if (FONT_EXTS.has(e)) return 'fonts';
  return 'other';
}

export function calculateProjectMetrics(entries: VirtualFileEntry[]): ProjectMetrics {
  const buckets: Record<AssetCategoryKey, {bytes: number; count: number}> = {
    html: {bytes: 0, count: 0},
    css: {bytes: 0, count: 0},
    js: {bytes: 0, count: 0},
    images: {bytes: 0, count: 0},
    fonts: {bytes: 0, count: 0},
    other: {bytes: 0, count: 0},
  };

  let totalBytes = 0;
  for (const entry of entries) {
    const key = categorizeExtension(entry.extension);
    buckets[key].bytes += entry.size;
    buckets[key].count += 1;
    totalBytes += entry.size;
  }

  const categories: AssetCategoryMetric[] = CATEGORY_META.map((meta) => {
    const b = buckets[meta.key];
    return {
      key: meta.key,
      label: meta.label,
      bytes: b.bytes,
      count: b.count,
      percent: totalBytes > 0 ? Math.round((b.bytes / totalBytes) * 1000) / 10 : 0,
      color: meta.color,
    };
  });

  // Estimación transparente por ancho de banda (bytes * 8 bits / bps + latencia base)
  const bits = totalBytes * 8;
  const estimate = (bps: number, latencySec: number) =>
    totalBytes === 0 ? 0 : Math.round((bits / bps + latencySec) * 100) / 100;

  return {
    totalBytes,
    totalFiles: entries.length,
    categories,
    loadTimeWifiSec: estimate(30_000_000, 0.05), // ~30 Mbps
    loadTime4gSec: estimate(10_000_000, 0.08),   // ~10 Mbps
    loadTime3gSec: estimate(1_500_000, 0.25),    // ~1.5 Mbps
  };
}

export function formatLoadSeconds(seconds: number): string {
  if (seconds <= 0) return '0 s';
  if (seconds < 1) return `${Math.round(seconds * 1000)} ms`;
  return `${seconds.toFixed(seconds < 10 ? 2 : 1)} s`;
}

export function formatShortDate(epochMs?: number): string {
  if (!epochMs || !Number.isFinite(epochMs)) return 'Sin fecha';
  try {
    return new Intl.DateTimeFormat('es-CO', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
    }).format(new Date(epochMs));
  } catch {
    return 'Sin fecha';
  }
}

export function loadChartViewPref(): ChartViewMode {
  try {
    const raw = getLocalItem(CHART_PREF_KEY);
    return raw === 'bar' || raw === '3d' ? raw : 'donut';
  } catch {
    return 'donut';
  }
}

export function saveChartViewPref(mode: ChartViewMode): void {
  try {
    setLocalItem(CHART_PREF_KEY, mode);
  } catch {
    // Ignore storage write errors
  }
}
