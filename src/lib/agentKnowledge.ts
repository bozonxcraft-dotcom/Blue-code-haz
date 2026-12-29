/**
 * Biblioteca real del agente interno ("Lo que sabe mi agente").
 * 100% offline (localStorage + exportar/importar JSON) y sin fichas inventadas.
 */

import {getLocalItem, setLocalItem} from './localDb';

export type AgentKnowledgeCategory =
  | 'herramienta'
  | 'arquitectura'
  | 'conectividad'
  | 'seguridad'
  | 'usuario';

export interface AgentKnowledgeEntry {
  id: string;
  tema: string;
  detalle: string;
  categoria: AgentKnowledgeCategory;
  origen: 'real' | 'usuario';
  toolId?: string;
  speed?: 'nivel_0' | 'nivel_1' | 'nivel_2';
  permission?: 1 | 2 | 3;
  requiresApproval?: boolean;
  network?: 'offline' | 'ollama_local' | 'internet_opcional' | 'bloqueada';
}

export interface UserKnowledgeNote {
  id: string;
  tema: string;
  detalle: string;
  categoria: 'usuario';
  createdAt: string;
}

const STORAGE_KEY = 'bluecodet-saber';
const MAX_REF_CHARS = 1200;

type Cat = AgentKnowledgeCategory;
type Net = NonNullable<AgentKnowledgeEntry['network']>;
type Spd = AgentKnowledgeEntry['speed'];

// [id, tema, detalle, categoria, network, toolId?, speed?, permission?, requiresApproval?]
const REAL_ROWS: ReadonlyArray<readonly [string, string, string, Cat, Net, string?, Spd?, (1|2|3)?, boolean?]> = [
  ['c1', 'Conectividad real', 'Sin APIs de pago ni claves en navegador. Corre local (npm run agent) con Ollama en 127.0.0.1:11434. Solo requiere internet para bajar el modelo o activar tool_optional_web.', 'conectividad', 'ollama_local'],
  ['a1', '3 velocidades', 'Nivel 0 (0 ms sin Ollama) resuelve búsquedas, formateo y seguridad. Nivel 1 (3B–7B) elige tools JSON. Nivel 2 (7B–14B) se carga bajo demanda.', 'arquitectura', 'ollama_local', undefined, 'nivel_0'],
  ['a2', 'Bucle corto (5 etapas)', 'Máx. 1–6 pasos: Entender → Buscar/Leer → Ejecutar tool → Verificar (tsc/pruebas, máx. 2 reintentos) → Guardar o Deshacer.', 'arquitectura', 'ollama_local', undefined, 'nivel_1'],
  ['a3', 'Blogguer últimax (socrático)', 'Detector fuera del LLM (socraticEnabled=false por defecto). Hasta 5 intentos por tarea (TTL 10 min) y presupuesto ≤3770 tokens.', 'arquitectura', 'offline', undefined, 'nivel_1'],
  ['s1', 'memory_gate (FTS5)', 'Exige evidencia o confirmación si confianza < 0.9 antes de escribir en memories/memories_fts de SQLite.', 'seguridad', 'offline', undefined, 'nivel_0'],
  ['s2', 'Permisos 1/2/3 y auth', '1=Observar, 2=Proponer diffs, 3=Aplicar con respaldo y deshacer. Sesión scrypt solo en memoria.', 'seguridad', 'offline'],
  // 13 tools reales de server/agent-tools.mjs
  ['t1', 'Buscar en archivos (grep)', 'Localiza texto/símbolos omitiendo binarios, dist y rutas protegidas.', 'herramienta', 'offline', 'repo_grep', 'nivel_0', 1],
  ['t2', 'Leer rango de líneas', 'Lee hasta 200 líneas ocultando secretos.', 'herramienta', 'offline', 'repo_read_lines', 'nivel_0', 1],
  ['t3', 'Mapa del proyecto (BFS)', 'Estructura compacta raíz, src/ y server/.', 'herramienta', 'offline', 'repo_map', 'nivel_0', 1],
  ['t4', 'Formateador JSON/CSS/JS/HTML', 'Ordena o minifica código en Node.', 'herramienta', 'offline', 'tool_formatter', 'nivel_0', 1],
  ['t5', 'Convertidor HTML/CSS/JS', 'Convierte HTML a JS o extrae style/script.', 'herramienta', 'offline', 'tool_converter', 'nivel_0', 1],
  ['t6', 'Doctor de Seguridad rápido', 'Detecta claves, eval, innerHTML y llamadas externas.', 'herramienta', 'offline', 'tool_security_doctor', 'nivel_0', 1],
  ['t7', 'Doctor Legal multipaís', 'Listas básicas CO, US, VE, UK, EU y CN offline.', 'herramienta', 'offline', 'tool_legal_doctor', 'nivel_0', 1],
  ['t8', 'Mis Archivos y peso real', 'Mide cantidad, peso y tipos en carpetas seguras.', 'herramienta', 'offline', 'tool_files_perf', 'nivel_0', 1],
  ['t9', 'Bolsa estadística offline', 'Media, rango, variación y volatilidad.', 'herramienta', 'offline', 'tool_bolsa', 'nivel_0', 1],
  ['t10', 'Memoria SQLite FTS5', 'Busca o guarda notas verificadas localmente.', 'herramienta', 'offline', 'tool_memory_sqlite', 'nivel_0', 1],
  ['t11', 'Diagnóstico tsc y pruebas', 'Verifica tipos/pruebas sin shell y resume archivo:línea.', 'herramienta', 'offline', 'tool_diagnostics', 'nivel_0', 1, true],
  ['t12', 'Preparar propuesta diff', 'Genera vista previa de diff (no escribe sin nivel 3).', 'herramienta', 'offline', 'tool_proposals_git', 'nivel_1', 2, true],
  ['t13', 'Aprende (guía compartida)', 'Lee lecciones de src/data/learning-knowledge.json.', 'herramienta', 'offline', 'tool_learning', 'nivel_0', 1],
  // Restricciones reales explícitas
  ['r1', 'Controladores USB/HID', 'Ejecución directa bloqueada por seguridad.', 'seguridad', 'bloqueada', 'tool_controllers', undefined, undefined, true],
  ['r2', 'Consulta web opcional', 'Desactivada por defecto (internetEnabled=false). Requiere internet si el dueño la activa; bloquea IPs privadas.', 'conectividad', 'internet_opcional', 'tool_optional_web'],
];

export const REAL_AGENT_CAPABILITIES: ReadonlyArray<AgentKnowledgeEntry> = REAL_ROWS.map(
  ([id, tema, detalle, categoria, network, toolId, speed, permission, requiresApproval]) => ({
    id,
    tema,
    detalle,
    categoria,
    origen: 'real',
    network,
    toolId,
    speed,
    permission,
    requiresApproval,
  }),
);

function sanitizeNote(raw: unknown): UserKnowledgeNote | null {
  if (!raw || typeof raw !== 'object') return null;
  const o = raw as Record<string, unknown>;
  const tema = typeof o.tema === 'string' ? o.tema.trim() : '';
  const detalle = typeof o.detalle === 'string' ? o.detalle.trim() : '';
  if (!tema || !detalle) return null;
  return {
    id: typeof o.id === 'string' && o.id.trim() ? o.id.trim() : `u-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    tema: tema.slice(0, 120),
    detalle: detalle.slice(0, 800),
    categoria: 'usuario',
    createdAt: typeof o.createdAt === 'string' ? o.createdAt : new Date().toISOString(),
  };
}

export function loadUserKnowledgeNotes(): UserKnowledgeNote[] {
  try {
    const raw = getLocalItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed.map(sanitizeNote).filter((x): x is UserKnowledgeNote => Boolean(x)) : [];
  } catch {
    return [];
  }
}

export function saveUserKnowledgeNotes(notes: UserKnowledgeNote[]): boolean {
  try {
    return setLocalItem(STORAGE_KEY, JSON.stringify(notes));
  } catch {
    return false;
  }
}

export function addUserKnowledgeNote(current: UserKnowledgeNote[], tema: string, detalle: string): UserKnowledgeNote[] {
  const t = tema.trim().slice(0, 120);
  const d = detalle.trim().slice(0, 800);
  if (!t || !d) return current;
  return [{id: `u-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`, tema: t, detalle: d, categoria: 'usuario', createdAt: new Date().toISOString()}, ...current];
}

export function parseImportedKnowledgeJson(text: string): UserKnowledgeNote[] {
  const parsed = JSON.parse(text);
  const list = Array.isArray(parsed)
    ? parsed
    : parsed && typeof parsed === 'object' && Array.isArray((parsed as {items?: unknown[]}).items)
      ? (parsed as {items: unknown[]}).items
      : null;
  if (!list) throw new Error('JSON debe contener una lista de conocimientos.');
  const valid = list.map(sanitizeNote).filter((x): x is UserKnowledgeNote => Boolean(x));
  if (!valid.length) throw new Error('Sin fichas válidas (tema y detalle).');
  return valid;
}

export function contextoAgente(notes?: ReadonlyArray<UserKnowledgeNote>): string {
  const userNotes = notes ?? loadUserKnowledgeNotes();
  const lines: string[] = [
    '- Capacidades reales: 13 tools locales (grep, read_lines, repo_map, formatter, converter, security_doctor, legal_doctor, files_perf, bolsa, memory_sqlite, diagnostics, proposals_git, learning). Restringidas: tool_controllers (bloqueada), tool_optional_web (solo con internetEnabled=true).',
    '- Conectividad: Ollama local (127.0.0.1:11434), sin APIs de pago. Permisos 1=Observar, 2=Proponer, 3=Aplicar.',
  ];
  for (const n of userNotes) {
    const line = `- ${n.tema}: ${n.detalle}`;
    if ([...lines, line].join('\n').length > MAX_REF_CHARS) break;
    lines.push(line);
  }
  return lines.join('\n').slice(0, MAX_REF_CHARS);
}

export function registerGlobalAgentContext(): void {
  try {
    (window as unknown as {contextoAgente?: () => string}).contextoAgente = () => contextoAgente();
  } catch {
    // ignore
  }
}

export function getKnowledgeStats(notes: ReadonlyArray<UserKnowledgeNote>) {
  return {
    realTotal: REAL_AGENT_CAPABILITIES.length,
    toolsCount: REAL_AGENT_CAPABILITIES.filter((x) => x.categoria === 'herramienta').length,
    userTotal: notes.length,
  };
}
