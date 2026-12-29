/**
 * Cliente ligero para el agente local Blue Codet (solo en el computador de casa).
 * - Nunca llama directo a Ollama ni usa claves o SDK de Gemini en el navegador.
 * - El token de sesión vive únicamente en memoria de React (nunca en localStorage).
 */

import {getLocalItem, setLocalItem} from './localDb';

const AGENT_KNOWLEDGE_KEY = 'bluecodet-saber';
const MAX_REF_CHARS = 1200;

function readAgentReferenceContext(): string {
  const lines: string[] = [
    '- Capacidades reales: 13 tools locales (grep, read_lines, repo_map, formatter, converter, security_doctor, legal_doctor, files_perf, bolsa, memory_sqlite, diagnostics, proposals_git, learning). Restringidas: tool_controllers (bloqueada), tool_optional_web (solo con internetEnabled=true).',
    '- Conectividad: Ollama local (127.0.0.1:11434), sin APIs de pago. Permisos 1=Observar, 2=Proponer, 3=Aplicar.',
  ];
  try {
    const raw = getLocalItem(AGENT_KNOWLEDGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed)) {
        for (const item of parsed) {
          if (item && typeof item.tema === 'string' && typeof item.detalle === 'string') {
            const line = `- ${item.tema.trim().slice(0, 120)}: ${item.detalle.trim().slice(0, 800)}`;
            if ([...lines, line].join('\n').length > MAX_REF_CHARS) break;
            lines.push(line);
          }
        }
      }
    }
  } catch {
    // localStorage no disponible
  }
  return lines.join('\n').slice(0, MAX_REF_CHARS);
}

export const FULL_REPO_MODE_KEY = 'bluecodet_full_repo_mode';

export interface AgentStatus {
  available: boolean;
  mode?: string;
  authRequired?: boolean;
  authConfigured?: boolean;
  authSource?: 'env' | 'saved' | 'unclaimed';
  enabled?: boolean;
  model?: string;
  codeModel?: string;
  maxLoopSteps?: number;
  ollamaOnline?: boolean;
  ollamaModels?: string[];
  busy?: boolean;
  queueWaiting?: number;
  lastResponseMs?: number;
  memoryMb?: {
    serverRss: number;
    systemFree: number;
    systemTotal: number;
  };
  permissionLevel?: 1 | 2 | 3;
  contextTokens?: number;
  internetEnabled?: boolean;
  idleMinutes?: number;
  stats?: {
    memories: number;
    activeMessages: number;
    pendingProposals: number;
    actions: number;
  } | null;
}

export interface AgentMemory {
  id: number;
  kind: 'accion' | 'preferencia' | 'correccion' | 'error' | 'solucion' | 'resumen';
  title: string;
  content: string;
  weight: number;
  accepted_count: number;
  rejected_count: number;
  created_at: string;
  updated_at: string;
}

export interface AgentPrediction {
  fromAction: string;
  suggestedAction: string;
  probability: number;
  source: 'markov' | 'frecuencia';
  accepted: number;
  rejected: number;
}

export interface AgentProposal {
  id: number;
  kind: 'error' | 'mejora' | 'diseno';
  title: string;
  explanation: string;
  file_path: string;
  original_text: string;
  proposed_text: string;
  diff_text: string;
  status: 'pending' | 'applied' | 'rejected' | 'reverted';
  backup_ref: string | null;
  created_at: string;
  updated_at: string;
}

export interface DiagnosticCheck {
  name: string;
  ok: boolean;
  durationMs: number;
  output: string;
}

export interface NetworkInfo {
  port: number;
  addresses: Array<{interface: string; ip: string; url: string}>;
  warning: string;
}

export interface AgentBenchmarkTaskResult {
  name: string;
  ok: boolean;
  ms: number;
}

export interface AgentBenchmarkReport {
  passed: number;
  total: number;
  totalMs: number;
  rssMb: number;
  rssDeltaMb: number;
  results: AgentBenchmarkTaskResult[];
}

export type PracticeStatus =
  | 'sin_verificar'
  | 'solo_lectura'
  | 'en_cola'
  | 'pendiente_aprobacion'
  | 'aprobada'
  | 'fallida'
  | 'descartada';

export interface PracticeSession {
  id: number;
  origin: string;
  summary: string;
  tests_defined: string;
  tests_hash: string;
  status: PracticeStatus;
  attempts: number;
  max_attempts: number;
  sandbox_used: number;
  solution_text: string;
  failed_attempts_text: string;
  owner_decision: 'approved' | 'rejected' | null;
  created_at: string;
  updated_at: string;
}

export interface PracticeStateResponse {
  paused: boolean;
  sandboxAvailable: boolean;
  items: PracticeSession[];
}

export interface AgentLoopTraceEntry {
  step: number;
  stage: 'entender' | 'leer' | 'ejecutar' | 'verificar' | 'guardar';
  speed: 'nivel_0' | 'nivel_1' | 'nivel_2';
  tool: string;
  status: 'ok' | 'error' | 'requiere_aprobacion';
  durationMs: number;
  summary: string;
}

export interface AgentLoopResponse {
  ok: boolean;
  needsApproval?: boolean;
  speed: 'nivel_0' | 'nivel_1' | 'nivel_2';
  modelUsed: string;
  stepsUsed: number;
  maxSteps: number;
  verified: boolean;
  answer: string;
  trace: AgentLoopTraceEntry[];
  pendingTool?: {toolId: string; args?: Record<string, unknown>};
}

export interface ToolExecutionResponse {
  ok: boolean;
  needsApproval?: boolean;
  toolId: string;
  speed: 'nivel_0' | 'nivel_1' | 'nivel_2';
  durationMs: number;
  summary?: string;
  result?: unknown;
  error?: string;
}

export function loadFullRepoPref(): boolean {
  try {
    return getLocalItem(FULL_REPO_MODE_KEY) === '1';
  } catch {
    return false;
  }
}

export function saveFullRepoPref(enabled: boolean): void {
  try {
    setLocalItem(FULL_REPO_MODE_KEY, enabled ? '1' : '0');
  } catch {
    // Modo privado o almacenamiento bloqueado
  }
}

function authHeaders(token: string | null): Record<string, string> {
  const headers: Record<string, string> = {'Content-Type': 'application/json'};
  if (token) headers.Authorization = `Bearer ${token}`;
  return headers;
}

/** Comprueba con timeout corto si el servidor local del computador de casa responde */
export async function probeAgentStatus(token: string | null): Promise<AgentStatus> {
  const controller = new AbortController();
  const timer = window.setTimeout(() => controller.abort(), 1800);
  try {
    const res = await fetch('/api/agent/status', {
      headers: token ? {Authorization: `Bearer ${token}`} : undefined,
      signal: controller.signal,
    });
    window.clearTimeout(timer);
    if (!res.ok) return {available: false};
    const contentType = res.headers.get('content-type') || '';
    if (!contentType.includes('application/json')) return {available: false};
    return (await res.json()) as AgentStatus;
  } catch {
    window.clearTimeout(timer);
    return {available: false};
  }
}

export async function agentSetupPassword(password: string): Promise<string> {
  const res = await fetch('/api/agent/auth/setup', {
    method: 'POST',
    headers: authHeaders(null),
    body: JSON.stringify({password}),
  });
  const data = (await res.json()) as {token?: string; error?: string};
  if (!res.ok || !data.token) throw new Error(data.error || 'No se pudo configurar la contraseña.');
  return data.token;
}

export async function agentLogin(password: string): Promise<string> {
  const res = await fetch('/api/agent/auth/login', {
    method: 'POST',
    headers: authHeaders(null),
    body: JSON.stringify({password}),
  });
  const data = (await res.json()) as {token?: string; error?: string};
  if (!res.ok || !data.token) throw new Error(data.error || 'Contraseña incorrecta.');
  return data.token;
}

export async function agentLogout(token: string): Promise<void> {
  try {
    await fetch('/api/agent/auth/logout', {
      method: 'POST',
      headers: authHeaders(token),
    });
  } catch {
    // Cerrar sesión localmente de todas formas
  }
}

export async function agentUpdateConfig(
  token: string,
  patch: Partial<{
    model: string;
    codeModel: string;
    maxLoopSteps: number;
    enabled: boolean;
    permissionLevel: 1 | 2 | 3;
    contextTokens: number;
    internetEnabled: boolean;
    idleMinutes: number;
    fullRepoMode: boolean;
  }>,
): Promise<void> {
  const res = await fetch('/api/agent/config', {
    method: 'PATCH',
    headers: authHeaders(token),
    body: JSON.stringify(patch),
  });
  if (!res.ok) {
    const data = (await res.json().catch(() => ({}))) as {error?: string};
    throw new Error(data.error || 'No se pudo guardar la configuración.');
  }
}

export async function agentFetchMemories(token: string, q = ''): Promise<AgentMemory[]> {
  const url = q.trim()
    ? `/api/agent/memories?q=${encodeURIComponent(q.trim())}`
    : '/api/agent/memories';
  const res = await fetch(url, {headers: authHeaders(token)});
  if (!res.ok) throw new Error('No se pudo leer la memoria.');
  const data = (await res.json()) as {items: AgentMemory[]};
  return data.items;
}

export async function agentCreateMemory(
  token: string,
  payload: {kind: AgentMemory['kind']; title: string; content: string},
): Promise<AgentMemory> {
  const res = await fetch('/api/agent/memories', {
    method: 'POST',
    headers: authHeaders(token),
    body: JSON.stringify(payload),
  });
  if (!res.ok) throw new Error('No se pudo guardar la memoria.');
  return (await res.json()) as AgentMemory;
}

export async function agentUpdateMemory(
  token: string,
  id: number,
  patch: Partial<{kind: AgentMemory['kind']; title: string; content: string; feedback: 'accept' | 'reject'}>,
): Promise<AgentMemory> {
  const res = await fetch(`/api/agent/memories/${id}`, {
    method: 'PATCH',
    headers: authHeaders(token),
    body: JSON.stringify(patch),
  });
  if (!res.ok) throw new Error('No se pudo actualizar la memoria.');
  return (await res.json()) as AgentMemory;
}

export async function agentDeleteMemory(token: string, id: number): Promise<void> {
  const res = await fetch(`/api/agent/memories/${id}`, {
    method: 'DELETE',
    headers: authHeaders(token),
  });
  if (!res.ok) throw new Error('No se pudo borrar la memoria.');
}

export async function agentClearMemories(token: string): Promise<void> {
  const res = await fetch('/api/agent/memories/clear', {
    method: 'POST',
    headers: authHeaders(token),
    body: JSON.stringify({confirm: 'BORRAR_MEMORIA'}),
  });
  if (!res.ok) throw new Error('No se pudo limpiar la memoria.');
}

export async function agentFetchPredictions(token: string): Promise<AgentPrediction[]> {
  const res = await fetch('/api/agent/predictions', {headers: authHeaders(token)});
  if (!res.ok) throw new Error('No se pudieron cargar las predicciones.');
  const data = (await res.json()) as {items: AgentPrediction[]};
  return data.items;
}

export async function agentSendPredictionFeedback(
  token: string,
  fromAction: string,
  suggestedAction: string,
  decision: 'accept' | 'reject',
): Promise<AgentPrediction[]> {
  const res = await fetch('/api/agent/predictions/feedback', {
    method: 'POST',
    headers: authHeaders(token),
    body: JSON.stringify({fromAction, suggestedAction, decision}),
  });
  if (!res.ok) throw new Error('No se pudo registrar la retroalimentación.');
  const data = (await res.json()) as {items: AgentPrediction[]};
  return data.items;
}

export async function agentScanDiagnostics(token: string): Promise<DiagnosticCheck[]> {
  const res = await fetch('/api/agent/diagnostics/scan', {
    method: 'POST',
    headers: authHeaders(token),
  });
  if (!res.ok) throw new Error('No se pudo ejecutar el diagnóstico.');
  const data = (await res.json()) as {results: DiagnosticCheck[]};
  return data.results;
}

export async function agentFetchProposals(token: string): Promise<AgentProposal[]> {
  const res = await fetch('/api/agent/proposals', {headers: authHeaders(token)});
  if (!res.ok) throw new Error('No se pudieron cargar las propuestas.');
  const data = (await res.json()) as {items: AgentProposal[]};
  return data.items;
}

export async function agentCreateProposal(
  token: string,
  payload: {
    kind: AgentProposal['kind'];
    title: string;
    explanation: string;
    filePath: string;
    proposedText: string;
  },
): Promise<AgentProposal> {
  const res = await fetch('/api/agent/proposals', {
    method: 'POST',
    headers: authHeaders(token),
    body: JSON.stringify(payload),
  });
  const data = (await res.json()) as AgentProposal & {error?: string};
  if (!res.ok) throw new Error(data.error || 'No se pudo crear la propuesta.');
  return data;
}

export async function agentProposalAction(
  token: string,
  id: number,
  action: 'apply' | 'revert' | 'reject',
): Promise<AgentProposal> {
  const res = await fetch(`/api/agent/proposals/${id}/${action}`, {
    method: 'POST',
    headers: authHeaders(token),
  });
  const data = (await res.json()) as AgentProposal & {error?: string};
  if (!res.ok) throw new Error(data.error || 'No se pudo ejecutar la acción.');
  return data;
}

export async function agentFetchNetwork(token: string): Promise<NetworkInfo> {
  const res = await fetch('/api/agent/network', {headers: authHeaders(token)});
  if (!res.ok) throw new Error('No se pudo leer la dirección de red local.');
  return (await res.json()) as NetworkInfo;
}

export async function agentRunBenchmark(token: string): Promise<AgentBenchmarkReport> {
  const res = await fetch('/api/agent/benchmark/run', {
    method: 'POST',
    headers: authHeaders(token),
  });
  if (!res.ok) {
    const data = (await res.json().catch(() => ({}))) as {error?: string};
    throw new Error(data.error || 'No se pudo ejecutar la evaluación de 10 tareas.');
  }
  return (await res.json()) as AgentBenchmarkReport;
}

export async function agentFetchPractice(token: string): Promise<PracticeStateResponse> {
  const res = await fetch('/api/agent/practice', {headers: authHeaders(token)});
  if (!res.ok) throw new Error('No se pudo cargar el Cuarto de práctica.');
  return (await res.json()) as PracticeStateResponse;
}

export async function agentTogglePracticePause(token: string, paused: boolean): Promise<boolean> {
  const res = await fetch('/api/agent/practice/config', {
    method: 'PATCH',
    headers: authHeaders(token),
    body: JSON.stringify({paused}),
  });
  if (!res.ok) throw new Error('No se pudo cambiar el estado de pausa.');
  const data = (await res.json()) as {paused: boolean};
  return data.paused;
}

export async function agentCreatePracticeSession(
  token: string,
  payload: {origin: string; summary: string; testsDefined: string},
): Promise<PracticeSession> {
  const res = await fetch('/api/agent/practice', {
    method: 'POST',
    headers: authHeaders(token),
    body: JSON.stringify(payload),
  });
  const data = (await res.json()) as PracticeSession & {error?: string};
  if (!res.ok) throw new Error(data.error || 'No se pudo registrar el archivo.');
  return data;
}

export async function agentPracticeDecision(
  token: string,
  id: number,
  decision: 'approve' | 'reject',
): Promise<PracticeSession> {
  const res = await fetch(`/api/agent/practice/${id}/${decision}`, {
    method: 'POST',
    headers: authHeaders(token),
  });
  const data = (await res.json()) as PracticeSession & {error?: string};
  if (!res.ok) throw new Error(data.error || 'No se pudo registrar tu decisión.');
  return data;
}

export async function agentStreamChat(
  token: string,
  message: string,
  reasoning: boolean | undefined,
  onToken: (chunk: string) => void,
  onMeta?: (meta: {model: string; reasoning: boolean}) => void,
  referenceContext?: string,
): Promise<number> {
  const ref = referenceContext !== undefined ? referenceContext : readAgentReferenceContext();
  const res = await fetch('/api/agent/chat', {
    method: 'POST',
    headers: authHeaders(token),
    body: JSON.stringify({message, reasoning, referenceContext: ref}),
  });
  if (!res.ok || !res.body) {
    const data = (await res.json().catch(() => ({}))) as {error?: string};
    throw new Error(data.error || 'El agente no respondió.');
  }

  const reader = res.body.getReader();
  const decoder = new TextDecoder();
  let buf = '';
  let responseMs = 0;

  while (true) {
    const {value, done} = await reader.read();
    if (done) break;
    buf += decoder.decode(value, {stream: true});
    let idx: number;
    while ((idx = buf.indexOf('\n')) !== -1) {
      const line = buf.slice(0, idx).trim();
      buf = buf.slice(idx + 1);
      if (!line) continue;
      const evt = JSON.parse(line) as {
        type: 'meta' | 'token' | 'done' | 'error';
        text?: string;
        model?: string;
        reasoning?: boolean;
        responseMs?: number;
        error?: string;
      };
      if (evt.type === 'meta' && onMeta && evt.model !== undefined) {
        onMeta({model: evt.model, reasoning: Boolean(evt.reasoning)});
      } else if (evt.type === 'token' && evt.text) {
        onToken(evt.text);
      } else if (evt.type === 'done') {
        responseMs = evt.responseMs ?? 0;
      } else if (evt.type === 'error') {
        throw new Error(evt.error || 'Error durante la respuesta del modelo.');
      }
    }
  }
  return responseMs;
}

export async function agentExecuteTool(
  token: string,
  payload: {toolId: string; args?: Record<string, unknown>; approvalGranted?: boolean},
): Promise<ToolExecutionResponse> {
  const res = await fetch('/api/agent/tools/execute', {
    method: 'POST',
    headers: authHeaders(token),
    body: JSON.stringify(payload),
  });
  return (await res.json()) as ToolExecutionResponse;
}

export async function agentRunLoop(
  token: string,
  payload: {prompt: string; maxSteps?: number; approvalGranted?: boolean; referenceContext?: string},
): Promise<AgentLoopResponse> {
  const res = await fetch('/api/agent/loop', {
    method: 'POST',
    headers: authHeaders(token),
    body: JSON.stringify({
      ...payload,
      referenceContext:
        payload.referenceContext !== undefined
          ? payload.referenceContext
          : readAgentReferenceContext(),
    }),
  });
  const data = (await res.json()) as AgentLoopResponse & {error?: string};
  if (!res.ok) throw new Error(data.error || 'No se pudo ejecutar el bucle del agente.');
  return data;
}

export async function agentRunExpandedBenchmark(token: string): Promise<AgentBenchmarkReport> {
  const res = await fetch('/api/agent/benchmark/expanded', {
    method: 'POST',
    headers: authHeaders(token),
  });
  if (!res.ok) {
    const data = (await res.json().catch(() => ({}))) as {error?: string};
    throw new Error(data.error || 'No se pudo ejecutar la evaluación de 25 tareas.');
  }
  return (await res.json()) as AgentBenchmarkReport;
}

