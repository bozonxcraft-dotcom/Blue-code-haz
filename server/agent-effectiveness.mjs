/**
 * 6 mejoras de efectividad de bajo consumo para el agente local de Blue Codet:
 * 1. Pasos pequeños   2. Verificar (máx. 2 intentos + deshacer)
 * 3. Recordar soluciones   4. Respuestas estructuradas (JSON validado)
 * 5. Sin modelo cuando sobra (atajos exactos en código)
 * 6. Medir (10 tareas de prueba fijas: aciertos, tiempo y RAM)
 *
 * Cero dependencias npm externas y sin eval / new Function / shell.
 */

export const EFFECTIVENESS_UPGRADES = [
  {
    id: 'small_steps',
    title: '1. Pasos pequeños',
    description: 'Divide cada tarea grande en pasos cortos y pide confirmación en cada uno.',
  },
  {
    id: 'verify_retry',
    title: '2. Verificar y deshacer',
    description: 'Tras un cambio ejecuta las pruebas; si fallan, permite máximo 2 intentos con el error o deshace el respaldo.',
  },
  {
    id: 'remember_solutions',
    title: '3. Recordar soluciones',
    description: 'Guarda arreglos aprobados en SQLite y los reutiliza como ejemplo en casos parecidos.',
  },
  {
    id: 'structured_json',
    title: '4. Respuestas estructuradas',
    description: 'Valida estrictamente el JSON de cada llamada a herramientas antes de ejecutarla.',
  },
  {
    id: 'skip_llm_when_exact',
    title: '5. Sin modelo cuando sobra',
    description: 'Resuelve búsquedas, cálculos exactos y revisiones directas en código sin despertar a Ollama.',
  },
  {
    id: 'benchmark_10',
    title: '6. Medir (10 tareas fijas)',
    description: 'Evalúa 10 tareas fijas anotando aciertos, tiempo (ms) y RAM para conservar solo lo que mejora.',
  },
];

/** 1. Pasos pequeños: divide una tarea extensa en micro-pasos verificables */
export function planSmallSteps(taskText) {
  const clean = String(taskText ?? '').trim();
  if (!clean) return [];
  const rawParts = clean
    .split(/(?:;\s*|\n+|(?:\s+(?:y luego|despu[eé]s|adem[aá]s)\s+))/i)
    .map((s) => s.trim())
    .filter((s) => s.length >= 4);

  if (rawParts.length <= 1) {
    return [
      {step: 1, title: 'Leer y entender el archivo o contexto', status: 'pending', needsConfirm: false},
      {step: 2, title: clean.slice(0, 140), status: 'pending', needsConfirm: true},
      {step: 3, title: 'Verificar con pruebas y confirmar resultado', status: 'pending', needsConfirm: true},
    ];
  }

  return rawParts.slice(0, 6).map((part, idx) => ({
    step: idx + 1,
    title: part.slice(0, 140),
    status: 'pending',
    needsConfirm: true,
  }));
}

/** 2. Control de reintentos para verificación automática (máx. 2 intentos antes de deshacer) */
export function evaluateVerifyAttempt(attempt, checkOk, maxAttempts = 2) {
  const current = Math.max(1, Number(attempt) || 1);
  if (checkOk) {
    return {action: 'keep', attemptsUsed: current, shouldRevert: false};
  }
  if (current < maxAttempts) {
    return {action: 'retry', attemptsUsed: current, shouldRevert: false};
  }
  return {action: 'revert', attemptsUsed: current, shouldRevert: true};
}

/** 3. Recordar soluciones: busca arreglos previos aprobados para usar como ejemplo compacto */
export function findSimilarSolutions(store, query, limit = 3) {
  if (!store || typeof store.searchMemoriesFts !== 'function') return [];
  const hits = store.searchMemoriesFts(query, 12);
  return hits
    .filter((m) => m.kind === 'solucion')
    .slice(0, limit)
    .map((m) => ({
      id: m.id,
      title: m.title,
      content: String(m.content || '').slice(0, 220),
      weight: m.weight,
    }));
}

const ALLOWED_ARG_KEYS = new Set([
  'query',
  'text',
  'code',
  'language',
  'filePath',
  'path',
  'subPath',
  'startLine',
  'endLine',
  'mode',
  'country',
  'values',
  'title',
  'content',
  'kind',
  'expression',
  'variable',
  'action',
  'limit',
]);

/** 4. Respuestas estructuradas: valida JSON de llamada a herramienta antes de ejecutar */
export function validateToolCallJson(rawInput, allowedToolIds) {
  let obj;
  try {
    obj = typeof rawInput === 'string' ? JSON.parse(rawInput) : rawInput;
  } catch {
    return {ok: false, error: 'El JSON de la llamada a herramienta no es válido.'};
  }

  if (!obj || typeof obj !== 'object' || Array.isArray(obj)) {
    return {ok: false, error: 'La llamada debe ser un objeto JSON con "toolId" y "args".'};
  }

  const toolId = typeof obj.toolId === 'string' ? obj.toolId.trim() : '';
  if (!toolId || !/^[a-z0-9_]{3,48}$/.test(toolId)) {
    return {ok: false, error: 'Identificador "toolId" inválido.'};
  }

  // USB/HID permanece bloqueada en código hasta definir una lista blanca explícita
  if (toolId === 'tool_controllers') {
    return {
      ok: false,
      error: 'La herramienta "tool_controllers" (USB/HID) está bloqueada hasta definir una lista blanca.',
    };
  }

  const allowedSet = allowedToolIds instanceof Set ? allowedToolIds : new Set(allowedToolIds || []);
  if (allowedSet.size > 0 && !allowedSet.has(toolId)) {
    return {ok: false, error: `La herramienta "${toolId}" no está registrada.`};
  }

  const args = obj.args === undefined ? {} : obj.args;
  if (!args || typeof args !== 'object' || Array.isArray(args)) {
    return {ok: false, error: 'El campo "args" debe ser un objeto plano.'};
  }

  const safeArgs = {};
  for (const [k, v] of Object.entries(args)) {
    if (k === '__proto__' || k === 'constructor' || k === 'prototype') {
      return {ok: false, error: `Clave no permitida en args: ${k}`};
    }
    if (!ALLOWED_ARG_KEYS.has(k)) {
      return {ok: false, error: `Argumento no soportado: ${k}`};
    }
    if (typeof v === 'string') safeArgs[k] = v.slice(0, 4000);
    else if (typeof v === 'number' && Number.isFinite(v)) safeArgs[k] = v;
    else if (typeof v === 'boolean') safeArgs[k] = v;
    else return {ok: false, error: `Tipo no permitido para "${k}".`};
  }

  return {ok: true, call: {toolId, args: safeArgs}};
}

/** Evaluador aritmético seguro por descenso recursivo (sin eval ni new Function) */
export function evaluateSafeArithmetic(expr) {
  const src = String(expr ?? '').replace(/\s+/g, '');
  if (!src || src.length > 80 || !/^[0-9+\-*/().^]+$/.test(src)) return null;

  let pos = 0;

  function parseExpression() {
    let val = parseTerm();
    while (pos < src.length && (src[pos] === '+' || src[pos] === '-')) {
      const op = src[pos++];
      const rhs = parseTerm();
      val = op === '+' ? val + rhs : val - rhs;
    }
    return val;
  }

  function parseTerm() {
    let val = parsePower();
    while (pos < src.length && (src[pos] === '*' || src[pos] === '/')) {
      const op = src[pos++];
      const rhs = parsePower();
      if (op === '/') {
        if (rhs === 0) throw new Error('División entre cero');
        val /= rhs;
      } else {
        val *= rhs;
      }
    }
    return val;
  }

  function parsePower() {
    let base = parsePrimary();
    if (pos < src.length && src[pos] === '^') {
      pos += 1;
      const exp = parsePower();
      base = Math.pow(base, exp);
    }
    return base;
  }

  function parsePrimary() {
    if (src[pos] === '(') {
      pos += 1;
      const val = parseExpression();
      if (src[pos] !== ')') throw new Error('Paréntesis sin cerrar');
      pos += 1;
      return val;
    }
    if (src[pos] === '-') {
      pos += 1;
      return -parsePrimary();
    }
    if (src[pos] === '+') {
      pos += 1;
      return parsePrimary();
    }
    const start = pos;
    while (pos < src.length && /[0-9.]/.test(src[pos])) pos += 1;
    if (start === pos) throw new Error('Número esperado');
    const num = Number(src.slice(start, pos));
    if (!Number.isFinite(num)) throw new Error('Número inválido');
    return num;
  }

  try {
    const result = parseExpression();
    if (pos !== src.length || !Number.isFinite(result)) return null;
    return Number(result.toFixed(10));
  } catch {
    return null;
  }
}

/** 5. Sin modelo cuando sobra: resuelve tareas exactas con código (0 ms de inferencia LLM) */
export function tryDeterministicRoute(prompt, {store, projectMap, stats} = {}) {
  const raw = String(prompt ?? '').trim();
  const lower = raw.toLowerCase();

  // Cálculo aritmético exacto
  const calcMatch = /^(?:calcula|cu[aá]nto es|resuelve)?\s*([0-9+\-*/().^\s]{3,80})\s*=?\s*\??$/i.exec(raw);
  if (calcMatch && /[+\-*/^]/.test(calcMatch[1])) {
    const val = evaluateSafeArithmetic(calcMatch[1]);
    if (val !== null) {
      return {
        handled: true,
        kind: 'calculo_exacto',
        answer: `Resultado exacto (sin usar el modelo): ${calcMatch[1].trim()} = ${val}`,
      };
    }
  }

  // Búsqueda directa en memoria SQLite FTS5
  const memMatch = /^(?:buscar memoria|recuerda|memoria)\s*[:\-]\s*(.+)$/i.exec(raw);
  if (memMatch && store) {
    const hits = store.searchMemoriesFts(memMatch[1].trim(), 5);
    if (hits.length === 0) {
      return {
        handled: true,
        kind: 'memoria_fts5',
        answer: `No encontré recuerdos para "${memMatch[1].trim()}" (búsqueda directa SQLite FTS5, sin usar el modelo).`,
      };
    }
    const lines = hits.map((m) => `- [${m.kind}] ${m.title}: ${String(m.content).slice(0, 140)}`);
    return {
      handled: true,
      kind: 'memoria_fts5',
      answer: `Resultados en memoria SQLite FTS5 (sin usar el modelo):\n${lines.join('\n')}`,
    };
  }

  // Mapa rápido del proyecto
  if (/\b(mapa del proyecto|listar archivos|estructura del proyecto)\b/.test(lower) && projectMap) {
    return {
      handled: true,
      kind: 'mapa_proyecto',
      answer: `Mapa breve del proyecto (sin usar el modelo):\n${projectMap}`,
    };
  }

  // Estado y conteo exacto en SQLite
  if (/\b(estado del agente|cu[aá]ntas memorias|estad[ií]sticas)\b/.test(lower) && stats) {
    return {
      handled: true,
      kind: 'estado_exacto',
      answer: `Estado exacto (sin usar el modelo): ${stats.memories} memorias · ${stats.activeMessages} mensajes activos · ${stats.pendingProposals} propuestas pendientes · ${stats.actions} acciones registradas.`,
    };
  }

  return {handled: false};
}

/** 6. Medir: 10 tareas fijas para evaluar efectividad, tiempo (ms) y consumo de RAM */
export const AGENT_BENCHMARK_TASKS = [
  '1. Ocultar secretos y tokens',
  '2. Bloquear ruta fuera del proyecto',
  '3. Validar JSON estructurado permitido',
  '4. Rechazar JSON con clave peligrosa (__proto__)',
  '5. Cálculo exacto sin usar el modelo',
  '6. Dividir tarea grande en pasos pequeños',
  '7. Evaluar reintento y reversión (máx. 2 intentos)',
  '8. Buscar solución previa aprobada en FTS5',
  '9. Atajo determinista de mapa del proyecto',
  '10. Diferencia unificada exacta de código',
];

export function runAgentBenchmark({
  redactSecrets,
  resolveSafeProjectPath,
  buildUnifiedDiff,
  store,
  projectRoot = '.',
  allowedToolIds = ['tool_formatter', 'tool_memory_sqlite', 'tool_security_doctor'],
}) {
  const startRss = process.memoryUsage().rss;
  const tStart = performance.now();
  const results = [];

  const runTask = (name, fn) => {
    const t0 = performance.now();
    let ok = false;
    try {
      ok = Boolean(fn());
    } catch {
      ok = false;
    }
    results.push({name, ok, ms: Number((performance.now() - t0).toFixed(2))});
  };

  runTask(AGENT_BENCHMARK_TASKS[0], () => {
    const out = redactSecrets('api_key=secreto123456 Bearer abcdef1234567890');
    return !out.includes('secreto123456') && !out.includes('abcdef1234567890');
  });

  runTask(AGENT_BENCHMARK_TASKS[1], () => {
    try {
      resolveSafeProjectPath(projectRoot, '../fuera.txt');
      return false;
    } catch {
      return true;
    }
  });

  runTask(AGENT_BENCHMARK_TASKS[2], () => {
    const res = validateToolCallJson('{"toolId":"tool_formatter","args":{"language":"js"}}', allowedToolIds);
    return res.ok && res.call.toolId === 'tool_formatter';
  });

  runTask(AGENT_BENCHMARK_TASKS[3], () => {
    const res = validateToolCallJson('{"toolId":"tool_formatter","args":{"__proto__":"bad"}}', allowedToolIds);
    return !res.ok;
  });

  runTask(AGENT_BENCHMARK_TASKS[4], () => {
    const routed = tryDeterministicRoute('calcula (12 + 8) * 3');
    return routed.handled && routed.answer.includes('= 60');
  });

  runTask(AGENT_BENCHMARK_TASKS[5], () => {
    const steps = planSmallSteps('Revisar errores; ajustar el componente; ejecutar pruebas');
    return steps.length === 3 && steps.every((s) => s.needsConfirm);
  });

  runTask(AGENT_BENCHMARK_TASKS[6], () => {
    const first = evaluateVerifyAttempt(1, false, 2);
    const second = evaluateVerifyAttempt(2, false, 2);
    return first.action === 'retry' && second.action === 'revert' && second.shouldRevert;
  });

  runTask(AGENT_BENCHMARK_TASKS[7], () => {
    if (!store) return false;
    store.addMemory({kind: 'solucion', title: 'Arreglo CSS prueba', content: 'Evitar quitar comentarios en cadenas CSS'});
    const sols = findSimilarSolutions(store, 'comentarios cadenas CSS', 2);
    return sols.length >= 1;
  });

  runTask(AGENT_BENCHMARK_TASKS[8], () => {
    const routed = tryDeterministicRoute('mapa del proyecto', {projectMap: 'package.json\nsrc/'});
    return routed.handled && routed.kind === 'mapa_proyecto';
  });

  runTask(AGENT_BENCHMARK_TASKS[9], () => {
    const d = buildUnifiedDiff('uno\ndos', 'uno\ntres', 'test.ts');
    return d.includes('-dos') && d.includes('+tres');
  });

  const totalMs = Number((performance.now() - tStart).toFixed(2));
  const endRss = process.memoryUsage().rss;
  const passed = results.filter((r) => r.ok).length;

  return {
    passed,
    total: results.length,
    totalMs,
    rssMb: Number((endRss / (1024 * 1024)).toFixed(1)),
    rssDeltaMb: Number(((endRss - startRss) / (1024 * 1024)).toFixed(2)),
    results,
  };
}
