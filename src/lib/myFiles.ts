/**
 * Lector local de carpetas, archivos sueltos y archivos .zip (100% OFFLINE).
 * Bloquea ejecutables (.exe, .apk, .bat, etc.) sin leerlos ni ejecutarlos.
 */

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
  source: 'folder' | 'files' | 'zip';
  zipName?: string;
  warningReason?: string;
  /** Epoch ms modification date (from File.lastModified or .zip header if present). */
  lastModified?: number;
  /** File object for lazy text reading (folder / single file upload). */
  file?: File;
  /** Pre-extracted safe bytes inside a .zip (only for readable text/code entries). */
  zipBytes?: Uint8Array;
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

export const MAX_FILES = 600;
export const MAX_TEXT_READ_BYTES = 2 * 1024 * 1024; // 2 MB per previewed text file
export const MAX_ZIP_FILE_BYTES = 25 * 1024 * 1024; // 25 MB max .zip upload
export const MAX_ZIP_ENTRY_BYTES = 5 * 1024 * 1024; // 5 MB max uncompressed entry
export const MAX_ZIP_TOTAL_EXTRACTED = 25 * 1024 * 1024; // 25 MB total anti zip-bomb cap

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
  const warnings: string[] = [];
  if (file.size > MAX_ZIP_FILE_BYTES) {
    warnings.push(
      `${file.name} supera 25 MB y no se abrió para cuidar la memoria de tu equipo.`,
    );
    return {entries: [], warnings};
  }

  const {unzipSync} = await import('fflate');
  const buffer = await file.arrayBuffer();
  const data = new Uint8Array(buffer);

  const metaByPath = new Map<string, {size: number; originalSize: number; lastModified?: number}>();
  let totalPlanned = 0;
  let skippedBig = 0;
  let count = 0;

  const unzipped = unzipSync(data, {
    filter(entry) {
      // Skip macOS metadata and directories
      if (entry.name.endsWith('/') || entry.name.startsWith('__MACOSX/')) {
        return false;
      }
      if (count >= MAX_FILES) {
        return false;
      }
      count += 1;
      const estimatedSize = entry.originalSize || entry.size || 0;
      metaByPath.set(entry.name, {
        size: entry.size || 0,
        originalSize: estimatedSize,
        lastModified: file.lastModified || undefined,
      });

      const info = classifyFileName(entry.name);
      // NEVER decompress dangerous/executable or binary files inside a .zip
      if (info.kind !== 'code') {
        return false;
      }
      if (estimatedSize > MAX_ZIP_ENTRY_BYTES) {
        skippedBig += 1;
        return false;
      }
      if (totalPlanned + estimatedSize > MAX_ZIP_TOTAL_EXTRACTED) {
        skippedBig += 1;
        return false;
      }
      totalPlanned += estimatedSize;
      return true;
    },
  });

  if (skippedBig > 0) {
    warnings.push(
      `En ${file.name} se omitió la lectura de ${skippedBig} ${
        skippedBig === 1 ? 'archivo grande' : 'archivos grandes'
      } (> 5 MB o límite total de 25 MB).`,
    );
  }
  if (count >= MAX_FILES) {
    warnings.push(
      `En ${file.name} solo se listaron los primeros ${MAX_FILES} archivos.`,
    );
  }

  const entries: VirtualFileEntry[] = [];
  let idx = 0;

  for (const [entryPath, meta] of metaByPath.entries()) {
    idx += 1;
    const cleanPath = `${file.name}/${entryPath}`;
    const name = entryPath.split('/').pop() ?? entryPath;
    const info = classifyFileName(name);
    const bytes = unzipped[entryPath];
    const actualSize = bytes ? bytes.byteLength : meta.originalSize || meta.size;

    entries.push({
      id: makeId('zip', cleanPath, idx),
      name,
      path: cleanPath,
      size: actualSize,
      kind: info.kind,
      extension: info.extension,
      language: info.language,
      warningReason: info.warningReason,
      lastModified: meta.lastModified,
      source: 'zip',
      zipName: file.name,
      zipBytes: bytes,
    });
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

    if (entries.length >= MAX_FILES) {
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

      if (entries.length >= MAX_FILES) {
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

export async function readEntryText(entry: VirtualFileEntry): Promise<{
  text: string;
  truncated: boolean;
}> {
  if (entry.kind !== 'code') {
    throw new Error('Este archivo no es texto ni código legible.');
  }

  if (entry.zipBytes) {
    const {strFromU8} = await import('fflate');
    const slice =
      entry.zipBytes.byteLength > MAX_TEXT_READ_BYTES
        ? entry.zipBytes.subarray(0, MAX_TEXT_READ_BYTES)
        : entry.zipBytes;
    return {
      text: strFromU8(slice),
      truncated: entry.zipBytes.byteLength > MAX_TEXT_READ_BYTES,
    };
  }

  if (entry.file) {
    if (entry.file.size > MAX_TEXT_READ_BYTES) {
      const text = await entry.file.slice(0, MAX_TEXT_READ_BYTES).text();
      return {text, truncated: true};
    }
    const text = await entry.file.text();
    return {text, truncated: false};
  }

  return {text: '', truncated: false};
}
