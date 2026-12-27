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
  {id: 'converter', title: 'Convertidor de código', keywords: 'html css js unir separar', cosmicPos: '24% 26%'},
  {id: 'qr', title: 'Generador de QR', keywords: 'qr png enlace wifi', cosmicPos: '46% 36%'},
  {id: 'formatter', title: 'Formateador de código', keywords: 'limpiar ordenar minificar json', cosmicPos: '68% 48%'},
  {id: 'doctor', title: 'Doctor de Seguridad', keywords: 'seguridad malware api zip sombreros', cosmicPos: '52% 40%', cosmicCard: true},
  {id: 'legal', title: 'Doctor Legal', keywords: 'ley 1581 privacidad paises tratados', cosmicPos: '32% 58%'},
  {id: 'learn', title: 'Aprende', keywords: 'retos traductor repaso guia', cosmicPos: '62% 32%', cosmicCard: true},
  {id: 'toolbox', title: 'Navaja Completa', keywords: 'html texto qr notas controladores', cosmicPos: '78% 28%'},
  {id: 'containment', title: 'Contención / Ayuda', keywords: 'emergencia calma ia checklist', cosmicPos: '20% 66%'},
  {id: 'files', title: 'Mis Archivos y Rendimiento', keywords: 'carpetas zip graficas 3d', cosmicPos: '44% 62%', cosmicCard: true},
  {id: 'bolsa', title: 'Bolsa de Valores', keywords: 'acciones simulador proyeccion contabilidad cop usd', cosmicPos: '58% 44%', cosmicCard: true},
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
      <div className="relative z-10 mx-auto flex w-full max-w-4xl flex-1 flex-col px-4 py-5 sm:px-6 sm:py-8">
        <div className="mx-auto w-full max-w-xl text-center">
          <h1
            className="text-xl font-bold tracking-tight sm:text-3xl"
            style={{
              color: '#F8FAFC',
              textWrap: 'balance',
              textShadow: '0 2px 14px rgba(4, 10, 26, 0.8)',
            }}
          >
            Herramientas tranquilas para tu código
          </h1>
          <p
            className="mt-1.5 text-sm leading-snug sm:text-[15px]"
            style={{
              color: '#E2E8F0',
              textShadow: '0 1px 10px rgba(4, 10, 26, 0.82)',
            }}
          >
            Sin internet y con guardado local. Elige una herramienta.
          </p>

          <div className="relative mt-4">
            <Search
              className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2"
              style={{color: 'var(--text-muted)'}}
              aria-hidden="true"
            />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Buscar herramienta..."
              aria-label="Buscar herramienta en Inicio"
              className="min-h-[44px] w-full rounded-xl border pr-10 pl-10 text-sm shadow-sm sm:text-[15px]"
              style={{
                backgroundColor: 'var(--bg-surface)',
                borderColor: 'var(--border-hairline)',
                color: 'var(--text-primary)',
              }}
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery('')}
                aria-label="Limpiar búsqueda"
                className="absolute top-1/2 right-2 flex h-7 w-7 -translate-y-1/2 items-center justify-center rounded-lg"
                style={{color: 'var(--text-muted)'}}
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            )}
          </div>
        </div>

        <section
          aria-label="Herramientas principales"
          className="relative z-10 mt-5 sm:mt-6"
        >
          {filteredTools.length === 0 ? (
            <div
              className="calm-surface rounded-2xl p-6 text-center text-sm"
              style={{color: 'var(--text-secondary)'}}
            >
              No hay herramientas que coincidan con &ldquo;{searchQuery.trim()}&rdquo;.
            </div>
          ) : (
            <div className="grid grid-cols-2 gap-3 sm:gap-4">
              {filteredTools.map(({id, title, cosmicPos, cosmicCard}) => (
                <button
                  key={id}
                  type="button"
                  onClick={() => onSelectTool(id)}
                  className={`calm-button-card group flex min-h-[76px] w-full flex-col items-center justify-center gap-2 rounded-2xl px-3 py-3.5 text-center sm:min-h-[88px] sm:flex-row sm:justify-start sm:gap-3.5 sm:px-5 sm:py-4 sm:text-left ${
                    cosmicCard ? 'cosmic-card-wash' : ''
                  }`}
                  style={cosmicCard ? ({'--cosmic-pos': cosmicPos} as React.CSSProperties) : undefined}
                >
                  <ToolCosmicIcon
                    id={id}
                    cosmicPos={cosmicPos}
                    sizeClass="h-11 w-11 sm:h-12 sm:w-12"
                  />
                  <h2
                    className="text-[13px] leading-tight font-semibold tracking-tight sm:text-base"
                    style={{color: 'var(--text-primary)'}}
                  >
                    {title}
                  </h2>
                </button>
              ))}
            </div>
          )}
        </section>

        <div className="relative z-10 mt-6 flex justify-center sm:mt-8">
        <button
          type="button"
          onClick={() => onSelectTool('learn')}
          className="calm-surface inline-flex min-h-[48px] items-center gap-2.5 rounded-2xl px-6 text-sm font-semibold transition-transform hover:-translate-y-0.5"
          style={{color: 'var(--accent-text)'}}
        >
          <span>¿Cómo usar Blue Codet? Ver la guía completa en Aprende</span>
          <ArrowRight className="h-4 w-4 shrink-0" aria-hidden="true" />
        </button>
      </div>

      <footer
        className="relative z-10 mt-12 flex flex-col items-center justify-between gap-4 border-t pt-6 sm:mt-16 sm:flex-row"
        style={{borderColor: 'rgba(198, 222, 255, 0.28)'}}
      >
        <p
          className="text-sm"
          style={{color: '#E2E8F0', textShadow: '0 1px 8px rgba(4, 10, 26, 0.7)'}}
        >
          Guardado solo en este navegador. Exporta una copia si cambias de equipo.
        </p>

        <div className="flex flex-wrap items-center justify-center gap-3">
          <button
            type="button"
            onClick={onExportBackup}
            className="flex min-h-[44px] items-center gap-2 rounded-xl border px-4 text-sm font-medium whitespace-nowrap transition-colors"
            style={{
              backgroundColor: 'var(--bg-surface)',
              borderColor: 'var(--border-hairline)',
              color: 'var(--text-primary)',
            }}
          >
            <Download className="h-4 w-4 shrink-0" aria-hidden="true" />
            Exportar copia
          </button>
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="flex min-h-[44px] items-center gap-2 rounded-xl border px-4 text-sm font-medium whitespace-nowrap transition-colors"
            style={{
              backgroundColor: 'var(--bg-surface)',
              borderColor: 'var(--border-hairline)',
              color: 'var(--text-primary)',
            }}
          >
            <Upload className="h-4 w-4 shrink-0" aria-hidden="true" />
            Importar copia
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
          className="relative z-10 mt-4 rounded-xl px-4 py-3 text-center text-sm font-medium"
          style={{
            backgroundColor: backupMessage.type === 'ok' ? 'var(--success-bg)' : 'var(--danger-bg)',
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
