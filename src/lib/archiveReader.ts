/**
 * Lector local bajo demanda para RAR, 7z y TAR usando libarchive.js (100% OFFLINE).
 * Se importa dinámicamente SOLO cuando el usuario abre uno de esos formatos.
 * Conserva límites anti-bomba adaptativos (escritorio vs móvil) y nunca extrae ejecutables.
 */

import {formatLimitMb, getTextLimits, isMobileDevice, readFileTextInChunks} from './chunkedText';
import {classifyFileName, getZipLimits, type VirtualFileEntry} from './myFiles';

const OTHER_ARCHIVE_EXT_RE =
  /\.(tar\.(gz|bz2|xz|zst)|rar|7z|tar|tgz|tbz2|txz|gz|bz2|xz)$/i;

export function isOtherArchiveName(name: string): boolean {
  return OTHER_ARCHIVE_EXT_RE.test(name);
}

export interface AdaptiveArchiveLimits {
  isMobile: boolean;
  maxArchiveFileBytes: number;
  maxFiles: number;
  maxEntryBytes: number;
  maxTotalExtracted: number;
}

export function getArchiveLimits(): AdaptiveArchiveLimits {
  const mobile = isMobileDevice();
  const base = getZipLimits();
  return {
    isMobile: mobile,
    maxArchiveFileBytes: mobile ? 60 * 1024 * 1024 : 150 * 1024 * 1024,
    maxFiles: base.maxFiles,
    maxEntryBytes: base.maxZipEntryBytes,
    maxTotalExtracted: base.maxZipTotalExtracted,
  };
}

// Tracks cumulative decompressed bytes per archive during the current session
const archiveSessionExtracted = new WeakMap<File, number>();

type LibArchiveModule = typeof import('libarchive.js');
let archiveLibPromise: Promise<LibArchiveModule> | null = null;

async function loadArchiveLib(): Promise<LibArchiveModule> {
  if (!archiveLibPromise) {
    archiveLibPromise = import('libarchive.js').then((mod) => {
      const base =
        typeof import.meta !== 'undefined' && import.meta.env?.BASE_URL
          ? import.meta.env.BASE_URL
          : '/';
      const normalizedBase = base.endsWith('/') ? base : `${base}/`;
      mod.Archive.init({
        workerUrl: `${normalizedBase}vendor/libarchive/worker-bundle.js`,
      });
      return mod;
    });
  }
  return archiveLibPromise;
}

function getArchiveFormatLabel(name: string): string {
  const lower = name.toLowerCase();
  if (lower.endsWith('.tar.gz') || lower.endsWith('.tgz')) return 'tar.gz';
  if (lower.endsWith('.tar.bz2') || lower.endsWith('.tbz2')) return 'tar.bz2';
  if (lower.endsWith('.tar.xz') || lower.endsWith('.txz')) return 'tar.xz';
  if (lower.endsWith('.rar')) return 'rar';
  if (lower.endsWith('.7z')) return '7z';
  if (lower.endsWith('.tar')) return 'tar';
  return lower.split('.').pop() || 'arq';
}

export async function readOtherArchiveFile(file: File): Promise<{
  entries: VirtualFileEntry[];
  warnings: string[];
}> {
  const limits = getArchiveLimits();
  const warnings: string[] = [];
  const profileLabel = limits.isMobile ? 'móvil' : 'escritorio';

  if (file.size > limits.maxArchiveFileBytes) {
    warnings.push(
      `${file.name} supera el límite de ${formatLimitMb(limits.maxArchiveFileBytes)} para modo ${profileLabel} y no se abrió para cuidar la memoria de tu equipo.`,
    );
    return {entries: [], warnings};
  }

  const {Archive} = await loadArchiveLib();
  const archive = await Archive.open(file);

  const entries: VirtualFileEntry[] = [];
  let skippedBig = 0;
  let reachedFileLimit = false;
  let isEncrypted = false;
  let idx = 0;

  try {
    try {
      isEncrypted = (await archive.hasEncryptedData()) === true;
    } catch {
      isEncrypted = false;
    }

    // Listing only: zero entry contents are extracted here
    const rawEntries = await archive.getFilesArray();

    for (const item of rawEntries) {
      if (typeof item.file === 'string') {
        continue;
      }
      const entryName = item.file.name;
      const fullPath = `${item.path}${entryName}`;
      if (!entryName || fullPath.startsWith('__MACOSX/') || fullPath.includes('/__MACOSX/')) {
        continue;
      }
      if (entries.length >= limits.maxFiles) {
        reachedFileLimit = true;
        break;
      }

      idx += 1;
      const cleanPath = `${file.name}/${fullPath}`;
      const info = classifyFileName(entryName);
      const entrySize = Math.max(0, Number(item.file.size) || 0);
      const rawModified = Number(item.file.lastModified) || 0;
      // libarchive reports nanoseconds on some formats
      const lastModified =
        rawModified > 1e14
          ? Math.round(rawModified / 1e6)
          : rawModified > 0
            ? rawModified
            : file.lastModified || undefined;

      let archiveReadBlockedReason: string | undefined;
      if (info.kind === 'code') {
        if (isEncrypted) {
          archiveReadBlockedReason =
            'Este paquete está cifrado con contraseña y no se abre localmente.';
        } else if (entrySize > limits.maxEntryBytes) {
          skippedBig += 1;
          archiveReadBlockedReason = `Archivo demasiado grande (${formatLimitMb(entrySize)}). Límite actual en ${profileLabel}: ${formatLimitMb(limits.maxEntryBytes)}.`;
        }
      }

      entries.push({
        id: `arq:${idx}:${cleanPath}`,
        name: entryName,
        path: cleanPath,
        size: entrySize,
        kind: info.kind,
        extension: info.extension,
        language: info.language,
        warningReason: info.warningReason,
        lastModified,
        source: 'archive',
        zipName: file.name,
        archiveFile: info.kind === 'code' ? file : undefined,
        archiveEntryPath: info.kind === 'code' ? fullPath : undefined,
        archiveReadBlockedReason,
      });
    }
  } finally {
    await archive.close();
  }

  const fmt = getArchiveFormatLabel(file.name).toUpperCase();
  if (isEncrypted) {
    warnings.push(
      `El paquete ${fmt} "${file.name}" tiene contenido cifrado; solo se listan nombres y pesos.`,
    );
  }
  if (skippedBig > 0) {
    warnings.push(
      `En ${file.name} se bloqueó la extracción de ${skippedBig} ${
        skippedBig === 1 ? 'archivo grande' : 'archivos grandes'
      } (> ${formatLimitMb(limits.maxEntryBytes)} en modo ${profileLabel}).`,
    );
  }
  if (reachedFileLimit) {
    warnings.push(
      `En ${file.name} solo se listaron los primeros ${limits.maxFiles} archivos (límite en modo ${profileLabel}).`,
    );
  }

  return {entries, warnings};
}

export async function extractArchiveEntryText(entry: VirtualFileEntry): Promise<{
  text: string;
  truncated: boolean;
}> {
  if (entry.archiveReadBlockedReason) {
    throw new Error(entry.archiveReadBlockedReason);
  }

  const archiveFile = entry.archiveFile;
  const targetPath = entry.archiveEntryPath;
  if (!archiveFile || !targetPath) {
    return {text: '', truncated: false};
  }

  const limits = getArchiveLimits();
  const profileLabel = limits.isMobile ? 'móvil' : 'escritorio';
  const alreadyExtracted = archiveSessionExtracted.get(archiveFile) ?? 0;

  if (alreadyExtracted >= limits.maxTotalExtracted) {
    throw new Error(
      `Protección anti bomba: se alcanzó el tope de ${formatLimitMb(limits.maxTotalExtracted)} extraídos en esta sesión (${profileLabel}).`,
    );
  }

  const {Archive} = await loadArchiveLib();
  const archive = await Archive.open(archiveFile);

  try {
    const rawEntries = await archive.getFilesArray();
    const match = rawEntries.find(
      (item) => typeof item.file !== 'string' && `${item.path}${item.file.name}` === targetPath,
    );
    if (!match || typeof match.file === 'string') {
      throw new Error('No se encontró este archivo dentro del paquete comprimido.');
    }

    const declaredSize = Math.max(0, Number(match.file.size) || 0);
    if (declaredSize > limits.maxEntryBytes) {
      throw new Error(
        `Archivo demasiado grande (${formatLimitMb(declaredSize)}). Límite actual en ${profileLabel}: ${formatLimitMb(limits.maxEntryBytes)}.`,
      );
    }

    const extractedFile = await match.file.extract();
    const realSize = extractedFile.size;
    archiveSessionExtracted.set(archiveFile, alreadyExtracted + realSize);

    // Defend against spoofed headers whose real extracted size exceeds anti-bomb limits
    if (realSize > limits.maxEntryBytes) {
      throw new Error(
        `Protección anti bomba: el archivo extraído (${formatLimitMb(realSize)}) supera el límite de ${formatLimitMb(limits.maxEntryBytes)} (${profileLabel}).`,
      );
    }
    if (alreadyExtracted + realSize > limits.maxTotalExtracted) {
      throw new Error(
        `Protección anti bomba: se superó el tope acumulado de ${formatLimitMb(limits.maxTotalExtracted)} en esta sesión (${profileLabel}).`,
      );
    }

    const previewLimit = Math.min(getTextLimits().previewMaxBytes, limits.maxEntryBytes);
    const res = await readFileTextInChunks(extractedFile, {maxBytes: previewLimit});
    return {text: res.text, truncated: res.truncated};
  } finally {
    await archive.close();
  }
}
