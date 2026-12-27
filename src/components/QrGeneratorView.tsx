import React, {useEffect, useMemo, useRef, useState} from 'react';
import QRCode from 'qrcode';
import {ArrowLeft, BookmarkPlus, Check, Copy, Download, Trash2} from 'lucide-react';
import {ToolCosmicIcon} from './ToolCosmicIcon';
import {
  buildQrPayload,
  makeQrLabel,
  QR_BG_PRESETS,
  QR_COLOR_PRESETS,
  qrKindLabel,
} from '../lib/qrHelper';
import type {QrHistoryItem, QrKind, QrState} from '../lib/storage';

interface QrGeneratorViewProps {
  state: QrState;
  onChange: (next: QrState) => void;
  onBack: () => void;
}

const KINDS: ReadonlyArray<QrKind> = ['text', 'wifi', 'email', 'phone', 'whatsapp'];
const SIZES: ReadonlyArray<512 | 1024 | 1536> = [512, 1024, 1536];
const LEVELS: ReadonlyArray<'L' | 'M' | 'Q' | 'H'> = ['L', 'M', 'Q', 'H'];

export const QrGeneratorView: React.FC<QrGeneratorViewProps> = ({state, onChange, onBack}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<string | null>(null);

  const payload = useMemo(() => buildQrPayload(state), [state]);

  const update = (patch: Partial<QrState>) => {
    onChange({...state, ...patch});
  };

  const showTempFeedback = (msg: string) => {
    setFeedback(msg);
    window.setTimeout(() => setFeedback(null), 1800);
  };

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    if (!payload) {
      const ctx = canvas.getContext('2d');
      ctx?.clearRect(0, 0, canvas.width, canvas.height);
      setError(null);
      return;
    }

    let cancelled = false;
    QRCode.toCanvas(
      canvas,
      payload,
      {
        width: 320,
        margin: state.margin,
        errorCorrectionLevel: state.level,
        color: {dark: state.color, light: state.bgColor},
      },
      (err) => {
        if (cancelled) return;
        setError(err ? 'El texto es demasiado largo para este nivel de corrección.' : null);
      },
    );

    return () => {
      cancelled = true;
    };
  }, [payload, state.color, state.bgColor, state.margin, state.level]);

  const handleDownloadPng = async () => {
    if (!payload) return;
    try {
      const offscreen = document.createElement('canvas');
      await QRCode.toCanvas(offscreen, payload, {
        width: state.size,
        margin: state.margin,
        errorCorrectionLevel: state.level,
        color: {dark: state.color, light: state.bgColor},
      });
      const dataUrl = offscreen.toDataURL('image/png');
      const link = document.createElement('a');
      link.href = dataUrl;
      link.download = `blue-codet-qr-${state.size}px.png`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      showTempFeedback('PNG descargado');
    } catch {
      setError('No se pudo generar la imagen PNG.');
    }
  };

  const handleCopyImage = async () => {
    const canvas = canvasRef.current;
    if (!canvas || !payload || typeof ClipboardItem === 'undefined') {
      showTempFeedback('Usa Descargar PNG en este navegador');
      return;
    }
    try {
      const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, 'image/png'));
      if (!blob) throw new Error('Sin imagen');
      await navigator.clipboard.write([new ClipboardItem({'image/png': blob})]);
      showTempFeedback('Imagen copiada');
    } catch {
      showTempFeedback('Usa Descargar PNG');
    }
  };

  const handleSaveHistory = () => {
    if (!payload) return;
    const item: QrHistoryItem = {
      id: `${Date.now()}`,
      label: makeQrLabel(state),
      kind: state.kind,
      payload,
      color: state.color,
      bgColor: state.bgColor,
      createdAt: new Date().toLocaleDateString('es-CO'),
    };
    update({history: [item, ...state.history.filter((h) => h.payload !== payload)].slice(0, 8)});
    showTempFeedback('Guardado en recientes');
  };

  const restoreHistory = (item: QrHistoryItem) => {
    update({kind: 'text', text: item.payload, color: item.color, bgColor: item.bgColor});
  };

  const removeHistory = (id: string) => {
    update({history: state.history.filter((item) => item.id !== id)});
  };

  return (
    <div className="mx-auto w-full max-w-6xl px-4 py-5 sm:px-6 sm:py-7">
      <header className="cosmic-header-banner rounded-2xl p-4 sm:px-5 sm:py-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex min-w-0 items-center gap-3">
            <button
              type="button"
              onClick={onBack}
              className="b3-tab-btn flex min-h-[40px] shrink-0 items-center gap-1.5 rounded-xl border px-3 text-sm font-medium whitespace-nowrap"
              style={{
                backgroundColor: 'var(--bg-surface)',
                borderColor: 'var(--border-hairline)',
                color: 'var(--text-primary)',
              }}
            >
              <ArrowLeft className="h-4 w-4 shrink-0" aria-hidden="true" />
              Inicio
            </button>
            <ToolCosmicIcon id="qr" cosmicPos="46% 36%" sizeClass="h-10 w-10" />
            <div className="min-w-0">
              <h1 className="cosmos-text-primary truncate text-xl font-bold tracking-tight sm:text-2xl">
                Generador de QR
              </h1>
              <p className="text-xs" style={{color: 'var(--text-muted)'}}>
                Estudio local sin conexión · PNG de alta nitidez
              </p>
            </div>
          </div>

          <span className="font-code text-xs font-semibold" style={{color: 'var(--accent-text)'}}>
            {qrKindLabel(state.kind)} · {state.size}px · {state.level}
          </span>
        </div>
      </header>

      <div
        role="tablist"
        aria-label="Tipo de contenido QR"
        className="b3-hstrip mt-4 flex gap-1.5 rounded-2xl p-1.5"
        style={{backgroundColor: 'var(--bg-subtle)'}}
      >
        {KINDS.map((kind) => {
          const active = state.kind === kind;
          return (
            <button
              key={kind}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => update({kind})}
              className="b3-tab-btn min-h-[42px] shrink-0 rounded-xl px-4 text-xs font-semibold whitespace-nowrap sm:text-sm"
              style={{
                backgroundColor: active ? 'var(--accent)' : 'transparent',
                color: active ? '#FFFFFF' : 'var(--text-secondary)',
              }}
            >
              {qrKindLabel(kind)}
            </button>
          );
        })}
      </div>

      <div className="mt-4 grid grid-cols-1 items-start gap-5 lg:grid-cols-12">
        <div className="calm-surface rounded-2xl p-5 sm:p-6 lg:col-span-7">
          <div key={state.kind} className="b3-panel-in">
            {state.kind === 'text' && (
              <Field label="Texto o enlace" htmlFor="qr-text">
                <textarea
                  id="qr-text"
                  rows={4}
                  value={state.text}
                  onChange={(e) => update({text: e.target.value})}
                  placeholder="https://tu-sitio.com o cualquier mensaje"
                  className="w-full resize-y rounded-xl border p-3.5 text-sm leading-relaxed"
                  style={inputStyle}
                />
              </Field>
            )}

            {state.kind === 'wifi' && (
              <div className="flex flex-col gap-4">
                <Field label="Nombre de la red (SSID)" htmlFor="qr-wifi-ssid">
                  <input
                    id="qr-wifi-ssid"
                    type="text"
                    value={state.wifiSsid}
                    onChange={(e) => update({wifiSsid: e.target.value})}
                    placeholder="MiWiFi"
                    className="min-h-[46px] w-full rounded-xl border px-3.5 text-sm"
                    style={inputStyle}
                  />
                </Field>
                <Field label="Seguridad" htmlFor="qr-wifi-sec">
                  <select
                    id="qr-wifi-sec"
                    value={state.wifiSecurity}
                    onChange={(e) => update({wifiSecurity: e.target.value as QrState['wifiSecurity']})}
                    className="min-h-[46px] w-full rounded-xl border px-3.5 text-sm"
                    style={inputStyle}
                  >
                    <option value="WPA">WPA / WPA2</option>
                    <option value="WEP">WEP</option>
                    <option value="nopass">Sin contraseña</option>
                  </select>
                </Field>
                {state.wifiSecurity !== 'nopass' && (
                  <Field label="Contraseña" htmlFor="qr-wifi-pass">
                    <input
                      id="qr-wifi-pass"
                      type="text"
                      value={state.wifiPassword}
                      onChange={(e) => update({wifiPassword: e.target.value})}
                      placeholder="Contraseña de la red"
                      className="min-h-[46px] w-full rounded-xl border px-3.5 text-sm"
                      style={inputStyle}
                    />
                  </Field>
                )}
              </div>
            )}

            {state.kind === 'email' && (
              <div className="flex flex-col gap-4">
                <Field label="Correo destino" htmlFor="qr-email-to">
                  <input
                    id="qr-email-to"
                    type="email"
                    inputMode="email"
                    value={state.emailTo}
                    onChange={(e) => update({emailTo: e.target.value})}
                    placeholder="hola@ejemplo.com"
                    className="min-h-[46px] w-full rounded-xl border px-3.5 text-sm"
                    style={inputStyle}
                  />
                </Field>
                <Field label="Asunto (opcional)" htmlFor="qr-email-subject">
                  <input
                    id="qr-email-subject"
                    type="text"
                    value={state.emailSubject}
                    onChange={(e) => update({emailSubject: e.target.value})}
                    placeholder="Consulta"
                    className="min-h-[46px] w-full rounded-xl border px-3.5 text-sm"
                    style={inputStyle}
                  />
                </Field>
                <Field label="Mensaje (opcional)" htmlFor="qr-email-body">
                  <textarea
                    id="qr-email-body"
                    rows={3}
                    value={state.emailBody}
                    onChange={(e) => update({emailBody: e.target.value})}
                    placeholder="Escribe el texto inicial"
                    className="w-full resize-y rounded-xl border p-3.5 text-sm"
                    style={inputStyle}
                  />
                </Field>
              </div>
            )}

            {state.kind === 'phone' && (
              <Field label="Número de teléfono" htmlFor="qr-phone">
                <input
                  id="qr-phone"
                  type="tel"
                  inputMode="tel"
                  value={state.phone}
                  onChange={(e) => update({phone: e.target.value})}
                  placeholder="+57 300 123 4567"
                  className="min-h-[46px] w-full rounded-xl border px-3.5 text-sm"
                  style={inputStyle}
                />
              </Field>
            )}

            {state.kind === 'whatsapp' && (
              <div className="flex flex-col gap-4">
                <Field label="Número con indicativo (solo dígitos)" htmlFor="qr-wa-phone">
                  <input
                    id="qr-wa-phone"
                    type="tel"
                    inputMode="tel"
                    value={state.waPhone}
                    onChange={(e) => update({waPhone: e.target.value})}
                    placeholder="573001234567"
                    className="min-h-[46px] w-full rounded-xl border px-3.5 text-sm"
                    style={inputStyle}
                  />
                </Field>
                <Field label="Mensaje inicial (opcional)" htmlFor="qr-wa-msg">
                  <textarea
                    id="qr-wa-msg"
                    rows={3}
                    value={state.waMessage}
                    onChange={(e) => update({waMessage: e.target.value})}
                    placeholder="Hola, quisiera más información"
                    className="w-full resize-y rounded-xl border p-3.5 text-sm"
                    style={inputStyle}
                  />
                </Field>
              </div>
            )}
          </div>

          <div className="mt-6 border-t pt-5" style={{borderColor: 'var(--border-hairline)'}}>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <p className="mb-2 text-xs font-semibold sm:text-sm" style={{color: 'var(--text-primary)'}}>
                  Color del QR
                </p>
                <div className="flex flex-wrap gap-2">
                  {QR_COLOR_PRESETS.map((preset) => {
                    const active = state.color === preset.value;
                    return (
                      <button
                        key={preset.value}
                        type="button"
                        onClick={() => update({color: preset.value})}
                        aria-label={`Color ${preset.name}`}
                        aria-pressed={active}
                        className="b3-tab-btn flex min-h-[40px] items-center gap-2 rounded-xl border px-3 text-xs font-medium sm:text-sm"
                        style={{
                          backgroundColor: active ? 'var(--accent-soft)' : 'var(--bg-canvas)',
                          borderColor: active ? 'var(--accent)' : 'var(--border-hairline)',
                          color: 'var(--text-primary)',
                        }}
                      >
                        <span
                          aria-hidden="true"
                          className="h-4 w-4 rounded-full border border-black/15"
                          style={{backgroundColor: preset.value}}
                        />
                        <span className="sr-only sm:not-sr-only">{preset.name}</span>
                      </button>
                    );
                  })}
                </div>
              </div>

              <div>
                <p className="mb-2 text-xs font-semibold sm:text-sm" style={{color: 'var(--text-primary)'}}>
                  Fondo
                </p>
                <div className="flex flex-wrap gap-2">
                  {QR_BG_PRESETS.map((preset) => {
                    const active = state.bgColor === preset.value;
                    return (
                      <button
                        key={preset.value}
                        type="button"
                        onClick={() => update({bgColor: preset.value})}
                        aria-pressed={active}
                        className="b3-tab-btn flex min-h-[40px] items-center gap-2 rounded-xl border px-3 text-xs font-medium sm:text-sm"
                        style={{
                          backgroundColor: active ? 'var(--accent-soft)' : 'var(--bg-canvas)',
                          borderColor: active ? 'var(--accent)' : 'var(--border-hairline)',
                          color: 'var(--text-primary)',
                        }}
                      >
                        <span
                          aria-hidden="true"
                          className="h-4 w-4 rounded-full border border-black/20"
                          style={{backgroundColor: preset.value}}
                        />
                        {preset.name}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div>
                <p className="mb-2 text-xs font-semibold sm:text-sm" style={{color: 'var(--text-primary)'}}>
                  Tamaño PNG
                </p>
                <div className="flex gap-2">
                  {SIZES.map((sz) => {
                    const active = state.size === sz;
                    return (
                      <button
                        key={sz}
                        type="button"
                        onClick={() => update({size: sz})}
                        aria-pressed={active}
                        className="b3-tab-btn font-code min-h-[40px] flex-1 rounded-xl border px-2 text-xs font-semibold sm:text-sm"
                        style={{
                          backgroundColor: active ? 'var(--accent-soft)' : 'var(--bg-canvas)',
                          borderColor: active ? 'var(--accent)' : 'var(--border-hairline)',
                          color: active ? 'var(--accent-text)' : 'var(--text-primary)',
                        }}
                      >
                        {sz}px
                      </button>
                    );
                  })}
                </div>
              </div>

              <div>
                <p className="mb-2 text-xs font-semibold sm:text-sm" style={{color: 'var(--text-primary)'}}>
                  Corrección de errores
                </p>
                <div className="flex gap-2">
                  {LEVELS.map((lvl) => {
                    const active = state.level === lvl;
                    return (
                      <button
                        key={lvl}
                        type="button"
                        onClick={() => update({level: lvl})}
                        aria-pressed={active}
                        className="b3-tab-btn font-code min-h-[40px] flex-1 rounded-xl border px-2 text-xs font-semibold sm:text-sm"
                        style={{
                          backgroundColor: active ? 'var(--accent-soft)' : 'var(--bg-canvas)',
                          borderColor: active ? 'var(--accent)' : 'var(--border-hairline)',
                          color: active ? 'var(--accent-text)' : 'var(--text-primary)',
                        }}
                      >
                        {lvl}
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>
          </div>
        </div>

        <aside className="calm-surface card-3d-stage flex flex-col items-center rounded-2xl p-6 text-center lg:sticky lg:top-20 lg:col-span-5">
          <div
            className="card-3d flex aspect-square w-full max-w-[290px] items-center justify-center rounded-2xl border p-4"
            style={{backgroundColor: state.bgColor, borderColor: 'var(--border-strong)'}}
          >
            {payload && !error ? (
              <canvas
                ref={canvasRef}
                width={320}
                height={320}
                aria-label="Vista previa del código QR"
                className="h-auto max-h-full w-full max-w-full"
              />
            ) : (
              <p className="px-4 text-sm font-medium text-slate-600">
                {error ?? 'Escribe un dato para generar tu código QR.'}
              </p>
            )}
          </div>

          <p className="font-code mt-4 text-xs" style={{color: 'var(--text-muted)'}}>
            Salida PNG · {state.size} × {state.size} px · Nivel {state.level}
          </p>

          <button
            type="button"
            onClick={handleDownloadPng}
            disabled={!payload || Boolean(error)}
            className="b3-tab-btn mt-4 flex min-h-[48px] w-full items-center justify-center gap-2 rounded-xl px-6 text-sm font-semibold text-white disabled:opacity-45"
            style={{backgroundColor: 'var(--accent)'}}
          >
            <Download className="h-4 w-4 shrink-0" aria-hidden="true" />
            Descargar PNG
          </button>

          <div className="mt-2.5 flex w-full gap-2">
            <button
              type="button"
              onClick={handleCopyImage}
              disabled={!payload || Boolean(error)}
              className="b3-tab-btn flex min-h-[42px] flex-1 items-center justify-center gap-1.5 rounded-xl border px-3 text-xs font-semibold whitespace-nowrap disabled:opacity-45 sm:text-sm"
              style={{
                backgroundColor: 'var(--bg-canvas)',
                borderColor: 'var(--border-hairline)',
                color: 'var(--text-primary)',
              }}
            >
              <Copy className="h-4 w-4 shrink-0" aria-hidden="true" />
              Copiar imagen
            </button>
            <button
              type="button"
              onClick={handleSaveHistory}
              disabled={!payload || Boolean(error)}
              className="b3-tab-btn flex min-h-[42px] flex-1 items-center justify-center gap-1.5 rounded-xl border px-3 text-xs font-semibold whitespace-nowrap disabled:opacity-45 sm:text-sm"
              style={{
                backgroundColor: 'var(--bg-canvas)',
                borderColor: 'var(--border-hairline)',
                color: 'var(--text-primary)',
              }}
            >
              <BookmarkPlus className="h-4 w-4 shrink-0" aria-hidden="true" />
              Guardar
            </button>
          </div>

          {feedback && (
            <p
              role="status"
              aria-live="polite"
              className="b3-panel-in mt-3 flex items-center gap-1.5 text-sm font-medium"
              style={{color: 'var(--success-text)'}}
            >
              <Check className="h-4 w-4" aria-hidden="true" />
              {feedback}
            </p>
          )}
        </aside>
      </div>

      {state.history.length > 0 && (
        <section aria-label="QR guardados localmente" className="mt-6">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-bold sm:text-base" style={{color: 'var(--text-primary)'}}>
              Recientes guardados
            </h2>
            <span className="font-code text-xs" style={{color: 'var(--text-muted)'}}>
              {state.history.length}
            </span>
          </div>
          <div className="mt-2.5 grid grid-cols-1 gap-2.5 sm:grid-cols-2">
            {state.history.map((item) => (
              <div
                key={item.id}
                className="b3-card-lift flex items-center justify-between gap-2 rounded-xl border px-3.5 py-2.5"
                style={{backgroundColor: 'var(--bg-surface)', borderColor: 'var(--border-hairline)'}}
              >
                <button
                  type="button"
                  onClick={() => restoreHistory(item)}
                  className="flex min-h-[40px] min-w-0 flex-1 flex-col justify-center text-left"
                >
                  <span className="truncate text-sm font-semibold" style={{color: 'var(--text-primary)'}}>
                    {item.label}
                  </span>
                  <span className="text-xs" style={{color: 'var(--text-muted)'}}>
                    {qrKindLabel(item.kind)} · {item.createdAt}
                  </span>
                </button>
                <button
                  type="button"
                  onClick={() => removeHistory(item.id)}
                  aria-label={`Eliminar ${item.label}`}
                  className="b3-tab-btn flex min-h-[38px] min-w-[38px] shrink-0 items-center justify-center rounded-lg"
                  style={{color: 'var(--text-muted)'}}
                >
                  <Trash2 className="h-4 w-4" aria-hidden="true" />
                </button>
              </div>
            ))}
          </div>
        </section>
      )}
    </div>
  );
};

const inputStyle: React.CSSProperties = {
  backgroundColor: 'var(--bg-code)',
  borderColor: 'var(--border-hairline)',
  color: 'var(--text-primary)',
};

const Field: React.FC<{label: string; htmlFor: string; children: React.ReactNode}> = ({
  label,
  htmlFor,
  children,
}) => (
  <div>
    <label htmlFor={htmlFor} className="mb-1.5 block text-xs font-semibold sm:text-sm" style={{color: 'var(--text-primary)'}}>
      {label}
    </label>
    {children}
  </div>
);
