import React from 'react';

interface SleepingAgentMascotProps {
  awake?: boolean;
  size?: number;
  className?: string;
}

/** Muñequito minimalista del agente: dormido (ojos cerrados + Zzz) o despierto al conectar */
export const SleepingAgentMascot: React.FC<SleepingAgentMascotProps> = ({
  awake = false,
  size = 34,
  className = '',
}) => (
  <svg
    width={size}
    height={size}
    viewBox="0 0 40 40"
    fill="none"
    aria-hidden="true"
    className={`shrink-0 ${className}`}
  >
    {/* Antena */}
    <line
      x1="20"
      y1="6.5"
      x2="20"
      y2="11"
      stroke={awake ? '#93C5FD' : '#CBD5E1'}
      strokeWidth="2.2"
      strokeLinecap="round"
    />
    <circle cx="20" cy="5.5" r="2.5" fill={awake ? '#5EEAD4' : '#94A3B8'} />

    {/* Cabeza / cuerpo redondeado */}
    <rect
      x="6.5"
      y="11"
      width="27"
      height="22"
      rx="9"
      fill={awake ? '#1E3A8A' : '#1E293B'}
      stroke={awake ? '#93C5FD' : '#94A3B8'}
      strokeWidth="1.8"
    />

    {/* Pantalla facial */}
    <rect
      x="10.5"
      y="15.5"
      width="19"
      height="13"
      rx="5"
      fill={awake ? '#0B1626' : '#0F172A'}
    />

    {awake ? (
      <>
        <circle cx="16" cy="21.5" r="2.2" fill="#7DD3FC" />
        <circle cx="24" cy="21.5" r="2.2" fill="#7DD3FC" />
        <path
          d="M16.5 25.2C17.5 26.3 22.5 26.3 23.5 25.2"
          stroke="#5EEAD4"
          strokeWidth="1.6"
          strokeLinecap="round"
        />
      </>
    ) : (
      <>
        {/* Ojos cerrados dormido */}
        <path
          d="M13.5 21.5C14.3 23.1 17.2 23.1 18 21.5"
          stroke="#CBD5E1"
          strokeWidth="1.8"
          strokeLinecap="round"
        />
        <path
          d="M22 21.5C22.8 23.1 25.7 23.1 26.5 21.5"
          stroke="#CBD5E1"
          strokeWidth="1.8"
          strokeLinecap="round"
        />
        {/* Boquita tranquila */}
        <circle cx="20" cy="25.2" r="1.2" fill="#94A3B8" />
        {/* Signo Zzz dormido */}
        <path
          d="M29.5 7.5H34.5L29.5 13H34.5"
          stroke="#BFDBFE"
          strokeWidth="1.7"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <path
          d="M34 2.5H37.2L34 6H37.2"
          stroke="#93C5FD"
          strokeWidth="1.4"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </>
    )}
  </svg>
);

interface FloatingAgentLauncherProps {
  awake: boolean;
  hidden?: boolean;
  onClick: () => void;
}

/** Acceso rápido discreto al agente desde cualquier herramienta de Blue Codet */
export const FloatingAgentLauncher: React.FC<FloatingAgentLauncherProps> = ({
  awake,
  hidden = false,
  onClick,
}) => (
  <button
    type="button"
    onClick={onClick}
    aria-hidden={hidden || undefined}
    tabIndex={hidden ? -1 : undefined}
    aria-label={
      awake
        ? 'Abrir Blogguer últimax (agente local conectado y activo)'
        : 'Abrir vista previa de Blogguer últimax (dormido, sin conectar al PC)'
    }
    title={awake ? 'Blogguer últimax listo · abrir' : 'Blogguer últimax dormido · ver vista previa'}
    className={`bc-glass-panel fixed right-3 bottom-[calc(5.25rem+env(safe-area-inset-bottom,0px))] z-30 flex min-h-[48px] items-center gap-2 px-2.5 py-1.5 text-left transition-all duration-150 hover:border-[var(--bc-glass-border-strong)] focus-visible:outline-2 focus-visible:outline-offset-2 sm:right-5 lg:bottom-5 sm:px-3 ${
      hidden ? 'pointer-events-none scale-95 opacity-0' : 'opacity-100'
    }`}
    style={{
      borderColor: awake ? 'var(--bc-active-border)' : 'var(--bc-glass-border)',
      color: 'var(--text-primary)',
    }}
  >
    <SleepingAgentMascot awake={awake} size={28} />
    <span className="hidden pr-1 leading-tight sm:block">
      <span className="block text-xs font-semibold" style={{color: 'var(--text-primary)'}}>
        Blogguer últimax
      </span>
      <span className="block text-[10px]" style={{color: awake ? 'var(--accent-text)' : 'var(--text-secondary)'}}>
        {awake ? 'Conectado' : 'Dormido'}
      </span>
    </span>
  </button>
);
