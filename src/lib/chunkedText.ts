/**
 * Lector local de archivos de texto por trozos usando File.slice() (100% OFFLINE).
 * Decodifica UTF-8 en flujo continuo para no cortar caracteres acentuados ni emojis
 * entre bloques, y adapta los límites automáticamente según el dispositivo.
 */

export interface AdaptiveTextLimits {
  isMobile: boolean;
  chunkBytes: number;
  previewMaxBytes: number;
  doctorMaxBytes: number;
  formatterMaxBytes: number;
  objMaxBytes: number;
  auxMaxBytes: number;
}

export interface ChunkedReadOptions {
  maxBytes: number;
  chunkBytes?: number;
  onProgress?: (bytesRead: number, totalBytes: number) => void;
  signal?: AbortSignal;
}

export interface ChunkedReadResult {
  text: string;
  truncated: boolean;
  bytesRead: number;
  totalBytes: number;
  chunks: number;
}

export function isMobileDevice(): boolean {
  if (typeof window === 'undefined' || typeof navigator === 'undefined') {
    return false;
  }
  const nav = navigator as Navigator & {
    userAgentData?: {mobile?: boolean};
    deviceMemory?: number;
  };
  if (nav.userAgentData?.mobile === true) return true;
  if (typeof nav.deviceMemory === 'number' && nav.deviceMemory <= 4) return true;
  if (typeof window.matchMedia === 'function' && window.matchMedia('(pointer: coarse)').matches) {
    return true;
  }
  return window.innerWidth < 768;
}

export function getTextLimits(): AdaptiveTextLimits {
  const mobile = isMobileDevice();
  if (mobile) {
    return {
      isMobile: true,
      chunkBytes: 256 * 1024, // 256 KB por trozo en móvil
      previewMaxBytes: 2 * 1024 * 1024, // 2 MB vista previa en Mis Archivos
      doctorMaxBytes: 3 * 1024 * 1024, // 3 MB archivo suelto en Doctor
      formatterMaxBytes: 2 * 1024 * 1024, // 2 MB en Formateador
      objMaxBytes: 10 * 1024 * 1024, // 10 MB en Graficador 3D
      auxMaxBytes: 6 * 1024 * 1024, // 6 MB en JSON / usb.ids
    };
  }
  return {
    isMobile: false,
    chunkBytes: 512 * 1024, // 512 KB por trozo en escritorio
    previewMaxBytes: 4 * 1024 * 1024, // 4 MB vista previa en Mis Archivos
    doctorMaxBytes: 6 * 1024 * 1024, // 6 MB archivo suelto en Doctor
    formatterMaxBytes: 5 * 1024 * 1024, // 5 MB en Formateador
    objMaxBytes: 20 * 1024 * 1024, // 20 MB en Graficador 3D
    auxMaxBytes: 10 * 1024 * 1024, // 10 MB en JSON / usb.ids
  };
}

export function formatLimitMb(bytes: number): string {
  const mb = bytes / (1024 * 1024);
  return `${Number.isInteger(mb) ? mb : mb.toFixed(1)} MB`;
}

function createAbortError(): Error {
  const err = new Error('Lectura cancelada.');
  err.name = 'AbortError';
  return err;
}

/**
 * Lee un File en trozos secuenciales con File.slice() y TextDecoder en streaming.
 * Nunca carga en memoria más allá de maxBytes.
 */
export async function readFileTextInChunks(
  file: Blob,
  options: ChunkedReadOptions,
): Promise<ChunkedReadResult> {
  const limits = getTextLimits();
  const maxBytes = Math.max(0, options.maxBytes);
  const chunkSize = Math.max(16 * 1024, options.chunkBytes ?? limits.chunkBytes);
  const totalBytes = file.size;
  const targetBytes = Math.min(totalBytes, maxBytes);
  const truncated = totalBytes > maxBytes;

  if (totalBytes === 0 || targetBytes === 0) {
    return {
      text: '',
      truncated,
      bytesRead: 0,
      totalBytes,
      chunks: 0,
    };
  }

  const decoder = new TextDecoder('utf-8', {fatal: false});
  const parts: string[] = [];
  let offset = 0;
  let chunks = 0;

  while (offset < targetBytes) {
    if (options.signal?.aborted) {
      throw createAbortError();
    }

    const end = Math.min(offset + chunkSize, targetBytes);
    const buffer = await file.slice(offset, end).arrayBuffer();
    if (options.signal?.aborted) {
      throw createAbortError();
    }

    const isLast = end >= targetBytes;
    const chunkText = decoder.decode(buffer, {stream: !isLast || truncated});
    if (chunkText) {
      parts.push(chunkText);
    }

    offset = end;
    chunks += 1;
    options.onProgress?.(offset, targetBytes);

    // Yield periodically so large multi-chunk reads never freeze mobile UI
    if (!isLast && chunks % 4 === 0) {
      await new Promise<void>((resolve) => {
        if (typeof setTimeout === 'function') {
          setTimeout(resolve, 0);
        } else {
          resolve();
        }
      });
    }
  }

  return {
    text: parts.join(''),
    truncated,
    bytesRead: offset,
    totalBytes,
    chunks,
  };
}
