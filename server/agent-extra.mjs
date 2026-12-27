/**
 * Mejoras seleccionadas para el agente local de Blue Codet:
 * 1. Diario atómico de cambios (beginApply / commitApply / rollbackApply) con recuperación al arrancar
 *    y conservación de la copia para el botón manual «Deshacer cambio».
 * 2. Helper reutilizable de restauración manual confinado a data/backups/.
 * 3. sanitizeStockQuote para filtrar cotizaciones de la Bolsa antes de pasarlas al modelo.
 */
import {randomUUID} from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import {isProtected, isProtectedRealpath} from './agent-safety.mjs';

const journalPath = (root) => path.join(path.resolve(root), 'data', 'apply-journal.json');
const backupsRoot = (root) => path.join(path.resolve(root), 'data', 'backups');

/** Valida que una ruta relativa pertenezca al proyecto, no sea protegida ni enlace simbólico peligroso */
function assertSafeRelTarget(root, relFile) {
  const rootResolved = path.resolve(root);
  const raw = String(relFile ?? '').trim();
  if (!raw || isProtected(raw)) {
    throw new Error(`Archivo protegido o inválido en el diario: "${relFile}".`);
  }
  const abs = path.resolve(rootResolved, raw);
  if (abs !== rootResolved && !abs.startsWith(rootResolved + path.sep)) {
    throw new Error('Ruta fuera de la carpeta del proyecto.');
  }
  if (isProtectedRealpath(rootResolved, abs)) {
    throw new Error(`Enlace o ruta protegida detectada: "${relFile}".`);
  }
  return abs;
}

/**
 * Llamar ANTES de escribir.
 * files: rutas relativas ya validadas (se re-validan aquí contra rutas protegidas y enlaces simbólicos).
 * Devuelve { id, dir, entries } para conservar la referencia en proposal.backup_ref.
 */
export function beginApply(root, files) {
  const rootResolved = path.resolve(root);
  const journal = journalPath(rootResolved);
  if (fs.existsSync(journal)) {
    throw new Error('Hay un cambio pendiente de recuperar');
  }
  const list = Array.isArray(files) ? files : [];
  const validated = list.map((file) => ({
    rel: path.posix.normalize(String(file).trim().replaceAll('\\', '/')),
    target: assertSafeRelTarget(rootResolved, file),
  }));

  const id = randomUUID();
  const dir = path.join(backupsRoot(rootResolved), id);
  fs.mkdirSync(dir, {recursive: true});

  const entries = validated.map((item, i) => {
    const existed = fs.existsSync(item.target);
    const backup = path.join(dir, String(i)); // nombre único sin colisiones (a/i.ts, b/i.ts)
    if (existed) fs.copyFileSync(item.target, backup);
    return {file: item.rel, target: item.target, backup, existed};
  });

  fs.mkdirSync(path.dirname(journal), {recursive: true});
  fs.writeFileSync(`${journal}.tmp`, JSON.stringify(entries), 'utf8');
  fs.renameSync(`${journal}.tmp`, journal);

  return {id, dir, entries};
}

/** Confirma un cambio verificado eliminando solo el diario; conserva data/backups/<id>/ para Deshacer manual */
export function commitApply(root, expectedBackupId) {
  const journal = journalPath(root);
  if (!fs.existsSync(journal)) return;
  if (expectedBackupId) {
    try {
      const entries = JSON.parse(fs.readFileSync(journal, 'utf8'));
      const prefix = path.join(backupsRoot(root), path.basename(String(expectedBackupId))) + path.sep;
      const matches = Array.isArray(entries) && entries.some((e) => String(e.backup || '').startsWith(prefix));
      if (!matches) return;
    } catch {
      return;
    }
  }
  fs.rmSync(journal, {force: true});
}

/**
 * Llamar si las comprobaciones fallan y también al arrancar el servidor.
 * Re-valida rutas protegidas/enlaces simbólicos y que cada respaldo viva dentro de data/backups/.
 * Si una restauración falla, lanza error y el diario se conserva para no perder el estado.
 */
export function rollbackApply(root) {
  const rootResolved = path.resolve(root);
  const journal = journalPath(rootResolved);
  if (!fs.existsSync(journal)) return 0;

  const entries = JSON.parse(fs.readFileSync(journal, 'utf8'));
  if (!Array.isArray(entries)) {
    throw new Error('El diario de cambios tiene formato inválido.');
  }

  const allowedBackups = backupsRoot(rootResolved);
  for (const e of entries) {
    const relFromRoot = e.file ? String(e.file) : path.relative(rootResolved, String(e.target || ''));
    const safeTarget = assertSafeRelTarget(rootResolved, relFromRoot);

    if (e.existed) {
      const safeBackup = path.resolve(String(e.backup || ''));
      if (!safeBackup.startsWith(allowedBackups + path.sep) || !fs.existsSync(safeBackup)) {
        throw new Error(`Respaldo ausente o fuera de data/backups: ${safeBackup}`);
      }
      fs.copyFileSync(safeBackup, safeTarget);
    } else {
      fs.rmSync(safeTarget, {force: true});
    }
  }

  fs.rmSync(journal);
  return entries.length;
}

/** Restaura manualmente un único archivo desde su copia guardada en data/backups/<backupId>/<index> */
export function restoreJournalBackup({root, relPath, backupId, index = 0, existedBefore}) {
  const rootResolved = path.resolve(root);
  const safeTarget = assertSafeRelTarget(rootResolved, relPath);
  if (!existedBefore) {
    fs.rmSync(safeTarget, {force: true});
    return;
  }
  const safeId = path.basename(String(backupId || ''));
  const safeIdx = String(Math.max(0, Number(index) || 0));
  if (!/^[a-f0-9-]{8,64}$/i.test(safeId)) {
    throw new Error('Referencia de respaldo inválida.');
  }
  const allowedBackups = backupsRoot(rootResolved);
  const backupFile = path.resolve(allowedBackups, safeId, safeIdx);
  if (!backupFile.startsWith(allowedBackups + path.sep) || !fs.existsSync(backupFile)) {
    throw new Error('No se encontró el archivo de respaldo.');
  }
  fs.copyFileSync(backupFile, safeTarget);
}

/** Solo datos cortos y validados de la Bolsa llegan al modelo (barrera lista para cuando se conecte Bolsa -> Agente) */
export function sanitizeStockQuote(raw) {
  const {symbol, price, currency} = raw ?? {};
  if (typeof symbol !== 'string' || !/^[A-Z0-9.\-^=]{1,12}$/i.test(symbol)) return null;
  if (typeof price !== 'number' || !Number.isFinite(price)) return null;
  if (typeof currency !== 'string' || !/^[A-Za-z]{3}$/.test(currency)) return null;
  return {symbol, price, currency};
}
