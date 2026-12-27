/**
 * Módulo 2 (Handoff v1.2) — Tope duro de 5 intentos socráticos por tarea/sesión (TTL 10 min).
 * Nunca se cuenta dentro del LLM.
 */

export const MAX_SOCRATIC_ATTEMPTS = 5;
export const SESSION_TTL_SEC = 600;

export class SocraticBudget {
  constructor({maxAttempts = MAX_SOCRATIC_ATTEMPTS, ttlSec = SESSION_TTL_SEC, nowFn = () => Date.now() / 1000} = {}) {
    this.maxAttempts = maxAttempts;
    this.ttlSec = ttlSec;
    this.nowFn = nowFn;
    this.used = 0;
    this.startedAt = this.nowFn();
  }

  _expired() {
    return this.nowFn() - this.startedAt > this.ttlSec;
  }

  resetIfStale() {
    if (this._expired()) {
      this.used = 0;
      this.startedAt = this.nowFn();
    }
  }

  reset() {
    this.used = 0;
    this.startedAt = this.nowFn();
  }

  canAsk() {
    this.resetIfStale();
    return this.used < this.maxAttempts;
  }

  consume() {
    if (!this.canAsk()) return false;
    this.used += 1;
    return true;
  }

  remaining() {
    this.resetIfStale();
    return Math.max(0, this.maxAttempts - this.used);
  }

  fallbackPrompt() {
    return (
      `BUDGET AGOTADO (${this.maxAttempts}/${this.maxAttempts}). NO PREGUNTES. ` +
      "Actúa con el default más razonable y declara el supuesto en 1 línea: 'Asumo X, corrijo si aplica'."
    );
  }

  snapshot() {
    this.resetIfStale();
    return {
      used: this.used,
      max: this.maxAttempts,
      remaining: this.remaining(),
      exhausted: this.used >= this.maxAttempts,
      ttlSec: this.ttlSec,
    };
  }
}
