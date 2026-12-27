import React from 'react';

export type CosmicToolIconId =
  | 'converter'
  | 'qr'
  | 'formatter'
  | 'doctor'
  | 'legal'
  | 'learn'
  | 'toolbox'
  | 'containment'
  | 'files'
  | 'bolsa';

const TOOL_ICON_SRC: Record<CosmicToolIconId, string> = {
  converter: '/icons/converter.webp',
  qr: '/icons/qr.webp',
  formatter: '/icons/formatter.webp',
  doctor: '/icons/doctor.webp',
  legal: '/icons/legal.webp',
  learn: '/icons/learn.webp',
  toolbox: '/icons/toolbox.webp',
  containment: '/icons/containment.webp',
  files: '/icons/files.webp',
  bolsa: '/icons/bolsa.webp',
};

interface ToolCosmicIconProps {
  id: CosmicToolIconId;
  cosmicPos?: string;
  sizeClass?: string;
  imgClassName?: string;
}

/** Ícono 3D personalizado fusionado dentro de un marco del Cosmos (100% offline). */
export const ToolCosmicIcon: React.FC<ToolCosmicIconProps> = ({
  id,
  cosmicPos = '50% 42%',
  sizeClass = 'h-14 w-14',
  imgClassName = '',
}) => (
  <span
    aria-hidden="true"
    className={`cosmic-icon-frame inline-flex shrink-0 items-center justify-center overflow-hidden rounded-2xl p-[3px] ${sizeClass}`}
    style={{'--cosmic-pos': cosmicPos} as React.CSSProperties}
  >
    <img
      src={TOOL_ICON_SRC[id]}
      alt=""
      loading="eager"
      decoding="async"
      draggable={false}
      className={`h-full w-full rounded-[11px] object-cover scale-[1.03] transition-transform duration-200 group-hover:scale-[1.09] ${imgClassName}`}
    />
  </span>
);
