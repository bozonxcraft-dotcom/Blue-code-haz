import React, {useState} from 'react';

export const BLUE_CODET_LOGO_SRC = '/assets/aistudio/1798680693240_9f1ac18f.jpg';

interface BlueCodetOSLogoProps {
  size?: number;
  withWordmark?: boolean;
  /** Usa el arte oficial Blue Codet OS (0 KB extra en precaché) con respaldo SVG nítido. */
  useArtwork?: boolean;
  className?: string;
}

/**
 * Logo oficial Blue Codet OS: robot cian sonriente con antenas, visor </> y halo luminoso.
 * Usa la imagen oficial en formatos medianos/grandes y SVG nítido en iconos pequeños o respaldo offline.
 */
export const BlueCodetOSLogo: React.FC<BlueCodetOSLogoProps> = ({
  size = 36,
  withWordmark = false,
  useArtwork = false,
  className = '',
}) => {
  const [imgFailed, setImgFailed] = useState(false);
  const showArt = useArtwork && !imgFailed;

  return (
    <span className={`inline-flex shrink-0 items-center gap-2.5 select-none ${className}`}>
      {showArt ? (
        <span
          className="relative inline-flex shrink-0 overflow-hidden rounded-xl border border-[#38BDF8]/55 bg-[#061326]"
          style={{
            width: size,
            height: size,
            boxShadow: '0 0 18px -4px rgba(56, 189, 248, 0.72)',
          }}
        >
          <img
            src={BLUE_CODET_LOGO_SRC}
            alt="Blue Codet OS"
            onError={() => setImgFailed(true)}
            className="h-full w-full object-cover"
            style={{objectPosition: '50% 34%', transform: 'scale(1.42)'}}
          />
        </span>
      ) : (
        <svg
          width={size}
          height={size}
          viewBox="0 0 64 64"
          fill="none"
          aria-hidden="true"
          className="shrink-0"
          style={{filter: 'drop-shadow(0 0 8px rgba(56, 189, 248, 0.55))'}}
        >
          <defs>
            <linearGradient id="bcos-head" x1="12" y1="16" x2="52" y2="54" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="#7DD3FC" />
              <stop offset="55%" stopColor="#38BDF8" />
              <stop offset="100%" stopColor="#0284C7" />
            </linearGradient>
            <linearGradient id="bcos-visor" x1="16" y1="26" x2="48" y2="46" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="#06142B" />
              <stop offset="100%" stopColor="#0F2749" />
            </linearGradient>
          </defs>
          <line x1="23" y1="18" x2="21" y2="10" stroke="#7DD3FC" strokeWidth="2.4" strokeLinecap="round" />
          <line x1="41" y1="18" x2="43" y2="10" stroke="#7DD3FC" strokeWidth="2.4" strokeLinecap="round" />
          <circle cx="21" cy="8.5" r="3" fill="#38BDF8" stroke="#E0F2FE" strokeWidth="1.2" />
          <circle cx="43" cy="8.5" r="3" fill="#38BDF8" stroke="#E0F2FE" strokeWidth="1.2" />
          <rect x="6" y="30" width="6" height="14" rx="3" fill="#0284C7" stroke="#7DD3FC" strokeWidth="1.4" />
          <rect x="52" y="30" width="6" height="14" rx="3" fill="#0284C7" stroke="#7DD3FC" strokeWidth="1.4" />
          <rect x="11" y="18" width="42" height="34" rx="14" fill="url(#bcos-head)" stroke="#BAE6FD" strokeWidth="1.8" />
          <rect x="16" y="23" width="32" height="20" rx="8" fill="url(#bcos-visor)" stroke="#38BDF8" strokeWidth="1.4" />
          <path d="M25 29L20.5 33L25 37" stroke="#7DD3FC" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" />
          <path d="M39 29L43.5 33L39 37" stroke="#7DD3FC" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" />
          <path d="M33.5 28L30.5 38" stroke="#38BDF8" strokeWidth="2.4" strokeLinecap="round" />
          <path d="M27.5 47.2C29.6 49.1 34.4 49.1 36.5 47.2" stroke="#E0F2FE" strokeWidth="2.2" strokeLinecap="round" />
        </svg>
      )}
      {withWordmark && (
        <span className="flex items-baseline gap-1 font-bold tracking-tight whitespace-nowrap">
          <span className="text-[15px] sm:text-base" style={{color: 'var(--text-primary)'}}>Blue Codet</span>
          <span className="font-code text-xs font-semibold sm:text-sm" style={{color: 'var(--accent)'}}>OS</span>
        </span>
      )}
    </span>
  );
};
