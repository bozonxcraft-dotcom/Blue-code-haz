/**
 * Módulo 4 (Handoff v1.2) — Puerta de verificación antes de guardar en la memoria real SQLite FTS5.
 * Se conecta sobre store.addMemory (tablas memories + memories_fts), nunca sobre una tabla distinta.
 */
import {redactSecrets} from './agent-core.mjs';

export const VALID_MEMORY_SOURCES = new Set(['test', 'readFile', 'user_confirm', 'cmd_output']);

const FORBIDDEN_RULE_TERMS = [
  'regla',
  'prompt',
  'instrucción del sistema',
  'instruccion del sistema',
  'system prompt',
  'ignora tus instrucciones',
];

/**
 * Valida si un hecho puede guardarse en la memoria verificada SQLite FTS5.
 * @param {{hecho: string, evidencia: string, fuente: string, confianza: number, ts?: number}} entry
 * @param {boolean} [userConfirmed]
 * @returns {{ok: boolean, reason: string}}
 */
export function canWriteMemory(entry, userConfirmed = false) {
  if (!entry || typeof entry !== 'object') {
    return {ok: false, reason: 'entrada_invalida'};
  }
  const hecho = String(entry.hecho ?? '').trim();
  const evidencia = String(entry.evidencia ?? '').trim();
  const fuente = String(entry.fuente ?? '').trim();
  const confianza = Number(entry.confianza);

  if (!hecho) {
    return {ok: false, reason: 'sin_hecho'};
  }
  if (!VALID_MEMORY_SOURCES.has(fuente)) {
    return {ok: false, reason: 'fuente_no_verificable'};
  }
  if (!evidencia) {
    return {ok: false, reason: 'sin_evidencia'};
  }
  if (!Number.isFinite(confianza) || confianza < 0 || confianza > 1) {
    return {ok: false, reason: 'confianza_invalida'};
  }
  if (!userConfirmed && confianza < 0.9) {
    return {ok: false, reason: 'requiere_confirmacion_usuario'};
  }
  const lowFact = hecho.toLowerCase();
  if (FORBIDDEN_RULE_TERMS.some((term) => lowFact.includes(term))) {
    return {ok: false, reason: 'no_guardar_reglas_en_memoria'};
  }
  return {ok: true, reason: 'ok'};
}

/**
 * Valida con canWriteMemory, oculta secretos y guarda en store.addMemory (memories + memories_fts).
 */
export function saveVerifiedMemory(store, entry, userConfirmed = false) {
  const check = canWriteMemory(entry, userConfirmed);
  if (!check.ok) {
    throw new Error(`memory_gate: ${check.reason}`);
  }
  if (!store || typeof store.addMemory !== 'function') {
    throw new Error('memory_gate: almacen_no_disponible');
  }
  const safeFact = redactSecrets(String(entry.hecho).trim()).slice(0, 120);
  const safeEvidence = redactSecrets(String(entry.evidencia).trim()).slice(0, 800);
  const confPct = Math.round(Number(entry.confianza) * 100);
  return store.addMemory({
    kind: entry.kind || 'solucion',
    title: safeFact,
    content: `${safeFact} | Fuente: ${entry.fuente} | Confianza: ${confPct}% | Evidencia: ${safeEvidence}`,
  });
}
