import React from 'react';

interface WolfOverlayProps {
  visible?: boolean;
  className?: string;
}

/**
 * Lobo de Code Galaxi como superposición SVG transparente (sin fondo).
 * - Colores azul + violeta con símbolo `</>` en el pecho.
 * - `position: absolute`, `z-index: 10`, `pointer-events: none`, `opacity: 0.95`.
 * - 100% vector y offline (no toca la imagen de la galaxia ni los íconos de herramientas).
 */
export const WolfOverlay: React.FC<WolfOverlayProps> = ({visible = true, className = ''}) => {
  if (!visible) return null;

  return (
    <div
      aria-hidden="true"
      className={`pointer-events-none absolute inset-0 z-10 flex items-center justify-center ${className}`}
      style={{opacity: 0.95}}
    >
      <svg
        viewBox="0 0 260 280"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className="h-[82%] w-[82%] max-h-[260px] max-w-[260px]"
        style={{
          filter:
            'drop-shadow(0 0 10px rgba(96, 165, 250, 0.72)) drop-shadow(0 0 22px rgba(139, 92, 246, 0.55))',
        }}
      >
        <defs>
          <linearGradient id="cg-wolf-main" x1="25%" y1="5%" x2="80%" y2="95%">
            <stop offset="0%" stopColor="#38BDF8" />
            <stop offset="35%" stopColor="#2563EB" />
            <stop offset="68%" stopColor="#6D28D9" />
            <stop offset="100%" stopColor="#A855F7" />
          </linearGradient>
          <linearGradient id="cg-wolf-light" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#BAE6FD" />
            <stop offset="45%" stopColor="#60A5FA" />
            <stop offset="100%" stopColor="#C084FC" />
          </linearGradient>
          <linearGradient id="cg-wolf-dark" x1="15%" y1="0%" x2="85%" y2="100%">
            <stop offset="0%" stopColor="#1E3A8A" />
            <stop offset="55%" stopColor="#312E81" />
            <stop offset="100%" stopColor="#4C1D95" />
          </linearGradient>
          <linearGradient id="cg-code-glow" x1="0%" y1="0%" x2="100%" y2="0%">
            <stop offset="0%" stopColor="#7DD3FC" />
            <stop offset="50%" stopColor="#FFFFFF" />
            <stop offset="100%" stopColor="#D8B4FE" />
          </linearGradient>
          <radialGradient id="cg-chest-aura" cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor="#60A5FA" stopOpacity="0.65" />
            <stop offset="60%" stopColor="#7C3AED" stopOpacity="0.28" />
            <stop offset="100%" stopColor="#7C3AED" stopOpacity="0" />
          </radialGradient>
        </defs>

        {/* Orejas puntiagudas */}
        <polygon points="68,18 98,66 64,86" fill="url(#cg-wolf-dark)" stroke="#93C5FD" strokeWidth="1.4" strokeLinejoin="round" />
        <polygon points="73,31 91,63 72,74" fill="url(#cg-wolf-light)" opacity="0.82" />
        <polygon points="192,18 162,66 196,86" fill="url(#cg-wolf-dark)" stroke="#C084FC" strokeWidth="1.4" strokeLinejoin="round" />
        <polygon points="187,31 169,63 188,74" fill="url(#cg-wolf-light)" opacity="0.72" />

        {/* Corona / frente geométrica */}
        <polygon points="130,44 98,66 112,92 130,82 148,92 162,66" fill="url(#cg-wolf-light)" opacity="0.95" />
        <polygon points="130,44 112,92 130,82" fill="#E0F2FE" opacity="0.45" />
        <polygon points="130,44 148,92 162,66" fill="#A855F7" opacity="0.42" />

        {/* Mejillas / melena lateral */}
        <polygon points="64,86 98,66 96,112 58,128" fill="url(#cg-wolf-main)" stroke="#7DD3FC" strokeWidth="1.1" strokeLinejoin="round" />
        <polygon points="196,86 162,66 164,112 202,128" fill="url(#cg-wolf-main)" stroke="#C084FC" strokeWidth="1.1" strokeLinejoin="round" />
        <polygon points="58,128 96,112 88,150 48,144" fill="url(#cg-wolf-dark)" stroke="#60A5FA" strokeWidth="1" strokeLinejoin="round" />
        <polygon points="202,128 164,112 172,150 212,144" fill="url(#cg-wolf-dark)" stroke="#A855F7" strokeWidth="1" strokeLinejoin="round" />

        {/* Hocico y rostro */}
        <polygon points="98,66 112,92 96,112" fill="url(#cg-wolf-dark)" />
        <polygon points="162,66 148,92 164,112" fill="url(#cg-wolf-dark)" />
        <polygon points="130,82 112,92 118,128 130,136 142,128 148,92" fill="url(#cg-wolf-main)" />
        <polygon points="130,82 112,92 118,128 130,136" fill="#38BDF8" opacity="0.34" />
        <polygon points="96,112 118,128 110,152 88,150" fill="url(#cg-wolf-light)" opacity="0.92" />
        <polygon points="164,112 142,128 150,152 172,150" fill="url(#cg-wolf-main)" opacity="0.92" />
        {/* Nariz y mandíbula */}
        <polygon points="118,128 130,136 142,128 130,148" fill="#0F172A" stroke="#BAE6FD" strokeWidth="1.1" strokeLinejoin="round" />
        <polygon points="110,152 130,148 150,152 130,170" fill="url(#cg-wolf-dark)" stroke="#93C5FD" strokeWidth="1" strokeLinejoin="round" />

        {/* Ojos brillantes cian/violeta */}
        <polygon points="94,97 112,102 106,109 91,105" fill="#7DD3FC" />
        <polygon points="166,97 148,102 154,109 169,105" fill="#E879F9" />
        <circle cx="103" cy="103" r="2.2" fill="#FFFFFF" />
        <circle cx="157" cy="103" r="2.2" fill="#FFFFFF" />

        {/* Cuello y pecho ancho (escudo del código) */}
        <polygon points="88,150 110,152 130,170 96,204 56,192 66,158" fill="url(#cg-wolf-dark)" stroke="#7DD3FC" strokeWidth="1.2" strokeLinejoin="round" />
        <polygon points="172,150 150,152 130,170 164,204 204,192 194,158" fill="url(#cg-wolf-dark)" stroke="#C084FC" strokeWidth="1.2" strokeLinejoin="round" />
        <polygon points="130,170 96,204 72,248 130,264 188,248 164,204" fill="url(#cg-wolf-main)" stroke="#BAE6FD" strokeWidth="1.5" strokeLinejoin="round" />
        <polygon points="130,170 96,204 72,248 130,264" fill="#1D4ED8" opacity="0.28" />
        <polygon points="130,170 164,204 188,248 130,264" fill="#6D28D9" opacity="0.34" />

        {/* Hombros exteriores afilados */}
        <polygon points="56,192 96,204 72,248 38,226" fill="url(#cg-wolf-dark)" stroke="#60A5FA" strokeWidth="1.1" strokeLinejoin="round" />
        <polygon points="204,192 164,204 188,248 222,226" fill="url(#cg-wolf-dark)" stroke="#A855F7" strokeWidth="1.1" strokeLinejoin="round" />

        {/* Aura y emblema </> en el pecho */}
        <circle cx="130" cy="216" r="34" fill="url(#cg-chest-aura)" />
        <path
          d="M111 206 L97 216 L111 226"
          stroke="url(#cg-code-glow)"
          strokeWidth="5.2"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <path
          d="M135 200 L125 232"
          stroke="url(#cg-code-glow)"
          strokeWidth="4.8"
          strokeLinecap="round"
        />
        <path
          d="M149 206 L163 216 L149 226"
          stroke="url(#cg-code-glow)"
          strokeWidth="5.2"
          strokeLinecap="round"
          strokeLinejoin="round"
        />

        {/* Destellos sutiles */}
        <circle cx="130" cy="44" r="2.2" fill="#FFFFFF" opacity="0.9" />
        <circle cx="68" cy="18" r="1.8" fill="#7DD3FC" opacity="0.85" />
        <circle cx="192" cy="18" r="1.8" fill="#D8B4FE" opacity="0.85" />
        <circle cx="130" cy="264" r="2" fill="#C4B5FD" opacity="0.85" />
      </svg>
    </div>
  );
};
