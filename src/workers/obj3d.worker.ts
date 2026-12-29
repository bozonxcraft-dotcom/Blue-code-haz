import {parseObjText, type Geometry3D} from '../lib/graficador3d';

export interface Obj3DWorkerPayload {
  text: string;
  sourceName: string;
}

type OutMsg =
  | {type: 'progress'; progress: number; label?: string}
  | {type: 'done'; result: Geometry3D}
  | {type: 'error'; message: string};

const scope = self as unknown as {
  onmessage: ((e: MessageEvent<Obj3DWorkerPayload>) => void) | null;
  postMessage: (msg: OutMsg, transfer?: Transferable[]) => void;
};

scope.onmessage = (event) => {
  const payload = event.data;
  try {
    scope.postMessage({
      type: 'progress',
      progress: 65,
      label: 'Construyendo geometría 3D...',
    });

    const result = parseObjText(payload.text, payload.sourceName);

    scope.postMessage({type: 'progress', progress: 95, label: 'Enviando malla al visor...'});
    // Zero-copy transfer of typed array buffers back to main thread
    scope.postMessage({type: 'done', result}, [
      result.segments.buffer,
      result.parts.buffer,
      result.details.buffer,
    ]);
  } catch (err) {
    scope.postMessage({
      type: 'error',
      message: err instanceof Error ? err.message : 'No se pudo procesar el modelo .obj.',
    });
  }
};
