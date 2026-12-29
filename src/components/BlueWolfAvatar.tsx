import React from 'react';
import {SleepingAgentMascot} from './SleepingAgentBadge';

export type WolfToneVisual = 'amable' | 'equilibrado' | 'acido';

interface BlueWolfSvgProps {
  tone?: WolfToneVisual;
  loading?: boolean;
  adminActive?: boolean;
  size?: number;
  className?: string;
}

/** Mascota lobo azul pequeña ("Robetbot"): 100% vector, nítida en móvil, PC y TV, sin red. */
export const BlueWolfSvg: React.FC<BlueWolfSvgProps> = ({
  tone = 'equilibrado',
  loading = false,
  adminActive = false,
  size = 54,
  className = '',
}) => {
  const eyeColor = adminActive ? '#34D399' : tone === 'acido' ? '#FBBF24' : '#7DD3FC';
  const accentStroke = adminActive ? '#6EE7B7' : '#BAE6FD';

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 80 80"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
      className={`shrink-0 ${loading ? 'wolf-load-hop' : 'wolf-float'} ${className}`}
      style={{
        filter: adminActive
          ? 'drop-shadow(0 0 11px rgba(16, 185, 129, 0.62))'
          : 'drop-shadow(0 0 11px rgba(59, 130, 246, 0.58))',
      }}
    >
      <defs>
        <linearGradient id="bw-fur" x1="15%" y1="0%" x2="85%" y2="100%">
          <stop offset="0%" stopColor="#38BDF8" />
          <stop offset="50%" stopColor="#2563EB" />
          <stop offset="100%" stopColor="#1D4ED8" />
        </linearGradient>
        <linearGradient id="bw-belly" x1="0%" y1="0%" x2="0%" y2="100%">
          <stop offset="0%" stopColor="#E0F2FE" />
          <stop offset="100%" stopColor="#93C5FD" />
        </linearGradient>
      </defs>

      {/* Cola esponjosa animada */}
      <g className="wolf-wag" style={{transformOrigin: '54px 56px'}}>
        <path
          d="M52 54 C64 52, 71 42, 67 34 C61 36, 56 42, 50 48 Z"
          fill="url(#bw-fur)"
          stroke={accentStroke}
          strokeWidth="1.4"
          strokeLinejoin="round"
        />
        <path d="M64 36 C67 37, 68 41, 65 44 C62 42, 62 39, 64 36 Z" fill="#E0F2FE" />
      </g>

      {/* Cuerpo pequeño sentado */}
      <ellipse cx="40" cy="57" rx="16" ry="13" fill="url(#bw-fur)" stroke="#1E3A8A" strokeWidth="1.4" />
      <ellipse cx="40" cy="59" rx="9" ry="9" fill="url(#bw-belly)" />
      {/* Patitas */}
      <ellipse cx="32" cy="68" rx="5.5" ry="3.5" fill="#E0F2FE" stroke="#1E40AF" strokeWidth="1.2" />
      <ellipse cx="48" cy="68" rx="5.5" ry="3.5" fill="#E0F2FE" stroke="#1E40AF" strokeWidth="1.2" />
      {/* Collar metálico + insignia */}
      <path d="M27 49 Q40 54 53 49" stroke={adminActive ? '#10B981' : '#0F172A'} strokeWidth="4" strokeLinecap="round" />
      <circle cx="40" cy="52" r="3.4" fill={adminActive ? '#6EE7B7' : '#38BDF8'} stroke="#0F172A" strokeWidth="1" />

      {/* Orejas puntiagudas */}
      <polygon points="22,30 20,10 34,22" fill="url(#bw-fur)" stroke={accentStroke} strokeWidth="1.4" strokeLinejoin="round" />
      <polygon points="24,27 23,15 31,23" fill="#BAE6FD" opacity="0.85" />
      <polygon points="58,30 60,10 46,22" fill="url(#bw-fur)" stroke={accentStroke} strokeWidth="1.4" strokeLinejoin="round" />
      <polygon points="56,27 57,15 49,23" fill="#BAE6FD" opacity="0.85" />

      {/* Cabeza redondeada */}
      <path
        d="M18 36 C18 23, 28 18, 40 18 C52 18, 62 23, 62 36 C62 46, 52 51, 40 51 C28 51, 18 46, 18 36 Z"
        fill="url(#bw-fur)"
        stroke={accentStroke}
        strokeWidth="1.4"
      />
      {/* Mejillas peludas blancas/azuladas */}
      <path
        d="M21 38 Q27 34 32 41 Q40 35 48 41 Q53 34 59 38 C58 47, 50 51, 40 51 C30 51, 22 47, 21 38 Z"
        fill="url(#bw-belly)"
      />

      {/* Ojos expresivos (parpadean suavemente) */}
      <g className="wolf-blink" style={{transformOrigin: '40px 33px'}}>
        {tone === 'acido' ? (
          <>
            <path d="M27 31 L35 33.5" stroke="#0F172A" strokeWidth="2.4" strokeLinecap="round" />
            <circle cx="31.5" cy="35" r="2.7" fill="#0F172A" />
            <circle cx="32.2" cy="34.2" r="1.1" fill={eyeColor} />
            <path d="M53 31 L45 33.5" stroke="#0F172A" strokeWidth="2.4" strokeLinecap="round" />
            <circle cx="48.5" cy="35" r="2.7" fill="#0F172A" />
            <circle cx="47.8" cy="34.2" r="1.1" fill={eyeColor} />
          </>
        ) : loading ? (
          <>
            <circle cx="31.5" cy="34" r="3.4" fill="#0F172A" />
            <circle cx="32.8" cy="32.8" r="1.3" fill={eyeColor} />
            <circle cx="48.5" cy="34" r="3.4" fill="#0F172A" />
            <circle cx="49.8" cy="32.8" r="1.3" fill={eyeColor} />
          </>
        ) : (
          <>
            <circle cx="31.5" cy="34.5" r="3.2" fill="#0F172A" />
            <circle cx="32.5" cy="33.5" r="1.2" fill={eyeColor} />
            <circle cx="48.5" cy="34.5" r="3.2" fill="#0F172A" />
            <circle cx="49.5" cy="33.5" r="1.2" fill={eyeColor} />
          </>
        )}
      </g>

      {/* Hocico y sonrisa */}
      <ellipse cx="40" cy="41.5" rx="3.5" ry="2.4" fill="#0F172A" />
      {tone === 'acido' ? (
        <path d="M35 46 Q41 44.5 45.5 46.5" stroke="#0F172A" strokeWidth="1.7" strokeLinecap="round" />
      ) : (
        <path d="M35.5 45.2 Q40 48.8 44.5 45.2" stroke="#0F172A" strokeWidth="1.7" strokeLinecap="round" />
      )}
    </svg>
  );
};

/** Animación de carga con el lobo azul ("Robetbot") + enlace amistoso con el agente */
export const BlueWolfLoader: React.FC<{label?: string}> = ({label = 'Cargando herramienta…'}) => (
  <div
    className="mx-auto flex min-h-[42vh] w-full max-w-6xl flex-col items-center justify-center gap-3 px-4 py-12 text-center"
    role="status"
    aria-live="polite"
  >
    <div className="flex items-center gap-3">
      <BlueWolfSvg loading size={62} />
      <SleepingAgentMascot awake={false} size={34} className="opacity-80" />
    </div>
    <p className="text-sm font-semibold" style={{color: 'var(--text-primary)'}}>
      {label}
    </p>
    <p className="text-xs" style={{color: 'var(--text-muted)'}}>
      Robetbot está preparando tu espacio sin conexión…
    </p>
  </div>
);
