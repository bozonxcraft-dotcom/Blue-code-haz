import React, {useCallback, useEffect, useMemo, useRef, useState} from 'react';
import {
  Camera,
  Layers,
  Palette,
  Pause,
  Play,
  RotateCcw,
  Upload,
} from 'lucide-react';
import {formatLimitMb, getTextLimits, readFileTextInChunks} from '../lib/chunkedText';
import {
  buildBuiltinModel,
  MODEL_3D_OPTIONS,
  parseObjText,
  PART_3D_OPTIONS,
  renderGeometry3D,
  type ColorMode3D,
  type Geometry3D,
  type Model3DId,
  type Part3DId,
} from '../lib/graficador3d';
import type {VirtualFileEntry} from '../lib/myFiles';
import {formatBytes} from '../lib/storage';
import {isAbortError, runWorkerTask} from '../lib/workerRunner';
import type {Obj3DWorkerPayload} from '../workers/obj3d.worker';
import {FileConnectionsGraph} from './FileConnectionsGraph';
import {TaskProgressBar, type WorkerTaskProgress} from './TaskProgressBar';

interface Graficador3DProps {
  entries?: VirtualFileEntry[];
}

const DEFAULT_YAW = 0.7;
const DEFAULT_PITCH = 0.3;
const DEFAULT_ZOOM = 1;
const MIN_ZOOM = 0.5;
const MAX_ZOOM = 2.5;

const FOCUS_RING =
  'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent)]';

function clamp(value: number, min: number, max: number): number {
  return value < min ? min : value > max ? max : value;
}

export const Graficador3D: React.FC<Graficador3DProps> = ({entries = []}) => {
  const [modelId, setModelId] = useState<Model3DId>('hiper');
  const [part, setPart] = useState<Part3DId>('todo');
  const [zoom, setZoom] = useState<number>(DEFAULT_ZOOM);
  const [autoRotate, setAutoRotate] = useState<boolean>(false);
  const [showDetail, setShowDetail] = useState<boolean>(true);
  const [colorMode, setColorMode] = useState<ColorMode3D>('clasico');
  const [hueShift, setHueShift] = useState<number>(180);
  const [animateHue, setAnimateHue] = useState<boolean>(false);
  const [isDark, setIsDark] = useState<boolean>(() =>
    typeof document !== 'undefined' && document.documentElement.classList.contains('dark'),
  );
  const [customGeometry, setCustomGeometry] = useState<Geometry3D | null>(null);
  const [fileLabel, setFileLabel] = useState<string>('');
  const [error, setError] = useState<string | null>(null);
  const [renderMs, setRenderMs] = useState<number>(0);
  const [workerTask, setWorkerTask] = useState<WorkerTaskProgress | null>(null);
  const taskAbortRef = useRef<AbortController | null>(null);

  const cancelActiveTask = () => {
    taskAbortRef.current?.abort();
    taskAbortRef.current = null;
    setWorkerTask(null);
  };

  useEffect(() => {
    return () => {
      taskAbortRef.current?.abort();
    };
  }, []);

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const yawRef = useRef<number>(DEFAULT_YAW);
  const pitchRef = useRef<number>(DEFAULT_PITCH);
  const zoomRef = useRef<number>(DEFAULT_ZOOM);
  const partRef = useRef<Part3DId>('todo');
  const showDetailRef = useRef<boolean>(true);
  const colorModeRef = useRef<ColorMode3D>('clasico');
  const hueShiftRef = useRef<number>(180);
  const rafRef = useRef<number | null>(null);
  const draggingRef = useRef<boolean>(false);
  const pointersRef = useRef<Map<number, {x: number; y: number}>>(new Map());
  const pinchDistRef = useRef<number | null>(null);
  const sizeRef = useRef<{w: number; h: number; dpr: number}>({w: 0, h: 0, dpr: 1});
  const lastFrameRef = useRef<number>(0);
  const lastHueFrameRef = useRef<number>(0);

  // Archivos .obj ya abiertos en Mis Archivos (carga instantánea sin volver a subir)
  const openObjFiles = useMemo(
    () =>
      entries.filter(
        (e) => e.extension.toLowerCase() === '.obj' && Boolean(e.file),
      ),
    [entries],
  );

  const geometry = useMemo<Geometry3D>(
    () => customGeometry ?? buildBuiltinModel(modelId),
    [customGeometry, modelId],
  );
  const geometryRef = useRef<Geometry3D>(geometry);

  useEffect(() => {
    geometryRef.current = geometry;
  }, [geometry]);

  useEffect(() => {
    zoomRef.current = zoom;
  }, [zoom]);

  useEffect(() => {
    partRef.current = part;
  }, [part]);

  useEffect(() => {
    showDetailRef.current = showDetail;
  }, [showDetail]);

  useEffect(() => {
    colorModeRef.current = colorMode;
  }, [colorMode]);

  useEffect(() => {
    hueShiftRef.current = hueShift;
  }, [hueShift]);

  const drawFrame = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const cssW = Math.max(1, Math.floor(canvas.clientWidth));
    const cssH = Math.max(1, Math.floor(canvas.clientHeight));
    const dpr = Math.min(2, window.devicePixelRatio || 1);

    if (
      sizeRef.current.w !== cssW ||
      sizeRef.current.h !== cssH ||
      sizeRef.current.dpr !== dpr
    ) {
      canvas.width = Math.floor(cssW * dpr);
      canvas.height = Math.floor(cssH * dpr);
      sizeRef.current = {w: cssW, h: cssH, dpr};
    }

    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    const darkNow = document.documentElement.classList.contains('dark');
    const ms = renderGeometry3D(ctx, cssW, cssH, geometryRef.current, {
      yaw: yawRef.current,
      pitch: pitchRef.current,
      zoom: zoomRef.current,
      selectedPart: partRef.current,
      showDetail: showDetailRef.current,
      colorMode: colorModeRef.current,
      hueShift: hueShiftRef.current,
      showFloor: true,
      isDark: darkNow,
      activeColor: darkNow ? '#38bdf8' : '#1E5FC9',
      highlightColor: darkNow ? '#facc15' : '#d97706',
      mutedColor: darkNow ? '#64748b' : '#94a3b8',
    });
    setRenderMs(ms);
  }, []);

  const scheduleDraw = useCallback(() => {
    if (rafRef.current !== null) return;
    rafRef.current = window.requestAnimationFrame(() => {
      rafRef.current = null;
      drawFrame();
    });
  }, [drawFrame]);

  // Redibujar al cambiar modelo, parte, detalle, color, zoom o tema claro/oscuro
  useEffect(() => {
    scheduleDraw();
  }, [geometry, part, showDetail, colorMode, hueShift, zoom, scheduleDraw]);

  // Observar cambios de tamaño del canvas y de tema (dark/light)
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const resizeObs =
      typeof ResizeObserver !== 'undefined'
        ? new ResizeObserver(() => scheduleDraw())
        : null;
    resizeObs?.observe(canvas);

    const themeObs =
      typeof MutationObserver !== 'undefined'
        ? new MutationObserver(() => {
            setIsDark(document.documentElement.classList.contains('dark'));
            scheduleDraw();
          })
        : null;
    themeObs?.observe(document.documentElement, {attributes: true, attributeFilter: ['class']});

    window.addEventListener('resize', scheduleDraw);
    return () => {
      resizeObs?.disconnect();
      themeObs?.disconnect();
      window.removeEventListener('resize', scheduleDraw);
      if (rafRef.current !== null) {
        window.cancelAnimationFrame(rafRef.current);
        rafRef.current = null;
      }
    };
  }, [scheduleDraw]);

  // Auto-giro opcional (respeta prefers-reduced-motion)
  useEffect(() => {
    if (!autoRotate) return;
    const prefersReduced =
      typeof window.matchMedia === 'function' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (prefersReduced) {
      setAutoRotate(false);
      return;
    }

    let animId = 0;
    lastFrameRef.current = performance.now();
    const tick = (now: number) => {
      const dt = Math.min(0.05, Math.max(0, (now - lastFrameRef.current) / 1000));
      lastFrameRef.current = now;
      if (!draggingRef.current) {
        yawRef.current += dt * 0.55;
        drawFrame();
      }
      animId = window.requestAnimationFrame(tick);
    };
    animId = window.requestAnimationFrame(tick);
    return () => window.cancelAnimationFrame(animId);
  }, [autoRotate, drawFrame]);

  // Giro suave de la rueda cromática (solo en modo cromática y respetando movimiento reducido)
  useEffect(() => {
    if (colorMode !== 'cromatica' || !animateHue) return;
    const prefersReduced =
      typeof window.matchMedia === 'function' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (prefersReduced) {
      setAnimateHue(false);
      return;
    }

    let animId = 0;
    lastHueFrameRef.current = performance.now();
    const tickHue = (now: number) => {
      const dt = Math.min(0.05, Math.max(0, (now - lastHueFrameRef.current) / 1000));
      lastHueFrameRef.current = now;
      const next = (hueShiftRef.current + dt * 52) % 360;
      hueShiftRef.current = next;
      drawFrame();
      animId = window.requestAnimationFrame(tickHue);
    };
    animId = window.requestAnimationFrame(tickHue);
    return () => {
      window.cancelAnimationFrame(animId);
      setHueShift(Math.round(hueShiftRef.current));
    };
  }, [colorMode, animateHue, drawFrame]);

  const handleSelectModel = (nextId: Model3DId) => {
    setError(null);
    setCustomGeometry(null);
    setFileLabel('');
    setModelId(nextId);
  };

  const loadObjFromFile = async (file: File) => {
    setError(null);
    const textLimits = getTextLimits();
    if (file.size > textLimits.objMaxBytes) {
      setError(
        `El archivo .obj supera el límite seguro de ${formatLimitMb(textLimits.objMaxBytes)} (${textLimits.isMobile ? 'móvil' : 'escritorio'}).`,
      );
      return;
    }

    cancelActiveTask();
    const controller = new AbortController();
    taskAbortRef.current = controller;
    setWorkerTask({label: `Leyendo ${file.name}...`, progress: 5});

    try {
      const {text} = await readFileTextInChunks(file, {
        maxBytes: textLimits.objMaxBytes,
        signal: controller.signal,
        onProgress: (done, total) => {
          setWorkerTask({
            label: `Leyendo ${file.name}...`,
            progress: Math.round(5 + (done / Math.max(1, total)) * 50),
          });
        },
      });
      if (controller.signal.aborted) return;

      setWorkerTask({label: 'Construyendo geometría 3D...', progress: 58});
      const parsed = await runWorkerTask<Obj3DWorkerPayload, Geometry3D>({
        createWorker: () =>
          new Worker(new URL('../workers/obj3d.worker.ts', import.meta.url), {
            type: 'module',
          }),
        payload: {text, sourceName: file.name},
        signal: controller.signal,
        fallback: () => parseObjText(text, file.name),
        onProgress: (pct, label) => {
          setWorkerTask({
            label: label ?? 'Construyendo geometría 3D...',
            progress: Math.min(99, Math.max(58, pct)),
          });
        },
      });
      if (controller.signal.aborted) return;

      setCustomGeometry(parsed);
      setPart('todo');
      setFileLabel(`${file.name} (${formatBytes(file.size)})`);
      yawRef.current = DEFAULT_YAW;
      pitchRef.current = DEFAULT_PITCH;
      if (parsed.truncated) {
        setError('Modelo muy grande: se muestran las primeras 250.000 aristas para mantener fluidez.');
      }
    } catch (err) {
      if (isAbortError(err)) {
        setError(`Carga de "${file.name}" cancelada.`);
      } else {
        setError(err instanceof Error ? err.message : 'No se pudo leer el archivo .obj.');
      }
    } finally {
      if (taskAbortRef.current === controller) {
        taskAbortRef.current = null;
        setWorkerTask(null);
      }
    }
  };

  const handleUploadChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (file) await loadObjFromFile(file);
  };

  const handleReset = () => {
    yawRef.current = DEFAULT_YAW;
    pitchRef.current = DEFAULT_PITCH;
    setZoom(DEFAULT_ZOOM);
    zoomRef.current = DEFAULT_ZOOM;
    setPart('todo');
    partRef.current = 'todo';
    scheduleDraw();
  };

  const handleSavePng = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const exportCanvas = document.createElement('canvas');
    exportCanvas.width = canvas.width;
    exportCanvas.height = canvas.height;
    const ctx = exportCanvas.getContext('2d');
    if (!ctx) return;

    const isDark = document.documentElement.classList.contains('dark');
    ctx.fillStyle = isDark ? '#0b1220' : '#f4f8fc';
    ctx.fillRect(0, 0, exportCanvas.width, exportCanvas.height);
    ctx.drawImage(canvas, 0, 0);

    const url = exportCanvas.toDataURL('image/png');
    const a = document.createElement('a');
    a.href = url;
    a.download = `blue-codet-3d-${customGeometry ? 'modelo' : modelId}.png`;
    a.click();
  };

  // Arrastre y pellizco táctil (pinch-to-zoom) en el canvas
  const handlePointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    e.currentTarget.setPointerCapture(e.pointerId);
    pointersRef.current.set(e.pointerId, {x: e.clientX, y: e.clientY});
    draggingRef.current = true;
    if (pointersRef.current.size === 2) {
      const [p1, p2] = Array.from(pointersRef.current.values());
      pinchDistRef.current = Math.hypot(p2.x - p1.x, p2.y - p1.y);
    }
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const prev = pointersRef.current.get(e.pointerId);
    if (!prev) return;
    const curr = {x: e.clientX, y: e.clientY};
    pointersRef.current.set(e.pointerId, curr);

    if (pointersRef.current.size === 2) {
      const [p1, p2] = Array.from(pointersRef.current.values());
      const dist = Math.hypot(p2.x - p1.x, p2.y - p1.y);
      if (pinchDistRef.current && dist > 0) {
        const nextZoom = clamp(
          Math.round(zoomRef.current * (dist / pinchDistRef.current) * 100) / 100,
          MIN_ZOOM,
          MAX_ZOOM,
        );
        zoomRef.current = nextZoom;
        setZoom(nextZoom);
      }
      pinchDistRef.current = dist;
      return;
    }

    const dx = curr.x - prev.x;
    const dy = curr.y - prev.y;
    if (dx !== 0 || dy !== 0) {
      yawRef.current += dx / 100;
      pitchRef.current = clamp(pitchRef.current + dy / 100, -1.45, 1.45);
      scheduleDraw();
    }
  };

  const handlePointerUp = (e: React.PointerEvent<HTMLCanvasElement>) => {
    pointersRef.current.delete(e.pointerId);
    if (pointersRef.current.size < 2) pinchDistRef.current = null;
    if (pointersRef.current.size === 0) draggingRef.current = false;
  };

  const handleWheel = (e: React.WheelEvent<HTMLCanvasElement>) => {
    e.preventDefault();
    const step = e.deltaY < 0 ? 0.1 : -0.1;
    const nextZoom = clamp(Math.round((zoomRef.current + step) * 10) / 10, MIN_ZOOM, MAX_ZOOM);
    zoomRef.current = nextZoom;
    setZoom(nextZoom);
  };

  // Navegación con flechas, +/- y R para teclado / control remoto de TV
  const handleCanvasKeyDown = (e: React.KeyboardEvent<HTMLCanvasElement>) => {
    if (e.key === 'ArrowLeft') {
      e.preventDefault();
      yawRef.current -= 0.15;
      scheduleDraw();
    } else if (e.key === 'ArrowRight') {
      e.preventDefault();
      yawRef.current += 0.15;
      scheduleDraw();
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      pitchRef.current = clamp(pitchRef.current - 0.15, -1.45, 1.45);
      scheduleDraw();
    } else if (e.key === 'ArrowDown') {
      e.preventDefault();
      pitchRef.current = clamp(pitchRef.current + 0.15, -1.45, 1.45);
      scheduleDraw();
    } else if (e.key === '+' || e.key === '=') {
      e.preventDefault();
      setZoom((z) => clamp(Math.round((z + 0.1) * 10) / 10, MIN_ZOOM, MAX_ZOOM));
    } else if (e.key === '-') {
      e.preventDefault();
      setZoom((z) => clamp(Math.round((z - 0.1) * 10) / 10, MIN_ZOOM, MAX_ZOOM));
    } else if (e.key === 'r' || e.key === 'R') {
      e.preventDefault();
      handleReset();
    }
  };

  const canFilterParts = !customGeometry && geometry.isCar;

  return (
    <div className="mt-6 space-y-4">
      {/* Controles principales */}
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <div>
          <label htmlFor="g3d-model" className="block text-xs font-semibold" style={{color: 'var(--text-secondary)'}}>
            Modelo 3D
          </label>
          <select
            id="g3d-model"
            value={modelId}
            onChange={(e) => handleSelectModel(e.target.value as Model3DId)}
            className={`mt-1 min-h-[44px] w-full rounded-xl border px-3 text-sm font-medium ${FOCUS_RING}`}
            style={{
              backgroundColor: 'var(--bg-surface)',
              borderColor: 'var(--border-hairline)',
              color: 'var(--text-primary)',
            }}
          >
            {MODEL_3D_OPTIONS.map((opt) => (
              <option key={opt.id} value={opt.id}>
                {opt.label}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label htmlFor="g3d-part" className="block text-xs font-semibold" style={{color: 'var(--text-secondary)'}}>
            Resaltar parte
          </label>
          <select
            id="g3d-part"
            value={part}
            disabled={!canFilterParts}
            onChange={(e) => setPart(e.target.value as Part3DId)}
            className={`mt-1 min-h-[44px] w-full rounded-xl border px-3 text-sm font-medium disabled:opacity-55 ${FOCUS_RING}`}
            style={{
              backgroundColor: 'var(--bg-surface)',
              borderColor: 'var(--border-hairline)',
              color: 'var(--text-primary)',
            }}
          >
            {PART_3D_OPTIONS.map((opt) => (
              <option key={opt.id} value={opt.id}>
                {opt.label}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label htmlFor="g3d-zoom" className="flex items-center justify-between text-xs font-semibold" style={{color: 'var(--text-secondary)'}}>
            <span>Zoom</span>
            <span className="font-code" style={{color: 'var(--accent-text)'}}>
              {zoom.toFixed(1)}×
            </span>
          </label>
          <input
            id="g3d-zoom"
            type="range"
            min={MIN_ZOOM}
            max={MAX_ZOOM}
            step={0.1}
            value={zoom}
            onChange={(e) => setZoom(Number(e.target.value))}
            className={`mt-3 w-full accent-[var(--accent)] ${FOCUS_RING}`}
          />
        </div>

        <div className="flex items-end gap-2">
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className={`flex min-h-[44px] flex-1 items-center justify-center gap-2 rounded-xl px-3.5 text-sm font-semibold text-white whitespace-nowrap ${FOCUS_RING}`}
            style={{backgroundColor: 'var(--accent)'}}
          >
            <Upload className="h-4 w-4 shrink-0" aria-hidden="true" />
            Abrir .obj
          </button>
          <input
            ref={fileInputRef}
            type="file"
            accept=".obj,text/plain"
            onChange={handleUploadChange}
            className="hidden"
            aria-label="Abrir modelo 3D en formato .obj"
          />
        </div>
      </div>

      {/* Acceso rápido a archivos .obj ya abiertos en Mis Archivos */}
      {openObjFiles.length > 0 && (
        <div
          className="flex flex-wrap items-center gap-2 rounded-2xl border p-3"
          style={{backgroundColor: 'var(--bg-subtle)', borderColor: 'var(--border-hairline)'}}
        >
          <span className="text-xs font-semibold" style={{color: 'var(--text-secondary)'}}>
            Archivos .obj en Mis Archivos:
          </span>
          {openObjFiles.map((entry) => (
            <button
              key={entry.id}
              type="button"
              onClick={() => entry.file && void loadObjFromFile(entry.file)}
              className={`min-h-[34px] rounded-lg border px-2.5 text-xs font-semibold ${FOCUS_RING}`}
              style={{
                backgroundColor: 'var(--bg-surface)',
                borderColor: 'var(--border-hairline)',
                color: 'var(--accent-text)',
              }}
            >
              {entry.name}
            </button>
          ))}
        </div>
      )}

      <TaskProgressBar task={workerTask} onCancel={cancelActiveTask} />

      {error && (
        <p
          role="alert"
          className="rounded-xl px-3.5 py-2.5 text-xs font-medium"
          style={{backgroundColor: 'var(--warning-bg)', color: 'var(--warning-text)'}}
        >
          {error}
        </p>
      )}

      {/* Barra de coloreado exclusiva de Graficar (Clásico / Rueda cromática) */}
      <div
        className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border px-3.5 py-2.5"
        style={{
          backgroundColor: 'var(--bg-subtle)',
          borderColor: 'var(--border-hairline)',
        }}
      >
        <div className="flex flex-wrap items-center gap-2">
          <span className="flex items-center gap-1.5 text-xs font-semibold" style={{color: 'var(--text-secondary)'}}>
            <Palette className="h-3.5 w-3.5 shrink-0" style={{color: 'var(--accent-text)'}} aria-hidden="true" />
            Color del holograma:
          </span>
          <div
            role="group"
            aria-label="Modo de color del holograma"
            className="flex items-center gap-1 rounded-xl p-0.5"
            style={{backgroundColor: 'var(--bg-surface)'}}
          >
            <button
              type="button"
              onClick={() => {
                setColorMode('clasico');
                setAnimateHue(false);
              }}
              aria-pressed={colorMode === 'clasico'}
              className={`min-h-[34px] rounded-lg px-2.5 text-xs font-semibold transition-colors ${FOCUS_RING}`}
              style={{
                backgroundColor: colorMode === 'clasico' ? 'var(--accent-soft)' : 'transparent',
                color: colorMode === 'clasico' ? 'var(--accent-text)' : 'var(--text-secondary)',
              }}
            >
              Clásico
            </button>
            <button
              type="button"
              onClick={() => setColorMode('cromatica')}
              aria-pressed={colorMode === 'cromatica'}
              className={`min-h-[34px] rounded-lg px-2.5 text-xs font-semibold transition-colors ${FOCUS_RING}`}
              style={{
                backgroundColor: colorMode === 'cromatica' ? 'var(--accent-soft)' : 'transparent',
                color: colorMode === 'cromatica' ? 'var(--accent-text)' : 'var(--text-secondary)',
              }}
            >
              Rueda cromática
            </button>
          </div>
        </div>

        {colorMode === 'cromatica' && (
          <div className="flex flex-1 flex-wrap items-center justify-end gap-2.5 sm:min-w-[240px]">
            <label htmlFor="g3d-hue" className="sr-only">
              Ángulo de la rueda cromática
            </label>
            <input
              id="g3d-hue"
              type="range"
              min={0}
              max={359}
              step={1}
              value={Math.round(hueShift)}
              onChange={(e) => {
                const v = Number(e.target.value);
                hueShiftRef.current = v;
                setHueShift(v);
              }}
              className={`h-2.5 w-36 cursor-pointer appearance-none rounded-full sm:w-44 ${FOCUS_RING}`}
              style={{
                background:
                  'linear-gradient(90deg, #ff3b30, #ff9500, #ffcc00, #34c759, #00c7be, #007aff, #af52de, #ff2d55, #ff3b30)',
              }}
            />
            <span className="font-code w-9 text-right text-xs" style={{color: 'var(--text-secondary)'}}>
              {Math.round(hueShift)}°
            </span>
            <button
              type="button"
              onClick={() => setAnimateHue((prev) => !prev)}
              aria-pressed={animateHue}
              className={`min-h-[34px] rounded-lg border px-2.5 text-xs font-semibold ${FOCUS_RING}`}
              style={{
                backgroundColor: animateHue ? 'var(--accent-soft)' : 'var(--bg-surface)',
                borderColor: animateHue ? 'var(--accent)' : 'var(--border-hairline)',
                color: animateHue ? 'var(--accent-text)' : 'var(--text-primary)',
              }}
            >
              {animateHue ? 'Fijar color' : 'Fluir color'}
            </button>
          </div>
        )}
      </div>

      {/* Lienzo 3D holográfico interactivo */}
      <div
        className="relative overflow-hidden rounded-2xl border"
        style={{
          borderColor: 'var(--border-strong)',
          backgroundColor: 'var(--bg-code)',
        }}
      >
        <canvas
          ref={canvasRef}
          tabIndex={0}
          role="img"
          aria-label={`Visor 3D holográfico de ${fileLabel || geometry.sourceName}. Arrastra o usa las flechas para girar, +/- para zoom y R para restablecer.`}
          onPointerDown={handlePointerDown}
          onPointerMove={handlePointerMove}
          onPointerUp={handlePointerUp}
          onPointerCancel={handlePointerUp}
          onWheel={handleWheel}
          onKeyDown={handleCanvasKeyDown}
          className={`block h-[55vh] max-h-[540px] min-h-[300px] w-full cursor-grab touch-none active:cursor-grabbing ${FOCUS_RING}`}
        />
        {/* Velo sutil de líneas de holograma (cero costo por fotograma) */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0"
          style={{
            backgroundImage: isDark
              ? 'repeating-linear-gradient(to bottom, rgba(148,163,184,0.035) 0px, rgba(148,163,184,0.035) 1px, transparent 1px, transparent 4px)'
              : 'repeating-linear-gradient(to bottom, rgba(30,95,201,0.028) 0px, rgba(30,95,201,0.028) 1px, transparent 1px, transparent 4px)',
          }}
        />
      </div>

      {/* Barra inferior de acciones y métricas reales */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="font-code text-xs" style={{color: 'var(--text-secondary)'}}>
          {fileLabel || `${geometry.sourceName} (interno)`} ·{' '}
          {geometry.segmentCount.toLocaleString('es-CO')} líneas · {renderMs.toFixed(1)} ms
        </p>

        <div className="flex flex-wrap gap-2">
          {canFilterParts && (
            <button
              type="button"
              onClick={() => setShowDetail((prev) => !prev)}
              aria-pressed={showDetail}
              className={`flex min-h-[40px] items-center gap-1.5 rounded-xl border px-3 text-xs font-semibold ${FOCUS_RING}`}
              style={{
                backgroundColor: showDetail ? 'var(--accent-soft)' : 'var(--bg-surface)',
                borderColor: showDetail ? 'var(--accent)' : 'var(--border-hairline)',
                color: showDetail ? 'var(--accent-text)' : 'var(--text-primary)',
              }}
            >
              <Layers className="h-3.5 w-3.5" aria-hidden="true" />
              {showDetail ? 'Detalle alto' : 'Vista base'}
            </button>
          )}
          <button
            type="button"
            onClick={() => setAutoRotate((prev) => !prev)}
            aria-pressed={autoRotate}
            className={`flex min-h-[40px] items-center gap-1.5 rounded-xl border px-3 text-xs font-semibold ${FOCUS_RING}`}
            style={{
              backgroundColor: autoRotate ? 'var(--accent-soft)' : 'var(--bg-surface)',
              borderColor: autoRotate ? 'var(--accent)' : 'var(--border-hairline)',
              color: autoRotate ? 'var(--accent-text)' : 'var(--text-primary)',
            }}
          >
            {autoRotate ? (
              <>
                <Pause className="h-3.5 w-3.5" aria-hidden="true" />
                Pausar giro
              </>
            ) : (
              <>
                <Play className="h-3.5 w-3.5" aria-hidden="true" />
                Auto-girar
              </>
            )}
          </button>
          <button
            type="button"
            onClick={handleReset}
            className={`flex min-h-[40px] items-center gap-1.5 rounded-xl border px-3 text-xs font-semibold ${FOCUS_RING}`}
            style={{
              backgroundColor: 'var(--bg-surface)',
              borderColor: 'var(--border-hairline)',
              color: 'var(--text-primary)',
            }}
          >
            <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
            Restablecer
          </button>
          <button
            type="button"
            onClick={handleSavePng}
            className={`flex min-h-[40px] items-center gap-1.5 rounded-xl border px-3 text-xs font-semibold ${FOCUS_RING}`}
            style={{
              backgroundColor: 'var(--bg-surface)',
              borderColor: 'var(--border-hairline)',
              color: 'var(--text-primary)',
            }}
          >
            <Camera className="h-3.5 w-3.5" aria-hidden="true" />
            Guardar PNG
          </button>
        </div>
      </div>

      <p className="text-xs leading-relaxed" style={{color: 'var(--text-muted)'}}>
        100% local en Canvas 2D sin librerías externas ni internet. Diseños 3D originales de inspiración GT/aero/resistencia.
        Arrastra o usa flechas para girar · rueda o pellizco para zoom · <code className="font-code">R</code> para restablecer.
      </p>

      {/* Mapa de enlaces reales entre archivos: SOLO aparece si se subió al menos un archivo */}
      {entries.length > 0 && (
        <FileConnectionsGraph
          entries={entries}
          colorMode={colorMode}
          hueShift={hueShift}
          isDark={isDark}
        />
      )}
    </div>
  );
};
