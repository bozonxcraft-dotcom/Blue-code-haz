import React, {useId} from 'react';
import type {WolfMood, WolfTone} from '../lib/wolfMascot';
import {SleepingAgentMascot} from './SleepingAgentBadge';

export type WolfToneVisual = WolfTone;

interface BlueWolfSvgProps {
  tone?: WolfToneVisual;
  mood?: WolfMood;
  loading?: boolean;
  adminActive?: boolean;
  size?: number;
  className?: string;
}

function resolveVisualMood(tone: WolfToneVisual, mood?: WolfMood): WolfMood {
  if (mood) return mood;
  if (tone === 'acido') return 'acido';
  if (tone === 'amable') return 'amable';
  return 'normal';
}

/** Mascota lobo azul pequeña ("Robetbot"): 100% vector, 8 expresiones animadas, sin red. */
export const BlueWolfSvg: React.FC<BlueWolfSvgProps> = ({
  tone = 'equilibrado',
  mood,
  loading = false,
  adminActive = false,
  size = 54,
  className = '',
}) => {
  const uid = useId().replace(/[^a-zA-Z0-9_-]/g, '');
  const furId = `bw-fur-${uid}`;
  const bellyId = `bw-belly-${uid}`;
  const lensClipL = `bw-lens-l-${uid}`;
  const lensClipR = `bw-lens-r-${uid}`;

  const visualMood = resolveVisualMood(tone, mood);

  const eyeColor = adminActive
    ? '#34D399'
    : visualMood === 'acido'
      ? '#FBBF24'
      : visualMood === 'alerta'
        ? '#22D3EE'
        : visualMood === 'feliz'
          ? '#FDE68A'
          : visualMood === 'triste'
            ? '#93C5FD'
            : '#7DD3FC';

  const accentStroke = adminActive
    ? '#6EE7B7'
    : visualMood === 'alerta'
      ? '#67E8F9'
      : '#BAE6FD';

  const dropGlow = adminActive
    ? 'drop-shadow(0 0 11px rgba(16, 185, 129, 0.62))'
    : visualMood === 'triste'
      ? 'drop-shadow(0 0 9px rgba(96, 165, 250, 0.42))'
      : visualMood === 'acido'
        ? 'drop-shadow(0 0 11px rgba(251, 191, 36, 0.45))'
        : visualMood === 'dormilon'
          ? 'drop-shadow(0 0 7px rgba(59, 130, 246, 0.34))'
          : 'drop-shadow(0 0 11px rgba(59, 130, 246, 0.58))';

  const bodyMotionClass = loading
    ? 'wolf-load-hop'
    : visualMood === 'triste'
      ? 'wolf-sad-sway'
      : visualMood === 'acido'
        ? 'wolf-smirk-tilt'
        : visualMood === 'estudiando'
          ? 'wolf-study-nod'
          : visualMood === 'dormilon'
            ? 'wolf-breathe-slow'
            : 'wolf-float';

  const tailMotionClass =
    loading || visualMood === 'feliz'
      ? 'wolf-wag-fast'
      : visualMood === 'triste' || visualMood === 'dormilon'
        ? ''
        : 'wolf-wag';

  const showBlush = visualMood === 'feliz' || visualMood === 'amable';
  const showBlink =
    visualMood !== 'feliz' && visualMood !== 'dormilon' && !loading;

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 80 80"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
      className={`shrink-0 ${bodyMotionClass} ${className}`}
      style={{filter: dropGlow}}
    >
      <defs>
        <linearGradient id={furId} x1="15%" y1="0%" x2="85%" y2="100%">
          <stop offset="0%" stopColor={visualMood === 'triste' ? '#60A5FA' : '#38BDF8'} />
          <stop offset="50%" stopColor={visualMood === 'triste' ? '#1E40AF' : '#2563EB'} />
          <stop offset="100%" stopColor={visualMood === 'triste' ? '#1E3A8A' : '#1D4ED8'} />
        </linearGradient>
        <linearGradient id={bellyId} x1="0%" y1="0%" x2="0%" y2="100%">
          <stop offset="0%" stopColor="#E0F2FE" />
          <stop offset="100%" stopColor="#93C5FD" />
        </linearGradient>
        {visualMood === 'estudiando' && (
          <>
            <clipPath id={lensClipL}>
              <rect x="23" y="29" width="14.5" height="10.5" rx="3.2" />
            </clipPath>
            <clipPath id={lensClipR}>
              <rect x="42.5" y="29" width="14.5" height="10.5" rx="3.2" />
            </clipPath>
          </>
        )}
      </defs>

      {/* Destellos para feliz / amable */}
      {visualMood === 'feliz' && (
        <>
          <g className="wolf-sparkle" style={{transformOrigin: '13px 18px'}}>
            <path
              d="M13 13 L14.3 16.7 L18 18 L14.3 19.3 L13 23 L11.7 19.3 L8 18 L11.7 16.7 Z"
              fill="#FDE68A"
            />
          </g>
          <g className="wolf-sparkle-2" style={{transformOrigin: '69px 22px'}}>
            <path
              d="M69 18 L70 21 L73 22 L70 23 L69 26 L68 23 L65 22 L68 21 Z"
              fill="#7DD3FC"
            />
          </g>
        </>
      )}
      {visualMood === 'amable' && (
        <g className="wolf-sparkle" style={{transformOrigin: '68px 18px'}}>
          <path
            d="M68 14 L68.9 17.1 L72 18 L68.9 18.9 L68 22 L67.1 18.9 L64 18 L67.1 17.1 Z"
            fill="#BAE6FD"
          />
        </g>
      )}

      {/* Zzz flotantes en modo dormilón */}
      {visualMood === 'dormilon' && (
        <g fill="#7DD3FC" fontWeight="800" fontFamily="system-ui, sans-serif">
          <text x="58" y="22" fontSize="9.5" className="wolf-zzz">
            z
          </text>
          <text x="64" y="15" fontSize="11.5" className="wolf-zzz-2">
            Z
          </text>
        </g>
      )}

      {/* Cola esponjosa animada */}
      <g
        className={tailMotionClass}
        style={{
          transformOrigin: '54px 56px',
          transform:
            visualMood === 'triste'
              ? 'rotate(24deg) translateY(3px)'
              : visualMood === 'dormilon'
                ? 'rotate(14deg)'
                : undefined,
        }}
      >
        <path
          d="M52 54 C64 52, 71 42, 67 34 C61 36, 56 42, 50 48 Z"
          fill={`url(#${furId})`}
          stroke={accentStroke}
          strokeWidth="1.4"
          strokeLinejoin="round"
        />
        <path d="M64 36 C67 37, 68 41, 65 44 C62 42, 62 39, 64 36 Z" fill="#E0F2FE" />
      </g>

      {/* Cuerpo pequeño sentado */}
      <ellipse cx="40" cy="57" rx="16" ry="13" fill={`url(#${furId})`} stroke="#1E3A8A" strokeWidth="1.4" />
      <ellipse cx="40" cy="59" rx="9" ry="9" fill={`url(#${bellyId})`} />
      {/* Patitas */}
      <ellipse cx="32" cy="68" rx="5.5" ry="3.5" fill="#E0F2FE" stroke="#1E40AF" strokeWidth="1.2" />
      <ellipse cx="48" cy="68" rx="5.5" ry="3.5" fill="#E0F2FE" stroke="#1E40AF" strokeWidth="1.2" />
      {/* Collar metálico + insignia */}
      <path d="M27 49 Q40 54 53 49" stroke={adminActive ? '#10B981' : '#0F172A'} strokeWidth="4" strokeLinecap="round" />
      <circle cx="40" cy="52" r="3.4" fill={adminActive ? '#6EE7B7' : visualMood === 'acido' ? '#FBBF24' : '#38BDF8'} stroke="#0F172A" strokeWidth="1" />

      {/* Orejas puntiagudas (caídas en triste, con twitch sutil en otros estados) */}
      <g
        style={{
          transformOrigin: '26px 26px',
          transform:
            visualMood === 'triste'
              ? 'rotate(-26deg) translateY(3px)'
              : visualMood === 'dormilon'
                ? 'rotate(-9deg)'
                : undefined,
        }}
      >
        <g
          className={
            visualMood !== 'triste' && visualMood !== 'dormilon' ? 'wolf-ear-twitch' : ''
          }
          style={{transformOrigin: '26px 26px'}}
        >
          <polygon points="22,30 20,10 34,22" fill={`url(#${furId})`} stroke={accentStroke} strokeWidth="1.4" strokeLinejoin="round" />
          <polygon points="24,27 23,15 31,23" fill="#BAE6FD" opacity="0.85" />
        </g>
      </g>
      <g
        style={{
          transformOrigin: '54px 26px',
          transform:
            visualMood === 'triste'
              ? 'rotate(26deg) translateY(3px)'
              : visualMood === 'dormilon'
                ? 'rotate(9deg)'
                : undefined,
        }}
      >
        <g
          className={
            visualMood !== 'triste' && visualMood !== 'dormilon' ? 'wolf-ear-twitch-r' : ''
          }
          style={{transformOrigin: '54px 26px'}}
        >
          <polygon points="58,30 60,10 46,22" fill={`url(#${furId})`} stroke={accentStroke} strokeWidth="1.4" strokeLinejoin="round" />
          <polygon points="56,27 57,15 49,23" fill="#BAE6FD" opacity="0.85" />
        </g>
      </g>

      {/* Cabeza redondeada */}
      <path
        d="M18 36 C18 23, 28 18, 40 18 C52 18, 62 23, 62 36 C62 46, 52 51, 40 51 C28 51, 18 46, 18 36 Z"
        fill={`url(#${furId})`}
        stroke={accentStroke}
        strokeWidth="1.4"
      />
      {/* Mejillas peludas blancas/azuladas */}
      <path
        d="M21 38 Q27 34 32 41 Q40 35 48 41 Q53 34 59 38 C58 47, 50 51, 40 51 C30 51, 22 47, 21 38 Z"
        fill={`url(#${bellyId})`}
      />

      {/* Rubor suave en amable y feliz */}
      {showBlush && (
        <>
          <ellipse cx="25.5" cy="40.5" rx="3.2" ry="1.8" fill="#F472B6" opacity={visualMood === 'feliz' ? '0.45' : '0.28'} />
          <ellipse cx="54.5" cy="40.5" rx="3.2" ry="1.8" fill="#F472B6" opacity={visualMood === 'feliz' ? '0.45' : '0.28'} />
        </>
      )}

      {/* Ojos y cejas expresivos */}
      <g className={showBlink ? 'wolf-blink' : ''} style={{transformOrigin: '40px 33px'}}>
        {visualMood === 'acido' ? (
          <>
            <path d="M26.5 30.5 L35.5 33.4" stroke="#0F172A" strokeWidth="2.4" strokeLinecap="round" />
            <circle cx="31.5" cy="35.1" r="2.7" fill="#0F172A" />
            <circle cx="32.2" cy="34.2" r="1.15" fill={eyeColor} />
            <path d="M53.5 30.5 L44.5 33.4" stroke="#0F172A" strokeWidth="2.4" strokeLinecap="round" />
            <circle cx="48.5" cy="35.1" r="2.7" fill="#0F172A" />
            <circle cx="47.8" cy="34.2" r="1.15" fill={eyeColor} />
          </>
        ) : visualMood === 'triste' ? (
          <>
            {/* Cejas caídas */}
            <path d="M26.5 31.8 L34.5 29.2" stroke="#0F172A" strokeWidth="2.1" strokeLinecap="round" />
            <path d="M53.5 31.8 L45.5 29.2" stroke="#0F172A" strokeWidth="2.1" strokeLinecap="round" />
            {/* Ojos grandes húmedos */}
            <circle cx="31.5" cy="35" r="3.4" fill="#0F172A" />
            <circle cx="30.6" cy="33.7" r="1.35" fill="#E0F2FE" />
            <circle cx="32.8" cy="36.2" r="0.7" fill={eyeColor} />
            <circle cx="48.5" cy="35" r="3.4" fill="#0F172A" />
            <circle cx="47.6" cy="33.7" r="1.35" fill="#E0F2FE" />
            <circle cx="49.8" cy="36.2" r="0.7" fill={eyeColor} />
          </>
        ) : visualMood === 'feliz' ? (
          <>
            <path d="M27.5 35.5 Q31.5 30.2 35.5 35.5" stroke="#0F172A" strokeWidth="2.6" strokeLinecap="round" fill="none" />
            <path d="M44.5 35.5 Q48.5 30.2 52.5 35.5" stroke="#0F172A" strokeWidth="2.6" strokeLinecap="round" fill="none" />
          </>
        ) : visualMood === 'dormilon' ? (
          <>
            <path d="M27.5 34.5 Q31.5 37.6 35.5 34.5" stroke="#0F172A" strokeWidth="2.2" strokeLinecap="round" fill="none" />
            <path d="M44.5 34.5 Q48.5 37.6 52.5 34.5" stroke="#0F172A" strokeWidth="2.2" strokeLinecap="round" fill="none" />
          </>
        ) : visualMood === 'alerta' ? (
          <>
            <path d="M26.5 30.2 L35 31.8" stroke="#0F172A" strokeWidth="2.2" strokeLinecap="round" />
            <path d="M53.5 30.2 L45 31.8" stroke="#0F172A" strokeWidth="2.2" strokeLinecap="round" />
            <circle cx="31.5" cy="34.5" r="3.1" fill="#0F172A" />
            <circle cx="32.4" cy="33.5" r="1.35" fill={eyeColor} />
            <circle cx="48.5" cy="34.5" r="3.1" fill="#0F172A" />
            <circle cx="49.4" cy="33.5" r="1.35" fill={eyeColor} />
          </>
        ) : loading ? (
          <>
            <circle cx="31.5" cy="34" r="3.5" fill="#0F172A" />
            <circle cx="32.8" cy="32.7" r="1.4" fill={eyeColor} />
            <circle cx="48.5" cy="34" r="3.5" fill="#0F172A" />
            <circle cx="49.8" cy="32.7" r="1.4" fill={eyeColor} />
          </>
        ) : (
          <>
            <circle cx="31.5" cy="34.5" r="3.2" fill="#0F172A" />
            <circle cx="32.5" cy="33.5" r="1.25" fill={eyeColor} />
            <circle cx="48.5" cy="34.5" r="3.2" fill="#0F172A" />
            <circle cx="49.5" cy="33.5" r="1.25" fill={eyeColor} />
          </>
        )}
      </g>

      {/* Lágrima azul animada en triste */}
      {visualMood === 'triste' && (
        <path
          d="M27.8 36.8 C27.8 36.8, 25.4 40.4, 25.4 41.8 A2.4 2.4 0 0 0 30.2 41.8 C30.2 40.4, 27.8 36.8, 27.8 36.8 Z"
          fill="#60A5FA"
          stroke="#E0F2FE"
          strokeWidth="0.7"
          className="wolf-tear-drop"
        />
      )}

      {/* Lentes de lectura en modo estudiando */}
      {visualMood === 'estudiando' && (
        <g>
          {/* Patillas */}
          <path d="M23 33.2 L18.5 32" stroke="#0F172A" strokeWidth="1.9" strokeLinecap="round" />
          <path d="M57 33.2 L61.5 32" stroke="#0F172A" strokeWidth="1.9" strokeLinecap="round" />
          {/* Cristales translúcidos */}
          <rect x="23" y="29" width="14.5" height="10.5" rx="3.2" fill="#BAE6FD" fillOpacity="0.22" stroke="#0F172A" strokeWidth="2.1" />
          <rect x="42.5" y="29" width="14.5" height="10.5" rx="3.2" fill="#BAE6FD" fillOpacity="0.22" stroke="#0F172A" strokeWidth="2.1" />
          {/* Reflejo animado */}
          <g clipPath={`url(#${lensClipL})`}>
            <path d="M27 28 L23 41 L26 41 L30 28 Z" fill="#FFFFFF" opacity="0.65" className="wolf-lens-glint" />
          </g>
          <g clipPath={`url(#${lensClipR})`}>
            <path d="M46.5 28 L42.5 41 L45.5 41 L49.5 28 Z" fill="#FFFFFF" opacity="0.65" className="wolf-lens-glint" />
          </g>
          {/* Puente */}
          <path d="M37.5 33.4 Q40 31.4 42.5 33.4" stroke="#0F172A" strokeWidth="2" fill="none" strokeLinecap="round" />
        </g>
      )}

      {/* Hocico y expresión de boca */}
      <ellipse cx="40" cy="41.5" rx="3.5" ry="2.4" fill="#0F172A" />
      {visualMood === 'acido' ? (
        <path d="M35 46 Q41 44.5 45.5 46.5" stroke="#0F172A" strokeWidth="1.75" strokeLinecap="round" />
      ) : visualMood === 'triste' ? (
        <path d="M35.5 47.4 Q40 43.9 44.5 47.4" stroke="#0F172A" strokeWidth="1.75" strokeLinecap="round" fill="none" />
      ) : visualMood === 'feliz' ? (
        <g>
          <path d="M34.2 44.4 Q40 50.6 45.8 44.4 Z" fill="#0F172A" />
          <path d="M37.2 47.3 Q40 49.5 42.8 47.3 Q40 46 37.2 47.3 Z" fill="#FB7185" />
        </g>
      ) : visualMood === 'dormilon' ? (
        <circle cx="40" cy="46.2" r="1.45" fill="#0F172A" opacity="0.75" />
      ) : visualMood === 'alerta' ? (
        <path d="M36 46.1 L44 45.6" stroke="#0F172A" strokeWidth="1.75" strokeLinecap="round" />
      ) : visualMood === 'estudiando' ? (
        <path d="M36.2 45.5 Q40 48 43.8 45.5" stroke="#0F172A" strokeWidth="1.65" strokeLinecap="round" fill="none" />
      ) : (
        <path d="M35.5 45.2 Q40 48.8 44.5 45.2" stroke="#0F172A" strokeWidth="1.7" strokeLinecap="round" fill="none" />
      )}

      {/* Mini libro abierto en modo estudiando */}
      {visualMood === 'estudiando' && (
        <g transform="translate(8, 53)">
          <path d="M1 3 Q6 1 11 4 L11 15 Q6 12 1 14 Z" fill="#E0F2FE" stroke="#1E3A8A" strokeWidth="1.15" strokeLinejoin="round" />
          <path d="M21 3 Q16 1 11 4 L11 15 Q16 12 21 14 Z" fill="#BAE6FD" stroke="#1E3A8A" strokeWidth="1.15" strokeLinejoin="round" />
          <path d="M3.5 6.8 L8.5 7.5 M3.5 9.8 L8.5 10.5 M13.5 7.5 L18.5 6.8 M13.5 10.5 L18.5 9.8" stroke="#1D4ED8" strokeWidth="0.9" strokeLinecap="round" />
        </g>
      )}

      {/* Lupa enfocada en modo alerta */}
      {visualMood === 'alerta' && (
        <g className="wolf-alert-scan" style={{transformOrigin: '66px 56px'}}>
          <line x1="69" y1="60" x2="74.5" y2="66" stroke="#0F172A" strokeWidth="2.6" strokeLinecap="round" />
          <circle cx="65.5" cy="56" r="5.6" fill="#22D3EE" fillOpacity="0.28" stroke="#E0F2FE" strokeWidth="1.8" />
          <path d="M62.8 53.8 Q64.2 52.6 66 52.9" stroke="#FFFFFF" strokeWidth="1.1" strokeLinecap="round" fill="none" />
        </g>
      )}
    </svg>
  );
};

/** Animación de carga con Robetbot saltando + sombra elástica + enlace con el agente */
export const BlueWolfLoader: React.FC<{label?: string; mood?: WolfMood}> = ({
  label = 'Cargando herramienta…',
  mood = 'feliz',
}) => (
  <div
    className="mx-auto flex min-h-[42vh] w-full max-w-6xl flex-col items-center justify-center gap-3.5 px-4 py-12 text-center"
    role="status"
    aria-live="polite"
  >
    <div className="flex items-center gap-3">
      <div className="relative flex flex-col items-center">
        <BlueWolfSvg loading mood={mood} size={66} />
        <span
          aria-hidden="true"
          className="wolf-shadow-pulse -mt-1 h-2 w-11 rounded-full"
          style={{backgroundColor: 'var(--accent)'}}
        />
      </div>

      <div className="flex items-center gap-1.5" aria-hidden="true">
        <span
          className="wolf-link-dot h-1.5 w-1.5 rounded-full"
          style={{backgroundColor: 'var(--accent)'}}
        />
        <span
          className="wolf-link-dot h-1.5 w-1.5 rounded-full"
          style={{backgroundColor: 'var(--accent)', animationDelay: '0.2s'}}
        />
        <span
          className="wolf-link-dot h-1.5 w-1.5 rounded-full"
          style={{backgroundColor: 'var(--accent)', animationDelay: '0.4s'}}
        />
      </div>

      <div className="flex flex-col items-center">
        <SleepingAgentMascot awake={false} size={36} className="opacity-85" />
        <span className="mt-1 h-2 w-6" aria-hidden="true" />
      </div>
    </div>

    <div className="space-y-1">
      <p className="text-sm font-semibold" style={{color: 'var(--text-primary)'}}>
        {label}
      </p>
      <p className="text-xs" style={{color: 'var(--text-muted)'}}>
        Robetbot está preparando tu espacio sin conexión…
      </p>
    </div>
  </div>
);
