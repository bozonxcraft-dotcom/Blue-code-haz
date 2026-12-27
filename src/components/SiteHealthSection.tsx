import React, {useEffect, useState} from 'react';
import {
  Activity,
  CheckCircle2,
  Database,
  GlobeLock,
  Info,
  RefreshCw,
  ShieldCheck,
  WifiOff,
} from 'lucide-react';
import {formatBytes} from '../lib/storage';
import {
  createInitialVitals,
  observeWebVitals,
  rateVital,
  readInfraSecurityStatus,
  readNavigationAndResources,
  type InfraSecurityStatus,
  type VitalRating,
  type WebVitalsSnapshot,
} from '../lib/webVitals';

function ratingStyle(rating: VitalRating): {bg: string; fg: string; label: string} {
  if (rating === 'good') {
    return {bg: 'var(--success-bg)', fg: 'var(--success-text)', label: 'Bueno'};
  }
  if (rating === 'needs-improvement') {
    return {bg: 'var(--warning-bg)', fg: 'var(--warning-text)', label: 'Mejorable'};
  }
  if (rating === 'poor') {
    return {bg: 'var(--danger-bg)', fg: 'var(--danger-text)', label: 'Alto'};
  }
  return {bg: 'var(--bg-subtle)', fg: 'var(--text-muted)', label: 'Sin medir aún'};
}

export const SiteHealthSection: React.FC = () => {
  const [vitals, setVitals] = useState<WebVitalsSnapshot>(() => createInitialVitals());
  const [infra, setInfra] = useState<InfraSecurityStatus | null>(null);
  const [refreshTick, setRefreshTick] = useState(0);

  useEffect(() => {
    return observeWebVitals((patch) => {
      setVitals((prev) => ({...prev, ...patch}));
    });
  }, []);

  useEffect(() => {
    let active = true;
    const navStats = readNavigationAndResources();
    setVitals((prev) => ({...prev, ...navStats}));
    void readInfraSecurityStatus(navStats.externalRequests).then((status) => {
      if (active) setInfra(status);
    });
    return () => {
      active = false;
    };
  }, [refreshTick]);

  const lcpRating = rateVital('lcp', vitals.lcpMs);
  const inpRating = rateVital('inp', vitals.inpMs);
  const clsRating = rateVital('cls', vitals.cls);

  const checks = [
    {
      id: 'https',
      label: 'Contexto seguro (HTTPS o localhost)',
      detail: infra?.secureContext
        ? 'Activo: permite PWA, portapapeles y APIs seguras.'
        : 'No seguro: publica con HTTPS para instalar la PWA.',
      ok: Boolean(infra?.secureContext),
      Icon: GlobeLock,
    },
    {
      id: 'offline',
      label: 'Perfil OFFLINE (cero peticiones externas)',
      detail: infra?.offlineProfileClean
        ? `0 llamadas externas en ${vitals.resourceCount} recursos medidos.`
        : `Detectadas ${vitals.externalRequests} peticiones a otros orígenes.`,
      ok: Boolean(infra?.offlineProfileClean),
      Icon: WifiOff,
    },
    {
      id: 'sw',
      label: 'Service Worker (modo sin internet)',
      detail: infra?.serviceWorkerActive
        ? 'Activo y controlando la página desde caché local.'
        : 'Inactivo en esta vista (normal en modo desarrollo; se activa en producción).',
      ok: Boolean(infra?.serviceWorkerActive),
      Icon: ShieldCheck,
    },
    {
      id: 'persist',
      label: 'Almacenamiento persistente',
      detail:
        infra?.storagePersisted === true
          ? 'Concedido: el navegador protege tus datos locales.'
          : infra?.storagePersisted === false
            ? 'No garantizado por este navegador: exporta respaldo JSON con frecuencia.'
            : 'No soportado o pendiente de consulta.',
      ok: infra?.storagePersisted === true,
      Icon: Database,
    },
  ];

  const vitalCards = [
    {
      id: 'lcp',
      name: 'LCP (carga principal)',
      target: 'Meta: ≤ 2.5 s',
      value: vitals.lcpMs === null ? '—' : `${(vitals.lcpMs / 1000).toFixed(2)} s`,
      rating: lcpRating,
    },
    {
      id: 'inp',
      name: 'INP (respuesta al toque)',
      target: 'Meta: ≤ 200 ms',
      value: vitals.inpMs === null ? '—' : `${vitals.inpMs} ms`,
      rating: inpRating,
    },
    {
      id: 'cls',
      name: 'CLS (estabilidad visual)',
      target: 'Meta: ≤ 0.1',
      value: vitals.cls === null ? '—' : vitals.cls.toFixed(3),
      rating: clsRating,
    },
  ];

  return (
    <section
      aria-label="Salud de Blue Codet: infraestructura, seguridad y Core Web Vitals"
      className="calm-surface rounded-3xl p-5 sm:p-7"
    >
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="flex items-center gap-2 text-lg font-bold sm:text-xl" style={{color: 'var(--text-primary)'}}>
            <Activity className="h-5 w-5 shrink-0" style={{color: 'var(--accent-text)'}} aria-hidden="true" />
            Salud de esta página (Guía v7.5)
          </h2>
          <p className="mt-0.5 text-xs sm:text-sm" style={{color: 'var(--text-secondary)'}}>
            Métricas reales medidas en tu navegador, sin enviar datos afuera.
          </p>
        </div>

        <button
          type="button"
          onClick={() => setRefreshTick((t) => t + 1)}
          className="flex min-h-[40px] items-center gap-1.5 rounded-xl border px-3.5 text-xs font-semibold whitespace-nowrap sm:text-sm"
          style={{
            backgroundColor: 'var(--bg-surface)',
            borderColor: 'var(--border-hairline)',
            color: 'var(--text-primary)',
          }}
        >
          <RefreshCw className="h-4 w-4 shrink-0" aria-hidden="true" />
          Volver a medir
        </button>
      </div>

      {/* Core Web Vitals reales */}
      <div className="mt-5 grid grid-cols-1 gap-3 sm:grid-cols-3">
        {vitalCards.map((card) => {
          const st = ratingStyle(card.rating);
          return (
            <article
              key={card.id}
              className="rounded-2xl border p-4"
              style={{
                backgroundColor: 'var(--bg-subtle)',
                borderColor: 'var(--border-hairline)',
              }}
            >
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-semibold" style={{color: 'var(--text-secondary)'}}>
                  {card.name}
                </span>
                <span
                  className="rounded-lg px-2 py-0.5 text-[11px] font-bold"
                  style={{backgroundColor: st.bg, color: st.fg}}
                >
                  {st.label}
                </span>
              </div>
              <p className="font-code mt-2 text-2xl font-bold" style={{color: 'var(--text-primary)'}}>
                {card.value}
              </p>
              <p className="mt-0.5 text-[11px]" style={{color: 'var(--text-muted)'}}>
                {card.target}
              </p>
            </article>
          );
        })}
      </div>

      {/* Resumen de carga técnica */}
      <div
        className="mt-4 flex flex-wrap items-center gap-x-5 gap-y-2 rounded-2xl px-4 py-3 text-xs"
        style={{backgroundColor: 'var(--bg-code)', color: 'var(--text-secondary)'}}
      >
        <span>
          TTFB: <strong className="font-code" style={{color: 'var(--text-primary)'}}>{vitals.ttfbMs !== null ? `${vitals.ttfbMs} ms` : '—'}</strong>
        </span>
        <span>
          FCP: <strong className="font-code" style={{color: 'var(--text-primary)'}}>{vitals.fcpMs !== null ? `${vitals.fcpMs} ms` : '—'}</strong>
        </span>
        <span>
          Transferido: <strong className="font-code" style={{color: 'var(--text-primary)'}}>{vitals.transferredBytes > 0 ? formatBytes(vitals.transferredBytes) : 'Caché / local'}</strong>
        </span>
        <span>
          Recursos: <strong className="font-code" style={{color: 'var(--text-primary)'}}>{vitals.resourceCount}</strong>
        </span>
        {infra?.saveDataEnabled && (
          <span className="font-semibold" style={{color: 'var(--accent-text)'}}>
            Ahorro de datos activo
          </span>
        )}
      </div>

      {/* Chequeos de infraestructura y seguridad en el cliente */}
      <ul className="mt-4 grid grid-cols-1 gap-3 md:grid-cols-2">
        {checks.map(({id, label, detail, ok, Icon}) => (
          <li
            key={id}
            className="flex items-start gap-3 rounded-2xl border p-4"
            style={{
              backgroundColor: 'var(--bg-canvas)',
              borderColor: 'var(--border-hairline)',
            }}
          >
            <div
              className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl"
              style={{
                backgroundColor: ok ? 'var(--success-bg)' : 'var(--warning-bg)',
                color: ok ? 'var(--success-text)' : 'var(--warning-text)',
              }}
            >
              {ok ? <CheckCircle2 className="h-4.5 w-4.5" aria-hidden="true" /> : <Icon className="h-4.5 w-4.5" aria-hidden="true" />}
            </div>
            <div className="min-w-0 flex-1">
              <p className="text-sm font-bold" style={{color: 'var(--text-primary)'}}>
                {label}
              </p>
              <p className="mt-0.5 text-xs leading-relaxed" style={{color: 'var(--text-secondary)'}}>
                {detail}
              </p>
            </div>
          </li>
        ))}
      </ul>

      <p className="mt-4 flex items-start gap-2 text-[11px] leading-relaxed" style={{color: 'var(--text-muted)'}}>
        <Info className="mt-0.5 h-3.5 w-3.5 shrink-0" aria-hidden="true" />
        <span>
          Las cabeceras HTTP (HSTS, CSP, COOP, CORP, caché de 1 año en{' '}
          <code className="font-code">/assets/*</code>) y el endpoint{' '}
          <code className="font-code">/health.json</code> actúan cuando publicas en Netlify o
          Cloudflare Pages. Si no tocas la pantalla aún, INP aparece como «Sin medir aún».
        </span>
      </p>
    </section>
  );
};
