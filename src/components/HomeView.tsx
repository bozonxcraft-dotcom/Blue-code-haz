import React, {useMemo, useRef, useState} from 'react';
import {ArrowRight, Download, Search, Upload, X} from 'lucide-react';
import type {AdaptiveLevel} from '../lib/adaptive';
import type {AppView} from './AppHeader';
import {ToolCosmicIcon, type CosmicToolIconId} from './ToolCosmicIcon';

interface HomeViewProps {
  onSelectTool: (view: AppView) => void;
  onExportBackup: () => void;
  onImportBackup: (file: File) => void;
  backupMessage: {type: 'ok' | 'error'; text: string} | null;
  level?: AdaptiveLevel;
}

const TOOLS: ReadonlyArray<{
  id: CosmicToolIconId;
  title: string;
  keywords: string;
  cosmicPos: string;
  cosmicCard?: boolean;
}> = [
  {id: 'converter', title: 'Convertidor', keywords: 'html css js unir separar', cosmicPos: '24% 26%'},
  {id: 'qr', title: 'Generador QR', keywords: 'qr png enlace wifi', cosmicPos: '46% 36%'},
  {id: 'formatter', title: 'Formateador', keywords: 'limpiar ordenar minificar json', cosmicPos: '68% 48%'},
  {id: 'doctor', title: 'Seguridad', keywords: 'seguridad malware api zip sombreros', cosmicPos: '52% 40%', cosmicCard: true},
  {id: 'legal', title: 'Doctor Legal', keywords: 'ley 1581 privacidad paises tratados', cosmicPos: '32% 58%'},
  {id: 'learn', title: 'Aprende', keywords: 'retos traductor repaso guia', cosmicPos: '62% 32%', cosmicCard: true},
  {id: 'toolbox', title: 'Navaja', keywords: 'html texto qr notas controladores', cosmicPos: '78% 28%'},
  {id: 'containment', title: 'Contención', keywords: 'emergencia calma ia checklist', cosmicPos: '20% 66%'},
  {id: 'files', title: 'Mis Archivos', keywords: 'carpetas zip graficas 3d', cosmicPos: '44% 62%', cosmicCard: true},
  {id: 'bolsa', title: 'Bolsa', keywords: 'acciones simulador proyeccion contabilidad cop usd', cosmicPos: '58% 44%', cosmicCard: true},
];

export const HomeView: React.FC<HomeViewProps> = ({
  onSelectTool,
  onExportBackup,
  onImportBackup,
  backupMessage,
}) => {
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [searchQuery, setSearchQuery] = useState('');

  const filteredTools = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return TOOLS;
    return TOOLS.filter(
      (t) =>
        t.title.toLowerCase().includes(q) ||
        t.keywords.toLowerCase().includes(q),
    );
  }, [searchQuery]);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) onImportBackup(file);
    e.target.value = '';
  };

  return (
    <div className="relative flex w-full flex-1 flex-col overflow-clip">
      <div className="relative z-10 mx-auto flex w-full max-w-3xl flex-1 flex-col gap-6 px-4 py-6 sm:gap-8 sm:px-6 sm:py-10 lg:max-w-5xl xl:max-w-6xl">
        <div className="bc-glass-panel mx-auto w-full max-w-xl p-5 text-center sm:p-6">
          <h1
            className="text-2xl font-bold tracking-tight sm:text-3xl"
            style={{color: 'var(--text-primary)', textWrap: 'balance'}}
          >
            Tu suite offline de código
          </h1>
          <p
            className="mt-2 text-sm leading-relaxed"
            style={{color: 'var(--text-secondary)'}}
          >
            Rápido, privado y guardado en tu equipo.
          </p>

          <div className="relative mt-4">
            <Search
              className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2"
              style={{color: 'var(--text-secondary)'}}
              aria-hidden="true"
            />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Buscar herramienta…"
              aria-label="Buscar herramienta en Inicio"
              className="min-h-[44px] w-full border pr-11 pl-10 text-sm"
              style={{
                backgroundColor: 'var(--bc-glass-bg-subtle)',
                borderColor: 'var(--bc-glass-border)',
                borderRadius: 'var(--radius-btn)',
                color: 'var(--text-primary)',
              }}
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery('')}
                aria-label="Limpiar búsqueda"
                className="absolute top-1/2 right-1 flex h-10 w-10 -translate-y-1/2 items-center justify-center rounded-lg"
                style={{color: 'var(--text-secondary)'}}
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            )}
          </div>
        </div>

        <section
          aria-label="Herramientas principales"
          className="relative z-10"
        >
          {filteredTools.length === 0 ? (
            <div
              className="bc-glass-panel p-8 text-center text-sm"
              style={{color: 'var(--text-secondary)'}}
            >
              Sin resultados para &ldquo;{searchQuery.trim()}&rdquo;.
            </div>
          ) : (
            <div className="b3-stagger grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-3">
              {filteredTools.map(({id, title, cosmicPos}) => (
                <button
                  key={id}
                  type="button"
                  onClick={() => onSelectTool(id)}
                  className="calm-button-card b3-card-lift group flex min-h-[96px] w-full flex-col items-center justify-center gap-2 px-4 py-4 text-center sm:min-h-[88px] sm:flex-row sm:justify-start sm:gap-4 sm:px-5 sm:py-4 sm:text-left"
                >
                  <ToolCosmicIcon
                    id={id}
                    cosmicPos={cosmicPos}
                    sizeClass="h-10 w-10 sm:h-11 sm:w-11"
                  />
                  <h2
                    className="text-sm leading-tight font-semibold tracking-tight sm:text-[15px]"
                    style={{color: 'var(--text-primary)'}}
                  >
                    {title}
                  </h2>
                </button>
              ))}
            </div>
          )}
        </section>

        <div className="relative z-10 flex justify-center">
          <button
            type="button"
            onClick={() => onSelectTool('learn')}
            className="btn-primary inline-flex min-h-[48px] items-center gap-2 px-6 text-sm font-semibold shadow-lg"
          >
            <span>Abrir guía en Aprende</span>
            <ArrowRight className="h-4 w-4 shrink-0" aria-hidden="true" />
          </button>
        </div>

        <footer className="bc-glass-panel relative z-10 flex flex-col items-stretch justify-between gap-4 p-4 sm:flex-row sm:items-center sm:px-5 sm:py-4">
          <p className="text-center text-xs sm:text-left sm:text-sm" style={{color: 'var(--text-secondary)'}}>
            Datos locales. Haz una copia si cambias de equipo.
          </p>

          <div className="bc-grid-2 shrink-0 sm:w-auto sm:min-w-[260px]">
            <button
              type="button"
              onClick={onExportBackup}
              className="bc-choice-btn whitespace-nowrap"
            >
              <Download className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span>Exportar</span>
            </button>
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="bc-choice-btn whitespace-nowrap"
            >
              <Upload className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span>Importar</span>
            </button>
            <input
              ref={fileInputRef}
              type="file"
              accept=".json,application/json"
              onChange={handleFileChange}
              className="hidden"
              aria-label="Seleccionar archivo de respaldo JSON"
            />
          </div>
        </footer>

        {backupMessage && (
          <div
            role="status"
            aria-live="polite"
            className="relative z-10 mt-4 border px-4 py-3 text-center text-sm font-medium"
            style={{
              backgroundColor: backupMessage.type === 'ok' ? 'var(--success-bg)' : 'var(--danger-bg)',
              borderColor: 'var(--border-hairline)',
              borderRadius: 'var(--radius-btn)',
              color: backupMessage.type === 'ok' ? 'var(--success-text)' : 'var(--danger-text)',
            }}
          >
            {backupMessage.text}
          </div>
        )}
      </div>
    </div>
  );
};
