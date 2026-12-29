/**
 * Lector local de carpetas, archivos sueltos y archivos .zip (100% OFFLINE).
 * Bloquea ejecutables (.exe, .apk, .bat, etc.) sin leerlos ni ejecutarlos.
 */

import {
  formatLimitMb,
  getTextLimits,
  isMobileDevice,
  readFileTextInChunks,
} from './chunkedText';

export {isMobileDevice};
export type CodeLanguage = 'html' | 'css' | 'js' | 'txt' | 'json' | 'py' | 'md';
export type VirtualFileKind = 'code' | 'dangerous' | 'zip' | 'binary';

export interface VirtualFileEntry {
  id: string;
  name: string;
  path: string;
  size: number;
  kind: VirtualFileKind;
  extension: string;
  language?: CodeLanguage;
  source: 'folder' | 'files' | 'zip' | 'archive';
  zipName?: string;
  warningReason?: string;
  /** Epoch ms modification date (from File.lastModified or .zip header if present). */
  lastModified?: number;
  /** File object for lazy text reading (folder / single file upload). */
  file?: File;
  /** Pre-extracted safe bytes inside a .zip (legacy compatibility). */
  zipBytes?: Uint8Array;
  /** Source .zip archive reference for on-demand extraction (Fase 1). */
  zipFile?: File;
  /** Entry path inside the .zip central directory. */
  zipEntryName?: string;
  /** Compressed size declared in the .zip header. */
  zipCompressedSize?: number;
  /** Uncompressed size declared in the .zip header. */
  zipUncompressedSize?: number;
  /** Reason extraction is blocked (encrypted, oversized, or suspicious ratio). */
  zipReadBlockedReason?: string;
  /** Source RAR/7z/TAR archive reference for on-demand extraction (Fase 5). */
  archiveFile?: File;
  /** Entry path inside the RAR/7z/TAR archive. */
  archiveEntryPath?: string;
  /** Reason archive extraction is blocked (encrypted or oversized). */
  archiveReadBlockedReason?: string;
}

const OTHER_ARCHIVE_EXT_RE =
  /\.(tar\.(gz|bz2|xz|zst)|rar|7z|tar|tgz|tbz2|txz|gz|bz2|xz)$/i;

export function isOtherArchiveName(name: string): boolean {
  return OTHER_ARCHIVE_EXT_RE.test(name);
}

export interface FileLoadResult {
  label: string;
  entries: VirtualFileEntry[];
  skippedNoise: number;
  skippedLimit: number;
  zipWarnings: string[];
}

export const DANGEROUS_EXTENSIONS = new Set([
  '.exe',
  '.apk',
  '.bat',
  '.cmd',
  '.msi',
  '.com',
  '.scr',
  '.vbs',
  '.ps1',
  '.pif',
  '.hta',
  '.dmg',
  '.app',
]);

const PRIMARY_DANGEROUS_DESC: Record<string, string> = {
  '.exe': 'Programa ejecutable de Windows (.exe). Puede instalar software o cambiar archivos del equipo.',
  '.apk': 'Instalador de aplicaciones Android (.apk). Solo instálalo si conoces y confías en su origen.',
  '.bat': 'Guion de comandos de Windows (.bat). Puede ejecutar órdenes automáticas en tu computador.',
};

const CODE_EXT_MAP: Record<string, CodeLanguage> = {
  '.html': 'html',
  '.htm': 'html',
  '.xml': 'html',
  '.css': 'css',
  '.js': 'js',
  '.mjs': 'js',
  '.cjs': 'js',
  '.ts': 'js',
  '.tsx': 'js',
  '.jsx': 'js',
  '.txt': 'txt',
  '.env': 'txt',
  '.sh': 'txt',
  '.php': 'txt',
  '.sql': 'txt',
  '.yml': 'txt',
  '.yaml': 'txt',
  '.json': 'json',
  '.py': 'py',
  '.md': 'md',
  '.markdown': 'md',
};

const SKIP_DIRS = new Set(['node_modules', '.git', '.next', '.cache']);

export const MAX_FILES = 5000;
export const MAX_TEXT_READ_BYTES = 4 * 1024 * 1024; // 4 MB preview on desktop (2 MB on mobile)
export const MAX_ZIP_FILE_BYTES = 200 * 1024 * 1024; // 200 MB max .zip on desktop
export const MAX_ZIP_ENTRY_BYTES = 20 * 1024 * 1024; // 20 MB max uncompressed entry on desktop
export const MAX_ZIP_TOTAL_EXTRACTED = 100 * 1024 * 1024; // 100 MB session anti zip-bomb cap

export interface AdaptiveZipLimits {
  isMobile: boolean;
  maxFiles: number;
  maxZipFileBytes: number;
  maxZipEntryBytes: number;
  maxZipTotalExtracted: number;
  maxCompressionRatio: number;
}

export function getZipLimits(): AdaptiveZipLimits {
  const mobile = isMobileDevice();
  if (mobile) {
    return {
      isMobile: true,
      maxFiles: 1500,
      maxZipFileBytes: 80 * 1024 * 1024,
      maxZipEntryBytes: 8 * 1024 * 1024,
      maxZipTotalExtracted: 40 * 1024 * 1024,
      maxCompressionRatio: 80,
    };
  }
  return {
    isMobile: false,
    maxFiles: MAX_FILES,
    maxZipFileBytes: MAX_ZIP_FILE_BYTES,
    maxZipEntryBytes: MAX_ZIP_ENTRY_BYTES,
    maxZipTotalExtracted: MAX_ZIP_TOTAL_EXTRACTED,
    maxCompressionRatio: 100,
  };
}

function formatMb(bytes: number): string {
  return formatLimitMb(bytes);
}

// Tracks cumulative decompressed bytes per archive during the current session
const zipSessionExtracted = new WeakMap<File, number>();

type ZipCoreModule = typeof import('@zip.js/zip.js/lib/zip-core-native.js');
let zipLibPromise: Promise<ZipCoreModule> | null = null;

async function loadZipLib(): Promise<ZipCoreModule> {
  if (!zipLibPromise) {
    zipLibPromise = import('@zip.js/zip.js/lib/zip-core-native.js').then((mod) => {
      // Keep decompression on the main thread in Fase 1; Web Workers arrive in Fase 3
      mod.configure({useWebWorkers: false});
      return mod;
    });
  }
  return zipLibPromise;
}

export const LANGUAGE_LABELS: Record<CodeLanguage, string> = {
  html: 'HTML',
  css: 'CSS',
  js: 'JavaScript',
  txt: 'Texto',
  json: 'JSON',
  py: 'Python',
  md: 'Markdown',
};

export function getExtension(filename: string): string {
  const base = filename.split('/').pop() ?? filename;
  const idx = base.lastIndexOf('.');
  if (idx <= 0) return '';
  return base.slice(idx).toLowerCase();
}

export function classifyFileName(name: string): {
  kind: VirtualFileKind;
  extension: string;
  language?: CodeLanguage;
  warningReason?: string;
} {
  const ext = getExtension(name);
  if (DANGEROUS_EXTENSIONS.has(ext)) {
    return {
      kind: 'dangerous',
      extension: ext,
      warningReason:
        PRIMARY_DANGEROUS_DESC[ext] ??
        `Archivo ejecutable o de comandos (${ext}). Blue Codet no lo abre ni lo ejecuta.`,
    };
  }
  if (ext === '.zip') {
    return {kind: 'zip', extension: ext};
  }
  const language = CODE_EXT_MAP[ext];
  if (language) {
    return {kind: 'code', extension: ext, language};
  }
  return {kind: 'binary', extension: ext};
}

export function toFormatterLanguage(
  language?: CodeLanguage,
): 'html' | 'css' | 'js' | 'json' | null {
  if (language === 'html' || language === 'css' || language === 'js' || language === 'json') {
    return language;
  }
  return null;
}

export function supportsDirectoryPicker(): boolean {
  return typeof window !== 'undefined' && 'showDirectoryPicker' in window;
}

function makeId(prefix: string, path: string, index: number): string {
  return `${prefix}:${index}:${path}`;
}

function sortEntries(entries: VirtualFileEntry[]): VirtualFileEntry[] {
  return [...entries].sort((a, b) => {
    // Dangerous files stay easy to notice in their folder order (alphabetical by path)
    return a.path.localeCompare(b.path, 'es', {sensitivity: 'base'});
  });
}

function hasSkippedDir(path: string): boolean {
  const parts = path.split('/');
  return parts.some((part, i) => i < parts.length - 1 && SKIP_DIRS.has(part));
}

export async function readZipFile(file: File): Promise<{
  entries: VirtualFileEntry[];
  warnings: string[];
}> {
  const limits = getZipLimits();
  const warnings: string[] = [];
  const profileLabel = limits.isMobile ? 'móvil' : 'escritorio';

  if (file.size > limits.maxZipFileBytes) {
    warnings.push(
      `${file.name} supera el límite de ${formatMb(limits.maxZipFileBytes)} para modo ${profileLabel} y no se abrió para cuidar la memoria de tu equipo.`,
    );
    return {entries: [], warnings};
  }

  const {BlobReader, ZipReader} = await loadZipLib();
  const reader = new ZipReader(new BlobReader(file), {useWebWorkers: false});

  const entries: VirtualFileEntry[] = [];
  let skippedBig = 0;
  let skippedEncrypted = 0;
  let skippedSuspicious = 0;
  let reachedFileLimit = false;
  let idx = 0;

  try {
    // Central directory listing ONLY: zero files are decompressed here
    const rawEntries = await reader.getEntries();

    for (const rawEntry of rawEntries) {
      const entryPath = rawEntry.filename;
      if (rawEntry.directory || entryPath.endsWith('/') || entryPath.startsWith('__MACOSX/')) {
        continue;
      }
      if (entries.length >= limits.maxFiles) {
        reachedFileLimit = true;
        break;
      }

      idx += 1;
      const cleanPath = `${file.name}/${entryPath}`;
      const name = entryPath.split('/').pop() ?? entryPath;
      const info = classifyFileName(name);
      const uncompressedSize = Math.max(0, rawEntry.uncompressedSize || 0);
      const compressedSize = Math.max(0, rawEntry.compressedSize || 0);
      const lastModified = rawEntry.lastModDate?.getTime() || file.lastModified || undefined;
      const isEncrypted = Boolean(rawEntry.encrypted);

      let zipReadBlockedReason: string | undefined;
      if (info.kind === 'code') {
        const ratio = uncompressedSize / Math.max(1, compressedSize);
        if (isEncrypted) {
          skippedEncrypted += 1;
          zipReadBlockedReason = 'Este archivo dentro del .zip está cifrado con contraseña y no se abre localmente.';
        } else if (uncompressedSize > 1024 * 1024 && ratio > limits.maxCompressionRatio) {
          skippedSuspicious += 1;
          zipReadBlockedReason = `Protección anti bomba ZIP: relación de compresión sospechosa (${Math.round(ratio)}:1).`;
        } else if (uncompressedSize > limits.maxZipEntryBytes) {
          skippedBig += 1;
          zipReadBlockedReason = `Archivo demasiado grande (${formatMb(uncompressedSize)}). Límite actual en ${profileLabel}: ${formatMb(limits.maxZipEntryBytes)}.`;
        }
      }

      entries.push({
        id: makeId('zip', cleanPath, idx),
        name,
        path: cleanPath,
        size: uncompressedSize || compressedSize,
        kind: info.kind,
        extension: info.extension,
        language: info.language,
        warningReason: info.warningReason,
        lastModified,
        source: 'zip',
        zipName: file.name,
        zipFile: info.kind === 'code' ? file : undefined,
        zipEntryName: info.kind === 'code' ? entryPath : undefined,
        zipCompressedSize: compressedSize,
        zipUncompressedSize: uncompressedSize,
        zipReadBlockedReason,
      });
    }
  } finally {
    await reader.close();
  }

  if (skippedBig > 0) {
    warnings.push(
      `En ${file.name} se bloqueó la extracción de ${skippedBig} ${
        skippedBig === 1 ? 'archivo grande' : 'archivos grandes'
      } (> ${formatMb(limits.maxZipEntryBytes)} en modo ${profileLabel}).`,
    );
  }
  if (skippedSuspicious > 0) {
    warnings.push(
      `Protección anti bomba ZIP: en ${file.name} se bloqueó la extracción de ${skippedSuspicious} ${
        skippedSuspicious === 1 ? 'archivo con compresión anormal' : 'archivos con compresión anormal'
      }.`,
    );
  }
  if (skippedEncrypted > 0) {
    warnings.push(
      `En ${file.name} hay ${skippedEncrypted} ${
        skippedEncrypted === 1 ? 'archivo cifrado' : 'archivos cifrados'
      } que solo se lista por nombre y peso.`,
    );
  }
  if (reachedFileLimit) {
    warnings.push(
      `En ${file.name} solo se listaron los primeros ${limits.maxFiles} archivos (límite en modo ${profileLabel}).`,
    );
  }

  return {entries, warnings};
}

export async function loadFromFileList(files: FileList | File[]): Promise<FileLoadResult> {
  const list = Array.from(files);
  const entries: VirtualFileEntry[] = [];
  const zipWarnings: string[] = [];
  let skippedNoise = 0;
  let skippedLimit = 0;
  let label = list.length === 1 ? list[0].name : `${list.length} archivos`;

  const firstRel = (list[0] as File & {webkitRelativePath?: string})?.webkitRelativePath;
  if (firstRel && firstRel.includes('/')) {
    label = firstRel.split('/')[0];
  }

  let idx = 0;
  for (const file of list) {
    const relPath =
      (file as File & {webkitRelativePath?: string}).webkitRelativePath || file.name;
    if (hasSkippedDir(relPath)) {
      skippedNoise += 1;
      continue;
    }

    const info = classifyFileName(file.name);
    if (info.kind === 'zip') {
      try {
        const zipRes = await readZipFile(file);
        entries.push(...zipRes.entries);
        zipWarnings.push(...zipRes.warnings);
      } catch {
        zipWarnings.push(`No se pudo leer el archivo .zip "${file.name}". Puede estar dañado o cifrado con contraseña.`);
      }
      continue;
    }

    if (isOtherArchiveName(file.name)) {
      try {
        const {readOtherArchiveFile} = await import('./archiveReader');
        const arcRes = await readOtherArchiveFile(file);
        entries.push(...arcRes.entries);
        zipWarnings.push(...arcRes.warnings);
      } catch {
        zipWarnings.push(
          `No se pudo leer el paquete "${file.name}". Puede estar dañado, cifrado o usar un formato no compatible.`,
        );
      }
      continue;
    }

    if (entries.length >= getZipLimits().maxFiles) {
      skippedLimit += 1;
      continue;
    }

    idx += 1;
    entries.push({
      id: makeId(firstRel ? 'folder' : 'file', relPath, idx),
      name: file.name,
      path: relPath,
      size: file.size,
      kind: info.kind,
      extension: info.extension,
      language: info.language,
      warningReason: info.warningReason,
      lastModified: file.lastModified || undefined,
      source: firstRel ? 'folder' : 'files',
      file,
    });
  }

  return {
    label,
    entries: sortEntries(entries),
    skippedNoise,
    skippedLimit,
    zipWarnings,
  };
}

interface FSADirectoryHandle {
  name: string;
  values(): AsyncIterable<FSAHandle>;
}

interface FSAFileHandle {
  kind: 'file';
  name: string;
  getFile(): Promise<File>;
}

type FSAHandle =
  | FSAFileHandle
  | ({kind: 'directory'} & FSADirectoryHandle);

export async function pickDirectory(): Promise<FileLoadResult | null> {
  const win = window as unknown as {
    showDirectoryPicker?: (opts?: {mode?: 'read'}) => Promise<FSADirectoryHandle>;
  };
  if (typeof win.showDirectoryPicker !== 'function') {
    throw new Error('Tu navegador no admite el selector de carpetas moderno.');
  }

  let dirHandle: FSADirectoryHandle;
  try {
    dirHandle = await win.showDirectoryPicker({mode: 'read'});
  } catch (err) {
    if (err instanceof DOMException && err.name === 'AbortError') {
      return null;
    }
    throw err;
  }

  const entries: VirtualFileEntry[] = [];
  const zipWarnings: string[] = [];
  let skippedNoise = 0;
  let skippedLimit = 0;
  let idx = 0;

  async function walk(handle: FSADirectoryHandle, prefix: string): Promise<void> {
    for await (const item of handle.values()) {
      if (item.kind === 'directory') {
        if (SKIP_DIRS.has(item.name)) {
          skippedNoise += 1;
          continue;
        }
        await walk(item, `${prefix}/${item.name}`);
        continue;
      }

      if (entries.length >= getZipLimits().maxFiles) {
        skippedLimit += 1;
        continue;
      }

      const file = await item.getFile();
      const relPath = `${prefix}/${item.name}`;
      const info = classifyFileName(item.name);

      if (info.kind === 'zip') {
        try {
          const zipRes = await readZipFile(file);
          entries.push(...zipRes.entries);
          zipWarnings.push(...zipRes.warnings);
        } catch {
          zipWarnings.push(`No se pudo leer el archivo .zip "${item.name}".`);
        }
        continue;
      }

      if (isOtherArchiveName(item.name)) {
        try {
          const {readOtherArchiveFile} = await import('./archiveReader');
          const arcRes = await readOtherArchiveFile(file);
          entries.push(...arcRes.entries);
          zipWarnings.push(...arcRes.warnings);
        } catch {
          zipWarnings.push(`No se pudo leer el paquete "${item.name}".`);
        }
        continue;
      }

      idx += 1;
      entries.push({
        id: makeId('fsa', relPath, idx),
        name: item.name,
        path: relPath,
        size: file.size,
        kind: info.kind,
        extension: info.extension,
        language: info.language,
        warningReason: info.warningReason,
        lastModified: file.lastModified || undefined,
        source: 'folder',
        file,
      });
    }
  }

  await walk(dirHandle, dirHandle.name);

  return {
    label: dirHandle.name,
    entries: sortEntries(entries),
    skippedNoise,
    skippedLimit,
    zipWarnings,
  };
}

const PREVIEW_TRUNCATE_STOP = '__BLUECODET_PREVIEW_TRUNCATED__';

async function extractZipEntryText(entry: VirtualFileEntry): Promise<{
  text: string;
  truncated: boolean;
}> {
  if (entry.zipReadBlockedReason) {
    throw new Error(entry.zipReadBlockedReason);
  }

  const zipFile = entry.zipFile;
  const entryName = entry.zipEntryName;
  if (!zipFile || !entryName) {
    return {text: '', truncated: false};
  }

  const limits = getZipLimits();
  const profileLabel = limits.isMobile ? 'móvil' : 'escritorio';
  const alreadyExtracted = zipSessionExtracted.get(zipFile) ?? 0;

  if (alreadyExtracted >= limits.maxZipTotalExtracted) {
    throw new Error(
      `Protección anti bomba ZIP: se alcanzó el tope de ${formatMb(limits.maxZipTotalExtracted)} extraídos en esta sesión (${profileLabel}).`,
    );
  }

  const {BlobReader, ZipReader} = await loadZipLib();
  const reader = new ZipReader(new BlobReader(zipFile), {useWebWorkers: false});

  try {
    const rawEntries = await reader.getEntries();
    const target = rawEntries.find((e) => !e.directory && e.filename === entryName);
    if (!target || target.directory) {
      throw new Error('No se encontró este archivo dentro del paquete .zip.');
    }

    const declaredSize = Math.max(0, target.uncompressedSize || 0);
    const compressedSize = Math.max(0, target.compressedSize || 0);
    const declaredRatio = declaredSize / Math.max(1, compressedSize);

    if (target.encrypted) {
      throw new Error('Este archivo dentro del .zip está cifrado con contraseña y no se abre localmente.');
    }
    if (declaredSize > 1024 * 1024 && declaredRatio > limits.maxCompressionRatio) {
      throw new Error(
        `Protección anti bomba ZIP: relación de compresión sospechosa (${Math.round(declaredRatio)}:1).`,
      );
    }
    if (declaredSize > limits.maxZipEntryBytes) {
      throw new Error(
        `Archivo demasiado grande (${formatMb(declaredSize)}). Límite actual en ${profileLabel}: ${formatMb(limits.maxZipEntryBytes)}.`,
      );
    }

    const maxPreview = getTextLimits().previewMaxBytes;
    const maxBytesForPreview = Math.min(maxPreview, limits.maxZipEntryBytes);
    const remainingSessionBudget = limits.maxZipTotalExtracted - alreadyExtracted;
    const hardStreamLimit = Math.min(limits.maxZipEntryBytes, remainingSessionBudget);
    const chunks: Uint8Array[] = [];
    let collectedBytes = 0;
    let totalStreamBytes = 0;
    let truncated = false;

    const guardedSink = new WritableStream<Uint8Array>({
      write(chunk, controller) {
        totalStreamBytes += chunk.byteLength;

        if (totalStreamBytes > hardStreamLimit) {
          controller.error(
            new Error(
              `Protección anti bomba ZIP: el archivo superó el límite real permitido (${formatMb(hardStreamLimit)} en modo ${profileLabel}).`,
            ),
          );
          return;
        }

        // Defend against spoofed ZIP headers whose real stream explodes far past declared size
        const realRatio = totalStreamBytes / Math.max(1, compressedSize);
        if (totalStreamBytes > 1024 * 1024 && realRatio > limits.maxCompressionRatio) {
          controller.error(
            new Error(
              `Protección anti bomba ZIP: expansión real anormal (${Math.round(realRatio)}:1) al descomprimir.`,
            ),
          );
          return;
        }

        if (collectedBytes < maxBytesForPreview) {
          const take = Math.min(chunk.byteLength, maxBytesForPreview - collectedBytes);
          chunks.push(take === chunk.byteLength ? chunk : chunk.subarray(0, take));
          collectedBytes += take;
        }

        if (totalStreamBytes > maxBytesForPreview) {
          truncated = true;
          controller.error(new Error(PREVIEW_TRUNCATE_STOP));
        }
      },
    });

    try {
      await target.getData(guardedSink);
    } catch (err) {
      if (!(err instanceof Error && err.message === PREVIEW_TRUNCATE_STOP)) {
        throw err;
      }
    } finally {
      zipSessionExtracted.set(zipFile, alreadyExtracted + totalStreamBytes);
    }

    const merged = new Uint8Array(collectedBytes);
    let offset = 0;
    for (const part of chunks) {
      merged.set(part, offset);
      offset += part.byteLength;
    }

    return {
      text: new TextDecoder('utf-8', {fatal: false}).decode(merged),
      truncated,
    };
  } finally {
    await reader.close();
  }
}

export async function readEntryText(entry: VirtualFileEntry): Promise<{
  text: string;
  truncated: boolean;
}> {
  if (entry.kind !== 'code') {
    throw new Error('Este archivo no es texto ni código legible.');
  }

  if (entry.zipFile && entry.zipEntryName) {
    return extractZipEntryText(entry);
  }

  if (entry.archiveFile && entry.archiveEntryPath) {
    const {extractArchiveEntryText} = await import('./archiveReader');
    return extractArchiveEntryText(entry);
  }

  const previewLimit = getTextLimits().previewMaxBytes;

  if (entry.zipBytes) {
    const slice =
      entry.zipBytes.byteLength > previewLimit
        ? entry.zipBytes.subarray(0, previewLimit)
        : entry.zipBytes;
    return {
      text: new TextDecoder('utf-8', {fatal: false}).decode(slice),
      truncated: entry.zipBytes.byteLength > previewLimit,
    };
  }

  if (entry.file) {
    const res = await readFileTextInChunks(entry.file, {maxBytes: previewLimit});
    return {text: res.text, truncated: res.truncated};
  }

  return {text: '', truncated: false};
}
