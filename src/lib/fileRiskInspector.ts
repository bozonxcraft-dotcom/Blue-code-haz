/**
 * Revisor defensivo de archivos (PDF e imágenes) sin ejecutar ni renderizar nada.
 * - Compara extensión declarada contra primeros bytes (magic bytes).
 * - Busca /JBIG2Decode (incluidos nombres PDF codificados con #XX) como "revisar".
 * - Detecta flujos comprimidos, cifrado o lectura truncada; nunca afirma "seguro".
 */

export const MAX_FILE_INSPECT_BYTES = 4 * 1024 * 1024; // 4 MB cap

export type DetectedFormat =
  | 'pdf'
  | 'gif'
  | 'png'
  | 'jpeg'
  | 'webp'
  | 'bmp'
  | 'tiff'
  | 'ico'
  | 'zip'
  | 'exe_pe'
  | 'elf'
  | 'unknown';

export type InspectorVerdict = 'revisar' | 'sin_hallazgos_basicos';

export interface FileRiskFinding {
  code: string;
  level: 'revisar' | 'incompleto';
  title: string;
  detail: string;
}

export interface FileRiskReport {
  fileName: string;
  declaredExt: string;
  detectedFormat: DetectedFormat;
  totalSize: number;
  bytesRead: number;
  truncated: boolean;
  extensionMismatch: boolean;
  pdfMasqueradedAsImage: boolean;
  jbig2Detected: boolean;
  jbig2Obfuscated: boolean;
  riskyPdfTags: string[];
  compressedFilters: string[];
  encrypted: boolean;
  sha256?: string;
  sha256Scope?: 'archivo_completo' | 'primeros_4mb';
  verdict: InspectorVerdict;
  verdictLabel: string;
  findings: FileRiskFinding[];
  disclaimer: string;
}

export const INSPECTOR_DISCLAIMER =
  'Este revisor es preventivo y no abre, ejecuta ni renderiza el archivo. No detecta Pegasus ni confirma si un equipo fue atacado o comprometido.';

const IMAGE_EXTS = new Set(['gif', 'png', 'jpg', 'jpeg', 'webp', 'bmp', 'tif', 'tiff', 'ico']);

const EXT_TO_FORMAT: Readonly<Record<string, DetectedFormat>> = {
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

const COMPRESSED_PDF_FILTERS = new Set([
  'flatedecode',
  'fl',
  'lzwdecode',
  'lzw',
  'ascii85decode',
  'a85',
  'asciihexdecode',
  'ahx',
  'runlengthdecode',
  'rl',
  'ccittfaxdecode',
  'ccf',
  'dctdecode',
  'dct',
  'jpxdecode',
  'objstm',
  'xref',
]);

const RISKY_PDF_ACTIONS: Readonly<Record<string, string>> = {
  javascript: 'JavaScript',
  js: 'JS',
  openaction: 'OpenAction',
  launch: 'Launch',
  embeddedfile: 'EmbeddedFile',
};

function matchesAt(bytes: Uint8Array, seq: ReadonlyArray<number>, offset = 0): boolean {
  if (bytes.length < offset + seq.length) return false;
  for (let i = 0; i < seq.length; i += 1) {
    if (bytes[offset + i] !== seq[i]) return false;
  }
  return true;
}

function asciiAt(bytes: Uint8Array, text: string, offset = 0): boolean {
  if (bytes.length < offset + text.length) return false;
  for (let i = 0; i < text.length; i += 1) {
    if (bytes[offset + i] !== text.charCodeAt(i)) return false;
  }
  return true;
}

export function detectFormatFromBytes(bytes: Uint8Array): DetectedFormat {
  // PDF: permite hasta 1024 bytes de preámbulo según ISO 32000-1
  const pdfLimit = Math.min(bytes.length - 5, 1024);
  for (let i = 0; i <= pdfLimit; i += 1) {
    if (asciiAt(bytes, '%PDF-', i)) return 'pdf';
  }
  if (asciiAt(bytes, 'GIF87a') || asciiAt(bytes, 'GIF89a')) return 'gif';
  if (matchesAt(bytes, [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a])) return 'png';
  if (matchesAt(bytes, [0xff, 0xd8, 0xff])) return 'jpeg';
  if (asciiAt(bytes, 'RIFF', 0) && asciiAt(bytes, 'WEBP', 8)) return 'webp';
  if (asciiAt(bytes, 'BM', 0)) return 'bmp';
  if (matchesAt(bytes, [0x49, 0x49, 0x2a, 0x00]) || matchesAt(bytes, [0x4d, 0x4d, 0x00, 0x2a])) return 'tiff';
  if (matchesAt(bytes, [0x00, 0x00, 0x01, 0x00])) return 'ico';
  if (
    matchesAt(bytes, [0x50, 0x4b, 0x03, 0x04]) ||
    matchesAt(bytes, [0x50, 0x4b, 0x05, 0x06]) ||
    matchesAt(bytes, [0x50, 0x4b, 0x07, 0x08])
  ) {
    return 'zip';
  }
  if (matchesAt(bytes, [0x4d, 0x5a])) return 'exe_pe';
  if (matchesAt(bytes, [0x7f, 0x45, 0x4c, 0x46])) return 'elf';
  return 'unknown';
}

export function getExtension(fileName: string): string {
  const clean = String(fileName || '').trim().toLowerCase();
  const dot = clean.lastIndexOf('.');
  if (dot < 0 || dot === clean.length - 1) return '';
  return clean.slice(dot + 1);
}

/** Decodifica escapes hexadecimales #XX propios de nombres PDF (ej. /#4aBIG2#44ecode -> JBIG2Decode). */
export function decodePdfName(raw: string): {decoded: string; hadHexEscape: boolean} {
  let hadHexEscape = false;
  let out = '';
  for (let i = 0; i < raw.length; i += 1) {
    const ch = raw[i];
    if (ch === '#' && i + 2 < raw.length) {
      const h1 = raw[i + 1];
      const h2 = raw[i + 2];
      if (/^[0-9a-fA-F]$/.test(h1) && /^[0-9a-fA-F]$/.test(h2)) {
        out += String.fromCharCode(parseInt(h1 + h2, 16));
        hadHexEscape = true;
        i += 2;
        continue;
      }
    }
    out += ch;
  }
  return {decoded: out, hadHexEscape};
}

/** Escaneo lineal sin descomprimir flujos ni ejecutar código. */
function scanPdfTokens(bytes: Uint8Array): {
  jbig2Detected: boolean;
  jbig2Obfuscated: boolean;
  riskyPdfTags: string[];
  compressedFilters: string[];
  encrypted: boolean;
} {
  let jbig2Detected = false;
  let jbig2Obfuscated = false;
  let encrypted = false;
  const compressed = new Set<string>();
  const riskyTags = new Set<string>();

  const len = bytes.length;
  let i = 0;
  while (i < len) {
    // 0x2F = '/'
    if (bytes[i] !== 0x2f) {
      i += 1;
      continue;
    }
    let j = i + 1;
    let raw = '';
    // Delimitadores PDF: espacio o ()<>[]{}/%
    while (j < len && j - (i + 1) < 96) {
      const c = bytes[j];
      if (
        c <= 0x20 ||
        c === 0x2f ||
        c === 0x28 ||
        c === 0x29 ||
        c === 0x3c ||
        c === 0x3e ||
        c === 0x5b ||
        c === 0x5d ||
        c === 0x7b ||
        c === 0x7d ||
        c === 0x25
      ) {
        break;
      }
      raw += String.fromCharCode(c);
      j += 1;
    }
    i = j;
    if (!raw) continue;

    const {decoded, hadHexEscape} = decodePdfName(raw);
    const lower = decoded.toLowerCase();

    if (lower === 'jbig2decode' || lower.includes('jbig2decode')) {
      jbig2Detected = true;
      if (hadHexEscape) jbig2Obfuscated = true;
    } else if (lower === 'encrypt') {
      encrypted = true;
    } else if (RISKY_PDF_ACTIONS[lower]) {
      riskyTags.add(RISKY_PDF_ACTIONS[lower]);
    } else if (COMPRESSED_PDF_FILTERS.has(lower)) {
      compressed.add(decoded);
    }
  }

  return {
    jbig2Detected,
    jbig2Obfuscated,
    riskyPdfTags: [...riskyTags],
    compressedFilters: [...compressed],
    encrypted,
  };
}

export function inspectFileBytes(
  fileName: string,
  bytes: Uint8Array,
  totalSize: number = bytes.length,
): FileRiskReport {
  const safeBytes =
    bytes.length > MAX_FILE_INSPECT_BYTES ? bytes.subarray(0, MAX_FILE_INSPECT_BYTES) : bytes;
  const declaredExt = getExtension(fileName);
  const detectedFormat = detectFormatFromBytes(safeBytes);
  const expectedFormat = EXT_TO_FORMAT[declaredExt];
  const truncated = totalSize > MAX_FILE_INSPECT_BYTES || bytes.length > MAX_FILE_INSPECT_BYTES;

  const extensionMismatch = Boolean(
    expectedFormat && detectedFormat !== 'unknown' && expectedFormat !== detectedFormat,
  );
  const pdfMasqueradedAsImage = IMAGE_EXTS.has(declaredExt) && detectedFormat === 'pdf';

  const findings: FileRiskFinding[] = [];

  if (pdfMasqueradedAsImage) {
    findings.push({
      code: 'pdf_as_image',
      level: 'revisar',
      title: `Posible engaño: ".${declaredExt}" es en realidad un PDF`,
      detail:
        'La extensión dice ser imagen, pero los primeros bytes contienen "%PDF-". No lo abras sin confirmar su origen.',
    });
  } else if (extensionMismatch) {
    findings.push({
      code: 'ext_mismatch',
      level: 'revisar',
      title: `La extensión ".${declaredExt}" no coincide con el contenido (${detectedFormat.toUpperCase()})`,
      detail: 'Los primeros bytes del archivo indican otro formato real. Conviene revisarlo antes de abrirlo.',
    });
  }

  let jbig2Detected = false;
  let jbig2Obfuscated = false;
  let riskyPdfTags: string[] = [];
  let compressedFilters: string[] = [];
  let encrypted = false;

  if (detectedFormat === 'pdf' || declaredExt === 'pdf') {
    const scan = scanPdfTokens(safeBytes);
    jbig2Detected = scan.jbig2Detected;
    jbig2Obfuscated = scan.jbig2Obfuscated;
    riskyPdfTags = scan.riskyPdfTags;
    compressedFilters = scan.compressedFilters;
    encrypted = scan.encrypted;

    if (jbig2Detected) {
      findings.push({
        code: 'pdf_jbig2',
        level: 'revisar',
        title: jbig2Obfuscated
          ? 'Revisar: filtro /JBIG2Decode oculto con codificación #'
          : 'Revisar: el PDF usa el filtro /JBIG2Decode',
        detail:
          'Este filtro se ha usado en fallos históricos de lectura de PDF (no significa que el archivo esté infectado; revísalo y mantén tu sistema actualizado).',
      });
    }

    if (riskyPdfTags.length > 0) {
      findings.push({
        code: 'pdf_active_content',
        level: 'revisar',
        title: `Revisar: el PDF contiene marcas activas (${riskyPdfTags.join(', ')})`,
        detail:
          'Estas etiquetas permiten scripts, acciones automáticas, ejecución o archivos incrustados. No confirma que esté infectado, pero exige revisión antes de abrirlo.',
      });
    }

    if (encrypted) {
      findings.push({
        code: 'pdf_encrypted',
        level: 'incompleto',
        title: 'Partes cifradas (/Encrypt): no se puede revisar todo',
        detail:
          'El PDF marca contenido cifrado que no se descifra en esta revisión; no debe considerarse limpio.',
      });
    }

    if (compressedFilters.length > 0) {
      findings.push({
        code: 'pdf_compressed',
        level: 'incompleto',
        title: `Partes comprimidas sin inspeccionar (${compressedFilters.slice(0, 4).join(', ')})`,
        detail:
          'No se descomprimen flujos internos por seguridad, así que puede haber etiquetas ocultas dentro.',
      });
    }
  }

  if (truncated) {
    findings.push({
      code: 'truncated',
      level: 'incompleto',
      title: `Lectura limitada a ${Math.round(MAX_FILE_INSPECT_BYTES / (1024 * 1024))} MB`,
      detail: 'El archivo es más grande que el límite de lectura y el resto no fue revisado.',
    });
  }

  const needsReview = findings.length > 0;

  return {
    fileName,
    declaredExt,
    detectedFormat,
    totalSize,
    bytesRead: safeBytes.length,
    truncated,
    extensionMismatch,
    pdfMasqueradedAsImage,
    jbig2Detected,
    jbig2Obfuscated,
    riskyPdfTags,
    compressedFilters,
    encrypted,
    verdict: needsReview ? 'revisar' : 'sin_hallazgos_basicos',
    verdictLabel: needsReview
      ? 'Revisar antes de abrir'
      : 'Sin señales en revisión básica (no garantiza que sea seguro)',
    findings,
    disclaimer: INSPECTOR_DISCLAIMER,
  };
}

async function computeSha256Hex(bytes: Uint8Array): Promise<string | undefined> {
  if (typeof globalThis.crypto === 'undefined' || !globalThis.crypto.subtle) return undefined;
  const copy = new Uint8Array(bytes.byteLength);
  copy.set(bytes);
  const digest = await globalThis.crypto.subtle.digest('SHA-256', copy.buffer);
  return Array.from(new Uint8Array(digest), (b) => b.toString(16).padStart(2, '0')).join('');
}

export async function inspectBrowserFile(file: File): Promise<FileRiskReport> {
  const slice = file.slice(0, MAX_FILE_INSPECT_BYTES);
  const bytes = new Uint8Array(await slice.arrayBuffer());
  const report = inspectFileBytes(file.name, bytes, file.size);
  try {
    const sha256 = await computeSha256Hex(bytes);
    if (sha256) {
      report.sha256 = sha256;
      report.sha256Scope = report.truncated ? 'primeros_4mb' : 'archivo_completo';
    }
  } catch {
    // Web Crypto no disponible: el reporte sigue siendo útil sin hash.
  }
  return report;
}
