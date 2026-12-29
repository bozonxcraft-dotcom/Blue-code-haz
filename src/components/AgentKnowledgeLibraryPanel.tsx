import React, {useEffect, useMemo, useRef, useState} from 'react';
import {
  BookOpen,
  Check,
  Copy,
  Download,
  Lock,
  Plus,
  Search,
  Trash2,
  Upload,
  Wifi,
  WifiOff,
} from 'lucide-react';
import {
  addUserKnowledgeNote,
  contextoAgente,
  getKnowledgeStats,
  loadUserKnowledgeNotes,
  parseImportedKnowledgeJson,
  REAL_AGENT_CAPABILITIES,
  registerGlobalAgentContext,
  saveUserKnowledgeNotes,
  type AgentKnowledgeEntry,
  type UserKnowledgeNote,
} from '../lib/agentKnowledge';
import {formatLimitMb, getTextLimits, readFileTextInChunks} from '../lib/chunkedText';
import {copyToClipboard} from '../lib/clipboard';
import {downloadTextFile} from '../lib/storage';

type FilterId = 'todas' | 'herramienta' | 'arquitectura' | 'seguridad' | 'conectividad' | 'usuario';

const FILTERS: ReadonlyArray<{id: FilterId; label: string}> = [
  {id: 'todas', label: 'Todas'},
  {id: 'herramienta', label: '13 Tools reales'},
  {id: 'arquitectura', label: 'Arquitectura'},
  {id: 'seguridad', label: 'Seguridad'},
  {id: 'conectividad', label: 'Conectividad'},
  {id: 'usuario', label: 'Mis apuntes'},
];

function networkBadge(network?: AgentKnowledgeEntry['network']): {
  label: string;
  style: React.CSSProperties;
} {
  if (network === 'ollama_local') {
    return {
      label: 'Ollama local (127.0.0.1)',
      style: {backgroundColor: 'var(--accent-soft)', color: 'var(--accent-text)'},
    };
  }
  if (network === 'internet_opcional') {
    return {
      label: 'Requiere internet opcional',
      style: {backgroundColor: 'var(--warning-bg)', color: 'var(--warning-text)'},
    };
  }
  if (network === 'bloqueada') {
    return {
      label: 'Bloqueada por seguridad',
      style: {backgroundColor: 'var(--danger-bg)', color: 'var(--danger-text)'},
    };
  }
  return {
    label: 'Sin conexión · Local',
    style: {backgroundColor: 'var(--success-bg)', color: 'var(--success-text)'},
  };
}

export const AgentKnowledgeLibraryPanel: React.FC = () => {
  const [notes, setNotes] = useState<UserKnowledgeNote[]>(() => loadUserKnowledgeNotes());
  const [filter, setFilter] = useState<FilterId>('todas');
  const [query, setQuery] = useState('');
  const [tema, setTema] = useState('');
  const [detalle, setDetalle] = useState('');
  const [notice, setNotice] = useState<{type: 'ok' | 'error'; text: string} | null>(null);
  const [showContext, setShowContext] = useState(false);
  const [copiedContext, setCopiedContext] = useState(false);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    registerGlobalAgentContext();
  }, [notes]);

  const flash = (type: 'ok' | 'error', text: string) => {
    setNotice({type, text});
    window.setTimeout(() => setNotice(null), 3500);
  };

  const allEntries: AgentKnowledgeEntry[] = useMemo(() => {
    const mappedNotes: AgentKnowledgeEntry[] = notes.map((n) => ({
      id: n.id,
      tema: n.tema,
      detalle: n.detalle,
      categoria: 'usuario',
      origen: 'usuario',
      network: 'offline',
    }));
    return [...mappedNotes, ...REAL_AGENT_CAPABILITIES];
  }, [notes]);

  const filtered = useMemo(() => {
    const needle = query.trim().toLowerCase();
    return allEntries.filter((entry) => {
      if (filter !== 'todas' && entry.categoria !== filter) return false;
      if (!needle) return true;
      return (
        entry.tema.toLowerCase().includes(needle) ||
        entry.detalle.toLowerCase().includes(needle) ||
        (entry.toolId ?? '').toLowerCase().includes(needle)
      );
    });
  }, [allEntries, filter, query]);

  const stats = useMemo(() => getKnowledgeStats(notes), [notes]);
  const liveContext = useMemo(() => contextoAgente(notes), [notes]);

  const persistNotes = (next: UserKnowledgeNote[], okMsg: string) => {
    setNotes(next);
    const saved = saveUserKnowledgeNotes(next);
    if (saved) flash('ok', okMsg);
    else flash('error', 'No se pudo guardar en este navegador; usa Exportar JSON.');
  };

  const handleLearn = (e: React.FormEvent) => {
    e.preventDefault();
    if (!tema.trim() || !detalle.trim()) {
      flash('error', 'Escribe el tema y la explicación antes de guardar.');
      return;
    }
    const next = addUserKnowledgeNote(notes, tema, detalle);
    setTema('');
    setDetalle('');
    persistNotes(next, 'Apunte guardado. Se incluirá en contextoAgente() en cada consulta.');
  };

  const handleForget = (id: string) => {
    const next = notes.filter((n) => n.id !== id);
    persistNotes(next, 'Apunte eliminado de tu biblioteca local.');
  };

  const handleExport = () => {
    const stamp = new Date().toISOString().slice(0, 10);
    downloadTextFile(
      `blue-codet-conocimientos-${stamp}.json`,
      JSON.stringify(notes, null, 2),
      'application/json',
    );
    flash('ok', 'Tus apuntes se exportaron en JSON.');
  };

  const handleImport = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    try {
      const textLimits = getTextLimits();
      const res = await readFileTextInChunks(file, {maxBytes: textLimits.auxMaxBytes});
      if (res.truncated) {
        throw new Error(
          `El JSON supera el límite seguro de ${formatLimitMb(textLimits.auxMaxBytes)} (${textLimits.isMobile ? 'móvil' : 'escritorio'}).`,
        );
      }
      const imported = parseImportedKnowledgeJson(res.text);
      persistNotes([...imported, ...notes], `Importados ${imported.length} apuntes correctamente.`);
    } catch (err) {
      flash('error', err instanceof Error ? err.message : 'Archivo JSON no válido.');
    }
  };

  const handleCopyContext = async () => {
    const ok = await copyToClipboard(liveContext);
    if (ok) {
      setCopiedContext(true);
      window.setTimeout(() => setCopiedContext(false), 1600);
    }
  };

  return (
    <section
      id="biblioteca-agente"
      aria-label="Lo que sabe mi agente"
      className="calm-surface space-y-5 rounded-3xl p-5 sm:p-7"
    >
      {/* Encabezado y resumen */}
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="flex items-start gap-3">
          <span
            className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl"
            style={{backgroundColor: 'var(--accent-soft)', color: 'var(--accent-text)'}}
          >
            <BookOpen className="h-5 w-5" aria-hidden="true" />
          </span>
          <div>
            <h2 className="text-lg font-bold tracking-tight sm:text-xl" style={{color: 'var(--text-primary)'}}>
              Lo que sabe mi agente
            </h2>
            <p className="mt-1 text-xs leading-relaxed sm:text-sm" style={{color: 'var(--text-secondary)'}}>
              Biblioteca verificada con las capacidades reales del agente interno (sin fichas inventadas) más los apuntes que tú le enseñas.
            </p>
          </div>
        </div>

        <div className="flex flex-wrap gap-2 text-xs font-semibold">
          <span
            className="inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5"
            style={{backgroundColor: 'var(--success-bg)', color: 'var(--success-text)'}}
          >
            <WifiOff className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            Biblioteca offline
          </span>
          <span
            className="inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5"
            style={{backgroundColor: 'var(--bg-subtle)', color: 'var(--text-primary)'}}
          >
            {stats.toolsCount} tools reales · {stats.userTotal} apuntes tuyos
          </span>
        </div>
      </div>

      {/* Aviso explícito de conectividad real */}
      <div
        className="flex flex-col gap-2 rounded-2xl border p-4 text-xs leading-relaxed sm:flex-row sm:items-start sm:justify-between sm:text-sm"
        style={{
          backgroundColor: 'var(--bg-subtle)',
          borderColor: 'var(--border-hairline)',
          color: 'var(--text-secondary)',
        }}
      >
        <div className="flex items-start gap-2.5">
          <Wifi className="mt-0.5 h-4 w-4 shrink-0" style={{color: 'var(--accent-text)'}} aria-hidden="true" />
          <p>
            <strong style={{color: 'var(--text-primary)'}}>Conectividad real:</strong> el agente{' '}
            <strong>no usa APIs de pago ni claves en el navegador</strong>; corre en tu computador con{' '}
            <code className="font-code">npm run agent</code> y Ollama local (<code className="font-code">127.0.0.1:11434</code>). Solo requiere internet la primera vez para descargar el modelo o si activas <code className="font-code">internetEnabled</code> para <code className="font-code">tool_optional_web</code>. Esta biblioteca funciona siempre sin conexión.
          </p>
        </div>
        <button
          type="button"
          onClick={() => setShowContext((prev) => !prev)}
          className="shrink-0 min-h-[38px] rounded-xl border px-3 text-xs font-bold whitespace-nowrap"
          style={{
            backgroundColor: 'var(--bg-surface)',
            borderColor: 'var(--border-hairline)',
            color: 'var(--accent-text)',
          }}
        >
          {showContext ? 'Ocultar contextoAgente()' : 'Ver contextoAgente()'}
        </button>
      </div>

      {showContext && (
        <div
          className="space-y-2.5 rounded-2xl border p-4"
          style={{backgroundColor: 'var(--bg-code)', borderColor: 'var(--border-hairline)'}}
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className="text-xs font-bold" style={{color: 'var(--accent-text)'}}>
              Referencia enviada en cada consulta (contextoAgente(), máx. 1200 caracteres)
            </p>
            <button
              type="button"
              onClick={() => void handleCopyContext()}
              className="inline-flex min-h-[34px] items-center gap-1.5 rounded-lg border px-2.5 text-xs font-semibold"
              style={{
                backgroundColor: 'var(--bg-surface)',
                borderColor: 'var(--border-hairline)',
                color: 'var(--text-primary)',
              }}
            >
              {copiedContext ? (
                <>
                  <Check className="h-3.5 w-3.5" aria-hidden="true" />
                  Copiado
                </>
              ) : (
                <>
                  <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                  Copiar texto
                </>
              )}
            </button>
          </div>
          <pre
            className="font-code max-h-48 overflow-auto text-xs leading-relaxed whitespace-pre-wrap"
            style={{color: 'var(--text-primary)'}}
          >
            {liveContext}
          </pre>
        </div>
      )}

      {/* Buscador y filtros */}
      <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        <div className="flex flex-wrap gap-1.5">
          {FILTERS.map((f) => {
            const active = filter === f.id;
            return (
              <button
                key={f.id}
                type="button"
                onClick={() => setFilter(f.id)}
                aria-pressed={active}
                className="min-h-[36px] rounded-xl border px-3 text-xs font-semibold whitespace-nowrap transition-colors"
                style={{
                  backgroundColor: active ? 'var(--accent)' : 'var(--bg-canvas)',
                  borderColor: active ? 'var(--accent)' : 'var(--border-hairline)',
                  color: active ? '#FFFFFF' : 'var(--text-secondary)',
                }}
              >
                {f.label}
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
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Buscar capacidad, tool o apunte…"
            aria-label="Buscar en lo que sabe mi agente"
            className="min-h-[40px] w-full rounded-xl border pr-3 pl-9 text-sm"
            style={{
              backgroundColor: 'var(--bg-code)',
              borderColor: 'var(--border-hairline)',
              color: 'var(--text-primary)',
            }}
          />
        </label>
      </div>

      {/* Lista de fichas */}
      {filtered.length === 0 ? (
        <p className="rounded-2xl border p-6 text-center text-sm" style={{backgroundColor: 'var(--bg-canvas)', borderColor: 'var(--border-hairline)', color: 'var(--text-secondary)'}}>
          No hay fichas que coincidan con tu búsqueda actual.
        </p>
      ) : (
        <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
          {filtered.map((entry) => {
            const badge = networkBadge(entry.network);
            return (
              <article
                key={entry.id}
                className="flex flex-col justify-between gap-3 rounded-2xl border p-4"
                style={{
                  backgroundColor: entry.origen === 'usuario' ? 'var(--accent-soft)' : 'var(--bg-canvas)',
                  borderColor: entry.origen === 'usuario' ? 'var(--accent)' : 'var(--border-hairline)',
                }}
              >
                <div>
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <h3 className="text-sm font-bold" style={{color: 'var(--text-primary)'}}>
                      {entry.tema}
                    </h3>
                    <span
                      className="rounded-lg px-2 py-0.5 text-[11px] font-bold"
                      style={badge.style}
                    >
                      {badge.label}
                    </span>
                  </div>

                  <p className="mt-1.5 text-xs leading-relaxed" style={{color: 'var(--text-secondary)'}}>
                    {entry.detalle}
                  </p>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-2 border-t pt-2.5 text-[11px]" style={{borderColor: 'var(--border-hairline)'}}>
                  <div className="flex flex-wrap items-center gap-2">
                    {entry.toolId && (
                      <code className="font-code font-semibold" style={{color: 'var(--accent-text)'}}>
                        {entry.toolId}
                      </code>
                    )}
                    {entry.speed && (
                      <span style={{color: 'var(--text-muted)'}}>
                        {entry.speed === 'nivel_0' ? 'Nivel 0' : entry.speed === 'nivel_1' ? 'Nivel 1' : 'Nivel 2'}
                      </span>
                    )}
                    {entry.permission && (
                      <span style={{color: 'var(--text-muted)'}}>Permiso ≥{entry.permission}</span>
                    )}
                    {entry.requiresApproval && (
                      <span className="inline-flex items-center gap-1 font-semibold" style={{color: 'var(--warning-text)'}}>
                        <Lock className="h-3 w-3" aria-hidden="true" />
                        Requiere aprobación
                      </span>
                    )}
                    {entry.origen === 'usuario' && (
                      <span className="font-semibold" style={{color: 'var(--accent-text)'}}>
                        Apunte tuyo
                      </span>
                    )}
                  </div>

                  {entry.origen === 'usuario' && (
                    <button
                      type="button"
                      onClick={() => handleForget(entry.id)}
                      className="inline-flex min-h-[30px] items-center gap-1 rounded-lg border px-2 font-semibold"
                      style={{
                        backgroundColor: 'var(--bg-surface)',
                        borderColor: 'var(--border-hairline)',
                        color: 'var(--danger-text)',
                      }}
                    >
                      <Trash2 className="h-3 w-3" aria-hidden="true" />
                      Olvidar
                    </button>
                  )}
                </div>
              </article>
            );
          })}
        </div>
      )}

      {/* Enseñar algo nuevo + exportar/importar */}
      <form
        onSubmit={handleLearn}
        className="space-y-3 rounded-2xl border p-4 sm:p-5"
        style={{backgroundColor: 'var(--bg-subtle)', borderColor: 'var(--border-hairline)'}}
      >
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h3 className="text-sm font-bold sm:text-base" style={{color: 'var(--text-primary)'}}>
              Enseñar algo nuevo
            </h3>
            <p className="text-xs" style={{color: 'var(--text-secondary)'}}>
              Se guarda en este navegador y se envía automáticamente como referencia mediante <code className="font-code">contextoAgente()</code>.
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={handleExport}
              className="inline-flex min-h-[38px] items-center gap-1.5 rounded-xl border px-3 text-xs font-semibold whitespace-nowrap"
              style={{
                backgroundColor: 'var(--bg-surface)',
                borderColor: 'var(--border-hairline)',
                color: 'var(--text-primary)',
              }}
            >
              <Download className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              Exportar
            </button>
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="inline-flex min-h-[38px] items-center gap-1.5 rounded-xl border px-3 text-xs font-semibold whitespace-nowrap"
              style={{
                backgroundColor: 'var(--bg-surface)',
                borderColor: 'var(--border-hairline)',
                color: 'var(--text-primary)',
              }}
            >
              <Upload className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              Importar
            </button>
            <input
              ref={fileInputRef}
              type="file"
              accept=".json,application/json"
              onChange={(e) => void handleImport(e)}
              className="hidden"
              aria-label="Importar conocimientos en JSON"
            />
          </div>
        </div>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
          <input
            type="text"
            value={tema}
            onChange={(e) => setTema(e.target.value)}
            placeholder="Tema (ej. Estilo de código)"
            aria-label="Tema del nuevo conocimiento"
            className="min-h-[42px] rounded-xl border px-3.5 text-sm sm:col-span-1"
            style={{
              backgroundColor: 'var(--bg-surface)',
              borderColor: 'var(--border-hairline)',
              color: 'var(--text-primary)',
            }}
          />
          <input
            type="text"
            value={detalle}
            onChange={(e) => setDetalle(e.target.value)}
            placeholder="Explicación clara que el agente debe tener presente…"
            aria-label="Explicación del nuevo conocimiento"
            className="min-h-[42px] rounded-xl border px-3.5 text-sm sm:col-span-2"
            style={{
              backgroundColor: 'var(--bg-surface)',
              borderColor: 'var(--border-hairline)',
              color: 'var(--text-primary)',
            }}
          />
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3">
          <button
            type="submit"
            className="inline-flex min-h-[42px] items-center gap-2 rounded-xl px-4 text-sm font-semibold text-white"
            style={{backgroundColor: 'var(--accent)'}}
          >
            <Plus className="h-4 w-4 shrink-0" aria-hidden="true" />
            Aprender
          </button>
          {notice && (
            <p
              role="status"
              aria-live="polite"
              className="rounded-xl px-3 py-1.5 text-xs font-semibold"
              style={{
                backgroundColor: notice.type === 'ok' ? 'var(--success-bg)' : 'var(--danger-bg)',
                color: notice.type === 'ok' ? 'var(--success-text)' : 'var(--danger-text)',
              }}
            >
              {notice.text}
            </p>
          )}
        </div>
      </form>
    </section>
  );
};
