import React, {lazy, Suspense, useDeferredValue, useEffect, useMemo, useRef, useState} from 'react';
import {
  AlertCircle,
  Check,
  Copy,
  Download,
  Keyboard,
  Laptop,
  Monitor,
  RefreshCw,
  ShieldAlert,
  Smartphone,
  Terminal,
  Trash2,
  Tv,
  Upload,
  Usb,
  Waves,
} from 'lucide-react';
import type {AdaptiveLevel} from '../lib/adaptive';
import {formatLimitMb, getTextLimits, readFileTextInChunks} from '../lib/chunkedText';
import {copyToClipboard} from '../lib/clipboard';
import {CONTROLADORES_TRANSPARENCY_NOTICE} from '../lib/driversPro';
import {
  buildCapsToCtrlScript,
  buildDiagnosticScript,
  buildFnKeysScript,
  buildKeydConfigSample,
  buildLayoutScript,
  buildSwapAltSuperScript,
  buildUsbIdsIndex,
  clearStoredUsbIds,
  fetchUsbIdsOnline,
  LINUX_LAYOUT_OPTIONS,
  OPTIONAL_REPOS,
  parseLsusbOutput,
  PLATFORM_GUIDES,
  readStoredUsbIdsAsync,
  readStoredUsbIdsSync,
  SAMPLE_LSUSB_OUTPUT,
  saveUsbIds,
  type DevicePlatformId,
  type GeneratedDriverScript,
  type LinuxKeyboardLayout,
  type UsbIdsMeta,
} from '../lib/drivers';
import {downloadTextFile, formatBytes} from '../lib/storage';

const HowItWorksPanel = lazy(() =>
  import('./HowItWorksPanel').then((m) => ({default: m.HowItWorksPanel})),
);

type DriverSubTab = 'identify' | 'linux' | 'devices' | 'how';

interface DriversPanelProps {
  level: AdaptiveLevel;
  hideNotice?: boolean;
}

const SUB_TABS: ReadonlyArray<{
  id: DriverSubTab;
  label: string;
  Icon: React.ComponentType<{className?: string}>;
}> = [
  {id: 'identify', label: 'Identificar', Icon: Usb},
  {id: 'linux', label: 'Reparar teclado (Linux)', Icon: Keyboard},
  {id: 'devices', label: 'Otros dispositivos', Icon: Monitor},
  {id: 'how', label: 'Cómo funciona', Icon: Waves},
];

const PLATFORM_ICONS: Record<DevicePlatformId, React.ComponentType<{className?: string}>> = {
  windows: Laptop,
  android: Smartphone,
  apple: Smartphone,
  smarttv: Tv,
};

const FOCUS_RING =
  'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent)]';

export const DriversPanel: React.FC<DriversPanelProps> = ({level, hideNotice = false}) => {
  const isBasic = level === 'basico';
  const isAdvanced = level === 'avanzado';

  const [subTab, setSubTab] = useState<DriverSubTab>('identify');
  const [rawDb, setRawDb] = useState<string>(() => readStoredUsbIdsSync().raw);
  const [dbMeta, setDbMeta] = useState<UsbIdsMeta>(() => readStoredUsbIdsSync().meta);
  const [dbNotice, setDbNotice] = useState<{type: 'ok' | 'warn' | 'error'; text: string} | null>(null);
  const [dbBusy, setDbBusy] = useState(false);

  const [lsusbInput, setLsusbInput] = useState('');
  const deferredLsusb = useDeferredValue(lsusbInput);
  const [isOnline, setIsOnline] = useState<boolean>(
    typeof navigator === 'undefined' ? false : navigator.onLine,
  );

  const [layout, setLayout] = useState<LinuxKeyboardLayout>('latam');
  const [selectedVid, setSelectedVid] = useState('046d');
  const [selectedPid, setSelectedPid] = useState('c52b');
  const [script, setScript] = useState<GeneratedDriverScript | null>(null);
  const [scriptError, setScriptError] = useState<string | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const [platformId, setPlatformId] = useState<DevicePlatformId>('windows');

  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const tabRefs = useRef<Array<HTMLButtonElement | null>>([]);
  const platformRefs = useRef<Array<HTMLButtonElement | null>>([]);

  // Escuchar cambios de conexión para habilitar/informar descarga opcional
  useEffect(() => {
    const onOnline = () => setIsOnline(true);
    const onOffline = () => setIsOnline(false);
    window.addEventListener('online', onOnline);
    window.addEventListener('offline', onOffline);
    return () => {
      window.removeEventListener('online', onOnline);
      window.removeEventListener('offline', onOffline);
    };
  }, []);

  // Cargar respaldo IndexedDB si la base completa no cupo en localStorage
  useEffect(() => {
    let active = true;
    const syncStored = readStoredUsbIdsSync();
    if (syncStored.meta.source === 'builtin') {
      void readStoredUsbIdsAsync().then((idbResult) => {
        if (active && idbResult) {
          setRawDb(idbResult.raw);
          setDbMeta(idbResult.meta);
        }
      });
    }
    return () => {
      active = false;
    };
  }, []);

  // Índice Map O(n) memoizado — búsquedas O(1) por cada equipo de lsusb
  const usbIndex = useMemo(() => buildUsbIdsIndex(rawDb), [rawDb]);
  const detectedDevices = useMemo(
    () => parseLsusbOutput(deferredLsusb, usbIndex),
    [deferredLsusb, usbIndex],
  );
  const isUpdatingList = lsusbInput !== deferredLsusb;

  const activePlatform = useMemo(
    () => PLATFORM_GUIDES.find((g) => g.id === platformId) ?? PLATFORM_GUIDES[0],
    [platformId],
  );

  const markCopied = (id: string) => {
    setCopiedId(id);
    window.setTimeout(() => setCopiedId((prev) => (prev === id ? null : prev)), 2000);
  };

  const handleCopy = async (text: string, id: string) => {
    const ok = await copyToClipboard(text);
    if (ok) markCopied(id);
  };

  const handleUpdateOnline = async () => {
    setDbNotice(null);
    if (!navigator.onLine) {
      setDbNotice({
        type: 'warn',
        text: 'Sin conexión a internet. Sigue usando la base integrada o carga un archivo usb.ids local.',
      });
      return;
    }

    setDbBusy(true);
    try {
      const downloaded = await fetchUsbIdsOnline();
      const saved = await saveUsbIds(downloaded, 'online');
      setRawDb(downloaded);
      setDbMeta(saved.meta);
      setDbNotice({
        type: 'ok',
        text:
          saved.storage === 'indexedDB'
            ? `Lista usb.ids guardada en IndexedDB (${saved.meta.vendorCount.toLocaleString('es-CO')} fabricantes) para usar sin internet.`
            : saved.storage === 'localStorage'
              ? `Lista usb.ids guardada en este navegador (${saved.meta.vendorCount.toLocaleString('es-CO')} fabricantes) para usar sin internet.`
              : `Lista usb.ids cargada en memoria (${saved.meta.vendorCount.toLocaleString('es-CO')} fabricantes), pero el navegador no permitió guardarla.`,
      });
    } catch {
      setDbNotice({
        type: 'warn',
        text: 'No se pudo descargar usb.ids ahora. Puedes cargar el archivo manualmente o seguir con la base integrada.',
      });
    } finally {
      setDbBusy(false);
    }
  };

  const handleUploadUsbIds = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;

    setDbNotice(null);
    setDbBusy(true);
    try {
      const textLimits = getTextLimits();
      const res = await readFileTextInChunks(file, {maxBytes: textLimits.auxMaxBytes});
      if (res.truncated) {
        throw new Error(
          `El archivo usb.ids supera el límite seguro de ${formatLimitMb(textLimits.auxMaxBytes)} (${textLimits.isMobile ? 'móvil' : 'escritorio'}).`,
        );
      }
      const content = res.text;
      const saved = await saveUsbIds(content, 'manual');
      setRawDb(content);
      setDbMeta(saved.meta);
      setDbNotice({
        type: 'ok',
        text: `Archivo "${file.name}" cargado (${saved.meta.vendorCount.toLocaleString('es-CO')} fabricantes) y listo sin conexión.`,
      });
    } catch (err) {
      setDbNotice({
        type: 'error',
        text: err instanceof Error ? err.message : 'No se pudo leer el archivo usb.ids.',
      });
    } finally {
      setDbBusy(false);
    }
  };

  const handleClearDb = async () => {
    await clearStoredUsbIds();
    const fallback = readStoredUsbIdsSync();
    setRawDb(fallback.raw);
    setDbMeta(fallback.meta);
    setDbNotice({
      type: 'ok',
      text: 'Base descargada eliminada. Volviste a la base integrada ligera.',
    });
  };

  const showScript = (next: GeneratedDriverScript) => {
    setScriptError(null);
    setScript(next);
  };

  const handleDeviceAction = (vid: string, pid: string, action: 'caps' | 'altsuper') => {
    setSelectedVid(vid);
    setSelectedPid(pid);
    try {
      showScript(
        action === 'caps' ? buildCapsToCtrlScript(vid, pid) : buildSwapAltSuperScript(vid, pid),
      );
      setSubTab('linux');
    } catch (err) {
      setScriptError(err instanceof Error ? err.message : 'VID/PID inválido.');
    }
  };

  const handleManualRemap = (action: 'caps' | 'altsuper') => {
    try {
      showScript(
        action === 'caps'
          ? buildCapsToCtrlScript(selectedVid.trim(), selectedPid.trim())
          : buildSwapAltSuperScript(selectedVid.trim(), selectedPid.trim()),
      );
    } catch (err) {
      setScriptError(err instanceof Error ? err.message : 'Revisa que VID y PID tengan 4 dígitos hexadecimales.');
    }
  };

  // Navegación con flechas para teclado y control remoto de Smart TV
  const handleTabKeyDown = (e: React.KeyboardEvent, idx: number) => {
    if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') {
      e.preventDefault();
      const dir = e.key === 'ArrowRight' ? 1 : -1;
      const nextIdx = (idx + dir + SUB_TABS.length) % SUB_TABS.length;
      setSubTab(SUB_TABS[nextIdx].id);
      tabRefs.current[nextIdx]?.focus();
    }
  };

  const handlePlatformKeyDown = (e: React.KeyboardEvent, idx: number) => {
    if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') {
      e.preventDefault();
      const dir = e.key === 'ArrowRight' ? 1 : -1;
      const nextIdx = (idx + dir + PLATFORM_GUIDES.length) % PLATFORM_GUIDES.length;
      setPlatformId(PLATFORM_GUIDES[nextIdx].id);
      platformRefs.current[nextIdx]?.focus();
    }
  };

  const sourceLabel =
    dbMeta.source === 'online'
      ? 'Base usb.ids descargada'
      : dbMeta.source === 'manual'
        ? 'Base usb.ids cargada a mano'
        : 'Base integrada sin conexión';

  return (
    <section className="calm-surface mt-6 rounded-3xl p-5 sm:p-7" aria-label="Controladores">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 className="text-lg font-bold sm:text-xl" style={{color: 'var(--text-primary)'}}>
            Controladores y periféricos
          </h2>
          {!isAdvanced && (
            <p className="mt-1 max-w-2xl text-sm leading-relaxed" style={{color: 'var(--text-secondary)'}}>
              {isBasic
                ? 'Te ayuda a reconocer teclados, ratones o mandos y a dejarlos listos en PC, portátil, celular, tablet o Smart TV, todo sin internet.'
                : 'Identifica equipos USB, genera scripts reversibles para Linux y consulta guías rápidas para otros dispositivos.'}
            </p>
          )}
        </div>
        <span
          className="rounded-xl border px-3 py-1.5 text-xs font-semibold"
          style={{
            backgroundColor: 'var(--bg-subtle)',
            borderColor: 'var(--border-hairline)',
            color: 'var(--text-secondary)',
          }}
        >
          {sourceLabel} · {dbMeta.vendorCount.toLocaleString('es-CO')} fabricantes
        </span>
      </div>

      {/* Aviso de transparencia v2 */}
      {!hideNotice && (
        <div
          role="note"
          className="mt-4 flex items-start gap-2.5 rounded-2xl border p-3.5 text-xs leading-relaxed sm:text-sm"
          style={{
            backgroundColor: 'var(--warning-bg)',
            borderColor: 'var(--border-hairline)',
            color: 'var(--warning-text)',
          }}
        >
          <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
          <p>
            <strong>Transparencia:</strong> {CONTROLADORES_TRANSPARENCY_NOTICE}
          </p>
        </div>
      )}

      {/* Pestañas internas manejables con teclado y control remoto de TV */}
      <div
        role="tablist"
        aria-label="Secciones de Controladores"
        className="mt-5 flex flex-wrap gap-2"
      >
        {SUB_TABS.map(({id, label, Icon}, idx) => {
          const active = subTab === id;
          return (
            <button
              key={id}
              ref={(el) => {
                tabRefs.current[idx] = el;
              }}
              type="button"
              role="tab"
              aria-selected={active}
              tabIndex={active ? 0 : -1}
              onClick={() => setSubTab(id)}
              onKeyDown={(e) => handleTabKeyDown(e, idx)}
              className={`flex min-h-[46px] items-center gap-2 rounded-xl border px-4 text-sm font-semibold whitespace-nowrap transition-colors ${FOCUS_RING}`}
              style={{
                backgroundColor: active ? 'var(--accent)' : 'var(--bg-canvas)',
                borderColor: active ? 'var(--accent)' : 'var(--border-hairline)',
                color: active ? '#FFFFFF' : 'var(--text-primary)',
              }}
            >
              <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
              {label}
            </button>
          );
        })}
      </div>

      {/* ---------- Pestaña 1: Identificar (lsusb + usb.ids) ---------- */}
      {subTab === 'identify' && (
        <div role="tabpanel" className="mt-5 space-y-5">
          {/* Controles de base usb.ids */}
          <div
            className="rounded-2xl border p-4"
            style={{
              backgroundColor: 'var(--bg-subtle)',
              borderColor: 'var(--border-hairline)',
            }}
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <p className="text-sm font-bold" style={{color: 'var(--text-primary)'}}>
                  Base de dispositivos usb.ids
                </p>
                <p className="text-xs" style={{color: 'var(--text-secondary)'}}>
                  {formatBytes(dbMeta.sizeBytes)} · {dbMeta.productCount.toLocaleString('es-CO')} modelos indexados
                  {dbMeta.updatedAt ? ` · Actualizada el ${new Date(dbMeta.updatedAt).toLocaleDateString('es-CO')}` : ''}
                </p>
              </div>
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() => void handleUpdateOnline()}
                  disabled={dbBusy}
                  className={`flex min-h-[44px] items-center gap-2 rounded-xl px-4 text-sm font-semibold text-white transition-opacity disabled:opacity-60 ${FOCUS_RING}`}
                  style={{backgroundColor: 'var(--accent)'}}
                >
                  <RefreshCw className={`h-4 w-4 shrink-0 ${dbBusy ? 'animate-spin' : ''}`} aria-hidden="true" />
                  {isOnline ? 'Actualizar base (opcional)' : 'Sin internet'}
                </button>
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  disabled={dbBusy}
                  className={`flex min-h-[44px] items-center gap-2 rounded-xl border px-4 text-sm font-semibold ${FOCUS_RING}`}
                  style={{
                    backgroundColor: 'var(--bg-surface)',
                    borderColor: 'var(--border-hairline)',
                    color: 'var(--text-primary)',
                  }}
                >
                  <Upload className="h-4 w-4 shrink-0" aria-hidden="true" />
                  Cargar usb.ids
                </button>
                <input
                  ref={fileInputRef}
                  type="file"
                  accept=".ids,.txt,text/plain"
                  onChange={handleUploadUsbIds}
                  className="hidden"
                  aria-label="Cargar archivo usb.ids local"
                />
                {dbMeta.source !== 'builtin' && (
                  <button
                    type="button"
                    onClick={() => void handleClearDb()}
                    className={`flex min-h-[44px] items-center gap-1.5 rounded-xl border px-3 text-xs font-semibold ${FOCUS_RING}`}
                    style={{
                      backgroundColor: 'var(--bg-surface)',
                      borderColor: 'var(--border-hairline)',
                      color: 'var(--danger-text)',
                    }}
                  >
                    <Trash2 className="h-4 w-4 shrink-0" aria-hidden="true" />
                    Borrar caché
                  </button>
                )}
              </div>
            </div>

            {dbNotice && (
              <p
                role="status"
                aria-live="polite"
                className="mt-3 rounded-xl px-3.5 py-2.5 text-xs font-medium"
                style={{
                  backgroundColor:
                    dbNotice.type === 'ok'
                      ? 'var(--success-bg)'
                      : dbNotice.type === 'warn'
                        ? 'var(--warning-bg)'
                        : 'var(--danger-bg)',
                  color:
                    dbNotice.type === 'ok'
                      ? 'var(--success-text)'
                      : dbNotice.type === 'warn'
                        ? 'var(--warning-text)'
                        : 'var(--danger-text)',
                }}
              >
                {dbNotice.text}
              </p>
            )}
          </div>

          {/* Entrada de lsusb */}
          <div>
            <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
              <label
                htmlFor="lsusb-input"
                className="text-sm font-semibold"
                style={{color: 'var(--text-primary)'}}
              >
                Pega aquí el resultado de <code className="font-code">lsusb</code>
              </label>
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() => setLsusbInput(SAMPLE_LSUSB_OUTPUT)}
                  className={`min-h-[38px] rounded-lg px-3 text-xs font-semibold ${FOCUS_RING}`}
                  style={{
                    backgroundColor: 'var(--accent-soft)',
                    color: 'var(--accent-text)',
                  }}
                >
                  Cargar ejemplo
                </button>
                <button
                  type="button"
                  onClick={() => {
                    showScript(buildDiagnosticScript());
                    setSubTab('linux');
                  }}
                  className={`flex min-h-[38px] items-center gap-1.5 rounded-lg border px-3 text-xs font-semibold ${FOCUS_RING}`}
                  style={{
                    backgroundColor: 'var(--bg-surface)',
                    borderColor: 'var(--border-hairline)',
                    color: 'var(--text-primary)',
                  }}
                >
                  <Terminal className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                  Script de diagnóstico
                </button>
              </div>
            </div>

            <textarea
              id="lsusb-input"
              value={lsusbInput}
              onChange={(e) => setLsusbInput(e.target.value)}
              rows={5}
              placeholder="Ej: Bus 001 Device 002: ID 046d:c52b Logitech, Inc. Unifying Receiver"
              className={`font-code w-full rounded-2xl border p-4 text-xs leading-relaxed sm:text-sm ${FOCUS_RING}`}
              style={{
                backgroundColor: 'var(--bg-code)',
                borderColor: 'var(--border-hairline)',
                color: 'var(--text-primary)',
              }}
            />
            {isUpdatingList && (
              <p className="mt-1 text-xs" style={{color: 'var(--text-muted)'}}>
                Analizando dispositivos...
              </p>
            )}
          </div>

          {/* Resultados */}
          <div className="space-y-3" aria-live="polite">
            {detectedDevices.length > 0 ? (
              detectedDevices.map((dev, idx) => (
                <article
                  key={`${dev.vid}-${dev.pid}-${idx}`}
                  className="flex flex-col justify-between gap-3 rounded-2xl border p-4 sm:flex-row sm:items-center"
                  style={{
                    backgroundColor: 'var(--bg-canvas)',
                    borderColor: 'var(--border-hairline)',
                  }}
                >
                  <div className="min-w-0">
                    <p className="text-sm font-bold sm:text-base" style={{color: 'var(--text-primary)'}}>
                      {dev.vendor || 'Fabricante desconocido'}
                    </p>
                    <p className="text-xs sm:text-sm" style={{color: 'var(--text-secondary)'}}>
                      {dev.model || dev.rawName || 'Modelo no registrado en la base actual'}
                    </p>
                    <p className="font-code mt-1 text-xs" style={{color: 'var(--text-muted)'}}>
                      ID {dev.vid}:{dev.pid}
                      {dev.bus && dev.device ? ` · Bus ${dev.bus} / Disp. ${dev.device}` : ''}
                      {!dev.fromDatabase ? ' · Prueba actualizar usb.ids' : ''}
                    </p>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    <button
                      type="button"
                      onClick={() => handleDeviceAction(dev.vid, dev.pid, 'caps')}
                      className={`min-h-[42px] rounded-xl px-3.5 text-xs font-semibold text-white whitespace-nowrap ${FOCUS_RING}`}
                      style={{backgroundColor: 'var(--accent)'}}
                    >
                      Bloq Mayús → Ctrl
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDeviceAction(dev.vid, dev.pid, 'altsuper')}
                      className={`min-h-[42px] rounded-xl border px-3.5 text-xs font-semibold whitespace-nowrap ${FOCUS_RING}`}
                      style={{
                        backgroundColor: 'var(--bg-surface)',
                        borderColor: 'var(--border-hairline)',
                        color: 'var(--text-primary)',
                      }}
                    >
                      Alt ↔ Super
                    </button>
                  </div>
                </article>
              ))
            ) : (
              lsusbInput.trim() && (
                <p
                  className="flex items-center gap-2 rounded-xl px-4 py-3 text-sm"
                  style={{backgroundColor: 'var(--bg-subtle)', color: 'var(--text-secondary)'}}
                >
                  <AlertCircle className="h-4 w-4 shrink-0" aria-hidden="true" />
                  No encontré líneas con formato <code className="font-code">ID xxxx:xxxx</code>. Revisa que copiaste la
                  salida de <code className="font-code">lsusb</code>.
                </p>
              )
            )}
          </div>
        </div>
      )}

      {/* ---------- Pestaña 2: Reparar teclado en Linux ---------- */}
      {subTab === 'linux' && (
        <div role="tabpanel" className="mt-5 space-y-5">
          <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
            {/* Distribución de teclado */}
            <div
              className="rounded-2xl border p-4"
              style={{
                backgroundColor: 'var(--bg-canvas)',
                borderColor: 'var(--border-hairline)',
              }}
            >
              <h3 className="text-sm font-bold sm:text-base" style={{color: 'var(--text-primary)'}}>
                1. Distribución del teclado
              </h3>
              <p className="mt-1 text-xs leading-relaxed" style={{color: 'var(--text-secondary)'}}>
                Corrige la posición de «ñ», «@» y tildes en X11 (incluye nota para Wayland y cambio permanente).
              </p>
              <label htmlFor="linux-layout-select" className="mt-3 block text-xs font-semibold" style={{color: 'var(--text-secondary)'}}>
                Elige tu distribución
              </label>
              <select
                id="linux-layout-select"
                value={layout}
                onChange={(e) => setLayout(e.target.value as LinuxKeyboardLayout)}
                className={`mt-1.5 min-h-[44px] w-full rounded-xl border px-3 text-sm ${FOCUS_RING}`}
                style={{
                  backgroundColor: 'var(--bg-surface)',
                  borderColor: 'var(--border-hairline)',
                  color: 'var(--text-primary)',
                }}
              >
                {LINUX_LAYOUT_OPTIONS.map((opt) => (
                  <option key={opt.code} value={opt.code}>
                    {opt.label}
                  </option>
                ))}
              </select>
              <button
                type="button"
                onClick={() => showScript(buildLayoutScript(layout))}
                className={`mt-3 min-h-[44px] w-full rounded-xl px-4 text-sm font-semibold text-white ${FOCUS_RING}`}
                style={{backgroundColor: 'var(--accent)'}}
              >
                Generar script de distribución
              </button>
            </div>

            {/* Teclas F1-F12 + diagnóstico */}
            <div
              className="flex flex-col justify-between rounded-2xl border p-4"
              style={{
                backgroundColor: 'var(--bg-canvas)',
                borderColor: 'var(--border-hairline)',
              }}
            >
              <div>
                <h3 className="text-sm font-bold sm:text-base" style={{color: 'var(--text-primary)'}}>
                  2. Teclas F1–F12 y diagnóstico
                </h3>
                <p className="mt-1 text-xs leading-relaxed" style={{color: 'var(--text-secondary)'}}>
                  Útil en teclados Apple y mecánicos compatibles con <code className="font-code">hid_apple</code>, o para leer información sin cambiar nada.
                </p>
              </div>
              <div className="mt-4 flex flex-col gap-2">
                <button
                  type="button"
                  onClick={() => showScript(buildFnKeysScript())}
                  className={`min-h-[44px] w-full rounded-xl px-4 text-sm font-semibold text-white ${FOCUS_RING}`}
                  style={{backgroundColor: 'var(--accent)'}}
                >
                  Arreglar teclas F1–F12
                </button>
                <button
                  type="button"
                  onClick={() => showScript(buildDiagnosticScript())}
                  className={`min-h-[44px] w-full rounded-xl border px-4 text-sm font-semibold ${FOCUS_RING}`}
                  style={{
                    backgroundColor: 'var(--bg-surface)',
                    borderColor: 'var(--border-hairline)',
                    color: 'var(--text-primary)',
                  }}
                >
                  Script de diagnóstico (solo lectura)
                </button>
              </div>
            </div>
          </div>

          {/* Reasignación por VID:PID + plantilla keyd */}
          <div
            className="rounded-2xl border p-4"
            style={{
              backgroundColor: 'var(--bg-canvas)',
              borderColor: 'var(--border-hairline)',
            }}
          >
            <h3 className="text-sm font-bold sm:text-base" style={{color: 'var(--text-primary)'}}>
              3. Reasignación de teclas por dispositivo (hwdb o keyd)
            </h3>
            <p className="mt-1 text-xs leading-relaxed" style={{color: 'var(--text-secondary)'}}>
              Escribe los 4 dígitos hexadecimales VID y PID de tu teclado (o elígelo directo desde la pestaña «Identificar»).
            </p>
            <div className="mt-3 grid grid-cols-2 gap-3 sm:max-w-sm">
              <div>
                <label htmlFor="vid-input" className="block text-xs font-semibold" style={{color: 'var(--text-secondary)'}}>
                  VID (4 hex)
                </label>
                <input
                  id="vid-input"
                  type="text"
                  maxLength={4}
                  value={selectedVid}
                  onChange={(e) => setSelectedVid(e.target.value.replace(/[^0-9a-fA-F]/g, '').slice(0, 4))}
                  className={`font-code mt-1 min-h-[44px] w-full rounded-xl border px-3 text-sm ${FOCUS_RING}`}
                  style={{
                    backgroundColor: 'var(--bg-surface)',
                    borderColor: 'var(--border-hairline)',
                    color: 'var(--text-primary)',
                  }}
                />
              </div>
              <div>
                <label htmlFor="pid-input" className="block text-xs font-semibold" style={{color: 'var(--text-secondary)'}}>
                  PID (4 hex)
                </label>
                <input
                  id="pid-input"
                  type="text"
                  maxLength={4}
                  value={selectedPid}
                  onChange={(e) => setSelectedPid(e.target.value.replace(/[^0-9a-fA-F]/g, '').slice(0, 4))}
                  className={`font-code mt-1 min-h-[44px] w-full rounded-xl border px-3 text-sm ${FOCUS_RING}`}
                  style={{
                    backgroundColor: 'var(--bg-surface)',
                    borderColor: 'var(--border-hairline)',
                    color: 'var(--text-primary)',
                  }}
                />
              </div>
            </div>

            {scriptError && (
              <p
                role="alert"
                className="mt-3 rounded-xl px-3.5 py-2 text-xs font-medium"
                style={{backgroundColor: 'var(--danger-bg)', color: 'var(--danger-text)'}}
              >
                {scriptError}
              </p>
            )}

            <div className="mt-3 flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => handleManualRemap('caps')}
                className={`min-h-[44px] rounded-xl px-4 text-sm font-semibold text-white ${FOCUS_RING}`}
                style={{backgroundColor: 'var(--accent)'}}
              >
                Bloq Mayús → Ctrl
              </button>
              <button
                type="button"
                onClick={() => handleManualRemap('altsuper')}
                className={`min-h-[44px] rounded-xl border px-4 text-sm font-semibold ${FOCUS_RING}`}
                style={{
                  backgroundColor: 'var(--bg-surface)',
                  borderColor: 'var(--border-hairline)',
                  color: 'var(--text-primary)',
                }}
              >
                Alt ↔ Super
              </button>
              <button
                type="button"
                onClick={() => showScript(buildKeydConfigSample())}
                className={`min-h-[44px] rounded-xl border px-4 text-sm font-semibold ${FOCUS_RING}`}
                style={{
                  backgroundColor: 'var(--bg-surface)',
                  borderColor: 'var(--border-hairline)',
                  color: 'var(--text-primary)',
                }}
              >
                Plantilla keyd (opcional)
              </button>
            </div>
          </div>

          {/* Visor de script generado */}
          {script && (
            <div
              className="rounded-2xl border p-4 sm:p-5"
              style={{
                backgroundColor: 'var(--bg-subtle)',
                borderColor: 'var(--accent)',
              }}
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h3 className="text-sm font-bold sm:text-base" style={{color: 'var(--text-primary)'}}>
                  {script.title}
                </h3>
                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={() => void handleCopy(script.code, script.id)}
                    className={`flex min-h-[40px] items-center gap-1.5 rounded-xl px-3.5 text-xs font-semibold ${FOCUS_RING}`}
                    style={{
                      backgroundColor: 'var(--accent-soft)',
                      color: 'var(--accent-text)',
                    }}
                  >
                    {copiedId === script.id ? (
                      <>
                        <Check className="h-4 w-4" aria-hidden="true" />
                        Copiado
                      </>
                    ) : (
                      <>
                        <Copy className="h-4 w-4" aria-hidden="true" />
                        Copiar
                      </>
                    )}
                  </button>
                  <button
                    type="button"
                    onClick={() => downloadTextFile(script.filename, script.code, 'text/x-sh')}
                    className={`flex min-h-[40px] items-center gap-1.5 rounded-xl px-3.5 text-xs font-semibold text-white ${FOCUS_RING}`}
                    style={{backgroundColor: 'var(--accent)'}}
                  >
                    <Download className="h-4 w-4" aria-hidden="true" />
                    Descargar
                  </button>
                </div>
              </div>

              <div className="mt-3 grid grid-cols-1 gap-2.5 text-xs leading-relaxed sm:grid-cols-2">
                <div
                  className="rounded-xl border p-3"
                  style={{backgroundColor: 'var(--bg-surface)', borderColor: 'var(--border-hairline)', color: 'var(--text-secondary)'}}
                >
                  <strong className="block" style={{color: 'var(--text-primary)'}}>
                    Qué hace
                  </strong>
                  {script.summary}
                </div>
                <div
                  className="rounded-xl border p-3"
                  style={{backgroundColor: 'var(--bg-surface)', borderColor: 'var(--border-hairline)', color: 'var(--text-secondary)'}}
                >
                  <strong className="block" style={{color: 'var(--text-primary)'}}>
                    Cómo deshacerlo
                  </strong>
                  {script.undo}
                </div>
              </div>

              <pre
                className="font-code mt-3 max-h-72 overflow-auto rounded-xl border p-3.5 text-xs leading-relaxed"
                style={{
                  backgroundColor: 'var(--bg-code)',
                  borderColor: 'var(--border-hairline)',
                  color: 'var(--text-primary)',
                }}
              >
                {script.code}
              </pre>
              <p className="mt-2 text-xs" style={{color: 'var(--text-muted)'}}>
                {script.safetyNote}
              </p>
            </div>
          )}
        </div>
      )}

      {/* ---------- Pestaña 3: Otros dispositivos (guías 100% offline) ---------- */}
      {subTab === 'devices' && (
        <div role="tabpanel" className="mt-5 space-y-5">
          <div
            role="tablist"
            aria-label="Seleccionar plataforma"
            className="grid grid-cols-2 gap-2 sm:grid-cols-4"
          >
            {PLATFORM_GUIDES.map((g, idx) => {
              const Icon = PLATFORM_ICONS[g.id];
              const active = g.id === platformId;
              return (
                <button
                  key={g.id}
                  ref={(el) => {
                    platformRefs.current[idx] = el;
                  }}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  tabIndex={active ? 0 : -1}
                  onClick={() => setPlatformId(g.id)}
                  onKeyDown={(e) => handlePlatformKeyDown(e, idx)}
                  className={`flex min-h-[54px] flex-col items-start justify-center rounded-2xl border px-3.5 py-2 text-left transition-colors ${FOCUS_RING}`}
                  style={{
                    backgroundColor: active ? 'var(--accent)' : 'var(--bg-canvas)',
                    borderColor: active ? 'var(--accent)' : 'var(--border-hairline)',
                    color: active ? '#FFFFFF' : 'var(--text-primary)',
                  }}
                >
                  <span className="flex items-center gap-1.5 text-sm font-bold">
                    <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
                    {g.label}
                  </span>
                  <span
                    className="text-[11px]"
                    style={{color: active ? 'rgba(255,255,255,0.88)' : 'var(--text-muted)'}}
                  >
                    {g.subtitle}
                  </span>
                </button>
              );
            })}
          </div>

          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            <article
              className="rounded-2xl border p-4"
              style={{backgroundColor: 'var(--bg-canvas)', borderColor: 'var(--border-hairline)'}}
            >
              <h3 className="text-sm font-bold" style={{color: 'var(--text-primary)'}}>
                Conexión USB / OTG / Bluetooth
              </h3>
              <ul className="mt-2.5 list-disc space-y-2 pl-4 text-xs leading-relaxed sm:text-sm" style={{color: 'var(--text-secondary)'}}>
                {activePlatform.connection.map((item, i) => (
                  <li key={i}>{item}</li>
                ))}
              </ul>
            </article>

            <article
              className="rounded-2xl border p-4"
              style={{backgroundColor: 'var(--bg-canvas)', borderColor: 'var(--border-hairline)'}}
            >
              <h3 className="text-sm font-bold" style={{color: 'var(--text-primary)'}}>
                Idioma y distribución del teclado
              </h3>
              <ul className="mt-2.5 list-disc space-y-2 pl-4 text-xs leading-relaxed sm:text-sm" style={{color: 'var(--text-secondary)'}}>
                {activePlatform.keyboardLanguage.map((item, i) => (
                  <li key={i}>{item}</li>
                ))}
              </ul>
            </article>

            <article
              className="rounded-2xl border p-4"
              style={{backgroundColor: 'var(--bg-canvas)', borderColor: 'var(--border-hairline)'}}
            >
              <h3 className="text-sm font-bold" style={{color: 'var(--text-primary)'}}>
                Actualizaciones y soluciones rápidas
              </h3>
              <ul className="mt-2.5 list-disc space-y-2 pl-4 text-xs leading-relaxed sm:text-sm" style={{color: 'var(--text-secondary)'}}>
                {activePlatform.updatesAndFixes.map((item, i) => (
                  <li key={i}>{item}</li>
                ))}
              </ul>
            </article>

            <article
              className="rounded-2xl border p-4"
              style={{backgroundColor: 'var(--warning-bg)', borderColor: 'var(--border-hairline)'}}
            >
              <h3 className="text-sm font-bold" style={{color: 'var(--warning-text)'}}>
                Límites reales de {activePlatform.label}
              </h3>
              <ul className="mt-2.5 list-disc space-y-2 pl-4 text-xs leading-relaxed sm:text-sm" style={{color: 'var(--warning-text)'}}>
                {activePlatform.limits.map((item, i) => (
                  <li key={i}>{item}</li>
                ))}
              </ul>
            </article>
          </div>

          <div
            className="rounded-2xl border p-4"
            style={{backgroundColor: 'var(--bg-subtle)', borderColor: 'var(--border-hairline)'}}
          >
            <h3 className="text-xs font-bold sm:text-sm" style={{color: 'var(--text-primary)'}}>
              Repositorios útiles de referencia (opcionales)
            </h3>
            <ul className="mt-2 space-y-1.5 text-xs leading-relaxed" style={{color: 'var(--text-secondary)'}}>
              {OPTIONAL_REPOS.map((repo) => (
                <li key={repo.name}>
                  <code className="font-code font-semibold" style={{color: 'var(--accent-text)'}}>
                    {repo.name}
                  </code>
                  : {repo.description}
                </li>
              ))}
            </ul>
          </div>
        </div>
      )}

      {/* ---------- Pestaña 4: Cómo funciona (animaciones offline + espectro EM + redes) ---------- */}
      {subTab === 'how' && (
        <div role="tabpanel">
          <Suspense
            fallback={
              <p className="mt-5 text-sm font-medium" style={{color: 'var(--text-secondary)'}}>
                Cargando animaciones…
              </p>
            }
          >
            <HowItWorksPanel />
          </Suspense>
        </div>
      )}
    </section>
  );
};
