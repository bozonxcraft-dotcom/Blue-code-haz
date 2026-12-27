/**
 * Revisor preventivo binario para el agente local (solo lectura acotada, sin ejecutar ni renderizar).
 * Comparte las mismas reglas que src/lib/fileRiskInspector.ts.
 */
import crypto from 'node:crypto';
import fs from 'node:fs';
import {isProtectedRealpath} from './agent-safety.mjs';
import {resolveSafeProjectPath} from './agent-core.mjs';

export const MAX_AGENT_INSPECT_BYTES = 4 * 1024 * 1024;

const IMAGE_EXTS = new Set(['gif', 'png', 'jpg', 'jpeg', 'webp', 'bmp', 'tif', 'tiff', 'ico']);
const EXT_TO_FORMAT = {
  pdf: 'pdf',
  gif: 'gif',
  png: 'png',
  jpg: 'jpeg',
  jpeg: 'jpeg',
  webp: 'webp',
  bmp: 'bmp',
  tif: 'tiff',
  tiff: 'tiff',
  ico: 'ico',
  zip: 'zip',
};
const COMPRESSED_FILTERS = new Set([
  'flatedecode', 'fl', 'lzwdecode', 'lzw', 'ascii85decode', 'a85',
  'asciihexdecode', 'ahx', 'runlengthdecode', 'rl', 'ccittfaxdecode', 'ccf',
  'dctdecode', 'dct', 'jpxdecode', 'objstm', 'xref',
]);
const RISKY_PDF_ACTIONS = {
  javascript: 'JavaScript',
  js: 'JS',
  openaction: 'OpenAction',
  launch: 'Launch',
  embeddedfile: 'EmbeddedFile',
};

function matchesAt(buf, seq, off = 0) {
  if (buf.length < off + seq.length) return false;
  for (let i = 0; i < seq.length; i += 1) if (buf[off + i] !== seq[i]) return false;
  return true;
}

function asciiAt(buf, str, off = 0) {
  if (buf.length < off + str.length) return false;
  for (let i = 0; i < str.length; i += 1) if (buf[off + i] !== str.charCodeAt(i)) return false;
  return true;
}

export function detectBinaryFormat(buf) {
  const limit = Math.min(buf.length - 5, 1024);
  for (let i = 0; i <= limit; i += 1) if (asciiAt(buf, '%PDF-', i)) return 'pdf';
  if (asciiAt(buf, 'GIF87a') || asciiAt(buf, 'GIF89a')) return 'gif';
  if (matchesAt(buf, [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a])) return 'png';
  if (matchesAt(buf, [0xff, 0xd8, 0xff])) return 'jpeg';
  if (asciiAt(buf, 'RIFF', 0) && asciiAt(buf, 'WEBP', 8)) return 'webp';
  if (asciiAt(buf, 'BM', 0)) return 'bmp';
  if (matchesAt(buf, [0x49, 0x49, 0x2a, 0x00]) || matchesAt(buf, [0x4d, 0x4d, 0x00, 0x2a])) return 'tiff';
  if (matchesAt(buf, [0x00, 0x00, 0x01, 0x00])) return 'ico';
  if (matchesAt(buf, [0x50, 0x4b, 0x03, 0x04]) || matchesAt(buf, [0x50, 0x4b, 0x05, 0x06]) || matchesAt(buf, [0x50, 0x4b, 0x07, 0x08])) return 'zip';
  if (matchesAt(buf, [0x4d, 0x5a])) return 'exe_pe';
  if (matchesAt(buf, [0x7f, 0x45, 0x4c, 0x46])) return 'elf';
  return 'unknown';
}

function decodePdfName(raw) {
  let hadHexEscape = false;
  let out = '';
  for (let i = 0; i < raw.length; i += 1) {
    if (raw[i] === '#' && i + 2 < raw.length && /^[0-9a-fA-F]{2}$/.test(raw.slice(i + 1, i + 3))) {
      out += String.fromCharCode(parseInt(raw.slice(i + 1, i + 3), 16));
      hadHexEscape = true;
      i += 2;
    } else {
      out += raw[i];
    }
  }
  return {decoded: out, hadHexEscape};
}

export function inspectBinaryBuffer(fileName, buf, totalSize = buf.length) {
  const slice = buf.length > MAX_AGENT_INSPECT_BYTES ? buf.subarray(0, MAX_AGENT_INSPECT_BYTES) : buf;
  const dot = String(fileName || '').lastIndexOf('.');
  const declaredExt = dot >= 0 ? String(fileName).slice(dot + 1).toLowerCase() : '';
  const detectedFormat = detectBinaryFormat(slice);
  const expectedFormat = EXT_TO_FORMAT[declaredExt];
  const truncated = totalSize > MAX_AGENT_INSPECT_BYTES || buf.length > MAX_AGENT_INSPECT_BYTES;
  const extensionMismatch = Boolean(expectedFormat && detectedFormat !== 'unknown' && expectedFormat !== detectedFormat);
  const pdfMasqueradedAsImage = IMAGE_EXTS.has(declaredExt) && detectedFormat === 'pdf';

  let jbig2Detected = false;
  let jbig2Obfuscated = false;
  let encrypted = false;
  const compressed = new Set();
  const riskyTags = new Set();

  if (detectedFormat === 'pdf' || declaredExt === 'pdf') {
    let i = 0;
    while (i < slice.length) {
      if (slice[i] !== 0x2f) { i += 1; continue; }
      let j = i + 1;
      let raw = '';
      while (j < slice.length && j - (i + 1) < 96) {
        const c = slice[j];
        if (c <= 0x20 || c === 0x2f || c === 0x28 || c === 0x29 || c === 0x3c || c === 0x3e || c === 0x5b || c === 0x5d || c === 0x7b || c === 0x7d || c === 0x25) break;
        raw += String.fromCharCode(c);
        j += 1;
      }
      i = j;
      if (!raw) continue;
      const {decoded, hadHexEscape} = decodePdfName(raw);
      const lower = decoded.toLowerCase();
      if (lower.includes('jbig2decode')) {
        jbig2Detected = true;
        if (hadHexEscape) jbig2Obfuscated = true;
      } else if (lower === 'encrypt') {
        encrypted = true;
      } else if (RISKY_PDF_ACTIONS[lower]) {
        riskyTags.add(RISKY_PDF_ACTIONS[lower]);
      } else if (COMPRESSED_FILTERS.has(lower)) {
        compressed.add(decoded);
      }
    }
  }

  const findings = [];
  if (pdfMasqueradedAsImage) findings.push(`ext_${declaredExt}_es_pdf`);
  else if (extensionMismatch) findings.push(`mismatch_${declaredExt}_${detectedFormat}`);
  if (jbig2Detected) findings.push(jbig2Obfuscated ? 'jbig2_ofuscado_revisar' : 'jbig2_revisar');
  if (riskyTags.size > 0) findings.push('pdf_activo_revisar');
  if (encrypted) findings.push('cifrado_incompleto');
  if (compressed.size > 0) findings.push('comprimido_incompleto');
  if (truncated) findings.push('truncado_incompleto');

  const sha256 = crypto.createHash('sha256').update(slice).digest('hex');

  return {
    fileName,
    declaredExt,
    detectedFormat,
    totalSize,
    bytesRead: slice.length,
    truncated,
    extensionMismatch,
    pdfMasqueradedAsImage,
    jbig2Detected,
    jbig2Obfuscated,
    riskyPdfTags: [...riskyTags],
    compressedFilters: [...compressed],
    encrypted,
    sha256,
    sha256Scope: truncated ? 'primeros_4mb' : 'archivo_completo',
    verdict: findings.length > 0 ? 'revisar' : 'sin_hallazgos_basicos',
    findings,
    disclaimer: 'No detecta Pegasus ni confirma si un equipo fue atacado.',
  };
}

export function inspectProjectBinaryFile(projectRoot, relPath) {
  const safePath = resolveSafeProjectPath(projectRoot, relPath);
  if (isProtectedRealpath(projectRoot, safePath)) {
    throw new Error('Ruta bloqueada por seguridad.');
  }
  const stat = fs.statSync(safePath);
  if (!stat.isFile()) throw new Error('La ruta no es un archivo.');
  const toRead = Math.min(stat.size, MAX_AGENT_INSPECT_BYTES);
  const buf = Buffer.alloc(toRead);
  const fd = fs.openSync(safePath, 'r');
  try {
    fs.readSync(fd, buf, 0, toRead, 0);
  } finally {
    fs.closeSync(fd);
  }
  return inspectBinaryBuffer(relPath, buf, stat.size);
}
