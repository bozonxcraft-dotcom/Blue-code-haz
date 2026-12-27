export type Model3DId = 'hiper' | 'cuna' | 'carrera' | 'cubo' | 'piramide' | 'esfera';
export type Part3DId = 'todo' | 'ruedas' | 'carroceria' | 'cabina' | 'aleron';

export const MODEL_3D_OPTIONS: ReadonlyArray<{id: Model3DId; label: string; isCar: boolean}> = [
  {id: 'hiper', label: 'Hiperauto GT (curvo)', isCar: true},
  {id: 'cuna', label: 'Deportivo cuña (aero)', isCar: true},
  {id: 'carrera', label: 'Coupé GT3 (carreras)', isCar: true},
  {id: 'cubo', label: 'Cubo', isCar: false},
  {id: 'piramide', label: 'Pirámide', isCar: false},
  {id: 'esfera', label: 'Esfera', isCar: false},
];

export const PART_3D_OPTIONS: ReadonlyArray<{id: Part3DId; label: string}> = [
  {id: 'todo', label: 'Todo'},
  {id: 'ruedas', label: 'Ruedas'},
  {id: 'carroceria', label: 'Carrocería'},
  {id: 'cabina', label: 'Cabina'},
  {id: 'aleron', label: 'Alerón / Aero'},
];

const PART_CODE: Record<Part3DId, number> = {
  todo: 0,
  ruedas: 1,
  carroceria: 2,
  cabina: 3,
  aleron: 4,
};

export const MAX_OBJ_FILE_BYTES = 8 * 1024 * 1024;
export const MAX_OBJ_SEGMENTS = 250_000;

export interface Geometry3D {
  /** Segmentos empaquetados [ax, ay, az, bx, by, bz, ...] sin asignaciones por frame */
  segments: Float32Array;
  /** Código numérico de parte (0=todo, 1=ruedas, 2=carroceria, 3=cabina, 4=aleron) */
  parts: Uint8Array;
  /** 1 = línea de detalle (radios, frenos, rejillas, jaula), 0 = línea estructural */
  details: Uint8Array;
  segmentCount: number;
  vertexCount: number;
  yOffset: number;
  sourceName: string;
  isCar: boolean;
  truncated?: boolean;
}

type Vec3 = [number, number, number];

interface SegmentBuilder {
  coords: number[];
  parts: number[];
  details: number[];
  addLine: (a: Vec3, b: Vec3, part?: Part3DId, detail?: boolean) => void;
  addPath: (pts: Vec3[], part?: Part3DId, detail?: boolean) => void;
  addMirrorLine: (a: Vec3, b: Vec3, part?: Part3DId, detail?: boolean) => void;
  addMirrorPath: (pts: Vec3[], part?: Part3DId, detail?: boolean) => void;
  addMirrorQuad: (p0: Vec3, p1: Vec3, p2: Vec3, p3: Vec3, part?: Part3DId, detail?: boolean) => void;
  build: (sourceName: string, yOffset: number, isCar: boolean, vertexCount: number, truncated?: boolean) => Geometry3D;
}

function createBuilder(): SegmentBuilder {
  const coords: number[] = [];
  const parts: number[] = [];
  const details: number[] = [];

  const addLine = (a: Vec3, b: Vec3, part: Part3DId = 'todo', detail = false) => {
    coords.push(a[0], a[1], a[2], b[0], b[1], b[2]);
    parts.push(PART_CODE[part]);
    details.push(detail ? 1 : 0);
  };

  const addPath = (pts: Vec3[], part: Part3DId = 'todo', detail = false) => {
    for (let i = 1; i < pts.length; i += 1) {
      addLine(pts[i - 1], pts[i], part, detail);
    }
  };

  const addMirrorLine = (a: Vec3, b: Vec3, part: Part3DId = 'todo', detail = false) => {
    addLine(a, b, part, detail);
    if (Math.abs(a[2]) > 1e-4 || Math.abs(b[2]) > 1e-4) {
      addLine([a[0], a[1], -a[2]], [b[0], b[1], -b[2]], part, detail);
    }
  };

  const addMirrorPath = (pts: Vec3[], part: Part3DId = 'todo', detail = false) => {
    addPath(pts, part, detail);
    if (pts.some((p) => Math.abs(p[2]) > 1e-4)) {
      addPath(
        pts.map(([x, y, z]) => [x, y, -z] as Vec3),
        part,
        detail,
      );
    }
  };

  const addMirrorQuad = (p0: Vec3, p1: Vec3, p2: Vec3, p3: Vec3, part: Part3DId = 'todo', detail = false) => {
    addMirrorPath([p0, p1, p2, p3, p0], part, detail);
  };

  return {
    coords,
    parts,
    details,
    addLine,
    addPath,
    addMirrorLine,
    addMirrorPath,
    addMirrorQuad,
    build(sourceName, yOffset, isCar, vertexCount, truncated = false): Geometry3D {
      return {
        segments: new Float32Array(coords),
        parts: new Uint8Array(parts),
        details: new Uint8Array(details),
        segmentCount: parts.length,
        vertexCount,
        yOffset,
        sourceName,
        isCar,
        truncated,
      };
    },
  };
}

function circlePoints(x: number, y: number, z: number, r: number, n: number): Vec3[] {
  const pts: Vec3[] = [];
  const step = (Math.PI * 2) / n;
  for (let i = 0; i <= n; i += 1) {
    const t = i * step;
    pts.push([x + r * Math.cos(t), y + r * Math.sin(t), z]);
  }
  return pts;
}

/** Estación de sección transversal simétrica para esculpir carrocerías 3D con volumen real */
interface BodyStation {
  x: number;
  yBot: number;
  yWaist: number;
  yShoulder: number;
  yDeck: number;
  zBot: number;
  zWaist: number;
  zShoulder: number;
  zDeck: number;
  /** true = no dibujar la costilla transversal completa como estructural */
  detailRing?: boolean;
}

function stationHalfLoop(s: BodyStation, side: 1 | -1): Vec3[] {
  return [
    [s.x, s.yBot, 0],
    [s.x, s.yBot, side * s.zBot],
    [s.x, s.yWaist, side * s.zWaist],
    [s.x, s.yShoulder, side * s.zShoulder],
    [s.x, s.yDeck, side * s.zDeck],
    [s.x, s.yDeck, 0],
  ];
}

function addLoftedBody(b: SegmentBuilder, stations: ReadonlyArray<BodyStation>, part: Part3DId): void {
  // Costillas transversales (derecho + izquierdo)
  for (let i = 0; i < stations.length; i += 1) {
    const s = stations[i];
    const isDetail = Boolean(s.detailRing) && i !== 0 && i !== stations.length - 1;
    b.addPath(stationHalfLoop(s, 1), part, isDetail);
    b.addPath(stationHalfLoop(s, -1), part, isDetail);
  }

  // Longitudionales (línea central, borde de cubierta, hombro, cintura, zócalo inferior)
  const sampleCount = 6; // coincide con stationHalfLoop
  for (let k = 0; k < sampleCount; k += 1) {
    const isDetail = k === 0; // quilla inferior central es detalle
    const rightLine: Vec3[] = [];
    const leftLine: Vec3[] = [];
    for (let i = 0; i < stations.length; i += 1) {
      rightLine.push(stationHalfLoop(stations[i], 1)[k]);
      leftLine.push(stationHalfLoop(stations[i], -1)[k]);
    }
    b.addPath(rightLine, part, isDetail);
    if (k !== 0 && k !== sampleCount - 1) {
      b.addPath(leftLine, part, isDetail);
    }
  }
}

type WheelStyle = 'turbine' | 'aero-blade' | 'y-spoke';

function addDetailedWheel(
  b: SegmentBuilder,
  x: number,
  y: number,
  zInner: number,
  width: number,
  rTire: number,
  rRim: number,
  spokes: number,
  style: WheelStyle,
): void {
  for (const side of [-1, 1] as const) {
    const zi = side * zInner;
    const zo = side * (zInner + width);
    const zMid = side * (zInner + width * 0.5);
    const zHub = side * (zInner + width * 0.86);

    // Flanco exterior e interior + banda de rodadura
    b.addPath(circlePoints(x, y, zo, rTire, 28), 'ruedas');
    b.addPath(circlePoints(x, y, zi, rTire, 24), 'ruedas');
    b.addPath(circlePoints(x, y, zMid, rTire * 1.01, 24), 'ruedas', true);

    // Labio exterior de la llanta y garganta interior
    b.addPath(circlePoints(x, y, zo, rRim, 24), 'ruedas');
    b.addPath(circlePoints(x, y, zi + (zo - zi) * 0.25, rRim * 0.94, 20), 'ruedas', true);

    // Disco de freno ventilado interno + anillo de tuerca central
    const rRotor = rRim * 0.68;
    const zRotor = side * (zInner + width * 0.48);
    b.addPath(circlePoints(x, y, zRotor, rRotor, 16), 'ruedas', true);
    b.addPath(circlePoints(x, y, zHub, rRim * 0.2, 10), 'ruedas');

    // Pinza de freno (caliper) orientada hacia el centro del chasis
    const caliperStart = x < 0 ? -0.55 : Math.PI - 0.55;
    const caliperPts: Vec3[] = [];
    for (let i = 0; i <= 4; i += 1) {
      const a = caliperStart + i * 0.28;
      caliperPts.push([x + rRotor * 1.05 * Math.cos(a), y + rRotor * 1.05 * Math.sin(a), zRotor]);
    }
    b.addPath(caliperPts, 'ruedas', true);

    // Bandas transversales del neumático
    const treadStep = (Math.PI * 2) / 14;
    for (let i = 0; i < 14; i += 1) {
      const t = i * treadStep;
      const cx = x + rTire * Math.cos(t);
      const cy = y + rTire * Math.sin(t);
      b.addLine([cx, cy, zi], [cx, cy, zo], 'ruedas', true);
    }

    // Diseño de radios según el carácter de cada auto
    const spokeStep = (Math.PI * 2) / spokes;
    for (let i = 0; i < spokes; i += 1) {
      const t = i * spokeStep;
      if (style === 'turbine') {
        const tOuter = t + 0.22;
        b.addLine(
          [x + rRim * 0.2 * Math.cos(t), y + rRim * 0.2 * Math.sin(t), zHub],
          [x + rRim * 0.98 * Math.cos(tOuter), y + rRim * 0.98 * Math.sin(tOuter), zo],
          'ruedas',
          i % 2 === 1,
        );
      } else if (style === 'aero-blade') {
        const tLead = t + 0.28;
        b.addPath(
          [
            [x + rRim * 0.2 * Math.cos(t), y + rRim * 0.2 * Math.sin(t), zHub],
            [x + rRim * 0.62 * Math.cos(t + 0.1), y + rRim * 0.62 * Math.sin(t + 0.1), zo],
            [x + rRim * 0.98 * Math.cos(tLead), y + rRim * 0.98 * Math.sin(tLead), zo],
            [x + rRim * 0.98 * Math.cos(tLead + 0.2), y + rRim * 0.98 * Math.sin(tLead + 0.2), zHub],
          ],
          'ruedas',
          i % 2 === 1,
        );
      } else {
        // Y-spoke de competición center-lock
        const midX = x + rRim * 0.48 * Math.cos(t);
        const midY = y + rRim * 0.48 * Math.sin(t);
        b.addLine(
          [x + rRim * 0.2 * Math.cos(t), y + rRim * 0.2 * Math.sin(t), zHub],
          [midX, midY, zo],
          'ruedas',
        );
        b.addLine(
          [midX, midY, zo],
          [x + rRim * 0.98 * Math.cos(t - 0.19), y + rRim * 0.98 * Math.sin(t - 0.19), zo],
          'ruedas',
          true,
        );
        b.addLine(
          [midX, midY, zo],
          [x + rRim * 0.98 * Math.cos(t + 0.19), y + rRim * 0.98 * Math.sin(t + 0.19), zo],
          'ruedas',
          true,
        );
      }
    }
  }
}

function addWheelArch(
  b: SegmentBuilder,
  x: number,
  y: number,
  zInner: number,
  zOuter: number,
  rArch: number,
  segments: number,
  faceted: boolean,
  part: Part3DId = 'carroceria',
): void {
  const outerPts: Vec3[] = [];
  const innerPts: Vec3[] = [];
  const start = faceted ? Math.PI * 0.94 : Math.PI * 1.02;
  const end = faceted ? Math.PI * 0.06 : -Math.PI * 0.02;
  for (let i = 0; i <= segments; i += 1) {
    const f = i / segments;
    const t = start + (end - start) * f;
    // Arco hexagonal / biselado para cuña extrema o suave circular para GT / GT3
    const rad = faceted && (i === 1 || i === segments - 1) ? rArch * 1.03 : rArch;
    const ax = x + rad * Math.cos(t);
    const ay = y + rad * Math.sin(t);
    outerPts.push([ax, ay, zOuter]);
    innerPts.push([ax, ay, zInner]);
  }
  b.addMirrorPath(outerPts, part);
  b.addMirrorPath(innerPts, part, true);
  for (let i = 0; i < outerPts.length; i += 1) {
    b.addMirrorLine(innerPts[i], outerPts[i], part, i % 2 === 1);
  }
}

function addWingMirror(b: SegmentBuilder, x: number, y: number, zBase: number, zTip: number): void {
  // Tallo fino y carcasa aerodinámica
  b.addMirrorLine([x, y, zBase], [x + 0.05, y + 0.09, zTip - 0.08], 'carroceria', true);
  b.addMirrorQuad(
    [x + 0.02, y + 0.07, zTip - 0.14],
    [x + 0.16, y + 0.08, zTip],
    [x + 0.16, y + 0.15, zTip],
    [x + 0.02, y + 0.14, zTip - 0.14],
    'carroceria',
  );
  b.addMirrorLine([x + 0.02, y + 0.105, zTip - 0.14], [x + 0.16, y + 0.115, zTip], 'carroceria', true);
}

/** 1. Hiperauto GT (curvo bitono) — Diseño original inspirado en hiperautos GT de líneas fluidas */
function buildHiperGT(b: SegmentBuilder): void {
  const stations: BodyStation[] = [
    {x: -2.20, yBot: 0.19, yWaist: 0.30, yShoulder: 0.42, yDeck: 0.43, zBot: 0.36, zWaist: 0.48, zShoulder: 0.42, zDeck: 0.22},
    {x: -1.96, yBot: 0.18, yWaist: 0.36, yShoulder: 0.54, yDeck: 0.57, zBot: 0.72, zWaist: 0.84, zShoulder: 0.76, zDeck: 0.36},
    {x: -1.36, yBot: 0.20, yWaist: 0.44, yShoulder: 0.70, yDeck: 0.66, zBot: 0.90, zWaist: 0.96, zShoulder: 0.86, zDeck: 0.46, detailRing: true},
    {x: -0.78, yBot: 0.18, yWaist: 0.42, yShoulder: 0.68, yDeck: 0.71, zBot: 0.88, zWaist: 0.88, zShoulder: 0.84, zDeck: 0.58},
    {x: -0.10, yBot: 0.18, yWaist: 0.41, yShoulder: 0.71, yDeck: 0.74, zBot: 0.86, zWaist: 0.83, zShoulder: 0.85, zDeck: 0.62, detailRing: true},
    {x: 0.62, yBot: 0.18, yWaist: 0.45, yShoulder: 0.78, yDeck: 0.80, zBot: 0.94, zWaist: 0.96, zShoulder: 0.97, zDeck: 0.64},
    {x: 1.32, yBot: 0.20, yWaist: 0.49, yShoulder: 0.82, yDeck: 0.79, zBot: 1.00, zWaist: 1.04, zShoulder: 0.98, zDeck: 0.62, detailRing: true},
    {x: 1.88, yBot: 0.24, yWaist: 0.48, yShoulder: 0.72, yDeck: 0.70, zBot: 0.90, zWaist: 0.94, zShoulder: 0.88, zDeck: 0.56},
    {x: 2.15, yBot: 0.28, yWaist: 0.44, yShoulder: 0.63, yDeck: 0.62, zBot: 0.70, zWaist: 0.74, zShoulder: 0.68, zDeck: 0.42},
  ];
  addLoftedBody(b, stations, 'carroceria');

  // Arco frontal ovalado fluido (toma de aire original, sin emblemas ni copia)
  const archPts: Vec3[] = [];
  for (let i = 0; i <= 10; i += 1) {
    const t = Math.PI - (i / 10) * Math.PI;
    archPts.push([-2.22, 0.21 + 0.2 * Math.sin(t), 0.25 * Math.cos(t)]);
  }
  b.addPath(archPts, 'carroceria');
  for (let i = 0; i < 3; i += 1) {
    const yy = 0.25 + i * 0.055;
    b.addLine([-2.22, yy, -0.22 + i * 0.02], [-2.22, yy, 0.22 - i * 0.02], 'carroceria', true);
  }
  // Tomas laterales frontales + láminas aero + labio inferior
  b.addMirrorQuad(
    [-2.08, 0.21, 0.34],
    [-1.98, 0.21, 0.78],
    [-1.96, 0.36, 0.78],
    [-2.08, 0.37, 0.35],
    'carroceria',
  );
  b.addMirrorLine([-2.04, 0.28, 0.36], [-1.97, 0.28, 0.77], 'carroceria', true);
  b.addMirrorPath(
    [[-2.24, 0.17, 0], [-2.22, 0.17, 0.42], [-2.02, 0.17, 0.84], [-1.72, 0.17, 0.90]],
    'aleron',
  );

  // Faros delanteros finos de 3 segmentos curvos
  b.addMirrorPath([[-2.04, 0.48, 0.39], [-1.98, 0.50, 0.62], [-1.84, 0.52, 0.78]], 'carroceria');
  for (const dz of [0.46, 0.58, 0.70]) {
    b.addMirrorLine([-2.02, 0.46, dz], [-2.00, 0.51, dz + 0.02], 'carroceria', true);
  }

  // Firma lateral en arco "C" envolviendo la cabina bitono (línea fluida continua)
  const cCurveOuter: Vec3[] = [
    [-0.95, 0.24, 0.92],
    [-0.45, 0.23, 0.87],
    [0.25, 0.24, 0.89],
    [0.64, 0.36, 0.98],
    [0.72, 0.68, 0.96],
    [0.44, 0.98, 0.75],
    [-0.08, 1.07, 0.62],
    [-0.56, 0.93, 0.62],
    [-0.88, 0.69, 0.76],
  ];
  b.addMirrorPath(cCurveOuter, 'carroceria');
  const cCurveInner: Vec3[] = cCurveOuter.map(([x, y, z]) => [x + (x > 0 ? -0.06 : 0.04), y + 0.03, z * 0.96] as Vec3);
  b.addMirrorPath(cCurveInner, 'carroceria', true);
  // Toma lateral tras la puerta con aletas horizontales
  b.addMirrorQuad([0.42, 0.32, 0.92], [0.68, 0.34, 0.99], [0.74, 0.68, 0.97], [0.48, 0.68, 0.90], 'carroceria', true);
  b.addMirrorLine([0.46, 0.45, 0.92], [0.71, 0.45, 0.99], 'carroceria', true);
  b.addMirrorLine([0.47, 0.57, 0.91], [0.73, 0.57, 0.98], 'carroceria', true);

  // Cabina en gota con cúpula de cristal y nervio espinal central
  const cabinStations: Array<{x: number; yBase: number; yTop: number; zBase: number; zTop: number}> = [
    {x: -0.96, yBase: 0.68, yTop: 0.69, zBase: 0.66, zTop: 0.52},
    {x: -0.45, yBase: 0.71, yTop: 1.03, zBase: 0.72, zTop: 0.54},
    {x: 0.06, yBase: 0.74, yTop: 1.11, zBase: 0.74, zTop: 0.56},
    {x: 0.56, yBase: 0.77, yTop: 1.05, zBase: 0.70, zTop: 0.52},
    {x: 1.15, yBase: 0.79, yTop: 0.87, zBase: 0.58, zTop: 0.38},
    {x: 1.62, yBase: 0.74, yTop: 0.74, zBase: 0.42, zTop: 0.24},
  ];
  for (let i = 0; i < cabinStations.length; i += 1) {
    const s = cabinStations[i];
    const det = i === 1 || i === 3;
    b.addMirrorPath(
      [[s.x, s.yBase, s.zBase], [s.x, s.yTop - 0.04, s.zTop], [s.x, s.yTop, 0]],
      'cabina',
      det,
    );
  }
  // Longitudionales de la cúpula + espina dorsal sobre el motor
  b.addPath(cabinStations.map((s) => [s.x, s.yTop, 0] as Vec3), 'cabina');
  b.addMirrorPath(cabinStations.map((s) => [s.x, s.yTop - 0.04, s.zTop] as Vec3), 'cabina');
  b.addMirrorPath(cabinStations.map((s) => [s.x, s.yBase, s.zBase] as Vec3), 'cabina');
  // Detalles interiores (parabrisas central, montantes y rejillas de motor)
  b.addMirrorPath([[-0.42, 0.72, 0.44], [-0.04, 1.02, 0.46], [0.46, 0.99, 0.46]], 'cabina', true);
  b.addPath([[0.56, 1.05, 0], [1.45, 0.82, 0], [1.95, 0.69, 0]], 'carroceria');
  for (let i = 0; i < 4; i += 1) {
    const lx = 1.08 + i * 0.16;
    b.addMirrorLine([lx, 0.82 - i * 0.025, 0.16], [lx + 0.06, 0.80 - i * 0.025, 0.44], 'carroceria', true);
  }

  // Barra luminosa trasera continua + difusor de 4 túneles + escapes cuádruples centrales
  b.addPath(
    [[2.14, 0.56, -0.70], [2.17, 0.57, -0.35], [2.18, 0.57, 0], [2.17, 0.57, 0.35], [2.14, 0.56, 0.70]],
    'carroceria',
  );
  b.addPath(
    [[2.14, 0.52, -0.68], [2.17, 0.53, -0.34], [2.18, 0.53, 0], [2.17, 0.53, 0.34], [2.14, 0.52, 0.68]],
    'carroceria',
    true,
  );
  b.addMirrorQuad([2.12, 0.25, 0.14], [2.12, 0.25, 0.68], [2.15, 0.40, 0.72], [2.15, 0.40, 0.14], 'carroceria', true);
  for (const fz of [0.22, 0.40, 0.58]) {
    b.addMirrorLine([1.96, 0.20, fz], [2.15, 0.33, fz], 'aleron', true);
  }
  b.addMirrorPath(circlePoints(2.16, 0.35, 0.12, 0.048, 10), 'carroceria', true);
  b.addMirrorPath(circlePoints(2.16, 0.35, 0.22, 0.042, 10), 'carroceria', true);

  // Alerón activo trasero elegante (en posición ligeramente elevada)
  for (const sz of [-0.52, 0.52]) {
    b.addLine([1.84, 0.71, sz], [1.88, 0.89, sz], 'aleron');
  }
  b.addPath([[1.76, 0.89, -0.78], [1.78, 0.90, 0], [1.76, 0.89, 0.78]], 'aleron');
  b.addPath([[2.04, 0.93, -0.76], [2.06, 0.94, 0], [2.04, 0.93, 0.76]], 'aleron');
  for (const wz of [-0.77, -0.38, 0, 0.38, 0.77]) {
    b.addLine([1.76, 0.89, wz], [2.04, 0.93, wz], 'aleron', Math.abs(wz) === 0.38);
  }

  // Espejos, pasos de rueda fluidos y rines turbina escalonados (más ancho atrás)
  addWingMirror(b, -0.58, 0.68, 0.75, 0.95);
  addWheelArch(b, -1.36, 0.37, 0.72, 0.96, 0.425, 12, false);
  addWheelArch(b, 1.32, 0.40, 0.74, 1.04, 0.46, 12, false);
  addDetailedWheel(b, -1.36, 0.37, 0.67, 0.27, 0.37, 0.26, 10, 'turbine');
  addDetailedWheel(b, 1.32, 0.40, 0.70, 0.32, 0.40, 0.28, 10, 'turbine');
}

/** 2. Deportivo cuña (aero) — Diseño original inspirado en hiperautos de cuña facetada extrema */
function buildCunaAero(b: SegmentBuilder): void {
  const stations: BodyStation[] = [
    {x: -2.28, yBot: 0.14, yWaist: 0.24, yShoulder: 0.32, yDeck: 0.33, zBot: 0.56, zWaist: 0.68, zShoulder: 0.58, zDeck: 0.18},
    {x: -1.94, yBot: 0.15, yWaist: 0.31, yShoulder: 0.52, yDeck: 0.47, zBot: 0.86, zWaist: 0.94, zShoulder: 0.86, zDeck: 0.34},
    {x: -1.36, yBot: 0.18, yWaist: 0.38, yShoulder: 0.68, yDeck: 0.56, zBot: 0.94, zWaist: 0.98, zShoulder: 0.92, zDeck: 0.46, detailRing: true},
    {x: -0.78, yBot: 0.15, yWaist: 0.35, yShoulder: 0.66, yDeck: 0.63, zBot: 0.90, zWaist: 0.86, zShoulder: 0.88, zDeck: 0.54},
    {x: 0.02, yBot: 0.15, yWaist: 0.38, yShoulder: 0.74, yDeck: 0.69, zBot: 0.92, zWaist: 0.84, zShoulder: 0.94, zDeck: 0.58, detailRing: true},
    {x: 0.68, yBot: 0.16, yWaist: 0.42, yShoulder: 0.81, yDeck: 0.77, zBot: 1.00, zWaist: 1.02, zShoulder: 1.04, zDeck: 0.60},
    {x: 1.32, yBot: 0.18, yWaist: 0.46, yShoulder: 0.84, yDeck: 0.76, zBot: 1.04, zWaist: 1.08, zShoulder: 1.05, zDeck: 0.58, detailRing: true},
    {x: 1.94, yBot: 0.22, yWaist: 0.46, yShoulder: 0.76, yDeck: 0.72, zBot: 0.98, zWaist: 1.02, zShoulder: 0.96, zDeck: 0.54},
    {x: 2.20, yBot: 0.26, yWaist: 0.42, yShoulder: 0.68, yDeck: 0.66, zBot: 0.82, zWaist: 0.88, zShoulder: 0.82, zDeck: 0.44},
  ];
  addLoftedBody(b, stations, 'carroceria');

  // Morro en cuchilla con fosas aerodinámicas y splitter agresivo con derivas
  b.addMirrorQuad([-2.26, 0.15, 0.18], [-2.18, 0.16, 0.66], [-2.06, 0.30, 0.68], [-2.18, 0.31, 0.16], 'carroceria');
  b.addMirrorLine([-2.22, 0.23, 0.18], [-2.12, 0.23, 0.66], 'carroceria', true);
  // Canales superiores del capó en flecha
  b.addMirrorPath([[-2.22, 0.33, 0.12], [-1.72, 0.51, 0.24], [-1.18, 0.58, 0.34]], 'carroceria', true);
  // Splitter frontal prominente con aletas laterales (canards)
  b.addMirrorPath(
    [[-2.35, 0.13, 0], [-2.32, 0.13, 0.56], [-2.04, 0.14, 0.96], [-1.74, 0.14, 1.00]],
    'aleron',
  );
  b.addMirrorQuad([-2.08, 0.14, 0.94], [-1.86, 0.16, 1.02], [-1.80, 0.31, 0.99], [-2.02, 0.26, 0.92], 'aleron');

  // Firmas luminosas geométricas en chevrón afilado (propias, sin copiar)
  b.addMirrorPath([[-2.10, 0.41, 0.36], [-1.92, 0.47, 0.58], [-1.70, 0.56, 0.78]], 'carroceria');
  b.addMirrorLine([-1.92, 0.47, 0.58], [-1.84, 0.43, 0.72], 'carroceria', true);

  // Tomas laterales triangulares profundas con álabes internos
  b.addMirrorQuad([-0.36, 0.20, 0.88], [0.46, 0.22, 0.94], [0.64, 0.73, 1.04], [0.18, 0.64, 0.88], 'carroceria');
  b.addMirrorLine([-0.04, 0.36, 0.89], [0.56, 0.40, 1.01], 'carroceria', true);
  b.addMirrorLine([0.12, 0.52, 0.89], [0.60, 0.56, 1.03], 'carroceria', true);
  // Faldón lateral afilado con aleta vertical delante de la rueda trasera
  b.addMirrorPath([[-0.94, 0.14, 0.92], [0.02, 0.14, 0.94], [0.84, 0.16, 1.02]], 'aleron');
  b.addMirrorQuad([0.62, 0.16, 1.02], [0.84, 0.16, 1.04], [0.80, 0.42, 1.05], [0.66, 0.36, 1.01], 'aleron', true);

  // Cabina facetada tipo caza + pilares angulares
  const canopy = [
    {x: -1.04, yBase: 0.60, yTop: 0.61, zBase: 0.62, zTop: 0.46},
    {x: -0.46, yBase: 0.66, yTop: 0.98, zBase: 0.68, zTop: 0.48},
    {x: 0.18, yBase: 0.72, yTop: 1.02, zBase: 0.68, zTop: 0.44},
    {x: 0.68, yBase: 0.77, yTop: 0.93, zBase: 0.62, zTop: 0.32},
    {x: 1.24, yBase: 0.77, yTop: 0.78, zBase: 0.52, zTop: 0.22},
  ];
  for (let i = 0; i < canopy.length; i += 1) {
    const s = canopy[i];
    b.addMirrorPath([[s.x, s.yBase, s.zBase], [s.x, s.yTop - 0.02, s.zTop], [s.x, s.yTop, 0]], 'cabina', i === 2);
  }
  b.addPath(canopy.map((s) => [s.x, s.yTop, 0] as Vec3), 'cabina');
  b.addMirrorPath(canopy.map((s) => [s.x, s.yTop - 0.02, s.zTop] as Vec3), 'cabina');
  b.addMirrorPath(canopy.map((s) => [s.x, s.yBase, s.zBase] as Vec3), 'cabina');
  // Detalle interior de pilares angulosos
  b.addMirrorLine([-0.46, 0.67, 0.56], [0.16, 0.96, 0.38], 'cabina', true);
  b.addMirrorLine([0.16, 0.96, 0.38], [0.66, 0.78, 0.56], 'cabina', true);

  // Aleta dorsal central (shark fin) + branquias en chevrón sobre el motor
  b.addPath(
    [[0.22, 1.02, 0], [0.78, 1.08, 0], [1.62, 1.04, 0], [1.98, 0.74, 0]],
    'aleron',
  );
  b.addLine([0.52, 0.93, 0], [1.74, 0.76, 0], 'aleron', true);
  for (let i = 0; i < 6; i += 1) {
    const lx = 0.76 + i * 0.17;
    const ly = 0.80 - i * 0.015;
    b.addMirrorPath(
      [[lx, ly, 0.08], [lx + 0.08, ly - 0.02, 0.34], [lx, ly - 0.03, 0.56]],
      'carroceria',
      true,
    );
  }

  // Zaga extrema: luces triples en ángulo, difusor de 5 aletas y escape trapezoidal central
  b.addMirrorPath([[2.20, 0.62, 0.22], [2.19, 0.62, 0.54], [2.16, 0.54, 0.82]], 'carroceria');
  b.addMirrorLine([2.19, 0.59, 0.42], [2.17, 0.50, 0.64], 'carroceria', true);
  b.addMirrorLine([2.18, 0.59, 0.60], [2.16, 0.50, 0.78], 'carroceria', true);
  // Escape central trapezoidal alto
  b.addPath([[2.20, 0.43, -0.17], [2.20, 0.43, 0.17], [2.20, 0.53, 0.13], [2.20, 0.53, -0.13], [2.20, 0.43, -0.17]], 'carroceria');
  for (const fz of [0.16, 0.36, 0.56, 0.76]) {
    b.addMirrorLine([1.92, 0.19, fz], [2.22, 0.36, fz], 'aleron', fz === 0.36 || fz === 0.76);
  }
  b.addLine([1.92, 0.19, 0], [2.22, 0.35, 0], 'aleron', true);

  // Alerón trasero puenteado unido al shark fin con placas laterales angulares
  b.addPath([[1.62, 1.04, 0], [1.96, 1.15, 0]], 'aleron');
  for (const sz of [-0.62, 0.62]) {
    b.addLine([1.74, 0.76, sz], [1.92, 1.14, sz], 'aleron');
  }
  b.addPath([[1.80, 1.12, -1.04], [1.80, 1.15, 0], [1.80, 1.12, 1.04]], 'aleron');
  b.addPath([[2.14, 1.18, -1.04], [2.14, 1.21, 0], [2.14, 1.18, 1.04]], 'aleron');
  for (const wz of [-1.04, -0.62, 0, 0.62, 1.04]) {
    b.addLine([1.80, wz === 0 ? 1.15 : 1.12, wz], [2.14, wz === 0 ? 1.21 : 1.18, wz], 'aleron', Math.abs(wz) === 0.62);
  }
  // Placas laterales facetadas del alerón
  b.addMirrorQuad(
    [1.68, 0.90, 1.04],
    [2.16, 0.92, 1.04],
    [2.22, 1.24, 1.04],
    [1.76, 1.20, 1.04],
    'aleron',
  );

  // Espejos, pasos de rueda hexagonales facetados y branquias sobre aleta delantera
  addWingMirror(b, -0.56, 0.62, 0.72, 0.95);
  addWheelArch(b, -1.36, 0.37, 0.74, 0.99, 0.435, 8, true);
  addWheelArch(b, 1.32, 0.40, 0.76, 1.08, 0.47, 8, true);
  for (let i = 0; i < 3; i += 1) {
    const gx = -1.52 + i * 0.14;
    b.addMirrorLine([gx, 0.68, 0.62], [gx + 0.06, 0.66, 0.86], 'carroceria', true);
  }
  addDetailedWheel(b, -1.36, 0.37, 0.69, 0.28, 0.37, 0.26, 8, 'aero-blade');
  addDetailedWheel(b, 1.32, 0.40, 0.73, 0.33, 0.40, 0.28, 8, 'aero-blade');
}

/** 3. Coupé GT3 (carreras) — Diseño original inspirado en coupés widebody de resistencia */
function buildCoupeGT3(b: SegmentBuilder): void {
  const stations: BodyStation[] = [
    {x: -2.22, yBot: 0.15, yWaist: 0.34, yShoulder: 0.62, yDeck: 0.64, zBot: 0.72, zWaist: 0.82, zShoulder: 0.76, zDeck: 0.44},
    {x: -1.92, yBot: 0.16, yWaist: 0.40, yShoulder: 0.74, yDeck: 0.73, zBot: 0.94, zWaist: 1.02, zShoulder: 0.96, zDeck: 0.56},
    {x: -1.32, yBot: 0.18, yWaist: 0.44, yShoulder: 0.82, yDeck: 0.78, zBot: 0.98, zWaist: 1.05, zShoulder: 1.00, zDeck: 0.64, detailRing: true},
    {x: -0.68, yBot: 0.15, yWaist: 0.42, yShoulder: 0.83, yDeck: 0.82, zBot: 0.96, zWaist: 0.96, zShoulder: 0.94, zDeck: 0.68},
    {x: 0.12, yBot: 0.15, yWaist: 0.42, yShoulder: 0.84, yDeck: 0.84, zBot: 0.96, zWaist: 0.95, zShoulder: 0.95, zDeck: 0.68, detailRing: true},
    {x: 0.76, yBot: 0.16, yWaist: 0.45, yShoulder: 0.86, yDeck: 0.85, zBot: 1.00, zWaist: 1.02, zShoulder: 1.02, zDeck: 0.68},
    {x: 1.32, yBot: 0.18, yWaist: 0.47, yShoulder: 0.86, yDeck: 0.84, zBot: 1.02, zWaist: 1.06, zShoulder: 1.02, zDeck: 0.66, detailRing: true},
    {x: 1.88, yBot: 0.22, yWaist: 0.47, yShoulder: 0.81, yDeck: 0.80, zBot: 0.96, zWaist: 1.00, zShoulder: 0.94, zDeck: 0.60},
    {x: 2.12, yBot: 0.25, yWaist: 0.45, yShoulder: 0.77, yDeck: 0.77, zBot: 0.86, zWaist: 0.90, zShoulder: 0.84, zDeck: 0.54},
  ];
  addLoftedBody(b, stations, 'carroceria');

  // Twin ductos frontales geométricos octagonales (propios, no parrilla registrada) + boca inferior amplia
  b.addMirrorQuad(
    [-2.23, 0.24, 0.08],
    [-2.23, 0.24, 0.32],
    [-2.22, 0.58, 0.30],
    [-2.22, 0.58, 0.10],
    'carroceria',
  );
  for (let i = 0; i < 4; i += 1) {
    const yy = 0.30 + i * 0.07;
    b.addMirrorLine([-2.23, yy, 0.09], [-2.23, yy, 0.30], 'carroceria', true);
  }
  b.addMirrorQuad([-2.21, 0.22, 0.40], [-2.16, 0.22, 0.76], [-2.14, 0.42, 0.78], [-2.20, 0.44, 0.40], 'carroceria');
  // Splitter GT extendido con tirantes y canards dobles de resistencia
  b.addMirrorPath(
    [[-2.34, 0.14, 0], [-2.32, 0.14, 0.76], [-2.06, 0.14, 1.02], [-1.74, 0.15, 1.02]],
    'aleron',
  );
  b.addMirrorLine([-2.28, 0.14, 0.22], [-2.22, 0.28, 0.22], 'aleron', true);
  b.addMirrorQuad([-2.16, 0.24, 0.88], [-1.88, 0.28, 1.04], [-1.84, 0.33, 1.04], [-2.12, 0.29, 0.88], 'aleron');
  b.addMirrorQuad([-2.06, 0.40, 0.90], [-1.84, 0.44, 1.02], [-1.82, 0.48, 1.02], [-2.04, 0.44, 0.90], 'aleron', true);

  // Faros delanteros rectangulares GT de resistencia
  b.addMirrorQuad([-2.14, 0.56, 0.42], [-1.96, 0.58, 0.76], [-1.94, 0.66, 0.76], [-2.12, 0.65, 0.42], 'carroceria');
  b.addMirrorLine([-2.06, 0.57, 0.54], [-2.04, 0.65, 0.54], 'carroceria', true);

  // Capó largo musculoso con extractor central y branquias sobre pasos de rueda
  b.addMirrorQuad([-1.66, 0.76, 0.14], [-1.06, 0.80, 0.22], [-1.04, 0.80, 0.42], [-1.64, 0.75, 0.32], 'carroceria');
  for (let i = 0; i < 4; i += 1) {
    const lx = -1.56 + i * 0.13;
    b.addMirrorLine([lx, 0.77, 0.16], [lx + 0.03, 0.78, 0.36], 'carroceria', true);
  }
  for (let i = 0; i < 4; i += 1) {
    const lx = -1.50 + i * 0.11;
    b.addMirrorLine([lx, 0.80, 0.66], [lx + 0.04, 0.78, 0.96], 'carroceria', true);
  }
  // Faldón lateral bajo con salida de escape lateral trasera
  b.addMirrorPath([[-0.90, 0.14, 0.98], [0.88, 0.14, 1.02]], 'aleron');
  b.addMirrorQuad([0.46, 0.17, 0.98], [0.76, 0.17, 1.01], [0.74, 0.29, 1.01], [0.46, 0.29, 0.98], 'carroceria', true);
  // Extractor lateral detrás de la rueda delantera
  b.addMirrorQuad([-0.92, 0.22, 0.99], [-0.70, 0.22, 0.96], [-0.66, 0.74, 0.95], [-0.88, 0.74, 0.98], 'carroceria', true);

  // Cabina coupé alta con caída fastback, toma de techo y jaula antivuelco interior
  const gtCabin = [
    {x: -0.76, yBase: 0.82, yTop: 0.83, zBase: 0.72, zTop: 0.62},
    {x: -0.18, yBase: 0.84, yTop: 1.24, zBase: 0.72, zTop: 0.57},
    {x: 0.46, yBase: 0.85, yTop: 1.24, zBase: 0.71, zTop: 0.56},
    {x: 1.06, yBase: 0.85, yTop: 1.04, zBase: 0.68, zTop: 0.50},
    {x: 1.62, yBase: 0.82, yTop: 0.83, zBase: 0.60, zTop: 0.44},
  ];
  for (let i = 0; i < gtCabin.length; i += 1) {
    const s = gtCabin[i];
    b.addMirrorPath([[s.x, s.yBase, s.zBase], [s.x, s.yTop - 0.02, s.zTop], [s.x, s.yTop, 0]], 'cabina', i === 2);
  }
  b.addPath(gtCabin.map((s) => [s.x, s.yTop, 0] as Vec3), 'cabina');
  b.addMirrorPath(gtCabin.map((s) => [s.x, s.yTop - 0.02, s.zTop] as Vec3), 'cabina');
  b.addMirrorPath(gtCabin.map((s) => [s.x, s.yBase, s.zBase] as Vec3), 'cabina');
  // Pilares B verticales + jaula antivuelco en X (visible como detalle técnico)
  b.addMirrorLine([0.28, 0.84, 0.71], [0.28, 1.22, 0.56], 'cabina', true);
  b.addMirrorLine([-0.14, 0.86, 0.50], [0.28, 1.18, 0.48], 'cabina', true);
  b.addLine([0.28, 0.86, -0.48], [0.84, 1.12, 0.42], 'cabina', true);
  b.addLine([0.28, 0.86, 0.48], [0.84, 1.12, -0.42], 'cabina', true);
  // Toma de aire/antena de techo de resistencia
  b.addPath([[-0.08, 1.24, 0], [0.02, 1.31, 0], [0.34, 1.29, 0], [0.38, 1.24, 0]], 'cabina', true);

  // Zaga de competición: pilotos horizontales, luz de lluvia central y difusor de 5 canales
  b.addMirrorQuad([2.12, 0.58, 0.36], [2.12, 0.58, 0.78], [2.12, 0.69, 0.78], [2.12, 0.69, 0.36], 'carroceria');
  b.addMirrorLine([2.13, 0.635, 0.40], [2.13, 0.635, 0.74], 'carroceria', true);
  b.addLine([2.13, 0.36, 0], [2.13, 0.47, 0], 'carroceria', true);
  for (const fz of [0.14, 0.34, 0.54, 0.74]) {
    b.addMirrorLine([1.86, 0.19, fz], [2.16, 0.39, fz], 'aleron', fz === 0.34 || fz === 0.74);
  }

  // Gran alerón GT "cuello de cisne" (soportes curvos superiores)
  for (const sz of [-0.46, 0.46]) {
    b.addPath(
      [[1.76, 0.81, sz], [1.80, 1.12, sz], [1.90, 1.29, sz], [2.04, 1.32, sz], [2.04, 1.25, sz]],
      'aleron',
    );
  }
  b.addPath([[1.86, 1.20, -1.04], [1.86, 1.22, 0], [1.86, 1.20, 1.04]], 'aleron');
  b.addPath([[2.22, 1.25, -1.04], [2.22, 1.27, 0], [2.22, 1.25, 1.04]], 'aleron');
  b.addPath([[2.24, 1.30, -1.04], [2.24, 1.32, 0], [2.24, 1.30, 1.04]], 'aleron', true);
  for (const wz of [-1.04, -0.46, 0, 0.46, 1.04]) {
    b.addLine([1.86, wz === 0 ? 1.22 : 1.20, wz], [2.22, wz === 0 ? 1.27 : 1.25, wz], 'aleron', Math.abs(wz) === 0.46);
  }
  // Placas terminales verticales altas de resistencia
  b.addMirrorQuad([1.80, 1.04, 1.04], [2.26, 1.04, 1.04], [2.30, 1.38, 1.04], [1.84, 1.36, 1.04], 'aleron');

  // Espejos, pasos de rueda anchos y rines Y-spoke center-lock
  addWingMirror(b, -0.42, 0.81, 0.78, 1.02);
  addWheelArch(b, -1.32, 0.38, 0.74, 1.06, 0.445, 12, false);
  addWheelArch(b, 1.32, 0.38, 0.74, 1.06, 0.445, 12, false);
  addDetailedWheel(b, -1.32, 0.38, 0.71, 0.31, 0.38, 0.26, 7, 'y-spoke');
  addDetailedWheel(b, 1.32, 0.38, 0.71, 0.32, 0.38, 0.26, 7, 'y-spoke');
}

const modelCache = new Map<Model3DId, Geometry3D>();

export function buildBuiltinModel(id: Model3DId): Geometry3D {
  const cached = modelCache.get(id);
  if (cached) return cached;

  const b = createBuilder();
  const label = MODEL_3D_OPTIONS.find((m) => m.id === id)?.label ?? 'Modelo';

  if (id === 'hiper' || id === 'cuna' || id === 'carrera') {
    if (id === 'hiper') buildHiperGT(b);
    else if (id === 'cuna') buildCunaAero(b);
    else buildCoupeGT3(b);

    const built = b.build(label, 0.54, true, b.parts.length * 2);
    modelCache.set(id, built);
    return built;
  }

  if (id === 'esfera') {
    for (let i = 1; i < 10; i += 1) {
      const t = (i / 10) * Math.PI;
      const ring = circlePoints(0, 0, 0, 1.4 * Math.sin(t), 30).map(
        ([x, z]) => [x, 1.4 * Math.cos(t), z] as Vec3,
      );
      b.addPath(ring, 'todo');
    }
    for (let i = 0; i < 8; i += 1) {
      const a = (i / 8) * Math.PI;
      const meridian = circlePoints(0, 0, 0, 1.4, 30).map(
        ([x, y]) => [x * Math.cos(a), y, x * Math.sin(a)] as Vec3,
      );
      b.addPath(meridian, 'todo');
    }
    const built = b.build(label, 0, false, b.parts.length * 2);
    modelCache.set(id, built);
    return built;
  }

  const base: Vec3[] = [
    [-1, -1, -1],
    [1, -1, -1],
    [1, -1, 1],
    [-1, -1, 1],
  ];
  for (let i = 0; i < base.length; i += 1) {
    const v = base[i];
    const next = base[(i + 1) % 4];
    b.addLine(v, next, 'todo');
    if (id === 'cubo') {
      b.addLine(v, [v[0], 1, v[2]], 'todo');
      b.addLine([v[0], 1, v[2]], [next[0], 1, next[2]], 'todo');
    } else {
      b.addLine(v, [0, 1.2, 0], 'todo');
    }
  }

  const built = b.build(label, 0, false, b.parts.length * 2);
  modelCache.set(id, built);
  return built;
}

/** Parser lineal O(n) de archivos .obj locales (v, f, l) con centrado, normalización y tope seguro */
export function parseObjText(raw: string, sourceName = 'archivo.obj'): Geometry3D {
  const vertices: Vec3[] = [];
  const rawEdges: Array<[number, number]> = [];
  let truncated = false;

  let start = 0;
  const len = raw.length;
  while (start < len) {
    let end = raw.indexOf('\n', start);
    if (end === -1) end = len;
    const line = raw.slice(start, end).trim();
    start = end + 1;

    if (!line || line.charCodeAt(0) === 35) continue;
    const tokens = line.split(/\s+/);
    const cmd = tokens[0];

    if (cmd === 'v' && tokens.length >= 4) {
      const x = Number(tokens[1]);
      const y = Number(tokens[2]);
      const z = Number(tokens[3]);
      if (Number.isFinite(x) && Number.isFinite(y) && Number.isFinite(z)) {
        vertices.push([x, y, z]);
      }
      continue;
    }

    if ((cmd === 'f' || cmd === 'l') && tokens.length >= 3) {
      const indices: number[] = [];
      for (let i = 1; i < tokens.length; i += 1) {
        const parsed = parseInt(tokens[i], 10);
        if (!Number.isFinite(parsed) || parsed === 0) continue;
        const idx = parsed < 0 ? vertices.length + parsed : parsed - 1;
        if (idx >= 0 && idx < vertices.length) indices.push(idx);
      }
      if (indices.length < 2) continue;
      if (cmd === 'f' && indices.length > 2) indices.push(indices[0]);

      for (let i = 1; i < indices.length; i += 1) {
        if (rawEdges.length >= MAX_OBJ_SEGMENTS) {
          truncated = true;
          break;
        }
        rawEdges.push([indices[i - 1], indices[i]]);
      }
      if (truncated) break;
    }
  }

  if (vertices.length === 0 || rawEdges.length === 0) {
    throw new Error('El archivo .obj no contiene vértices (v) o caras/líneas (f/l) válidos.');
  }

  let minX = Infinity, minY = Infinity, minZ = Infinity;
  let maxX = -Infinity, maxY = -Infinity, maxZ = -Infinity;
  for (let i = 0; i < vertices.length; i += 1) {
    const [x, y, z] = vertices[i];
    if (x < minX) minX = x;
    if (y < minY) minY = y;
    if (z < minZ) minZ = z;
    if (x > maxX) maxX = x;
    if (y > maxY) maxY = y;
    if (z > maxZ) maxZ = z;
  }

  const cx = (minX + maxX) / 2;
  const cy = (minY + maxY) / 2;
  const cz = (minZ + maxZ) / 2;
  const maxSpan = Math.max(maxX - minX, maxY - minY, maxZ - minZ) || 1;
  const scale = 4 / maxSpan;

  const segments = new Float32Array(rawEdges.length * 6);
  const parts = new Uint8Array(rawEdges.length);
  const details = new Uint8Array(rawEdges.length);

  for (let i = 0; i < rawEdges.length; i += 1) {
    const a = vertices[rawEdges[i][0]];
    const b = vertices[rawEdges[i][1]];
    const off = i * 6;
    segments[off] = (a[0] - cx) * scale;
    segments[off + 1] = (a[1] - cy) * scale;
    segments[off + 2] = (a[2] - cz) * scale;
    segments[off + 3] = (b[0] - cx) * scale;
    segments[off + 4] = (b[1] - cy) * scale;
    segments[off + 5] = (b[2] - cz) * scale;
  }

  return {
    segments,
    parts,
    details,
    segmentCount: rawEdges.length,
    vertexCount: vertices.length,
    yOffset: 0,
    sourceName,
    isCar: false,
    truncated,
  };
}

export type ColorMode3D = 'clasico' | 'cromatica';

export interface RenderOptions {
  yaw: number;
  pitch: number;
  zoom: number;
  selectedPart: Part3DId;
  showDetail?: boolean;
  colorMode?: ColorMode3D;
  /** Desfase angular en grados (0..360) para la rueda cromática */
  hueShift?: number;
  /** Dibuja anillos/retícula holográfica 3D giratoria bajo el modelo */
  showFloor?: boolean;
  isDark?: boolean;
  activeColor: string;
  highlightColor: string;
  mutedColor: string;
}

const ALPHA_BUCKETS = [0.3, 0.52, 0.78, 1] as const;
const DETAIL_ALPHA_BUCKETS = [0.16, 0.3, 0.46, 0.62] as const;
const HUE_BUCKET_COUNT = 12;

function normalizeHue(deg: number): number {
  const m = deg % 360;
  return m < 0 ? m + 360 : m;
}

function chromaticColor(deg: number, isDark: boolean): string {
  const h = Math.round(normalizeHue(deg));
  return isDark ? `hsl(${h} 94% 64%)` : `hsl(${h} 86% 42%)`;
}

/** Dibuja la plataforma holográfica circular 3D con anillos concéntricos y cruceta radial */
function drawHologramFloor(
  ctx: CanvasRenderingContext2D,
  project: (x: number, y: number, z: number) => [number, number] | null,
  floorY: number,
  colorMode: ColorMode3D,
  hueShift: number,
  isDark: boolean,
  activeColor: string,
): void {
  const rings = [1.05, 1.85, 2.55];
  const segs = 40;

  ctx.save();
  ctx.lineCap = 'round';

  for (let rIdx = 0; rIdx < rings.length; rIdx += 1) {
    const rad = rings[rIdx];
    const isOuter = rIdx === rings.length - 1;
    const strokeCol =
      colorMode === 'cromatica'
        ? chromaticColor(hueShift + rIdx * 55, isDark)
        : activeColor;

    // Resplandor suave inferior en el anillo exterior
    if (isOuter) {
      ctx.beginPath();
      let started = false;
      for (let i = 0; i <= segs; i += 1) {
        const t = (i / segs) * Math.PI * 2;
        const p = project(rad * Math.cos(t), floorY, rad * Math.sin(t));
        if (!p) {
          started = false;
          continue;
        }
        if (!started) {
          ctx.moveTo(p[0], p[1]);
          started = true;
        } else {
          ctx.lineTo(p[0], p[1]);
        }
      }
      ctx.strokeStyle = strokeCol;
      ctx.lineWidth = 4;
      ctx.globalAlpha = isDark ? 0.14 : 0.1;
      ctx.stroke();
    }

    ctx.beginPath();
    let started = false;
    for (let i = 0; i <= segs; i += 1) {
      const t = (i / segs) * Math.PI * 2;
      const p = project(rad * Math.cos(t), floorY, rad * Math.sin(t));
      if (!p) {
        started = false;
        continue;
      }
      if (!started) {
        ctx.moveTo(p[0], p[1]);
        started = true;
      } else {
        ctx.lineTo(p[0], p[1]);
      }
    }
    ctx.strokeStyle = strokeCol;
    ctx.lineWidth = isOuter ? 1.1 : 0.8;
    ctx.globalAlpha = isOuter ? (isDark ? 0.42 : 0.34) : isDark ? 0.2 : 0.18;
    ctx.stroke();
  }

  // Cruceta radial sutil (8 ejes desde el centro hacia el anillo exterior)
  ctx.strokeStyle = colorMode === 'cromatica' ? chromaticColor(hueShift + 180, isDark) : activeColor;
  ctx.lineWidth = 0.75;
  ctx.globalAlpha = isDark ? 0.18 : 0.14;
  ctx.beginPath();
  for (let i = 0; i < 8; i += 1) {
    const t = (i / 8) * Math.PI * 2;
    const pA = project(0.45 * Math.cos(t), floorY, 0.45 * Math.sin(t));
    const pB = project(2.55 * Math.cos(t), floorY, 2.55 * Math.sin(t));
    if (pA && pB) {
      ctx.moveTo(pA[0], pA[1]);
      ctx.lineTo(pB[0], pB[1]);
    }
  }
  ctx.stroke();

  // Marcas cortas de radar sobre el anillo exterior (efecto mesa holográfica)
  ctx.lineWidth = 1.15;
  ctx.globalAlpha = isDark ? 0.35 : 0.28;
  ctx.beginPath();
  for (let i = 0; i < 24; i += 1) {
    const t = (i / 24) * Math.PI * 2;
    const pA = project(2.46 * Math.cos(t), floorY, 2.46 * Math.sin(t));
    const pB = project(2.6 * Math.cos(t), floorY, 2.6 * Math.sin(t));
    if (pA && pB) {
      ctx.moveTo(pA[0], pA[1]);
      ctx.lineTo(pB[0], pB[1]);
    }
  }
  ctx.stroke();

  ctx.restore();
}

/** Renderizador Canvas 2D holográfico por lotes (doble pasada bloom + rueda cromática HSL opcional) */
export function renderGeometry3D(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  geometry: Geometry3D,
  options: RenderOptions,
): number {
  const t0 =
    typeof performance !== 'undefined' && typeof performance.now === 'function'
      ? performance.now()
      : Date.now();

  ctx.clearRect(0, 0, width, height);

  const {
    yaw,
    pitch,
    zoom,
    selectedPart,
    showDetail = true,
    colorMode = 'clasico',
    hueShift = 0,
    showFloor = true,
    isDark = true,
    activeColor,
    highlightColor,
    mutedColor,
  } = options;
  const cosY = Math.cos(yaw);
  const sinY = Math.sin(yaw);
  const cosP = Math.cos(pitch);
  const sinP = Math.sin(pitch);

  const scaleBase = Math.min(width / 5, height / 3) * zoom;
  const halfW = width * 0.5;
  const halfH = height * 0.5;
  const yOffset = geometry.yOffset;
  const selectedCode = PART_CODE[selectedPart];
  const isAll = selectedPart === 'todo';
  const isChromatic = colorMode === 'cromatica';

  const projectPoint = (x: number, y: number, z: number): [number, number] | null => {
    const yy = y - yOffset;
    const x1 = x * cosY - z * sinY;
    const z1 = x * sinY + z * cosY;
    const y1 = yy * cosP - z1 * sinP;
    const z2 = yy * sinP + z1 * cosP;
    const denom = 7 + z2;
    if (denom <= 0.1) return null;
    const s = 7 / denom;
    return [halfW + x1 * s * scaleBase, halfH - y1 * s * scaleBase];
  };

  // Halo radial sutil centrado detrás del holograma
  const glowRadius = Math.max(width, height) * 0.42;
  const bgGlow = ctx.createRadialGradient(halfW, halfH, 10, halfW, halfH, glowRadius);
  if (isChromatic) {
    bgGlow.addColorStop(0, isDark ? `hsla(${Math.round(normalizeHue(hueShift + 190))} 90% 56% / 0.14)` : `hsla(${Math.round(normalizeHue(hueShift + 190))} 85% 50% / 0.08)`);
    bgGlow.addColorStop(0.55, isDark ? `hsla(${Math.round(normalizeHue(hueShift + 30))} 85% 50% / 0.05)` : `hsla(${Math.round(normalizeHue(hueShift + 30))} 80% 50% / 0.03)`);
    bgGlow.addColorStop(1, 'transparent');
  } else {
    bgGlow.addColorStop(0, isDark ? 'rgba(56, 189, 248, 0.13)' : 'rgba(30, 95, 201, 0.075)');
    bgGlow.addColorStop(0.6, isDark ? 'rgba(14, 165, 233, 0.04)' : 'rgba(30, 95, 201, 0.02)');
    bgGlow.addColorStop(1, 'transparent');
  }
  ctx.fillStyle = bgGlow;
  ctx.fillRect(0, 0, width, height);

  // Plataforma holográfica giratoria 3D bajo el modelo
  if (showFloor) {
    const floorY = geometry.isCar ? -0.02 : -1.52;
    drawHologramFloor(ctx, projectPoint, floorY, colorMode, hueShift, isDark, activeColor);
  }

  const {segments, parts, details, segmentCount} = geometry;

  const buckets: number[][] = [[], [], [], []];
  const detailBuckets: number[][] = [[], [], [], []];
  const hueBuckets: number[][] = Array.from({length: HUE_BUCKET_COUNT}, () => []);
  const hueDetailBuckets: number[][] = Array.from({length: HUE_BUCKET_COUNT}, () => []);
  const inactiveDots: number[] = [];

  for (let i = 0; i < segmentCount; i += 1) {
    const partCode = parts[i];
    const isDetail = details[i] === 1;
    const isActive = isAll || partCode === selectedCode || partCode === 0;
    if (isDetail && (!isActive || (!showDetail && isAll))) continue;

    const off = i * 6;
    const ax = segments[off];
    const ay = segments[off + 1] - yOffset;
    const az = segments[off + 2];
    const bx = segments[off + 3];
    const by = segments[off + 4] - yOffset;
    const bz = segments[off + 5];

    const ax1 = ax * cosY - az * sinY;
    const az1 = ax * sinY + az * cosY;
    const ay1 = ay * cosP - az1 * sinP;
    const az2 = ay * sinP + az1 * cosP;

    const bx1 = bx * cosY - bz * sinY;
    const bz1 = bx * sinY + bz * cosY;
    const by1 = by * cosP - bz1 * sinP;
    const bz2 = by * sinP + bz1 * cosP;

    const denomA = 7 + az2;
    const denomB = 7 + bz2;
    if (denomA <= 0.1 || denomB <= 0.1) continue;

    const sa = 7 / denomA;
    const sb = 7 / denomB;
    const px1 = halfW + ax1 * sa * scaleBase;
    const py1 = halfH - ay1 * sa * scaleBase;
    const px2 = halfW + bx1 * sb * scaleBase;
    const py2 = halfH - by1 * sb * scaleBase;

    if (isActive) {
      if (isChromatic) {
        // Barrido continuo por la rueda cromática según posición 3D (frente->cola + altura)
        const mx = (ax + bx) * 0.5;
        const my = (ay + by) * 0.5;
        const mz = (az + bz) * 0.5;
        const rawHue = hueShift + (mx + 2.3) * 62 + my * 70 + mz * 26;
        const hIdx = Math.floor(normalizeHue(rawHue) / (360 / HUE_BUCKET_COUNT)) % HUE_BUCKET_COUNT;
        if (isDetail && isAll) {
          hueDetailBuckets[hIdx].push(px1, py1, px2, py2);
        } else {
          hueBuckets[hIdx].push(px1, py1, px2, py2);
        }
      } else {
        const alpha = Math.max(0.25, Math.min(1, 0.72 - (az2 + bz2) / 8));
        const bIdx = alpha < 0.42 ? 0 : alpha < 0.64 ? 1 : alpha < 0.88 ? 2 : 3;
        if (isDetail && isAll) {
          detailBuckets[bIdx].push(px1, py1, px2, py2);
        } else {
          buckets[bIdx].push(px1, py1, px2, py2);
        }
      }
    } else {
      inactiveDots.push(px1, py1, px2, py2);
    }
  }

  // Dibujar partes inactivas como puntos guía holográficos
  if (inactiveDots.length > 0) {
    ctx.fillStyle = mutedColor;
    ctx.globalAlpha = isDark ? 0.32 : 0.36;
    for (let i = 0; i < inactiveDots.length; i += 4) {
      const x1 = inactiveDots[i];
      const y1 = inactiveDots[i + 1];
      const dx = inactiveDots[i + 2] - x1;
      const dy = inactiveDots[i + 3] - y1;
      for (let k = 0; k <= 3; k += 1) {
        ctx.fillRect(x1 + (dx * k) / 3, y1 + (dy * k) / 3, 1.8, 1.8);
      }
    }
  }

  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';

  if (isChromatic) {
    // 1. Líneas de detalle cromáticas (finas y suaves)
    if (showDetail && isAll) {
      ctx.lineWidth = 0.85;
      ctx.globalAlpha = isDark ? 0.42 : 0.48;
      for (let h = 0; h < HUE_BUCKET_COUNT; h += 1) {
        const arr = hueDetailBuckets[h];
        if (arr.length === 0) continue;
        ctx.strokeStyle = chromaticColor(h * (360 / HUE_BUCKET_COUNT) + 15, isDark);
        ctx.beginPath();
        for (let i = 0; i < arr.length; i += 4) {
          ctx.moveTo(arr[i], arr[i + 1]);
          ctx.lineTo(arr[i + 2], arr[i + 3]);
        }
        ctx.stroke();
      }
    }

    // 2. Pasada bloom suave (holograma luminoso sin shadowBlur costoso)
    ctx.lineWidth = isAll ? 3.8 : 4.6;
    ctx.globalAlpha = isDark ? 0.2 : 0.14;
    for (let h = 0; h < HUE_BUCKET_COUNT; h += 1) {
      const arr = hueBuckets[h];
      if (arr.length === 0) continue;
      ctx.strokeStyle = chromaticColor(h * (360 / HUE_BUCKET_COUNT) + 15, isDark);
      ctx.beginPath();
      for (let i = 0; i < arr.length; i += 4) {
        ctx.moveTo(arr[i], arr[i + 1]);
        ctx.lineTo(arr[i + 2], arr[i + 3]);
      }
      ctx.stroke();
    }

    // 3. Núcleo nítido cromático
    ctx.lineWidth = isAll ? 1.35 : 1.8;
    ctx.globalAlpha = isDark ? 0.94 : 0.92;
    for (let h = 0; h < HUE_BUCKET_COUNT; h += 1) {
      const arr = hueBuckets[h];
      if (arr.length === 0) continue;
      ctx.strokeStyle = chromaticColor(h * (360 / HUE_BUCKET_COUNT) + 15, isDark);
      ctx.beginPath();
      for (let i = 0; i < arr.length; i += 4) {
        ctx.moveTo(arr[i], arr[i + 1]);
        ctx.lineTo(arr[i + 2], arr[i + 3]);
      }
      ctx.stroke();
    }
  } else {
    // Modo Clásico Blue Codet holograma pulido
    if (showDetail && isAll) {
      ctx.strokeStyle = activeColor;
      ctx.lineWidth = 0.85;
      for (let b = 0; b < 4; b += 1) {
        const arr = detailBuckets[b];
        if (arr.length === 0) continue;
        ctx.globalAlpha = DETAIL_ALPHA_BUCKETS[b];
        ctx.beginPath();
        for (let i = 0; i < arr.length; i += 4) {
          ctx.moveTo(arr[i], arr[i + 1]);
          ctx.lineTo(arr[i + 2], arr[i + 3]);
        }
        ctx.stroke();
      }
    }

    const coreColor = isAll ? activeColor : highlightColor;

    // Pasada bloom suave del holograma (sin shadowBlur costoso)
    ctx.strokeStyle = coreColor;
    ctx.lineWidth = isAll ? 3.8 : 4.6;
    ctx.globalAlpha = isDark ? 0.16 : 0.11;
    for (let b = 1; b < 4; b += 1) {
      const arr = buckets[b];
      if (arr.length === 0) continue;
      ctx.beginPath();
      for (let i = 0; i < arr.length; i += 4) {
        ctx.moveTo(arr[i], arr[i + 1]);
        ctx.lineTo(arr[i + 2], arr[i + 3]);
      }
      ctx.stroke();
    }

    // Núcleo nítido por profundidad
    ctx.lineWidth = isAll ? 1.3 : 1.75;
    for (let b = 0; b < 4; b += 1) {
      const arr = buckets[b];
      if (arr.length === 0) continue;
      ctx.globalAlpha = ALPHA_BUCKETS[b];
      ctx.beginPath();
      for (let i = 0; i < arr.length; i += 4) {
        ctx.moveTo(arr[i], arr[i + 1]);
        ctx.lineTo(arr[i + 2], arr[i + 3]);
      }
      ctx.stroke();
    }
  }

  ctx.globalAlpha = 1;

  const t1 =
    typeof performance !== 'undefined' && typeof performance.now === 'function'
      ? performance.now()
      : Date.now();
  return Math.max(0, t1 - t0);
}
