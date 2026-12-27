import React, {useState} from 'react';
import {CheckCircle2, Cpu, Gauge, Play, ShieldAlert, Zap} from 'lucide-react';
import {
  agentExecuteTool,
  agentRunExpandedBenchmark,
  agentRunLoop,
  type AgentBenchmarkReport,
  type AgentLoopResponse,
  type ToolExecutionResponse,
} from '../lib/agentClient';
import {SleepingAgentMascot} from './SleepingAgentBadge';

interface AgentLoopPreviewPanelProps {
  connected: boolean;
  token?: string | null;
  permissionLevel?: 1 | 2 | 3;
  model?: string;
  codeModel?: string;
  maxLoopSteps?: number;
}

const SPEED_TIERS = [
  {
    id: 'nivel_0',
    title: 'Nivel 0 · Código exacto',
    cost: '0 ms · sin Ollama',
    desc: 'Búsquedas FTS5, grep, lectura de líneas, formateo, seguridad, aritmética y pruebas.',
    Icon: Zap,
  },
  {
    id: 'nivel_1',
    title: 'Nivel 1 · Modelo rápido',
    cost: '3B–7B local',
    desc: 'Elige herramientas en JSON, lee salidas cortas, explica y propone cambios en 1 archivo.',
    Icon: Gauge,
  },
  {
    id: 'nivel_2',
    title: 'Nivel 2 · Modelo de código',
    cost: '7B–14B bajo demanda',
    desc: 'Se carga solo en tareas multiarchivo o tras fallo en Nivel 1; se descarga al quedar inactivo.',
    Icon: Cpu,
  },
] as const;

const LOOP_STEPS = [
  '1. Entender',
  '2. Buscar / Leer',
  '3. Ejecutar tool',
  '4. Verificar',
  '5. Guardar / Deshacer',
] as const;

const READY_TOOLS: ReadonlyArray<{
  id: string;
  name: string;
  group: string;
  level: 1 | 2;
  approval?: boolean;
  sampleArgs?: Record<string, unknown>;
}> = [
  {id: 'repo_grep', name: 'Buscar en archivos (grep)', group: 'Archivo', level: 1, sampleArgs: {query: 'HomeView', path: 'src', limit: 6}},
  {id: 'repo_read_lines', name: 'Leer rango de líneas', group: 'Archivo', level: 1, sampleArgs: {filePath: 'package.json', startLine: 1, endLine: 25}},
  {id: 'repo_map', name: 'Mapa breve BFS', group: 'Archivo', level: 1, sampleArgs: {limit: 40}},
  {id: 'tool_formatter', name: 'Formateador JSON/CSS/JS/HTML', group: 'Blue Codet', level: 1, sampleArgs: {language: 'json', mode: 'beautify', code: '{"blue":"codet","ok":true}'}},
  {id: 'tool_converter', name: 'Convertidor HTML/CSS/JS', group: 'Blue Codet', level: 1, sampleArgs: {action: 'extract_assets', code: '<style>p{margin:0}</style><p>Hola</p>'}},
  {id: 'tool_security_doctor', name: 'Doctor de Seguridad rápido', group: 'Blue Codet', level: 1, sampleArgs: {code: 'const seguro = true;'}},
  {id: 'tool_legal_doctor', name: 'Doctor Legal multipaís', group: 'Blue Codet', level: 1, sampleArgs: {country: 'CO'}},
  {id: 'tool_files_perf', name: 'Mis Archivos y peso real', group: 'Blue Codet', level: 1, sampleArgs: {path: 'server'}},
  {id: 'tool_bolsa', name: 'Bolsa estadística offline', group: 'Blue Codet', level: 1, sampleArgs: {values: '100, 104, 102, 108'}},
  {id: 'tool_memory_sqlite', name: 'Memoria SQLite FTS5', group: 'Sistema', level: 1, sampleArgs: {action: 'search', query: 'CSS'}},
  {id: 'tool_diagnostics', name: 'Diagnóstico tsc y pruebas', group: 'Sistema', level: 1, approval: true},
  {id: 'tool_proposals_git', name: 'Preparar propuesta con diff', group: 'Sistema', level: 2, approval: true},
  {id: 'tool_learning', name: 'Aprende (guía compartida)', group: 'Blue Codet', level: 1, sampleArgs: {query: 'espectro'}},
];

export const AgentLoopPreviewPanel: React.FC<AgentLoopPreviewPanelProps> = ({
  connected,
  token = null,
  permissionLevel = 1,
  model = 'nemotron-3-nano:4b',
  codeModel = '',
  maxLoopSteps = 5,
}) => {
  const [prompt, setPrompt] = useState('');
  const [runningLoop, setRunningLoop] = useState(false);
  const [loopResult, setLoopResult] = useState<AgentLoopResponse | null>(null);
  const [loopError, setLoopError] = useState<string | null>(null);

  const [toolOut, setToolOut] = useState<ToolExecutionResponse | null>(null);
  const [runningToolId, setRunningToolId] = useState<string | null>(null);

  const [bench, setBench] = useState<AgentBenchmarkReport | null>(null);
  const [runningBench, setRunningBench] = useState(false);

  const isLive = connected && Boolean(token);

  const handleRunLoop = async (e: React.FormEvent, approvalGranted = false) => {
    e.preventDefault();
    if (!token || !prompt.trim()) return;
    setRunningLoop(true);
    setLoopError(null);
    try {
      const res = await agentRunLoop(token, {
        prompt: prompt.trim(),
        maxSteps: maxLoopSteps,
        approvalGranted,
      });
      setLoopResult(res);
    } catch (err) {
      setLoopError(err instanceof Error ? err.message : 'No se pudo ejecutar el bucle.');
    } finally {
      setRunningLoop(false);
    }
  };

  const handleRunTool = async (toolId: string, args: Record<string, unknown>, approvalGranted = false) => {
    if (!token) return;
    setRunningToolId(toolId);
    try {
      const res = await agentExecuteTool(token, {toolId, args, approvalGranted});
      setToolOut(res);
    } catch {
      setToolOut({ok: false, toolId, speed: 'nivel_0', durationMs: 0, error: 'Error de red al ejecutar herramienta.'});
    } finally {
      setRunningToolId(null);
    }
  };

  const handleRunBench = async () => {
    if (!token) return;
    setRunningBench(true);
    try {
      setBench(await agentRunExpandedBenchmark(token));
    } catch (err) {
      setLoopError(err instanceof Error ? err.message : 'No se pudo ejecutar la evaluación de 25 tareas.');
    } finally {
      setRunningBench(false);
    }
  };

  return (
    <section
      aria-label="Vista previa de Blogguer últimax (agente local completo)"
      className="calm-surface space-y-5 rounded-3xl p-5 sm:p-7"
    >
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="flex items-start gap-3">
          <span
            className="cosmic-icon-tile flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl"
            style={{'--cosmic-pos': '52% 40%'} as React.CSSProperties}
          >
            <SleepingAgentMascot awake={isLive} size={34} />
          </span>
          <div>
            <h2 className="text-base font-bold sm:text-lg" style={{color: 'var(--text-primary)'}}>
              {isLive
                ? 'Agente completo listo · bucle acotado y herramientas reales'
                : 'Blogguer últimax · vista previa (dormido hasta conectar)'}
            </h2>
            <p className="mt-1 text-xs leading-relaxed sm:text-sm" style={{color: 'var(--text-secondary)'}}>
              {isLive
                ? `Modelo rápido: ${model}${codeModel ? ` · Código (Nivel 2): ${codeModel}` : ''} · Máx. ${maxLoopSteps} pasos.`
                : 'Todo queda preconfigurado para correr ligero en tu PC. Mientras no conectes y actives Repositorio completo, el agente duerme y no ejecuta nada.'}
            </p>
          </div>
        </div>
        <span
          className="rounded-xl border px-3 py-1 text-xs font-bold"
          style={{
            backgroundColor: isLive ? 'var(--success-bg)' : 'var(--bg-subtle)',
            borderColor: isLive ? 'var(--success-text)' : 'var(--border-hairline)',
            color: isLive ? 'var(--success-text)' : 'var(--text-secondary)',
          }}
        >
          {isLive ? 'Despierto · PC local' : 'Zzz · En reposo'}
        </span>
      </div>

      {/* 3 velocidades */}
      <div className="grid grid-cols-1 gap-3 md:grid-cols-3">
        {SPEED_TIERS.map(({id, title, cost, desc, Icon}) => (
          <article
            key={id}
            className="rounded-2xl border p-4"
            style={{backgroundColor: 'var(--bg-subtle)', borderColor: 'var(--border-hairline)'}}
          >
            <div className="flex items-center justify-between gap-2">
              <span className="flex items-center gap-1.5 text-xs font-bold" style={{color: 'var(--text-primary)'}}>
                <Icon className="h-4 w-4 shrink-0" style={{color: 'var(--accent-text)'}} aria-hidden="true" />
                {title}
              </span>
            </div>
            <p className="font-code mt-1 text-[11px] font-semibold" style={{color: 'var(--accent-text)'}}>
              {cost}
            </p>
            <p className="mt-1.5 text-xs leading-relaxed" style={{color: 'var(--text-secondary)'}}>
              {desc}
            </p>
          </article>
        ))}
      </div>

      {/* Bucle acotado de 5 fases */}
      <div className="space-y-2">
        <p className="text-xs font-bold" style={{color: 'var(--text-primary)'}}>
          Bucle corto acotado (máx. {maxLoopSteps} pasos por tarea)
        </p>
        <div className="flex flex-wrap gap-2">
          {LOOP_STEPS.map((label) => (
            <span
              key={label}
              className="rounded-xl border px-3 py-1.5 text-xs font-semibold"
              style={{
                backgroundColor: 'var(--bg-surface)',
                borderColor: 'var(--border-hairline)',
                color: 'var(--text-primary)',
              }}
            >
              {label}
            </span>
          ))}
        </div>
      </div>

      {/* Ejecutor real cuando está conectado */}
      {isLive && (
        <div
          className="space-y-3 rounded-2xl border p-4"
          style={{backgroundColor: 'var(--bg-code)', borderColor: 'var(--border-hairline)'}}
        >
          <form onSubmit={(e) => void handleRunLoop(e, false)} className="flex flex-wrap gap-2">
            <input
              type="text"
              value={prompt}
              onChange={(e) => setPrompt(e.target.value)}
              placeholder='Ej: "busca HomeView en src", "peso del proyecto", "legal CO", "calcula (12+8)*3"'
              className="min-h-[42px] min-w-[220px] flex-1 rounded-xl border px-3 text-xs sm:text-sm"
              style={{
                backgroundColor: 'var(--bg-surface)',
                borderColor: 'var(--border-hairline)',
                color: 'var(--text-primary)',
              }}
            />
            <button
              type="submit"
              disabled={runningLoop || !prompt.trim()}
              className="flex min-h-[42px] items-center gap-1.5 rounded-xl px-4 text-xs font-bold text-white disabled:opacity-50"
              style={{backgroundColor: 'var(--accent)'}}
            >
              <Play className="h-3.5 w-3.5" aria-hidden="true" />
              {runningLoop ? 'Ejecutando…' : 'Ejecutar bucle'}
            </button>
            <button
              type="button"
              onClick={() => void handleRunBench()}
              disabled={runningBench}
              className="min-h-[42px] rounded-xl border px-3.5 text-xs font-semibold disabled:opacity-50"
              style={{
                backgroundColor: 'var(--bg-surface)',
                borderColor: 'var(--border-hairline)',
                color: 'var(--accent-text)',
              }}
            >
              {runningBench ? 'Midiendo…' : 'Evaluar 25 tareas'}
            </button>
          </form>

          {loopError && (
            <p className="text-xs font-semibold" style={{color: 'var(--danger-text)'}}>
              {loopError}
            </p>
          )}

          {loopResult && (
            <div className="space-y-2 rounded-xl border p-3" style={{backgroundColor: 'var(--bg-surface)', borderColor: 'var(--border-hairline)'}}>
              <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                <span className="font-bold" style={{color: 'var(--text-primary)'}}>
                  {loopResult.verified ? 'Verificado' : loopResult.needsApproval ? 'Requiere aprobación' : 'Resultado'} · {loopResult.speed} ({loopResult.modelUsed})
                </span>
                <span className="font-code" style={{color: 'var(--text-muted)'}}>
                  {loopResult.stepsUsed}/{loopResult.maxSteps} pasos
                </span>
              </div>
              <pre className="font-code max-h-56 overflow-auto rounded-lg p-2.5 text-[11px] whitespace-pre-wrap" style={{backgroundColor: 'var(--bg-code)', color: 'var(--text-primary)'}}>
                {loopResult.answer}
              </pre>
              {loopResult.trace.length > 0 && (
                <ul className="space-y-1 text-[11px]" style={{color: 'var(--text-secondary)'}}>
                  {loopResult.trace.map((t) => (
                    <li key={`${t.step}-${t.tool}`} className="font-code">
                      #{t.step} [{t.stage}] {t.tool} ({t.speed}) · {t.durationMs} ms — {t.summary}
                    </li>
                  ))}
                </ul>
              )}
              {loopResult.needsApproval && (
                <button
                  type="button"
                  onClick={(e) => void handleRunLoop(e, true)}
                  className="flex min-h-[36px] items-center gap-1.5 rounded-lg px-3 text-xs font-bold text-white"
                  style={{backgroundColor: '#0f766e'}}
                >
                  <ShieldAlert className="h-3.5 w-3.5" aria-hidden="true" />
                  Aprobar y ejecutar
                </button>
              )}
            </div>
          )}

          {bench && (
            <div className="rounded-xl border p-3 text-xs" style={{backgroundColor: 'var(--bg-surface)', borderColor: 'var(--border-hairline)'}}>
              <p className="flex items-center gap-1.5 font-bold" style={{color: 'var(--success-text)'}}>
                <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
                Benchmark ampliado: {bench.passed}/{bench.total} · {bench.totalMs} ms · {bench.rssMb} MB RSS
              </p>
            </div>
          )}
        </div>
      )}

      {/* Catálogo de 13 herramientas ejecutables reales */}
      <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
        {READY_TOOLS.map((tool) => {
          const lockedByPerm = isLive && permissionLevel < tool.level;
          return (
            <article
              key={tool.id}
              className="flex flex-col justify-between gap-2 rounded-2xl border p-3.5"
              style={{backgroundColor: 'var(--bg-subtle)', borderColor: 'var(--border-hairline)'}}
            >
              <div>
                <p className="text-xs font-bold" style={{color: 'var(--text-primary)'}}>
                  {tool.name}
                </p>
                <p className="font-code mt-0.5 text-[10px]" style={{color: 'var(--text-muted)'}}>
                  {tool.id} · {tool.group} · nivel {tool.level}
                  {tool.approval ? ' · aprobación' : ''}
                </p>
              </div>
              <div className="flex items-center justify-between gap-2">
                <span
                  className="text-[11px] font-semibold"
                  style={{
                    color: !isLive
                      ? 'var(--text-muted)'
                      : lockedByPerm
                        ? 'var(--warning-text)'
                        : 'var(--success-text)',
                  }}
                >
                  {!isLive ? 'Dormida · lista al conectar' : lockedByPerm ? `Requiere nivel ${tool.level}` : 'Lista en PC'}
                </span>
                {isLive && !lockedByPerm && tool.sampleArgs && (
                  <button
                    type="button"
                    disabled={runningToolId === tool.id}
                    onClick={() => void handleRunTool(tool.id, tool.sampleArgs || {})}
                    className="min-h-[30px] rounded-lg border px-2.5 text-[11px] font-bold"
                    style={{
                      backgroundColor: 'var(--bg-surface)',
                      borderColor: 'var(--border-hairline)',
                      color: 'var(--accent-text)',
                    }}
                  >
                    {runningToolId === tool.id ? '…' : 'Probar'}
                  </button>
                )}
              </div>
            </article>
          );
        })}
      </div>

      {toolOut && (
        <div className="rounded-2xl border p-3.5 text-xs" style={{backgroundColor: 'var(--bg-code)', borderColor: 'var(--border-hairline)'}}>
          <p className="font-bold" style={{color: toolOut.ok ? 'var(--success-text)' : 'var(--danger-text)'}}>
            {toolOut.toolId} · {toolOut.ok ? toolOut.summary : toolOut.error} ({toolOut.durationMs} ms)
          </p>
          {toolOut.result !== undefined && (
            <pre className="font-code mt-2 max-h-44 overflow-auto text-[11px] whitespace-pre-wrap" style={{color: 'var(--text-primary)'}}>
              {JSON.stringify(toolOut.result, null, 2).slice(0, 1800)}
            </pre>
          )}
        </div>
      )}
    </section>
  );
};
