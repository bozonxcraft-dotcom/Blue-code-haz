import React, {useDeferredValue, useEffect, useMemo, useRef, useState} from 'react';
import {
  ArrowLeft,
  Check,
  Code2,
  Copy,
  Download,
  FileCode2,
  Replace,
  RotateCcw,
  Sparkles,
  Trash2,
  Upload,
} from 'lucide-react';
import {ToolCosmicIcon} from './ToolCosmicIcon';
import {TaskProgressBar, type WorkerTaskProgress} from './TaskProgressBar';
import {formatLimitMb, getTextLimits, readFileTextInChunks} from '../lib/chunkedText';
import {formatCode, type FormatResult, type ResolvedLanguage} from '../lib/codeFormatter';
import {isAbortError, runWorkerTask} from '../lib/workerRunner';
import type {FormatterWorkerPayload} from '../workers/formatter.worker';
import {
  byteSize,
  downloadTextFile,
  formatBytes,
  type FormatAction,
  type FormatLanguage,
  type FormatterState,
  type IndentStyle,
} from '../lib/storage';

interface FormatterViewProps {
  state: FormatterState;
  onChange: (next: FormatterState) => void;
  onBack: () => void;
}

const LANGUAGES: ReadonlyArray<{id: FormatLanguage; label: string}> = [
  {id: 'auto', label: 'Automático'},
  {id: 'html', label: 'HTML'},
  {id: 'css', label: 'CSS'},
  {id: 'js', label: 'JS'},
  {id: 'json', label: 'JSON'},
];

const SAMPLES: Record<ResolvedLanguage, string> = {
  html: `<!doctype html><html lang="es"><head><meta charset="UTF-8"><title>Demo</title><style>body{margin:0;background:#f4f8fc;color:#0f223d}</style></head><body><main class="contenedor"><h1>Hola mundo</h1><p>Código compacto listo para ordenar.</p><button type="button">Empezar</button></main></body></html>`,
  css: `/* Estilos base */ .tarjeta{background:#fff;border:1px solid #d5e2f1;border-radius:16px;padding:24px;color:#0f223d;} .tarjeta h2{margin:0 0 8px;font-size:20px;}`,
  js: `function saludar(nombre){const mensaje='Hola, '+nombre;if(!nombre){return 'Hola';}return mensaje;} console.log(saludar('Blue Codet'));`,
  json: `{"proyecto":"Blue Codet","modo":"local","herramientas":["convertidor","qr","formateador"],"sinInternet":true}`,
};

const EXT_MAP: Record<ResolvedLanguage, {ext: string; mime: string}> = {
  html: {ext: 'html', mime: 'text/html'},
  css: {ext: 'css', mime: 'text/css'},
  js: {ext: 'js', mime: 'text/javascript'},
  json: {ext: 'json', mime: 'application/json'},
};

const LANG_NAME: Record<ResolvedLanguage, string> = {
  html: 'HTML',
  css: 'CSS',
  js: 'JavaScript',
  json: 'JSON',
};

function countLines(text: string): number {
  if (!text) return 0;
  let lines = 1;
  for (let i = 0; i < text.length; i += 1) {
    if (text.charCodeAt(i) === 10) lines += 1;
  }
  return lines;
}

export const FormatterView: React.FC<FormatterViewProps> = ({state, onChange, onBack}) => {
  const [copied, setCopied] = useState(false);
  const [fileError, setFileError] = useState<string | null>(null);
  const [workerTask, setWorkerTask] = useState<WorkerTaskProgress | null>(null);
  const [workerResult, setWorkerResult] = useState<FormatResult | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const taskAbortRef = useRef<AbortController | null>(null);

  const workerThreshold = useMemo(() => (getTextLimits().isMobile ? 6_000 : 12_000), []);

  const update = (patch: Partial<FormatterState>) => {
    onChange({...state, ...patch});
  };

  const cancelActiveTask = () => {
    const hadTask = Boolean(taskAbortRef.current);
    taskAbortRef.current?.abort();
    taskAbortRef.current = null;
    setWorkerTask(null);
    if (hadTask) {
      setFileError('Formateo cancelado.');
    }
  };

  useEffect(() => {
    return () => {
      taskAbortRef.current?.abort();
    };
  }, []);

  // Mantiene fluida la escritura incluso con archivos grandes
  const deferredInput = useDeferredValue(state.input);
  const useWorker = deferredInput.length >= workerThreshold;

  const syncResult = useMemo<FormatResult | null>(() => {
    if (useWorker) return null;
    return formatCode(deferredInput, state.language, state.action, state.indent, state.removeComments);
  }, [useWorker, deferredInput, state.language, state.action, state.indent, state.removeComments]);

  useEffect(() => {
    if (!useWorker) {
      return;
    }
    const controller = new AbortController();
    taskAbortRef.current?.abort();
    taskAbortRef.current = controller;

    const payload: FormatterWorkerPayload = {
      input: deferredInput,
      language: state.language,
      action: state.action,
      indent: state.indent,
      removeComments: state.removeComments,
    };

    setWorkerTask({
      label: state.action === 'minify' ? 'Minificando en segundo plano...' : 'Formateando en segundo plano...',
      progress: 12,
    });

    void runWorkerTask<FormatterWorkerPayload, FormatResult>({
      createWorker: () =>
        new Worker(new URL('../workers/formatter.worker.ts', import.meta.url), {
          type: 'module',
        }),
      payload,
      signal: controller.signal,
      fallback: () =>
        formatCode(
          payload.input,
          payload.language,
          payload.action,
          payload.indent,
          payload.removeComments,
        ),
      onProgress: (pct, label) => {
        setWorkerTask({label: label ?? 'Formateando en segundo plano...', progress: pct});
      },
    })
      .then((res) => {
        if (!controller.signal.aborted) {
          setWorkerResult(res);
          setFileError(null);
        }
      })
      .catch((err) => {
        if (!isAbortError(err)) {
          setFileError('No se pudo formatear el archivo.');
        }
      })
      .finally(() => {
        if (taskAbortRef.current === controller) {
          taskAbortRef.current = null;
          setWorkerTask(null);
        }
      });

    return () => {
      controller.abort();
    };
  }, [useWorker, deferredInput, state.language, state.action, state.indent, state.removeComments]);

  const result: FormatResult = syncResult ??
    workerResult ?? {
      output: '',
      detectedLanguage: state.language === 'auto' ? 'html' : state.language,
      elapsedMs: 0,
    };
  const isUpdating = deferredInput !== state.input || Boolean(workerTask);

  const beforeBytes = useMemo(() => byteSize(deferredInput), [deferredInput]);
  const afterBytes = useMemo(() => byteSize(result.output), [result.output]);
  const inputLines = useMemo(() => countLines(state.input), [state.input]);
  const outputLines = useMemo(() => countLines(result.output), [result.output]);
  const diff = beforeBytes - afterBytes;
  const pct = beforeBytes > 0 ? Math.round((Math.abs(diff) / beforeBytes) * 100) : 0;
  const meta = EXT_MAP[result.detectedLanguage];
  const suffix = state.action === 'minify' ? 'min' : 'limpio';

  const handleOpenFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    const textLimits = getTextLimits();
    if (file.size > textLimits.formatterMaxBytes) {
      setFileError(
        `El archivo supera ${formatLimitMb(textLimits.formatterMaxBytes)} (límite ${textLimits.isMobile ? 'móvil' : 'escritorio'}). Usa uno más liviano para mantener el rendimiento fluido.`,
      );
      return;
    }
    cancelActiveTask();
    const controller = new AbortController();
    taskAbortRef.current = controller;
    setFileError(null);
    setWorkerTask({label: `Leyendo ${file.name}...`, progress: 5});

    try {
      const {text} = await readFileTextInChunks(file, {
        maxBytes: textLimits.formatterMaxBytes,
        signal: controller.signal,
        onProgress: (done, total) => {
          setWorkerTask({
            label: `Leyendo ${file.name}...`,
            progress: Math.round(5 + (done / Math.max(1, total)) * 40),
          });
        },
      });
      if (!controller.signal.aborted) {
        update({input: text});
      }
    } catch (err) {
      if (isAbortError(err)) {
        setFileError('Lectura del archivo cancelada.');
      } else {
        setFileError('No se pudo leer el archivo.');
      }
    } finally {
      if (taskAbortRef.current === controller) {
        taskAbortRef.current = null;
        setWorkerTask(null);
      }
    }
  };

  const handleCopy = async () => {
    if (!result.output) return;
    try {
      await navigator.clipboard.writeText(result.output);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1600);
    } catch {
      // Clipboard unavailable
    }
  };

  const handleDownload = () => {
    if (!result.output) return;
    downloadTextFile(`codigo-${suffix}.${meta.ext}`, result.output, meta.mime);
  };

  const loadSample = () => {
    const target: ResolvedLanguage = state.language === 'auto' ? 'html' : state.language;
    update({input: SAMPLES[target]});
  };

  return (
    <div className="mx-auto w-full max-w-7xl px-4 py-5 sm:px-6 sm:py-7">
      {/* Encabezado compacto estilo mesa IDE */}
      <header className="cosmic-header-banner rounded-2xl p-4 sm:px-5 sm:py-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex min-w-0 items-center gap-3">
            <button
              type="button"
              onClick={onBack}
              className="b3-tab-btn flex min-h-[40px] shrink-0 items-center gap-1.5 rounded-xl border px-3 text-sm font-medium whitespace-nowrap"
              style={{
                backgroundColor: 'var(--bg-surface)',
                borderColor: 'var(--border-hairline)',
                color: 'var(--text-primary)',
              }}
            >
              <ArrowLeft className="h-4 w-4 shrink-0" aria-hidden="true" />
              Inicio
            </button>
            <ToolCosmicIcon id="formatter" cosmicPos="68% 48%" sizeClass="h-10 w-10" />
            <div className="min-w-0">
              <h1 className="cosmos-text-primary truncate text-xl font-bold tracking-tight sm:text-2xl">
                Formateador de código
              </h1>
              <p className="text-xs" style={{color: 'var(--text-muted)'}}>
                Ordena o minifica HTML, CSS, JS y JSON en local
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="b3-tab-btn flex min-h-[40px] items-center gap-1.5 rounded-xl border px-3 text-xs font-semibold whitespace-nowrap sm:text-sm"
              style={{
                backgroundColor: 'var(--bg-surface)',
                borderColor: 'var(--border-hairline)',
                color: 'var(--text-primary)',
              }}
            >
              <Upload className="h-4 w-4 shrink-0" aria-hidden="true" />
              Abrir archivo
            </button>
            <input
              ref={fileInputRef}
              type="file"
              accept=".html,.htm,.css,.js,.mjs,.json,.txt"
              onChange={(e) => {
                void handleOpenFile(e);
              }}
              className="hidden"
              aria-label="Abrir archivo de código local"
            />
            <button
              type="button"
              onClick={loadSample}
              className="b3-tab-btn flex min-h-[40px] items-center gap-1.5 rounded-xl border px-3 text-xs font-semibold whitespace-nowrap sm:text-sm"
              style={{
                backgroundColor: 'var(--bg-surface)',
                borderColor: 'var(--border-hairline)',
                color: 'var(--text-secondary)',
              }}
            >
              <RotateCcw className="h-4 w-4 shrink-0" aria-hidden="true" />
              Ejemplo
            </button>
            <button
              type="button"
              onClick={() => update({input: ''})}
              className="b3-tab-btn flex min-h-[40px] items-center gap-1.5 rounded-xl border px-3 text-xs font-semibold whitespace-nowrap sm:text-sm"
              style={{
                backgroundColor: 'var(--bg-surface)',
                borderColor: 'var(--border-hairline)',
                color: 'var(--text-secondary)',
              }}
            >
              <Trash2 className="h-4 w-4 shrink-0" aria-hidden="true" />
              Limpiar
            </button>
          </div>
        </div>
      </header>

      {/* Franja KPI estilo consola */}
      <div className="b3-stagger mt-4 grid grid-cols-2 gap-2.5 sm:grid-cols-4">
        <div className="b3-kpi-card rounded-xl px-3.5 py-2.5">
          <p className="text-[11px] font-medium" style={{color: 'var(--text-muted)'}}>
            Lenguaje
          </p>
          <p className="mt-0.5 text-sm font-bold sm:text-base" style={{color: 'var(--accent-text)'}}>
            {LANG_NAME[result.detectedLanguage]}
            {state.language === 'auto' && (
              <span className="ml-1.5 text-[11px] font-normal" style={{color: 'var(--text-muted)'}}>
                auto
              </span>
            )}
          </p>
        </div>
        <div className="b3-kpi-card rounded-xl px-3.5 py-2.5">
          <p className="text-[11px] font-medium" style={{color: 'var(--text-muted)'}}>
            Entrada
          </p>
          <p className="font-code mt-0.5 text-sm font-bold sm:text-base" style={{color: 'var(--text-primary)'}}>
            {formatBytes(beforeBytes)}
            <span className="ml-1.5 text-[11px] font-normal" style={{color: 'var(--text-muted)'}}>
              {inputLines} lín.
            </span>
          </p>
        </div>
        <div className="b3-kpi-card rounded-xl px-3.5 py-2.5">
          <p className="text-[11px] font-medium" style={{color: 'var(--text-muted)'}}>
            Salida
          </p>
          <p className="font-code mt-0.5 text-sm font-bold sm:text-base" style={{color: 'var(--text-primary)'}}>
            {formatBytes(afterBytes)}
            <span className="ml-1.5 text-[11px] font-normal" style={{color: 'var(--text-muted)'}}>
              {outputLines} lín.
            </span>
          </p>
        </div>
        <div className="b3-kpi-card rounded-xl px-3.5 py-2.5">
          <p className="text-[11px] font-medium" style={{color: 'var(--text-muted)'}}>
            {isUpdating ? 'Procesando…' : 'Cambio / Tiempo'}
          </p>
          <p
            className="font-code mt-0.5 text-sm font-bold sm:text-base"
            style={{
              color:
                beforeBytes === 0
                  ? 'var(--text-muted)'
                  : diff > 0
                    ? 'var(--success-text)'
                    : diff < 0
                      ? 'var(--warning-text)'
                      : 'var(--text-primary)',
            }}
          >
            {beforeBytes === 0
              ? '—'
              : `${diff > 0 ? `−${pct}%` : diff < 0 ? `+${pct}%` : '0%'} · ${
                  result.elapsedMs < 1 ? result.elapsedMs.toFixed(2) : result.elapsedMs.toFixed(1)
                } ms`}
          </p>
        </div>
      </div>

      <TaskProgressBar task={workerTask} onCancel={cancelActiveTask} className="mt-3" />

      {/* Barra de herramientas unificada */}
      <div className="calm-surface mt-4 flex flex-col gap-3 rounded-2xl p-3 lg:flex-row lg:items-center lg:justify-between">
        <div
          role="tablist"
          aria-label="Lenguaje del código"
          className="b3-hstrip flex gap-1 rounded-xl p-1"
          style={{backgroundColor: 'var(--bg-subtle)'}}
        >
          {LANGUAGES.map((lang) => {
            const active = state.language === lang.id;
            return (
              <button
                key={lang.id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => update({language: lang.id})}
                className="b3-tab-btn min-h-[38px] shrink-0 rounded-lg px-3 text-xs font-semibold whitespace-nowrap sm:text-sm"
                style={{
                  backgroundColor: active ? 'var(--bg-surface)' : 'transparent',
                  color: active ? 'var(--accent-text)' : 'var(--text-secondary)',
                }}
              >
                {lang.label}
              </button>
            );
          })}
        </div>

        <div className="flex flex-wrap items-center gap-2.5 text-xs sm:text-sm">
          <div
            role="group"
            aria-label="Modo de formato"
            className="flex gap-1 rounded-xl p-1"
            style={{backgroundColor: 'var(--bg-subtle)'}}
          >
            {(
              [
                {id: 'beautify', label: 'Limpio'},
                {id: 'minify', label: 'Liviano'},
              ] as ReadonlyArray<{id: FormatAction; label: string}>
            ).map((act) => {
              const active = state.action === act.id;
              return (
                <button
                  key={act.id}
                  type="button"
                  aria-pressed={active}
                  onClick={() => update({action: act.id})}
                  className="b3-tab-btn min-h-[38px] shrink-0 rounded-lg px-3.5 text-xs font-semibold whitespace-nowrap sm:text-sm"
                  style={{
                    backgroundColor: active ? 'var(--accent)' : 'transparent',
                    color: active ? '#FFFFFF' : 'var(--text-secondary)',
                  }}
                >
                  {act.label}
                </button>
              );
            })}
          </div>

          {state.action === 'beautify' && (
            <div className="flex items-center gap-1.5">
              <label htmlFor="fmt-indent" className="font-medium" style={{color: 'var(--text-secondary)'}}>
                Sangría
              </label>
              <select
                id="fmt-indent"
                value={state.indent}
                onChange={(e) => update({indent: e.target.value as IndentStyle})}
                className="min-h-[38px] rounded-xl border px-2.5 text-xs font-semibold sm:text-sm"
                style={{
                  backgroundColor: 'var(--bg-surface)',
                  borderColor: 'var(--border-hairline)',
                  color: 'var(--text-primary)',
                }}
              >
                <option value="2">2 esp.</option>
                <option value="4">4 esp.</option>
                <option value="tab">Tab</option>
              </select>
            </div>
          )}

          <label
            className="flex min-h-[38px] cursor-pointer items-center gap-2 rounded-xl border px-3 font-medium"
            style={{
              backgroundColor: 'var(--bg-surface)',
              borderColor: 'var(--border-hairline)',
              color: 'var(--text-secondary)',
            }}
          >
            <input
              type="checkbox"
              checked={state.removeComments}
              onChange={(e) => update({removeComments: e.target.checked})}
              className="h-4 w-4"
              style={{accentColor: 'var(--accent)'}}
            />
            Quitar comentarios
          </label>
        </div>
      </div>

      {(fileError || result.error) && (
        <div
          role="alert"
          className="b3-panel-in mt-4 rounded-xl px-4 py-3 text-sm font-medium"
          style={{
            backgroundColor: 'var(--danger-bg)',
            color: 'var(--danger-text)',
          }}
        >
          {fileError || result.error}
        </div>
      )}

      {/* Mesa de trabajo dividida IDE */}
      <div className="mt-4 grid grid-cols-1 items-start gap-4 lg:grid-cols-2">
        <section className="calm-surface overflow-hidden rounded-2xl">
          <div
            className="flex items-center justify-between gap-2 border-b px-4 py-2.5"
            style={{
              backgroundColor: 'var(--bg-subtle)',
              borderColor: 'var(--border-hairline)',
            }}
          >
            <label
              htmlFor="fmt-input"
              className="flex items-center gap-2 text-xs font-bold sm:text-sm"
              style={{color: 'var(--text-primary)'}}
            >
              <Code2 className="h-4 w-4 shrink-0" style={{color: 'var(--accent-text)'}} aria-hidden="true" />
              <span className="font-code">entrada.{meta.ext}</span>
            </label>
            <span className="font-code text-xs" style={{color: 'var(--text-muted)'}}>
              {inputLines} lín. · {formatBytes(beforeBytes)}
            </span>
          </div>
          <textarea
            id="fmt-input"
            value={state.input}
            onChange={(e) => update({input: e.target.value})}
            placeholder="Pega aquí tu HTML, CSS, JavaScript o JSON..."
            rows={18}
            spellCheck={false}
            autoCapitalize="none"
            autoCorrect="off"
            className="font-code block w-full resize-y border-0 p-4 text-sm leading-relaxed focus:outline-none"
            style={{
              backgroundColor: 'var(--bg-code)',
              color: 'var(--text-primary)',
            }}
          />
        </section>

        <section className="calm-surface overflow-hidden rounded-2xl lg:sticky lg:top-20">
          <div
            className="flex items-center justify-between gap-2 border-b px-4 py-2.5"
            style={{
              backgroundColor: 'var(--bg-subtle)',
              borderColor: 'var(--border-hairline)',
            }}
          >
            <span
              key={`${result.detectedLanguage}-${state.action}`}
              className="b3-panel-in flex items-center gap-2 text-xs font-bold sm:text-sm"
              style={{color: 'var(--text-primary)'}}
            >
              {state.action === 'minify' ? (
                <Sparkles className="h-4 w-4 shrink-0" style={{color: 'var(--accent-text)'}} aria-hidden="true" />
              ) : (
                <FileCode2 className="h-4 w-4 shrink-0" style={{color: 'var(--accent-text)'}} aria-hidden="true" />
              )}
              <span className="font-code">codigo-{suffix}.{meta.ext}</span>
            </span>
            <span className="font-code text-xs" style={{color: 'var(--text-muted)'}}>
              {outputLines} lín. · {formatBytes(afterBytes)}
            </span>
          </div>

          <textarea
            readOnly
            value={result.output}
            rows={18}
            aria-label="Código formateado"
            placeholder="Aquí aparecerá tu código listo..."
            className="font-code block w-full resize-y border-0 p-4 text-sm leading-relaxed focus:outline-none"
            style={{
              backgroundColor: 'var(--bg-code)',
              color: 'var(--text-primary)',
            }}
          />

          <div
            className="flex flex-wrap gap-2 border-t p-3"
            style={{
              backgroundColor: 'var(--bg-surface)',
              borderColor: 'var(--border-hairline)',
            }}
          >
            <button
              type="button"
              onClick={handleCopy}
              disabled={!result.output}
              className="b3-tab-btn flex min-h-[42px] flex-1 items-center justify-center gap-2 rounded-xl px-4 text-sm font-semibold text-white whitespace-nowrap disabled:opacity-45"
              style={{backgroundColor: 'var(--accent)'}}
            >
              {copied ? (
                <>
                  <Check className="h-4 w-4 shrink-0" aria-hidden="true" />
                  Copiado
                </>
              ) : (
                <>
                  <Copy className="h-4 w-4 shrink-0" aria-hidden="true" />
                  Copiar
                </>
              )}
            </button>
            <button
              type="button"
              onClick={handleDownload}
              disabled={!result.output}
              className="b3-tab-btn flex min-h-[42px] items-center justify-center gap-2 rounded-xl border px-3.5 text-sm font-medium whitespace-nowrap disabled:opacity-45"
              style={{
                backgroundColor: 'var(--bg-canvas)',
                borderColor: 'var(--border-hairline)',
                color: 'var(--text-primary)',
              }}
            >
              <Download className="h-4 w-4 shrink-0" aria-hidden="true" />
              Descargar
            </button>
            <button
              type="button"
              onClick={() => update({input: result.output})}
              disabled={!result.output || result.output === state.input}
              className="b3-tab-btn flex min-h-[42px] items-center justify-center gap-2 rounded-xl border px-3.5 text-sm font-medium whitespace-nowrap disabled:opacity-45"
              style={{
                backgroundColor: 'var(--bg-canvas)',
                borderColor: 'var(--border-hairline)',
                color: 'var(--text-primary)',
              }}
            >
              <Replace className="h-4 w-4 shrink-0" aria-hidden="true" />
              Usar arriba
            </button>
          </div>
        </section>
      </div>

      <details
        className="calm-surface mt-5 rounded-2xl p-4 text-sm"
        style={{color: 'var(--text-secondary)'}}
      >
        <summary className="cursor-pointer font-semibold" style={{color: 'var(--text-primary)'}}>
          ¿Cómo funciona este formateador sin API ni internet?
        </summary>
        <p className="mt-2 leading-relaxed">
          Todo corre en tu propio navegador con JavaScript local en una sola pasada lineal O(n), sin enviar tu código a ningún servidor: detecta el lenguaje por muestra inicial (4 KB), usa el motor nativo <code>JSON.parse/stringify</code> para JSON y recorre carácter por carácter con códigos numéricos para HTML, CSS y JS (respetando comillas, comentarios y bloques <code>&lt;script&gt;</code>/<code>&lt;style&gt;</code>) con sangría en caché y actualización diferida para mantener la escritura fluida.
        </p>
      </details>
    </div>
  );
};
