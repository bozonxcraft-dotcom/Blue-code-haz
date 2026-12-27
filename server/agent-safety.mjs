/**
 * Módulo base de seguridad, búsqueda y ejecución acotada para el agente local.
 * - Búsqueda FTS5 en español con palabras escapadas y prefijo (sin recortar terminaciones con regex).
 * - Protección de rutas sensibles/críticas (solo admiten propuestas; validar también con fs.realpath).
 * - Bloqueo tras 5 fallos de inicio de sesión (5 minutos) y sesión deslizante de 15 minutos.
 * - Confianza (éxitos + 1) / (usos + 2), Reciprocal Rank Fusion (RRF) y runNode con límites.
 *
 * Aviso: runNode() NO es un sandbox ni corta la red; solo acota tiempo, memoria y variables de entorno.
 */
import {spawn} from 'node:child_process';
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';

/** Búsqueda FTS5: escapa el texto del usuario y consulta por prefijo (sin borrar terminaciones) */
export function ftsQuery(text) {
  const words = String(text ?? '').match(/[\p{L}\p{M}\p{N}]+/gu) ?? [];
  return words
    .filter((w) => w.length >= 2 || /\d/.test(w))
    .slice(0, 12)
    .map((w) => `"${w.replaceAll('"', '')}"*`)
    .join(' OR ');
}

// Rutas críticas que solo admiten propuestas (nunca escritura directa automática)
const PROTECTED_PATTERNS = [
  /^(server\/)?agent-[\w-]+\.mjs$/,
  /^(.*\/)?agentregistry\.ts$/,
  /^tests(\/|$)/,
  /^scripts\/test-[\w.-]+$/,
  /^(.*\/)?\.env/,
  /^\.git(\/|$)/,
  /^data(\/|$)/,
  /^\.blue-codet-backups(\/|$)/,
  /^(package(-lock)?\.json|yarn\.lock|pnpm-lock\.yaml)$/,
];

/** Normaliza y comprueba si una ruta relativa está protegida (solo admite propuestas) */
export function isProtected(file) {
  const raw = String(file ?? '').trim().replaceAll('\\', '/');
  if (!raw || raw.startsWith('/') || /^[a-zA-Z]:/.test(raw)) return true;
  const p = path.posix.normalize(raw).toLowerCase();
  if (p === '.' || p.startsWith('..') || p.startsWith('/') || p.includes(':')) return true;
  return PROTECTED_PATTERNS.some((r) => r.test(p));
}

/** Comprobación adicional con fs.realpath para bloquear enlaces simbólicos hacia rutas protegidas o externas */
export function isProtectedRealpath(projectRoot, absPath) {
  const rootReal = fs.realpathSync(path.resolve(projectRoot));
  let checkTarget = path.resolve(absPath);
  while (!fs.existsSync(checkTarget)) {
    const parent = path.dirname(checkTarget);
    if (parent === checkTarget) break;
    checkTarget = parent;
  }
  const targetReal = fs.realpathSync(checkTarget);
  if (targetReal !== rootReal && !targetReal.startsWith(rootReal + path.sep)) return true;
  const relFromRoot = path.relative(rootReal, targetReal);
  if (!relFromRoot) return false;
  return isProtected(relFromRoot);
}

// Bloqueo de login: 5 fallos consecutivos = 5 minutos de bloqueo por IP
const loginFails = new Map();
const MAX_LOGIN_FAILS = 5;
const LOGIN_LOCK_MS = 5 * 60_000;

export function loginBlocked(ip, now = Date.now()) {
  return (loginFails.get(ip)?.until ?? 0) > now;
}

export function loginResult(ip, ok, now = Date.now()) {
  if (ok) {
    loginFails.delete(ip);
    return;
  }
  const f = loginFails.get(ip) ?? {count: 0, until: 0};
  f.count += 1;
  if (f.count >= MAX_LOGIN_FAILS) {
    f.until = now + LOGIN_LOCK_MS;
    f.count = 0;
  }
  loginFails.set(ip, f);
}

// Sesiones en memoria: caducan tras 15 minutos sin actividad y se renuevan con el uso
const sessions = new Map();
export const SESSION_IDLE_MS = 15 * 60_000;

export function createSession(now = Date.now()) {
  const token = crypto.randomBytes(32).toString('hex');
  sessions.set(token, now + SESSION_IDLE_MS);
  return token;
}

export function checkSession(token, now = Date.now()) {
  if (!token) return false;
  const exp = sessions.get(token) ?? 0;
  if (!(exp > now)) {
    sessions.delete(token);
    return false;
  }
  sessions.set(token, now + SESSION_IDLE_MS);
  return true;
}

export function deleteSession(token) {
  if (token) sessions.delete(token);
}

/** Confianza suavizada de Laplace: (éxitos + 1) / (usos + 2), calculada en la consulta */
export function confidence(success, uses) {
  const safeUses = Math.max(0, Number(uses) || 0);
  const safeSuccess = Math.min(safeUses, Math.max(0, Number(success) || 0));
  return (safeSuccess + 1) / (safeUses + 2);
}

/** Combina dos listas ordenadas de IDs mediante Reciprocal Rank Fusion (para FTS5 + embeddings opcionales) */
export function rrf(listA, listB, top = 5, k = 60) {
  const scores = new Map();
  for (const list of [listA || [], listB || []]) {
    list.forEach((id, i) => {
      scores.set(id, (scores.get(id) ?? 0) + 1 / (k + i + 1));
    });
  }
  return [...scores]
    .sort((x, y) => y[1] - x[1])
    .slice(0, top)
    .map((x) => x[0]);
}

/**
 * Ejecuta un script de Node con límite de tiempo y memoria (512 MB), sin heredar claves del entorno.
 * IMPORTANTE: esto NO es un sandbox ni corta la red. Antes de ejecutar código cambiado el dueño debe aprobar el diff.
 */
export function runNode(args, {cwd, ms = 30_000} = {}) {
  return new Promise((resolve) => {
    const env = {
      PATH: process.env.PATH || '',
      SystemRoot: process.env.SystemRoot || '',
      NODE_ENV: process.env.NODE_ENV || 'production',
    };
    const p = spawn(process.execPath, ['--max-old-space-size=512', ...args], {
      cwd,
      env,
      timeout: ms,
      killSignal: 'SIGKILL',
    });
    let out = '';
    const add = (d) => {
      out = (out + String(d)).slice(-20_000);
    };
    p.stdout.on('data', add);
    p.stderr.on('data', add);
    p.on('error', (e) => resolve({code: -1, out: e.message}));
    p.on('close', (code) => resolve({code: code ?? -1, out}));
  });
}

// Lista blanca de dominios públicos permitidos para internet opcional (apagado por defecto)
export const ALLOWED_WEB_DOMAINS = new Set([
  'developer.mozilla.org',
  'nodejs.org',
  'react.dev',
  'vite.dev',
  'www.typescriptlang.org',
  'es.wikipedia.org',
  'www.w3.org',
]);

/** Verifica que una URL pertenezca a un dominio público permitido (HTTPS, sin IP privadas ni proxies) */
export function isAllowedWebDomain(rawUrl) {
  try {
    const parsed = new URL(rawUrl);
    if (parsed.protocol !== 'https:') return false;
    return ALLOWED_WEB_DOMAINS.has(parsed.hostname.toLowerCase());
  } catch {
    return false;
  }
}
