import React, {useEffect, useMemo, useRef, useState} from 'react';
import {
  AlertTriangle,
  ArrowLeft,
  BarChart3,
  Check,
  Copy,
  FileCode2,
  FileText,
  FolderOpen,
  HardDrive,
  Search,
  ShieldAlert,
  ShieldCheck,
  Sparkles,
  Trash2,
  Upload,
} from 'lucide-react';
import {ToolCosmicIcon} from './ToolCosmicIcon';
import {formatLimitMb, getTextLimits} from '../lib/chunkedText';
import {copyToClipboard} from '../lib/clipboard';
import {
  getZipLimits,
  LANGUAGE_LABELS,
  loadFromFileList,
  pickDirectory,
  readEntryText,
  supportsDirectoryPicker,
  toFormatterLanguage,
  type FileLoadResult,
  type VirtualFileEntry,
} from '../lib/myFiles';
import {formatShortDate} from '../lib/performanceMetrics';
import {formatBytes, type DoctorScanRecord} from '../lib/storage';
import {HighlightedCode} from '../lib/syntaxHighlight';
import {PerformancePanel} from './PerformancePanel';
import {VfsExplorerPanel} from './VfsExplorerPanel';
import type {VfsState} from '../lib/vfs';

interface MyFilesViewProps {
  onBack: () => void;
  latestDoctorScan: DoctorScanRecord | null;
  onOpenDoctor: () => void;
  onSendToDoctor: (projectName: string, code: string) => void;
  onSendToFormatter: (language: 'html' | 'css' | 'js' | 'json', code: string) => void;
  vfs?: VfsState;
  onChangeVfs?: (next: VfsState) => void;
  initialVfsFileId?: string | null;
  onNotify?: (title: string, body: string) => void;
  compactOs?: boolean;
}

export const MyFilesView: React.FC<MyFilesViewProps> = ({
  onBack,
  latestDoctorScan,
  onOpenDoctor,
  onSendToDoctor,
  onSendToFormatter,
  vfs,
  onChangeVfs,
  initialVfsFileId = null,
  onNotify,
  compactOs = false,
}) => {
  const [activeTab, setActiveTab] = useState<'vfs' | 'explorer' | 'performance'>(() =>
    initialVfsFileId || vfs ? 'vfs' : 'explorer',
  );
  const [sourceLabel, setSourceLabel] = useState<string>('');
  const [entries, setEntries] = useState<VirtualFileEntry[]>([]);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [fileText, setFileText] = useState<string>('');
  const [truncated, setTruncated] = useState(false);
  const [loadingList, setLoadingList] = useState(false);
  const [loadingFile, setLoadingFile] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [notices, setNotices] = useState<string[]>([]);
  const [query, setQuery] = useState('');
  const [copied, setCopied] = useState(false);

  const ROW_HEIGHT = 60;
  const OVERSCAN = 8;

  const filesInputRef = useRef<HTMLInputElement | null>(null);
  const folderFallbackRef = useRef<HTMLInputElement | null>(null);
  const listContainerRef = useRef<HTMLUListElement | null>(null);
  const [scrollTop, setScrollTop] = useState(0);
  const [viewportHeight, setViewportHeight] = useState(420);

  const zipLimits = useMemo(() => getZipLimits(), []);

  const selectedEntry = useMemo(
    () => entries.find((e) => e.id === selectedId) ?? null,
    [entries, selectedId],
  );

  const filteredEntries = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return entries;
    return entries.filter(
      (e) =>
        e.name.toLowerCase().includes(q) ||
        e.path.toLowerCase().includes(q) ||
        (e.extension && e.extension.includes(q)),
    );
  }, [entries, query]);

  const dangerousCount = useMemo(
    () => entries.filter((e) => e.kind === 'dangerous').length,
    [entries],
  );
  const codeCount = useMemo(
    () => entries.filter((e) => e.kind === 'code').length,
    [entries],
  );

  useEffect(() => {
    const el = listContainerRef.current;
    if (!el) return;
    const syncHeight = () => {
      if (el.clientHeight > 0) setViewportHeight(el.clientHeight);
    };
    syncHeight();
    if (typeof ResizeObserver === 'undefined') return;
    const observer = new ResizeObserver(syncHeight);
    observer.observe(el);
    return () => observer.disconnect();
  }, [entries.length, activeTab]);

  useEffect(() => {
    const el = listContainerRef.current;
    if (el) el.scrollTop = 0;
    setScrollTop(0);
  }, [query, entries]);

  const totalListHeight = filteredEntries.length * ROW_HEIGHT;
  const startIndex = Math.max(0, Math.floor(scrollTop / ROW_HEIGHT) - OVERSCAN);
  const visibleCount = Math.ceil(viewportHeight / ROW_HEIGHT) + OVERSCAN * 2;
  const endIndex = Math.min(filteredEntries.length, startIndex + visibleCount);
  const visibleEntries = useMemo(
    () => filteredEntries.slice(startIndex, endIndex),
    [filteredEntries, startIndex, endIndex],
  );

  const openEntry = async (entry: VirtualFileEntry) => {
    setSelectedId(entry.id);
    setErrorMsg(null);
    setCopied(false);
    setTruncated(false);

    if (entry.kind !== 'code') {
      setFileText('');
      return;
    }

    setLoadingFile(true);
    try {
      const result = await readEntryText(entry);
      setFileText(result.text);
      setTruncated(result.truncated);
    } catch (err) {
      setFileText('');
      setErrorMsg(
        err instanceof Error ? err.message : 'No se pudo leer el contenido de este archivo.',
      );
    } finally {
      setLoadingFile(false);
    }
  };

  const applyLoadResult = async (result: FileLoadResult) => {
    setSourceLabel(result.label);
    setEntries(result.entries);
    setQuery('');
    setErrorMsg(null);

    const nextNotices: string[] = [...result.zipWarnings];
    if (result.skippedNoise > 0) {
      nextNotices.push(`Se omitieron carpetas pesadas (${result.skippedNoise}) como node_modules o .git.`);
    }
    if (result.skippedLimit > 0) {
      const currentLimits = getZipLimits();
      nextNotices.push(
        `Se alcanzó el límite de ${currentLimits.maxFiles} archivos en modo ${currentLimits.isMobile ? 'móvil' : 'escritorio'} (${result.skippedLimit} omitidos) para mantener la app rápida.`,
      );
    }
    setNotices(nextNotices);

    const firstSafe = result.entries.find((e) => e.kind === 'code') ?? result.entries[0] ?? null;
    if (firstSafe) {
      await openEntry(firstSafe);
    } else {
      setSelectedId(null);
      setFileText('');
    }
  };

  const handleOpenFolder = async () => {
    setErrorMsg(null);
    if (!supportsDirectoryPicker()) {
      folderFallbackRef.current?.click();
      return;
    }
    setLoadingList(true);
    try {
      const result = await pickDirectory();
      if (result) await applyLoadResult(result);
    } catch {
      folderFallbackRef.current?.click();
    } finally {
      setLoadingList(false);
    }
  };

  const handleFilesSelected = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files || files.length === 0) return;
    setLoadingList(true);
    setErrorMsg(null);
    try {
      await applyLoadResult(await loadFromFileList(files));
    } catch (err) {
      setErrorMsg(
        err instanceof Error ? err.message : 'No se pudieron abrir los archivos seleccionados.',
      );
    } finally {
      setLoadingList(false);
      e.target.value = '';
    }
  };

  const handleClear = () => {
    setSourceLabel('');
    setEntries([]);
    setSelectedId(null);
    setFileText('');
    setTruncated(false);
    setQuery('');
    setNotices([]);
    setErrorMsg(null);
  };

  const handleCopy = async () => {
    if (!fileText) return;
    if (await copyToClipboard(fileText)) {
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1600);
    }
  };

  const lineCount = fileText ? fileText.split(/\r?\n/).length : 0;
  const fmtLang = selectedEntry?.kind === 'code' ? toFormatterLanguage(selectedEntry.language) : null;

  const isOsVfs = compactOs && activeTab === 'vfs' && Boolean(vfs && onChangeVfs);

  return (
    <div className={isOsVfs ? 'bcos-fill w-full' : `mx-auto w-full max-w-6xl ${compactOs ? 'px-3 py-2.5' : 'px-4 py-5 sm:px-6 sm:py-7'}`}>
      {!compactOs && (
      <header
        className="cosmic-header-banner rounded-2xl p-4 sm:px-5 sm:py-4"
        style={{'--cosmic-pos': '44% 58%'} as React.CSSProperties}
      >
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
            <ToolCosmicIcon id="files" cosmicPos="44% 62%" sizeClass="h-10 w-10" />
            <div className="min-w-0">
              <h1 className="truncate text-xl font-bold tracking-tight sm:text-2xl" style={{color: 'var(--text-primary)'}}>
                Mis Archivos y Rendimiento
              </h1>
              <p className="text-xs" style={{color: 'var(--text-muted)'}}>
                Carpetas y .zip bajo demanda · modo {zipLimits.isMobile ? 'móvil' : 'escritorio'} (ZIP hasta{' '}
                {Math.round(zipLimits.maxZipFileBytes / (1024 * 1024))} MB) · ejecutables bloqueados
              </p>
            </div>
          </div>
          <span className="text-xs font-semibold" style={{color: 'var(--accent-text)'}}>
            100% local
          </span>
        </div>
      </header>
      )}

      {/* Barra unificada de pestañas y acciones (oculta en OS VFS porque vive en el rail izquierdo) */}
      {!isOsVfs && (
      <div className={`calm-surface flex flex-wrap items-center justify-between gap-2.5 rounded-2xl ${compactOs ? 'p-2.5' : 'mt-4 p-3'}`}>
        <div
          role="tablist"
          aria-label="Secciones de Mis Archivos y Rendimiento"
          className="grid w-full grid-cols-3 gap-1 rounded-xl p-1 sm:flex sm:w-auto"
          style={{backgroundColor: 'var(--bg-subtle)'}}
        >
          {(
            [
              ...(vfs && onChangeVfs ? [{id: 'vfs' as const, label: 'Espacio Virtual', Icon: HardDrive}] : []),
              {id: 'explorer' as const, label: 'Explorador', Icon: FolderOpen},
              {id: 'performance' as const, label: 'Rendimiento', Icon: BarChart3},
            ]
          ).map(({id, label, Icon}) => {
            const active = activeTab === id;
            return (
              <button
                key={id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setActiveTab(id)}
                className="b3-tab-btn flex min-h-[40px] min-w-0 items-center justify-center gap-1 rounded-lg px-2 text-[11px] font-semibold whitespace-nowrap sm:gap-1.5 sm:px-3.5 sm:text-sm"
                style={{
                  backgroundColor: active ? 'var(--accent)' : 'transparent',
                  color: active ? 'var(--accent-fg, #0B1730)' : 'var(--text-secondary)',
                }}
              >
                <Icon className="h-3.5 w-3.5 shrink-0 sm:h-4 sm:w-4" aria-hidden="true" />
                <span className="truncate">{label}</span>
              </button>
            );
          })}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => void handleOpenFolder()}
            disabled={loadingList}
            className="b3-tab-btn flex min-h-[40px] items-center gap-1.5 rounded-xl px-4 text-xs font-semibold whitespace-nowrap disabled:opacity-60 sm:text-sm"
            style={{backgroundColor: 'var(--accent)', color: 'var(--accent-fg, #0B1730)'}}
          >
            <FolderOpen className="h-4 w-4 shrink-0" aria-hidden="true" />
            {loadingList ? 'Leyendo...' : 'Abrir carpeta'}
          </button>
          <button
            type="button"
            onClick={() => filesInputRef.current?.click()}
            disabled={loadingList}
            className="b3-tab-btn flex min-h-[40px] items-center gap-1.5 rounded-xl border px-3.5 text-xs font-semibold whitespace-nowrap disabled:opacity-60 sm:text-sm"
            style={{
              backgroundColor: 'var(--bg-canvas)',
              borderColor: 'var(--border-hairline)',
              color: 'var(--text-primary)',
            }}
          >
            <Upload className="h-4 w-4 shrink-0" aria-hidden="true" />
            Abrir .zip / .rar / .7z / .tar
          </button>
          {entries.length > 0 && (
            <button
              type="button"
              onClick={handleClear}
              className="b3-tab-btn flex min-h-[40px] items-center gap-1.5 rounded-xl border px-3 text-xs font-medium whitespace-nowrap sm:text-sm"
              style={{
                backgroundColor: 'var(--bg-canvas)',
                borderColor: 'var(--border-hairline)',
                color: 'var(--text-secondary)',
              }}
            >
              <Trash2 className="h-4 w-4 shrink-0" aria-hidden="true" />
              Cerrar
            </button>
          )}
          <input
            ref={filesInputRef}
            type="file"
            multiple
            onChange={(e) => void handleFilesSelected(e)}
            className="hidden"
            aria-label="Seleccionar archivos o paquetes .zip"
          />
          <input
            ref={folderFallbackRef}
            type="file"
            multiple
            webkitdirectory=""
            onChange={(e) => void handleFilesSelected(e)}
            className="hidden"
            aria-label="Seleccionar una carpeta completa"
          />
        </div>
      </div>
      )}

      {!isOsVfs && entries.length > 0 && (
        <div className="b3-stagger mt-4 grid grid-cols-2 gap-2.5 sm:grid-cols-4">
          <div className="b3-kpi-card rounded-xl px-3.5 py-2.5">
            <p className="text-[11px] font-medium" style={{color: 'var(--text-muted)'}}>Origen</p>
            <p className="mt-0.5 truncate text-sm font-bold" style={{color: 'var(--text-primary)'}}>
              {sourceLabel || 'Local'}
            </p>
          </div>
          <div className="b3-kpi-card rounded-xl px-3.5 py-2.5">
            <p className="text-[11px] font-medium" style={{color: 'var(--text-muted)'}}>Archivos</p>
            <p className="font-code mt-0.5 text-sm font-bold" style={{color: 'var(--accent-text)'}}>{entries.length}</p>
          </div>
          <div className="b3-kpi-card rounded-xl px-3.5 py-2.5">
            <p className="text-[11px] font-medium" style={{color: 'var(--text-muted)'}}>Legibles</p>
            <p className="font-code mt-0.5 text-sm font-bold" style={{color: 'var(--text-primary)'}}>{codeCount}</p>
          </div>
          <div className="b3-kpi-card rounded-xl px-3.5 py-2.5">
            <p className="text-[11px] font-medium" style={{color: 'var(--text-muted)'}}>Bloqueados</p>
            <p
              className="font-code mt-0.5 text-sm font-bold"
              style={{color: dangerousCount > 0 ? 'var(--danger-text)' : 'var(--success-text)'}}
            >
              {dangerousCount}
            </p>
          </div>
        </div>
      )}

      {errorMsg && (
        <div
          role="alert"
          className="b3-panel-in mt-4 rounded-xl border px-4 py-3 text-sm font-medium"
          style={{
            backgroundColor: 'var(--danger-bg)',
            borderColor: 'var(--danger-text)',
            color: 'var(--danger-text)',
          }}
        >
          {errorMsg}
        </div>
      )}

      {dangerousCount > 0 && (
        <div
          role="alert"
          className="b3-panel-in mt-4 flex items-start gap-3 rounded-xl border px-4 py-3"
          style={{
            backgroundColor: 'var(--danger-bg)',
            borderColor: 'var(--danger-text)',
            color: 'var(--danger-text)',
          }}
        >
          <ShieldAlert className="mt-0.5 h-5 w-5 shrink-0" aria-hidden="true" />
          <p className="text-sm font-semibold">
            Ojo: se {dangerousCount === 1 ? 'detectó 1 archivo ejecutable o riesgoso' : `detectaron ${dangerousCount} archivos ejecutables o riesgosos`}. No se ejecutan ni se abren por seguridad.
          </p>
        </div>
      )}

      {notices.length > 0 && (
        <ul
          className="mt-4 space-y-1 rounded-xl border px-4 py-2.5 text-xs"
          style={{
            backgroundColor: 'var(--bg-subtle)',
            borderColor: 'var(--border-hairline)',
            color: 'var(--text-secondary)',
          }}
        >
          {notices.map((note) => (
            <li key={note}>{note}</li>
          ))}
        </ul>
      )}

      <div key={activeTab} className={isOsVfs ? 'bcos-fill' : 'b3-panel-in mt-4'}>
        {activeTab === 'vfs' && vfs && onChangeVfs ? (
          <VfsExplorerPanel
            vfs={vfs}
            onChangeVfs={onChangeVfs}
            initialFileId={initialVfsFileId}
            onOpenInFormatter={onSendToFormatter}
            onSendToDoctor={onSendToDoctor}
            onNotify={onNotify}
            compactOs={compactOs}
            onOpenExternalTab={compactOs ? (t) => setActiveTab(t) : undefined}
          />
        ) : activeTab === 'performance' ? (
          <PerformancePanel
            entries={entries}
            sourceLabel={sourceLabel}
            latestDoctorScan={latestDoctorScan}
            onOpenExplorer={() => setActiveTab('explorer')}
            onOpenDoctor={onOpenDoctor}
          />
        ) : entries.length === 0 ? (
          <section
            aria-label="Cómo usar Mis Archivos"
            className="b3-dropzone rounded-2xl border-2 border-dashed p-8 text-center sm:p-12"
            style={{backgroundColor: 'var(--bg-surface)', borderColor: 'var(--border-strong)'}}
          >
            <div
              className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl"
              style={{backgroundColor: 'var(--accent-soft)', color: 'var(--accent-text)'}}
            >
              <FolderOpen className="h-7 w-7" aria-hidden="true" />
            </div>
            <h2 className="mt-4 text-lg font-bold sm:text-xl" style={{color: 'var(--text-primary)'}}>
              Abre tu carpeta o un .zip para empezar
            </h2>
            <p className="mx-auto mt-2 max-w-lg text-sm leading-relaxed" style={{color: 'var(--text-secondary)'}}>
              Inspecciona <span className="font-code">.html</span>, <span className="font-code">.css</span>,{' '}
              <span className="font-code">.js</span>, <span className="font-code">.json</span>,{' '}
              <span className="font-code">.py</span> y <span className="font-code">.md</span> con colores de código y envíalos directo al Doctor de Seguridad o al Formateador.
            </p>
            <p className="mt-3 text-xs font-medium" style={{color: 'var(--text-muted)'}}>
              Si aparece un .exe, .apk o .bat, solo verás su nombre, peso y aviso de seguridad.
            </p>
          </section>
        ) : (
          <div className="pinned-layout">
            <aside className="pinned-panel calm-surface flex flex-col rounded-2xl p-4">
              <div className="flex items-center justify-between gap-2 pb-2">
                <h2 className="truncate text-sm font-bold" style={{color: 'var(--text-primary)'}}>
                  {sourceLabel || 'Archivos cargados'}
                </h2>
                <span className="font-code shrink-0 text-xs" style={{color: 'var(--text-muted)'}}>
                  {filteredEntries.length}/{entries.length}
                </span>
              </div>

              <div className="relative">
                <Search
                  className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2"
                  style={{color: 'var(--text-muted)'}}
                  aria-hidden="true"
                />
                <input
                  type="search"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder="Buscar archivo..."
                  aria-label="Buscar archivo por nombre o ruta"
                  className="min-h-[40px] w-full rounded-xl border pr-3 pl-9 text-sm"
                  style={{
                    backgroundColor: 'var(--bg-code)',
                    borderColor: 'var(--border-hairline)',
                    color: 'var(--text-primary)',
                  }}
                />
              </div>

              <ul
                ref={listContainerRef}
                onScroll={(e) => setScrollTop(e.currentTarget.scrollTop)}
                className="mt-3 max-h-[52vh] overflow-y-auto pr-0.5 lg:max-h-[calc(100dvh-18rem)]"
                aria-label="Lista virtualizada de archivos"
              >
                {filteredEntries.length === 0 ? (
                  <li className="rounded-xl px-3 py-4 text-center text-xs" style={{color: 'var(--text-muted)'}}>
                    Ningún archivo coincide con “{query}”.
                  </li>
                ) : (
                  <li
                    role="none"
                    className="relative w-full"
                    style={{height: `${totalListHeight}px`}}
                  >
                    <div
                      className="absolute inset-x-0 top-0"
                      style={{transform: `translateY(${startIndex * ROW_HEIGHT}px)`}}
                    >
                      {visibleEntries.map((entry, idx) => {
                        const isSelected = entry.id === selectedId;
                        const isDanger = entry.kind === 'dangerous';
                        const isZipBlocked = Boolean(entry.zipReadBlockedReason || entry.archiveReadBlockedReason);
                        const Icon = isDanger ? ShieldAlert : entry.kind === 'code' ? FileCode2 : FileText;

                        return (
                          <button
                            key={entry.id}
                            type="button"
                            onClick={() => void openEntry(entry)}
                            aria-current={isSelected ? 'true' : undefined}
                            aria-setsize={filteredEntries.length}
                            aria-posinset={startIndex + idx + 1}
                            className="b3-tab-btn flex w-full items-start gap-2.5 overflow-hidden rounded-xl px-3 py-2 text-left"
                            style={{
                              height: `${ROW_HEIGHT - 4}px`,
                              marginBottom: '4px',
                              backgroundColor: isSelected
                                ? isDanger
                                  ? 'var(--danger-bg)'
                                  : 'var(--accent-soft)'
                                : 'transparent',
                              color: isDanger
                                ? 'var(--danger-text)'
                                : isSelected
                                  ? 'var(--accent-text)'
                                  : 'var(--text-primary)',
                            }}
                          >
                            <Icon className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
                            <span className="min-w-0 flex-1">
                              <span className="block truncate text-xs font-semibold sm:text-sm">
                                {entry.name}
                              </span>
                              <span
                                className="mt-0.5 flex items-center justify-between gap-x-2 text-[11px]"
                                style={{
                                  color: isDanger
                                    ? 'var(--danger-text)'
                                    : isZipBlocked
                                      ? 'var(--warning-text)'
                                      : 'var(--text-muted)',
                                }}
                              >
                                <span className="truncate">
                                  {formatBytes(entry.size)} · {formatShortDate(entry.lastModified)}
                                </span>
                                <span className="font-code shrink-0 uppercase">
                                  {isDanger
                                    ? 'Bloqueado'
                                    : isZipBlocked
                                      ? 'Límite'
                                      : entry.source === 'zip'
                                        ? 'zip'
                                        : entry.source === 'archive'
                                          ? 'arq'
                                          : entry.language ?? (entry.extension.slice(1) || 'bin')}
                                </span>
                              </span>
                            </span>
                          </button>
                        );
                      })}
                    </div>
                  </li>
                )}
              </ul>
            </aside>

            <section
              aria-label="Vista del archivo seleccionado"
              className="calm-surface min-w-0 rounded-2xl p-5"
            >
              {!selectedEntry ? (
                <p className="py-12 text-center text-sm" style={{color: 'var(--text-muted)'}}>
                  Selecciona un archivo de la lista para verlo.
                </p>
              ) : selectedEntry.kind === 'dangerous' ? (
                <div
                  key={selectedEntry.id}
                  className="b3-panel-in rounded-xl border p-6"
                  style={{
                    backgroundColor: 'var(--danger-bg)',
                    borderColor: 'var(--danger-text)',
                    color: 'var(--danger-text)',
                  }}
                >
                  <div className="flex items-start gap-3">
                    <ShieldAlert className="mt-0.5 h-7 w-7 shrink-0" aria-hidden="true" />
                    <div>
                      <h2 className="text-lg font-bold">No se ejecuta por seguridad</h2>
                      <p className="mt-1 text-sm leading-relaxed">{selectedEntry.warningReason}</p>
                    </div>
                  </div>
                  <dl
                    className="mt-4 grid grid-cols-1 gap-3 rounded-xl border p-4 text-sm sm:grid-cols-2"
                    style={{
                      backgroundColor: 'var(--bg-surface)',
                      borderColor: 'var(--border-hairline)',
                      color: 'var(--text-primary)',
                    }}
                  >
                    <div>
                      <dt className="text-xs font-semibold" style={{color: 'var(--text-muted)'}}>Nombre</dt>
                      <dd className="font-code mt-0.5 break-all font-bold">{selectedEntry.name}</dd>
                    </div>
                    <div>
                      <dt className="text-xs font-semibold" style={{color: 'var(--text-muted)'}}>Peso</dt>
                      <dd className="font-code mt-0.5 font-bold">{formatBytes(selectedEntry.size)}</dd>
                    </div>
                    <div className="sm:col-span-2">
                      <dt className="text-xs font-semibold" style={{color: 'var(--text-muted)'}}>Ubicación</dt>
                      <dd className="font-code mt-0.5 break-all text-xs">
                        {selectedEntry.path}
                        {(selectedEntry.source === 'zip' || selectedEntry.source === 'archive') && selectedEntry.zipName
                          ? ` (dentro de ${selectedEntry.zipName})`
                          : ''}
                      </dd>
                    </div>
                  </dl>
                  <p className="mt-3 text-xs font-medium leading-relaxed">
                    Recomendación: si no pediste este archivo o no conoces su origen, no lo abras ni lo instales en tu equipo.
                  </p>
                </div>
              ) : selectedEntry.kind !== 'code' ? (
                <div
                  key={selectedEntry.id}
                  className="b3-panel-in rounded-xl border p-6 text-center"
                  style={{backgroundColor: 'var(--bg-subtle)', borderColor: 'var(--border-hairline)'}}
                >
                  <FileText className="mx-auto h-8 w-8" style={{color: 'var(--text-muted)'}} aria-hidden="true" />
                  <h2 className="mt-3 text-base font-bold" style={{color: 'var(--text-primary)'}}>{selectedEntry.name}</h2>
                  <p className="font-code mt-1 text-xs" style={{color: 'var(--text-muted)'}}>
                    {formatBytes(selectedEntry.size)} · {selectedEntry.path}
                  </p>
                  <p className="mx-auto mt-3 max-w-md text-sm" style={{color: 'var(--text-secondary)'}}>
                    Archivo binario o multimedia: no es código legible. Blue Codet no lo abre aquí por seguridad y rapidez.
                  </p>
                </div>
              ) : (
                <div key={selectedEntry.id} className="b3-panel-in">
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div className="min-w-0">
                      <h2 className="truncate text-lg font-bold" style={{color: 'var(--text-primary)'}}>
                        {selectedEntry.name}
                      </h2>
                      <p className="font-code mt-0.5 break-all text-xs" style={{color: 'var(--text-muted)'}}>
                        {selectedEntry.path} · {selectedEntry.language ? LANGUAGE_LABELS[selectedEntry.language] : 'Texto'} ·{' '}
                        {formatBytes(selectedEntry.size)} · {formatShortDate(selectedEntry.lastModified)} · {lineCount} líneas
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => void handleCopy()}
                      disabled={!fileText || loadingFile}
                      className="b3-tab-btn flex min-h-[38px] shrink-0 items-center gap-1.5 rounded-xl border px-3 text-xs font-semibold whitespace-nowrap disabled:opacity-45"
                      style={{
                        backgroundColor: 'var(--bg-canvas)',
                        borderColor: 'var(--border-hairline)',
                        color: 'var(--text-primary)',
                      }}
                    >
                      {copied ? <Check className="h-3.5 w-3.5 shrink-0" aria-hidden="true" /> : <Copy className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />}
                      {copied ? 'Copiado' : 'Copiar'}
                    </button>
                  </div>

                  <div className="mt-3.5 flex flex-wrap gap-2">
                    <button
                      type="button"
                      onClick={() => onSendToDoctor(selectedEntry.name, fileText)}
                      disabled={!fileText || loadingFile}
                      className="b3-tab-btn flex min-h-[42px] items-center gap-2 rounded-xl px-4 text-xs font-semibold text-white whitespace-nowrap disabled:opacity-45 sm:text-sm"
                      style={{backgroundColor: 'var(--accent)'}}
                    >
                      <ShieldCheck className="h-4 w-4 shrink-0" aria-hidden="true" />
                      Enviar al Doctor de Seguridad
                    </button>
                    <button
                      type="button"
                      onClick={() => fmtLang && onSendToFormatter(fmtLang, fileText)}
                      disabled={!fmtLang || !fileText || loadingFile}
                      className="b3-tab-btn flex min-h-[42px] items-center gap-2 rounded-xl border px-4 text-xs font-semibold whitespace-nowrap disabled:opacity-45 sm:text-sm"
                      style={{
                        backgroundColor: 'var(--bg-canvas)',
                        borderColor: 'var(--border-hairline)',
                        color: 'var(--text-primary)',
                      }}
                    >
                      <Sparkles className="h-4 w-4 shrink-0" aria-hidden="true" />
                      Enviar al Formateador
                    </button>
                  </div>

                  {!fmtLang && selectedEntry.language && (
                    <p className="mt-2 text-xs" style={{color: 'var(--text-muted)'}}>
                      El Formateador admite HTML, CSS, JS y JSON; {LANGUAGE_LABELS[selectedEntry.language]} sí puedes enviarlo al Doctor de Seguridad.
                    </p>
                  )}

                  {truncated && (
                    <div
                      className="mt-3 flex items-center gap-2 rounded-xl px-3.5 py-2 text-xs font-medium"
                      style={{backgroundColor: 'var(--warning-bg)', color: 'var(--warning-text)'}}
                    >
                      <AlertTriangle className="h-4 w-4 shrink-0" aria-hidden="true" />
                      Archivo grande: se muestran los primeros {formatLimitMb(getTextLimits().previewMaxBytes)} leídos por trozos para mantener la fluidez.
                    </div>
                  )}

                  <div className="mt-4">
                    {loadingFile ? (
                      <p
                        className="rounded-xl border p-8 text-center text-sm"
                        style={{
                          backgroundColor: 'var(--bg-code)',
                          borderColor: 'var(--border-hairline)',
                          color: 'var(--text-muted)',
                        }}
                      >
                        Leyendo archivo localmente...
                      </p>
                    ) : (
                      <HighlightedCode code={fileText} language={selectedEntry.language ?? 'txt'} />
                    )}
                  </div>
                </div>
              )}
            </section>
          </div>
        )}
      </div>
    </div>
  );
};
