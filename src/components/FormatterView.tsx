import React, {useDeferredValue, useEffect, useMemo, useRef, useState} from 'react';
import {
  ArrowLeft,
  Check,
  Copy,
  Download,
  Replace,
  RotateCcw,
  Save,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import {TaskProgressBar, type WorkerTaskProgress} from './TaskProgressBar';
import {formatLimitMb, getTextLimits, readFileTextInChunks} from '../lib/chunkedText';
import {formatCode, type FormatResult, type ResolvedLanguage} from '../lib/codeFormatter';
import {isAbortError, runWorkerTask} from '../lib/workerRunner';
import type {FormatterWorkerPayload} from '../workers/formatter.worker';
import {
  byteSize,
  downloadTextFile,
  formatBytes,
  type FormatLanguage,
  type FormatterState,
  type IndentStyle,
} from '../lib/storage';

interface FormatterViewProps {
  state: FormatterState;
  onChange: (next: FormatterState) => void;
  onBack: () => void;
  onSaveToVfs?: (filename: string, content: string) => void;
  compactOs?: boolean;
}

const LANGUAGES: ReadonlyArray<{id: FormatLanguage; label: string}> = [
  {id: 'auto', label: 'Auto'},
  {id: 'html', label: 'HTML'},
  {id: 'css', label: 'CSS'},
  {id: 'js', label: 'JS'},
  {id: 'json', label: 'JSON'},
];

const SAMPLES: Record<ResolvedLanguage, string> = {
  html: `<!doctype html><html lang="es"><head><meta charset="UTF-8"><title>Demo</title><style>body{margin:0;background:#0b1730;color:#f1f5f9}</style></head><body><main><h1>Hola mundo</h1><p>Código listo.</p></main></body></html>`,
  css: `.tarjeta{background:#16294d;border:1px solid #38bdf8;border-radius:14px;padding:16px;color:#f1f5f9;}`,
  js: `function saludar(n){if(!n)return 'Hola';return 'Hola, '+n;} console.log(saludar('Blue Codet'));`,
  json: `{"proyecto":"Blue Codet OS","modo":"local","modulos":["Mis Archivos","JSON Formatter","Aprende","Ajustes"],"offline":true}`,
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
  let n = 1;
  for (let i = 0; i < text.length; i += 1) if (text.charCodeAt(i) === 10) n += 1;
  return n;
}

export const FormatterView: React.FC<FormatterViewProps> = ({
  state,
  onChange,
  onBack,
  onSaveToVfs,
  compactOs = false,
}) => {
  const [copied, setCopied] = useState(false);
  const [savedVfs, setSavedVfs] = useState(false);
  const [fileError, setFileError] = useState<string | null>(null);
  const [workerTask, setWorkerTask] = useState<WorkerTaskProgress | null>(null);
  const [workerResult, setWorkerResult] = useState<FormatResult | null>(null);
  const [openMenu, setOpenMenu] = useState<'archivo' | 'editar' | 'ver' | 'ayuda' | null>(null);
  const [showHelp, setShowHelp] = useState(false);
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const taskAbortRef = useRef<AbortController | null>(null);
  const menuBarRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!openMenu) return;
    const onDown = (e: MouseEvent) => {
      if (menuBarRef.current && !menuBarRef.current.contains(e.target as Node)) setOpenMenu(null);
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpenMenu(null);
    };
    document.addEventListener('mousedown', onDown);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('mousedown', onDown);
      document.removeEventListener('keydown', onKey);
    };
  }, [openMenu]);

  const workerThreshold = useMemo(() => (getTextLimits().isMobile ? 6_000 : 12_000), []);
  const update = (patch: Partial<FormatterState>) => onChange({...state, ...patch});

  const cancelActiveTask = () => {
    const had = Boolean(taskAbortRef.current);
    taskAbortRef.current?.abort();
    taskAbortRef.current = null;
    setWorkerTask(null);
    if (had) setFileError('Formateo cancelado.');
  };

  useEffect(() => () => taskAbortRef.current?.abort(), []);

  const deferredInput = useDeferredValue(state.input);
  const useWorker = deferredInput.length >= workerThreshold;

  const syncResult = useMemo<FormatResult | null>(() => {
    if (useWorker) return null;
    return formatCode(deferredInput, state.language, state.action, state.indent, state.removeComments);
  }, [useWorker, deferredInput, state.language, state.action, state.indent, state.removeComments]);

  useEffect(() => {
    if (!useWorker) return;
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
      label: state.action === 'minify' ? 'Minificando…' : 'Formateando…',
      progress: 12,
    });
    void runWorkerTask<FormatterWorkerPayload, FormatResult>({
      createWorker: () => new Worker(new URL('../workers/formatter.worker.ts', import.meta.url), {type: 'module'}),
      payload,
      signal: controller.signal,
      fallback: () => formatCode(payload.input, payload.language, payload.action, payload.indent, payload.removeComments),
      onProgress: (pct, label) => setWorkerTask({label: label ?? 'Procesando…', progress: pct}),
    })
      .then((res) => { if (!controller.signal.aborted) { setWorkerResult(res); setFileError(null); } })
      .catch((err) => { if (!isAbortError(err)) setFileError('No se pudo formatear el archivo.'); })
      .finally(() => { if (taskAbortRef.current === controller) { taskAbortRef.current = null; setWorkerTask(null); } });
    return () => controller.abort();
  }, [useWorker, deferredInput, state.language, state.action, state.indent, state.removeComments]);

  const result: FormatResult = syncResult ?? workerResult ?? {
    output: '',
    detectedLanguage: state.language === 'auto' ? 'json' : state.language,
    elapsedMs: 0,
  };
  const isUpdating = deferredInput !== state.input || Boolean(workerTask);
  const beforeBytes = useMemo(() => byteSize(deferredInput), [deferredInput]);
  const afterBytes = useMemo(() => byteSize(result.output), [result.output]);
  const meta = EXT_MAP[result.detectedLanguage];
  const suffix = state.action === 'minify' ? 'min' : 'limpio';

  const handleOpenFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    const limits = getTextLimits();
    if (file.size > limits.formatterMaxBytes) {
      setFileError(`Supera ${formatLimitMb(limits.formatterMaxBytes)}. Usa un archivo más liviano.`);
      return;
    }
    cancelActiveTask();
    const controller = new AbortController();
    taskAbortRef.current = controller;
    setFileError(null);
    setWorkerTask({label: `Leyendo ${file.name}…`, progress: 5});
    try {
      const {text} = await readFileTextInChunks(file, {
        maxBytes: limits.formatterMaxBytes,
        signal: controller.signal,
        onProgress: (done, total) => setWorkerTask({label: `Leyendo ${file.name}…`, progress: Math.round(5 + (done / Math.max(1, total)) * 40)}),
      });
      if (!controller.signal.aborted) update({input: text});
    } catch (err) {
      setFileError(isAbortError(err) ? 'Lectura cancelada.' : 'No se pudo leer el archivo.');
    } finally {
      if (taskAbortRef.current === controller) { taskAbortRef.current = null; setWorkerTask(null); }
    }
  };

  const handleCopy = async () => {
    if (!result.output) return;
    try {
      await navigator.clipboard.writeText(result.output);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1600);
    } catch { /* ignore */ }
  };

  const handleDownload = () => {
    if (result.output) downloadTextFile(`codigo-${suffix}.${meta.ext}`, result.output, meta.mime);
  };

  const loadSample = () => update({input: SAMPLES[state.language === 'auto' ? 'json' : state.language]});

  const handleSaveVfs = () => {
    if (!onSaveToVfs || !state.input.trim()) return;
    onSaveToVfs(`formateado.${state.language === 'auto' ? meta.ext : state.language}`, result.output || state.input);
    setSavedVfs(true);
    window.setTimeout(() => setSavedVfs(false), 1800);
  };

  const codeText = result.output || state.input;
  const lineCount = Math.max(12, Math.min(200, countLines(codeText)));
  const menuItem = (label: string, onClick: () => void, active?: boolean, disabled?: boolean) => (
    <button
      type="button"
      disabled={disabled}
      onClick={() => { onClick(); setOpenMenu(null); }}
      className="bcos-row justify-between disabled:opacity-40"
    >
      <span className="whitespace-nowrap">{label}</span>
      {active && <Check className="h-3 w-3 shrink-0" style={{color: '#38BDF8'}} aria-hidden="true" />}
    </button>
  );

  return (
    <div
      className={`flex flex-col ${
        compactOs ? 'bcos-fill-clip' : 'mx-auto my-4 w-full max-w-6xl overflow-hidden rounded-2xl border border-white/10'
      }`}
      style={{color: '#F1F5F9', minHeight: compactOs ? undefined : 384}}
    >
      <input
        ref={fileInputRef}
        type="file"
        accept=".html,.htm,.css,.js,.mjs,.json,.txt"
        onChange={(e) => { void handleOpenFile(e); }}
        className="hidden"
        aria-label="Abrir archivo de código local"
      />

      {/* Barra de menús estilo IDE de escritorio */}
      <div ref={menuBarRef} role="menubar" aria-label="Menús del formateador" className="bcos-bar relative z-20 h-9 shrink-0 justify-between px-2">
        <div className="flex items-center gap-0.5">
          {!compactOs && (
            <button type="button" onClick={onBack} className="bcos-act mr-1.5" aria-label="Volver al inicio">
              <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />Inicio
            </button>
          )}
          {(['archivo', 'editar', 'ver', 'ayuda'] as const).map((m) => (
            <div key={m} className="relative">
              <button
                type="button"
                role="menuitem"
                aria-expanded={openMenu === m}
                onClick={() => setOpenMenu((cur) => (cur === m ? null : m))}
                className={`rounded px-2 py-1 text-xs font-semibold capitalize ${openMenu === m ? 'bcos-row--on' : ''}`}
                style={{color: openMenu === m ? '#FFFFFF' : '#CBD5E1'}}
              >
                {m}
              </button>
              {openMenu === m && (
                <div className="bcos-pane absolute top-8 left-0 z-30 rounded-lg border p-1 shadow-2xl" style={{borderColor: 'rgba(56,189,248,0.4)', minWidth: 176}}>
                  {m === 'archivo' && (
                    <>
                      {menuItem('Abrir archivo…', () => fileInputRef.current?.click())}
                      {onSaveToVfs && menuItem(savedVfs ? 'Guardado en VFS' : 'Guardar en VFS', handleSaveVfs, savedVfs, !state.input.trim())}
                      {menuItem('Cargar ejemplo', loadSample)}
                      {menuItem('Descargar salida', handleDownload, false, !result.output)}
                      {menuItem('Limpiar todo', () => update({input: ''}), false, !state.input)}
                    </>
                  )}
                  {m === 'editar' && (
                    <>
                      {menuItem('Limpio (formatear)', () => update({action: 'beautify'}), state.action === 'beautify')}
                      {menuItem('Liviano (minificar)', () => update({action: 'minify'}), state.action === 'minify')}
                      {menuItem('Quitar comentarios', () => update({removeComments: !state.removeComments}), state.removeComments)}
                      {menuItem(copied ? 'Salida copiada' : 'Copiar salida', () => { void handleCopy(); }, copied, !result.output)}
                      {menuItem('Usar salida arriba', () => update({input: result.output}), false, !result.output || result.output === state.input)}
                    </>
                  )}
                  {m === 'ver' && (
                    <>
                      {LANGUAGES.map((l) => menuItem(`Lenguaje: ${l.label}`, () => update({language: l.id}), state.language === l.id))}
                      <div className="my-1 border-t border-white/10" />
                      {(['2', '4', 'tab'] as IndentStyle[]).map((ind) =>
                        menuItem(`Sangría: ${ind === 'tab' ? 'Tab' : `${ind} esp.`}`, () => update({indent: ind}), state.indent === ind),
                      )}
                    </>
                  )}
                  {m === 'ayuda' && menuItem('Cómo funciona offline', () => setShowHelp((v) => !v), showHelp)}
                </div>
              )}
            </div>
          ))}
        </div>

        <span className="font-code hidden text-[11px] tabular-nums sm:inline" style={{color: '#7DD3FC'}}>
          {LANG_NAME[result.detectedLanguage]} · {formatBytes(beforeBytes)} → {formatBytes(afterBytes)}
          {isUpdating ? ' · …' : ''}
        </span>
      </div>

      <TaskProgressBar task={workerTask} onCancel={cancelActiveTask} className="mx-2 mt-1.5" />

      {(fileError || result.error) && (
        <div role="alert" className="shrink-0 border-b px-3 py-1.5 text-[11px] font-semibold" style={{background: 'var(--danger-bg)', color: 'var(--danger-text)', borderColor: 'var(--danger-text)'}}>
          {fileError || result.error}
        </div>
      )}

      {showHelp && (
        <div className="bcos-bar justify-between px-3 py-2 text-[11px]" style={{color: '#CBD5E1'}}>
          <span>Formatea o minifica HTML, CSS, JS y JSON en local en una sola pasada O(n), sin servidores ni APIs.</span>
          <button type="button" onClick={() => setShowHelp(false)} aria-label="Cerrar ayuda" className="bcos-win-ctrl">
            <X className="h-3 w-3" aria-hidden="true" />
          </button>
        </div>
      )}

      {/* Mesa IDE de 3 paneles fiel a referencia #1: Editor numerado (izq) + Input/Output apilados (der) */}
      <div className="bcos-split-ide grid min-h-0 flex-1 grid-cols-1 gap-px" style={{background: 'rgba(56,189,248,0.16)'}}>
        <section className="bcos-pane flex min-h-48 min-w-0 flex-col">
          <div className="bcos-bar h-7 shrink-0 justify-between px-2.5">
            <span className="font-code text-[11px] font-bold" style={{color: '#7DD3FC'}}>
              {LANG_NAME[result.detectedLanguage].toUpperCase()}
            </span>
            <span className="font-code text-[10px] tabular-nums" style={{color: '#94A3B8'}}>
              {countLines(codeText)} lín.
            </span>
          </div>
          <div className="flex min-h-0 flex-1 overflow-auto">
            <pre aria-hidden="true" className="font-code w-8 shrink-0 border-r border-white/10 py-2 pr-1.5 text-right text-[11px] leading-5 select-none tabular-nums" style={{color: '#64748B', background: 'rgba(4,10,24,0.45)'}}>
              {Array.from({length: lineCount}, (_, i) => i + 1).join('\n')}
            </pre>
            <textarea
              readOnly
              value={codeText}
              onClick={() => { if (!state.input) document.getElementById('fmt-os-input')?.focus(); }}
              placeholder={'{\n  "sistema": "Blue Codet OS",\n  "offline": true\n}'}
              spellCheck={false}
              aria-label="Vista numerada del código formateado"
              className="font-code min-h-0 w-full flex-1 resize-none border-0 bg-transparent p-2 text-[11px] leading-5 outline-none"
              style={{color: '#BAE6FD'}}
            />
          </div>
        </section>

        <div className="grid min-h-48 min-w-0 grid-rows-2 gap-px" style={{background: 'rgba(56,189,248,0.16)'}}>
          <section className="bcos-pane flex min-h-0 flex-col">
            <div className="bcos-bar h-7 shrink-0 justify-between px-2.5">
              <label htmlFor="fmt-os-input" className="text-[11px] font-semibold">Input</label>
              <div className="flex items-center gap-0.5">
                <button type="button" onClick={() => fileInputRef.current?.click()} title="Abrir archivo" aria-label="Abrir archivo" className="bcos-win-ctrl">
                  <Upload className="h-3 w-3" aria-hidden="true" />
                </button>
                <button type="button" onClick={loadSample} title="Cargar ejemplo" aria-label="Cargar ejemplo" className="bcos-win-ctrl">
                  <RotateCcw className="h-3 w-3" aria-hidden="true" />
                </button>
                <button type="button" onClick={() => update({input: ''})} title="Limpiar" aria-label="Limpiar entrada" className="bcos-win-ctrl">
                  <Trash2 className="h-3 w-3" aria-hidden="true" />
                </button>
              </div>
            </div>
            <textarea
              id="fmt-os-input"
              value={state.input}
              onChange={(e) => update({input: e.target.value})}
              placeholder="Pega código JSON, HTML, CSS o JS…"
              spellCheck={false}
              className="font-code min-h-0 flex-1 resize-none border-0 bg-transparent p-2 text-[11px] leading-5 outline-none"
              style={{color: '#F1F5F9'}}
            />
          </section>

          <section className="bcos-pane flex min-h-0 flex-col">
            <div className="bcos-bar h-7 shrink-0 justify-between px-2.5">
              <span className="text-[11px] font-semibold">Output</span>
              <div className="flex items-center gap-0.5">
                {onSaveToVfs && (
                  <button type="button" onClick={handleSaveVfs} disabled={!state.input.trim()} title="Guardar en VFS" aria-label="Guardar en VFS" className="bcos-win-ctrl disabled:opacity-35">
                    {savedVfs ? <Check className="h-3 w-3" style={{color: '#34D399'}} aria-hidden="true" /> : <Save className="h-3 w-3" aria-hidden="true" />}
                  </button>
                )}
                <button type="button" onClick={() => void handleCopy()} disabled={!result.output} title="Copiar" aria-label="Copiar salida" className="bcos-win-ctrl disabled:opacity-35">
                  {copied ? <Check className="h-3 w-3" style={{color: '#34D399'}} aria-hidden="true" /> : <Copy className="h-3 w-3" aria-hidden="true" />}
                </button>
                <button type="button" onClick={handleDownload} disabled={!result.output} title="Descargar" aria-label="Descargar salida" className="bcos-win-ctrl disabled:opacity-35">
                  <Download className="h-3 w-3" aria-hidden="true" />
                </button>
                <button type="button" onClick={() => update({input: result.output})} disabled={!result.output || result.output === state.input} title="Aplicar arriba" aria-label="Usar salida como entrada" className="bcos-win-ctrl disabled:opacity-35">
                  <Replace className="h-3 w-3" aria-hidden="true" />
                </button>
              </div>
            </div>
            <textarea
              readOnly
              value={result.output}
              aria-label="Salida formateada"
              placeholder="Resultado formateado…"
              className="font-code min-h-0 flex-1 resize-none border-0 bg-transparent p-2 text-[11px] leading-5 outline-none"
              style={{color: '#7DD3FC'}}
            />
          </section>
        </div>
      </div>
    </div>
  );
};
