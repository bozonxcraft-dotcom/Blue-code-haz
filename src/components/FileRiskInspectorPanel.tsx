import React, {useRef, useState} from 'react';
import {AlertTriangle, Download, FileSearch, ShieldAlert, Upload} from 'lucide-react';
import {
  inspectBrowserFile,
  INSPECTOR_DISCLAIMER,
  MAX_FILE_INSPECT_BYTES,
  type FileRiskReport,
} from '../lib/fileRiskInspector';
import {formatBytes} from '../lib/storage';

interface FileRiskInspectorPanelProps {
  externalReport?: FileRiskReport | null;
}

export const FileRiskInspectorPanel: React.FC<FileRiskInspectorPanelProps> = ({externalReport}) => {
  const inputRef = useRef<HTMLInputElement | null>(null);
  const [localReport, setLocalReport] = useState<FileRiskReport | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const report = localReport ?? externalReport ?? null;

  const handleFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setErrorMsg(null);
    try {
      const res = await inspectBrowserFile(file);
      setLocalReport(res);
    } catch {
      setErrorMsg('No se pudo leer el encabezado del archivo.');
    }
  };

  const handleDownloadReport = () => {
    if (!report) return;
    const blob = new Blob([JSON.stringify(report, null, 2)], {type: 'application/json'});
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    const safeName = report.fileName.replace(/[^\w.-]+/g, '_').slice(0, 60) || 'archivo';
    a.download = `reporte-revision-${safeName}.json`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
  };

  return (
    <section
      aria-label="Revisor defensivo de PDF e imágenes"
      className="calm-surface mt-5 rounded-3xl p-5 sm:p-6"
    >
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="flex items-start gap-3">
          <span
            className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl"
            style={{backgroundColor: 'var(--accent-soft)', color: 'var(--accent-text)'}}
          >
            <FileSearch className="h-5 w-5" aria-hidden="true" />
          </span>
          <div>
            <h2 className="text-base font-bold sm:text-lg" style={{color: 'var(--text-primary)'}}>
              Revisor preventivo de PDF e imágenes
            </h2>
            <p className="mt-0.5 text-xs leading-relaxed sm:text-sm" style={{color: 'var(--text-secondary)'}}>
              Compara la extensión contra los primeros bytes (máx. {Math.round(MAX_FILE_INSPECT_BYTES / (1024 * 1024))} MB) y busca <code className="font-code">/JBIG2Decode</code> sin abrir ni mostrar el archivo.
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={() => inputRef.current?.click()}
          className="flex min-h-[44px] items-center gap-2 rounded-xl border px-4 text-sm font-semibold whitespace-nowrap"
          style={{
            backgroundColor: 'var(--bg-canvas)',
            borderColor: 'var(--border-strong)',
            color: 'var(--text-primary)',
          }}
        >
          <Upload className="h-4 w-4 shrink-0" aria-hidden="true" />
          Revisar PDF / imagen
        </button>
        <input
          ref={inputRef}
          type="file"
          accept=".pdf,.gif,.png,.jpg,.jpeg,.webp,.bmp,.tif,.tiff,.ico"
          onChange={handleFile}
          className="hidden"
          aria-label="Seleccionar PDF o imagen para revisión preventiva"
        />
      </div>

      <p
        className="mt-3 rounded-xl border px-3.5 py-2.5 text-xs leading-relaxed"
        style={{
          backgroundColor: 'var(--bg-subtle)',
          borderColor: 'var(--border-hairline)',
          color: 'var(--text-primary)',
        }}
      >
        <strong style={{color: 'var(--warning-text)'}}>Alcance real:</strong> {INSPECTOR_DISCLAIMER}
      </p>

      {errorMsg && (
        <p
          role="alert"
          className="mt-3 rounded-xl px-3.5 py-2 text-xs font-medium"
          style={{backgroundColor: 'var(--danger-bg)', color: 'var(--danger-text)'}}
        >
          {errorMsg}
        </p>
      )}

      {report && (
        <div
          role="status"
          aria-live="polite"
          className="mt-4 rounded-2xl border p-4"
          style={{
            backgroundColor: report.verdict === 'revisar' ? 'var(--warning-bg)' : 'var(--bg-canvas)',
            borderColor: report.verdict === 'revisar' ? 'var(--warning-text)' : 'var(--border-hairline)',
          }}
        >
          <div className="flex flex-wrap items-center gap-2">
            {report.verdict === 'revisar' ? (
              <ShieldAlert className="h-5 w-5 shrink-0" style={{color: 'var(--warning-text)'}} aria-hidden="true" />
            ) : (
              <AlertTriangle className="h-5 w-5 shrink-0" style={{color: 'var(--text-secondary)'}} aria-hidden="true" />
            )}
            <span
              className="text-sm font-bold"
              style={{color: report.verdict === 'revisar' ? 'var(--warning-text)' : 'var(--text-primary)'}}
            >
              {report.verdictLabel}
            </span>
          </div>

          <div className="mt-2 flex flex-wrap items-center justify-between gap-2">
            <p className="font-code text-xs" style={{color: 'var(--text-secondary)'}}>
              {report.fileName} · ext: .{report.declaredExt || 'sin'} · bytes: {report.detectedFormat.toUpperCase()} · leído: {formatBytes(report.bytesRead)} / {formatBytes(report.totalSize)}
            </p>
            <button
              type="button"
              onClick={handleDownloadReport}
              className="flex min-h-[36px] items-center gap-1.5 rounded-lg border px-3 text-xs font-semibold whitespace-nowrap"
              style={{
                backgroundColor: 'var(--bg-surface)',
                borderColor: 'var(--border-strong)',
                color: 'var(--text-primary)',
              }}
            >
              <Download className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              Descargar reporte (.json)
            </button>
          </div>

          {report.sha256 && (
            <p className="font-code mt-1.5 break-all text-[11px]" style={{color: 'var(--text-secondary)'}}>
              SHA-256 ({report.sha256Scope === 'primeros_4mb' ? 'primeros 4 MB' : 'archivo completo'}): {report.sha256}
            </p>
          )}

          {report.findings.length > 0 && (
            <ul className="mt-3 space-y-2">
              {report.findings.map((f) => (
                <li
                  key={f.code}
                  className="rounded-xl border px-3 py-2 text-xs leading-relaxed"
                  style={{
                    backgroundColor: 'var(--bg-surface)',
                    borderColor: 'var(--border-hairline)',
                    color: 'var(--text-primary)',
                  }}
                >
                  <p className="font-bold">{f.title}</p>
                  <p className="mt-0.5" style={{color: 'var(--text-secondary)'}}>{f.detail}</p>
                </li>
              ))}
            </ul>
          )}
        </div>
      )}

      <details
        className="mt-3 rounded-xl border px-3.5 py-2.5 text-xs leading-relaxed"
        style={{
          backgroundColor: 'var(--bg-subtle)',
          borderColor: 'var(--border-hairline)',
          color: 'var(--text-primary)',
        }}
      >
        <summary className="cursor-pointer font-semibold">
          Qué hacer si sospechas de un archivo o un ataque
        </summary>
        <ul className="mt-2 list-disc space-y-1 pl-4" style={{color: 'var(--text-secondary)'}}>
          <li>No abras ni reenvíes el archivo sospechoso.</li>
          <li>Actualiza tu sistema operativo y aplicaciones al último parche de seguridad.</li>
          <li>Reinicia el dispositivo (muchos ataques en memoria se pierden al reiniciar).</li>
          <li>En iPhone o iPad, valora activar <strong>Modo de Aislamiento</strong> en Ajustes → Privacidad y seguridad.</li>
          <li>Si hay riesgo real, realiza una revisión forense en una PC aparte con herramientas oficiales (por ejemplo, MVT de Amnistía Internacional).</li>
        </ul>
      </details>
    </section>
  );
};
