#!/usr/bin/env node
/**
 * Herramienta independiente para tu PC (NO forma parte de la app web).
 * Organiza, verifica (SHA-256) y guarda copias locales JSON exportadas desde Blue Codet
 * sin requerir claves privadas ni `clave.json` dentro del repositorio.
 *
 * Uso en tu PC (Node.js 22+):
 *   node tools/respaldo/respaldo.mjs <archivo-exportado.json> [carpeta-destino]
 *   node tools/respaldo/respaldo.mjs --check <copia-respaldo.json>
 */

import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';

const SECRET_RE = /(private_key|BEGIN PRIVATE KEY|AIza[0-9A-Za-z_-]{30,}|ya29\.[0-9A-Za-z._-]+|Bearer\s+[A-Za-z0-9._-]{20,})/i;

function sha256(content) {
  return crypto.createHash('sha256').update(content, 'utf8').digest('hex');
}

function fail(msg) {
  console.error(`ERROR: ${msg}`);
  process.exit(1);
}

function readAndValidateJson(filePath) {
  const abs = path.resolve(filePath);
  if (!fs.existsSync(abs)) fail(`No se encontró el archivo: ${abs}`);
  const stat = fs.statSync(abs);
  if (!stat.isFile()) fail(`La ruta no es un archivo: ${abs}`);
  const raw = fs.readFileSync(abs, 'utf8');
  if (SECRET_RE.test(raw)) {
    fail('Se detectaron posibles credenciales o claves privadas dentro del JSON. Respaldo cancelado por seguridad.');
  }
  let parsed;
  try {
    parsed = JSON.parse(raw);
  } catch {
    fail('El archivo no contiene JSON válido.');
  }
  return {abs, raw, parsed};
}

function atomicWrite(targetPath, content) {
  const tmpPath = `${targetPath}.tmp-${process.pid}`;
  fs.writeFileSync(tmpPath, content, {encoding: 'utf8', mode: 0o600});
  fs.renameSync(tmpPath, targetPath);
}

const args = process.argv.slice(2);
if (args.length === 0 || args.includes('--help') || args.includes('-h')) {
  console.log('Uso:');
  console.log('  node tools/respaldo/respaldo.mjs <archivo-exportado.json> [carpeta-destino]');
  console.log('  node tools/respaldo/respaldo.mjs --check <copia-respaldo.json>');
  process.exit(0);
}

if (args[0] === '--check') {
  const target = args[1];
  if (!target) fail('Indica la ruta de la copia JSON a verificar.');
  const {abs, raw} = readAndValidateJson(target);
  const hashFile = `${abs}.sha256`;
  const actual = sha256(raw);
  if (fs.existsSync(hashFile)) {
    const expected = fs.readFileSync(hashFile, 'utf8').trim().split(/\s+/)[0];
    if (expected !== actual) {
      fail(`El hash SHA-256 NO coincide.\n  Esperado: ${expected}\n  Actual:   ${actual}`);
    }
    console.log(`OK: integridad verificada (SHA-256 ${actual.slice(0, 16)}…).`);
  } else {
    console.log(`OK: JSON válido sin secretos detectados. SHA-256: ${actual}`);
  }
  process.exit(0);
}

const sourceArg = args[0];
const outDir = path.resolve(args[1] ?? path.join(process.cwd(), '.blue-codet-backups'));
const {raw, parsed} = readAndValidateJson(sourceArg);

// Bloqueo preventivo: nunca permitir guardar dentro de public/, src/ ni dist/
const relOut = path.relative(process.cwd(), outDir).replace(/\\/g, '/');
if (/^(public|src|dist)(\/|$)/.test(relOut)) {
  fail(`Por seguridad no se guardan respaldos dentro de "${relOut}". Usa una carpeta fuera de la app web.`);
}

fs.mkdirSync(outDir, {recursive: true, mode: 0o700});
const stamp = new Date().toISOString().replace(/[:.]/g, '-');
const normalized = `${JSON.stringify(parsed, null, 2)}\n`;
const digest = sha256(normalized);
const destFile = path.join(outDir, `blue-codet-copia-${stamp}.json`);
const hashFile = `${destFile}.sha256`;

// Si el archivo tiene clave de conteo o es arreglo, mostrar resumen seguro
const count = Array.isArray(parsed)
  ? parsed.length
  : parsed && typeof parsed === 'object'
    ? Object.keys(parsed).length
    : 1;

atomicWrite(destFile, normalized);
atomicWrite(hashFile, `${digest}  ${path.basename(destFile)}\n`);

console.log(`Copia guardada con permisos privados (0600): ${destFile}`);
console.log(`Elementos/claves principales: ${count}`);
console.log(`SHA-256: ${digest}`);
console.log(`Peso: ${Buffer.byteLength(raw, 'utf8')} bytes`);
