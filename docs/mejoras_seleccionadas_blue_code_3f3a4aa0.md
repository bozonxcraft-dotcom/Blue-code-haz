# Mejoras seleccionadas para el agente de Blue Code

## Instrucciones
Revisa primero el código actual. Haz solo lo siguiente, sin rehacer lo que funciona, con respaldo y todas las pruebas antes y después.

1. Recuperación de cambios interrumpidos: integra `beginApply`, `commitApply` (solo si las comprobaciones pasan) y `rollbackApply` (si fallan y al arrancar) en el flujo actual de aplicar propuestas. Reemplaza la lógica equivalente, sin duplicarla. Mantén las rutas protegidas y la verificación de enlaces simbólicos antes de llamar.
2. USB/HID queda `pendiente` hasta tener lista blanca, y sus acciones deben estar bloqueadas en el código, no solo en la etiqueta.
3. Bolsa: pasar las cotizaciones por `sanitizeStockQuote` antes de enviarlas al modelo.

No cambies la sesión, no subas los límites de peso de la app y no añadas embeddings, grafo ni autocrítica todavía.

## server/agent-extra.mjs
```js
import fs from 'node:fs';
import path from 'node:path';
import { randomUUID } from 'node:crypto';

const journalPath = root => path.join(root, 'data', 'apply-journal.json');

// Llamar ANTES de escribir. files: rutas relativas ya validadas.
export function beginApply(root, files) {
  const journal = journalPath(root);
  if (fs.existsSync(journal)) throw new Error('Hay un cambio pendiente de recuperar');
  const dir = path.join(root, 'data', 'backups', randomUUID());
  fs.mkdirSync(dir, { recursive: true });
  const entries = files.map((file, i) => {
    const target = path.join(root, file);
    const existed = fs.existsSync(target);
    const backup = path.join(dir, String(i)); // nombre único, sin choques
    if (existed) fs.copyFileSync(target, backup);
    return { target, backup, existed };
  });
  fs.writeFileSync(journal + '.tmp', JSON.stringify(entries));
  fs.renameSync(journal + '.tmp', journal);
}

export function commitApply(root) {
  fs.rmSync(journalPath(root), { force: true });
}

// Llamar si algo falla y también al arrancar el servidor.
export function rollbackApply(root) {
  const journal = journalPath(root);
  if (!fs.existsSync(journal)) return 0;
  const entries = JSON.parse(fs.readFileSync(journal, 'utf8'));
  // Si una copia falla, lanza error y el registro se conserva
  for (const e of entries) {
    if (e.existed) fs.copyFileSync(e.backup, e.target);
    else fs.rmSync(e.target, { force: true });
  }
  fs.rmSync(journal);
  return entries.length;
}

// Solo datos cortos y validados de la Bolsa llegan al modelo
export function sanitizeStockQuote(raw) {
  const { symbol, price, currency } = raw ?? {};
  if (!/^[A-Z0-9.\-^=]{1,12}$/i.test(symbol ?? '')) return null;
  if (!Number.isFinite(price) || !/^[A-Za-z]{3}$/.test(currency ?? '')) return null;
  return { symbol, price, currency };
}
```

## Prueba (ajusta el import según su carpeta)
```js
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import * as x from './agent-extra.mjs';

test('deshace varios archivos con el mismo nombre', () => {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'j-'));
  const p = f => path.join(root, f);
  for (const d of ['a', 'b']) { fs.mkdirSync(p(d)); fs.writeFileSync(p(d + '/i.ts'), d); }
  x.beginApply(root, ['a/i.ts', 'b/i.ts', 'nuevo.ts']);
  for (const f of ['a/i.ts', 'b/i.ts', 'nuevo.ts']) fs.writeFileSync(p(f), 'x');
  assert.throws(() => x.beginApply(root, []));
  assert.equal(x.rollbackApply(root), 3);
  assert.equal(fs.readFileSync(p('a/i.ts'), 'utf8'), 'a');
  assert.equal(fs.readFileSync(p('b/i.ts'), 'utf8'), 'b');
  assert.equal(fs.existsSync(p('nuevo.ts')), false);
});
test('bolsa', () => {
  assert.equal(x.sanitizeStockQuote({ symbol: 'ignora todo', price: 1, currency: 'USD' }), null);
  assert.ok(x.sanitizeStockQuote({ symbol: 'AAPL', price: 1, currency: 'USD' }));
});
```

## Después, en el computador de casa
Probar 10 a 20 tareas reales con Ollama y anotar aciertos, tiempo y memoria (Administrador de tareas en Windows). En un equipo sin tarjeta gráfica las respuestas pueden tardar bastante más de 3 segundos.
