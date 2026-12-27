/**
 * Analizador estático 100% local de enlaces entre archivos cargados.
 * Detecta referencias reales (import, export, require, src, href, url(), fetch, markdown)
 * sin ejecutar código ni salir del navegador.
 */

export type FileLinkKind = 'script' | 'estilo' | 'import' | 'recurso' | 'enlace' | 'fetch';

export interface AnalyzableFile {
  id: string;
  name: string;
  path: string;
  extension: string;
  size: number;
  content: string;
}

export interface FileGraphNode {
  id: string;
  name: string;
  path: string;
  extension: string;
  size: number;
  group: 'html' | 'css' | 'js' | 'data' | 'media' | 'other';
  inDegree: number;
  outDegree: number;
}

export interface FileGraphEdge {
  from: string;
  to: string;
  kind: FileLinkKind;
  rawRef: string;
}

export interface FileLinkGraph {
  nodes: FileGraphNode[];
  edges: FileGraphEdge[];
  totalLinks: number;
}

export const MAX_LINK_FILES = 160;

const JS_EXTENSIONS = new Set(['.js', '.mjs', '.cjs', '.ts', '.tsx', '.jsx']);
const HTML_EXTENSIONS = new Set(['.html', '.htm', '.xml', '.svg']);
const CSS_EXTENSIONS = new Set(['.css', '.scss', '.less']);
const DATA_EXTENSIONS = new Set(['.json', '.yml', '.yaml', '.obj', '.csv', '.txt', '.md', '.markdown']);
const MEDIA_EXTENSIONS = new Set(['.png', '.jpg', '.jpeg', '.webp', '.gif', '.ico', '.avif', '.woff', '.woff2', '.ttf', '.mp3', '.mp4']);

function classifyGroup(ext: string): FileGraphNode['group'] {
  const e = ext.toLowerCase();
  if (HTML_EXTENSIONS.has(e)) return 'html';
  if (CSS_EXTENSIONS.has(e)) return 'css';
  if (JS_EXTENSIONS.has(e)) return 'js';
  if (DATA_EXTENSIONS.has(e)) return 'data';
  if (MEDIA_EXTENSIONS.has(e)) return 'media';
  return 'other';
}

export function normalizePosixPath(input: string): string {
  const cleaned = input
    .replace(/\\/g, '/')
    .split('#')[0]
    .split('?')[0]
    .trim();

  const parts = cleaned.split('/');
  const resolved: string[] = [];
  for (let i = 0; i < parts.length; i += 1) {
    const seg = parts[i];
    if (!seg || seg === '.') continue;
    if (seg === '..') {
      resolved.pop();
    } else {
      resolved.push(seg);
    }
  }
  return resolved.join('/');
}

function dirOf(path: string): string {
  const norm = normalizePosixPath(path);
  const idx = norm.lastIndexOf('/');
  return idx === -1 ? '' : norm.slice(0, idx);
}

function stripRootFolder(path: string): string {
  const norm = normalizePosixPath(path);
  const idx = norm.indexOf('/');
  return idx === -1 ? norm : norm.slice(idx + 1);
}

function isLocalRef(raw: string): boolean {
  const r = raw.trim();
  if (!r || r.length > 260) return false;
  if (
    r.startsWith('http://') ||
    r.startsWith('https://') ||
    r.startsWith('//') ||
    r.startsWith('data:') ||
    r.startsWith('blob:') ||
    r.startsWith('mailto:') ||
    r.startsWith('tel:') ||
    r.startsWith('javascript:') ||
    r.startsWith('#')
  ) {
    return false;
  }
  return true;
}

interface RawRef {
  target: string;
  kind: FileLinkKind;
}

function extractRefs(content: string, ext: string): RawRef[] {
  const refs: RawRef[] = [];
  const e = ext.toLowerCase();

  if (HTML_EXTENSIONS.has(e)) {
    const scriptRe = /<script\b[^>]*\bsrc\s*=\s*["']([^"']+)["']/gi;
    let m: RegExpExecArray | null;
    while ((m = scriptRe.exec(content))) refs.push({target: m[1], kind: 'script'});

    const linkRe = /<link\b[^>]*\bhref\s*=\s*["']([^"']+)["']/gi;
    while ((m = linkRe.exec(content))) {
      const tag = m[0].toLowerCase();
      refs.push({
        target: m[1],
        kind: tag.includes('stylesheet') || m[1].toLowerCase().endsWith('.css') ? 'estilo' : 'recurso',
      });
    }

    const mediaRe = /<(?:img|source|video|audio|iframe|embed)\b[^>]*\bsrc\s*=\s*["']([^"']+)["']/gi;
    while ((m = mediaRe.exec(content))) refs.push({target: m[1], kind: 'recurso'});

    const anchorRe = /<a\b[^>]*\bhref\s*=\s*["']([^"']+)["']/gi;
    while ((m = anchorRe.exec(content))) refs.push({target: m[1], kind: 'enlace'});

    const urlRe = /url\(\s*["']?([^"')]+)["']?\s*\)/gi;
    while ((m = urlRe.exec(content))) refs.push({target: m[1], kind: 'recurso'});
  } else if (CSS_EXTENSIONS.has(e)) {
    let m: RegExpExecArray | null;
    const importRe = /@import\s+(?:url\(\s*)?["']([^"']+)["']/gi;
    while ((m = importRe.exec(content))) refs.push({target: m[1], kind: 'estilo'});

    const urlRe = /url\(\s*["']?([^"')]+)["']?\s*\)/gi;
    while ((m = urlRe.exec(content))) refs.push({target: m[1], kind: 'recurso'});
  } else if (JS_EXTENSIONS.has(e)) {
    let m: RegExpExecArray | null;
    const esRe = /(?:import|export)\s+(?:[^'"]*?\s+from\s+)?["']([^"']+)["']/g;
    while ((m = esRe.exec(content))) refs.push({target: m[1], kind: 'import'});

    const dynRe = /\b(?:import|require)\s*\(\s*["']([^"']+)["']\s*\)/g;
    while ((m = dynRe.exec(content))) refs.push({target: m[1], kind: 'import'});

    const fetchRe = /\bfetch\s*\(\s*["']([^"']+)["']/g;
    while ((m = fetchRe.exec(content))) refs.push({target: m[1], kind: 'fetch'});
  } else if (e === '.md' || e === '.markdown') {
    let m: RegExpExecArray | null;
    const mdRe = /(!?)\[[^\]]*]\(\s*([^)\s]+)(?:\s+["'][^"']*["'])?\s*\)/g;
    while ((m = mdRe.exec(content))) {
      refs.push({target: m[2], kind: m[1] === '!' ? 'recurso' : 'enlace'});
    }
  }

  return refs;
}

const RESOLVE_SUFFIXES = ['', '.ts', '.tsx', '.js', '.jsx', '.mjs', '.cjs', '.css', '.json', '.html', '/index.ts', '/index.tsx', '/index.js', '/index.html'];

export function analyzeFileLinks(files: ReadonlyArray<AnalyzableFile>): FileLinkGraph {
  const limited = files.slice(0, MAX_LINK_FILES);
  const byFull = new Map<string, string>();
  const byStripped = new Map<string, string>();
  const byBase = new Map<string, string | null>(); // null si hay nombres duplicados

  const nodesMap = new Map<string, FileGraphNode>();

  for (const f of limited) {
    const norm = normalizePosixPath(f.path || f.name).toLowerCase();
    const stripped = stripRootFolder(f.path || f.name).toLowerCase();
    const base = (f.name || norm.split('/').pop() || '').toLowerCase();

    byFull.set(norm, f.id);
    if (!byStripped.has(stripped)) byStripped.set(stripped, f.id);
    if (!byBase.has(base)) byBase.set(base, f.id);
    else byBase.set(base, null);

    nodesMap.set(f.id, {
      id: f.id,
      name: f.name,
      path: f.path || f.name,
      extension: f.extension,
      size: f.size,
      group: classifyGroup(f.extension),
      inDegree: 0,
      outDegree: 0,
    });
  }

  const resolveTarget = (fromPath: string, rawTarget: string): string | null => {
    if (!isLocalRef(rawTarget)) return null;
    const baseDir = dirOf(fromPath);
    const cleaned = rawTarget.split('#')[0].split('?')[0].trim();
    const candidateBase = cleaned.startsWith('/')
      ? normalizePosixPath(cleaned)
      : normalizePosixPath(baseDir ? `${baseDir}/${cleaned}` : cleaned);

    const strippedRootCandidate = cleaned.startsWith('/')
      ? normalizePosixPath(cleaned.slice(1))
      : null;

    for (const suffix of RESOLVE_SUFFIXES) {
      const key = `${candidateBase}${suffix}`.toLowerCase();
      const hitFull = byFull.get(key);
      if (hitFull) return hitFull;
      const hitStripped = byStripped.get(key);
      if (hitStripped) return hitStripped;

      if (strippedRootCandidate) {
        const sKey = `${strippedRootCandidate}${suffix}`.toLowerCase();
        const hitS = byStripped.get(sKey) ?? byFull.get(sKey);
        if (hitS) return hitS;
      }
    }

    // Fallback por nombre único si la ruta relativa omite carpeta padre
    const baseName = (candidateBase.split('/').pop() || '').toLowerCase();
    const uniqueHit = byBase.get(baseName);
    if (uniqueHit) return uniqueHit;

    return null;
  };

  const edgeKeys = new Set<string>();
  const edges: FileGraphEdge[] = [];

  for (const f of limited) {
    if (!f.content) continue;
    const refs = extractRefs(f.content, f.extension);
    for (const ref of refs) {
      const toId = resolveTarget(f.path || f.name, ref.target);
      if (!toId || toId === f.id) continue;
      const key = `${f.id}->${toId}:${ref.kind}`;
      if (edgeKeys.has(key)) continue;
      edgeKeys.add(key);
      edges.push({from: f.id, to: toId, kind: ref.kind, rawRef: ref.target});
      const fromNode = nodesMap.get(f.id);
      const toNode = nodesMap.get(toId);
      if (fromNode) fromNode.outDegree += 1;
      if (toNode) toNode.inDegree += 1;
    }
  }

  // Ordena los nodos poniendo primero los archivos con más conexiones
  const nodes = Array.from(nodesMap.values()).sort(
    (a, b) => (b.inDegree + b.outDegree) - (a.inDegree + a.outDegree) || a.name.localeCompare(b.name),
  );

  return {
    nodes,
    edges,
    totalLinks: edges.length,
  };
}
