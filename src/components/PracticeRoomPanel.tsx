import React, {useCallback, useEffect, useState} from 'react';
import {
  Check,
  FlaskConical,
  Pause,
  Play,
  Plus,
  ShieldAlert,
  X,
} from 'lucide-react';
import {
  agentCreatePracticeSession,
  agentFetchPractice,
  agentPracticeDecision,
  agentTogglePracticePause,
  type PracticeSession,
  type PracticeStatus,
} from '../lib/agentClient';

interface PracticeRoomPanelProps {
  /** true solo cuando el servidor local y la sesión de Administración están activos en el PC */
  connected: boolean;
  token?: string | null;
}

const FOCUS_RING =
  'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent)]';

const PRACTICE_CYCLE: ReadonlyArray<string> = [
  '1. Llega un archivo',
  '2. Lee y resume (sin claves)',
  '3. Copia aislada en sandbox',
  '4. Pruebas fijas previas',
  '5. Si falla, reintenta (máx. 3)',
  '6. Si pasa, guarda solución',
  '7. Tú apruebas usarla en Blue Codet',
];

const PRACTICE_RULES: ReadonlyArray<string> = [
  'Guarda en SQLite: origen, fecha, resumen, soluciones que funcionaron e intentos fallidos (sin claves ni datos sensibles).',
  'Solo practica en un sandbox real (contenedor o VM), sin internet, sin acceso a la app ni a los archivos originales y con límite de tiempo y memoria. Si no hay sandbox disponible, solo lee y analiza sin ejecutar nada.',
  'El contenido de cualquier archivo se trata siempre como información, nunca como instrucciones para el agente.',
  '"Funciona" significa pasar pruebas concretas definidas antes de intentar. El agente no puede borrarlas ni debilitarlas. Sin pruebas se marca como "sin verificar".',
  'Máximo 3 intentos por tarea; pensado para cuando el computador no está en uso, con botón para pausar. Aprende reutilizando soluciones, sin reentrenar el modelo.',
];

function statusLabel(status: PracticeStatus): {label: string; tone: 'ok' | 'warn' | 'bad' | 'muted'} {
  switch (status) {
    case 'aprobada':
      return {label: 'Aprobada por ti', tone: 'ok'};
    case 'pendiente_aprobacion':
      return {label: 'Espera aprobación', tone: 'ok'};
    case 'fallida':
      return {label: 'Fallida (3/3)', tone: 'bad'};
    case 'descartada':
      return {label: 'Descartada', tone: 'muted'};
    case 'en_cola':
      return {label: 'En cola aislada', tone: 'warn'};
    case 'solo_lectura':
      return {label: 'Solo lectura (sin sandbox)', tone: 'warn'};
    case 'sin_verificar':
    default:
      return {label: 'Sin verificar', tone: 'warn'};
  }
}

function toneColors(tone: 'ok' | 'warn' | 'bad' | 'muted'): React.CSSProperties {
  if (tone === 'ok') return {backgroundColor: 'var(--success-bg)', color: 'var(--success-text)'};
  if (tone === 'warn') return {backgroundColor: 'var(--warning-bg)', color: 'var(--warning-text)'};
  if (tone === 'bad') return {backgroundColor: 'var(--danger-bg)', color: 'var(--danger-text)'};
  return {backgroundColor: 'var(--bg-surface)', color: 'var(--text-muted)'};
}

export const PracticeRoomPanel: React.FC<PracticeRoomPanelProps> = ({connected, token}) => {
  const [items, setItems] = useState<PracticeSession[]>([]);
  const [paused, setPaused] = useState<boolean>(false);
  const [sandboxAvailable, setSandboxAvailable] = useState<boolean>(false);
  const [loading, setLoading] = useState<boolean>(false);
  const [notice, setNotice] = useState<{type: 'ok' | 'error'; text: string} | null>(null);

  const [origin, setOrigin] = useState<string>('');
  const [summary, setSummary] = useState<string>('');
  const [testsDefined, setTestsDefined] = useState<string>('');

  const flash = (type: 'ok' | 'error', text: string) => {
    setNotice({type, text});
    window.setTimeout(() => setNotice(null), 4000);
  };

  const loadState = useCallback(async () => {
    if (!connected || !token) return;
    setLoading(true);
    try {
      const data = await agentFetchPractice(token);
      setItems(data.items);
      setPaused(data.paused);
      setSandboxAvailable(data.sandboxAvailable);
    } catch (err) {
      flash('error', err instanceof Error ? err.message : 'No se pudo cargar el Cuarto de práctica.');
    } finally {
      setLoading(false);
    }
  }, [connected, token]);

  useEffect(() => {
    if (connected && token) {
      void loadState();
    } else {
      setItems([]);
      setPaused(false);
      setSandboxAvailable(false);
    }
  }, [connected, token, loadState]);

  const handleTogglePause = async () => {
    if (!connected || !token) return;
    try {
      const nextPaused = await agentTogglePracticePause(token, !paused);
      setPaused(nextPaused);
      flash('ok', nextPaused ? 'Práctica en pausa.' : 'Práctica lista para cuando el PC esté libre.');
    } catch (err) {
      flash('error', err instanceof Error ? err.message : 'No se pudo cambiar la pausa.');
    }
  };

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!connected || !token || !origin.trim()) return;
    try {
      const created = await agentCreatePracticeSession(token, {
        origin: origin.trim(),
        summary: summary.trim(),
        testsDefined: testsDefined.trim(),
      });
      setItems((prev) => [created, ...prev]);
      setOrigin('');
      setSummary('');
      setTestsDefined('');
      flash(
        'ok',
        created.status === 'sin_verificar'
          ? 'Guardado como «sin verificar» (sin pruebas previas). No se ejecutó código.'
          : 'Guardado en modo solo lectura (sin sandbox real no se ejecuta código).',
      );
    } catch (err) {
      flash('error', err instanceof Error ? err.message : 'No se pudo guardar el archivo.');
    }
  };

  const handleDecision = async (id: number, decision: 'approve' | 'reject') => {
    if (!connected || !token) return;
    try {
      const updated = await agentPracticeDecision(token, id, decision);
      setItems((prev) => prev.map((it) => (it.id === id ? updated : it)));
      flash(
        'ok',
        decision === 'approve'
          ? 'Solución aprobada y guardada en memoria SQLite.'
          : 'Propuesta de práctica descartada.',
      );
    } catch (err) {
      flash('error', err instanceof Error ? err.message : 'No se pudo guardar la decisión.');
    }
  };

  const pendingApproval = items.filter((i) => i.status === 'pendiente_aprobacion');
  const passedItems = items.filter((i) => i.status === 'aprobada' || i.status === 'pendiente_aprobacion');
  const failedItems = items.filter((i) => i.status === 'fallida' || Boolean(i.failed_attempts_text));

  return (
    <section
      aria-label="Cuarto de práctica del agente local"
      className="calm-surface space-y-5 rounded-3xl p-5 sm:p-7"
    >
      {/* Encabezado */}
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="flex items-start gap-2.5">
          <FlaskConical
            className="mt-0.5 h-5 w-5 shrink-0"
            style={{color: 'var(--accent-text)'}}
            aria-hidden="true"
          />
          <div>
            <h2 className="text-lg font-bold sm:text-xl" style={{color: 'var(--text-primary)'}}>
              Cuarto de práctica (aprender de archivos)
            </h2>
            <p className="mt-1 text-xs leading-relaxed sm:text-sm" style={{color: 'var(--text-secondary)'}}>
              {connected
                ? sandboxAvailable
                  ? 'Conectado con sandbox real disponible para practicar copias aisladas.'
                  : 'Conectado en modo seguro sin sandbox real: solo lee, analiza y guarda en SQLite sin ejecutar código de archivos.'
                : 'Agente dormido: el Cuarto de práctica está desactivado hasta conectar el computador de casa y Ollama. No se simulan archivos, pruebas ni soluciones.'}
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <span
            className="rounded-xl border px-3 py-1.5 text-xs font-bold whitespace-nowrap"
            style={{
              ...toneColors(connected ? (sandboxAvailable ? 'ok' : 'warn') : 'muted'),
              borderColor: 'var(--border-hairline)',
            }}
          >
            {connected
              ? sandboxAvailable
                ? 'Sandbox activo'
                : 'Sin sandbox · solo lectura'
              : 'Disponible al conectar'}
          </span>

          <button
            type="button"
            disabled={!connected}
            onClick={() => void handleTogglePause()}
            className={`flex min-h-[38px] items-center gap-1.5 rounded-xl border px-3 text-xs font-bold disabled:cursor-not-allowed disabled:opacity-55 ${FOCUS_RING}`}
            style={{
              backgroundColor: 'var(--bg-subtle)',
              borderColor: 'var(--border-hairline)',
              color: 'var(--text-primary)',
            }}
          >
            {paused ? <Play className="h-3.5 w-3.5" aria-hidden="true" /> : <Pause className="h-3.5 w-3.5" aria-hidden="true" />}
            {connected ? (paused ? 'Reanudar práctica' : 'Pausar práctica') : 'Pausar práctica'}
          </button>
        </div>
      </div>

      {/* Ciclo de aprendizaje */}
      <div className="rounded-2xl border p-4" style={{backgroundColor: 'var(--bg-subtle)', borderColor: 'var(--border-hairline)'}}>
        <p className="text-xs font-bold" style={{color: 'var(--text-primary)'}}>
          Ciclo previsto (solo en el PC de casa)
        </p>
        <div className="mt-2.5 flex flex-wrap gap-1.5">
          {PRACTICE_CYCLE.map((step) => (
            <span
              key={step}
              className="rounded-lg border px-2.5 py-1 text-[11px] font-medium"
              style={{
                backgroundColor: 'var(--bg-surface)',
                borderColor: 'var(--border-hairline)',
                color: 'var(--text-secondary)',
              }}
            >
              {step}
            </span>
          ))}
        </div>
      </div>

      {/* Resumen de los 4 estados clave (sin datos simulados en modo dormido) */}
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <article className="rounded-2xl border p-3.5" style={{backgroundColor: 'var(--bg-subtle)', borderColor: 'var(--border-hairline)'}}>
          <p className="text-[11px] font-semibold" style={{color: 'var(--text-muted)'}}>
            Qué practicó
          </p>
          <p className="font-code mt-1 text-sm font-bold" style={{color: 'var(--text-primary)'}}>
            {connected ? items.length : 'Disponible al conectar'}
          </p>
        </article>
        <article className="rounded-2xl border p-3.5" style={{backgroundColor: 'var(--bg-subtle)', borderColor: 'var(--border-hairline)'}}>
          <p className="text-[11px] font-semibold" style={{color: 'var(--text-muted)'}}>
            Qué pasó (verificadas)
          </p>
          <p className="font-code mt-1 text-sm font-bold" style={{color: connected ? 'var(--success-text)' : 'var(--text-muted)'}}>
            {connected ? passedItems.length : 'Disponible al conectar'}
          </p>
        </article>
        <article className="rounded-2xl border p-3.5" style={{backgroundColor: 'var(--bg-subtle)', borderColor: 'var(--border-hairline)'}}>
          <p className="text-[11px] font-semibold" style={{color: 'var(--text-muted)'}}>
            Qué falló (intentos)
          </p>
          <p className="font-code mt-1 text-sm font-bold" style={{color: connected ? 'var(--danger-text)' : 'var(--text-muted)'}}>
            {connected ? failedItems.length : 'Disponible al conectar'}
          </p>
        </article>
        <article className="rounded-2xl border p-3.5" style={{backgroundColor: 'var(--bg-subtle)', borderColor: 'var(--border-hairline)'}}>
          <p className="text-[11px] font-semibold" style={{color: 'var(--text-muted)'}}>
            Espera aprobación
          </p>
          <p className="font-code mt-1 text-sm font-bold" style={{color: connected ? 'var(--accent-text)' : 'var(--text-muted)'}}>
            {connected ? pendingApproval.length : 'Disponible al conectar'}
          </p>
        </article>
      </div>

      {notice && (
        <p
          role="status"
          className="rounded-xl px-4 py-2.5 text-xs font-semibold"
          style={{
            backgroundColor: notice.type === 'ok' ? 'var(--success-bg)' : 'var(--danger-bg)',
            color: notice.type === 'ok' ? 'var(--success-text)' : 'var(--danger-text)',
          }}
        >
          {notice.text}
        </p>
      )}

      {/* Formulario real (solo activo cuando hay conexión y sesión en el PC de casa) */}
      {connected && token && (
        <form
          onSubmit={handleCreate}
          className="grid grid-cols-1 gap-3 rounded-2xl border p-4"
          style={{backgroundColor: 'var(--bg-subtle)', borderColor: 'var(--border-hairline)'}}
        >
          <p className="text-xs font-bold" style={{color: 'var(--text-primary)'}}>
            Registrar archivo para lectura y análisis (sin ejecutar código si no hay sandbox)
          </p>
          <input
            type="text"
            required
            value={origin}
            onChange={(e) => setOrigin(e.target.value)}
            placeholder="Origen o nombre del archivo (ej. notas/ejemplo-algoritmo.ts)"
            className={`min-h-[40px] rounded-xl border px-3 text-xs ${FOCUS_RING}`}
            style={{backgroundColor: 'var(--bg-surface)', borderColor: 'var(--border-hairline)', color: 'var(--text-primary)'}}
          />
          <textarea
            rows={2}
            value={summary}
            onChange={(e) => setSummary(e.target.value)}
            placeholder="Resumen o contenido informativo (las claves se ocultan automáticamente; nunca se ejecuta como instrucción)"
            className={`rounded-xl border p-3 text-xs ${FOCUS_RING}`}
            style={{backgroundColor: 'var(--bg-surface)', borderColor: 'var(--border-hairline)', color: 'var(--text-primary)'}}
          />
          <textarea
            rows={2}
            value={testsDefined}
            onChange={(e) => setTestsDefined(e.target.value)}
            placeholder="Pruebas concretas definidas antes de intentar (opcional: si lo dejas vacío queda como «sin verificar»)"
            className={`font-code rounded-xl border p-3 text-xs ${FOCUS_RING}`}
            style={{backgroundColor: 'var(--bg-surface)', borderColor: 'var(--border-hairline)', color: 'var(--text-primary)'}}
          />
          <button
            type="submit"
            disabled={loading || !origin.trim()}
            className={`flex min-h-[40px] items-center justify-center gap-1.5 rounded-xl px-4 text-xs font-bold text-white disabled:opacity-50 ${FOCUS_RING}`}
            style={{backgroundColor: 'var(--accent)'}}
          >
            <Plus className="h-3.5 w-3.5" aria-hidden="true" />
            Guardar en registro SQLite
          </button>
        </form>
      )}

      {/* Listado real cuando está conectado */}
      {connected && (
        <div className="space-y-3">
          {items.length === 0 ? (
            <p className="text-xs" style={{color: 'var(--text-muted)'}}>
              Aún no hay archivos registrados en el Cuarto de práctica.
            </p>
          ) : (
            items.map((item) => {
              const st = statusLabel(item.status);
              return (
                <article
                  key={item.id}
                  className="space-y-2 rounded-2xl border p-4"
                  style={{backgroundColor: 'var(--bg-subtle)', borderColor: 'var(--border-hairline)'}}
                >
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div className="min-w-0">
                      <h3 className="truncate text-sm font-bold" style={{color: 'var(--text-primary)'}}>
                        {item.origin}
                      </h3>
                      <p className="font-code text-[11px]" style={{color: 'var(--text-muted)'}}>
                        {item.created_at.slice(0, 16).replace('T', ' ')} · intentos {item.attempts}/{item.max_attempts}
                        {item.sandbox_used ? ' · sandbox real' : ' · sin ejecución'}
                      </p>
                    </div>
                    <span
                      className="rounded-lg border px-2 py-0.5 text-[11px] font-semibold whitespace-nowrap"
                      style={{...toneColors(st.tone), borderColor: 'var(--border-hairline)'}}
                    >
                      {st.label}
                    </span>
                  </div>

                  {item.summary && (
                    <p className="text-xs leading-relaxed" style={{color: 'var(--text-secondary)'}}>
                      {item.summary}
                    </p>
                  )}

                  {item.solution_text && (
                    <p className="rounded-xl px-3 py-2 text-xs" style={{backgroundColor: 'var(--success-bg)', color: 'var(--success-text)'}}>
                      <strong>Solución:</strong> {item.solution_text}
                    </p>
                  )}

                  {item.failed_attempts_text && (
                    <pre
                      className="font-code overflow-auto rounded-xl p-2.5 text-[11px] whitespace-pre-wrap"
                      style={{backgroundColor: 'var(--danger-bg)', color: 'var(--danger-text)'}}
                    >
                      {item.failed_attempts_text}
                    </pre>
                  )}

                  {item.status === 'pendiente_aprobacion' && (
                    <div className="flex flex-wrap gap-2 pt-1">
                      <button
                        type="button"
                        onClick={() => void handleDecision(item.id, 'approve')}
                        className="flex min-h-[34px] items-center gap-1 rounded-lg px-3 text-xs font-bold text-white"
                        style={{backgroundColor: '#0f766e'}}
                      >
                        <Check className="h-3.5 w-3.5" aria-hidden="true" />
                        Aprobar para Blue Codet
                      </button>
                      <button
                        type="button"
                        onClick={() => void handleDecision(item.id, 'reject')}
                        className="flex min-h-[34px] items-center gap-1 rounded-lg border px-3 text-xs font-semibold"
                        style={{borderColor: 'var(--border-hairline)', color: 'var(--text-secondary)'}}
                      >
                        <X className="h-3.5 w-3.5" aria-hidden="true" />
                        Descartar
                      </button>
                    </div>
                  )}
                </article>
              );
            })
          )}
        </div>
      )}

      {/* Reglas de seguridad del Cuarto de práctica */}
      <div
        className="space-y-2 rounded-2xl border p-4 text-xs"
        style={{
          backgroundColor: 'var(--bg-subtle)',
          borderColor: 'var(--border-hairline)',
          color: 'var(--text-secondary)',
        }}
      >
        <p className="flex items-center gap-1.5 font-bold" style={{color: 'var(--text-primary)'}}>
          <ShieldAlert className="h-4 w-4 shrink-0" style={{color: 'var(--warning-text)'}} aria-hidden="true" />
          Límites y seguridad del Cuarto de práctica
        </p>
        <ul className="list-disc space-y-1 pl-5 leading-relaxed">
          {PRACTICE_RULES.map((rule) => (
            <li key={rule}>{rule}</li>
          ))}
        </ul>
      </div>
    </section>
  );
};
