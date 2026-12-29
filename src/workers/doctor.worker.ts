import {
  analyzeProjectBundle,
  analyzeProjectCode,
  type DoctorReport,
} from '../lib/securityDoctor';

export type DoctorWorkerPayload =
  | {mode: 'single'; code: string; fileName?: string}
  | {
      mode: 'bundle';
      files: Array<{path: string; content: string}>;
      blockedFiles: string[];
    };

type OutMsg =
  | {type: 'progress'; progress: number; label?: string}
  | {type: 'done'; result: DoctorReport}
  | {type: 'error'; message: string};

const scope = self as unknown as {
  onmessage: ((e: MessageEvent<DoctorWorkerPayload>) => void) | null;
  postMessage: (msg: OutMsg) => void;
};

scope.onmessage = (event) => {
  const payload = event.data;
  try {
    scope.postMessage({
      type: 'progress',
      progress: 35,
      label:
        payload.mode === 'bundle'
          ? `Analizando ${payload.files.length} archivos en segundo plano...`
          : 'Analizando código en segundo plano...',
    });

    const result =
      payload.mode === 'bundle'
        ? analyzeProjectBundle(payload.files, payload.blockedFiles)
        : analyzeProjectCode(payload.code, payload.fileName);

    scope.postMessage({type: 'progress', progress: 95, label: 'Generando reporte...'});
    scope.postMessage({type: 'done', result});
  } catch (err) {
    scope.postMessage({
      type: 'error',
      message: err instanceof Error ? err.message : 'No se pudo analizar el código.',
    });
  }
};
