import React, {lazy, Suspense, useMemo, useState} from 'react';
import {ArrowLeft, BookMarked, Check, Copy, Download, Eye, EyeOff, RotateCcw, Trash2} from 'lucide-react';
import {ToolCosmicIcon} from './ToolCosmicIcon';

const CodeAlmanacPanel = lazy(() =>
  import('./CodeAlmanacPanel').then((m) => ({default: m.CodeAlmanacPanel})),
);
import {
  applyCssInline,
  bundleToSingleHtml,
  convertHtmlToJs,
  extractInlineCss,
  splitSingleHtml,
} from '../lib/codeConverter';
import {copyToClipboard} from '../lib/clipboard';
import {
  byteSize,
  DEFAULT_CONVERTER_STATE,
  downloadTextFile,
  formatBytes,
  type ConvertMode,
  type ConverterState,
  type JsWrapStyle,
} from '../lib/storage';

interface ConverterViewProps {
  state: ConverterState;
  onChange: (next: ConverterState) => void;
  onBack: () => void;
}

const MODES: ReadonlyArray<{id: ConvertMode; label: string}> = [
  {id: 'bundle-single', label: '1. Unir en 1 HTML'},
  {id: 'split-single', label: '2. Separar HTML'},
  {id: 'html-to-js', label: '3. HTML a JS'},
  {id: 'css-to-inline', label: '4. CSS a Inline'},
  {id: 'inline-to-css', label: '5. Inline a CSS'},
];

const JS_STYLES: ReadonlyArray<{id: JsWrapStyle; label: string}> = [
  {id: 'template', label: 'Plantilla literal'},
  {id: 'dom', label: 'Nodos DOM'},
  {id: 'inner-html', label: 'Arreglo de líneas'},
];

export const ConverterView: React.FC<ConverterViewProps> = ({state, onChange, onBack}) => {
  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  const [showPreview, setShowPreview] = useState(false);
  const [showAlmanac, setShowAlmanac] = useState(false);
  const [outputTab, setOutputTab] = useState<'html' | 'css' | 'js'>('html');

  const update = (patch: Partial<ConverterState>) => {
    onChange({...state, ...patch});
  };

  const result = useMemo(() => {
    if (state.mode === 'bundle-single') {
      const html = bundleToSingleHtml(state.htmlInput, state.cssInput, state.jsInput);
      return {primary: html, filename: 'pagina.html', mime: 'text/html', preview: html};
    }

    if (state.mode === 'split-single') {
      const split = splitSingleHtml(state.singleInput);
      return {split, preview: state.singleInput};
    }

    if (state.mode === 'html-to-js') {
      const js = convertHtmlToJs(state.htmlInput, state.jsStyle);
      return {primary: js, filename: 'componente.js', mime: 'text/javascript'};
    }

    if (state.mode === 'css-to-inline') {
      const res = applyCssInline(state.htmlInput, state.cssInput);
      return {
        primary: res.output,
        filename: 'inline.html',
        mime: 'text/html',
        note: `${res.rulesApplied} ${res.rulesApplied === 1 ? 'regla aplicada' : 'reglas aplicadas'}`,
        preview: bundleToSingleHtml(res.output, '', ''),
      };
    }

    const res = extractInlineCss(state.htmlInput);
    return {
      split: {html: res.html, css: res.css, js: ''},
      note: `${res.classesCreated} ${res.classesCreated === 1 ? 'clase creada' : 'clases creadas'}`,
      preview: bundleToSingleHtml(res.html, res.css, ''),
    };
  }, [state]);

  const handleCopy = async (text: string, key: string) => {
    if (!text) return;
    const ok = await copyToClipboard(text);
    if (ok) {
      setCopiedKey(key);
      window.setTimeout(() => setCopiedKey(null), 1600);
    }
  };

  const clearInputs = () => {
    if (state.mode === 'split-single') {
      update({singleInput: ''});
      return;
    }
    update({htmlInput: '', cssInput: '', jsInput: ''});
  };

  const loadSample = () => {
    update({
      htmlInput: DEFAULT_CONVERTER_STATE.htmlInput,
      cssInput: DEFAULT_CONVERTER_STATE.cssInput,
      jsInput: DEFAULT_CONVERTER_STATE.jsInput,
      singleInput: DEFAULT_CONVERTER_STATE.singleInput,
    });
  };

  const hasPreview = Boolean(result.preview);

  return (
    <div className="mx-auto w-full max-w-7xl px-4 py-4 sm:px-6 sm:py-6">
      <div
        className="calm-surface flex flex-wrap items-center justify-between gap-3 rounded-2xl px-4 py-3"
        style={{borderColor: 'var(--border-strong)'}}
      >
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={onBack}
            className="flex min-h-[44px] items-center gap-2 rounded-xl border px-3.5 text-sm font-medium whitespace-nowrap transition-colors"
            style={{
              backgroundColor: 'var(--bg-surface)',
              borderColor: 'var(--border-hairline)',
              color: 'var(--text-primary)',
            }}
          >
            <ArrowLeft className="h-4 w-4 shrink-0" aria-hidden="true" />
            Inicio
          </button>
          <ToolCosmicIcon id="converter" cosmicPos="24% 26%" sizeClass="h-12 w-12" />
          <div>
            <h1 className="cosmos-text-primary text-2xl font-bold tracking-tight sm:text-3xl">
              Convertidor de código
            </h1>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={loadSample}
            className="flex min-h-[44px] items-center gap-2 rounded-xl border px-3.5 text-sm font-medium whitespace-nowrap"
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
            onClick={clearInputs}
            className="flex min-h-[44px] items-center gap-2 rounded-xl border px-3.5 text-sm font-medium whitespace-nowrap"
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

      <div
        role="tablist"
        aria-label="Modo de conversión"
        className="b3-hstrip mt-3 flex gap-1.5 rounded-2xl border p-1.5"
        style={{backgroundColor: 'var(--bg-subtle)', borderColor: 'var(--border-hairline)'}}
      >
        {MODES.map((m) => {
          const active = !showAlmanac && state.mode === m.id;
          return (
            <button
              key={m.id}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => {
                setShowAlmanac(false);
                update({mode: m.id});
              }}
              className="min-h-[44px] shrink-0 rounded-xl px-4 text-sm font-semibold whitespace-nowrap transition-colors"
              style={{
                backgroundColor: active ? 'var(--bg-surface)' : 'transparent',
                color: active ? 'var(--accent-text)' : 'var(--text-secondary)',
              }}
            >
              {m.label}
            </button>
          );
        })}
        <button
          type="button"
          role="tab"
          aria-selected={showAlmanac}
          onClick={() => setShowAlmanac(true)}
          className="inline-flex min-h-[44px] shrink-0 items-center gap-1.5 rounded-xl px-4 text-sm font-semibold whitespace-nowrap transition-colors"
          style={{
            backgroundColor: showAlmanac ? 'var(--bg-surface)' : 'transparent',
            color: showAlmanac ? 'var(--accent-text)' : 'var(--text-secondary)',
          }}
        >
          <BookMarked className="h-4 w-4 shrink-0" aria-hidden="true" />
          Almanaque
        </button>
      </div>

      {showAlmanac ? (
        <Suspense
          fallback={
            <div className="calm-surface mt-6 rounded-3xl p-8 text-center text-sm" style={{color: 'var(--text-secondary)'}}>
              Cargando almanaque de códigos…
            </div>
          }
        >
          <CodeAlmanacPanel
            onSendToConverter={(kind, code) => {
              setShowAlmanac(false);
              if (kind === 'html') {
                update({mode: 'bundle-single', htmlInput: code});
              } else {
                update({mode: 'bundle-single', jsInput: code});
              }
            }}
          />
        </Suspense>
      ) : (
      <>
      {state.mode === 'html-to-js' && (
        <div className="mt-4 flex flex-wrap items-center gap-2">
          <span className="text-sm font-medium" style={{color: 'var(--text-secondary)'}}>
            Formato de salida:
          </span>
          {JS_STYLES.map((js) => {
            const active = state.jsStyle === js.id;
            return (
              <button
                key={js.id}
                type="button"
                onClick={() => update({jsStyle: js.id})}
                className="min-h-[40px] rounded-xl border px-3.5 text-sm font-medium whitespace-nowrap transition-colors"
                style={{
                  backgroundColor: active ? 'var(--accent-soft)' : 'var(--bg-surface)',
                  borderColor: active ? 'var(--accent)' : 'var(--border-hairline)',
                  color: active ? 'var(--accent-text)' : 'var(--text-secondary)',
                }}
              >
                {js.label}
              </button>
            );
          })}
        </div>
      )}

      {state.mode === 'html-to-js' && (
        <p
          className="mt-3 rounded-xl px-4 py-2.5 text-xs font-medium sm:text-sm"
          style={{backgroundColor: 'var(--accent-soft)', color: 'var(--accent-text)'}}
        >
          El Doctor marca innerHTML como riesgo. Este convertidor solo muestra texto (no inyecta HTML en la app); si pegas el JS en tu web, usa textContent cuando sea texto plano.
        </p>
      )}

      <div className="mt-4 grid grid-cols-1 items-start gap-4 lg:grid-cols-2">
        {/* Input side */}
        <div className="flex flex-col gap-3">
          {state.mode === 'split-single' ? (
            <EditorCard
              id="conv-single-in"
              label="Archivo HTML completo"
              value={state.singleInput}
              onChange={(val) => update({singleInput: val})}
              placeholder="Pega aquí un archivo HTML con <style> y <script>..."
              rows={16}
            />
          ) : (
            <>
              <EditorCard
                id="conv-html-in"
                label="HTML"
                value={state.htmlInput}
                onChange={(val) => update({htmlInput: val})}
                placeholder="<section>...</section>"
                rows={state.mode === 'html-to-js' || state.mode === 'inline-to-css' ? 14 : 7}
              />
              {(state.mode === 'bundle-single' || state.mode === 'css-to-inline') && (
                <EditorCard
                  id="conv-css-in"
                  label="CSS"
                  value={state.cssInput}
                  onChange={(val) => update({cssInput: val})}
                  placeholder=".caja { color: #1e5fc9; }"
                  rows={state.mode === 'css-to-inline' ? 7 : 6}
                />
              )}
              {state.mode === 'bundle-single' && (
                <EditorCard
                  id="conv-js-in"
                  label="JavaScript"
                  value={state.jsInput}
                  onChange={(val) => update({jsInput: val})}
                  placeholder="console.log('Listo');"
                  rows={5}
                />
              )}
            </>
          )}
        </div>

        {/* Output side (sticky en escritorio para editar y ver resultado juntos) */}
        <div className="flex flex-col gap-3 lg:sticky lg:top-20">
          {result.split ? (
            <div className="flex flex-col gap-3">
              <div
                role="tablist"
                aria-label="Resultados por archivo"
                className="flex gap-1.5 rounded-2xl p-1.5"
                style={{backgroundColor: 'var(--bg-subtle)'}}
              >
                {(
                  [
                    {id: 'html', label: 'HTML', bytes: byteSize(result.split.html)},
                    {id: 'css', label: 'CSS', bytes: byteSize(result.split.css)},
                    {id: 'js', label: 'JS', bytes: byteSize(result.split.js)},
                  ] as const
                ).map((tab) => {
                  const active = outputTab === tab.id;
                  return (
                    <button
                      key={tab.id}
                      type="button"
                      role="tab"
                      aria-selected={active}
                      onClick={() => setOutputTab(tab.id)}
                      className="flex min-h-[42px] flex-1 items-center justify-center gap-1.5 rounded-xl px-3 text-sm font-semibold whitespace-nowrap transition-colors"
                      style={{
                        backgroundColor: active ? 'var(--bg-surface)' : 'transparent',
                        color: active ? 'var(--accent-text)' : 'var(--text-secondary)',
                      }}
                    >
                      <span>{tab.label}</span>
                      <span className="font-code text-[11px] opacity-75">
                        {formatBytes(tab.bytes)}
                      </span>
                    </button>
                  );
                })}
              </div>

              {outputTab === 'html' && (
                <OutputCard
                  label="HTML limpio"
                  value={result.split.html}
                  filename="index.html"
                  mime="text/html"
                  copied={copiedKey === 'out-html'}
                  onCopy={() => handleCopy(result.split.html, 'out-html')}
                  meta={result.note}
                  rows={14}
                />
              )}
              {outputTab === 'css' && (
                <OutputCard
                  label="CSS extraído"
                  value={result.split.css}
                  filename="estilos.css"
                  mime="text/css"
                  copied={copiedKey === 'out-css'}
                  onCopy={() => handleCopy(result.split.css, 'out-css')}
                  rows={14}
                />
              )}
              {outputTab === 'js' && (
                <OutputCard
                  label="JavaScript extraído"
                  value={result.split.js}
                  filename="script.js"
                  mime="text/javascript"
                  copied={copiedKey === 'out-js'}
                  onCopy={() => handleCopy(result.split.js, 'out-js')}
                  meta={state.mode === 'inline-to-css' ? 'No aplica en Inline a CSS' : undefined}
                  rows={14}
                />
              )}
            </div>
          ) : (
            <OutputCard
              label="Resultado"
              value={result.primary ?? ''}
              filename={result.filename ?? 'salida.txt'}
              mime={result.mime ?? 'text/plain'}
              copied={copiedKey === 'out-primary'}
              onCopy={() => handleCopy(result.primary ?? '', 'out-primary')}
              meta={result.note}
              rows={16}
            />
          )}

          {hasPreview && (
            <div className="calm-surface rounded-2xl p-4">
              <div className="flex items-center justify-between gap-3">
                <span className="text-sm font-semibold" style={{color: 'var(--text-primary)'}}>
                  Vista previa aislada
                </span>
                <button
                  type="button"
                  onClick={() => setShowPreview((p) => !p)}
                  className="flex min-h-[40px] items-center gap-2 rounded-xl border px-3.5 text-sm font-medium whitespace-nowrap"
                  style={{
                    backgroundColor: showPreview ? 'var(--accent-soft)' : 'var(--bg-canvas)',
                    borderColor: showPreview ? 'var(--accent)' : 'var(--border-hairline)',
                    color: showPreview ? 'var(--accent-text)' : 'var(--text-primary)',
                  }}
                >
                  {showPreview ? (
                    <>
                      <EyeOff className="h-4 w-4 shrink-0" aria-hidden="true" />
                      Ocultar
                    </>
                  ) : (
                    <>
                      <Eye className="h-4 w-4 shrink-0" aria-hidden="true" />
                      Mostrar
                    </>
                  )}
                </button>
              </div>
              {showPreview && (
                <iframe
                  title="Vista previa del código convertido"
                  sandbox="allow-scripts"
                  srcDoc={result.preview}
                  className="mt-4 h-64 w-full rounded-xl border bg-white"
                  style={{borderColor: 'var(--border-hairline)'}}
                />
              )}
            </div>
          )}
        </div>
      </div>
      </>
      )}
    </div>
  );
};

interface EditorCardProps {
  id: string;
  label: string;
  value: string;
  onChange: (value: string) => void;
  placeholder: string;
  rows: number;
}

const EditorCard: React.FC<EditorCardProps> = ({id, label, value, onChange, placeholder, rows}) => (
  <div className="calm-surface flex flex-col rounded-2xl p-4">
    <div className="mb-2.5 flex items-center justify-between gap-2">
      <label htmlFor={id} className="text-sm font-semibold" style={{color: 'var(--text-primary)'}}>
        {label}
      </label>
      <span className="font-code text-xs" style={{color: 'var(--text-muted)'}}>
        {formatBytes(byteSize(value))}
      </span>
    </div>
    <textarea
      id={id}
      value={value}
      onChange={(e) => onChange(e.target.value)}
      placeholder={placeholder}
      rows={rows}
      spellCheck={false}
      autoCapitalize="none"
      autoCorrect="off"
      className="font-code w-full resize-y rounded-xl border p-3.5 text-sm leading-relaxed"
      style={{
        backgroundColor: 'var(--bg-code)',
        borderColor: 'var(--border-hairline)',
        color: 'var(--text-primary)',
      }}
    />
  </div>
);

interface OutputCardProps {
  label: string;
  value: string;
  filename: string;
  mime: string;
  copied: boolean;
  onCopy: () => void;
  meta?: string;
  rows: number;
}

const OutputCard: React.FC<OutputCardProps> = ({
  label,
  value,
  filename,
  mime,
  copied,
  onCopy,
  meta,
  rows,
}) => (
  <div className="calm-surface flex flex-col rounded-2xl p-4">
    <div className="mb-2.5 flex flex-wrap items-center justify-between gap-2">
      <div className="flex items-center gap-2">
        <span className="text-sm font-semibold" style={{color: 'var(--text-primary)'}}>
          {label}
        </span>
        {meta && (
          <>
            <span aria-hidden="true" style={{color: 'var(--text-muted)'}}>·</span>
            <span className="text-xs" style={{color: 'var(--text-muted)'}}>{meta}</span>
          </>
        )}
      </div>
      <span className="font-code text-xs" style={{color: 'var(--text-muted)'}}>
        {formatBytes(byteSize(value))}
      </span>
    </div>

    <textarea
      readOnly
      value={value}
      rows={rows}
      aria-label={label}
      placeholder="Aquí aparecerá el resultado..."
      className="font-code w-full resize-y rounded-xl border p-3.5 text-sm leading-relaxed"
      style={{
        backgroundColor: 'var(--bg-code)',
        borderColor: 'var(--border-hairline)',
        color: 'var(--text-primary)',
      }}
    />

    <div className="mt-3 flex flex-wrap gap-2">
      <button
        type="button"
        onClick={onCopy}
        disabled={!value}
        className="flex min-h-[44px] flex-1 items-center justify-center gap-2 rounded-xl px-4 text-sm font-semibold text-white whitespace-nowrap transition-opacity disabled:opacity-45"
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
        onClick={() => downloadTextFile(filename, value, mime)}
        disabled={!value}
        className="flex min-h-[44px] items-center justify-center gap-2 rounded-xl border px-4 text-sm font-medium whitespace-nowrap transition-opacity disabled:opacity-45"
        style={{
          backgroundColor: 'var(--bg-canvas)',
          borderColor: 'var(--border-hairline)',
          color: 'var(--text-primary)',
        }}
      >
        <Download className="h-4 w-4 shrink-0" aria-hidden="true" />
        Descargar
      </button>
    </div>
  </div>
);
