/**
 * Medición local y real de Core Web Vitals y salud de infraestructura/seguridad
 * según la Guía v7.5 (§6.3 PERF1–PERF3, §9.3 OFF1/OFF5/OFF8, §13.2).
 * Cero librerías externas y cero envíos por red.
 */

export type VitalRating = 'good' | 'needs-improvement' | 'poor' | 'pending';

export interface WebVitalsSnapshot {
  lcpMs: number | null;
  inpMs: number | null;
  cls: number | null;
  fcpMs: number | null;
  ttfbMs: number | null;
  externalRequests: number;
  resourceCount: number;
  transferredBytes: number;
}

export interface InfraSecurityStatus {
  secureContext: boolean;
  serviceWorkerActive: boolean;
  storagePersisted: boolean | null;
  online: boolean;
  offlineProfileClean: boolean;
  saveDataEnabled: boolean;
}

export function createInitialVitals(): WebVitalsSnapshot {
  return {
    lcpMs: null,
    inpMs: null,
    cls: null,
    fcpMs: null,
    ttfbMs: null,
    externalRequests: 0,
    resourceCount: 0,
    transferredBytes: 0,
  };
}

export function rateVital(metric: 'lcp' | 'inp' | 'cls', value: number | null): VitalRating {
  if (value === null || !Number.isFinite(value)) return 'pending';
  if (metric === 'lcp') {
    if (value <= 2500) return 'good';
    if (value <= 4000) return 'needs-improvement';
    return 'poor';
  }
  if (metric === 'inp') {
    if (value <= 200) return 'good';
    if (value <= 500) return 'needs-improvement';
    return 'poor';
  }
  if (value <= 0.1) return 'good';
  if (value <= 0.25) return 'needs-improvement';
  return 'poor';
}

export function readNavigationAndResources(): Pick<
  WebVitalsSnapshot,
  'ttfbMs' | 'fcpMs' | 'externalRequests' | 'resourceCount' | 'transferredBytes'
> {
  if (typeof performance === 'undefined') {
    return {ttfbMs: null, fcpMs: null, externalRequests: 0, resourceCount: 0, transferredBytes: 0};
  }

  let ttfbMs: number | null = null;
  const navEntries = performance.getEntriesByType('navigation') as PerformanceNavigationTiming[];
  if (navEntries.length > 0) {
    const nav = navEntries[0];
    ttfbMs = Math.max(0, Math.round(nav.responseStart - nav.requestStart));
  }

  let fcpMs: number | null = null;
  const paintEntries = performance.getEntriesByType('paint');
  const fcp = paintEntries.find((p) => p.name === 'first-contentful-paint');
  if (fcp) {
    fcpMs = Math.round(fcp.startTime);
  }

  const resources = performance.getEntriesByType('resource') as PerformanceResourceTiming[];
  const origin = window.location.origin;
  let externalRequests = 0;
  let transferredBytes = 0;

  for (const res of resources) {
    if (res.transferSize && Number.isFinite(res.transferSize)) {
      transferredBytes += res.transferSize;
    }
    try {
      const parsed = new URL(res.name);
      if (
        (parsed.protocol === 'http:' || parsed.protocol === 'https:') &&
        parsed.origin !== origin
      ) {
        externalRequests += 1;
      }
    } catch {
      // Ignorar URLs relativas o esquemas internos no parseables.
    }
  }

  return {
    ttfbMs,
    fcpMs,
    externalRequests,
    resourceCount: resources.length,
    transferredBytes,
  };
}

export function observeWebVitals(onUpdate: (patch: Partial<WebVitalsSnapshot>) => void): () => void {
  if (typeof PerformanceObserver === 'undefined') {
    onUpdate(readNavigationAndResources());
    return () => {};
  }

  const observers: PerformanceObserver[] = [];
  let clsTotal = 0;
  let maxInp = 0;

  onUpdate(readNavigationAndResources());

  const supported = PerformanceObserver.supportedEntryTypes ?? [];

  const attach = (type: string, handler: (list: PerformanceObserverEntryList) => void) => {
    if (!supported.includes(type)) return;
    try {
      const observer = new PerformanceObserver(handler);
      observer.observe({type, buffered: true} as PerformanceObserverInit);
      observers.push(observer);
    } catch {
      // Navegador no soporta esta métrica con buffered: true.
    }
  };

  attach('largest-contentful-paint', (list) => {
    const entries = list.getEntries();
    const last = entries[entries.length - 1];
    if (last) onUpdate({lcpMs: Math.round(last.startTime)});
  });

  attach('paint', (list) => {
    const fcp = list.getEntries().find((e) => e.name === 'first-contentful-paint');
    if (fcp) onUpdate({fcpMs: Math.round(fcp.startTime)});
  });

  attach('layout-shift', (list) => {
    for (const entry of list.getEntries()) {
      const shift = entry as PerformanceEntry & {value?: number; hadRecentInput?: boolean};
      if (!shift.hadRecentInput && typeof shift.value === 'number') {
        clsTotal += shift.value;
      }
    }
    onUpdate({cls: Math.round(clsTotal * 1000) / 1000});
  });

  attach('event', (list) => {
    for (const entry of list.getEntries()) {
      const ev = entry as PerformanceEntry & {interactionId?: number};
      if (ev.interactionId && ev.duration > maxInp) {
        maxInp = ev.duration;
        onUpdate({inpMs: Math.round(maxInp)});
      }
    }
  });

  return () => {
    for (const obs of observers) obs.disconnect();
  };
}

export async function readInfraSecurityStatus(
  externalRequests: number,
): Promise<InfraSecurityStatus> {
  let storagePersisted: boolean | null = null;
  try {
    if (navigator.storage && typeof navigator.storage.persisted === 'function') {
      storagePersisted = await navigator.storage.persisted();
    }
  } catch {
    storagePersisted = null;
  }

  const navWithConn = navigator as Navigator & {connection?: {saveData?: boolean}};

  return {
    secureContext: Boolean(window.isSecureContext),
    serviceWorkerActive: Boolean('serviceWorker' in navigator && navigator.serviceWorker.controller),
    storagePersisted,
    online: typeof navigator.onLine === 'boolean' ? navigator.onLine : true,
    offlineProfileClean: externalRequests === 0,
    saveDataEnabled: Boolean(navWithConn.connection?.saveData),
  };
}
