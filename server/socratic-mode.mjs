/**
 * Módulo 1 (Handoff v1.2) — Detector determinista de modo socrático para Blogguer últimax.
 * Corre fuera del LLM (modelos 3B no autoclasifican de forma fiable).
 */

export const NIVEL0_PREFIX = Object.freeze([
  'busca',
  'buscar',
  'grep',
  'muestra',
  'lee',
  'leer',
  'formatea',
  'formatear',
  'minifica',
  'convierte',
  'dame',
  'lista',
  'abre',
  'abrir',
  'corre',
  'ejecuta',
  'usa',
  'usar',
  'llama',
  'llamar',
]);

export const APRENDER_HINTS = Object.freeze([
  'aprende',
  'aprender',
  'guarda',
  'recuerda',
  'enséñame',
  'ensename',
  'memoriza',
]);

/**
 * Decide si se inyecta el bloque socrático/lógico en esta vuelta.
 * @param {string} userMsg
 * @param {boolean} [lastToolError]
 * @returns {{socratic: boolean, reason: 'tool_error'|'nivel0_cmd'|'aprender'|'short_cmd'|'ambiguous'}}
 */
export function needsSocratic(userMsg, lastToolError = false) {
  if (lastToolError) {
    return {socratic: true, reason: 'tool_error'};
  }
  const raw = String(userMsg ?? '');
  const low = raw.toLowerCase().trim();
  if (!low) {
    return {socratic: false, reason: 'short_cmd'};
  }
  const firstWord = low.split(/\s+/)[0] || '';
  if (NIVEL0_PREFIX.includes(firstWord)) {
    return {socratic: false, reason: 'nivel0_cmd'};
  }
  if (APRENDER_HINTS.some((hint) => low.includes(hint))) {
    return {socratic: true, reason: 'aprender'};
  }
  const wordCount = low.split(/\s+/).filter(Boolean).length;
  if (!raw.includes('?') && wordCount <= 4) {
    return {socratic: false, reason: 'short_cmd'};
  }
  return {socratic: true, reason: 'ambiguous'};
}

/** Detecta si la salida del modelo hace una pregunta (ignora llamadas JSON a herramientas). */
export function looksLikeQuestion(replyText) {
  const trimmed = String(replyText ?? '').trim();
  if (!trimmed) return false;
  if (trimmed.startsWith('{') && trimmed.endsWith('}')) return false;
  return trimmed.includes('?') || trimmed.includes('¿');
}
