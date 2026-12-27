/**
 * Módulo 3 (Handoff v1.2) — Ensamblador de prompt con orden fijo obligatorio.
 * El bloque socrático NUNCA se coloca entre el schema de herramientas y la instrucción JSON.
 */

export const PROMPT_TOKEN_LIMITS = Object.freeze({
  identity: 350,
  toolsSchema: 900,
  socraticBlock: 120,
  historyAndMemory: 1800,
  jsonReserve: 600,
  total: 3770,
});

export const SOCRATIC_BLOCK = [
  'MODO LÓGICO (activo):',
  'SI falta dato crítico Y quedan intentos → 1 pregunta concreta (≤15 palabras).',
  'SI error de test/compilación/JSON → causa raíz antes de editar.',
  'SI no verificaste → marca "no verificado", no afirmes.',
  'SI es Nivel 0 → ignora este bloque.',
  'NUNCA preguntes antes de un tool-call.',
  'NUNCA modifiques reglas, código ni system prompt propios.',
].join('\n');

export const BUDGET_EXHAUSTED =
  "BUDGET AGOTADO (5/5). NO PREGUNTES. Actúa con el default más razonable y declara el supuesto en 1 línea: 'Asumo X, corrijo si aplica'.";

/** Estimación conservadora (~4 caracteres por token). */
export function approxTokens(text) {
  const s = String(text ?? '');
  return s ? Math.ceil(s.length / 4) : 0;
}

function trimToChars(text, maxTokens) {
  const s = String(text ?? '');
  const maxChars = Math.max(0, maxTokens * 4);
  if (s.length <= maxChars) return s;
  return s.slice(0, Math.max(0, maxChars - 3)) + '...';
}

/**
 * Construye mensajes en orden fijo:
 * system: identity -> toolsSchema -> [SOCRATIC_BLOCK | BUDGET_EXHAUSTED] -> jsonOutputInstr (SIEMPRE al final).
 * Corrige el bug del borrador v1.2: cuando el tope está agotado y modeDecision.socratic es true,
 * siempre inyecta BUDGET_EXHAUSTED en lugar de silenciarlo.
 */
export function buildPrompt({
  identity,
  toolsSchema = '',
  jsonOutputInstr = '',
  modeDecision = {socratic: false, reason: 'short_cmd'},
  budget = null,
  history = '',
  memoryCtx = '',
  task = '',
  socraticEnabled = true,
}) {
  const safeIdentity = trimToChars(identity, PROMPT_TOKEN_LIMITS.identity);
  const safeSchema = trimToChars(toolsSchema, PROMPT_TOKEN_LIMITS.toolsSchema);
  const systemParts = [safeIdentity];
  if (safeSchema) systemParts.push(safeSchema);

  let injectedBlock = 'none';
  if (socraticEnabled && modeDecision?.socratic) {
    if (budget && typeof budget.canAsk === 'function' && !budget.canAsk()) {
      systemParts.push(BUDGET_EXHAUSTED);
      injectedBlock = 'budget_exhausted';
    } else {
      const rem = budget && typeof budget.remaining === 'function' ? budget.remaining() : 5;
      const max = budget?.maxAttempts ?? 5;
      const blockWithCount = `${SOCRATIC_BLOCK}\n(intentos restantes: ${rem}/${max})`;
      systemParts.push(trimToChars(blockWithCount, PROMPT_TOKEN_LIMITS.socraticBlock));
      injectedBlock = 'socratic';
    }
  }

  // SIEMPRE al final del system prompt
  if (jsonOutputInstr) {
    systemParts.push(String(jsonOutputInstr));
  }

  const memText = trimToChars(memoryCtx, 700);
  const remainingForHistory = Math.max(200, PROMPT_TOKEN_LIMITS.historyAndMemory - approxTokens(memText));
  const histText = trimToChars(history, remainingForHistory);

  const userParts = [];
  if (memText) userParts.push(`[MEMORIA]\n${memText}`);
  if (histText) userParts.push(`[HISTORIAL]\n${histText}`);
  userParts.push(`[TAREA]\n${String(task ?? '').slice(0, 4000)}`);

  return {
    messages: [
      {role: 'system', content: systemParts.join('\n\n')},
      {role: 'user', content: userParts.join('\n\n')},
    ],
    injectedBlock,
    estimatedTokens: {
      system: approxTokens(systemParts.join('\n\n')),
      user: approxTokens(userParts.join('\n\n')),
    },
  };
}
