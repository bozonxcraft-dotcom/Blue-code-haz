import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';

const MAX_ENTRY_JS_GZIP_BYTES = 200 * 1024;
// Opción A: precache offline completo de zip.js, jsQR y los 3 Web Workers; firebase-sdk-*.js y vendor/libarchive/ quedan fuera del precache
const MAX_TOTAL_PRECACHE_BYTES = 2.0 * 1024 * 1024;
const DIST_DIR = path.resolve('dist');
const ASSETS_DIR = path.join(DIST_DIR, 'assets');

const REQUIRED_PUBLIC_FILES = ['_headers', '_redirects', 'health.json', 'robots.txt', 'sw.js', 'manifest.webmanifest'];
const PLACEHOLDER_REGEX = /\[\[/;

function fail(msg) {
  console.error(`ERROR [check-budget]: ${msg}`);
  process.exitCode = 1;
}

function formatKb(bytes) {
  return `${(bytes / 1024).toFixed(2)} KB`;
}

function walkFiles(dir, out = []) {
  if (!fs.existsSync(dir)) return out;
  for (const entry of fs.readdirSync(dir, {withFileTypes: true})) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      walkFiles(full, out);
    } else {
      out.push(full);
    }
  }
  return out;
}

if (!fs.existsSync(DIST_DIR)) {
  fail('La carpeta dist/ no existe. Ejecuta "npm run build" primero.');
  process.exit(1);
}

// 1. Verificar archivos de infraestructura y PWA en dist/
for (const file of REQUIRED_PUBLIC_FILES) {
  const target = path.join(DIST_DIR, file);
  if (!fs.existsSync(target)) {
    fail(`Falta archivo requerido en dist/: ${file}`);
  }
}

// 1b. Verificar guía compartida de Aprende (evita que vuelva a faltar en silencio)
const learningKnowledgePath = path.resolve('src/data/learning-knowledge.json');
if (!fs.existsSync(learningKnowledgePath)) {
  fail('Falta src/data/learning-knowledge.json (necesario para Aprende y tool_learning del agente).');
} else {
  try {
    const parsed = JSON.parse(fs.readFileSync(learningKnowledgePath, 'utf8'));
    if (!Array.isArray(parsed) || parsed.length === 0) {
      fail('src/data/learning-knowledge.json debe ser un arreglo JSON no vacío.');
    }
  } catch {
    fail('src/data/learning-knowledge.json no contiene JSON válido.');
  }
}

// 2. Verificar presupuesto de JS inicial gzip (Guía §16.1 DOD6)
if (!fs.existsSync(ASSETS_DIR)) {
  fail('La carpeta dist/assets/ no existe.');
} else {
  const assetFiles = fs.readdirSync(ASSETS_DIR);
  const entryJsFiles = assetFiles.filter((name) => /^index-.*\.js$/.test(name));

  if (entryJsFiles.length === 0) {
    fail('No se encontró el chunk inicial index-*.js en dist/assets/.');
  }

  for (const name of entryJsFiles) {
    const raw = fs.readFileSync(path.join(ASSETS_DIR, name));
    const gzipSize = zlib.gzipSync(raw).length;
    console.log(`JS inicial ${name}: ${formatKb(raw.length)} raw | ${formatKb(gzipSize)} gzip`);
    if (gzipSize > MAX_ENTRY_JS_GZIP_BYTES) {
      fail(
        `El JS inicial (${formatKb(gzipSize)} gzip) supera el presupuesto de ${formatKb(MAX_ENTRY_JS_GZIP_BYTES)} gzip.`,
      );
    }
  }

  let totalRaw = 0;
  for (const file of walkFiles(DIST_DIR)) {
    const rel = path.relative(DIST_DIR, file).replace(/\\/g, '/');
    if (
      rel.startsWith('assets/aistudio/') ||
      rel.startsWith('assets/firebase-sdk-') ||
      rel.startsWith('vendor/libarchive/') ||
      rel === 'health.json' ||
      rel === 'og-image.png'
    ) continue;
    const ext = path.extname(file).toLowerCase();
    if (['.js', '.css', '.html', '.ico', '.png', '.svg', '.woff2'].includes(ext)) {
      totalRaw += fs.statSync(file).size;
    }
  }
  console.log(`Peso total precacheable (estáticos dist/): ${formatKb(totalRaw)}`);
  if (totalRaw > MAX_TOTAL_PRECACHE_BYTES) {
    fail(
      `El peso total (${formatKb(totalRaw)}) supera el límite de ${formatKb(MAX_TOTAL_PRECACHE_BYTES)}.`,
    );
  }
}

// 3. Verificar ausencia de marcadores [[...]] en archivos publicados (Guía §16.1 DOD15)
const scanRoots = ['src', 'public', 'index.html'];
const scanExts = new Set(['.html', '.md', '.tsx', '.jsx', '.vue', '.ts', '.js', '.json']);
let placeholdersFound = 0;

for (const root of scanRoots) {
  const resolved = path.resolve(root);
  if (!fs.existsSync(resolved)) continue;
  const files = fs.statSync(resolved).isDirectory() ? walkFiles(resolved) : [resolved];
  for (const file of files) {
    if (!scanExts.has(path.extname(file).toLowerCase())) continue;
    const text = fs.readFileSync(file, 'utf8');
    // Ignorar generadores de plantillas legales/educativas donde [[...]] evita inventar datos del usuario
    const INTENTIONAL_TEMPLATE_FILES = new Set([
      'securityDoctor.ts',
      'legalDoctor.ts',
      'LegalDoctorView.tsx',
      'toolbox.ts',
    ]);
    if (INTENTIONAL_TEMPLATE_FILES.has(path.basename(file))) continue;
    const lines = text.split(/\r?\n/);
    for (let i = 0; i < lines.length; i += 1) {
      if (PLACEHOLDER_REGEX.test(lines[i])) {
        const rel = path.relative(process.cwd(), file);
        if (!lines[i].includes('\\\\[') && !lines[i].includes('[["') && !lines[i].includes("[['")) {
          // Permitir listas/arrays anidados de código JS/TS (p. ej. [[1, 2]])
          if (/\[{2}[\w\s'".,$+-]/.test(lines[i]) && !/\[\[[A-Z_a-z0-9\s-]+\]\]/.test(lines[i])) {
            continue;
          }
          if (/\[\[[A-Z_a-z0-9\s-]+\]\]/.test(lines[i])) {
            fail(`Posible marcador sin completar en ${rel}:${i + 1}: ${lines[i].trim()}`);
            placeholdersFound += 1;
          }
        }
      }
    }
  }
}

if (placeholdersFound === 0) {
  console.log('Marcadores [[...]] pendientes: 0');
}

// 4. Verificar ausencia de archivos sensibles en dist/ (Guía §5.1 SEC17)
const forbiddenPatterns = [
  /^\.env/,
  /\.bak$/i,
  /\.sql$/i,
  /\.pem$/i,
  /\.key$/i,
  /\.zip$/i,
  /\.md$/i,
  /^clave\.json$/i,
  /serviceAccount.*\.json$/i,
  /firebase-adminsdk.*\.json$/i,
];
for (const file of walkFiles(DIST_DIR)) {
  const name = path.basename(file);
  if (forbiddenPatterns.some((re) => re.test(name))) {
    fail(`Archivo sensible o de respaldo detectado en dist/: ${path.relative(DIST_DIR, file)}`);
  }
}

if (process.exitCode && process.exitCode !== 0) {
  process.exit(process.exitCode);
}

console.log('OK [check-budget]: presupuesto, cabeceras PWA, marcadores e higiene de dist/ aprobados.');
