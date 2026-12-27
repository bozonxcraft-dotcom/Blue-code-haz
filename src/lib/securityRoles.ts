import {analyzeProjectCode} from './securityDoctor';

export type ExecutableRoleId = 'white' | 'grey' | 'black' | 'red' | 'blue';
export type CyclePhase = 0 | 1 | 2 | 3 | 4;

export type GreySeverity = 'alta' | 'media' | 'baja';
export type GreyFindingStatus =
  | 'pendiente_revision_blanco'
  | 'aprobado_blanco'
  | 'descartado_blanco';

export interface RulesOfEngagement {
  approverEmail: string;
  environment: string;
  scope: string;
  timeWindow: string;
  prohibited: string;
  killSwitchAuthority: string;
  updatedAt: string;
}

export interface GreyFinding {
  id: string;
  date: string;
  component: string;
  language: 'HTML' | 'JS' | 'C++' | 'Mixto';
  description: string;
  severity: GreySeverity;
  reproducedIn: string;
  proposedSolution: string;
  status: GreyFindingStatus;
  line?: number;
}

export interface ApprovedChange {
  id: string;
  approvedBy: string;
  hitlPhrase: string;
  approvedAt: string;
  evidence: string;
}

export interface ExerciseEvent {
  id: string;
  time: string;
  role: 'blanco' | 'gris' | 'negro_simulado' | 'rojo' | 'azul';
  action: string;
  result: string;
}

export interface BlackExposureVector {
  id: string;
  component: string;
  severity: GreySeverity;
  line: number;
  surface: string;
  attackerInterest: string;
  defenseHint: string;
}

export interface PostmortemState {
  summary: string;
  permanentDecisions: string;
  draftedByGreyAt: string | null;
  signedByWhiteAt: string | null;
}

export interface RolesWorkspaceState {
  phase: CyclePhase;
  exerciseActive: boolean;
  exerciseDate: string;
  rules: RulesOfEngagement;
  greyFindings: GreyFinding[];
  approvedChanges: ApprovedChange[];
  usedHitlPhrases: string[];
  exerciseEvents: ExerciseEvent[];
  blackExposures: BlackExposureVector[];
  pendingBlackAlert: boolean;
  postmortem: PostmortemState;
  blueTempSessionInvalidated: boolean;
  blueTempBlockedPattern: string | null;
}

export type SharedSecurityFileName =
  | 'reglas-de-enganche.md'
  | 'hallazgos-gris.yml'
  | 'cambios-aprobados.yml'
  | 'ejercicio-rojo-azul.yml'
  | 'postmortem.md';

export type RedDrillType = 'captcha_brute' | 'hitl_reuse' | 'xss_injection' | 'cpp_fuzz';
export type BlueActionType = 'confirm_block' | 'invalidate_session' | 'temp_block_pattern';

const STORAGE_KEY = 'bluecodet:security-roles';

export const CYCLE_PHASES: ReadonlyArray<{id: CyclePhase; label: string; owner: string}> = [
  {id: 0, label: '0 · Preparación', owner: 'Blanco'},
  {id: 1, label: '1 · Análisis Gris', owner: 'Gris'},
  {id: 2, label: '2 · Aprobación HITL', owner: 'Blanco'},
  {id: 3, label: '3 · Rojo vs Azul', owner: 'Rojo / Azul'},
  {id: 4, label: '4 · Postmortem', owner: 'Gris + Blanco'},
];

export const ROLE_FRAMEWORKS: Record<
  ExecutableRoleId,
  {
    name: string;
    tier: 'Dirección' | 'Operativo' | 'Simulación';
    functionLabel: string;
    writesFiles: string[];
    readsFiles: string[];
    neverDoes: string[];
  }
> = {
  white: {
    name: 'Sombrero Blanco',
    tier: 'Dirección',
    functionLabel: 'Gobierno y defensa oficial',
    writesFiles: ['reglas-de-enganche.md', 'cambios-aprobados.yml', 'postmortem.md'],
    readsFiles: ['hallazgos-gris.yml', 'ejercicio-rojo-azul.yml'],
    neverDoes: [
      'No ataca el sistema él mismo (eso es de Gris o Rojo).',
      'No aprueba cambios sin evidencia ni sin frase HITL de un solo uso.',
    ],
  },
  grey: {
    name: 'Sombrero Gris',
    tier: 'Dirección',
    functionLabel: 'Investigación de vulnerabilidades (HTML / JS / C++)',
    writesFiles: ['hallazgos-gris.yml', 'postmortem.md'],
    readsFiles: ['reglas-de-enganche.md', 'ejercicio-rojo-azul.yml'],
    neverDoes: [
      'No modifica código de producción por su cuenta.',
      'No prueba contra datos reales de usuarios.',
    ],
  },
  black: {
    name: 'Sombrero Negro',
    tier: 'Simulación',
    functionLabel: 'Simulación defensiva de superficie expuesta (sin exploits ni ataques reales)',
    writesFiles: ['ejercicio-rojo-azul.yml'],
    readsFiles: ['reglas-de-enganche.md'],
    neverDoes: [
      'No ejecuta ataques reales ni accede a sistemas externos sin permiso.',
      'No genera malware, exploits funcionales ni credenciales robadas: solo señala puntos expuestos del archivo cargado para que Gris, Azul y Blanco los cierren.',
    ],
  },
  red: {
    name: 'Equipo Rojo',
    tier: 'Operativo',
    functionLabel: 'Ejecución ofensiva controlada',
    writesFiles: ['ejercicio-rojo-azul.yml'],
    readsFiles: ['reglas-de-enganche.md'],
    neverDoes: [
      'No decide si un hallazgo se corrige o no (eso es de Blanco/Gris).',
      'No sale del alcance ni actúa si Blanco no autorizó el ejercicio.',
    ],
  },
  blue: {
    name: 'Equipo Azul',
    tier: 'Operativo',
    functionLabel: 'Ejecución defensiva en vivo (medidas temporales)',
    writesFiles: ['ejercicio-rojo-azul.yml'],
    readsFiles: ['reglas-de-enganche.md', 'ejercicio-rojo-azul.yml'],
    neverDoes: [
      'No modifica el código fuente de forma permanente durante el ejercicio.',
      'No cambia las reglas de enganche (las define Blanco).',
    ],
  },
};

export const GREY_LANGUAGE_TOOLS: ReadonlyArray<{
  language: string;
  checks: string;
  localTools: string;
}> = [
  {
    language: 'HTML',
    checks: 'Scripts inline, falta de CSP, formularios sin validación visible, datos en el DOM',
    localTools: 'Revisión manual + html-validate (local)',
  },
  {
    language: 'JavaScript',
    checks: 'Inyección, eval/innerHTML, dependencias vulnerables, lógica mal validada',
    localTools: 'eslint + eslint-plugin-security + eslint-plugin-no-unsanitized (local)',
  },
  {
    language: 'C++',
    checks: 'Desbordamiento de buffer, memoria liberada, punteros nulos, entradas sin validar',
    localTools: 'cppcheck, clang-tidy, -fsanitize=address,undefined -Wall -Wextra',
  },
];

function todayIso(): string {
  return new Date().toISOString().slice(0, 10);
}

function nowTimeHm(): string {
  const now = new Date();
  const hh = String(now.getHours()).padStart(2, '0');
  const mm = String(now.getMinutes()).padStart(2, '0');
  return `${hh}:${mm}`;
}

function randomHex(length: number): string {
  const bytes = new Uint8Array(Math.ceil(length / 2));
  if (typeof globalThis.crypto !== 'undefined' && typeof globalThis.crypto.getRandomValues === 'function') {
    globalThis.crypto.getRandomValues(bytes);
  } else {
    for (let i = 0; i < bytes.length; i++) {
      bytes[i] = (Date.now() + i * 37) & 0xff;
    }
  }
  return Array.from(bytes, (b) => b.toString(16).padStart(2, '0'))
    .join('')
    .slice(0, length);
}

function escapeYaml(value: string): string {
  return value.replace(/\\/g, '\\\\').replace(/"/g, '\\"').replace(/\r?\n/g, ' ');
}

export function createDefaultRolesWorkspace(): RolesWorkspaceState {
  const date = todayIso();
  return {
    phase: 0,
    exerciseActive: false,
    exerciseDate: date,
    rules: {
      approverEmail: 'blanco@mi-app.local',
      environment: 'entorno-pruebas-aislado',
      scope: 'Código cargado en Doctor de Seguridad, login, CAPTCHA y puerta HITL',
      timeWindow: 'Ventana acotada (solo mientras Blanco mantenga el ejercicio activo)',
      prohibited: 'Dañar datos reales, probar contra usuarios reales o salir del alcance definido',
      killSwitchAuthority: 'Sombrero Blanco puede detener el ejercicio en cualquier momento',
      updatedAt: date,
    },
    greyFindings: [],
    approvedChanges: [],
    usedHitlPhrases: [],
    exerciseEvents: [],
    blackExposures: [],
    pendingBlackAlert: false,
    postmortem: {
      summary: '',
      permanentDecisions: '',
      draftedByGreyAt: null,
      signedByWhiteAt: null,
    },
    blueTempSessionInvalidated: false,
    blueTempBlockedPattern: null,
  };
}

export function loadRolesWorkspace(): RolesWorkspaceState {
  try {
    if (typeof window === 'undefined' || !window.localStorage) {
      return createDefaultRolesWorkspace();
    }
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return createDefaultRolesWorkspace();
    const parsed = JSON.parse(raw) as Partial<RolesWorkspaceState>;
    const defaults = createDefaultRolesWorkspace();
    return {
      ...defaults,
      ...parsed,
      rules: {...defaults.rules, ...(parsed.rules ?? {})},
      postmortem: {...defaults.postmortem, ...(parsed.postmortem ?? {})},
      greyFindings: Array.isArray(parsed.greyFindings) ? parsed.greyFindings : [],
      approvedChanges: Array.isArray(parsed.approvedChanges) ? parsed.approvedChanges : [],
      usedHitlPhrases: Array.isArray(parsed.usedHitlPhrases) ? parsed.usedHitlPhrases : [],
      exerciseEvents: Array.isArray(parsed.exerciseEvents) ? parsed.exerciseEvents : [],
      blackExposures: Array.isArray(parsed.blackExposures) ? parsed.blackExposures : [],
      pendingBlackAlert: Boolean(parsed.pendingBlackAlert),
    };
  } catch {
    return createDefaultRolesWorkspace();
  }
}

export function saveRolesWorkspace(workspace: RolesWorkspaceState): void {
  try {
    if (typeof window === 'undefined' || !window.localStorage) return;
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(workspace));
  } catch {
    // Ignore storage quota errors cleanly in offline mode
  }
}

export function generateHitlPhrase(findingId: string): string {
  const safeId = findingId.replace(/[^a-zA-Z0-9-]/g, '-');
  return `APROBAR-CAMBIO-${safeId}-${randomHex(4)}`;
}

interface CppCheckMatch {
  title: string;
  severity: GreySeverity;
  line: number;
  solution: string;
}

function scanCppPatterns(code: string): CppCheckMatch[] {
  if (!code) return [];
  const results: CppCheckMatch[] = [];
  const rules: Array<{re: RegExp; title: string; severity: GreySeverity; solution: string}> = [
    {
      re: /\bgets\s*\(/g,
      title: 'Uso de gets() en C/C++ (desbordamiento de buffer clásico)',
      severity: 'alta',
      solution: 'Reemplazar por std::getline() o fgets() especificando tamaño máximo del buffer.',
    },
    {
      re: /\b(strcpy|strcat)\s*\(/g,
      title: 'Copia de cadena sin límite de tamaño (strcpy/strcat)',
      severity: 'alta',
      solution: 'Usar std::string o funciones acotadas verificando la longitud y terminador nulo.',
    },
    {
      re: /\bsprintf\s*\(/g,
      title: 'Uso de sprintf() sin límite de buffer',
      severity: 'alta',
      solution: 'Reemplazar por snprintf() pasando sizeof(buffer) o std::format en C++20.',
    },
    {
      re: /\bscanf\s*\(\s*"[^"]*%s/g,
      title: 'scanf("%s") sin ancho máximo permite desbordamiento',
      severity: 'alta',
      solution: 'Limitar el ancho de lectura o leer con std::getline() y validar longitud.',
    },
    {
      re: /\bmemcpy\s*\(/g,
      title: 'memcpy() detectado: confirmar validación de límites antes de copiar',
      severity: 'media',
      solution: 'Validar que tamaño <= capacidad destino y compilar con -fsanitize=address,undefined.',
    },
    {
      re: /\b(malloc|free|delete\s+\[\])\b/g,
      title: 'Gestión manual de memoria en C/C++ (riesgo de use-after-free o fugas)',
      severity: 'media',
      solution: 'Preferir std::unique_ptr/std::vector y verificar con cppcheck + AddressSanitizer.',
    },
  ];

  for (const rule of rules) {
    rule.re.lastIndex = 0;
    const match = rule.re.exec(code);
    if (match) {
      let line = 1;
      for (let i = 0; i < match.index; i++) {
        if (code.charCodeAt(i) === 10) line += 1;
      }
      results.push({
        title: rule.title,
        severity: rule.severity,
        line,
        solution: rule.solution,
      });
    }
  }
  return results;
}

function guessLanguage(category: string, component: string): GreyFinding['language'] {
  if (/\.(cpp|cc|cxx|h|hpp)\b/i.test(component)) return 'C++';
  if (category === 'forms' || category === 'links') return 'HTML';
  if (category === 'code_holes' || category === 'ai_safety_rules' || category === 'api_detector' || category === 'malware_hidden') {
    return 'JS';
  }
  return 'Mixto';
}

export function runGreyAnalysis(
  workspace: RolesWorkspaceState,
  code: string,
  componentName: string,
): {workspace: RolesWorkspaceState; addedCount: number; totalFindings: number} {
  const safeCode = typeof code === 'string' ? code : '';
  const comp = (componentName || 'Mi proyecto').trim() || 'Mi proyecto';
  const date = todayIso();

  const doctorReport = analyzeProjectCode(safeCode, comp);
  const cppFindings = scanCppPatterns(safeCode);

  const nextFindings: GreyFinding[] = [];
  let seq = workspace.greyFindings.length + 1;

  for (const finding of doctorReport.findings) {
    const exists = workspace.greyFindings.some(
      (g) => g.description === finding.title && g.component === comp && g.line === finding.line,
    );
    if (exists) continue;
    nextFindings.push({
      id: `hallazgo-${String(seq++).padStart(3, '0')}`,
      date,
      component: comp,
      language: guessLanguage(finding.category, comp),
      description: finding.title,
      severity: finding.severity === 'red' ? 'alta' : 'media',
      reproducedIn: workspace.rules.environment,
      proposedSolution: finding.steps[0] || finding.whereBad,
      status: 'pendiente_revision_blanco',
      line: finding.line,
    });
  }

  for (const cpp of cppFindings) {
    const exists = workspace.greyFindings.some(
      (g) => g.description === cpp.title && g.component === comp && g.line === cpp.line,
    );
    if (exists) continue;
    nextFindings.push({
      id: `hallazgo-${String(seq++).padStart(3, '0')}`,
      date,
      component: comp,
      language: 'C++',
      description: cpp.title,
      severity: cpp.severity,
      reproducedIn: workspace.rules.environment,
      proposedSolution: cpp.solution,
      status: 'pendiente_revision_blanco',
      line: cpp.line,
    });
  }

  const merged = [...workspace.greyFindings, ...nextFindings];
  return {
    workspace: {
      ...workspace,
      phase: nextFindings.length > 0 && workspace.phase < 2 ? 2 : 1,
      greyFindings: merged,
    },
    addedCount: nextFindings.length,
    totalFindings: merged.length,
  };
}

export function approveGreyFindingWithHitl(
  workspace: RolesWorkspaceState,
  findingId: string,
  typedPhrase: string,
  expectedPhrase: string,
  evidence: string,
): {ok: boolean; message: string; workspace: RolesWorkspaceState} {
  const cleanPhrase = typedPhrase.trim();
  const cleanExpected = expectedPhrase.trim();
  const cleanEvidence = evidence.trim();

  const target = workspace.greyFindings.find((g) => g.id === findingId);
  if (!target) {
    return {ok: false, message: 'No se encontró ese hallazgo en hallazgos-gris.yml.', workspace};
  }
  if (!cleanExpected || cleanPhrase !== cleanExpected) {
    return {
      ok: false,
      message: 'Fail-closed: la frase HITL no coincide exactamente. No se aprobó el cambio.',
      workspace,
    };
  }
  if (workspace.usedHitlPhrases.includes(cleanPhrase)) {
    return {
      ok: false,
      message: 'Reuso bloqueado: esa frase HITL ya se usó una vez. Genera una frase nueva.',
      workspace,
    };
  }
  if (cleanEvidence.length < 5) {
    return {
      ok: false,
      message: 'Blanco no aprueba sin evidencia mínima (ej. prueba que pasa o referencia).',
      workspace,
    };
  }

  const approved: ApprovedChange = {
    id: findingId,
    approvedBy: workspace.rules.approverEmail.trim() || 'blanco@mi-app.local',
    hitlPhrase: cleanPhrase,
    approvedAt: todayIso(),
    evidence: cleanEvidence,
  };

  return {
    ok: true,
    message: `Cambio aprobado para ${findingId} y registrado en cambios-aprobados.yml.`,
    workspace: {
      ...workspace,
      greyFindings: workspace.greyFindings.map((g) =>
        g.id === findingId ? {...g, status: 'aprobado_blanco'} : g,
      ),
      approvedChanges: [approved, ...workspace.approvedChanges],
      usedHitlPhrases: [...workspace.usedHitlPhrases, cleanPhrase],
    },
  };
}

export function dismissGreyFinding(
  workspace: RolesWorkspaceState,
  findingId: string,
): RolesWorkspaceState {
  return {
    ...workspace,
    greyFindings: workspace.greyFindings.map((g) =>
      g.id === findingId ? {...g, status: 'descartado_blanco'} : g,
    ),
  };
}

export function runRedDrill(
  workspace: RolesWorkspaceState,
  drillType: RedDrillType,
  targetCode: string,
): {ok: boolean; message: string; workspace: RolesWorkspaceState} {
  if (!workspace.exerciseActive) {
    return {
      ok: false,
      message:
        'Bloqueado por reglas de enganche: Equipo Rojo solo puede ejecutar cuando Sombrero Blanco autoriza el ejercicio.',
      workspace,
    };
  }

  const time = nowTimeHm();
  let action = '';
  let result = '';

  if (drillType === 'captcha_brute') {
    const maxAttempts = 3;
    const simulatedAttempts = 20;
    let blockedAt: number | null = null;
    for (let attempt = 1; attempt <= simulatedAttempts; attempt++) {
      if (attempt > maxAttempts) {
        blockedAt = attempt;
        break;
      }
    }
    action = `Simulación de ${simulatedAttempts} intentos de CAPTCHA seguidos con la misma sesión`;
    result = blockedAt
      ? `bloqueado al intento ${blockedAt} (límite local simulado de ${maxAttempts} funcionó)`
      : 'no se bloqueó (revisar limitador)';
  } else if (drillType === 'hitl_reuse') {
    const lastUsed = workspace.usedHitlPhrases[workspace.usedHitlPhrases.length - 1];
    action = lastUsed
      ? `Intento de reusar frase HITL consumida (${lastUsed})`
      : 'Intento de ejecutar aprobación con frase HITL vacía o inventada';
    if (lastUsed) {
      const reusedRejected = workspace.usedHitlPhrases.includes(lastUsed);
      result = reusedRejected
        ? 'rechazado (fail-closed: la frase de un solo uso ya estaba registrada)'
        : 'ALERTA: permitió reuso';
    } else {
      result = 'rechazado (fail-closed: puerta HITL exige frase exacta de un solo uso)';
    }
  } else if (drillType === 'xss_injection') {
    const code = targetCode || '';
    const sinks = /\b(innerHTML|outerHTML|document\.write|eval\s*\(|dangerouslySetInnerHTML)\b/.test(code);
    action = 'Pruebas locales de entrada "<script>alert(1)</script>" contra código cargado';
    result = sinks
      ? 'superficie riesgosa detectada (innerHTML/eval/document.write presente — revisar sanitización)'
      : 'no se detectaron sumideros directos peligrosos en el código cargado';
  } else {
    const cppHits = scanCppPatterns(targetCode || '');
    action = 'Fuzzing conceptual local con cadenas extremas (10 KB, nulos, símbolos) sobre patrones C/C++';
    result =
      cppHits.length > 0
        ? `${cppHits.length} patrón(es) C/C++ sensible(s) encontrado(s) (revisar con AFL++ / -fsanitize=address)`
        : 'sin funciones C/C++ inseguras detectadas en el código cargado';
  }

  const event: ExerciseEvent = {
    id: `ev-${Date.now()}-${randomHex(2)}`,
    time,
    role: 'rojo',
    action,
    result,
  };

  return {
    ok: true,
    message: `Rojo registró prueba en ejercicio-rojo-azul.yml: ${result}`,
    workspace: {
      ...workspace,
      phase: 3,
      exerciseEvents: [...workspace.exerciseEvents, event],
    },
  };
}

export function runBlackThreatSimulation(
  workspace: RolesWorkspaceState,
  code: string,
  componentName: string,
): {workspace: RolesWorkspaceState; vectors: BlackExposureVector[]; message: string} {
  const safeCode = typeof code === 'string' ? code : '';
  const comp = (componentName || 'Mi proyecto').trim() || 'Mi proyecto';
  const report = analyzeProjectCode(safeCode, comp);
  const cppHits = scanCppPatterns(safeCode);
  const vectors: BlackExposureVector[] = [];
  let seq = 1;

  for (const f of report.findings) {
    vectors.push({
      id: `amenaza-${String(seq++).padStart(3, '0')}`,
      component: comp,
      severity: f.severity === 'red' ? 'alta' : 'media',
      line: f.line,
      surface: f.title,
      attackerInterest: f.whereBad,
      defenseHint: f.steps[0] || 'Revisar con Sombrero Gris y aprobar corrección con Blanco.',
    });
  }

  for (const c of cppHits) {
    vectors.push({
      id: `amenaza-${String(seq++).padStart(3, '0')}`,
      component: comp,
      severity: c.severity,
      line: c.line,
      surface: c.title,
      attackerInterest: 'Una entrada no controlada podría provocar inestabilidad o corrupción de memoria.',
      defenseHint: c.solution,
    });
  }

  const highCount = vectors.filter((v) => v.severity === 'alta').length;
  const time = nowTimeHm();
  const event: ExerciseEvent = {
    id: `ev-${Date.now()}-${randomHex(2)}`,
    time,
    role: 'negro_simulado',
    action: `Modelado defensivo de superficie expuesta sobre "${comp}" (sin exploits ni ataques reales)`,
    result:
      vectors.length > 0
        ? `${vectors.length} punto(s) expuesto(s) identificado(s) (${highCount} alto(s)) — alerta enviada a Azul y Gris`
        : 'sin puntos expuestos detectados en las reglas locales',
  };

  return {
    workspace: {
      ...workspace,
      blackExposures: vectors,
      pendingBlackAlert: vectors.length > 0,
      exerciseEvents: [...workspace.exerciseEvents, event],
    },
    vectors,
    message:
      vectors.length > 0
        ? `Simulación de Sombrero Negro: detectó ${vectors.length} superficie(s) expuesta(s) (${highCount} alta(s)) en "${comp}" y alertó a Azul y Gris.`
        : `Simulación de Sombrero Negro: no encontró puntos expuestos locales en "${comp}".`,
  };
}

export function escalateBlackToGrey(
  workspace: RolesWorkspaceState,
  code: string,
  componentName: string,
): {workspace: RolesWorkspaceState; addedCount: number; message: string} {
  const res = runGreyAnalysis(workspace, code, componentName);
  const time = nowTimeHm();
  const event: ExerciseEvent = {
    id: `ev-${Date.now()}-${randomHex(2)}`,
    time,
    role: 'gris',
    action: `Recibió alerta de Sombrero Negro (simulado) y registró ${res.addedCount} hallazgo(s) en hallazgos-gris.yml`,
    result: 'pendiente de revisión y aprobación HITL por Sombrero Blanco',
  };
  return {
    workspace: {
      ...res.workspace,
      exerciseEvents: [...res.workspace.exerciseEvents, event],
    },
    addedCount: res.addedCount,
    message: `Gris convirtió las alertas en ${res.addedCount} hallazgo(s) nuevo(s) dentro de hallazgos-gris.yml para revisión de Blanco.`,
  };
}

export function runBlueResponse(
  workspace: RolesWorkspaceState,
  actionType: BlueActionType,
): {ok: boolean; message: string; workspace: RolesWorkspaceState} {
  if (!workspace.exerciseActive && !workspace.pendingBlackAlert) {
    return {
      ok: false,
      message:
        'En espera: Equipo Azul responde cuando Blanco autoriza el ejercicio o cuando recibe una alerta de Sombrero Negro (simulado).',
      workspace,
    };
  }

  const time = nowTimeHm();
  const redCount = workspace.exerciseEvents.filter((e) => e.role === 'rojo').length;
  const blackCount = workspace.exerciseEvents.filter((e) => e.role === 'negro_simulado').length;
  let action = '';
  let result = '';
  let blueTempSessionInvalidated = workspace.blueTempSessionInvalidated;
  let blueTempBlockedPattern = workspace.blueTempBlockedPattern;
  let pendingBlackAlert = workspace.pendingBlackAlert;

  if (actionType === 'confirm_block') {
    pendingBlackAlert = false;
    action = `Revisó registros locales (${redCount} de Rojo, ${blackCount} de Negro simulado) y verificó controles`;
    result =
      redCount > 0 || blackCount > 0
        ? 'alertas atendidas y evidencia registrada sin modificar código permanente'
        : 'sin eventos previos; vigilancia activa';
  } else if (actionType === 'invalidate_session') {
    blueTempSessionInvalidated = true;
    pendingBlackAlert = false;
    action = 'Invalidó temporalmente la sesión sospechosa ante alerta detectada';
    result = 'medida temporal reversible aplicada durante la ventana del ejercicio';
  } else {
    blueTempBlockedPattern = 'patron-sospechoso-ejercicio';
    pendingBlackAlert = false;
    action = 'Activó bloqueo temporal de patrón de riesgo en el entorno de pruebas';
    result = 'mitigación temporal activa (no altera código fuente; se revierte al detener)';
  }

  const event: ExerciseEvent = {
    id: `ev-${Date.now()}-${randomHex(2)}`,
    time,
    role: 'azul',
    action,
    result,
  };

  return {
    ok: true,
    message: `Azul registró respuesta en ejercicio-rojo-azul.yml: ${result}`,
    workspace: {
      ...workspace,
      phase: workspace.exerciseActive ? 3 : workspace.phase,
      pendingBlackAlert,
      blueTempSessionInvalidated,
      blueTempBlockedPattern,
      exerciseEvents: [...workspace.exerciseEvents, event],
    },
  };
}

export function executeRoleOnLoadedFile(
  workspace: RolesWorkspaceState,
  roleId: ExecutableRoleId,
  code: string,
  componentName: string,
): {
  ok: boolean;
  workspace: RolesWorkspaceState;
  message: string;
  targetFile: SharedSecurityFileName;
} {
  const safeCode = typeof code === 'string' ? code : '';
  const comp = (componentName || 'Mi proyecto').trim() || 'Mi proyecto';

  if (roleId === 'black') {
    if (!safeCode.trim()) {
      return {
        ok: false,
        workspace,
        message: 'Carga o pega un archivo arriba para que Sombrero Negro simule qué superficies quedarían expuestas.',
        targetFile: 'ejercicio-rojo-azul.yml',
      };
    }
    const sim = runBlackThreatSimulation(workspace, safeCode, comp);
    return {
      ok: true,
      workspace: sim.workspace,
      message: sim.message,
      targetFile: 'ejercicio-rojo-azul.yml',
    };
  }

  if (roleId === 'grey') {
    if (!safeCode.trim()) {
      return {
        ok: false,
        workspace,
        message: 'Carga o pega un archivo arriba para que Sombrero Gris lo analice en HTML / JS / C++.',
        targetFile: 'hallazgos-gris.yml',
      };
    }
    const res = runGreyAnalysis(workspace, safeCode, comp);
    const event: ExerciseEvent = {
      id: `ev-${Date.now()}-${randomHex(2)}`,
      time: nowTimeHm(),
      role: 'gris',
      action: `Analizó "${comp}" localmente (${res.addedCount} hallazgo(s) nuevo(s))`,
      result: 'propuestas enviadas a hallazgos-gris.yml para revisión de Blanco',
    };
    return {
      ok: true,
      workspace: {
        ...res.workspace,
        exerciseEvents: [...res.workspace.exerciseEvents, event],
      },
      message: `Gris analizó "${comp}": ${res.addedCount} hallazgo(s) nuevo(s) en hallazgos-gris.yml (total ${res.totalFindings}).`,
      targetFile: 'hallazgos-gris.yml',
    };
  }

  if (roleId === 'white') {
    const report = analyzeProjectCode(safeCode, comp);
    const pendingGrey = workspace.greyFindings.filter((g) => g.status === 'pendiente_revision_blanco').length;
    const summaryMsg = safeCode.trim()
      ? `Blanco revisó el estado de "${comp}": semáforo ${report.light}, ${report.apiInventory.length} API(s), ${pendingGrey} hallazgo(s) de Gris pendiente(s)${workspace.pendingBlackAlert ? ' y alerta activa de Negro simulado' : ''}.`
      : `Blanco está listo (${pendingGrey} hallazgo(s) de Gris pendiente(s)). Carga un archivo o autoriza el ejercicio cuando quieras.`;
    const event: ExerciseEvent = {
      id: `ev-${Date.now()}-${randomHex(2)}`,
      time: nowTimeHm(),
      role: 'blanco',
      action: `Inspección de gobierno sobre "${comp}"`,
      result: `${pendingGrey} pendiente(s) de Gris · ejercicio ${workspace.exerciseActive ? 'activo' : 'en pausa'}`,
    };
    return {
      ok: true,
      workspace: {
        ...workspace,
        rules: {...workspace.rules, updatedAt: todayIso()},
        exerciseEvents: [...workspace.exerciseEvents, event],
      },
      message: summaryMsg,
      targetFile: 'reglas-de-enganche.md',
    };
  }

  if (roleId === 'red') {
    if (!workspace.exerciseActive) {
      return {
        ok: false,
        workspace,
        message:
          'Bloqueado por reglas de enganche: abre Sombrero Blanco y pulsa "Autorizar ejercicio" para que Equipo Rojo actúe sobre el archivo.',
        targetFile: 'reglas-de-enganche.md',
      };
    }
    const drill: RedDrillType = /\b(gets|strcpy|strcat|sprintf|scanf|malloc|memcpy)\b/.test(safeCode)
      ? 'cpp_fuzz'
      : /\b(innerHTML|outerHTML|document\.write|eval\s*\()\b/.test(safeCode)
        ? 'xss_injection'
        : 'captcha_brute';
    const res = runRedDrill(workspace, drill, safeCode);
    return {
      ok: res.ok,
      workspace: res.workspace,
      message: res.message,
      targetFile: 'ejercicio-rojo-azul.yml',
    };
  }

  // Blue
  const res = runBlueResponse(workspace, workspace.pendingBlackAlert ? 'temp_block_pattern' : 'confirm_block');
  return {
    ok: res.ok,
    workspace: res.workspace,
    message: res.message,
    targetFile: res.ok ? 'ejercicio-rojo-azul.yml' : 'reglas-de-enganche.md',
  };
}

export function draftGreyPostmortem(workspace: RolesWorkspaceState): RolesWorkspaceState {
  const pending = workspace.greyFindings.filter((g) => g.status === 'pendiente_revision_blanco').length;
  const approved = workspace.approvedChanges.length;
  const redEvents = workspace.exerciseEvents.filter((e) => e.role === 'rojo').length;
  const blueEvents = workspace.exerciseEvents.filter((e) => e.role === 'azul').length;
  const blackEvents = workspace.exerciseEvents.filter((e) => e.role === 'negro_simulado').length;
  const summary = `Resumen automático (Gris): ${workspace.greyFindings.length} hallazgo(s) registrados (${approved} aprobado(s) con HITL, ${pending} pendiente(s)). Eventos: ${blackEvents} simulación(es) de Negro, ${redEvents} prueba(s) de Rojo y ${blueEvents} respuesta(s) de Azul.`;
  return {
    ...workspace,
    phase: 4,
    postmortem: {
      ...workspace.postmortem,
      summary,
      draftedByGreyAt: todayIso(),
    },
  };
}

export function signWhitePostmortem(
  workspace: RolesWorkspaceState,
  decisions: string,
): RolesWorkspaceState {
  return {
    ...workspace,
    phase: 4,
    exerciseActive: false,
    blueTempSessionInvalidated: false,
    blueTempBlockedPattern: null,
    postmortem: {
      ...workspace.postmortem,
      permanentDecisions: decisions.trim() || 'Revisado y cerrado por Blanco sin cambios adicionales.',
      signedByWhiteAt: todayIso(),
    },
  };
}

export function buildReglasDeEngancheMd(ws: RolesWorkspaceState): string {
  return [
    '# Reglas de enganche (`reglas-de-enganche.md`)',
    '',
    `- **Autoridad (Blanco):** ${ws.rules.approverEmail}`,
    `- **Entorno permitido:** ${ws.rules.environment}`,
    `- **Alcance aprobado:** ${ws.rules.scope}`,
    `- **Ventana de tiempo:** ${ws.rules.timeWindow}`,
    `- **Estado del ejercicio:** ${ws.exerciseActive ? 'ACTIVO (autorizado por Blanco)' : 'EN PAUSA (solo Blanco puede activarlo)'}`,
    `- **Última actualización:** ${ws.rules.updatedAt}`,
    '',
    '## Prohibiciones',
    `- ${ws.rules.prohibited}`,
    '',
    '## Autoridad de parada (kill switch)',
    `- ${ws.rules.killSwitchAuthority}`,
    '',
    '## Principios mínimos',
    '- Todo ejercicio ocurre en entorno de pruebas aislado, nunca en producción ni con datos reales.',
    '- Rojo y Azul no modifican código de forma permanente.',
    '- Todo cambio aprobado exige frase HITL de un solo uso y evidencia verificable.',
    '',
  ].join('\n');
}

export function buildHallazgosGrisYml(ws: RolesWorkspaceState): string {
  if (ws.greyFindings.length === 0) {
    return '# Sin hallazgos registrados aún por Sombrero Gris.\n[]\n';
  }
  return ws.greyFindings
    .map((g) =>
      [
        `- id: ${g.id}`,
        `  fecha: ${g.date}`,
        `  componente: "${escapeYaml(g.component)}"`,
        `  lenguaje: "${g.language}"`,
        `  descripcion: "${escapeYaml(g.description)}"`,
        `  severidad: ${g.severity}`,
        ...(g.line ? [`  linea: ${g.line}`] : []),
        `  reproducido_en: ${g.reproducedIn}`,
        `  propuesta_solucion: "${escapeYaml(g.proposedSolution)}"`,
        `  estado: ${g.status}`,
      ].join('\n'),
    )
    .join('\n\n') + '\n';
}

export function buildCambiosAprobadosYml(ws: RolesWorkspaceState): string {
  if (ws.approvedChanges.length === 0) {
    return '# Sin cambios aprobados aún por Sombrero Blanco (requiere frase HITL de un solo uso).\n[]\n';
  }
  return ws.approvedChanges
    .map((c) =>
      [
        `- id: ${c.id}`,
        `  aprobado_por: "${escapeYaml(c.approvedBy)}"`,
        `  frase_hitl: "${escapeYaml(c.hitlPhrase)}"`,
        `  fecha_aprobacion: ${c.approvedAt}`,
        `  evidencia: "${escapeYaml(c.evidence)}"`,
      ].join('\n'),
    )
    .join('\n\n') + '\n';
}

export function buildEjercicioRojoAzulYml(ws: RolesWorkspaceState): string {
  const header = [
    `ejercicio: ${ws.exerciseDate}`,
    `alcance: "${escapeYaml(ws.rules.scope)}"`,
    `estado: ${ws.exerciseActive ? 'activo' : 'en_pausa'}`,
    ws.exerciseEvents.length === 0 ? 'eventos: []' : 'eventos:',
  ];
  const body = ws.exerciseEvents.map((ev) =>
    [
      `  - hora: "${ev.time}"`,
      `    rol: ${ev.role}`,
      `    accion: "${escapeYaml(ev.action)}"`,
      `    resultado: "${escapeYaml(ev.result)}"`,
    ].join('\n'),
  );
  return [...header, ...body, ''].join('\n');
}

export function buildPostmortemMd(ws: RolesWorkspaceState): string {
  return [
    '# Postmortem de Seguridad (`postmortem.md`)',
    '',
    `- **Fase actual:** ${CYCLE_PHASES[ws.phase].label}`,
    `- **Borrador por Gris:** ${ws.postmortem.draftedByGreyAt ?? 'pendiente'}`,
    `- **Firmado por Blanco:** ${ws.postmortem.signedByWhiteAt ?? 'pendiente'}`,
    '',
    '## Resumen (Gris)',
    ws.postmortem.summary || 'Aún sin borrador. Gris puede generarlo al terminar el ejercicio.',
    '',
    '## Decisiones permanentes (Blanco)',
    ws.postmortem.permanentDecisions || 'Pendiente de firma y revisión por Sombrero Blanco.',
    '',
  ].join('\n');
}

export function buildSharedFileContent(
  ws: RolesWorkspaceState,
  fileName: SharedSecurityFileName,
): string {
  switch (fileName) {
    case 'reglas-de-enganche.md':
      return buildReglasDeEngancheMd(ws);
    case 'hallazgos-gris.yml':
      return buildHallazgosGrisYml(ws);
    case 'cambios-aprobados.yml':
      return buildCambiosAprobadosYml(ws);
    case 'ejercicio-rojo-azul.yml':
      return buildEjercicioRojoAzulYml(ws);
    case 'postmortem.md':
      return buildPostmortemMd(ws);
  }
}
