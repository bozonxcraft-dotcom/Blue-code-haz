/**
 * Núcleo puro del agente local Blue Codet (solo Node.js 22+ en el computador de casa).
 * Cero dependencias npm externas: usa node:sqlite (con FTS5), node:crypto, node:fs y node:path.
 */
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import {DatabaseSync} from 'node:sqlite';
import {confidence, ftsQuery} from './agent-safety.mjs';

export const DEFAULT_AGENT_CONFIG = {
  model: 'nemotron-3-nano:4b',
  codeModel: '',
  maxLoopSteps: 5,
  enabled: true,
  permissionLevel: 1, // 1=Observar, 2=Proponer, 3=Aplicar
  contextTokens: 4096,
  internetEnabled: false,
  idleMinutes: 5,
  fullRepoMode: false,
  practicePaused: false,
  socraticEnabled: false,
};

const BLOCKED_PATH_PARTS = new Set([
  'node_modules',
  '.git',
  'dist',
  'data',
  '.blue-codet-backups',
  '.aistudio',
]);

/** Oculta posibles contraseñas, claves o tokens antes de guardar en memoria o chat */
export function redactSecrets(input) {
  const text = String(input ?? '');
  return text
    .replace(/\b(AIza[0-9A-Za-z_-]{20,})\b/g, '[CLAVE_OCULTA]')
    .replace(/\b(sk-[0-9A-Za-z_-]{16,})\b/g, '[CLAVE_OCULTA]')
    .replace(/\b(ghp_[0-9A-Za-z]{20,})\b/g, '[CLAVE_OCULTA]')
    .replace(/(Bearer\s+)[A-Za-z0-9._~+/-]{16,}/gi, '$1[TOKEN_OCULTO]')
    .replace(
      /((?:password|passwd|contrase[nñ]a|secret|api[_-]?key|token)\s*[:=]\s*["']?)[^\s"',;]{4,}/gi,
      '$1[DATO_OCULTO]',
    );
}

/** Confina cualquier ruta estrictamente dentro de la carpeta del proyecto */
export function resolveSafeProjectPath(projectRoot, relPath) {
  const root = path.resolve(projectRoot);
  if (typeof relPath !== 'string' || !relPath.trim()) {
    throw new Error('Ruta de archivo inválida.');
  }
  const normalizedInput = relPath.replace(/\\/g, '/').trim();
  if (normalizedInput.startsWith('/') || /^[A-Za-z]:/.test(normalizedInput)) {
    throw new Error('Solo se permiten rutas relativas dentro del proyecto.');
  }
  const resolved = path.resolve(root, normalizedInput);
  if (resolved !== root && !resolved.startsWith(root + path.sep)) {
    throw new Error('Acceso bloqueado fuera de la carpeta del proyecto.');
  }
  const rel = path.relative(root, resolved);
  const parts = rel.split(path.sep);
  for (const part of parts) {
    if (BLOCKED_PATH_PARTS.has(part) || part.startsWith('.env')) {
      throw new Error(`La ruta "${part}" está protegida.`);
    }
  }
  return {absPath: resolved, relPath: rel.replace(/\\/g, '/')};
}

/** Solo permite conectar Ollama en el propio computador (loopback) */
export function isSafeOllamaUrl(rawUrl) {
  try {
    const parsed = new URL(rawUrl);
    if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') return false;
    const host = parsed.hostname.toLowerCase();
    return host === '127.0.0.1' || host === 'localhost' || host === '::1';
  } catch {
    return false;
  }
}

/** Valida URLs externas (internet opcional) bloqueando loopback y redes privadas */
export function isSafeExternalUrl(rawUrl) {
  try {
    const parsed = new URL(rawUrl);
    if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') return false;
    const host = parsed.hostname.toLowerCase();
    if (
      host === 'localhost' ||
      host === '127.0.0.1' ||
      host === '::1' ||
      host === '0.0.0.0' ||
      host.endsWith('.local') ||
      host === '169.254.169.254' ||
      /^10\./.test(host) ||
      /^192\.168\./.test(host) ||
      /^172\.(1[6-9]|2\d|3[0-1])\./.test(host) ||
      /^169\.254\./.test(host)
    ) {
      return false;
    }
    return true;
  } catch {
    return false;
  }
}

/** Genera hash scrypt con sal aleatoria para la contraseña de Administración */
export function hashPassword(password) {
  const salt = crypto.randomBytes(16).toString('hex');
  const hash = crypto.scryptSync(String(password), salt, 64).toString('hex');
  return {salt, hash};
}

export function verifyPassword(password, expectedHashHex, saltHex) {
  if (!password || !expectedHashHex || !saltHex) return false;
  try {
    const derived = crypto.scryptSync(String(password), saltHex, 64);
    const expected = Buffer.from(expectedHashHex, 'hex');
    if (derived.length !== expected.length) return false;
    return crypto.timingSafeEqual(derived, expected);
  } catch {
    return false;
  }
}

/** Decide si activar el modo de razonamiento (solo tareas complejas para ahorrar RAM/CPU) */
export function shouldEnableReasoning(prompt) {
  const text = String(prompt ?? '').toLowerCase();
  if (text.length > 260) return true;
  return /\b(arquitectura|refactor|diagnost|depur|debug|seguridad|vulnerabil|por qu[eé]|analiza|compara|planifica|prop[oó]n|optimiza|error complejo|traza|algoritmo)\b/.test(
    text,
  );
}

/** Genera vista previa compacta de diferencias (sin librerías externas) */
export function buildUnifiedDiff(originalText, proposedText, filePath = 'archivo') {
  const oldLines = String(originalText ?? '').split(/\r?\n/);
  const newLines = String(proposedText ?? '').split(/\r?\n/);
  const out = [`--- a/${filePath}`, `+++ b/${filePath}`];

  let start = 0;
  while (start < oldLines.length && start < newLines.length && oldLines[start] === newLines[start]) {
    start += 1;
  }
  let oldEnd = oldLines.length - 1;
  let newEnd = newLines.length - 1;
  while (oldEnd >= start && newEnd >= start && oldLines[oldEnd] === newLines[newEnd]) {
    oldEnd -= 1;
    newEnd -= 1;
  }

  const ctxStart = Math.max(0, start - 2);
  const oldCtxEnd = Math.min(oldLines.length - 1, oldEnd + 2);
  const newCtxEnd = Math.min(newLines.length - 1, newEnd + 2);

  if (start === oldLines.length && start === newLines.length) {
    out.push('(Sin diferencias detectadas)');
    return out.join('\n');
  }

  out.push(
    `@@ -${ctxStart + 1},${Math.max(0, oldCtxEnd - ctxStart + 1)} +${ctxStart + 1},${Math.max(0, newCtxEnd - ctxStart + 1)} @@`,
  );

  for (let i = ctxStart; i < start; i += 1) out.push(` ${oldLines[i]}`);
  for (let i = start; i <= oldEnd; i += 1) out.push(`-${oldLines[i]}`);
  for (let i = start; i <= newEnd; i += 1) out.push(`+${newLines[i]}`);
  const tailStart = oldEnd + 1;
  const tailCount = Math.min(2, oldLines.length - tailStart);
  for (let i = 0; i < tailCount; i += 1) out.push(` ${oldLines[tailStart + i]}`);

  return out.join('\n');
}

/** Construye un mapa breve del proyecto por niveles (BFS) para priorizar raíz, src/ y server/ */
export function buildProjectMap(projectRoot, maxEntries = 90) {
  const root = path.resolve(projectRoot);
  const items = [];
  const queue = [{dir: root, depth: 0}];

  while (queue.length > 0 && items.length < maxEntries) {
    const {dir, depth} = queue.shift();
    if (depth > 3) continue;
    let entries;
    try {
      entries = fs.readdirSync(dir, {withFileTypes: true});
    } catch {
      continue;
    }
    entries.sort((a, b) => a.name.localeCompare(b.name));
    for (const entry of entries) {
      if (items.length >= maxEntries) break;
      if (BLOCKED_PATH_PARTS.has(entry.name) || entry.name.startsWith('.env')) continue;
      const full = path.join(dir, entry.name);
      const rel = path.relative(root, full).replace(/\\/g, '/');
      if (entry.isDirectory()) {
        items.push(`${rel}/`);
        if (depth + 1 <= 3) queue.push({dir: full, depth: depth + 1});
      } else {
        items.push(rel);
      }
    }
  }

  return items.join('\n');
}

function sanitizeFtsQuery(raw) {
  return ftsQuery(raw);
}

/** Abre e inicializa SQLite con FTS5, tabla Markov, memoria, propuestas y autenticación */
export function openAgentDatabase(dbPath) {
  if (dbPath !== ':memory:') {
    fs.mkdirSync(path.dirname(path.resolve(dbPath)), {recursive: true});
  }

  const db = new DatabaseSync(dbPath);
  db.exec(`
    PRAGMA journal_mode = WAL;
    PRAGMA foreign_keys = ON;

    CREATE TABLE IF NOT EXISTS admin_auth (
      id INTEGER PRIMARY KEY CHECK (id = 1),
      salt TEXT NOT NULL,
      hash TEXT NOT NULL,
      updated_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS agent_config (
      key TEXT PRIMARY KEY,
      value TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS memories (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      kind TEXT NOT NULL,
      title TEXT NOT NULL,
      content TEXT NOT NULL,
      weight REAL NOT NULL DEFAULT 1.0,
      accepted_count INTEGER NOT NULL DEFAULT 0,
      rejected_count INTEGER NOT NULL DEFAULT 0,
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL
    );

    CREATE VIRTUAL TABLE IF NOT EXISTS memories_fts USING fts5(
      title,
      content,
      kind,
      content='memories',
      content_rowid='id',
      tokenize='unicode61 remove_diacritics 2'
    );

    CREATE TRIGGER IF NOT EXISTS memories_ai AFTER INSERT ON memories BEGIN
      INSERT INTO memories_fts(rowid, title, content, kind)
      VALUES (new.id, new.title, new.content, new.kind);
    END;

    CREATE TRIGGER IF NOT EXISTS memories_ad AFTER DELETE ON memories BEGIN
      INSERT INTO memories_fts(memories_fts, rowid, title, content, kind)
      VALUES ('delete', old.id, old.title, old.content, old.kind);
    END;

    CREATE TRIGGER IF NOT EXISTS memories_au AFTER UPDATE ON memories BEGIN
      INSERT INTO memories_fts(memories_fts, rowid, title, content, kind)
      VALUES ('delete', old.id, old.title, old.content, old.kind);
      INSERT INTO memories_fts(rowid, title, content, kind)
      VALUES (new.id, new.title, new.content, new.kind);
    END;

    CREATE TABLE IF NOT EXISTS conversations (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      role TEXT NOT NULL,
      content TEXT NOT NULL,
      summarized INTEGER NOT NULL DEFAULT 0,
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS actions_log (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      action TEXT NOT NULL,
      prev_action TEXT,
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS markov_transitions (
      from_action TEXT NOT NULL,
      to_action TEXT NOT NULL,
      count REAL NOT NULL DEFAULT 1.0,
      accepted_count INTEGER NOT NULL DEFAULT 0,
      rejected_count INTEGER NOT NULL DEFAULT 0,
      PRIMARY KEY (from_action, to_action)
    );

    CREATE TABLE IF NOT EXISTS proposals (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      kind TEXT NOT NULL,
      title TEXT NOT NULL,
      explanation TEXT NOT NULL,
      file_path TEXT NOT NULL,
      original_text TEXT NOT NULL,
      proposed_text TEXT NOT NULL,
      diff_text TEXT NOT NULL,
      status TEXT NOT NULL DEFAULT 'pending',
      backup_ref TEXT,
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS practice_sessions (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      origin TEXT NOT NULL,
      summary TEXT NOT NULL,
      tests_defined TEXT NOT NULL DEFAULT '',
      tests_hash TEXT NOT NULL DEFAULT '',
      status TEXT NOT NULL DEFAULT 'sin_verificar',
      attempts INTEGER NOT NULL DEFAULT 0,
      max_attempts INTEGER NOT NULL DEFAULT 3,
      sandbox_used INTEGER NOT NULL DEFAULT 0,
      solution_text TEXT NOT NULL DEFAULT '',
      failed_attempts_text TEXT NOT NULL DEFAULT '',
      owner_decision TEXT,
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL
    );
  `);

  const nowIso = () => new Date().toISOString();

  // --- Configuración ---
  const getConfig = () => {
    const rows = db.prepare('SELECT key, value FROM agent_config').all();
    const map = new Map(rows.map((r) => [r.key, r.value]));
    return {
      model: map.get('model') ?? DEFAULT_AGENT_CONFIG.model,
      codeModel: map.get('codeModel') ?? DEFAULT_AGENT_CONFIG.codeModel,
      maxLoopSteps: Math.min(6, Math.max(1, Number(map.get('maxLoopSteps') ?? DEFAULT_AGENT_CONFIG.maxLoopSteps))),
      enabled: map.has('enabled') ? map.get('enabled') === '1' : DEFAULT_AGENT_CONFIG.enabled,
      permissionLevel: Math.min(3, Math.max(1, Number(map.get('permissionLevel') ?? DEFAULT_AGENT_CONFIG.permissionLevel))),
      contextTokens: Math.min(16384, Math.max(1024, Number(map.get('contextTokens') ?? DEFAULT_AGENT_CONFIG.contextTokens))),
      internetEnabled: map.get('internetEnabled') === '1',
      idleMinutes: Math.min(60, Math.max(1, Number(map.get('idleMinutes') ?? DEFAULT_AGENT_CONFIG.idleMinutes))),
      fullRepoMode: map.get('fullRepoMode') === '1',
      practicePaused: map.get('practicePaused') === '1',
      socraticEnabled: map.get('socraticEnabled') === '1',
    };
  };

  const setConfig = (patch) => {
    const stmt = db.prepare(
      'INSERT INTO agent_config (key, value) VALUES (?, ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value',
    );
    if (typeof patch.model === 'string' && patch.model.trim()) {
      stmt.run('model', patch.model.trim().slice(0, 80));
    }
    if (typeof patch.codeModel === 'string') {
      stmt.run('codeModel', patch.codeModel.trim().slice(0, 80));
    }
    if (typeof patch.maxLoopSteps === 'number' && Number.isFinite(patch.maxLoopSteps)) {
      stmt.run('maxLoopSteps', String(Math.min(6, Math.max(1, Math.round(patch.maxLoopSteps)))));
    }
    if (typeof patch.enabled === 'boolean') stmt.run('enabled', patch.enabled ? '1' : '0');
    if (typeof patch.permissionLevel === 'number' && [1, 2, 3].includes(patch.permissionLevel)) {
      stmt.run('permissionLevel', String(patch.permissionLevel));
    }
    if (typeof patch.contextTokens === 'number' && Number.isFinite(patch.contextTokens)) {
      stmt.run('contextTokens', String(Math.min(16384, Math.max(1024, Math.round(patch.contextTokens)))));
    }
    if (typeof patch.internetEnabled === 'boolean') {
      stmt.run('internetEnabled', patch.internetEnabled ? '1' : '0');
    }
    if (typeof patch.idleMinutes === 'number' && Number.isFinite(patch.idleMinutes)) {
      stmt.run('idleMinutes', String(Math.min(60, Math.max(1, Math.round(patch.idleMinutes)))));
    }
    if (typeof patch.fullRepoMode === 'boolean') {
      stmt.run('fullRepoMode', patch.fullRepoMode ? '1' : '0');
    }
    if (typeof patch.practicePaused === 'boolean') {
      stmt.run('practicePaused', patch.practicePaused ? '1' : '0');
    }
    if (typeof patch.socraticEnabled === 'boolean') {
      stmt.run('socraticEnabled', patch.socraticEnabled ? '1' : '0');
    }
    return getConfig();
  };

  // --- Autenticación de Administración ---
  const hasSavedAdminPassword = () => Boolean(db.prepare('SELECT id FROM admin_auth WHERE id = 1').get());
  const claimAdminPassword = (password) => {
    if (hasSavedAdminPassword()) return false;
    const {salt, hash} = hashPassword(password);
    db.prepare('INSERT INTO admin_auth (id, salt, hash, updated_at) VALUES (1, ?, ?, ?)').run(
      salt,
      hash,
      nowIso(),
    );
    return true;
  };
  const checkSavedAdminPassword = (password) => {
    const row = db.prepare('SELECT salt, hash FROM admin_auth WHERE id = 1').get();
    if (!row) return false;
    return verifyPassword(password, row.hash, row.salt);
  };

  // --- Memoria con FTS5 (RAG ligero) ---
  const VALID_KINDS = new Set(['accion', 'preferencia', 'correccion', 'error', 'solucion', 'resumen']);
  const addMemory = ({kind = 'accion', title, content}) => {
    const safeKind = VALID_KINDS.has(kind) ? kind : 'accion';
    const safeTitle = redactSecrets(String(title ?? '').trim()).slice(0, 140) || 'Nota';
    const safeContent = redactSecrets(String(content ?? '').trim()).slice(0, 4000);
    const ts = nowIso();
    const res = db
      .prepare(
        'INSERT INTO memories (kind, title, content, weight, accepted_count, rejected_count, created_at, updated_at) VALUES (?, ?, ?, 1.0, 0, 0, ?, ?)',
      )
      .run(safeKind, safeTitle, safeContent, ts, ts);
    return db.prepare('SELECT * FROM memories WHERE id = ?').get(res.lastInsertRowid);
  };

  const withConfidence = (row) =>
    row
      ? {
          ...row,
          confidence: Number(
            confidence(row.accepted_count ?? 0, (row.accepted_count ?? 0) + (row.rejected_count ?? 0)).toFixed(3),
          ),
        }
      : row;

  const listMemories = (limit = 100) => {
    const safeLimit = Math.min(300, Math.max(1, Number(limit) || 100));
    return db
      .prepare('SELECT * FROM memories ORDER BY weight DESC, updated_at DESC LIMIT ?')
      .all(safeLimit)
      .map(withConfidence);
  };

  const searchMemoriesFts = (query, limit = 6) => {
    const safeLimit = Math.min(25, Math.max(1, Number(limit) || 6));
    const builtQuery = sanitizeFtsQuery(query);
    if (!builtQuery) return listMemories(safeLimit);
    try {
      // bm25() devuelve valores negativos: menor es mejor coincidencia; ponderamos por m.weight
      return db
        .prepare(
          `SELECT m.* FROM memories_fts f
           JOIN memories m ON m.id = f.rowid
           WHERE memories_fts MATCH ?
           ORDER BY (bm25(memories_fts) * MAX(0.2, m.weight)) ASC, m.updated_at DESC
           LIMIT ?`,
        )
        .all(builtQuery, safeLimit)
        .map(withConfidence);
    } catch {
      return listMemories(safeLimit);
    }
  };

  const getLastErrors = (limit = 20) => {
    const safeLimit = Math.min(50, Math.max(1, Number(limit) || 20));
    return db
      .prepare("SELECT * FROM memories WHERE kind = 'error' ORDER BY created_at DESC, id DESC LIMIT ?")
      .all(safeLimit)
      .map(withConfidence);
  };

  const updateMemory = (id, patch) => {
    const existing = db.prepare('SELECT * FROM memories WHERE id = ?').get(Number(id));
    if (!existing) return null;
    const nextTitle =
      typeof patch.title === 'string' && patch.title.trim()
        ? redactSecrets(patch.title.trim()).slice(0, 140)
        : existing.title;
    const nextContent =
      typeof patch.content === 'string'
        ? redactSecrets(patch.content.trim()).slice(0, 4000)
        : existing.content;
    const nextKind = VALID_KINDS.has(patch.kind) ? patch.kind : existing.kind;
    let nextWeight = existing.weight;
    let acc = existing.accepted_count;
    let rej = existing.rejected_count;
    if (patch.feedback === 'accept') {
      acc += 1;
      nextWeight = Math.min(5, +(nextWeight + 0.25).toFixed(2));
    } else if (patch.feedback === 'reject') {
      rej += 1;
      nextWeight = Math.max(0.1, +(nextWeight - 0.25).toFixed(2));
    }
    db.prepare(
      'UPDATE memories SET kind = ?, title = ?, content = ?, weight = ?, accepted_count = ?, rejected_count = ?, updated_at = ? WHERE id = ?',
    ).run(nextKind, nextTitle, nextContent, nextWeight, acc, rej, nowIso(), Number(id));
    return db.prepare('SELECT * FROM memories WHERE id = ?').get(Number(id));
  };

  const deleteMemory = (id) => {
    const res = db.prepare('DELETE FROM memories WHERE id = ?').run(Number(id));
    return res.changes > 0;
  };

  const clearAllMemories = () => {
    db.prepare('DELETE FROM memories').run();
    db.prepare('DELETE FROM conversations').run();
  };

  // --- Conversaciones + resumen automático para ahorrar contexto ---
  const addConversationMessage = (role, content) => {
    const safeRole = role === 'assistant' || role === 'system' ? role : 'user';
    const safeContent = redactSecrets(String(content ?? '')).slice(0, 8000);
    db.prepare('INSERT INTO conversations (role, content, summarized, created_at) VALUES (?, ?, 0, ?)').run(
      safeRole,
      safeContent,
      nowIso(),
    );
    // Compacta mensajes antiguos cuando superan 24 turnos
    const active = db
      .prepare('SELECT id, role, content FROM conversations WHERE summarized = 0 ORDER BY id ASC')
      .all();
    if (active.length > 24) {
      const oldest = active.slice(0, 12);
      const summaryLines = oldest
        .map((m) => `${m.role === 'user' ? 'Usuario' : 'Agente'}: ${m.content.replace(/\s+/g, ' ').slice(0, 90)}`)
        .join(' | ');
      addMemory({
        kind: 'resumen',
        title: `Resumen automático (${oldest.length} mensajes)`,
        content: summaryLines,
      });
      const markStmt = db.prepare('UPDATE conversations SET summarized = 1 WHERE id = ?');
      for (const m of oldest) markStmt.run(m.id);
    }
  };

  const getRecentConversation = (limit = 10) => {
    const rows = db
      .prepare('SELECT id, role, content, created_at FROM conversations WHERE summarized = 0 ORDER BY id DESC LIMIT ?')
      .all(Math.min(40, Math.max(1, Number(limit) || 10)));
    return rows.reverse();
  };

  // --- Predicciones incrementales (Markov + frecuencias + retroalimentación) ---
  const recordAction = (actionRaw) => {
    const action = String(actionRaw ?? '').trim().slice(0, 80);
    if (!action) return;
    const prevRow = db.prepare('SELECT action FROM actions_log ORDER BY id DESC LIMIT 1').get();
    const prevAction = prevRow ? prevRow.action : null;
    db.prepare('INSERT INTO actions_log (action, prev_action, created_at) VALUES (?, ?, ?)').run(
      action,
      prevAction,
      nowIso(),
    );
    if (prevAction && prevAction !== action) {
      db.prepare(
        `INSERT INTO markov_transitions (from_action, to_action, count, accepted_count, rejected_count)
         VALUES (?, ?, 1.0, 0, 0)
         ON CONFLICT(from_action, to_action) DO UPDATE SET count = count + 1.0`,
      ).run(prevAction, action);
    }
  };

  const getPredictions = (currentActionRaw, limit = 5) => {
    const lastRow = currentActionRaw
      ? {action: String(currentActionRaw).trim()}
      : db.prepare('SELECT action FROM actions_log ORDER BY id DESC LIMIT 1').get();
    const fromAction = lastRow?.action ?? '';

    const markovRows = fromAction
      ? db
          .prepare(
            'SELECT from_action, to_action, count, accepted_count, rejected_count FROM markov_transitions WHERE from_action = ?',
          )
          .all(fromAction)
      : [];

    const freqRows = db
      .prepare('SELECT action AS to_action, COUNT(*) AS freq FROM actions_log GROUP BY action ORDER BY freq DESC LIMIT 10')
      .all();

    const scores = new Map();
    for (const r of markovRows) {
      const feedbackFactor = Math.max(0.2, 1 + r.accepted_count * 0.4 - r.rejected_count * 0.35);
      scores.set(r.to_action, {
        fromAction,
        action: r.to_action,
        rawScore: r.count * feedbackFactor * 2,
        accepted: r.accepted_count,
        rejected: r.rejected_count,
        source: 'markov',
      });
    }
    for (const r of freqRows) {
      if (r.to_action === fromAction) continue;
      if (!scores.has(r.to_action)) {
        scores.set(r.to_action, {
          fromAction: fromAction || 'inicio',
          action: r.to_action,
          rawScore: Number(r.freq) * 0.6,
          accepted: 0,
          rejected: 0,
          source: 'frecuencia',
        });
      }
    }

    const list = Array.from(scores.values()).sort((a, b) => b.rawScore - a.rawScore).slice(0, limit);
    const total = list.reduce((sum, item) => sum + item.rawScore, 0) || 1;
    const mapped = list.map((item) => {
      const uses = item.accepted + item.rejected;
      return {
        fromAction: item.fromAction,
        suggestedAction: item.action,
        probability: Math.round((item.rawScore / total) * 100),
        confidence: Number(confidence(item.accepted, uses).toFixed(3)),
        source: item.source,
        accepted: item.accepted,
        rejected: item.rejected,
      };
    });
    if (mapped.length >= 2 && Math.abs(mapped[0].probability - mapped[1].probability) <= 10) {
      mapped[0].ambiguous = true;
      mapped[1].ambiguous = true;
    }
    return mapped;
  };

  const getPredictionMetrics = () => {
    const row = db
      .prepare(
        'SELECT COALESCE(SUM(accepted_count), 0) AS acc, COALESCE(SUM(rejected_count), 0) AS rej FROM markov_transitions',
      )
      .get();
    const accepted = Number(row?.acc ?? 0);
    const rejected = Number(row?.rej ?? 0);
    const total = accepted + rejected;
    const acceptanceRate = total > 0 ? Number((accepted / total).toFixed(3)) : null;
    // Con menos de 30 casos no decidir ni ocultar
    const enoughData = total >= 30;
    const hideLowAcceptance = enoughData && acceptanceRate !== null && acceptanceRate < 0.3;
    return {accepted, rejected, total, acceptanceRate, enoughData, hideLowAcceptance};
  };

  const recordPredictionFeedback = (fromActionRaw, suggestedActionRaw, decision) => {
    const fromAction = String(fromActionRaw ?? '').trim().slice(0, 80) || 'inicio';
    const toAction = String(suggestedActionRaw ?? '').trim().slice(0, 80);
    if (!toAction) return;
    const isAccept = decision === 'accept';
    db.prepare(
      `INSERT INTO markov_transitions (from_action, to_action, count, accepted_count, rejected_count)
       VALUES (?, ?, ?, ?, ?)
       ON CONFLICT(from_action, to_action) DO UPDATE SET
         count = MAX(0.2, count + ?),
         accepted_count = accepted_count + ?,
         rejected_count = rejected_count + ?`,
    ).run(
      fromAction,
      toAction,
      isAccept ? 1.5 : 0.6,
      isAccept ? 1 : 0,
      isAccept ? 0 : 1,
      isAccept ? 0.5 : -0.3,
      isAccept ? 1 : 0,
      isAccept ? 0 : 1,
    );
    addMemory({
      kind: 'preferencia',
      title: isAccept ? `Predicción aceptada: ${toAction}` : `Predicción descartada: ${toAction}`,
      content: `Después de "${fromAction}", el usuario ${isAccept ? 'aceptó' : 'descartó'} sugerir "${toAction}".`,
    });
  };

  // --- Propuestas de cambios / errores / diseño ---
  const createProposal = ({kind = 'mejora', title, explanation, filePath, originalText, proposedText}) => {
    const safeKind = ['error', 'mejora', 'diseno'].includes(kind) ? kind : 'mejora';
    const diffText = buildUnifiedDiff(originalText, proposedText, filePath);
    const ts = nowIso();
    const res = db
      .prepare(
        `INSERT INTO proposals (kind, title, explanation, file_path, original_text, proposed_text, diff_text, status, created_at, updated_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, 'pending', ?, ?)`,
      )
      .run(
        safeKind,
        redactSecrets(String(title ?? '').slice(0, 140)),
        redactSecrets(String(explanation ?? '').slice(0, 1200)),
        String(filePath ?? ''),
        String(originalText ?? ''),
        String(proposedText ?? ''),
        diffText,
        ts,
        ts,
      );
    return db.prepare('SELECT * FROM proposals WHERE id = ?').get(res.lastInsertRowid);
  };

  const listProposals = () =>
    db.prepare('SELECT * FROM proposals ORDER BY updated_at DESC LIMIT 80').all();

  const getProposal = (id) => db.prepare('SELECT * FROM proposals WHERE id = ?').get(Number(id));

  const setProposalStatus = (id, status, backupRef = null) => {
    db.prepare('UPDATE proposals SET status = ?, backup_ref = COALESCE(?, backup_ref), updated_at = ? WHERE id = ?').run(
      status,
      backupRef,
      nowIso(),
      Number(id),
    );
    return getProposal(id);
  };

  // --- Cuarto de práctica (aprender de archivos con sandbox real o solo lectura) ---
  const MAX_PRACTICE_ATTEMPTS = 3;
  const hashImmutableTests = (testsText) =>
    testsText ? crypto.createHash('sha256').update(testsText).digest('hex') : '';

  const createPracticeSession = ({
    origin,
    summary,
    testsDefined = '',
    sandboxUsed = false,
  }) => {
    const safeOrigin = redactSecrets(String(origin ?? '').trim()).slice(0, 200);
    if (!safeOrigin) throw new Error('Indica el origen o nombre del archivo.');
    const safeSummary = redactSecrets(String(summary ?? '').trim()).slice(0, 4000);
    const safeTests = redactSecrets(String(testsDefined ?? '').trim()).slice(0, 3000);
    const testsHash = hashImmutableTests(safeTests);
    // Sin pruebas definidas siempre se marca como "sin_verificar"; sin sandbox real solo lectura
    const status = !safeTests ? 'sin_verificar' : sandboxUsed ? 'en_cola' : 'solo_lectura';
    const ts = nowIso();
    const res = db
      .prepare(
        `INSERT INTO practice_sessions
          (origin, summary, tests_defined, tests_hash, status, attempts, max_attempts, sandbox_used, solution_text, failed_attempts_text, owner_decision, created_at, updated_at)
         VALUES (?, ?, ?, ?, ?, 0, ?, ?, '', '', NULL, ?, ?)`,
      )
      .run(safeOrigin, safeSummary, safeTests, testsHash, status, MAX_PRACTICE_ATTEMPTS, sandboxUsed ? 1 : 0, ts, ts);
    return db.prepare('SELECT * FROM practice_sessions WHERE id = ?').get(res.lastInsertRowid);
  };

  const listPracticeSessions = (limit = 60) => {
    const safeLimit = Math.min(200, Math.max(1, Number(limit) || 60));
    return db.prepare('SELECT * FROM practice_sessions ORDER BY updated_at DESC, id DESC LIMIT ?').all(safeLimit);
  };

  const recordPracticeAttempt = (id, {passed = false, solutionText = '', failureNote = '', testsDefinedAttempt}) => {
    const existing = db.prepare('SELECT * FROM practice_sessions WHERE id = ?').get(Number(id));
    if (!existing) throw new Error('Sesión de práctica no encontrada.');
    if (!existing.tests_defined) {
      throw new Error('Sin pruebas definidas antes de intentar: permanece como "sin verificar".');
    }
    if (testsDefinedAttempt !== undefined) {
      const attemptHash = hashImmutableTests(redactSecrets(String(testsDefinedAttempt).trim()).slice(0, 3000));
      if (attemptHash !== existing.tests_hash) {
        throw new Error('El agente no puede borrar ni debilitar las pruebas definidas.');
      }
    }
    if (existing.attempts >= existing.max_attempts) {
      throw new Error(`Se alcanzó el máximo de ${existing.max_attempts} intentos para esta tarea.`);
    }
    const nextAttempts = existing.attempts + 1;
    const safeSol = solutionText ? redactSecrets(String(solutionText).trim()).slice(0, 4000) : existing.solution_text;
    const prevFails = existing.failed_attempts_text ? `${existing.failed_attempts_text}\n` : '';
    const nextFails =
      !passed && failureNote
        ? `${prevFails}Intento ${nextAttempts}: ${redactSecrets(String(failureNote).trim()).slice(0, 800)}`
        : existing.failed_attempts_text;
    let nextStatus = existing.status;
    if (passed) nextStatus = 'pendiente_aprobacion';
    else if (nextAttempts >= existing.max_attempts) nextStatus = 'fallida';
    else nextStatus = 'solo_lectura';

    db.prepare(
      `UPDATE practice_sessions
       SET attempts = ?, status = ?, solution_text = ?, failed_attempts_text = ?, updated_at = ?
       WHERE id = ?`,
    ).run(nextAttempts, nextStatus, safeSol, nextFails, nowIso(), Number(id));
    return db.prepare('SELECT * FROM practice_sessions WHERE id = ?').get(Number(id));
  };

  const decidePracticeSession = (id, decision) => {
    const existing = db.prepare('SELECT * FROM practice_sessions WHERE id = ?').get(Number(id));
    if (!existing) return null;
    if (decision === 'approve') {
      if (existing.status !== 'pendiente_aprobacion') {
        throw new Error('Solo se pueden aprobar soluciones verificadas pendientes de aprobación.');
      }
      db.prepare(
        "UPDATE practice_sessions SET status = 'aprobada', owner_decision = 'approved', updated_at = ? WHERE id = ?",
      ).run(nowIso(), Number(id));
      addMemory({
        kind: 'solucion',
        title: `Práctica aprobada: ${existing.origin}`,
        content: existing.solution_text || existing.summary,
      });
    } else if (decision === 'reject') {
      db.prepare(
        "UPDATE practice_sessions SET status = 'descartada', owner_decision = 'rejected', updated_at = ? WHERE id = ?",
      ).run(nowIso(), Number(id));
    }
    return db.prepare('SELECT * FROM practice_sessions WHERE id = ?').get(Number(id));
  };

  const getStats = () => {
    const memCount = db.prepare('SELECT COUNT(*) AS n FROM memories').get().n;
    const convCount = db.prepare('SELECT COUNT(*) AS n FROM conversations WHERE summarized = 0').get().n;
    const propPending = db.prepare("SELECT COUNT(*) AS n FROM proposals WHERE status = 'pending'").get().n;
    const actionCount = db.prepare('SELECT COUNT(*) AS n FROM actions_log').get().n;
    return {memories: memCount, activeMessages: convCount, pendingProposals: propPending, actions: actionCount};
  };

  return {
    db,
    getConfig,
    setConfig,
    hasSavedAdminPassword,
    claimAdminPassword,
    checkSavedAdminPassword,
    addMemory,
    listMemories,
    searchMemoriesFts,
    getLastErrors,
    updateMemory,
    deleteMemory,
    clearAllMemories,
    addConversationMessage,
    getRecentConversation,
    recordAction,
    getPredictions,
    getPredictionMetrics,
    recordPredictionFeedback,
    createProposal,
    listProposals,
    getProposal,
    setProposalStatus,
    createPracticeSession,
    listPracticeSessions,
    recordPracticeAttempt,
    decidePracticeSession,
    getStats,
    close: () => db.close(),
  };
}
