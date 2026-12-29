import {formatCode, type FormatResult} from '../lib/codeFormatter';
import type {FormatAction, FormatLanguage, IndentStyle} from '../lib/storage';

export interface FormatterWorkerPayload {
  input: string;
  language: FormatLanguage;
  action: FormatAction;
  indent: IndentStyle;
  removeComments: boolean;
}

type OutMsg =
  | {type: 'progress'; progress: number; label?: string}
  | {type: 'done'; result: FormatResult}
  | {type: 'error'; message: string};

const scope = self as unknown as {
  onmessage: ((e: MessageEvent<FormatterWorkerPayload>) => void) | null;
  postMessage: (msg: OutMsg) => void;
};

scope.onmessage = (event) => {
  const payload = event.data;
  try {
    scope.postMessage({
      type: 'progress',
      progress: 35,
      label: payload.action === 'minify' ? 'Minificando en segundo plano...' : 'Formateando en segundo plano...',
    });

    const result = formatCode(
      payload.input,
      payload.language,
      payload.action,
      payload.indent,
      payload.removeComments,
    );

    scope.postMessage({type: 'progress', progress: 100, label: 'Listo'});
    scope.postMessage({type: 'done', result});
  } catch (err) {
    scope.postMessage({
      type: 'error',
      message: err instanceof Error ? err.message : 'No se pudo formatear el código.',
    });
  }
};
