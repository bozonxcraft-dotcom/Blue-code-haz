# Código base de seguridad y búsqueda para el agente de Blue Code

## Instrucciones
Integra este código sin rehacer lo que ya funciona. Primero revisa el proyecto: si ya existe una función equivalente, mejórala en vez de duplicarla. Respalda antes, adapta rutas y nombres, conecta cada función al servidor y ejecuta las pruebas. Son módulos base: por sí solos no cambian la app. El agente sigue en modo dormido fuera del computador de casa.

Si `tests/` es la carpeta de pruebas del proyecto, mueve allí la prueba y ajusta el import.

## agent-safety.mjs
```js
import path from 'node:path';
import crypto from 'node:crypto';
import { spawn } from 'node:child_process';

// Búsqueda FTS5: palabras entre comillas y por prefijo
export function ftsQuery(text) {
  const words = String(text).match(/[\p{L}\p{M}\p{N}]+/gu) ?? [];
  return words.slice(0, 12).map(w => {
    const stem = w.length > 5 ? w.replace(/(es|s)$/i, '') : w;
    return `"${stem}"*`;
  }).join(' OR ');
}

// Rutas que solo admiten propuestas. No resuelve enlaces simbólicos:
// comprobar además con fs.realpath antes de escribir.
const PROTECTED = [
  /^agent-[\w-]+\.mjs$/, /^(.*\/)?agentregistry\.ts$/, /^tests(\/|$)/,
  /^(.*\/)?\.env/, /^\.git(\/|$)/, /^data(\/|$)/,
  /^(package(-lock)?\.json|yarn\.lock|pnpm-lock\.yaml)$/
];
export function isProtected(file) {
  const p = path.posix.normalize(String(file).replaceAll('\\', '/')).toLowerCase();
  if (p === '.' || p.startsWith('..') || p.startsWith('/') || p.includes(':')) return true;
  return PROTECTED.some(r => r.test(p));
}

// Bloqueo de login: 5 fallos = 5 minutos
const fails = new Map();
export function loginBlocked(ip, now = Date.now()) {
  return (fails.get(ip)?.until ?? 0) > now;
}
export function loginResult(ip, ok, now = Date.now()) {
  if (ok) return void fails.delete(ip);
  const f = fails.get(ip) ?? { count: 0, until: 0 };
  if (++f.count >= 5) { f.until = now + 5 * 60_000; f.count = 0; }
  fails.set(ip, f);
}

// Sesión: caduca a los 15 minutos sin uso
const sessions = new Map();
const IDLE = 15 * 60_000;
export function createSession(now = Date.now()) {
  const token = crypto.randomBytes(32).toString('hex');
  sessions.set(token, now + IDLE);
  return token;
}
export function checkSession(token, now = Date.now()) {
  if (!((sessions.get(token) ?? 0) > now)) { sessions.delete(token); return false; }
  sessions.set(token, now + IDLE);
  return true;
}

export const confidence = (success, uses) => (success + 1) / (uses + 2);

// Combina dos listas ordenadas de ids (Reciprocal Rank Fusion)
export function rrf(a, b, top = 5, k = 60) {
  const s = new Map();
  for (const list of [a, b])
    list.forEach((id, i) => s.set(id, (s.get(id) ?? 0) + 1 / (k + i + 1)));
  return [...s].sort((x, y) => y[1] - x[1]).slice(0, top).map(x => x[0]);
}

// Ejecuta un script de Node con límites. NO es un sandbox ni corta la red.
export function runNode(args, { cwd, ms = 30_000 } = {}) {
  return new Promise(resolve => {
    const env = { PATH: process.env.PATH, SystemRoot: process.env.SystemRoot };
    const p = spawn(process.execPath, ['--max-old-space-size=512', ...args],
      { cwd, env, timeout: ms, killSignal: 'SIGKILL' });
    let out = '';
    const add = d => { out = (out + d).slice(-20_000); };
    p.stdout.on('data', add);
    p.stderr.on('data', add);
    p.on('error', e => resolve({ code: -1, out: e.message }));
    p.on('close', code => resolve({ code: code ?? -1, out }));
  });
}
```

## agent-safety.test.mjs
```js
import test from 'node:test';
import assert from 'node:assert/strict';
import * as s from './agent-safety.mjs';

test('búsqueda', () => assert.equal(s.ftsQuery('errores "x'), '"error"* OR "x"*'));
test('rutas', () => {
  for (const p of ['data', 'src/../.env', '..\\x', 'Agent-Core.mjs', 'package.json', 'C:\\a'])
    assert.equal(s.isProtected(p), true, p);
  assert.equal(s.isProtected('src/App.tsx'), false);
});
test('login', () => {
  for (let i = 0; i < 5; i++) s.loginResult('a', false, 0);
  assert.equal(s.loginBlocked('a', 1), true);
  assert.equal(s.loginBlocked('a', 300_001), false);
});
test('sesión', () => {
  const t = s.createSession(0);
  assert.equal(s.checkSession(t, 800_000), true);
  assert.equal(s.checkSession(t, 1_600_000), true);
  assert.equal(s.checkSession(t, 3_000_000), false);
});
test('ranking y confianza', () => {
  assert.equal(s.rrf([1, 2], [2, 3])[0], 2);
  assert.equal(s.confidence(0, 0), 0.5);
});
test('límite de tiempo', async () => {
  const r = await s.runNode(['-e', 'setInterval(()=>{},99)'], { ms: 500 });
  assert.notEqual(r.code, 0);
});
```

## Comprobar
`node --test`
