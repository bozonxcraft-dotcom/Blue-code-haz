import React, {useMemo, useState} from 'react';
import {
  ArrowUpRight,
  BookMarked,
  Check,
  Copy,
  EyeOff,
  Play,
  Search,
  Terminal,
} from 'lucide-react';
import {copyToClipboard} from '../lib/clipboard';
import {
  ALMANAC_LANGUAGES,
  type AlmanacLanguage,
  type AlmanacLanguageId,
  type AlmanacLevel,
  type AlmanacRecipe,
} from '../lib/codeAlmanac';

interface CodeAlmanacPanelProps {
  onSendToConverter?: (kind: 'html' | 'js', code: string) => void;
}

const CATEGORIES = ['Todas', 'Web', 'Propósito general', 'Sistemas', 'Datos'] as const;

function buildPreviewDoc(langId: AlmanacLanguageId, code: string): string {
  if (langId === 'HTML') {
    return `<!doctype html><html lang="es"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><style>body{margin:16px;font-family:system-ui,-apple-system,sans-serif;color:#0f223d;background:#ffffff;line-height:1.5}button{padding:8px 14px;border-radius:8px;border:1px solid #1e5fc9;background:#1e5fc9;color:#fff;font-weight:600;cursor:pointer}</style></head><body>${code}</body></html>`;
  }
  const safeCode = code.replace(/<\/script/gi, '<\\/script');
  return `<!doctype html><html lang="es"><head><meta charset="utf-8"><style>body{margin:0;padding:14px;font-family:ui-monospace,SFMono-Regular,Menlo,monospace;font-size:13px;line-height:1.55;background:#0b1626;color:#dbeafe}#label{color:#7dd3fc;font-size:11px;font-weight:700;letter-spacing:.04em;margin-bottom:8px}#out{margin:0;white-space:pre-wrap;word-break:break-word}.err{color:#fca5a5}</style></head><body><div id="label">CONSOLA JS (SANDBOX LOCAL)</div><pre id="out"></pre><script>(function(){var o=document.getElementById('out');function write(cls,args){var line=Array.prototype.map.call(args,function(a){if(typeof a==='object'){try{return JSON.stringify(a);}catch(e){return String(a);}}return String(a);}).join(' ');var s=document.createElement('span');if(cls)s.className=cls;s.textContent=line+'\\n';o.appendChild(s);}console.log=function(){write('',arguments);};console.warn=function(){write('',arguments);};console.error=function(){write('err',arguments);};try{${safeCode}}catch(e){write('err',['Error:',e&&e.message?e.message:String(e)]);}})();</script></body></html>`;
}

function levelBadgeStyle(level: AlmanacLevel): React.CSSProperties {
  if (level === 'Esencial') {
    return {backgroundColor: 'var(--success-bg)', color: 'var(--success-text)'};
  }
  if (level === 'Intermedio') {
    return {backgroundColor: 'var(--accent-soft)', color: 'var(--accent-text)'};
  }
  return {backgroundColor: 'var(--warning-bg)', color: 'var(--warning-text)'};
}

export const CodeAlmanacPanel: React.FC<CodeAlmanacPanelProps> = ({onSendToConverter}) => {
  const [category, setCategory] = useState<(typeof CATEGORIES)[number]>('Todas');
  const [query, setQuery] = useState('');
  const [selectedLangId, setSelectedLangId] = useState<AlmanacLanguageId>('HTML');
  const [selectedRecipeId, setSelectedRecipeId] = useState<string>(ALMANAC_LANGUAGES[0].recipes[0].id);
  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  const [previewActive, setPreviewActive] = useState(false);

  const visibleLanguages = useMemo(() => {
    const needle = query.trim().toLowerCase();
    return ALMANAC_LANGUAGES.filter((lang) => {
      if (category !== 'Todas' && lang.category !== category) return false;
      if (!needle) return true;
      if (
        lang.id.toLowerCase().includes(needle) ||
        lang.overview.toLowerCase().includes(needle) ||
        lang.category.toLowerCase().includes(needle)
      ) {
        return true;
      }
      return lang.recipes.some(
        (r) =>
          r.title.toLowerCase().includes(needle) ||
          r.summary.toLowerCase().includes(needle) ||
          r.code.toLowerCase().includes(needle),
      );
    });
  }, [category, query]);

  const activeLang: AlmanacLanguage = useMemo(() => {
    const found = visibleLanguages.find((l) => l.id === selectedLangId);
    return found ?? visibleLanguages[0] ?? ALMANAC_LANGUAGES[0];
  }, [selectedLangId, visibleLanguages]);

  const activeRecipe: AlmanacRecipe = useMemo(() => {
    const found = activeLang.recipes.find((r) => r.id === selectedRecipeId);
    return found ?? activeLang.recipes[0];
  }, [activeLang, selectedRecipeId]);

  const handleSelectLanguage = (lang: AlmanacLanguage) => {
    setSelectedLangId(lang.id);
    setSelectedRecipeId(lang.recipes[0].id);
    setPreviewActive(false);
  };

  const handleSelectRecipe = (recipe: AlmanacRecipe) => {
    setSelectedRecipeId(recipe.id);
    setPreviewActive(false);
  };

  const handleCopy = async (text: string, key: string) => {
    const ok = await copyToClipboard(text);
    if (ok) {
      setCopiedKey(key);
      window.setTimeout(() => setCopiedKey(null), 1600);
    }
  };

  const canSendToConverter =
    Boolean(onSendToConverter) && (activeLang.id === 'HTML' || activeLang.id === 'JavaScript');

  return (
    <section aria-label="Almanaque de códigos" className="mt-6 space-y-5">
      {/* Cabecera compacta + buscador */}
      <div className="calm-surface rounded-3xl p-5 sm:p-6">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="flex items-start gap-3">
            <span
              className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl"
              style={{backgroundColor: 'var(--accent-soft)', color: 'var(--accent-text)'}}
            >
              <BookMarked className="h-5 w-5" aria-hidden="true" />
            </span>
            <div>
              <h2 className="text-lg font-bold tracking-tight sm:text-xl" style={{color: 'var(--text-primary)'}}>
                Almanaque de códigos
              </h2>
              <p className="mt-1 text-xs leading-relaxed sm:text-sm" style={{color: 'var(--text-secondary)'}}>
                10 lenguajes y 30 ejemplos prácticos listos para copiar, estudiar o probar en vivo (HTML y JS). Funciona 100% sin internet.
              </p>
            </div>
          </div>

          <div
            className="rounded-xl border px-3 py-1.5 text-xs font-semibold whitespace-nowrap"
            style={{
              backgroundColor: 'var(--success-bg)',
              borderColor: 'var(--border-hairline)',
              color: 'var(--success-text)',
            }}
          >
            Offline · Sin APIs
          </div>
        </div>

        <div className="mt-5 flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
          <div className="flex flex-wrap gap-1.5">
            {CATEGORIES.map((cat) => {
              const active = category === cat;
              return (
                <button
                  key={cat}
                  type="button"
                  onClick={() => {
                    setCategory(cat);
                    setPreviewActive(false);
                  }}
                  aria-pressed={active}
                  className="min-h-[38px] rounded-xl border px-3 text-xs font-semibold whitespace-nowrap transition-colors"
                  style={{
                    backgroundColor: active ? 'var(--accent)' : 'var(--bg-subtle)',
                    borderColor: active ? 'var(--accent)' : 'var(--border-hairline)',
                    color: active ? '#FFFFFF' : 'var(--text-secondary)',
                  }}
                >
                  {cat}
                </button>
              );
            })}
          </div>

          <label className="relative flex w-full items-center lg:max-w-xs">
            <Search
              className="pointer-events-none absolute left-3 h-4 w-4"
              style={{color: 'var(--text-muted)'}}
              aria-hidden="true"
            />
            <input
              type="search"
              value={query}
              onChange={(e) => {
                setQuery(e.target.value);
                setPreviewActive(false);
              }}
              placeholder="Buscar lenguaje, concepto o código…"
              aria-label="Buscar en el almanaque de códigos"
              className="min-h-[42px] w-full rounded-xl border pr-3 pl-9 text-sm"
              style={{
                backgroundColor: 'var(--bg-code)',
                borderColor: 'var(--border-hairline)',
                color: 'var(--text-primary)',
              }}
            />
          </label>
        </div>
      </div>

      {/* Layout principal: lista de lenguajes + ficha detallada */}
      {visibleLanguages.length === 0 ? (
        <div className="calm-surface rounded-3xl p-8 text-center">
          <p className="text-sm font-semibold" style={{color: 'var(--text-primary)'}}>
            No encontramos coincidencias para «{query}».
          </p>
          <button
            type="button"
            onClick={() => {
              setQuery('');
              setCategory('Todas');
            }}
            className="mt-3 min-h-[40px] rounded-xl px-4 text-xs font-bold text-white"
            style={{backgroundColor: 'var(--accent)'}}
          >
            Mostrar los 10 lenguajes
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
          {/* Selector de lenguajes */}
          <aside className="space-y-2 lg:col-span-4">
            <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-1">
              {visibleLanguages.map((lang) => {
                const isSelected = lang.id === activeLang.id;
                return (
                  <button
                    key={lang.id}
                    type="button"
                    onClick={() => handleSelectLanguage(lang)}
                    aria-pressed={isSelected}
                    className="calm-surface flex flex-col items-start rounded-2xl p-3.5 text-left transition-all"
                    style={{
                      backgroundColor: isSelected ? 'var(--accent-soft)' : 'var(--bg-surface)',
                      borderColor: isSelected ? 'var(--accent)' : 'var(--border-hairline)',
                    }}
                  >
                    <div className="flex w-full items-center justify-between gap-2">
                      <span
                        className="text-sm font-bold"
                        style={{color: isSelected ? 'var(--accent-text)' : 'var(--text-primary)'}}
                      >
                        {lang.id}
                      </span>
                      <span
                        className="font-code text-[11px] font-medium"
                        style={{color: 'var(--text-muted)'}}
                      >
                        {lang.recipes.length} ej.
                      </span>
                    </div>
                    <span className="mt-0.5 text-xs" style={{color: 'var(--text-secondary)'}}>
                      {lang.shortTag} · {lang.category}
                    </span>
                  </button>
                );
              })}
            </div>
          </aside>

          {/* Detalle del lenguaje y sus 3 recetas */}
          <article className="calm-surface flex min-w-0 flex-col gap-5 rounded-3xl p-5 sm:p-6 lg:col-span-8">
            <div className="flex flex-wrap items-start justify-between gap-3 border-b pb-4" style={{borderColor: 'var(--border-hairline)'}}>
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <h3 className="text-xl font-bold tracking-tight sm:text-2xl" style={{color: 'var(--text-primary)'}}>
                    {activeLang.id}
                  </h3>
                  <span
                    className="font-code rounded-lg px-2 py-0.5 text-xs font-semibold"
                    style={{backgroundColor: 'var(--bg-subtle)', color: 'var(--accent-text)'}}
                  >
                    {activeLang.filename}
                  </span>
                </div>
                <p className="mt-1.5 text-sm leading-relaxed" style={{color: 'var(--text-secondary)'}}>
                  {activeLang.overview}
                </p>
              </div>
              <span
                className="inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-semibold"
                style={{
                  backgroundColor: activeLang.runnable ? 'var(--success-bg)' : 'var(--bg-subtle)',
                  color: activeLang.runnable ? 'var(--success-text)' : 'var(--text-secondary)',
                }}
              >
                <Terminal className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                {activeLang.runnable ? 'Probable en vivo' : 'Ejecución local'}
              </span>
            </div>

            {/* Cómo ejecutar */}
            <div
              className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border px-3.5 py-2.5"
              style={{backgroundColor: 'var(--bg-subtle)', borderColor: 'var(--border-hairline)'}}
            >
              <p className="font-code text-xs leading-relaxed" style={{color: 'var(--text-primary)'}}>
                <strong style={{color: 'var(--accent-text)'}}>Uso:</strong> {activeLang.runHint}
              </p>
              <button
                type="button"
                onClick={() => void handleCopy(activeLang.runHint, `run-${activeLang.id}`)}
                className="inline-flex min-h-[32px] items-center gap-1.5 rounded-lg border px-2.5 text-xs font-semibold whitespace-nowrap"
                style={{
                  backgroundColor: 'var(--bg-surface)',
                  borderColor: 'var(--border-hairline)',
                  color: 'var(--text-secondary)',
                }}
              >
                {copiedKey === `run-${activeLang.id}` ? (
                  <>
                    <Check className="h-3.5 w-3.5" aria-hidden="true" />
                    Copiado
                  </>
                ) : (
                  <>
                    <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                    Copiar comando
                  </>
                )}
              </button>
            </div>

            {/* Selector de receta dentro del lenguaje */}
            <div role="tablist" aria-label={`Ejemplos de ${activeLang.id}`} className="flex flex-wrap gap-2">
              {activeLang.recipes.map((recipe) => {
                const active = recipe.id === activeRecipe.id;
                return (
                  <button
                    key={recipe.id}
                    type="button"
                    role="tab"
                    aria-selected={active}
                    onClick={() => handleSelectRecipe(recipe)}
                    className="min-h-[40px] rounded-xl border px-3.5 text-xs font-semibold transition-colors sm:text-sm"
                    style={{
                      backgroundColor: active ? 'var(--accent-soft)' : 'var(--bg-canvas)',
                      borderColor: active ? 'var(--accent)' : 'var(--border-hairline)',
                      color: active ? 'var(--accent-text)' : 'var(--text-secondary)',
                    }}
                  >
                    {recipe.title}
                  </button>
                );
              })}
            </div>

            {/* Detalle de la receta */}
            <div className="space-y-3">
              <div className="flex flex-wrap items-center gap-2">
                <h4 className="text-base font-bold" style={{color: 'var(--text-primary)'}}>
                  {activeRecipe.title}
                </h4>
                <span
                  className="rounded-lg px-2 py-0.5 text-xs font-bold"
                  style={levelBadgeStyle(activeRecipe.level)}
                >
                  {activeRecipe.level}
                </span>
              </div>
              <p className="text-sm leading-relaxed" style={{color: 'var(--text-secondary)'}}>
                {activeRecipe.summary}
              </p>

              <pre
                className="font-code overflow-x-auto rounded-2xl border p-4 text-xs leading-relaxed whitespace-pre-wrap sm:text-sm"
                style={{
                  backgroundColor: 'var(--bg-code)',
                  borderColor: 'var(--border-hairline)',
                  color: 'var(--text-primary)',
                }}
              >
                <code>{activeRecipe.code}</code>
              </pre>

              <p
                className="rounded-xl px-3.5 py-2.5 text-xs leading-relaxed sm:text-sm"
                style={{backgroundColor: 'var(--bg-subtle)', color: 'var(--text-secondary)'}}
              >
                <strong style={{color: 'var(--accent-text)'}}>Consejo:</strong> {activeRecipe.tip}
              </p>
            </div>

            {/* Acciones */}
            <div className="flex flex-wrap gap-2.5 pt-1">
              <button
                type="button"
                onClick={() => void handleCopy(activeRecipe.code, `code-${activeRecipe.id}`)}
                className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-xl px-4 text-sm font-semibold text-white whitespace-nowrap"
                style={{backgroundColor: 'var(--accent)'}}
              >
                {copiedKey === `code-${activeRecipe.id}` ? (
                  <>
                    <Check className="h-4 w-4 shrink-0" aria-hidden="true" />
                    Copiado
                  </>
                ) : (
                  <>
                    <Copy className="h-4 w-4 shrink-0" aria-hidden="true" />
                    Copiar código
                  </>
                )}
              </button>

              {activeLang.runnable && (
                <button
                  type="button"
                  onClick={() => setPreviewActive((prev) => !prev)}
                  className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-xl border px-4 text-sm font-semibold whitespace-nowrap"
                  style={{
                    backgroundColor: previewActive ? 'var(--accent-soft)' : 'var(--bg-surface)',
                    borderColor: previewActive ? 'var(--accent)' : 'var(--border-hairline)',
                    color: previewActive ? 'var(--accent-text)' : 'var(--text-primary)',
                  }}
                >
                  {previewActive ? (
                    <>
                      <EyeOff className="h-4 w-4 shrink-0" aria-hidden="true" />
                      Ocultar prueba
                    </>
                  ) : (
                    <>
                      <Play className="h-4 w-4 shrink-0" aria-hidden="true" />
                      Probar ({activeLang.id})
                    </>
                  )}
                </button>
              )}

              {canSendToConverter && onSendToConverter && (
                <button
                  type="button"
                  onClick={() =>
                    onSendToConverter(
                      activeLang.id === 'HTML' ? 'html' : 'js',
                      activeRecipe.code,
                    )
                  }
                  className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-xl border px-4 text-sm font-semibold whitespace-nowrap"
                  style={{
                    backgroundColor: 'var(--bg-surface)',
                    borderColor: 'var(--border-hairline)',
                    color: 'var(--text-primary)',
                  }}
                >
                  <span>Usar en Convertidor</span>
                  <ArrowUpRight className="h-4 w-4 shrink-0" aria-hidden="true" />
                </button>
              )}
            </div>

            {activeLang.runnable && previewActive && (
              <div className="space-y-2">
                <p className="text-xs font-semibold" style={{color: 'var(--text-muted)'}}>
                  Ejecución aislada local (`sandbox=&quot;allow-scripts&quot;`, sin acceso a tus datos ni red)
                </p>
                <iframe
                  key={activeRecipe.id}
                  title={`Prueba de ${activeLang.id}: ${activeRecipe.title}`}
                  sandbox="allow-scripts"
                  srcDoc={buildPreviewDoc(activeLang.id, activeRecipe.code)}
                  className="h-48 w-full rounded-2xl border bg-white"
                  style={{borderColor: 'var(--border-hairline)'}}
                />
              </div>
            )}
          </article>
        </div>
      )}
    </section>
  );
};
