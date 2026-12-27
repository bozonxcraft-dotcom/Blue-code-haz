import React, {useEffect, useMemo, useRef, useState} from 'react';
import {
  Check,
  Copy,
  Download,
  Gamepad2,
  ShieldAlert,
  Terminal,
  X,
} from 'lucide-react';
import type {AdaptiveLevel} from '../lib/adaptive';
import {copyToClipboard} from '../lib/clipboard';
import {
  buildPythonKeyboardDriver,
  CONTROLADORES_TRANSPARENCY_NOTICE,
  getOsFlowSteps,
  OPERATING_SYSTEMS,
  OS_NAMES,
  parseVidPid,
} from '../lib/driversPro';
import {downloadTextFile} from '../lib/storage';
import {DriversPanel} from './DriversPanel';

interface ControladoresProProps {
  level: AdaptiveLevel;
}

interface HidInputEventLike {
  data: DataView;
}

interface HidDeviceLike {
  productName?: string;
  opened: boolean;
  open: () => Promise<void>;
  close: () => Promise<void>;
  oninputreport: ((event: HidInputEventLike) => void) | null;
}

interface HidApiLike {
  requestDevice: (options: {filters: unknown[]}) => Promise<HidDeviceLike[]>;
}

const FOCUS_RING =
  'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent)]';

const FlowGraph: React.FC<{
  steps: ReadonlyArray<string>;
  activeIndex: number;
  onSelect: (index: number) => void;
}> = ({steps, activeIndex, onSelect}) => {
  const nodeRefs = useRef<Array<SVGGElement | null>>([]);
  const rowHeight = 68;
  const height = steps.length * rowHeight;

  const handleKeyDown = (e: React.KeyboardEvent, idx: number) => {
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      onSelect(idx);
    } else if (e.key === 'ArrowDown' || e.key === 'ArrowRight') {
      e.preventDefault();
      const next = (idx + 1) % steps.length;
      onSelect(next);
      nodeRefs.current[next]?.focus();
    } else if (e.key === 'ArrowUp' || e.key === 'ArrowLeft') {
      e.preventDefault();
      const prev = (idx - 1 + steps.length) % steps.length;
      onSelect(prev);
      nodeRefs.current[prev]?.focus();
    }
  };

  return (
    <svg
      viewBox={`0 0 320 ${height}`}
      className="h-auto w-full max-w-sm"
      role="group"
      aria-label="Recorrido interactivo de 5 pasos"
    >
      {steps.map((label, idx) => {
        const isDoneOrActive = idx <= activeIndex;
        const isCurrent = idx === activeIndex;
        const y = idx * rowHeight + 6;
        return (
          <g
            key={`${label}-${idx}`}
            ref={(el) => {
              nodeRefs.current[idx] = el;
            }}
            tabIndex={0}
            role="button"
            aria-pressed={isCurrent}
            aria-label={`Paso ${idx + 1}: ${label}`}
            onClick={() => onSelect(idx)}
            onKeyDown={(e) => handleKeyDown(e, idx)}
            className={`cursor-pointer ${FOCUS_RING}`}
          >
            {idx > 0 && (
              <line
                x1="160"
                y1={y - 18}
                x2="160"
                y2={y}
                stroke={isDoneOrActive ? 'var(--accent)' : 'var(--border-strong)'}
                strokeWidth="3"
              />
            )}
            <rect
              x="12"
              y={y}
              width="296"
              height="44"
              rx="12"
              fill={isDoneOrActive ? 'var(--accent)' : 'var(--bg-surface)'}
              stroke={isCurrent ? 'var(--text-primary)' : isDoneOrActive ? 'var(--accent)' : 'var(--border-strong)'}
              strokeWidth={isCurrent ? '2.5' : '1.5'}
            />
            <text
              x="160"
              y={y + 27}
              textAnchor="middle"
              fill={isDoneOrActive ? '#FFFFFF' : 'var(--text-primary)'}
              fontSize="13"
              fontWeight="600"
            >
              {idx + 1}. {label}
            </text>
          </g>
        );
      })}
    </svg>
  );
};

export const ControladoresPro: React.FC<ControladoresProProps> = ({level}) => {
  const [osName, setOsName] = useState<string>('Ubuntu');
  const [version, setVersion] = useState<string>('24.04');
  const [activeStep, setActiveStep] = useState<number>(0);

  const [idInput, setIdInput] = useState<string>('');
  const [mappingText, setMappingText] = useState<string>('KEY_CAPSLOCK=KEY_LEFTCTRL');
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const [hidStatus, setHidStatus] = useState<string>('');
  const [hidBytes, setHidBytes] = useState<string>('');
  const [hidConnectedName, setHidConnectedName] = useState<string | null>(null);
  const activeHidRef = useRef<HidDeviceLike | null>(null);

  const osInfo = OPERATING_SYSTEMS[osName] ?? OPERATING_SYSTEMS.Ubuntu;
  const flow = useMemo(() => getOsFlowSteps(osName), [osName]);
  const parsedId = useMemo(() => parseVidPid(idInput), [idInput]);

  const driverResult = useMemo(() => {
    if (!parsedId) return null;
    return buildPythonKeyboardDriver(parsedId.vid, parsedId.pid, mappingText);
  }, [parsedId, mappingText]);

  const hasHidApi =
    typeof navigator !== 'undefined' && Boolean((navigator as unknown as {hid?: HidApiLike}).hid);

  // Cerrar dispositivo WebHID si el usuario sale de la vista
  useEffect(() => {
    return () => {
      const dev = activeHidRef.current;
      if (dev) {
        dev.oninputreport = null;
        if (dev.opened) {
          void dev.close().catch(() => undefined);
        }
        activeHidRef.current = null;
      }
    };
  }, []);

  const markCopied = (id: string) => {
    setCopiedId(id);
    window.setTimeout(() => setCopiedId((prev) => (prev === id ? null : prev)), 2000);
  };

  const handleCopy = async (text: string, id: string) => {
    const ok = await copyToClipboard(text);
    if (ok) markCopied(id);
  };

  const handleOsChange = (nextOs: string) => {
    setOsName(nextOs);
    const nextVersions = OPERATING_SYSTEMS[nextOs]?.versiones ?? ['actual'];
    setVersion(nextVersions[nextVersions.length - 1]);
    setActiveStep(0);
  };

  const closeActiveHid = async () => {
    const dev = activeHidRef.current;
    if (dev) {
      dev.oninputreport = null;
      try {
        if (dev.opened) await dev.close();
      } catch {
        // Ignorar errores de desconexión física
      }
      activeHidRef.current = null;
    }
    setHidConnectedName(null);
    setHidBytes('');
    setHidStatus('Dispositivo HID cerrado.');
  };

  const handleTestHid = async () => {
    const api = (navigator as unknown as {hid?: HidApiLike}).hid;
    if (!api) {
      setHidStatus('Este navegador no permite WebHID. Prueba en Chrome, Edge u Opera bajo HTTPS/localhost.');
      return;
    }
    try {
      const devices = await api.requestDevice({filters: []});
      const device = devices[0];
      if (!device) {
        setHidStatus('No se seleccionó ningún dispositivo HID.');
        return;
      }
      if (activeHidRef.current && activeHidRef.current !== device) {
        await closeActiveHid();
      }
      if (!device.opened) await device.open();
      activeHidRef.current = device;
      const name = device.productName || 'Dispositivo HID sin nombre';
      setHidConnectedName(name);
      setHidBytes('');
      setHidStatus(`Conectado: ${name}. Presiona un botón o tecla para leer reportes.`);
      device.oninputreport = (ev: HidInputEventLike) => {
        const bytes = Array.from(new Uint8Array(ev.data.buffer));
        const dec = bytes.join(' ');
        const hex = bytes.map((b) => b.toString(16).padStart(2, '0').toUpperCase()).join(' ');
        setHidBytes(`DEC: ${dec}  |  HEX: ${hex}`);
      };
    } catch {
      setHidStatus('No se pudo abrir el dispositivo HID (permiso cancelado o restringido por el sistema).');
    }
  };

  const currentDetail = flow.details[activeStep] ?? flow.details[0];

  return (
    <div className="mt-6 space-y-6">
      {/* Aviso de transparencia exacto v2 */}
      <div
        role="note"
        className="flex items-start gap-2.5 rounded-2xl border p-4 text-xs leading-relaxed sm:text-sm"
        style={{
          backgroundColor: 'var(--warning-bg)',
          borderColor: 'var(--border-hairline)',
          color: 'var(--warning-text)',
        }}
      >
        <ShieldAlert className="mt-0.5 h-5 w-5 shrink-0" aria-hidden="true" />
        <p>
          <strong>Transparencia:</strong> {CONTROLADORES_TRANSPARENCY_NOTICE}
        </p>
      </div>

      {/* Asistente guiado por sistema operativo + grafo interactivo */}
      <section className="calm-surface rounded-3xl p-5 sm:p-7" aria-label="Recorrido por sistema operativo">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <h2 className="text-lg font-bold sm:text-xl" style={{color: 'var(--text-primary)'}}>
              Asistente guiado (Controladores Pro)
            </h2>
            <p className="mt-1 text-xs leading-relaxed sm:text-sm" style={{color: 'var(--text-secondary)'}}>
              Elige tu sistema y versión para ver la ruta exacta, comandos oficiales y generador de controlador de
              usuario en Linux.
            </p>
          </div>
          <span
            className="rounded-xl border px-3 py-1.5 text-xs font-semibold"
            style={{
              backgroundColor: 'var(--bg-subtle)',
              borderColor: 'var(--border-hairline)',
              color: 'var(--text-secondary)',
            }}
          >
            {OS_NAMES.length} sistemas · 100% sin conexión
          </span>
        </div>

        <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2">
          <div>
            <label htmlFor="pro-os-select" className="block text-xs font-semibold" style={{color: 'var(--text-secondary)'}}>
              Sistema operativo
            </label>
            <select
              id="pro-os-select"
              value={osName}
              onChange={(e) => handleOsChange(e.target.value)}
              className={`mt-1.5 min-h-[44px] w-full rounded-xl border px-3 text-sm font-medium ${FOCUS_RING}`}
              style={{
                backgroundColor: 'var(--bg-surface)',
                borderColor: 'var(--border-hairline)',
                color: 'var(--text-primary)',
              }}
            >
              {OS_NAMES.map((name) => (
                <option key={name} value={name}>
                  {name}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label htmlFor="pro-version-select" className="block text-xs font-semibold" style={{color: 'var(--text-secondary)'}}>
              Versión
            </label>
            <select
              id="pro-version-select"
              value={version}
              onChange={(e) => setVersion(e.target.value)}
              className={`mt-1.5 min-h-[44px] w-full rounded-xl border px-3 text-sm font-medium ${FOCUS_RING}`}
              style={{
                backgroundColor: 'var(--bg-surface)',
                borderColor: 'var(--border-hairline)',
                color: 'var(--text-primary)',
              }}
            >
              {osInfo.versiones.map((v) => (
                <option key={v} value={v}>
                  {v}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="mt-6 grid grid-cols-1 items-start gap-5 md:grid-cols-2">
          <div className="flex flex-col items-center">
            <h3 className="mb-3 self-start text-sm font-bold sm:text-base" style={{color: 'var(--text-primary)'}}>
              Recorrido: {osName} {version}
            </h3>
            <FlowGraph steps={flow.steps} activeIndex={activeStep} onSelect={setActiveStep} />
          </div>

          <div className="space-y-4">
            <div
              className="rounded-2xl border p-4"
              style={{backgroundColor: 'var(--bg-canvas)', borderColor: 'var(--accent)'}}
            >
              <div className="flex items-center justify-between gap-2">
                <p className="text-xs font-bold sm:text-sm" style={{color: 'var(--accent-text)'}}>
                  Paso {activeStep + 1}: {flow.steps[activeStep]}
                </p>
                <button
                  type="button"
                  onClick={() => void handleCopy(currentDetail, 'pro-step')}
                  className={`flex min-h-[34px] items-center gap-1 rounded-lg px-2.5 text-xs font-semibold ${FOCUS_RING}`}
                  style={{backgroundColor: 'var(--accent-soft)', color: 'var(--accent-text)'}}
                >
                  {copiedId === 'pro-step' ? (
                    <>
                      <Check className="h-3.5 w-3.5" aria-hidden="true" />
                      Copiado
                    </>
                  ) : (
                    <>
                      <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                      Copiar
                    </>
                  )}
                </button>
              </div>
              <pre
                className="font-code mt-2.5 whitespace-pre-wrap rounded-xl border p-3 text-xs leading-relaxed"
                style={{
                  backgroundColor: 'var(--bg-code)',
                  borderColor: 'var(--border-hairline)',
                  color: 'var(--text-primary)',
                }}
              >
                {currentDetail}
              </pre>
              <p className="mt-2 text-xs" style={{color: 'var(--text-muted)'}}>
                Usa clic, Enter o las flechas del teclado / control remoto para recorrer los 5 pasos.
              </p>
            </div>

            {/* Probador WebHID */}
            <div
              className="rounded-2xl border p-4"
              style={{backgroundColor: 'var(--bg-subtle)', borderColor: 'var(--border-hairline)'}}
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h3 className="flex items-center gap-2 text-sm font-bold" style={{color: 'var(--text-primary)'}}>
                  <Gamepad2 className="h-4 w-4 shrink-0" style={{color: 'var(--accent-text)'}} aria-hidden="true" />
                  Probador WebHID (control, macropad)
                </h3>
                <span className="text-[11px] font-semibold" style={{color: hasHidApi ? 'var(--success-text)' : 'var(--text-muted)'}}>
                  {hasHidApi ? 'Compatible' : 'No disponible aquí'}
                </span>
              </div>
              <p className="mt-1 text-xs leading-relaxed" style={{color: 'var(--text-secondary)'}}>
                Permite ver reportes en tiempo real de equipos HID compatibles únicamente si tú autorizas la conexión.
              </p>
              <div className="mt-3 flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() => void handleTestHid()}
                  className={`min-h-[44px] rounded-xl px-4 text-xs font-semibold text-white sm:text-sm ${FOCUS_RING}`}
                  style={{backgroundColor: 'var(--accent)'}}
                >
                  Probar dispositivo HID
                </button>
                {hidConnectedName && (
                  <button
                    type="button"
                    onClick={() => void closeActiveHid()}
                    className={`flex min-h-[44px] items-center gap-1 rounded-xl border px-3.5 text-xs font-semibold ${FOCUS_RING}`}
                    style={{
                      backgroundColor: 'var(--bg-surface)',
                      borderColor: 'var(--border-hairline)',
                      color: 'var(--danger-text)',
                    }}
                  >
                    <X className="h-4 w-4" aria-hidden="true" />
                    Cerrar
                  </button>
                )}
              </div>
              {hidStatus && (
                <p role="status" aria-live="polite" className="mt-2.5 text-xs font-medium" style={{color: 'var(--text-primary)'}}>
                  {hidStatus}
                </p>
              )}
              {hidBytes && (
                <pre
                  className="font-code mt-2 overflow-x-auto rounded-lg border p-2.5 text-xs"
                  style={{
                    backgroundColor: 'var(--bg-code)',
                    borderColor: 'var(--border-hairline)',
                    color: 'var(--accent-text)',
                  }}
                >
                  {hidBytes}
                </pre>
              )}
            </div>
          </div>
        </div>

        {/* Generador de controlador de usuario Python para Linux */}
        {flow.isLinux && (
          <div
            className="mt-6 rounded-2xl border p-4 sm:p-5"
            style={{backgroundColor: 'var(--bg-canvas)', borderColor: 'var(--border-hairline)'}}
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="flex items-center gap-2 text-sm font-bold sm:text-base" style={{color: 'var(--text-primary)'}}>
                <Terminal className="h-4 w-4 shrink-0" style={{color: 'var(--accent-text)'}} aria-hidden="true" />
                Crear controlador de teclado en espacio de usuario (driver.py)
              </h3>
              <span className="text-xs font-medium" style={{color: 'var(--text-muted)'}}>
                Requiere python3-evdev · Se detiene con Ctrl+C
              </span>
            </div>
            <p className="mt-1 text-xs leading-relaxed" style={{color: 'var(--text-secondary)'}}>
              Genera código fuente Python reversible usando <code className="font-code">evdev</code> y{' '}
              <code className="font-code">UInput</code>. Este archivo es solo código fuente generado: no ha sido
              ejecutado ni probado automáticamente en tu teclado físico.
            </p>

            <div className="mt-4 grid grid-cols-1 gap-4 lg:grid-cols-2">
              <div className="space-y-3">
                <div>
                  <label htmlFor="pro-vidpid-input" className="block text-xs font-semibold" style={{color: 'var(--text-secondary)'}}>
                    ID del teclado (vid:pid)
                  </label>
                  <input
                    id="pro-vidpid-input"
                    type="text"
                    value={idInput}
                    onChange={(e) => setIdInput(e.target.value)}
                    placeholder="Ej: 046d:c31c"
                    className={`font-code mt-1 min-h-[44px] w-full rounded-xl border px-3 text-sm ${FOCUS_RING}`}
                    style={{
                      backgroundColor: 'var(--bg-surface)',
                      borderColor: 'var(--border-hairline)',
                      color: 'var(--text-primary)',
                    }}
                  />
                </div>
                <div>
                  <label htmlFor="pro-map-input" className="block text-xs font-semibold" style={{color: 'var(--text-secondary)'}}>
                    Mapa de teclas (una por línea: KEY_ORIGEN=KEY_DESTINO)
                  </label>
                  <textarea
                    id="pro-map-input"
                    rows={4}
                    value={mappingText}
                    onChange={(e) => setMappingText(e.target.value)}
                    className={`font-code mt-1 w-full rounded-xl border p-3 text-xs leading-relaxed ${FOCUS_RING}`}
                    style={{
                      backgroundColor: 'var(--bg-code)',
                      borderColor: 'var(--border-hairline)',
                      color: 'var(--text-primary)',
                    }}
                  />
                  {driverResult && (
                    <p className="mt-1 text-xs" style={{color: 'var(--text-muted)'}}>
                      {driverResult.pairCount} regla(s) válida(s)
                      {driverResult.ignoredLines > 0
                        ? ` · ${driverResult.ignoredLines} línea(s) ignorada(s) por formato inválido`
                        : ''}
                    </p>
                  )}
                </div>

                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    disabled={!driverResult}
                    onClick={() =>
                      driverResult && downloadTextFile('driver.py', driverResult.code, 'text/x-python')
                    }
                    className={`flex min-h-[44px] items-center gap-2 rounded-xl px-4 text-sm font-semibold text-white disabled:opacity-50 ${FOCUS_RING}`}
                    style={{backgroundColor: 'var(--accent)'}}
                  >
                    <Download className="h-4 w-4" aria-hidden="true" />
                    Descargar driver.py
                  </button>
                  {driverResult && (
                    <button
                      type="button"
                      onClick={() => void handleCopy(driverResult.code, 'driver-py')}
                      className={`flex min-h-[44px] items-center gap-1.5 rounded-xl border px-3.5 text-sm font-semibold ${FOCUS_RING}`}
                      style={{
                        backgroundColor: 'var(--bg-surface)',
                        borderColor: 'var(--border-hairline)',
                        color: 'var(--text-primary)',
                      }}
                    >
                      {copiedId === 'driver-py' ? (
                        <>
                          <Check className="h-4 w-4" aria-hidden="true" />
                          Copiado
                        </>
                      ) : (
                        <>
                          <Copy className="h-4 w-4" aria-hidden="true" />
                          Copiar código
                        </>
                      )}
                    </button>
                  )}
                </div>
              </div>

              <div>
                <p className="mb-1 text-xs font-semibold" style={{color: 'var(--text-secondary)'}}>
                  Vista previa de <code className="font-code">driver.py</code>
                </p>
                {driverResult ? (
                  <pre
                    className="font-code max-h-72 overflow-auto rounded-xl border p-3.5 text-xs leading-relaxed"
                    style={{
                      backgroundColor: 'var(--bg-code)',
                      borderColor: 'var(--border-hairline)',
                      color: 'var(--text-primary)',
                    }}
                  >
                    {driverResult.code}
                  </pre>
                ) : (
                  <div
                    className="flex min-h-[160px] items-center justify-center rounded-xl border border-dashed p-4 text-center text-xs"
                    style={{
                      borderColor: 'var(--border-strong)',
                      color: 'var(--text-muted)',
                    }}
                  >
                    Escribe un ID válido (ejemplo: 046d:c31c) para generar el código fuente de driver.py.
                  </div>
                )}
              </div>
            </div>
          </div>
        )}
      </section>

      {/* Apartado original completo (Identificar, Reparar teclado Linux, Otros dispositivos) */}
      <DriversPanel level={level} hideNotice />
    </div>
  );
};
