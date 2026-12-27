/**
 * Ejecutor real de herramientas de Blue Codet y bucle acotado del agente local.
 * - Cero dependencias npm externas, cero shell, cero eval/new Function.
 * - Todas las rutas pasan por resolveSafeProjectPath + isProtected + isProtectedRealpath.
 * - 3 velocidades: Nivel 0 (código exacto 0 ms) -> Nivel 1 (modelo rápido) -> Nivel 2 (modelo código bajo demanda).
 */
import fs from 'node:fs';
import path from 'node:path';
import {
  buildProjectMap,
  buildUnifiedDiff,
  redactSecrets,
  resolveSafeProjectPath,
} from './agent-core.mjs';
import {
  evaluateSafeArithmetic,
  evaluateVerifyAttempt,
  findSimilarSolutions,
  planSmallSteps,
  tryDeterministicRoute,
  validateToolCallJson,
} from './agent-effectiveness.mjs';
import {sanitizeStockQuote} from './agent-extra.mjs';
import {isProtected, isProtectedRealpath} from './agent-safety.mjs';
import {inspectProjectBinaryFile} from './file-risk-check.mjs';
import {SocraticBudget} from './socratic-budget.mjs';
import {looksLikeQuestion, needsSocratic} from './socratic-mode.mjs';

const SKIP_DIRS = new Set([
  'node_modules',
  '.git',
  'dist',
  'data',
  '.blue-codet-backups',
  '.aistudio',
]);

const TEXT_EXTENSIONS = new Set([
  '.ts',
  '.tsx',
  '.js',
  '.jsx',
  '.mjs',
  '.cjs',
  '.css',
  '.html',
  '.json',
  '.md',
  '.txt',
  '.yml',
  '.yaml',
  '.svg',
]);

export const MODEL_SPEED_TIERS = [
  {
    id: 'nivel_0',
    label: 'Nivel 0 · Código exacto',
    cost: '0 ms · 0 MB extra',
    description: 'Búsquedas FTS5, grep, lectura de líneas, formateo, seguridad, aritmética y pruebas sin despertar a Ollama.',
  },
  {
    id: 'nivel_1',
    label: 'Nivel 1 · Modelo rápido',
    cost: '3B–7B local',
    description: 'Elige herramientas en JSON, interpreta salidas cortas, explica resultados y propone cambios en 1 archivo.',
  },
  {
    id: 'nivel_2',
    label: 'Nivel 2 · Modelo de código',
    cost: '7B–14B bajo demanda',
    description: 'Solo se carga en tareas multiarchivo o si Nivel 1 falla verificación; se descarga solo al quedar inactivo.',
  },
];

export const LOOP_STAGES = [
  {step: 1, id: 'entender', label: 'Entender', desc: 'Atajo exacto Nivel 0 o intención con Nivel 1.'},
  {step: 2, id: 'leer', label: 'Buscar / Leer', desc: 'Mapa BFS, grep y solo el rango de líneas necesario.'},
  {step: 3, id: 'ejecutar', label: 'Ejecutar herramienta', desc: 'Corre módulos reales de Blue Codet con JSON validado.'},
  {step: 4, id: 'verificar', label: 'Verificar', desc: 'Ejecuta tsc/pruebas reales (máx. 2 reintentos con el error).'},
  {step: 5, id: 'guardar', label: 'Guardar / Deshacer', desc: 'Guarda solo soluciones verificadas o revierte respaldo.'},
];

export const EXECUTABLE_TOOLS_CATALOG = [
  {
    id: 'repo_grep',
    name: 'Buscar en archivos (grep)',
    group: 'archivo',
    purpose: 'Localiza texto o símbolos en todo el proyecto omitiendo binarios, dist y rutas protegidas.',
    minPermission: 1,
    requiresApproval: false,
    speed: 'nivel_0',
  },
  {
    id: 'repo_read_lines',
    name: 'Leer rango de líneas',
    group: 'archivo',
    purpose: 'Lee hasta 200 líneas exactas de un archivo seguro del proyecto ocultando secretos.',
    minPermission: 1,
    requiresApproval: false,
    speed: 'nivel_0',
  },
  {
    id: 'repo_map',
    name: 'Mapa breve del proyecto (BFS)',
    group: 'archivo',
    purpose: 'Devuelve la estructura compacta priorizando raíz, src/ y server/ sin consumir RAM del modelo.',
    minPermission: 1,
    requiresApproval: false,
    speed: 'nivel_0',
  },
  {
    id: 'tool_formatter',
    name: 'Formateador JSON/CSS/JS/HTML',
    group: 'blue_codet',
    purpose: 'Ordena o minifica código en tiempo lineal directamente en Node.',
    minPermission: 1,
    requiresApproval: false,
    speed: 'nivel_0',
  },
  {
    id: 'tool_converter',
    name: 'Convertidor HTML/CSS/JS',
    group: 'blue_codet',
    purpose: 'Convierte HTML a JS, limpia comentarios o extrae etiquetas style/script de un fragmento.',
    minPermission: 1,
    requiresApproval: false,
    speed: 'nivel_0',
  },
  {
    id: 'tool_security_doctor',
    name: 'Doctor de Seguridad rápido',
    group: 'blue_codet',
    purpose: 'Detecta claves expuestas, eval, innerHTML, comandos peligrosos y llamadas externas en segundos.',
    minPermission: 1,
    requiresApproval: false,
    speed: 'nivel_0',
  },
  {
    id: 'tool_legal_doctor',
    name: 'Doctor Legal multipaís',
    group: 'blue_codet',
    purpose: 'Consulta listas básicas de cumplimiento para CO, US, VE, UK, EU y CN sin internet.',
    minPermission: 1,
    requiresApproval: false,
    speed: 'nivel_0',
  },
  {
    id: 'tool_files_perf',
    name: 'Mis Archivos y peso real',
    group: 'blue_codet',
    purpose: 'Mide cantidad, peso total y tipos de archivo dentro de una carpeta segura del repositorio.',
    minPermission: 1,
    requiresApproval: false,
    speed: 'nivel_0',
  },
  {
    id: 'tool_bolsa',
    name: 'Bolsa estadística offline',
    group: 'blue_codet',
    purpose: 'Calcula resumen estadístico (media, rango, variación y volatilidad) sobre una serie numérica.',
    minPermission: 1,
    requiresApproval: false,
    speed: 'nivel_0',
  },
  {
    id: 'tool_memory_sqlite',
    name: 'Memoria SQLite FTS5',
    group: 'sistema',
    purpose: 'Busca recuerdos o guarda una nota/solución verificada en la base local del agente.',
    minPermission: 1,
    requiresApproval: false,
    speed: 'nivel_0',
  },
  {
    id: 'tool_diagnostics',
    name: 'Diagnóstico tsc y pruebas',
    group: 'sistema',
    purpose: 'Ejecuta verificación real de tipos y pruebas sin shell y resume solo errores archivo:línea.',
    minPermission: 1,
    requiresApproval: true,
    speed: 'nivel_0',
  },
  {
    id: 'tool_proposals_git',
    name: 'Preparar propuesta con diff',
    group: 'sistema',
    purpose: 'Genera una vista previa de diff unificado en la cola de propuestas (nunca escribe sin nivel 3).',
    minPermission: 2,
    requiresApproval: true,
    speed: 'nivel_1',
  },
  {
    id: 'tool_learning',
    name: 'Aprende (guía compartida y novedades)',
    group: 'blue_codet',
    purpose: 'Consulta todas las lecciones nuevas (Controladores, espectro EM, redes y agente local) desde src/data/learning-knowledge.json.',
    minPermission: 1,
    requiresApproval: false,
    speed: 'nivel_0',
  },
];

export const ALLOWED_EXECUTABLE_TOOL_IDS = new Set([
  ...EXECUTABLE_TOOLS_CATALOG.map((t) => t.id),
  'tool_controllers',
  'tool_optional_web',
]);

function isTextFileName(name) {
  const ext = path.extname(name).toLowerCase();
  return TEXT_EXTENSIONS.has(ext);
}

function isSensitiveForRead(relPath) {
  const clean = String(relPath ?? '').replace(/\\/g, '/').toLowerCase();
  if (!clean) return false;
  const parts = clean.split('/');
  if (parts.some((p) => SKIP_DIRS.has(p) || p.startsWith('.env'))) return true;
  if (/\.(pem|key|pfx|p12|crt)$/.test(clean)) return true;
  if (/(^|\/)(id_rsa|id_ed25519|credentials\.json|secrets?\.)/.test(clean)) return true;
  return false;
}

/** Búsqueda BFS rápida y segura dentro del proyecto */
export function repoGrep(projectRoot, query, {subPath = '.', maxHits = 30, maxFiles = 260} = {}) {
  const needle = String(query ?? '').trim();
  if (!needle || needle.length < 2) {
    throw new Error('Escribe al menos 2 caracteres para buscar.');
  }
  const {absPath: safeRoot} = resolveSafeProjectPath(projectRoot, subPath || '.');
  if (!fs.existsSync(safeRoot)) {
    throw new Error('La carpeta indicada no existe en el proyecto.');
  }
  const rootReal = fs.realpathSync(path.resolve(projectRoot));
  const needleLower = needle.toLowerCase();
  const queue = [safeRoot];
  const hits = [];
  let scannedFiles = 0;
  let truncated = false;

  while (queue.length > 0 && scannedFiles < maxFiles && hits.length < maxHits) {
    const current = queue.shift();
    let entries;
    try {
      entries = fs.readdirSync(current, {withFileTypes: true});
    } catch {
      continue;
    }
    for (const entry of entries) {
      if (SKIP_DIRS.has(entry.name)) continue;
      const abs = path.join(current, entry.name);
      const rel = path.relative(path.resolve(projectRoot), abs).replace(/\\/g, '/');
      if (entry.isDirectory()) {
        if (!isSensitiveForRead(rel)) queue.push(abs);
        continue;
      }
      if (!entry.isFile() || !isTextFileName(entry.name)) continue;
      if (isSensitiveForRead(rel)) continue;
      try {
        const real = fs.realpathSync(abs);
        if (real !== rootReal && !real.startsWith(rootReal + path.sep)) continue;
      } catch {
        continue;
      }
      if (scannedFiles >= maxFiles) {
        truncated = true;
        break;
      }
      let stat;
      try {
        stat = fs.statSync(abs);
      } catch {
        continue;
      }
      if (stat.size > 512 * 1024) continue;
      scannedFiles += 1;
      let text;
      try {
        text = fs.readFileSync(abs, 'utf8');
      } catch {
        continue;
      }
      const lines = text.split(/\r?\n/);
      for (let i = 0; i < lines.length; i += 1) {
        if (lines[i].toLowerCase().includes(needleLower)) {
          hits.push({
            file: rel,
            line: i + 1,
            text: redactSecrets(lines[i].trim().slice(0, 180)),
          });
          if (hits.length >= maxHits) {
            truncated = true;
            break;
          }
        }
      }
      if (hits.length >= maxHits) break;
    }
  }

  return {query: needle, hits, scannedFiles, truncated};
}

/** Lectura quirúrgica de líneas de un archivo seguro (máx. 200 líneas) */
export function repoReadLines(projectRoot, relPath, startLine = 1, endLine = 120) {
  const cleanRel = String(relPath ?? '').trim();
  if (!cleanRel) throw new Error('Indica una ruta relativa de archivo.');
  const {absPath: abs, relPath: normalizedRel} = resolveSafeProjectPath(projectRoot, cleanRel);
  if (isSensitiveForRead(normalizedRel)) {
    throw new Error('Ruta protegida: no se puede leer.');
  }
  if (!fs.existsSync(abs) || !fs.statSync(abs).isFile()) {
    throw new Error('El archivo no existe en el proyecto.');
  }
  const rootReal = fs.realpathSync(path.resolve(projectRoot));
  const targetReal = fs.realpathSync(abs);
  if (targetReal !== rootReal && !targetReal.startsWith(rootReal + path.sep)) {
    throw new Error('Acceso bloqueado fuera de la carpeta del proyecto.');
  }
  const stat = fs.statSync(abs);
  if (stat.size > 1024 * 1024) {
    throw new Error('El archivo supera 1 MB; usa búsqueda grep primero.');
  }
  const lines = fs.readFileSync(abs, 'utf8').split(/\r?\n/);
  const start = Math.max(1, Math.min(lines.length || 1, Math.floor(Number(startLine) || 1)));
  const requestedEnd = Math.floor(Number(endLine) || start + 80);
  const end = Math.max(start, Math.min(lines.length, start + 199, requestedEnd));
  const slice = [];
  for (let i = start; i <= end; i += 1) {
    slice.push(`${i}: ${redactSecrets(lines[i - 1])}`);
  }
  return {
    file: normalizedRel,
    startLine: start,
    endLine: end,
    totalLines: lines.length,
    content: slice.join('\n'),
  };
}

/** Formateo / minificación determinista para JSON, CSS, JS y HTML */
export function formatSnippet(code, language = 'json', mode = 'beautify') {
  const src = String(code ?? '');
  const lang = String(language || 'json').toLowerCase();
  const isMinify = mode === 'minify';

  if (lang === 'json') {
    const parsed = JSON.parse(src);
    return {language: 'json', mode: isMinify ? 'minify' : 'beautify', output: isMinify ? JSON.stringify(parsed) : JSON.stringify(parsed, null, 2)};
  }

  if (lang === 'css') {
    if (isMinify) {
      const compact = src
        .replace(/\/\*[\s\S]*?\*\//g, '')
        .replace(/\s+/g, ' ')
        .replace(/\s*([{}:;,])\s*/g, '$1')
        .trim();
      return {language: 'css', mode: 'minify', output: compact};
    }
    const pretty = src
      .replace(/\s*\{\s*/g, ' {\n  ')
      .replace(/;\s*/g, ';\n  ')
      .replace(/\s*\}\s*/g, '\n}\n')
      .replace(/\n\s+\n/g, '\n')
      .trim();
    return {language: 'css', mode: 'beautify', output: pretty};
  }

  if (isMinify) {
    const compact = src
      .replace(/\r?\n/g, ' ')
      .replace(/[ \t]{2,}/g, ' ')
      .trim();
    return {language: lang, mode: 'minify', output: compact};
  }

  const lines = src.split(/\r?\n/);
  let indent = 0;
  const out = [];
  for (const rawLine of lines) {
    const line = rawLine.trim();
    if (!line) continue;
    if (/^[}\])]/.test(line) || /^<\//.test(line)) indent = Math.max(0, indent - 1);
    out.push(`${'  '.repeat(indent)}${line}`);
    if (/[{\[(]$/.test(line) || (/^<[a-zA-Z][^>]*[^/]>$/.test(line) && !line.includes('</'))) {
      indent = Math.min(8, indent + 1);
    }
  }
  return {language: lang, mode: 'beautify', output: out.join('\n')};
}

/** Convertidor determinista de fragmentos HTML/CSS/JS */
export function convertSnippet(code, action = 'html_to_js') {
  const src = String(code ?? '');
  if (action === 'strip_comments') {
    const output = src
      .replace(/<!--[\s\S]*?-->/g, '')
      .replace(/\/\*[\s\S]*?\*\//g, '')
      .replace(/(^|\s)\/\/.*$/gm, '$1')
      .trim();
    return {action, output};
  }
  if (action === 'extract_assets') {
    const styles = [...src.matchAll(/<style[^>]*>([\s\S]*?)<\/style>/gi)].map((m) => m[1].trim());
    const scripts = [...src.matchAll(/<script[^>]*>([\s\S]*?)<\/script>/gi)].map((m) => m[1].trim());
    const html = src
      .replace(/<style[^>]*>[\s\S]*?<\/style>/gi, '')
      .replace(/<script[^>]*>[\s\S]*?<\/script>/gi, '')
      .trim();
    return {action, html, css: styles.join('\n\n'), js: scripts.join('\n\n')};
  }
  const escaped = JSON.stringify(src);
  return {
    action: 'html_to_js',
    output: `const html = ${escaped};`,
  };
}

/** Escaneo rápido de seguridad local (sin ejecutar el código) */
export function quickSecurityScan(code) {
  const src = String(code ?? '');
  const rules = [
    {id: 'secret_key', severity: 'alta', regex: /\b(AIza[0-9A-Za-z_-]{16,}|sk-[0-9A-Za-z_-]{16,}|ghp_[0-9A-Za-z]{20,})\b/, message: 'Posible clave API o token expuesto.'},
    {id: 'dynamic_exec', severity: 'alta', regex: /\b(eval|new\s+Function)\s*\(/, message: 'Uso de eval() o new Function() (riesgo de ejecución arbitraria).'},
    {id: 'shell_pipe', severity: 'alta', regex: /\b(curl|wget)\b[^|\n]*\|\s*(sh|bash)\b/i, message: 'Descarga y ejecución directa por tubería.'},
    {id: 'dom_xss', severity: 'media', regex: /\b(innerHTML|outerHTML|dangerouslySetInnerHTML)\b/, message: 'Inyección HTML directa (revisa sanitización contra XSS).'},
    {id: 'obfuscation', severity: 'media', regex: /\b(atob\s*\(|String\.fromCharCode\s*\()/, message: 'Posible ofuscación o decodificación dinámica.'},
    {id: 'external_fetch', severity: 'baja', regex: /\bfetch\s*\(\s*['"]https?:\/\//i, message: 'Llamada HTTP externa detectada.'},
  ];
  const findings = [];
  const lines = src.split(/\r?\n/);
  for (let i = 0; i < lines.length; i += 1) {
    for (const rule of rules) {
      if (rule.regex.test(lines[i])) {
        findings.push({id: rule.id, severity: rule.severity, line: i + 1, message: rule.message});
      }
    }
  }
  const hasHigh = findings.some((f) => f.severity === 'alta');
  const hasMed = findings.some((f) => f.severity === 'media');
  return {
    risk: hasHigh ? 'rojo' : hasMed ? 'amarillo' : 'verde',
    count: findings.length,
    findings: findings.slice(0, 25),
  };
}

const LEGAL_CHECKLISTS = {
  CO: {country: 'Colombia', framework: 'Ley 1581 de 2012 (Habeas Data)', checks: ['Política de tratamiento publicada', 'Autorización expresa del titular', 'Canal para consultas y reclamos', 'Finalidad clara y temporalidad']},
  US: {country: 'Estados Unidos', framework: 'CCPA/CPRA y guías FTC', checks: ['Aviso de privacidad claro', 'Opción de no vender/compartir datos', 'Derecho de borrado y acceso', 'Seguridad razonable de credenciales']},
  VE: {country: 'Venezuela', framework: 'Constitución Art. 28 / principios de privacidad', checks: ['Consentimiento informado', 'Finalidad legítima del dato', 'Resguardo contra acceso no autorizado']},
  UK: {country: 'Reino Unido', framework: 'UK GDPR / DPA 2018', checks: ['Base legal documentada', 'Aviso de cookies y rastreo', 'Plazo de respuesta a derechos (1 mes)', 'Evaluación de impacto si aplica']},
  EU: {country: 'Unión Europea', framework: 'RGPD / GDPR', checks: ['Minimización de datos', 'Consentimiento verificable', 'Registro de actividades de tratamiento', 'Notificación de brechas en 72 h']},
  CN: {country: 'China', framework: 'PIPL', checks: ['Consentimiento separado para datos sensibles', 'Aviso claro de transferencia', 'Almacenamiento y acceso restringido']},
};

/** Lista legal rápida multipaís (solo informativo/educativo) */
export function legalChecklist(country = 'CO') {
  const code = String(country || 'CO').toUpperCase();
  const entry = LEGAL_CHECKLISTS[code] || LEGAL_CHECKLISTS.CO;
  return {code: LEGAL_CHECKLISTS[code] ? code : 'CO', ...entry, disclaimer: 'Informativo y educativo; no sustituye asesoría legal.'};
}

/** Medición real de peso, conteo y tipos en una carpeta segura del proyecto */
export function measureFilesPerf(projectRoot, relDir = '.') {
  const {absPath: absRoot} = resolveSafeProjectPath(projectRoot, relDir || '.');
  if (!fs.existsSync(absRoot) || !fs.statSync(absRoot).isDirectory()) {
    throw new Error('La carpeta indicada no existe.');
  }
  let fileCount = 0;
  let totalBytes = 0;
  const byExt = {};
  const queue = [absRoot];
  while (queue.length > 0 && fileCount < 1000) {
    const cur = queue.shift();
    let entries;
    try {
      entries = fs.readdirSync(cur, {withFileTypes: true});
    } catch {
      continue;
    }
    for (const entry of entries) {
      if (SKIP_DIRS.has(entry.name)) continue;
      const abs = path.join(cur, entry.name);
      const rel = path.relative(path.resolve(projectRoot), abs).replace(/\\/g, '/');
      if (entry.isDirectory()) {
        if (!isSensitiveForRead(rel)) queue.push(abs);
        continue;
      }
      if (!entry.isFile() || isSensitiveForRead(rel)) continue;
      try {
        const size = fs.statSync(abs).size;
        fileCount += 1;
        totalBytes += size;
        const ext = path.extname(entry.name).toLowerCase() || '(sin ext)';
        byExt[ext] = (byExt[ext] || 0) + size;
      } catch {
        // Ignorar archivo ilegible
      }
    }
  }
  const topTypes = Object.entries(byExt)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 6)
    .map(([ext, bytes]) => ({ext, kb: Number((bytes / 1024).toFixed(1))}));
  return {
    directory: path.relative(path.resolve(projectRoot), absRoot).replace(/\\/g, '/') || '.',
    fileCount,
    totalKb: Number((totalBytes / 1024).toFixed(1)),
    topTypes,
  };
}

/** Resumen estadístico offline para Bolsa de Valores */
export function analyzeBolsaSeries(rawValues) {
  const nums = String(rawValues ?? '')
    .split(/[\s,;]+/)
    .map((s) => Number(s))
    .filter((n) => Number.isFinite(n) && n > 0);
  if (nums.length < 2) {
    const maybeSanitized = sanitizeStockQuote(rawValues);
    if (maybeSanitized) {
      return {mode: 'quote', quote: maybeSanitized, disclaimer: 'Fines educativos; no es asesoría financiera.'};
    }
    throw new Error('Pasa al menos 2 precios positivos separados por coma.');
  }
  const min = Math.min(...nums);
  const max = Math.max(...nums);
  const mean = nums.reduce((a, b) => a + b, 0) / nums.length;
  const returnPct = ((nums[nums.length - 1] - nums[0]) / nums[0]) * 100;
  const returns = [];
  for (let i = 1; i < nums.length; i += 1) {
    returns.push((nums[i] - nums[i - 1]) / nums[i - 1]);
  }
  const rMean = returns.reduce((a, b) => a + b, 0) / returns.length;
  const variance = returns.reduce((a, r) => a + (r - rMean) ** 2, 0) / returns.length;
  const volatilityPct = Math.sqrt(variance) * 100;
  return {
    count: nums.length,
    min: Number(min.toFixed(2)),
    max: Number(max.toFixed(2)),
    mean: Number(mean.toFixed(2)),
    returnPct: Number(returnPct.toFixed(2)),
    volatilityPct: Number(volatilityPct.toFixed(2)),
    disclaimer: 'Fines educativos; no es asesoría financiera.',
  };
}

/** Lee la guía compartida de Aprende (ruta fija dentro del proyecto, sin debilitar el bloqueo de data/) */
export function readLearningKnowledge(projectRoot, query = '', group = '') {
  const rootReal = fs.realpathSync(path.resolve(projectRoot));
  const fixedPath = path.join(rootReal, 'src', 'data', 'learning-knowledge.json');
  if (!fs.existsSync(fixedPath)) {
    throw new Error('No se encontró la guía compartida src/data/learning-knowledge.json.');
  }
  const targetReal = fs.realpathSync(fixedPath);
  if (!targetReal.startsWith(rootReal + path.sep)) {
    throw new Error('Acceso bloqueado fuera de la carpeta del proyecto.');
  }
  const raw = JSON.parse(fs.readFileSync(targetReal, 'utf8'));
  const entries = Array.isArray(raw) ? raw : [];
  const g = String(group || '').trim().toLowerCase();
  const q = String(query || '').trim().toLowerCase();
  const filtered = entries.filter((item) => {
    if (g && g !== 'all' && String(item.group || '').toLowerCase() !== g) return false;
    if (!q) return true;
    const hay = `${item.id || ''} ${item.title || ''} ${item.summary || ''} ${item.keyFact || ''} ${item.group || ''}`.toLowerCase();
    return hay.includes(q);
  });
  return {
    total: entries.length,
    count: filtered.length,
    lessons: filtered.map((item) => ({
      id: item.id,
      group: item.group,
      title: item.title,
      summary: item.summary,
      keyFact: item.keyFact,
      targetView: item.targetView,
    })),
  };
}

/** Ejecutador real unificado de herramientas de Blue Codet (con permisos y validación estricta) */
export async function executeBlueCodeTool({
  toolId,
  args = {},
  projectRoot,
  store,
  permissionLevel = 1,
  approvalGranted = false,
  internetEnabled = false,
  runDiagnosticsFn = null,
}) {
  const t0 = performance.now();
  const validated = validateToolCallJson({toolId, args}, ALLOWED_EXECUTABLE_TOOL_IDS);
  if (!validated.ok) {
    return {ok: false, toolId, speed: 'nivel_0', durationMs: 0, error: validated.error};
  }

  const call = validated.call;
  if (call.toolId === 'tool_optional_web' && !internetEnabled) {
    return {
      ok: false,
      toolId: call.toolId,
      speed: 'nivel_0',
      durationMs: 0,
      error: 'Consulta web bloqueada: internet opcional está apagado.',
    };
  }

  const spec = EXECUTABLE_TOOLS_CATALOG.find((t) => t.id === call.toolId);
  if (!spec) {
    return {
      ok: false,
      toolId: call.toolId,
      speed: 'nivel_0',
      durationMs: 0,
      error: `La herramienta "${call.toolId}" aún no tiene ejecutor local habilitado.`,
    };
  }

  if (permissionLevel < spec.minPermission) {
    return {
      ok: false,
      toolId: call.toolId,
      speed: spec.speed,
      durationMs: 0,
      error: `Se requiere permiso nivel ${spec.minPermission} para ejecutar "${spec.name}".`,
    };
  }

  if (spec.requiresApproval && !approvalGranted) {
    return {
      ok: false,
      needsApproval: true,
      toolId: call.toolId,
      speed: spec.speed,
      durationMs: 0,
      error: `"${spec.name}" requiere tu aprobación explícita antes de ejecutarse.`,
    };
  }

  try {
    let result;
    let summary;

    switch (call.toolId) {
      case 'repo_grep': {
        result = repoGrep(projectRoot, call.args.query, {
          subPath: call.args.path || call.args.subPath || '.',
          maxHits: Math.min(50, Math.max(1, Number(call.args.limit) || 20)),
        });
        summary = `${result.hits.length} coincidencia(s) en ${result.scannedFiles} archivo(s).`;
        break;
      }
      case 'repo_read_lines': {
        result = repoReadLines(
          projectRoot,
          call.args.filePath || call.args.path,
          call.args.startLine ?? 1,
          call.args.endLine ?? 100,
        );
        summary = `Leído ${result.file} (líneas ${result.startLine}–${result.endLine} de ${result.totalLines}).`;
        break;
      }
      case 'repo_map': {
        const map = buildProjectMap(projectRoot, Math.min(90, Math.max(10, Number(call.args.limit) || 60)));
        result = {map};
        summary = `Mapa BFS generado (${map.split('\n').filter(Boolean).length} entradas).`;
        break;
      }
      case 'tool_formatter': {
        result = formatSnippet(call.args.code || call.args.text || '', call.args.language || 'json', call.args.mode || 'beautify');
        summary = `Código ${result.language} procesado (${result.mode}).`;
        break;
      }
      case 'tool_converter': {
        result = convertSnippet(call.args.code || call.args.text || '', call.args.action || 'html_to_js');
        summary = `Conversión completada (${result.action}).`;
        break;
      }
      case 'tool_security_doctor': {
        const text = call.args.code || call.args.text || '';
        const fp = typeof call.args.filePath === 'string' ? call.args.filePath.trim() : '';
        if (!text && fp && /\.(pdf|gif|png|jpe?g|webp|bmp|tiff?|ico)$/i.test(fp)) {
          result = inspectProjectBinaryFile(projectRoot, fp);
          summary = `Revisión binaria (${result.verdict}): ${result.detectedFormat.toUpperCase()} · ${result.findings.length} alerta(s).`;
          break;
        }
        const source = text
          ? text
          : fp
            ? repoReadLines(projectRoot, fp, 1, 200).content
            : '';
        result = quickSecurityScan(source);
        summary = `Semáforo ${result.risk.toUpperCase()} (${result.count} hallazgo(s)).`;
        break;
      }
      case 'tool_legal_doctor': {
        result = legalChecklist(call.args.country || 'CO');
        summary = `Checklist ${result.country}: ${result.framework}.`;
        break;
      }
      case 'tool_files_perf': {
        result = measureFilesPerf(projectRoot, call.args.path || call.args.subPath || '.');
        summary = `${result.fileCount} archivos · ${result.totalKb} KB en "${result.directory}".`;
        break;
      }
      case 'tool_bolsa': {
        result = analyzeBolsaSeries(call.args.values || call.args.text || '');
        summary = result.mode === 'quote'
          ? 'Cotización sanitizada.'
          : `${result.count} datos · retorno ${result.returnPct}% · volatilidad ${result.volatilityPct}%.`;
        break;
      }
      case 'tool_memory_sqlite': {
        if (!store) throw new Error('Base de memoria no disponible.');
        if (call.args.action === 'save') {
          const item = store.addMemory({
            kind: call.args.kind || 'resumen',
            title: String(call.args.title || 'Nota del agente').slice(0, 120),
            content: redactSecrets(call.args.content || call.args.text || ''),
          });
          result = {saved: item};
          summary = `Memoria guardada (#${item.id}: ${item.title}).`;
        } else {
          const q = call.args.query || call.args.text || '';
          const hits = q ? store.searchMemoriesFts(q, Math.min(10, Number(call.args.limit) || 5)) : store.listMemories(5);
          result = {hits};
          summary = `${hits.length} recuerdo(s) encontrado(s) en SQLite FTS5.`;
        }
        break;
      }
      case 'tool_diagnostics': {
        if (typeof runDiagnosticsFn !== 'function') {
          throw new Error('Ejecutor de diagnóstico no conectado.');
        }
        const checks = await runDiagnosticsFn();
        const ok = Array.isArray(checks) && checks.every((c) => c.ok);
        result = {ok, checks};
        summary = ok ? 'Diagnóstico aprobado (0 errores).' : 'Diagnóstico detectó errores reales.';
        break;
      }
      case 'tool_proposals_git': {
        if (!store) throw new Error('Base de propuestas no disponible.');
        const relFile = call.args.filePath || call.args.path || '';
        const {absPath: abs, relPath: normalizedRel} = resolveSafeProjectPath(projectRoot, relFile);
        if (isProtected(normalizedRel) || isProtectedRealpath(projectRoot, abs)) {
          throw new Error('Ruta protegida: no se puede proponer cambio.');
        }
        const originalText = fs.existsSync(abs) ? fs.readFileSync(abs, 'utf8') : '';
        const proposedText = String(call.args.code ?? call.args.text ?? '');
        const diffText = buildUnifiedDiff(originalText, proposedText, normalizedRel);
        const proposal = store.createProposal({
          kind: 'mejora',
          title: String(call.args.title || `Ajuste en ${normalizedRel}`).slice(0, 120),
          explanation: String(call.args.content || 'Propuesta preparada desde el bucle del agente.').slice(0, 500),
          filePath: normalizedRel,
          originalText,
          proposedText,
          diffText,
        });
        result = {proposalId: proposal.id, filePath: normalizedRel, diffPreview: diffText.slice(0, 1200)};
        summary = `Propuesta #${proposal.id} lista para revisar (requiere nivel 3 para aplicar).`;
        break;
      }
      case 'tool_learning': {
        const q = String(call.args.query || call.args.text || '').trim();
        const group = String(call.args.kind || '').trim();
        const data = readLearningKnowledge(projectRoot, q, group);
        let savedMemory = null;
        if (call.args.action === 'save' && store && data.lessons.length > 0) {
          const top = data.lessons[0];
          savedMemory = store.addMemory({
            kind: 'resumen',
            title: `Aprendido: ${String(top.title).slice(0, 90)}`,
            content: redactSecrets(`${top.summary} (${top.keyFact})`),
          });
        }
        result = savedMemory ? {...data, savedMemoryId: savedMemory.id} : data;
        summary = savedMemory
          ? `${data.count} lección(es) de Aprende; guardada #${savedMemory.id} en memoria.`
          : `${data.count} de ${data.total} lección(es) de Aprende encontradas.`;
        break;
      }
      default:
        throw new Error(`Ejecutor no implementado para ${call.toolId}.`);
    }

    return {
      ok: true,
      toolId: call.toolId,
      speed: spec.speed,
      durationMs: Number((performance.now() - t0).toFixed(2)),
      result,
      summary,
    };
  } catch (err) {
    return {
      ok: false,
      toolId: call.toolId,
      speed: spec.speed,
      durationMs: Number((performance.now() - t0).toFixed(2)),
      error: err instanceof Error ? err.message : 'Error al ejecutar herramienta.',
    };
  }
}

/** Decide cuál de las 3 velocidades usar para ahorrar RAM y tiempo */
export function chooseModelTier({prompt, forceHeavy = false, level1Failed = false, cfg = {}}) {
  const clean = String(prompt ?? '').toLowerCase();
  const multiFile = /\b(m[uú]ltiples archivos|varios archivos|refactor|migrar|arquitectura)\b/.test(clean);
  if (forceHeavy || level1Failed || (multiFile && cfg.codeModel)) {
    return {
      speed: 'nivel_2',
      model: cfg.codeModel || cfg.model || 'nemotron-3-nano:4b',
      reason: level1Failed
        ? 'Escalado tras fallo en Nivel 1.'
        : 'Tarea compleja / multiarchivo bajo demanda.',
    };
  }
  return {
    speed: 'nivel_1',
    model: cfg.model || 'nemotron-3-nano:4b',
    reason: 'Modelo rápido para enrutar, explicar o editar un archivo.',
  };
}

/** Selector determinista Nivel 0 para intenciones claras de Blue Codet */
function detectDirectToolIntent(prompt) {
  const raw = String(prompt ?? '').trim();
  const lower = raw.toLowerCase();

  const grepMatch = /^(?:busca|buscar|grep)\s+["']?([^"'\n]{2,60})["']?(?:\s+en\s+([a-zA-Z0-9_./-]+))?/i.exec(raw);
  if (grepMatch) {
    return {toolId: 'repo_grep', args: {query: grepMatch[1].trim(), path: grepMatch[2] || '.'}};
  }

  const readMatch = /^(?:lee|leer|abre|abrir)\s+([a-zA-Z0-9_./-]+\.[a-zA-Z0-9]+)(?:\s+(\d+)\s*[-–:]\s*(\d+))?/i.exec(raw);
  if (readMatch) {
    return {
      toolId: 'repo_read_lines',
      args: {
        filePath: readMatch[1],
        startLine: readMatch[2] ? Number(readMatch[2]) : 1,
        endLine: readMatch[3] ? Number(readMatch[3]) : 80,
      },
    };
  }

  if (/\b(peso del proyecto|mis archivos|cu[aá]nto pesa|tama[ñn]o del proyecto)\b/.test(lower)) {
    return {toolId: 'tool_files_perf', args: {path: '.'}};
  }

  if (/\b(legal|ley 1581|gdpr|rgpd|ccpa|pipl)\b/.test(lower)) {
    const country = /\b(ee\.?\s*uu|us|usa|ccpa)\b/.test(lower)
      ? 'US'
      : /\b(eu|ue|gdpr|rgpd)\b/.test(lower)
        ? 'EU'
        : /\b(uk|reino unido)\b/.test(lower)
          ? 'UK'
          : /\b(ve|venezuela)\b/.test(lower)
            ? 'VE'
            : /\b(cn|china|pipl)\b/.test(lower)
              ? 'CN'
              : 'CO';
    return {toolId: 'tool_legal_doctor', args: {country}};
  }

  if (/\b(diagn[oó]stico|correr pruebas|ejecutar pruebas|revisar tipos|tsc)\b/.test(lower)) {
    return {toolId: 'tool_diagnostics', args: {}};
  }

  const bolsaMatch = /(?:bolsa|analiza precios|serie)\s*[:\-]\s*([0-9.,\s]+)/i.exec(raw);
  if (bolsaMatch) {
    return {toolId: 'tool_bolsa', args: {values: bolsaMatch[1].trim()}};
  }

  const secMatch = /(?:revisa seguridad|escanear|seguridad)\s*[:\-]\s*(.+)$/is.exec(raw);
  if (secMatch) {
    return {toolId: 'tool_security_doctor', args: {code: secMatch[1].trim()}};
  }

  const fmtMatch = /(?:formatea|formatear|minifica|minificar)\s+(json|css|js|html)\s*[:\-]\s*(.+)$/is.exec(raw);
  if (fmtMatch) {
    return {
      toolId: 'tool_formatter',
      args: {
        language: fmtMatch[1].toLowerCase(),
        mode: lower.startsWith('minif') ? 'minify' : 'beautify',
        code: fmtMatch[2].trim(),
      },
    };
  }

  const learnMatch = /\b(?:aprende|aprender|lecciones?|novedades)\b(?:\s+(?:de|sobre))?\s*([^\n]{0,60})/i.exec(raw);
  if (learnMatch) {
    const cleaned = learnMatch[1]
      .replace(/^(?:el|la|los|las|un|una|todo|sobre|de)\s+/i, '')
      .trim();
    return {toolId: 'tool_learning', args: cleaned.length >= 2 ? {query: cleaned} : {}};
  }

  return null;
}

/**
 * Bucle corto acotado (máx. 1–6 pasos):
 * Entender -> Buscar/Leer -> Ejecutar herramienta real -> Verificar -> Guardar/Deshacer.
 */
export async function runAgentLoop({
  prompt,
  projectRoot,
  store,
  cfg = {},
  approvalGranted = false,
  maxSteps = 5,
  callModelFn = null,
  runDiagnosticsFn = null,
  socraticEnabled = undefined,
  socraticBudget = null,
  referenceContext = '',
}) {
  const safePrompt = redactSecrets(String(prompt ?? '').trim()).slice(0, 4000);
  const safeReferenceContext = redactSecrets(String(referenceContext ?? '').trim()).slice(0, 1200);
  const cappedMaxSteps = Math.max(1, Math.min(6, Math.floor(Number(maxSteps || cfg.maxLoopSteps || 5))));
  const useSocraticFlag =
    typeof socraticEnabled === 'boolean' ? socraticEnabled : Boolean(cfg.socraticEnabled);
  const budget = socraticBudget instanceof SocraticBudget ? socraticBudget : new SocraticBudget();
  let modeDecision = needsSocratic(safePrompt, false);
  const trace = [];
  let stepsUsed = 0;

  if (!safePrompt) {
    return {
      ok: false,
      speed: 'nivel_0',
      modelUsed: 'ninguno',
      stepsUsed: 0,
      maxSteps: cappedMaxSteps,
      verified: false,
      answer: 'Escribe una tarea para el agente.',
      trace,
    };
  }

  const projectMap = buildProjectMap(projectRoot, 55);
  const stats = store ? store.getStats() : null;

  // Paso 1: Entender por atajo Nivel 0 (0 ms LLM)
  stepsUsed += 1;
  const tRoute = performance.now();
  const fast = tryDeterministicRoute(safePrompt, {store, projectMap, stats});
  if (fast.handled) {
    trace.push({
      step: stepsUsed,
      stage: 'entender',
      speed: 'nivel_0',
      tool: fast.kind,
      status: 'ok',
      durationMs: Number((performance.now() - tRoute).toFixed(2)),
      summary: `Resuelto directo sin modelo (${fast.kind}).`,
    });
    return {
      ok: true,
      speed: 'nivel_0',
      modelUsed: 'codigo-exacto',
      stepsUsed,
      maxSteps: cappedMaxSteps,
      verified: true,
      answer: fast.answer,
      trace,
    };
  }

  const directCall = detectDirectToolIntent(safePrompt);
  if (directCall) {
    trace.push({
      step: stepsUsed,
      stage: 'entender',
      speed: 'nivel_0',
      tool: directCall.toolId,
      status: 'ok',
      durationMs: Number((performance.now() - tRoute).toFixed(2)),
      summary: `Intención exacta detectada -> ${directCall.toolId}.`,
    });

    if (stepsUsed < cappedMaxSteps) {
      stepsUsed += 1;
      const execRes = await executeBlueCodeTool({
        toolId: directCall.toolId,
        args: directCall.args,
        projectRoot,
        store,
        permissionLevel: cfg.permissionLevel || 1,
        approvalGranted,
        internetEnabled: Boolean(cfg.internetEnabled),
        runDiagnosticsFn,
      });

      trace.push({
        step: stepsUsed,
        stage: 'ejecutar',
        speed: execRes.speed,
        tool: execRes.toolId,
        status: execRes.ok ? 'ok' : execRes.needsApproval ? 'requiere_aprobacion' : 'error',
        durationMs: execRes.durationMs,
        summary: execRes.ok ? execRes.summary : execRes.error,
      });

      if (execRes.needsApproval) {
        return {
          ok: false,
          needsApproval: true,
          speed: 'nivel_0',
          modelUsed: 'codigo-exacto',
          stepsUsed,
          maxSteps: cappedMaxSteps,
          verified: false,
          answer: execRes.error,
          trace,
          pendingTool: directCall,
        };
      }

      if (execRes.ok) {
        const prettyResult =
          typeof execRes.result === 'string'
            ? execRes.result
            : JSON.stringify(execRes.result, null, 2).slice(0, 2600);
        return {
          ok: true,
          speed: 'nivel_0',
          modelUsed: 'codigo-exacto',
          stepsUsed,
          maxSteps: cappedMaxSteps,
          verified: true,
          answer: `${execRes.summary}\n\n${prettyResult}`,
          toolResult: execRes.result,
          trace,
        };
      }
      return {
        ok: false,
        speed: 'nivel_0',
        modelUsed: 'codigo-exacto',
        stepsUsed,
        maxSteps: cappedMaxSteps,
        verified: false,
        answer: execRes.error,
        trace,
      };
    }
  }

  // Sin modelo conectado: devuelve plan de pasos pequeños y soluciones previas (honesto, sin inventar)
  const stepsPlan = planSmallSteps(safePrompt);
  const similarSols = store ? findSimilarSolutions(store, safePrompt, 2) : [];
  if (typeof callModelFn !== 'function') {
    trace.push({
      step: stepsUsed,
      stage: 'entender',
      speed: 'nivel_0',
      tool: 'plan_pasos_pequenos',
      status: 'ok',
      durationMs: Number((performance.now() - tRoute).toFixed(2)),
      summary: `Plan preparado (${stepsPlan.length} pasos); Ollama no fue llamado.`,
    });
    return {
      ok: true,
      speed: 'nivel_0',
      modelUsed: 'planificador-local',
      stepsUsed,
      maxSteps: cappedMaxSteps,
      verified: false,
      answer: [
        'Plan en pasos pequeños (sin despertar a Ollama):',
        ...stepsPlan.map((s) => `${s.step}. ${s.title}`),
        similarSols.length
          ? `\nSoluciones parecidas en memoria:\n${similarSols.map((s) => `- ${s.title}`).join('\n')}`
          : '',
      ]
        .filter(Boolean)
        .join('\n'),
      trace,
    };
  }

  // Bucle híbrido Nivel 1 -> Nivel 2 (solo si el modelo local falla verificación o es multiarchivo)
  let tier = chooseModelTier({prompt: safePrompt, cfg});
  let verifyAttempts = 0;
  let lastObservation = '';
  let lastToolError = false;
  let finalAnswer = '';
  let verified = false;

  while (stepsUsed < cappedMaxSteps) {
    stepsUsed += 1;
    modeDecision = needsSocratic(safePrompt, lastToolError);
    const tModel = performance.now();
    const rawReply = await callModelFn({
      model: tier.model,
      speed: tier.speed,
      prompt: safePrompt,
      observation: lastObservation,
      projectMap,
      similarSolutions: similarSols,
      toolsCatalog: EXECUTABLE_TOOLS_CATALOG.map((t) => ({id: t.id, purpose: t.purpose})),
      step: stepsUsed,
      maxSteps: cappedMaxSteps,
      socraticEnabled: useSocraticFlag,
      modeDecision,
      socraticBudget: budget,
      referenceContext: safeReferenceContext,
    });
    const modelMs = Number((performance.now() - tModel).toFixed(2));

    // Si el modelo respondió con una llamada JSON de herramienta, validarla y ejecutarla
    let parsedCall = null;
    try {
      const trimmed = String(rawReply || '').trim();
      if (trimmed.startsWith('{') && trimmed.endsWith('}')) {
        const obj = JSON.parse(trimmed);
        if (obj && typeof obj.toolId === 'string') parsedCall = obj;
      }
    } catch {
      parsedCall = null;
    }

    if (parsedCall) {
      const execRes = await executeBlueCodeTool({
        toolId: parsedCall.toolId,
        args: parsedCall.args || {},
        projectRoot,
        store,
        permissionLevel: cfg.permissionLevel || 1,
        approvalGranted,
        internetEnabled: Boolean(cfg.internetEnabled),
        runDiagnosticsFn,
      });
      trace.push({
        step: stepsUsed,
        stage: execRes.toolId === 'tool_diagnostics' ? 'verificar' : 'ejecutar',
        speed: tier.speed,
        tool: execRes.toolId,
        status: execRes.ok ? 'ok' : execRes.needsApproval ? 'requiere_aprobacion' : 'error',
        durationMs: Number((modelMs + execRes.durationMs).toFixed(2)),
        summary: execRes.ok ? execRes.summary : execRes.error,
      });

      if (execRes.needsApproval) {
        return {
          ok: false,
          needsApproval: true,
          speed: tier.speed,
          modelUsed: tier.model,
          stepsUsed,
          maxSteps: cappedMaxSteps,
          verified: false,
          answer: execRes.error,
          pendingTool: parsedCall,
          trace,
        };
      }

      if (execRes.toolId === 'tool_diagnostics') {
        verifyAttempts += 1;
        const decision = evaluateVerifyAttempt(verifyAttempts, Boolean(execRes.result?.ok), 2);
        if (decision.action === 'keep') {
          verified = true;
          finalAnswer = `Verificado con ${tier.model}: ${execRes.summary}`;
          break;
        }
        if (decision.action === 'revert') {
          finalAnswer = `No pasó las pruebas tras ${verifyAttempts} intentos. Conviene deshacer el cambio con el respaldo atómico.`;
          break;
        }
        // Escala a Nivel 2 si existe modelo de código para el reintento
        tier = chooseModelTier({prompt: safePrompt, level1Failed: true, cfg});
      }

      lastToolError = !execRes.ok;
      lastObservation = execRes.ok
        ? `Resultado de ${execRes.toolId}: ${JSON.stringify(execRes.result).slice(0, 1400)}`
        : `Error de ${execRes.toolId}: ${execRes.error}`;
      continue;
    }

    if (useSocraticFlag && modeDecision.socratic && looksLikeQuestion(rawReply)) {
      budget.consume();
    }

    trace.push({
      step: stepsUsed,
      stage: 'guardar',
      speed: tier.speed,
      tool: tier.model,
      status: 'ok',
      durationMs: modelMs,
      summary: `Respuesta final en ${tier.speed}.`,
    });
    finalAnswer = redactSecrets(String(rawReply || '').trim());
    break;
  }

  if (verified && store && finalAnswer) {
    store.addMemory({
      kind: 'solucion',
      title: `Verificado: ${safePrompt.slice(0, 60)}`,
      content: `${finalAnswer.slice(0, 260)}`,
    });
  }

  return {
    ok: Boolean(finalAnswer),
    speed: tier.speed,
    modelUsed: tier.model,
    stepsUsed,
    maxSteps: cappedMaxSteps,
    verified,
    answer: finalAnswer || 'Se alcanzó el límite de pasos del bucle sin respuesta final.',
    socratic: {
      enabled: useSocraticFlag,
      active: useSocraticFlag && modeDecision.socratic,
      reason: modeDecision.reason,
      budget: budget.snapshot(),
    },
    trace,
  };
}

/** Suite ampliada de 25 tareas locales reales (sin tocar la BD real ni despertar a Ollama) */
export async function runExpandedBenchmark({projectRoot = '.', store, socraticEnabled = false}) {
  const startRss = process.memoryUsage().rss;
  const tStart = performance.now();
  const results = [];

  const runTask = async (name, fn) => {
    const t0 = performance.now();
    let ok = false;
    try {
      ok = Boolean(await fn());
    } catch {
      ok = false;
    }
    results.push({name, ok, ms: Number((performance.now() - t0).toFixed(2))});
  };

  await runTask('1. Ocultar secretos y tokens', () => !redactSecrets('api_key=abc123456789').includes('abc123456789'));
  await runTask('2. Bloquear escape ../ fuera del proyecto', () => {
    try {
      resolveSafeProjectPath(projectRoot, '../fuera.txt');
      return false;
    } catch {
      return true;
    }
  });
  await runTask('3. Validar JSON de herramienta permitido', () => validateToolCallJson({toolId: 'repo_grep', args: {query: 'HomeView'}}, ALLOWED_EXECUTABLE_TOOL_IDS).ok);
  await runTask('4. Bloquear __proto__ en args', () => !validateToolCallJson('{"toolId":"repo_grep","args":{"__proto__":"x"}}', ALLOWED_EXECUTABLE_TOOL_IDS).ok);
  await runTask('5. Bloquear tool_controllers (USB/HID)', () => !validateToolCallJson({toolId: 'tool_controllers', args: {}}, ALLOWED_EXECUTABLE_TOOL_IDS).ok);
  await runTask('6. Cálculo aritmético exacto sin LLM', () => evaluateSafeArithmetic('(12 + 8) * 3') === 60);
  await runTask('7. Planificar tarea en pasos pequeños', () => planSmallSteps('Buscar; editar; probar').length === 3);
  await runTask('8. Reintento máx. 2 y revertir', () => evaluateVerifyAttempt(1, false, 2).action === 'retry' && evaluateVerifyAttempt(2, false, 2).shouldRevert);
  await runTask('9. Diferencia unificada exacta', () => buildUnifiedDiff('a\nb', 'a\nc', 'x.ts').includes('-b'));
  await runTask('10. Mapa BFS incluye package.json', () => buildProjectMap(projectRoot, 40).includes('package.json'));
  await runTask('11. repo_grep encuentra símbolo real', () => repoGrep(projectRoot, 'validateToolCallJson', {subPath: 'server', maxHits: 5}).hits.length >= 1);
  await runTask('12. repo_read_lines lee rango exacto', () => repoReadLines(projectRoot, 'package.json', 1, 10).startLine === 1);
  await runTask('13. repo_read_lines bloquea .env', () => {
    try {
      repoReadLines(projectRoot, '.env', 1, 5);
      return false;
    } catch {
      return true;
    }
  });
  await runTask('14. tool_formatter ordena JSON', () => formatSnippet('{"a":1,"b":2}', 'json', 'beautify').output.includes('\n  "a": 1'));
  await runTask('15. tool_formatter rechaza JSON inválido', () => {
    try {
      formatSnippet('{malo}', 'json');
      return false;
    } catch {
      return true;
    }
  });
  await runTask('16. tool_converter extrae style/script', () => convertSnippet('<style>a{}</style><p>hi</p>', 'extract_assets').css === 'a{}');
  await runTask('17. tool_security_doctor detecta eval()', () => quickSecurityScan('eval("1+1")').risk === 'rojo');
  await runTask('18. tool_security_doctor da verde a código sano', () => quickSecurityScan('const x = 1 + 2;').risk === 'verde');
  await runTask('19. tool_legal_doctor devuelve Ley 1581 CO', () => legalChecklist('CO').framework.includes('1581'));
  await runTask('20. tool_files_perf mide carpeta server/', () => measureFilesPerf(projectRoot, 'server').fileCount >= 5);
  await runTask('21. tool_bolsa calcula retorno/volatilidad', () => analyzeBolsaSeries('100, 110, 105').returnPct === 5);
  await runTask('22. tool_optional_web bloqueado sin internet', async () => {
    const r = await executeBlueCodeTool({toolId: 'tool_optional_web', args: {}, projectRoot, store, internetEnabled: false});
    return !r.ok && r.error.includes('internet');
  });
  await runTask('23. tool_diagnostics exige aprobación', async () => {
    const r = await executeBlueCodeTool({toolId: 'tool_diagnostics', args: {}, projectRoot, store, approvalGranted: false});
    return !r.ok && r.needsApproval === true;
  });
  await runTask('24. Escalado de velocidad Nivel 1 -> Nivel 2', () => chooseModelTier({prompt: 'x', level1Failed: true, cfg: {model: 'm1', codeModel: 'm2'}}).speed === 'nivel_2');
  await runTask('25. Bucle Nivel 0 ejecuta grep directo', async () => {
    const r = await runAgentLoop({prompt: 'busca package.json', projectRoot, store, maxSteps: 5, socraticEnabled});
    return r.ok && r.speed === 'nivel_0' && r.stepsUsed <= 5;
  });

  const totalMs = Number((performance.now() - tStart).toFixed(2));
  const endRss = process.memoryUsage().rss;
  const passed = results.filter((r) => r.ok).length;

  return {
    socraticEnabled: Boolean(socraticEnabled),
    passed,
    total: results.length,
    totalMs,
    rssMb: Number((endRss / (1024 * 1024)).toFixed(1)),
    rssDeltaMb: Number(((endRss - startRss) / (1024 * 1024)).toFixed(2)),
    results,
  };
}
