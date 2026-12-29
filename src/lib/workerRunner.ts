/**
 * Ejecutor ligero de Web Workers con progreso y cancelación real (worker.terminate()).
 * Si el entorno no admite Workers, ejecuta el fallback seguro en el hilo principal.
 */

export type WorkerOutboundMessage<TResult> =
  | {type: 'progress'; progress: number; label?: string}
  | {type: 'done'; result: TResult}
  | {type: 'error'; message: string};

export interface RunWorkerOptions<TPayload, TResult> {
  createWorker: () => Worker;
  payload: TPayload;
  onProgress?: (progress: number, label?: string) => void;
  signal?: AbortSignal;
  fallback: () => TResult | Promise<TResult>;
}

export function isAbortError(err: unknown): boolean {
  return err instanceof Error && err.name === 'AbortError';
}

function makeAbortError(): Error {
  const err = new Error('Operación cancelada por el usuario.');
  err.name = 'AbortError';
  return err;
}

export async function runWorkerTask<TPayload, TResult>(
  options: RunWorkerOptions<TPayload, TResult>,
): Promise<TResult> {
  if (options.signal?.aborted) {
    throw makeAbortError();
  }

  if (typeof Worker === 'undefined') {
    const result = await options.fallback();
    if (options.signal?.aborted) {
      throw makeAbortError();
    }
    return result;
  }

  return new Promise<TResult>((resolve, reject) => {
    let worker: Worker | null = null;
    let settled = false;

    const cleanup = () => {
      if (options.signal) {
        options.signal.removeEventListener('abort', handleAbort);
      }
      if (worker) {
        worker.onmessage = null;
        worker.onerror = null;
        worker.terminate();
        worker = null;
      }
    };

    const fail = (err: unknown) => {
      if (settled) return;
      settled = true;
      cleanup();
      reject(err instanceof Error ? err : new Error(String(err)));
    };

    const finish = (value: TResult) => {
      if (settled) return;
      settled = true;
      cleanup();
      resolve(value);
    };

    const handleAbort = () => {
      fail(makeAbortError());
    };

    try {
      worker = options.createWorker();
    } catch {
      cleanup();
      Promise.resolve(options.fallback()).then(finish, fail);
      return;
    }

    if (options.signal) {
      options.signal.addEventListener('abort', handleAbort, {once: true});
    }

    worker.onmessage = (event: MessageEvent<WorkerOutboundMessage<TResult>>) => {
      const msg = event.data;
      if (!msg || typeof msg !== 'object') return;
      if (msg.type === 'progress') {
        options.onProgress?.(msg.progress, msg.label);
      } else if (msg.type === 'done') {
        finish(msg.result);
      } else if (msg.type === 'error') {
        fail(new Error(msg.message || 'Error en el proceso en segundo plano.'));
      }
    };

    worker.onerror = () => {
      fail(new Error('No se pudo completar el proceso en segundo plano.'));
    };

    try {
      worker.postMessage(options.payload);
    } catch (err) {
      fail(err);
    }
  });
}
