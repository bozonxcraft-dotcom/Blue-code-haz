import {SKILL_LABELS, type LearningState, type SkillKey} from './learning';

export type AdaptiveLevel = 'basico' | 'normal' | 'avanzado';
export type AdaptiveEventKind = 'struggle' | 'good' | 'mastery';

export interface MarkovProbs {
  basico: number;
  normal: number;
  avanzado: number;
}

export interface AdaptiveState {
  mode: 'auto' | 'manual';
  manualLevel: AdaptiveLevel;
  currentLevel: AdaptiveLevel;
  /** Nivel real del contenido (dificultad de lecciones, retos y Doctor de Seguridad). */
  nivelContenido: AdaptiveLevel;
  /** Nivel de presentación de la interfaz (densidad y ayudas visuales). */
  nivelVista: AdaptiveLevel;
  probs: MarkovProbs;
  toolUsage: Record<string, number>;
  mistakes: number;
  successes: number;
  securityErrorsFixed: number;
  recentEvents: AdaptiveEventKind[];
}

export const LEVEL_META: Record<
  AdaptiveLevel,
  {
    label: string;
    shortDesc: string;
    uiHint: string;
  }
> = {
  basico: {
    label: 'Básico',
    shortDesc: 'Qué es cada herramienta, retos de 1 paso y Doctor con explicaciones largas y ejemplo.',
    uiHint: 'Dificultad inicial con acompañamiento paso a paso.',
  },
  normal: {
    label: 'Normal',
    shortDesc: 'Uso en la vida real, retos de 2–3 pasos y Doctor con ayudas cortas.',
    uiHint: 'Equilibrio entre retos reales y guías breves.',
  },
  avanzado: {
    label: 'Avanzado',
    shortDesc: 'Optimización y seguridad avanzada, retos de 4+ pasos sin ayuda y Doctor solo con el error.',
    uiHint: 'Máxima autonomía: detecta y corrige por tu cuenta.',
  },
};

export const DEFAULT_ADAPTIVE_STATE: AdaptiveState = {
  mode: 'auto',
  manualLevel: 'normal',
  currentLevel: 'basico',
  nivelContenido: 'basico',
  nivelVista: 'basico',
  probs: {
    basico: 0.65,
    normal: 0.25,
    avanzado: 0.1,
  },
  toolUsage: {},
  mistakes: 0,
  successes: 0,
  securityErrorsFixed: 0,
  recentEvents: [],
};

// Row-stochastic 3x3 Markov transition matrices [basico, normal, avanzado]
// Row 0 = from basico, Row 1 = from normal, Row 2 = from avanzado
const MARKOV_MATRICES: Record<
  AdaptiveEventKind,
  readonly [
    readonly [number, number, number],
    readonly [number, number, number],
    readonly [number, number, number],
  ]
> = {
  struggle: [
    [0.85, 0.13, 0.02],
    [0.52, 0.43, 0.05],
    [0.12, 0.53, 0.35],
  ],
  good: [
    [0.40, 0.52, 0.08],
    [0.08, 0.62, 0.30],
    [0.02, 0.23, 0.75],
  ],
  mastery: [
    [0.18, 0.52, 0.30],
    [0.04, 0.34, 0.62],
    [0.01, 0.11, 0.88],
  ],
};

function normalizeProbs(p: MarkovProbs): MarkovProbs {
  const b = Math.max(0, Number.isFinite(p.basico) ? p.basico : 0);
  const n = Math.max(0, Number.isFinite(p.normal) ? p.normal : 0);
  const a = Math.max(0, Number.isFinite(p.avanzado) ? p.avanzado : 0);
  const sum = b + n + a;
  if (sum <= 0) return {basico: 0.65, normal: 0.25, avanzado: 0.1};
  return {
    basico: b / sum,
    normal: n / sum,
    avanzado: a / sum,
  };
}

export function stepMarkovChain(current: MarkovProbs, event: AdaptiveEventKind): MarkovProbs {
  const p = normalizeProbs(current);
  const m = MARKOV_MATRICES[event];
  const next: MarkovProbs = {
    basico: p.basico * m[0][0] + p.normal * m[1][0] + p.avanzado * m[2][0],
    normal: p.basico * m[0][1] + p.normal * m[1][1] + p.avanzado * m[2][1],
    avanzado: p.basico * m[0][2] + p.normal * m[1][2] + p.avanzado * m[2][2],
  };
  return normalizeProbs(next);
}

export function computeLevelFromProbs(probs: MarkovProbs): AdaptiveLevel {
  const p = normalizeProbs(probs);
  if (p.avanzado >= p.normal && p.avanzado >= p.basico && p.avanzado >= 0.42) {
    return 'avanzado';
  }
  if (p.basico >= p.normal && p.basico >= p.avanzado && p.basico >= 0.44) {
    return 'basico';
  }
  return 'normal';
}

export function evaluateAdaptiveLevel(
  state: AdaptiveState,
  learning?: LearningState,
): AdaptiveLevel {
  if (state.mode === 'manual') return state.manualLevel;

  const p = normalizeProbs(state.probs);
  let level = computeLevelFromProbs(p);

  if (learning) {
    const scores = Object.values(learning.skillScores);
    const avgScore = scores.length > 0 ? scores.reduce((a, b) => a + b, 0) / scores.length : 0;
    const totalDaily = learning.completedDailyDates.length;
    const totalMissions = learning.completedMissions.length;
    const recentStruggles = state.recentEvents.slice(-5).filter((e) => e === 'struggle').length;

    // Ascenso directo por completar retos del currículo (Básico -> Normal -> Avanzado)
    const basicoDone = learning.completedMissions.filter((id) => id.startsWith('cur-bas-')).length;
    const normalDone = learning.completedMissions.filter((id) => id.startsWith('cur-nor-')).length;

    if (recentStruggles >= 3 && basicoDone < 10) {
      return 'basico';
    }
    if (normalDone >= 10) {
      return 'avanzado';
    }
    if (
      avgScore >= 72 &&
      (totalDaily >= 2 || totalMissions >= 3 || state.securityErrorsFixed >= 2) &&
      recentStruggles === 0
    ) {
      return 'avanzado';
    }
    if (basicoDone >= 10 && level === 'basico') {
      level = 'normal';
    }
    if (avgScore >= 38 && level === 'basico' && state.mistakes <= state.successes + 1) {
      level = 'normal';
    }
  }

  return level;
}

function applyEvaluatedLevel(
  state: AdaptiveState,
  nextLevel: AdaptiveLevel,
): AdaptiveState {
  return {
    ...state,
    currentLevel: nextLevel,
    nivelContenido: nextLevel,
    nivelVista: nextLevel,
  };
}

export function promoteContentLevel(
  prev: AdaptiveState,
  targetLevel: AdaptiveLevel,
): AdaptiveState {
  const nextProbs: MarkovProbs =
    targetLevel === 'avanzado'
      ? {basico: 0.08, normal: 0.24, avanzado: 0.68}
      : targetLevel === 'normal'
        ? {basico: 0.16, normal: 0.64, avanzado: 0.2}
        : {basico: 0.65, normal: 0.25, avanzado: 0.1};

  if (prev.mode === 'manual') {
    return {
      ...prev,
      manualLevel: targetLevel,
      probs: nextProbs,
      currentLevel: targetLevel,
      nivelContenido: targetLevel,
      nivelVista: targetLevel,
    };
  }
  return {
    ...prev,
    probs: nextProbs,
    currentLevel: targetLevel,
    nivelContenido: targetLevel,
    nivelVista: targetLevel,
  };
}

export function recordMarkovEvent(
  prev: AdaptiveState,
  event: AdaptiveEventKind,
  learning?: LearningState,
  extras?: {securityErrorsFixedDelta?: number; toolId?: string},
): AdaptiveState {
  const nextProbs = stepMarkovChain(prev.probs, event);
  const nextToolUsage = {...prev.toolUsage};
  if (extras?.toolId) {
    nextToolUsage[extras.toolId] = (nextToolUsage[extras.toolId] ?? 0) + 1;
  }

  const draft: AdaptiveState = {
    ...prev,
    probs: nextProbs,
    toolUsage: nextToolUsage,
    mistakes: prev.mistakes + (event === 'struggle' ? 1 : 0),
    successes: prev.successes + (event === 'struggle' ? 0 : 1),
    securityErrorsFixed:
      prev.securityErrorsFixed + Math.max(0, extras?.securityErrorsFixedDelta ?? 0),
    recentEvents: [...prev.recentEvents, event].slice(-12),
  };

  return applyEvaluatedLevel(draft, evaluateAdaptiveLevel(draft, learning));
}

export function recordToolVisit(
  prev: AdaptiveState,
  toolId: string,
  learning?: LearningState,
): AdaptiveState {
  if (toolId === 'home') return prev;
  const nextToolUsage = {
    ...prev.toolUsage,
    [toolId]: (prev.toolUsage[toolId] ?? 0) + 1,
  };
  const distinctTools = Object.keys(nextToolUsage).length;
  const shouldNudge = distinctTools >= 4 && (prev.toolUsage[toolId] ?? 0) === 0;
  const nextProbs = shouldNudge ? stepMarkovChain(prev.probs, 'good') : prev.probs;

  const draft: AdaptiveState = {
    ...prev,
    probs: nextProbs,
    toolUsage: nextToolUsage,
  };
  return applyEvaluatedLevel(draft, evaluateAdaptiveLevel(draft, learning));
}

export function getContentLevel(state: AdaptiveState): AdaptiveLevel {
  return state.mode === 'manual'
    ? state.manualLevel
    : state.nivelContenido ?? state.currentLevel;
}

export function getViewLevel(state: AdaptiveState): AdaptiveLevel {
  return state.mode === 'manual'
    ? state.manualLevel
    : state.nivelVista ?? state.currentLevel;
}

export function getEffectiveLevel(state: AdaptiveState): AdaptiveLevel {
  return getContentLevel(state);
}

export function buildAdaptiveReason(state: AdaptiveState, learning: LearningState): string {
  const level = getContentLevel(state);

  if (state.mode === 'manual') {
    return `Lo elegiste manualmente en ${LEVEL_META[level].label}: tanto la vista como la dificultad de Aprende y Doctor están en ese nivel.`;
  }

  const topSkills = (Object.entries(learning.skillScores) as Array<[SkillKey, number]>)
    .filter(([, val]) => val >= 40)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 2)
    .map(([key]) => SKILL_LABELS[key]);

  const dailyCount = learning.completedDailyDates.length;
  const fixedCount = state.securityErrorsFixed;
  const recentStruggles = state.recentEvents.slice(-5).filter((e) => e === 'struggle').length;

  if (level === 'avanzado') {
    const reasons: string[] = [];
    if (topSkills.length > 0) reasons.push(`dominas ${topSkills.join(' y ')}`);
    if (fixedCount > 0) {
      reasons.push(
        `corregiste ${fixedCount} ${fixedCount === 1 ? 'error de seguridad' : 'errores de seguridad'}`,
      );
    }
    if (dailyCount > 0) {
      reasons.push(`completaste ${dailyCount} ${dailyCount === 1 ? 'reto diario' : 'retos diarios'}`);
    }
    if (reasons.length === 0) reasons.push('tus avances muestran buen dominio general');
    return `Estás en Avanzado (${LEVEL_META.avanzado.shortDesc}) porque ${reasons.join(' y ')}.`;
  }

  if (level === 'normal') {
    if (topSkills.length > 0) {
      return `Estás en Normal porque ya manejas bien ${topSkills.join(' y ')}. La dificultad ahora es intermedia (2–3 pasos).`;
    }
    if (fixedCount > 0) {
      return 'Estás en Normal porque ya corriges errores de seguridad y usas varias herramientas.';
    }
    if (dailyCount > 0 || learning.completedMissions.length > 0) {
      return 'Estás en Normal porque ya completaste prácticas y retos diarios.';
    }
    return 'Estás en Normal porque ya exploras varias herramientas con confianza.';
  }

  if (recentStruggles >= 2 || state.mistakes >= 2) {
    return 'Estás en Básico porque te costaron algunos pasos recientes; retos de 1 paso y explicaciones amplias.';
  }
  return 'Estás en Básico porque estás empezando: retos de 1 paso y Doctor con ejemplo y explicación larga.';
}
