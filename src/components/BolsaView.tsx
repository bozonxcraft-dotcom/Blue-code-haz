import React from 'react';
import {ArrowLeft, ExternalLink} from 'lucide-react';

interface BolsaViewProps {
  onBack: () => void;
}

export const BolsaView: React.FC<BolsaViewProps> = ({onBack}) => {
  return (
    <div className="mx-auto flex w-full max-w-6xl flex-1 flex-col px-3 py-4 sm:px-6 sm:py-6">
      <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={onBack}
            className="flex min-h-[44px] items-center gap-2 rounded-xl border px-3.5 text-sm font-medium whitespace-nowrap"
            style={{
              backgroundColor: 'var(--bg-surface)',
              borderColor: 'var(--border-hairline)',
              color: 'var(--text-primary)',
            }}
          >
            <ArrowLeft className="h-4 w-4 shrink-0" aria-hidden="true" />
            Inicio
          </button>
          <div>
            <h1 className="cosmos-text-primary text-xl font-bold tracking-tight sm:text-2xl">
              Bolsa de Valores
            </h1>
            <p className="cosmos-text-secondary text-xs sm:text-sm">
              Simulador comercial, portafolio virtual y análisis híbrido con y sin internet
            </p>
          </div>
        </div>

        <a
          href="/bolsa/index.html"
          className="flex min-h-[44px] items-center gap-2 rounded-xl border px-3.5 text-sm font-semibold whitespace-nowrap transition-colors"
          style={{
            backgroundColor: 'var(--accent-soft)',
            borderColor: 'var(--accent)',
            color: 'var(--accent-text)',
          }}
        >
          <ExternalLink className="h-4 w-4 shrink-0" aria-hidden="true" />
          Pantalla completa
        </a>
      </div>

      <div
        className="b3-expand-frame flex flex-1 overflow-hidden rounded-3xl border shadow-sm"
        style={{
          borderColor: 'var(--border-strong)',
          backgroundColor: '#070d0a',
          minHeight: '78vh',
        }}
      >
        <iframe
          src="/bolsa/index.html"
          title="Bolsa de Valores — Análisis Cuantitativo Híbrido"
          className="h-full min-h-[78vh] w-full flex-1 border-0"
        />
      </div>
    </div>
  );
};
