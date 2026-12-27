import React, {lazy, Suspense, useMemo, useRef, useState} from 'react';
import {ToolCosmicIcon} from './ToolCosmicIcon';
import {
  AlertTriangle,
  ArrowLeft,
  ArrowLeftRight,
  Check,
  Copy,
  Download,
  Eye,
  FileCode2,
  FolderOpen,
  LayoutTemplate,
  LifeBuoy,
  Pin,
  Plus,
  QrCode,
  ScanLine,
  Search,
  Sparkles,
  StickyNote,
  Trash2,
  Upload,
  Usb,
} from 'lucide-react';
import type {AdaptiveLevel} from '../lib/adaptive';
import {copyToClipboard} from '../lib/clipboard';
import {downloadTextFile} from '../lib/storage';
import {
  classifyQrPayload,
  htmlToPlainText,
  plainTextToHtml,
  PROJECT_TEMPLATES,
  type ProjectTemplate,
  type QuickNote,
  type ToolboxState,
} from '../lib/toolbox';

const ControladoresPro = lazy(() =>
  import('./ControladoresPro').then((m) => ({default: m.ControladoresPro})),
);

type ToolboxTab = 'translator' | 'reader' | 'templates' | 'notes' | 'drivers';

interface ToolboxViewProps {
  state: ToolboxState;
  onChange: (next: ToolboxState) => void;
  level: AdaptiveLevel;
  onBack: () => void;
  onSendToConverter: (html: string) => void;
  onSendToQrGenerator: (text: string) => void;
  onOpenTermId?: (termId: string) => void;
  onNavigateTool?: (view: 'files' | 'containment' | 'qr' | 'formatter') => void;
}

const MAX_QR_IMAGE_BYTES = 8 * 1024 * 1024;

const TABS: ReadonlyArray<{
  id: ToolboxTab;
  label: string;
  Icon: React.ComponentType<{className?: string}>;
}> = [
  {id: 'translator', label: '1. HTML ↔ Texto', Icon: ArrowLeftRight},
  {id: 'reader', label: '2. Lector QR', Icon: ScanLine},
  {id: 'templates', label: '3. Plantillas', Icon: LayoutTemplate},
  {id: 'notes', label: '4. Notas rápidas', Icon: StickyNote},
  {id: 'drivers', label: '5. Controladores', Icon: Usb},
];

export const ToolboxView: React.FC<ToolboxViewProps> = ({
  state,
  onChange,
  level,
  onBack,
  onSendToConverter,
  onSendToQrGenerator,
  onOpenTermId,
  onNavigateTool,
}) => {
  const [tab, setTab] = useState<ToolboxTab>('translator');
  const [copiedId, setCopiedId] = useState<string | null>(null);

  // QR reader state
  const qrInputRef = useRef<HTMLInputElement | null>(null);
  const [qrResult, setQrResult] = useState<string | null>(null);
  const [qrError, setQrError] = useState<string | null>(null);
  const [qrFileName, setQrFileName] = useState<string | null>(null);
  const [qrBusy, setQrBusy] = useState(false);

  // Template preview state
  const [previewTemplate, setPreviewTemplate] = useState<ProjectTemplate | null>(null);
  const [codeTemplateId, setCodeTemplateId] = useState<string | null>(null);

  // Notes state
  const [noteTitle, setNoteTitle] = useState('');
  const [noteBody, setNoteBody] = useState('');
  const [noteSearch, setNoteSearch] = useState('');

  const isBasic = level === 'basico';
  const isAdvanced = level === 'avanzado';

  const markCopied = (id: string) => {
    setCopiedId(id);
    window.setTimeout(() => setCopiedId((prev) => (prev === id ? null : prev)), 2000);
  };

  const copyText = async (text: string, id: string) => {
    const ok = await copyToClipboard(text);
    if (ok) markCopied(id);
  };

  // Translator output
  const translatorOutput = useMemo(() => {
    return state.translatorMode === 'html-to-text'
      ? htmlToPlainText(state.translatorInput)
      : plainTextToHtml(state.translatorInput);
  }, [state.translatorInput, state.translatorMode]);

  const handleSwapTranslator = () => {
    onChange({
      ...state,
      translatorMode:
        state.translatorMode === 'html-to-text' ? 'text-to-html' : 'html-to-text',
      translatorInput: translatorOutput || state.translatorInput,
    });
  };

  // QR Reader handler (100% offline canvas + jsQR)
  const handleQrFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;

    setQrError(null);
    setQrResult(null);
    setQrFileName(file.name);

    if (file.size > MAX_QR_IMAGE_BYTES) {
      setQrError('La imagen es muy pesada (máximo 8 MB). Prueba con una foto más liviana.');
      return;
    }

    setQrBusy(true);
    const objectUrl = URL.createObjectURL(file);
    try {
      const img = await new Promise<HTMLImageElement>((resolve, reject) => {
        const image = new Image();
        image.onload = () => resolve(image);
        image.onerror = () => reject(new Error('No se pudo cargar la imagen.'));
        image.src = objectUrl;
      });

      const maxSide = 1400;
      const scale = Math.min(1, maxSide / Math.max(img.width, img.height));
      const width = Math.max(1, Math.round(img.width * scale));
      const height = Math.max(1, Math.round(img.height * scale));

      const canvas = document.createElement('canvas');
      canvas.width = width;
      canvas.height = height;
      const ctx = canvas.getContext('2d', {willReadFrequently: true});
      if (!ctx) throw new Error('No se pudo preparar la lectura de imagen.');

      ctx.fillStyle = '#FFFFFF';
      ctx.fillRect(0, 0, width, height);
      ctx.drawImage(img, 0, 0, width, height);

      const imageData = ctx.getImageData(0, 0, width, height);
      const {default: jsQR} = await import('jsqr');
      const decoded = jsQR(imageData.data, imageData.width, imageData.height, {
        inversionAttempts: 'attemptBoth',
      });

      if (!decoded || !decoded.data) {
        setQrError(
          'No encontré un código QR claro en esta foto. Intenta con una imagen más nítida y bien encuadrada.',
        );
      } else {
        setQrResult(decoded.data);
      }
    } catch {
      setQrError('No pude leer esa imagen. Usa un archivo PNG, JPG o WebP válido.');
    } finally {
      URL.revokeObjectURL(objectUrl);
      setQrBusy(false);
    }
  };

  const qrInfo = qrResult ? classifyQrPayload(qrResult) : null;

  // Notes handlers
  const handleAddNote = () => {
    const title = noteTitle.trim();
    const content = noteBody.trim();
    if (!title && !content) return;

    const note: QuickNote = {
      id: `note-${Date.now()}`,
      title: title || 'Nota sin título',
      content,
      pinned: false,
      updatedAt: new Date().toISOString(),
    };
    onChange({
      ...state,
      notes: [note, ...state.notes],
    });
    setNoteTitle('');
    setNoteBody('');
  };

  const handleTogglePin = (id: string) => {
    onChange({
      ...state,
      notes: state.notes.map((n) => (n.id === id ? {...n, pinned: !n.pinned} : n)),
    });
  };

  const handleDeleteNote = (id: string) => {
    onChange({
      ...state,
      notes: state.notes.filter((n) => n.id !== id),
    });
  };

  const handleNoteKeyDown = (e: React.KeyboardEvent) => {
    if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') {
      e.preventDefault();
      handleAddNote();
    }
  };

  const filteredNotes = useMemo(() => {
    const q = noteSearch.trim().toLowerCase();
    const list = q
      ? state.notes.filter(
          (n) => n.title.toLowerCase().includes(q) || n.content.toLowerCase().includes(q),
        )
      : state.notes;
    return [...list].sort((a, b) => Number(b.pinned) - Number(a.pinned));
  }, [noteSearch, state.notes]);

  return (
    <div className="mx-auto w-full max-w-6xl px-4 py-5 sm:px-6 sm:py-7">
      {/* Encabezado modular */}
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
            <ToolCosmicIcon id="toolbox" cosmicPos="78% 28%" sizeClass="h-10 w-10" />
            <div className="min-w-0">
              <h1 className="cosmos-text-primary truncate text-xl font-bold tracking-tight sm:text-2xl">
                Navaja Completa
              </h1>
              {!isAdvanced && (
                <p className="line-clamp-1 text-xs" style={{color: 'var(--text-muted)'}}>
                  {isBasic
                    ? 'Cinco utilidades locales para texto, QR, plantillas, notas y controladores.'
                    : 'Traductor, Lector QR, Plantillas, Notas y Controladores — todo sin internet.'}
                </p>
              )}
            </div>
          </div>

          {isAdvanced && (
            <span className="font-code text-xs" style={{color: 'var(--text-muted)'}}>
              Atajo notas: Ctrl+Enter
            </span>
          )}
        </div>

        {/* Accesos rápidos integrados */}
        {onNavigateTool && (
          <div className="mt-3.5 grid grid-cols-2 gap-2 sm:grid-cols-4">
            {(
              [
                {view: 'files', label: 'Archivos', Icon: FolderOpen},
                {view: 'containment', label: 'Ayuda', Icon: LifeBuoy},
                {view: 'qr', label: 'Generar QR', Icon: QrCode},
                {view: 'formatter', label: 'Formateador', Icon: Sparkles},
              ] as const
            ).map(({view, label, Icon}) => (
              <button
                key={view}
                type="button"
                onClick={() => onNavigateTool(view)}
                className="b3-card-lift flex min-h-[40px] items-center justify-center gap-2 rounded-xl border px-3 text-xs font-semibold sm:text-sm"
                style={{
                  backgroundColor: 'var(--bg-surface)',
                  borderColor: 'var(--border-hairline)',
                  color: 'var(--text-primary)',
                }}
              >
                <Icon className="h-4 w-4 shrink-0" style={{color: 'var(--accent-text)'}} aria-hidden="true" />
                {label}
              </button>
            ))}
          </div>
        )}
      </header>

      {/* Franja horizontal numerada de módulos */}
      <div
        role="tablist"
        aria-label="Herramientas de la Navaja Completa"
        className="b3-hstrip mt-4 flex gap-1.5 rounded-2xl p-1.5"
        style={{backgroundColor: 'var(--bg-subtle)'}}
      >
        {TABS.map(({id, label, Icon}) => {
          const active = tab === id;
          return (
            <button
              key={id}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => setTab(id)}
              className="b3-tab-btn flex min-h-[44px] shrink-0 items-center gap-2 rounded-xl px-3.5 text-xs font-semibold whitespace-nowrap sm:text-sm"
              style={{
                backgroundColor: active ? 'var(--accent)' : 'transparent',
                color: active ? '#FFFFFF' : 'var(--text-secondary)',
              }}
            >
              <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
              {label}
              {id === 'notes' && state.notes.length > 0 && (
                <span
                  className="font-code ml-0.5 rounded-md px-1.5 py-0.5 text-[11px]"
                  style={{
                    backgroundColor: active ? 'rgba(255,255,255,0.2)' : 'var(--bg-surface)',
                    color: active ? '#FFFFFF' : 'var(--text-muted)',
                  }}
                >
                  {state.notes.length}
                </span>
              )}
            </button>
          );
        })}
      </div>

      {/* Contenedor animado por módulo */}
      <div key={tab} className="b3-panel-in mt-4">
        {/* 1. Traductor HTML <-> Texto simple */}
        {tab === 'translator' && (
          <section className="calm-surface rounded-2xl p-5">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="text-base font-bold sm:text-lg" style={{color: 'var(--text-primary)'}}>
                  Traductor de código y texto
                </h2>
                {!isAdvanced && (
                  <p className="mt-1 text-xs sm:text-sm" style={{color: 'var(--text-secondary)'}}>
                    {isBasic
                      ? 'Pega código HTML para leer solo el texto limpio, o escribe texto normal con # títulos y - listas para convertirlo en HTML listo.'
                      : 'Convierte entre HTML y texto plano sin salir de tu navegador.'}
                  </p>
                )}
              </div>

              <button
                type="button"
                onClick={handleSwapTranslator}
                className="b3-tab-btn flex min-h-[42px] items-center gap-2 rounded-xl border px-3.5 text-xs font-semibold whitespace-nowrap sm:text-sm"
                style={{
                  backgroundColor: 'var(--accent-soft)',
                  borderColor: 'var(--accent)',
                  color: 'var(--accent-text)',
                }}
              >
                <ArrowLeftRight className="h-4 w-4 shrink-0" aria-hidden="true" />
                {state.translatorMode === 'html-to-text' ? 'HTML → Texto' : 'Texto → HTML'}
              </button>
            </div>

            <div className="mt-4 grid grid-cols-1 items-start gap-4 lg:grid-cols-2">
              <div className="overflow-hidden rounded-xl border" style={{borderColor: 'var(--border-hairline)'}}>
                <div
                  className="flex items-center justify-between border-b px-3.5 py-2"
                  style={{backgroundColor: 'var(--bg-subtle)', borderColor: 'var(--border-hairline)'}}
                >
                  <label htmlFor="translator-in" className="text-xs font-semibold" style={{color: 'var(--text-primary)'}}>
                    {state.translatorMode === 'html-to-text'
                      ? 'Código HTML de entrada'
                      : 'Texto simple (# título, - lista)'}
                  </label>
                  <span className="font-code text-[11px]" style={{color: 'var(--text-muted)'}}>
                    {state.translatorInput.length} car.
                  </span>
                </div>
                <textarea
                  id="translator-in"
                  value={state.translatorInput}
                  onChange={(e) => onChange({...state, translatorInput: e.target.value})}
                  rows={12}
                  className={`block w-full border-0 p-4 text-sm leading-relaxed focus:outline-none ${
                    state.translatorMode === 'html-to-text' ? 'font-code' : ''
                  }`}
                  style={{
                    backgroundColor: 'var(--bg-code)',
                    color: 'var(--text-primary)',
                  }}
                />
              </div>

              <div
                className="overflow-hidden rounded-xl border lg:sticky lg:top-20"
                style={{borderColor: 'var(--border-hairline)'}}
              >
                <div
                  className="flex flex-wrap items-center justify-between gap-2 border-b px-3.5 py-2"
                  style={{backgroundColor: 'var(--bg-subtle)', borderColor: 'var(--border-hairline)'}}
                >
                  <label htmlFor="translator-out" className="text-xs font-semibold" style={{color: 'var(--text-primary)'}}>
                    {state.translatorMode === 'html-to-text'
                      ? 'Texto simple limpio'
                      : 'HTML generado (seguro)'}
                  </label>
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => void copyText(translatorOutput, 'translator')}
                      className="b3-tab-btn flex min-h-[32px] items-center gap-1 rounded-lg px-2.5 text-xs font-semibold text-white"
                      style={{backgroundColor: 'var(--accent)'}}
                    >
                      {copiedId === 'translator' ? (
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
                    <button
                      type="button"
                      onClick={() =>
                        downloadTextFile(
                          state.translatorMode === 'html-to-text'
                            ? 'texto-limpio.txt'
                            : 'bloque.html',
                          translatorOutput,
                          state.translatorMode === 'html-to-text' ? 'text/plain' : 'text/html',
                        )
                      }
                      className="b3-tab-btn flex min-h-[32px] items-center gap-1 rounded-lg border px-2.5 text-xs font-semibold"
                      style={{
                        backgroundColor: 'var(--bg-surface)',
                        borderColor: 'var(--border-hairline)',
                        color: 'var(--text-primary)',
                      }}
                    >
                      <Download className="h-3.5 w-3.5" aria-hidden="true" />
                      Guardar
                    </button>
                  </div>
                </div>
                <textarea
                  id="translator-out"
                  readOnly
                  value={translatorOutput}
                  rows={12}
                  className={`block w-full border-0 p-4 text-sm leading-relaxed focus:outline-none ${
                    state.translatorMode === 'text-to-html' ? 'font-code' : ''
                  }`}
                  style={{
                    backgroundColor: 'var(--bg-canvas)',
                    color: 'var(--text-primary)',
                  }}
                />
              </div>
            </div>
          </section>
        )}

        {/* 2. Lector de QR offline */}
        {tab === 'reader' && (
          <section className="calm-surface rounded-2xl p-5">
            <h2 className="text-base font-bold sm:text-lg" style={{color: 'var(--text-primary)'}}>
              Lector de QR
            </h2>
            {!isAdvanced && (
              <p className="mt-1 text-xs sm:text-sm" style={{color: 'var(--text-secondary)'}}>
                {isBasic
                  ? 'Sube una foto o captura de pantalla que tenga un código QR. Lo leo en tu mismo celular o computador, sin enviar la foto a internet.'
                  : 'Decodifica imágenes PNG, JPG o WebP localmente con análisis de enlaces.'}
              </p>
            )}

            <div
              className="b3-dropzone mt-4 flex flex-col items-center justify-center rounded-2xl border-2 border-dashed p-9 text-center"
              style={{
                backgroundColor: 'var(--bg-subtle)',
                borderColor: 'var(--border-strong)',
              }}
            >
              <div
                className="flex h-14 w-14 items-center justify-center rounded-2xl border"
                style={{
                  backgroundColor: 'var(--bg-surface)',
                  borderColor: 'var(--border-hairline)',
                }}
              >
                <ScanLine className="h-7 w-7" style={{color: 'var(--accent-text)'}} aria-hidden="true" />
              </div>
              <p className="mt-3 text-sm font-semibold" style={{color: 'var(--text-primary)'}}>
                {qrBusy ? 'Leyendo imagen...' : qrFileName ? `Archivo: ${qrFileName}` : 'Elige una foto con código QR'}
              </p>
              <p className="mt-1 text-xs" style={{color: 'var(--text-muted)'}}>
                PNG, JPG o WebP · máximo 8 MB · procesamiento 100% local
              </p>
              <button
                type="button"
                onClick={() => qrInputRef.current?.click()}
                disabled={qrBusy}
                className="b3-tab-btn mt-4 flex min-h-[46px] items-center gap-2 rounded-xl px-6 text-sm font-semibold text-white"
                style={{backgroundColor: 'var(--accent)'}}
              >
                <Upload className="h-4 w-4 shrink-0" aria-hidden="true" />
                Subir foto de QR
              </button>
              <input
                ref={qrInputRef}
                type="file"
                accept="image/png,image/jpeg,image/webp,image/*"
                onChange={handleQrFile}
                className="hidden"
                aria-label="Subir foto de código QR"
              />
            </div>

            {qrError && (
              <p
                role="alert"
                className="b3-panel-in mt-4 rounded-xl px-4 py-3 text-sm font-medium"
                style={{backgroundColor: 'var(--danger-bg)', color: 'var(--danger-text)'}}
              >
                {qrError}
              </p>
            )}

            {qrResult && qrInfo && (
              <div
                className="b3-panel-in mt-4 rounded-xl border p-5"
                style={{
                  backgroundColor: 'var(--bg-canvas)',
                  borderColor: 'var(--border-hairline)',
                }}
              >
                <p className="text-xs font-semibold" style={{color: 'var(--accent-text)'}}>
                  Detectado: {qrInfo.kind}
                </p>
                <p
                  className="font-code mt-2 rounded-xl p-3 text-sm break-all"
                  style={{
                    backgroundColor: 'var(--bg-code)',
                    color: 'var(--text-primary)',
                  }}
                >
                  {qrResult}
                </p>

                {qrInfo.warning && (
                  <div
                    className="mt-3 flex items-start gap-2 rounded-xl p-3 text-xs font-medium"
                    style={{
                      backgroundColor: 'var(--warning-bg)',
                      color: 'var(--warning-text)',
                    }}
                  >
                    <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
                    <span>{qrInfo.warning}</span>
                  </div>
                )}

                <div className="mt-4 flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={() => void copyText(qrResult, 'qr-read')}
                    className="b3-tab-btn flex min-h-[42px] items-center gap-2 rounded-xl px-4 text-sm font-semibold text-white"
                    style={{backgroundColor: 'var(--accent)'}}
                  >
                    {copiedId === 'qr-read' ? (
                      <>
                        <Check className="h-4 w-4" aria-hidden="true" />
                        Copiado
                      </>
                    ) : (
                      <>
                        <Copy className="h-4 w-4" aria-hidden="true" />
                        Copiar contenido
                      </>
                    )}
                  </button>
                  <button
                    type="button"
                    onClick={() => onSendToQrGenerator(qrResult)}
                    className="b3-tab-btn flex min-h-[42px] items-center gap-2 rounded-xl border px-4 text-sm font-semibold"
                    style={{
                      backgroundColor: 'var(--bg-surface)',
                      borderColor: 'var(--border-hairline)',
                      color: 'var(--text-primary)',
                    }}
                  >
                    Volver a generar este QR
                  </button>
                </div>
              </div>
            )}
          </section>
        )}

        {/* 3. Generador de ideas / Plantillas */}
        {tab === 'templates' && (
          <section className="calm-surface rounded-2xl p-5">
            <h2 className="text-base font-bold sm:text-lg" style={{color: 'var(--text-primary)'}}>
              Generador de ideas y plantillas
            </h2>
            {!isAdvanced && (
              <p className="mt-1 text-xs sm:text-sm" style={{color: 'var(--text-secondary)'}}>
                {isBasic
                  ? 'Escoge una página ya armada para no empezar desde cero. Puedes verla, descargarla o abrirla en el Convertidor para cambiarle el texto.'
                  : 'Tres bases HTML limpias listas para personalizar en el Convertidor.'}
              </p>
            )}
            {isBasic && onOpenTermId && (
              <p className="mt-2 text-xs" style={{color: 'var(--text-muted)'}}>
                ¿Dudas con palabras legales?{' '}
                <button
                  type="button"
                  onClick={() => onOpenTermId('nit')}
                  className="font-semibold underline"
                  style={{color: 'var(--accent-text)'}}
                >
                  ¿Qué es NIT?
                </button>{' '}
                ·{' '}
                <button
                  type="button"
                  onClick={() => onOpenTermId('ley-1581')}
                  className="font-semibold underline"
                  style={{color: 'var(--accent-text)'}}
                >
                  ¿Qué es Ley 1581?
                </button>
              </p>
            )}

            <div className="b3-stagger mt-4 grid grid-cols-1 gap-4 lg:grid-cols-3">
              {PROJECT_TEMPLATES.map((tpl) => {
                const showingCode = codeTemplateId === tpl.id;
                return (
                  <article
                    key={tpl.id}
                    className="b3-card-lift flex flex-col justify-between rounded-xl border p-5"
                    style={{
                      backgroundColor: 'var(--bg-canvas)',
                      borderColor: 'var(--border-hairline)',
                    }}
                  >
                    <div>
                      <h3 className="text-base font-bold" style={{color: 'var(--text-primary)'}}>
                        {tpl.title}
                      </h3>
                      <p className="mt-1.5 text-sm leading-relaxed" style={{color: 'var(--text-secondary)'}}>
                        {tpl.subtitle}
                      </p>
                      {isBasic && (
                        <p className="mt-2 text-xs" style={{color: 'var(--text-muted)'}}>
                          {tpl.bestFor}
                        </p>
                      )}
                      <p className="mt-3 text-xs font-semibold" style={{color: 'var(--accent-text)'}}>
                        {tpl.tags.join(' · ')}
                      </p>
                    </div>

                    <div className="mt-5 space-y-2">
                      <button
                        type="button"
                        onClick={() => onSendToConverter(tpl.html)}
                        className="b3-tab-btn flex min-h-[42px] w-full items-center justify-center gap-2 rounded-xl px-4 text-sm font-semibold text-white"
                        style={{backgroundColor: 'var(--accent)'}}
                      >
                        <FileCode2 className="h-4 w-4 shrink-0" aria-hidden="true" />
                        Abrir en Convertidor
                      </button>
                      <div className="grid grid-cols-3 gap-1.5">
                        <button
                          type="button"
                          onClick={() => setPreviewTemplate(tpl)}
                          className="b3-tab-btn flex min-h-[38px] items-center justify-center gap-1 rounded-xl border text-xs font-semibold"
                          style={{
                            backgroundColor: 'var(--bg-surface)',
                            borderColor: 'var(--border-hairline)',
                            color: 'var(--text-primary)',
                          }}
                        >
                          <Eye className="h-3.5 w-3.5" aria-hidden="true" />
                          Ver
                        </button>
                        <button
                          type="button"
                          onClick={() => setCodeTemplateId(showingCode ? null : tpl.id)}
                          className="b3-tab-btn flex min-h-[38px] items-center justify-center rounded-xl border text-xs font-semibold"
                          style={{
                            backgroundColor: 'var(--bg-surface)',
                            borderColor: 'var(--border-hairline)',
                            color: 'var(--text-primary)',
                          }}
                        >
                          {showingCode ? 'Ocultar' : 'Código'}
                        </button>
                        <button
                          type="button"
                          onClick={() => downloadTextFile(`${tpl.id}.html`, tpl.html, 'text/html')}
                          className="b3-tab-btn flex min-h-[38px] items-center justify-center rounded-xl border text-xs font-semibold"
                          style={{
                            backgroundColor: 'var(--bg-surface)',
                            borderColor: 'var(--border-hairline)',
                            color: 'var(--text-primary)',
                          }}
                        >
                          Bajar
                        </button>
                      </div>
                    </div>
                  </article>
                );
              })}
            </div>

            {codeTemplateId && (
              <div key={codeTemplateId} className="b3-panel-in mt-4">
                {PROJECT_TEMPLATES.filter((t) => t.id === codeTemplateId).map((tpl) => (
                  <div
                    key={tpl.id}
                    className="rounded-xl border p-4"
                    style={{
                      backgroundColor: 'var(--bg-code)',
                      borderColor: 'var(--border-hairline)',
                    }}
                  >
                    <div className="mb-2 flex items-center justify-between gap-2">
                      <span className="text-xs font-bold" style={{color: 'var(--text-primary)'}}>
                        Código de {tpl.title}
                      </span>
                      <button
                        type="button"
                        onClick={() => void copyText(tpl.html, tpl.id)}
                        className="b3-tab-btn flex min-h-[34px] items-center gap-1 rounded-lg px-3 text-xs font-semibold"
                        style={{
                          backgroundColor: 'var(--accent-soft)',
                          color: 'var(--accent-text)',
                        }}
                      >
                        {copiedId === tpl.id ? 'Copiado' : 'Copiar HTML'}
                      </button>
                    </div>
                    <pre
                      className="font-code max-h-72 overflow-auto text-xs leading-relaxed"
                      style={{color: 'var(--text-primary)'}}
                    >
                      {tpl.html}
                    </pre>
                  </div>
                ))}
              </div>
            )}

            {previewTemplate && (
              <div
                key={previewTemplate.id}
                className="b3-panel-in mt-4 rounded-xl border p-4"
                style={{borderColor: 'var(--border-strong)', backgroundColor: 'var(--bg-canvas)'}}
              >
                <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                  <span className="text-sm font-bold" style={{color: 'var(--text-primary)'}}>
                    Vista previa: {previewTemplate.title}
                  </span>
                  <button
                    type="button"
                    onClick={() => setPreviewTemplate(null)}
                    className="b3-tab-btn min-h-[36px] rounded-xl border px-3 text-xs font-semibold"
                    style={{
                      borderColor: 'var(--border-hairline)',
                      color: 'var(--text-primary)',
                    }}
                  >
                    Cerrar vista
                  </button>
                </div>
                <iframe
                  title={`Vista previa de ${previewTemplate.title}`}
                  sandbox=""
                  srcDoc={previewTemplate.html}
                  className="h-96 w-full rounded-xl border bg-white"
                  style={{borderColor: 'var(--border-hairline)'}}
                />
              </div>
            )}
          </section>
        )}

        {/* 4. Notas rápidas (escritorio 2 columnas: compositor fijo + lista) */}
        {tab === 'notes' && (
          <div className="grid grid-cols-1 items-start gap-4 lg:grid-cols-[330px_minmax(0,1fr)]">
            <section
              className="calm-surface rounded-2xl p-5 lg:sticky lg:top-20"
              onKeyDown={handleNoteKeyDown}
            >
              <h2 className="text-base font-bold sm:text-lg" style={{color: 'var(--text-primary)'}}>
                Nueva nota
              </h2>
              {!isAdvanced && (
                <p className="mt-1 text-xs leading-relaxed" style={{color: 'var(--text-secondary)'}}>
                  {isBasic
                    ? 'Se guarda solo aquí y entra en tu copia JSON.'
                    : 'Bloc local con búsqueda, fijado y descarga.'}
                </p>
              )}

              <div className="mt-4 space-y-3">
                <input
                  type="text"
                  value={noteTitle}
                  onChange={(e) => setNoteTitle(e.target.value)}
                  placeholder="Título de la idea..."
                  aria-label="Título de la nota"
                  className="min-h-[42px] w-full rounded-xl border px-3.5 text-sm font-semibold"
                  style={{
                    backgroundColor: 'var(--bg-code)',
                    borderColor: 'var(--border-hairline)',
                    color: 'var(--text-primary)',
                  }}
                />
                <textarea
                  value={noteBody}
                  onChange={(e) => setNoteBody(e.target.value)}
                  rows={5}
                  placeholder="Escribe aquí lo que quieras recordar..."
                  aria-label="Contenido de la nota"
                  className="w-full rounded-xl border p-3.5 text-sm leading-relaxed"
                  style={{
                    backgroundColor: 'var(--bg-code)',
                    borderColor: 'var(--border-hairline)',
                    color: 'var(--text-primary)',
                  }}
                />
                <button
                  type="button"
                  onClick={handleAddNote}
                  className="b3-tab-btn flex min-h-[42px] w-full items-center justify-center gap-2 rounded-xl px-5 text-sm font-semibold text-white"
                  style={{backgroundColor: 'var(--accent)'}}
                >
                  <Plus className="h-4 w-4 shrink-0" aria-hidden="true" />
                  Guardar nota
                </button>
              </div>
            </section>

            <section className="calm-surface rounded-2xl p-5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h2 className="text-base font-bold sm:text-lg" style={{color: 'var(--text-primary)'}}>
                  Notas rápidas
                </h2>
                <span className="font-code text-xs" style={{color: 'var(--text-muted)'}}>
                  {filteredNotes.length} {filteredNotes.length === 1 ? 'nota' : 'notas'}
                </span>
              </div>

              <div className="relative mt-3">
                <Search
                  className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2"
                  style={{color: 'var(--text-muted)'}}
                  aria-hidden="true"
                />
                <input
                  type="search"
                  value={noteSearch}
                  onChange={(e) => setNoteSearch(e.target.value)}
                  placeholder="Buscar en tus notas..."
                  aria-label="Buscar notas"
                  className="min-h-[42px] w-full rounded-xl border pr-4 pl-10 text-sm"
                  style={{
                    backgroundColor: 'var(--bg-code)',
                    borderColor: 'var(--border-hairline)',
                    color: 'var(--text-primary)',
                  }}
                />
              </div>

              <div className="mt-4 space-y-2.5">
                {filteredNotes.map((note) => (
                  <article
                    key={note.id}
                    className="b3-card-lift rounded-xl border p-4"
                    style={{
                      backgroundColor: note.pinned ? 'var(--accent-soft)' : 'var(--bg-canvas)',
                      borderColor: note.pinned ? 'var(--accent)' : 'var(--border-hairline)',
                    }}
                  >
                    <div className="flex flex-wrap items-start justify-between gap-2">
                      <div className="min-w-0 flex-1">
                        <h3 className="text-sm font-bold" style={{color: 'var(--text-primary)'}}>
                          {note.title}
                        </h3>
                        {note.content && (
                          <p
                            className="mt-1 text-sm leading-relaxed whitespace-pre-wrap"
                            style={{color: 'var(--text-secondary)'}}
                          >
                            {note.content}
                          </p>
                        )}
                      </div>
                      <div className="flex shrink-0 items-center gap-0.5">
                        <button
                          type="button"
                          onClick={() => handleTogglePin(note.id)}
                          aria-label={note.pinned ? 'Desfijar nota' : 'Fijar nota'}
                          className="b3-tab-btn flex min-h-[34px] min-w-[34px] items-center justify-center rounded-lg"
                          style={{
                            color: note.pinned ? 'var(--accent-text)' : 'var(--text-muted)',
                          }}
                        >
                          <Pin className="h-4 w-4" aria-hidden="true" />
                        </button>
                        <button
                          type="button"
                          onClick={() => void copyText(`${note.title}\n\n${note.content}`, note.id)}
                          aria-label="Copiar nota"
                          className="b3-tab-btn flex min-h-[34px] min-w-[34px] items-center justify-center rounded-lg"
                          style={{color: 'var(--text-secondary)'}}
                        >
                          {copiedId === note.id ? (
                            <Check className="h-4 w-4" style={{color: 'var(--success-text)'}} aria-hidden="true" />
                          ) : (
                            <Copy className="h-4 w-4" aria-hidden="true" />
                          )}
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            downloadTextFile(
                              `${note.title.toLowerCase().replace(/[^a-z0-9]+/g, '-') || 'nota'}.txt`,
                              `${note.title}\n\n${note.content}`,
                              'text/plain',
                            )
                          }
                          aria-label="Descargar nota"
                          className="b3-tab-btn flex min-h-[34px] min-w-[34px] items-center justify-center rounded-lg"
                          style={{color: 'var(--text-secondary)'}}
                        >
                          <Download className="h-4 w-4" aria-hidden="true" />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDeleteNote(note.id)}
                          aria-label="Eliminar nota"
                          className="b3-tab-btn flex min-h-[34px] min-w-[34px] items-center justify-center rounded-lg"
                          style={{color: 'var(--danger-text)'}}
                        >
                          <Trash2 className="h-4 w-4" aria-hidden="true" />
                        </button>
                      </div>
                    </div>
                  </article>
                ))}

                {filteredNotes.length === 0 && (
                  <p className="py-6 text-center text-sm" style={{color: 'var(--text-muted)'}}>
                    No hay notas todavía. Escribe tu primera idea al lado.
                  </p>
                )}
              </div>
            </section>
          </div>
        )}

        {/* 5. Controladores v2 / Pro (carga diferida) */}
        {tab === 'drivers' && (
          <Suspense
            fallback={
              <section
                className="calm-surface rounded-2xl p-8 text-center text-sm"
                style={{color: 'var(--text-secondary)'}}
              >
                Cargando apartado de Controladores...
              </section>
            }
          >
            <ControladoresPro level={level} />
          </Suspense>
        )}
      </div>
    </div>
  );
};
