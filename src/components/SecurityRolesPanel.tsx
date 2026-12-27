import React, {useMemo, useState} from 'react';
import {
  Check,
  CheckCircle2,
  Copy,
  Download,
  FileCode2,
  Lock,
  PauseCircle,
  PlayCircle,
  RotateCcw,
  SearchCode,
  Shield,
  ShieldAlert,
  ShieldCheck,
  Swords,
} from 'lucide-react';
import {copyToClipboard} from '../lib/clipboard';
import {SECURITY_ROLES} from '../lib/securityDoctor';
import {
  approveGreyFindingWithHitl,
  buildSharedFileContent,
  createDefaultRolesWorkspace,
  CYCLE_PHASES,
  dismissGreyFinding,
  draftGreyPostmortem,
  escalateBlackToGrey,
  executeRoleOnLoadedFile,
  generateHitlPhrase,
  GREY_LANGUAGE_TOOLS,
  loadRolesWorkspace,
  ROLE_FRAMEWORKS,
  runBlackThreatSimulation,
  runBlueResponse,
  runGreyAnalysis,
  runRedDrill,
  saveRolesWorkspace,
  signWhitePostmortem,
  type BlueActionType,
  type CyclePhase,
  type ExecutableRoleId,
  type ExerciseEvent,
  type RedDrillType,
  type RolesWorkspaceState,
  type SharedSecurityFileName,
} from '../lib/securityRoles';

interface SecurityRolesPanelProps {
  currentCode: string;
  projectName: string;
}

const ALL_ROLES: ReadonlyArray<ExecutableRoleId> = ['white', 'grey', 'black', 'red', 'blue'];

const SHARED_FILES: ReadonlyArray<{name: SharedSecurityFileName; owner: string}> = [
  {name: 'reglas-de-enganche.md', owner: 'Blanco'},
  {name: 'hallazgos-gris.yml', owner: 'Gris'},
  {name: 'cambios-aprobados.yml', owner: 'Blanco'},
  {name: 'ejercicio-rojo-azul.yml', owner: 'Todos los roles'},
  {name: 'postmortem.md', owner: 'Gris + Blanco'},
];

const ROLE_ICON: Record<
  ExecutableRoleId,
  React.ComponentType<{className?: string; style?: React.CSSProperties}>
> = {
  white: ShieldCheck,
  grey: SearchCode,
  black: ShieldAlert,
  red: Swords,
  blue: Shield,
};

const EVENT_ROLE_LABEL: Record<ExerciseEvent['role'], string> = {
  blanco: 'Blanco',
  gris: 'Gris',
  negro_simulado: 'Negro (sim.)',
  rojo: 'Rojo',
  azul: 'Azul',
};

function downloadTextFile(filename: string, content: string): void {
  const blob = new Blob([content], {type: 'text/plain;charset=utf-8'});
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  window.setTimeout(() => URL.revokeObjectURL(url), 500);
}

export const SecurityRolesPanel: React.FC<SecurityRolesPanelProps> = ({
  currentCode,
  projectName,
}) => {
  const [workspace, setWorkspace] = useState<RolesWorkspaceState>(() => loadRolesWorkspace());
  const [activeRole, setActiveRole] = useState<ExecutableRoleId>('white');
  const [activeFile, setActiveFile] = useState<SharedSecurityFileName>('reglas-de-enganche.md');
  const [statusNotice, setStatusNotice] = useState<{type: 'ok' | 'error'; text: string} | null>(
    null,
  );
  const [copiedFile, setCopiedFile] = useState(false);

  const [hitlDrafts, setHitlDrafts] = useState<
    Record<string, {expected: string; typed: string; evidence: string}>
  >({});
  const [postmortemDecision, setPostmortemDecision] = useState(
    () => workspace.postmortem.permanentDecisions,
  );

  const commit = (next: RolesWorkspaceState) => {
    setWorkspace(next);
    saveRolesWorkspace(next);
  };

  const notify = (type: 'ok' | 'error', text: string) => {
    setStatusNotice({type, text});
  };

  const pendingGreyFindings = useMemo(
    () => workspace.greyFindings.filter((f) => f.status === 'pendiente_revision_blanco'),
    [workspace.greyFindings],
  );

  const recentEvents = useMemo(
    () => workspace.exerciseEvents.slice(-6).reverse(),
    [workspace.exerciseEvents],
  );

  const sharedFileContent = useMemo(
    () => buildSharedFileContent(workspace, activeFile),
    [workspace, activeFile],
  );

  const blueUnlocked = workspace.exerciseActive || workspace.pendingBlackAlert;

  // Clicking any hat selects it AND immediately runs its role action on the loaded file.
  const handleSelectAndExecuteRole = (roleId: ExecutableRoleId) => {
    setActiveRole(roleId);
    const res = executeRoleOnLoadedFile(
      workspace,
      roleId,
      currentCode,
      projectName || 'Mi proyecto',
    );
    commit(res.workspace);
    setActiveFile(res.targetFile);
    notify(res.ok ? 'ok' : 'error', res.message);
  };

  const updateRule = (field: keyof RolesWorkspaceState['rules'], value: string) => {
    commit({
      ...workspace,
      rules: {
        ...workspace.rules,
        [field]: value,
        updatedAt: new Date().toISOString().slice(0, 10),
      },
    });
  };

  const handleToggleExercise = () => {
    const nextActive = !workspace.exerciseActive;
    commit({
      ...workspace,
      exerciseActive: nextActive,
      phase: nextActive ? 3 : workspace.phase,
      exerciseDate: nextActive ? new Date().toISOString().slice(0, 10) : workspace.exerciseDate,
      blueTempSessionInvalidated: nextActive ? workspace.blueTempSessionInvalidated : false,
      blueTempBlockedPattern: nextActive ? workspace.blueTempBlockedPattern : null,
    });
    notify(
      'ok',
      nextActive
        ? 'Blanco autorizó el ejercicio Rojo vs Azul. Ahora ambos equipos pueden ejecutar dentro del alcance.'
        : 'Kill switch activado por Blanco: ejercicio detenido y medidas temporales revertidas.',
    );
    setActiveFile('reglas-de-enganche.md');
  };

  const handleRunGrey = () => {
    if (!currentCode.trim()) {
      notify(
        'error',
        'No hay código cargado arriba. Pega código o sube un archivo / .zip antes de ejecutar a Sombrero Gris.',
      );
      return;
    }
    const res = runGreyAnalysis(workspace, currentCode, projectName || 'Mi proyecto');
    commit(res.workspace);
    setActiveFile('hallazgos-gris.yml');
    notify(
      'ok',
      `Gris analizó "${projectName || 'Mi proyecto'}" localmente (HTML / JS / C++): ${res.addedCount} hallazgo(s) nuevo(s) escritos en hallazgos-gris.yml (${res.totalFindings} en total). Ningún código fue modificado.`,
    );
  };

  const handleRunBlack = () => {
    if (!currentCode.trim()) {
      notify(
        'error',
        'No hay código cargado arriba. Pega código o sube un archivo / .zip para que Sombrero Negro simule puntos expuestos.',
      );
      return;
    }
    const res = runBlackThreatSimulation(workspace, currentCode, projectName || 'Mi proyecto');
    commit(res.workspace);
    setActiveFile('ejercicio-rojo-azul.yml');
    notify('ok', res.message);
  };

  const handleEscalateBlackToGrey = () => {
    if (!currentCode.trim()) {
      notify('error', 'Carga un archivo arriba antes de escalar hallazgos a Sombrero Gris.');
      return;
    }
    const res = escalateBlackToGrey(workspace, currentCode, projectName || 'Mi proyecto');
    commit(res.workspace);
    setActiveRole('grey');
    setActiveFile('hallazgos-gris.yml');
    notify('ok', res.message);
  };

  const handleAlertBlueFromBlack = () => {
    const nextRes = runBlueResponse(workspace, 'temp_block_pattern');
    setActiveRole('blue');
    if (!nextRes.ok) {
      notify('error', nextRes.message);
      return;
    }
    commit(nextRes.workspace);
    setActiveFile('ejercicio-rojo-azul.yml');
    notify('ok', nextRes.message);
  };

  const handleGeneratePhrase = (findingId: string) => {
    const phrase = generateHitlPhrase(findingId);
    setHitlDrafts((prev) => ({
      ...prev,
      [findingId]: {
        expected: phrase,
        typed: prev[findingId]?.typed ?? '',
        evidence: prev[findingId]?.evidence ?? '',
      },
    }));
    notify(
      'ok',
      `Frase HITL de un solo uso generada para ${findingId}. Escríbela exactamente y agrega evidencia para aprobar.`,
    );
  };

  const handleApproveFinding = (findingId: string) => {
    const draft = hitlDrafts[findingId];
    if (!draft?.expected) {
      notify('error', 'Primero genera la frase HITL de un solo uso para este hallazgo.');
      return;
    }
    const res = approveGreyFindingWithHitl(
      workspace,
      findingId,
      draft.typed,
      draft.expected,
      draft.evidence,
    );
    if (!res.ok) {
      notify('error', res.message);
      return;
    }
    commit(res.workspace);
    setActiveFile('cambios-aprobados.yml');
    setHitlDrafts((prev) => {
      const next = {...prev};
      delete next[findingId];
      return next;
    });
    notify('ok', res.message);
  };

  const handleDismissFinding = (findingId: string) => {
    commit(dismissGreyFinding(workspace, findingId));
    setActiveFile('hallazgos-gris.yml');
    notify('ok', `Blanco marcó ${findingId} como descartado en hallazgos-gris.yml.`);
  };

  const handleRunRed = (drill: RedDrillType) => {
    const res = runRedDrill(workspace, drill, currentCode);
    if (!res.ok) {
      notify('error', res.message);
      return;
    }
    commit(res.workspace);
    setActiveFile('ejercicio-rojo-azul.yml');
    notify('ok', res.message);
  };

  const handleRunBlue = (action: BlueActionType) => {
    const res = runBlueResponse(workspace, action);
    if (!res.ok) {
      notify('error', res.message);
      return;
    }
    commit(res.workspace);
    setActiveFile('ejercicio-rojo-azul.yml');
    notify('ok', res.message);
  };

  const handleDraftPostmortem = () => {
    commit(draftGreyPostmortem(workspace));
    setActiveFile('postmortem.md');
    notify('ok', 'Gris generó el borrador de postmortem.md. Queda pendiente de firma de Blanco.');
  };

  const handleSignPostmortem = () => {
    commit(signWhitePostmortem(workspace, postmortemDecision));
    setActiveFile('postmortem.md');
    notify('ok', 'Blanco firmó postmortem.md, cerró el ejercicio y revirtió medidas temporales.');
  };

  const handleResetWorkspace = () => {
    const fresh = createDefaultRolesWorkspace();
    commit(fresh);
    setHitlDrafts({});
    setPostmortemDecision('');
    setActiveFile('reglas-de-enganche.md');
    notify('ok', 'Se reiniciaron los 5 archivos compartidos locales en /seguridad.');
  };

  const handleCopyFile = async () => {
    const ok = await copyToClipboard(sharedFileContent);
    if (ok) {
      setCopiedFile(true);
      window.setTimeout(() => setCopiedFile(false), 1800);
    }
  };

  const activeFramework = ROLE_FRAMEWORKS[activeRole];
  const ActiveIcon = ROLE_ICON[activeRole];

  return (
    <section aria-label="Marco ejecutable de sombreros y equipos de seguridad" className="mt-6">
      <div className="calm-surface rounded-3xl p-5 sm:p-6">
        {/* Header */}
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <h2 className="text-base font-bold sm:text-lg" style={{color: 'var(--text-primary)'}}>
              Sombreros y equipos: Blanco, Gris, Negro, Rojo y Azul (ejecutables sin API)
            </h2>
            <p className="mt-1 max-w-2xl text-sm leading-relaxed" style={{color: 'var(--text-secondary)'}}>
              Al tocar cualquier sombrero se ejecuta enseguida sobre el archivo cargado arriba y se
              coordina con los demás usando los 5 archivos locales de{' '}
              <span className="font-code">/seguridad</span>. <strong>Sombrero Negro</strong> actúa
              en modo <strong>simulación defensiva</strong> (sin exploits ni ataques reales).
            </p>
          </div>
          <div className="flex items-center gap-2">
            <span
              className="rounded-lg px-3 py-1.5 text-xs font-semibold"
              style={{
                backgroundColor: workspace.exerciseActive
                  ? 'var(--warning-bg)'
                  : workspace.pendingBlackAlert
                    ? 'var(--danger-bg)'
                    : 'var(--bg-subtle)',
                color: workspace.exerciseActive
                  ? 'var(--warning-text)'
                  : workspace.pendingBlackAlert
                    ? 'var(--danger-text)'
                    : 'var(--text-secondary)',
              }}
            >
              {workspace.exerciseActive
                ? 'Ejercicio activo'
                : workspace.pendingBlackAlert
                  ? 'Alerta para Azul'
                  : 'Ejercicio en pausa'}
            </span>
            <button
              type="button"
              onClick={handleResetWorkspace}
              className="flex min-h-[38px] items-center gap-1.5 rounded-xl border px-3 text-xs font-medium whitespace-nowrap"
              style={{
                backgroundColor: 'var(--bg-canvas)',
                borderColor: 'var(--border-hairline)',
                color: 'var(--text-muted)',
              }}
              aria-label="Reiniciar ciclo y archivos de roles"
            >
              <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
              Reiniciar
            </button>
          </div>
        </div>

        {/* 5-Phase Cycle */}
        <div
          role="group"
          aria-label="Ciclo de trabajo de 5 fases"
          className="mt-4 grid grid-cols-2 gap-2 sm:grid-cols-5"
        >
          {CYCLE_PHASES.map((p) => {
            const active = workspace.phase === p.id;
            return (
              <button
                key={p.id}
                type="button"
                aria-pressed={active}
                onClick={() => commit({...workspace, phase: p.id as CyclePhase})}
                className="min-h-[44px] rounded-xl border px-2.5 py-2 text-left transition-colors"
                style={{
                  backgroundColor: active ? 'var(--bg-subtle)' : 'var(--bg-canvas)',
                  borderColor: active ? 'var(--accent)' : 'var(--border-hairline)',
                }}
              >
                <p
                  className="text-xs font-bold leading-tight"
                  style={{color: active ? 'var(--accent-text)' : 'var(--text-primary)'}}
                >
                  {p.label}
                </p>
                <p className="mt-0.5 text-[11px]" style={{color: 'var(--text-muted)'}}>
                  {p.owner}
                </p>
              </button>
            );
          })}
        </div>

        {/* All 5 Hats clickable (keeps every description + click-to-run on loaded file) */}
        <div className="mt-5 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-5">
          {ALL_ROLES.map((roleId) => {
            const desc = SECURITY_ROLES.find((r) => r.id === roleId);
            const fw = ROLE_FRAMEWORKS[roleId];
            const Icon = ROLE_ICON[roleId];
            const selected = activeRole === roleId;
            const isBlack = roleId === 'black';
            return (
              <button
                key={roleId}
                type="button"
                aria-pressed={selected}
                onClick={() => handleSelectAndExecuteRole(roleId)}
                className="flex flex-col rounded-2xl border p-3.5 text-left transition-colors"
                style={{
                  backgroundColor: selected ? 'var(--bg-subtle)' : 'var(--bg-canvas)',
                  borderColor: selected
                    ? isBlack
                      ? 'var(--danger-text)'
                      : 'var(--accent)'
                    : 'var(--border-hairline)',
                }}
              >
                <div className="flex items-center justify-between gap-1">
                  <span
                    className="flex items-center gap-1.5 text-xs font-bold sm:text-sm"
                    style={{color: 'var(--text-primary)'}}
                  >
                    <Icon
                      className="h-4 w-4 shrink-0"
                      style={{color: isBlack ? 'var(--danger-text)' : 'var(--accent-text)'}}
                      aria-hidden="true"
                    />
                    {fw.name}
                  </span>
                </div>
                <p
                  className="mt-1 text-[11px] font-semibold"
                  style={{color: isBlack ? 'var(--danger-text)' : 'var(--accent-text)'}}
                >
                  {isBlack ? 'Simulación defensiva' : desc?.shortTag ?? fw.functionLabel}
                </p>
                <p className="mt-1.5 flex-1 text-xs leading-relaxed" style={{color: 'var(--text-secondary)'}}>
                  {desc?.explanation}
                </p>
                <span
                  className="mt-2.5 text-[11px] font-bold"
                  style={{
                    color: selected
                      ? isBlack
                        ? 'var(--danger-text)'
                        : 'var(--accent-text)'
                      : 'var(--text-muted)',
                  }}
                >
                  {selected ? 'Activo · clic para re-ejecutar' : 'Clic para ejecutar'}
                </span>
              </button>
            );
          })}
        </div>

        {/* Status banner */}
        {statusNotice && (
          <p
            role="status"
            aria-live="polite"
            className="mt-4 rounded-xl px-4 py-2.5 text-xs font-medium leading-relaxed sm:text-sm"
            style={{
              backgroundColor: statusNotice.type === 'ok' ? 'var(--success-bg)' : 'var(--danger-bg)',
              color: statusNotice.type === 'ok' ? 'var(--success-text)' : 'var(--danger-text)',
            }}
          >
            {statusNotice.text}
          </p>
        )}

        {/* Active Role Execution Panel */}
        <div
          className="mt-4 rounded-2xl border p-4 sm:p-5"
          style={{
            backgroundColor: 'var(--bg-canvas)',
            borderColor: 'var(--border-hairline)',
          }}
        >
          <div
            className="flex flex-wrap items-start justify-between gap-3 border-b pb-3"
            style={{borderColor: 'var(--border-hairline)'}}
          >
            <div>
              <h3 className="flex items-center gap-2 text-base font-bold" style={{color: 'var(--text-primary)'}}>
                <ActiveIcon
                  className="h-5 w-5 shrink-0"
                  style={{color: activeRole === 'black' ? 'var(--danger-text)' : 'var(--accent-text)'}}
                  aria-hidden="true"
                />
                {activeFramework.name} — {activeFramework.functionLabel}
              </h3>
              <p className="mt-1 text-xs" style={{color: 'var(--text-muted)'}}>
                Lee: <span className="font-code">{activeFramework.readsFiles.join(', ')}</span> · Escribe:{' '}
                <span className="font-code">{activeFramework.writesFiles.join(', ')}</span>
              </p>
            </div>
            <span
              className="font-code text-xs font-semibold"
              style={{color: activeRole === 'black' ? 'var(--danger-text)' : 'var(--accent-text)'}}
            >
              {activeFramework.tier}
            </span>
          </div>

          {/* WHITE */}
          {activeRole === 'white' && (
            <div className="mt-4 space-y-5">
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div>
                  <label htmlFor="role-white-email" className="block text-xs font-semibold" style={{color: 'var(--text-primary)'}}>
                    Correo de autoridad (Blanco)
                  </label>
                  <input
                    id="role-white-email"
                    type="text"
                    value={workspace.rules.approverEmail}
                    onChange={(e) => updateRule('approverEmail', e.target.value)}
                    className="mt-1 min-h-[42px] w-full rounded-xl border px-3 text-sm"
                    style={{
                      backgroundColor: 'var(--bg-code)',
                      borderColor: 'var(--border-hairline)',
                      color: 'var(--text-primary)',
                    }}
                  />
                </div>
                <div>
                  <label htmlFor="role-white-env" className="block text-xs font-semibold" style={{color: 'var(--text-primary)'}}>
                    Entorno permitido (aislado)
                  </label>
                  <input
                    id="role-white-env"
                    type="text"
                    value={workspace.rules.environment}
                    onChange={(e) => updateRule('environment', e.target.value)}
                    className="mt-1 min-h-[42px] w-full rounded-xl border px-3 text-sm"
                    style={{
                      backgroundColor: 'var(--bg-code)',
                      borderColor: 'var(--border-hairline)',
                      color: 'var(--text-primary)',
                    }}
                  />
                </div>
                <div className="sm:col-span-2">
                  <label htmlFor="role-white-scope" className="block text-xs font-semibold" style={{color: 'var(--text-primary)'}}>
                    Alcance del ejercicio (`reglas-de-enganche.md`)
                  </label>
                  <input
                    id="role-white-scope"
                    type="text"
                    value={workspace.rules.scope}
                    onChange={(e) => updateRule('scope', e.target.value)}
                    className="mt-1 min-h-[42px] w-full rounded-xl border px-3 text-sm"
                    style={{
                      backgroundColor: 'var(--bg-code)',
                      borderColor: 'var(--border-hairline)',
                      color: 'var(--text-primary)',
                    }}
                  />
                </div>
              </div>

              <div
                className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border p-4"
                style={{
                  backgroundColor: workspace.exerciseActive ? 'var(--warning-bg)' : 'var(--bg-surface)',
                  borderColor: 'var(--border-hairline)',
                }}
              >
                <div className="text-xs leading-relaxed sm:text-sm">
                  <p className="font-bold" style={{color: workspace.exerciseActive ? 'var(--warning-text)' : 'var(--text-primary)'}}>
                    Ventana de ejercicio Rojo vs Azul
                  </p>
                  <p style={{color: workspace.exerciseActive ? 'var(--warning-text)' : 'var(--text-secondary)'}}>
                    {workspace.exerciseActive
                      ? 'Autorizada. Puedes detenerla al instante con el kill switch.'
                      : 'En pausa. Rojo no ejecuta hasta que Blanco autorice.'}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={handleToggleExercise}
                  className="flex min-h-[44px] items-center gap-2 rounded-xl px-4 text-sm font-bold text-white whitespace-nowrap"
                  style={{
                    backgroundColor: workspace.exerciseActive ? 'var(--danger-text)' : 'var(--accent)',
                  }}
                >
                  {workspace.exerciseActive ? (
                    <>
                      <PauseCircle className="h-4 w-4 shrink-0" aria-hidden="true" />
                      Detener ejercicio
                    </>
                  ) : (
                    <>
                      <PlayCircle className="h-4 w-4 shrink-0" aria-hidden="true" />
                      Autorizar ejercicio
                    </>
                  )}
                </button>
              </div>

              <div>
                <h4 className="text-sm font-bold" style={{color: 'var(--text-primary)'}}>
                  Triage de hallazgos de Gris ({pendingGreyFindings.length} pendiente(s))
                </h4>
                {pendingGreyFindings.length === 0 ? (
                  <p className="mt-1 text-xs" style={{color: 'var(--text-muted)'}}>
                    No hay hallazgos pendientes. Haz clic en <strong>Sombrero Gris</strong> para analizar
                    el archivo cargado y llenar `hallazgos-gris.yml`.
                  </p>
                ) : (
                  <div className="mt-3 space-y-3">
                    {pendingGreyFindings.slice(0, 6).map((item) => {
                      const draft = hitlDrafts[item.id] ?? {expected: '', typed: '', evidence: ''};
                      return (
                        <div
                          key={item.id}
                          className="rounded-xl border p-3.5 text-xs"
                          style={{
                            backgroundColor: 'var(--bg-surface)',
                            borderColor: 'var(--border-hairline)',
                          }}
                        >
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <span className="font-code font-bold" style={{color: 'var(--accent-text)'}}>
                              {item.id} · {item.language} · severidad {item.severity}
                            </span>
                            <button
                              type="button"
                              onClick={() => handleDismissFinding(item.id)}
                              className="min-h-[32px] rounded-lg px-2 text-xs font-medium"
                              style={{color: 'var(--text-muted)'}}
                            >
                              Descartar
                            </button>
                          </div>
                          <p className="mt-1 font-semibold" style={{color: 'var(--text-primary)'}}>
                            {item.description}
                          </p>
                          <p className="mt-0.5" style={{color: 'var(--text-secondary)'}}>
                            Propuesta de Gris: {item.proposedSolution}
                          </p>

                          <div className="mt-3 flex flex-wrap items-center gap-2">
                            <button
                              type="button"
                              onClick={() => handleGeneratePhrase(item.id)}
                              className="min-h-[38px] rounded-lg border px-3 text-xs font-semibold"
                              style={{
                                backgroundColor: 'var(--bg-canvas)',
                                borderColor: 'var(--border-strong)',
                                color: 'var(--accent-text)',
                              }}
                            >
                              Generar frase HITL
                            </button>
                            {draft.expected && (
                              <span
                                className="font-code select-all rounded-lg px-2.5 py-1.5 text-xs font-bold"
                                style={{
                                  backgroundColor: 'var(--bg-code)',
                                  color: 'var(--text-primary)',
                                }}
                              >
                                {draft.expected}
                              </span>
                            )}
                          </div>

                          {draft.expected && (
                            <div className="mt-2.5 grid grid-cols-1 gap-2 sm:grid-cols-2">
                              <input
                                type="text"
                                placeholder="Escribe la frase HITL exacta"
                                value={draft.typed}
                                onChange={(e) =>
                                  setHitlDrafts((prev) => ({
                                    ...prev,
                                    [item.id]: {...draft, typed: e.target.value},
                                  }))
                                }
                                className="font-code min-h-[38px] rounded-lg border px-3 text-xs"
                                style={{
                                  backgroundColor: 'var(--bg-code)',
                                  borderColor: 'var(--border-hairline)',
                                  color: 'var(--text-primary)',
                                }}
                              />
                              <input
                                type="text"
                                placeholder="Evidencia (ej: test unitario aprobado)"
                                value={draft.evidence}
                                onChange={(e) =>
                                  setHitlDrafts((prev) => ({
                                    ...prev,
                                    [item.id]: {...draft, evidence: e.target.value},
                                  }))
                                }
                                className="min-h-[38px] rounded-lg border px-3 text-xs"
                                style={{
                                  backgroundColor: 'var(--bg-code)',
                                  borderColor: 'var(--border-hairline)',
                                  color: 'var(--text-primary)',
                                }}
                              />
                              <button
                                type="button"
                                onClick={() => handleApproveFinding(item.id)}
                                className="min-h-[40px] rounded-lg px-4 text-xs font-bold text-white sm:col-span-2"
                                style={{backgroundColor: 'var(--accent)'}}
                              >
                                Aprobar cambio con HITL (un solo uso)
                              </button>
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>

              <div className="border-t pt-4" style={{borderColor: 'var(--border-hairline)'}}>
                <label htmlFor="role-white-postmortem" className="block text-xs font-semibold" style={{color: 'var(--text-primary)'}}>
                  Decisión final de Blanco para `postmortem.md` (Fase 4)
                </label>
                <div className="mt-2 flex flex-col gap-2 sm:flex-row">
                  <input
                    id="role-white-postmortem"
                    type="text"
                    value={postmortemDecision}
                    onChange={(e) => setPostmortemDecision(e.target.value)}
                    placeholder="Qué controles quedan permanentes después del ejercicio"
                    className="min-h-[42px] flex-1 rounded-xl border px-3 text-sm"
                    style={{
                      backgroundColor: 'var(--bg-code)',
                      borderColor: 'var(--border-hairline)',
                      color: 'var(--text-primary)',
                    }}
                  />
                  <button
                    type="button"
                    onClick={handleSignPostmortem}
                    className="flex min-h-[42px] items-center justify-center gap-1.5 rounded-xl border px-4 text-xs font-bold whitespace-nowrap"
                    style={{
                      backgroundColor: 'var(--bg-surface)',
                      borderColor: 'var(--border-strong)',
                      color: 'var(--accent-text)',
                    }}
                  >
                    <CheckCircle2 className="h-4 w-4 shrink-0" aria-hidden="true" />
                    Firmar postmortem
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* GREY */}
          {activeRole === 'grey' && (
            <div className="mt-4 space-y-4">
              <div className="flex flex-wrap items-center gap-2.5">
                <button
                  type="button"
                  onClick={handleRunGrey}
                  className="flex min-h-[44px] items-center gap-2 rounded-xl px-5 text-sm font-bold text-white whitespace-nowrap"
                  style={{backgroundColor: 'var(--accent)'}}
                >
                  <SearchCode className="h-4 w-4 shrink-0" aria-hidden="true" />
                  Ejecutar análisis Gris (HTML / JS / C++)
                </button>
                <button
                  type="button"
                  onClick={handleDraftPostmortem}
                  className="flex min-h-[44px] items-center gap-2 rounded-xl border px-4 text-sm font-semibold whitespace-nowrap"
                  style={{
                    backgroundColor: 'var(--bg-surface)',
                    borderColor: 'var(--border-hairline)',
                    color: 'var(--text-primary)',
                  }}
                >
                  Redactar borrador de postmortem
                </button>
              </div>
              <p className="text-xs leading-relaxed" style={{color: 'var(--text-secondary)'}}>
                Analiza el código cargado arriba sin enviarlo a internet y registra propuestas en{' '}
                <span className="font-code">hallazgos-gris.yml</span>. <strong>No modifica el código por su cuenta</strong>:
                Blanco decide qué se aprueba.
              </p>

              <div className="overflow-x-auto rounded-xl border" style={{borderColor: 'var(--border-hairline)'}}>
                <table className="w-full min-w-[460px] text-left text-xs">
                  <thead style={{backgroundColor: 'var(--bg-subtle)', color: 'var(--text-primary)'}}>
                    <tr>
                      <th className="px-3 py-2 font-bold">Lenguaje</th>
                      <th className="px-3 py-2 font-bold">Qué revisa</th>
                      <th className="px-3 py-2 font-bold">Herramientas locales sugeridas</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y" style={{borderColor: 'var(--border-hairline)'}}>
                    {GREY_LANGUAGE_TOOLS.map((row) => (
                      <tr key={row.language} style={{backgroundColor: 'var(--bg-surface)'}}>
                        <td className="px-3 py-2 font-bold" style={{color: 'var(--accent-text)'}}>
                          {row.language}
                        </td>
                        <td className="px-3 py-2" style={{color: 'var(--text-secondary)'}}>
                          {row.checks}
                        </td>
                        <td className="font-code px-3 py-2 text-[11px]" style={{color: 'var(--text-muted)'}}>
                          {row.localTools}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              <p className="text-xs" style={{color: 'var(--text-muted)'}}>
                Hallazgos totales en <span className="font-code">hallazgos-gris.yml</span>:{' '}
                <strong>{workspace.greyFindings.length}</strong> ({pendingGreyFindings.length} pendientes de revisión de
                Blanco, {workspace.approvedChanges.length} aprobados con HITL).
              </p>
            </div>
          )}

          {/* BLACK (Defensive Threat Modeling Simulation) */}
          {activeRole === 'black' && (
            <div className="mt-4 space-y-4">
              <div
                className="rounded-xl px-4 py-3 text-xs leading-relaxed"
                style={{backgroundColor: 'var(--danger-bg)', color: 'var(--danger-text)'}}
              >
                <strong>Modo seguro (simulación defensiva):</strong> Sombrero Negro solo modela qué puntos
                expuestos del archivo cargado llamaría la atención de un atacante sin permiso.{' '}
                <strong>No ejecuta ataques reales, no genera exploits ni malware y no sale de tu navegador.</strong>
              </div>

              <div className="flex flex-wrap items-center gap-2.5">
                <button
                  type="button"
                  onClick={handleRunBlack}
                  className="flex min-h-[44px] items-center gap-2 rounded-xl px-5 text-sm font-bold text-white whitespace-nowrap"
                  style={{backgroundColor: 'var(--danger-text)'}}
                >
                  <ShieldAlert className="h-4 w-4 shrink-0" aria-hidden="true" />
                  Simular superficies expuestas
                </button>
                <button
                  type="button"
                  onClick={handleEscalateBlackToGrey}
                  className="min-h-[44px] rounded-xl border px-4 text-xs font-bold whitespace-nowrap"
                  style={{
                    backgroundColor: 'var(--bg-surface)',
                    borderColor: 'var(--border-hairline)',
                    color: 'var(--text-primary)',
                  }}
                >
                  Enviar alertas a Sombrero Gris
                </button>
                <button
                  type="button"
                  onClick={handleAlertBlueFromBlack}
                  disabled={!workspace.pendingBlackAlert && !workspace.exerciseActive}
                  className="min-h-[44px] rounded-xl border px-4 text-xs font-bold whitespace-nowrap disabled:cursor-not-allowed disabled:opacity-50"
                  style={{
                    backgroundColor: 'var(--bg-surface)',
                    borderColor: 'var(--border-strong)',
                    color: 'var(--accent-text)',
                  }}
                >
                  Alertar a Equipo Azul ahora
                </button>
              </div>

              {workspace.blackExposures.length === 0 ? (
                <p className="text-xs" style={{color: 'var(--text-muted)'}}>
                  Sin superficies expuestas detectadas aún. Carga un archivo arriba (por ejemplo con{' '}
                  <strong>Ejemplo API/Malware</strong>) y pulsa <strong>Simular superficies expuestas</strong>.
                </p>
              ) : (
                <ul className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                  {workspace.blackExposures.slice(0, 8).map((v) => (
                    <li
                      key={v.id}
                      className="rounded-xl border p-3 text-xs"
                      style={{
                        backgroundColor: 'var(--bg-surface)',
                        borderColor: 'var(--border-hairline)',
                      }}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span
                          className="font-code font-bold"
                          style={{
                            color: v.severity === 'alta' ? 'var(--danger-text)' : 'var(--warning-text)',
                          }}
                        >
                          {v.id} · riesgo {v.severity}
                        </span>
                        <span className="font-code text-[11px]" style={{color: 'var(--text-muted)'}}>
                          Línea {v.line}
                        </span>
                      </div>
                      <p className="mt-1 font-semibold" style={{color: 'var(--text-primary)'}}>
                        {v.surface}
                      </p>
                      <p className="mt-1" style={{color: 'var(--text-secondary)'}}>
                        Por qué importa: {v.attackerInterest}
                      </p>
                      <p className="mt-1 font-medium" style={{color: 'var(--accent-text)'}}>
                        Defensa sugerida: {v.defenseHint}
                      </p>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          )}

          {/* RED */}
          {activeRole === 'red' && (
            <div className="mt-4 space-y-4">
              {!workspace.exerciseActive && (
                <div
                  className="flex items-start gap-2.5 rounded-xl px-4 py-3 text-xs font-medium"
                  style={{backgroundColor: 'var(--warning-bg)', color: 'var(--warning-text)'}}
                >
                  <Lock className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
                  <p>
                    Bloqueado por reglas de enganche: abre <strong>Sombrero Blanco</strong> y pulsa{' '}
                    <strong>Autorizar ejercicio</strong> antes de ejecutar pruebas del Equipo Rojo.
                  </p>
                </div>
              )}

              <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                {(
                  [
                    {
                      id: 'captcha_brute' as RedDrillType,
                      label: 'Simular fuerza bruta CAPTCHA',
                      desc: 'Prueba 20 intentos seguidos contra el límite local de 3.',
                    },
                    {
                      id: 'hitl_reuse' as RedDrillType,
                      label: 'Probar reuso de frase HITL',
                      desc: 'Verifica que la puerta HITL rechace frases usadas o vacías.',
                    },
                    {
                      id: 'xss_injection' as RedDrillType,
                      label: 'Probar XSS / inyección en código',
                      desc: 'Busca sumideros peligrosos en el código cargado arriba.',
                    },
                    {
                      id: 'cpp_fuzz' as RedDrillType,
                      label: 'Simular fuzzing C++ de límites',
                      desc: 'Detecta gets/strcpy/sprintf/scanf sensibles a desbordamiento.',
                    },
                  ] as const
                ).map((drill) => (
                  <button
                    key={drill.id}
                    type="button"
                    disabled={!workspace.exerciseActive}
                    onClick={() => handleRunRed(drill.id)}
                    className="rounded-xl border p-3.5 text-left transition-opacity disabled:cursor-not-allowed disabled:opacity-50"
                    style={{
                      backgroundColor: 'var(--bg-surface)',
                      borderColor: 'var(--border-hairline)',
                    }}
                  >
                    <p className="text-sm font-bold" style={{color: 'var(--text-primary)'}}>
                      {drill.label}
                    </p>
                    <p className="mt-0.5 text-xs" style={{color: 'var(--text-secondary)'}}>
                      {drill.desc}
                    </p>
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* BLUE */}
          {activeRole === 'blue' && (
            <div className="mt-4 space-y-4">
              {workspace.pendingBlackAlert && (
                <div
                  className="flex items-start gap-2.5 rounded-xl px-4 py-3 text-xs font-semibold"
                  style={{backgroundColor: 'var(--danger-bg)', color: 'var(--danger-text)'}}
                >
                  <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
                  <p>
                    Alerta activa enviada por Sombrero Negro (simulado): Azul ya puede responder y
                    aplicar una mitigación temporal reversible sobre el entorno de pruebas.
                  </p>
                </div>
              )}

              {!blueUnlocked && (
                <div
                  className="flex items-start gap-2.5 rounded-xl px-4 py-3 text-xs font-medium"
                  style={{backgroundColor: 'var(--warning-bg)', color: 'var(--warning-text)'}}
                >
                  <Lock className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
                  <p>
                    En espera: el Equipo Azul responde cuando Blanco autoriza el ejercicio o cuando
                    Sombrero Negro (simulado) envía una alerta.
                  </p>
                </div>
              )}

              <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-3">
                {(
                  [
                    {
                      id: 'confirm_block' as BlueActionType,
                      label: 'Revisar registros y bloqueos',
                      desc: 'Audita eventos de Rojo/Negro y confirma si los límites respondieron.',
                    },
                    {
                      id: 'invalidate_session' as BlueActionType,
                      label: 'Invalidar sesión (temporal)',
                      desc: 'Simula cierre de sesión sospechosa dentro del ejercicio.',
                    },
                    {
                      id: 'temp_block_pattern' as BlueActionType,
                      label: 'Bloquear patrón (reversible)',
                      desc: 'Aplica mitigación temporal sin cambiar código fuente.',
                    },
                  ] as const
                ).map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    disabled={!blueUnlocked}
                    onClick={() => handleRunBlue(item.id)}
                    className="rounded-xl border p-3.5 text-left transition-opacity disabled:cursor-not-allowed disabled:opacity-50"
                    style={{
                      backgroundColor: 'var(--bg-surface)',
                      borderColor: 'var(--border-hairline)',
                    }}
                  >
                    <p className="text-sm font-bold" style={{color: 'var(--text-primary)'}}>
                      {item.label}
                    </p>
                    <p className="mt-0.5 text-xs" style={{color: 'var(--text-secondary)'}}>
                      {item.desc}
                    </p>
                  </button>
                ))}
              </div>

              {(workspace.blueTempSessionInvalidated || workspace.blueTempBlockedPattern) && (
                <p
                  className="rounded-xl px-3.5 py-2 text-xs font-medium"
                  style={{backgroundColor: 'var(--bg-subtle)', color: 'var(--accent-text)'}}
                >
                  Mitigaciones temporales activas:{' '}
                  {[
                    workspace.blueTempSessionInvalidated ? 'sesión sospechosa invalidada' : '',
                    workspace.blueTempBlockedPattern ? 'bloqueo temporal de patrón' : '',
                  ]
                    .filter(Boolean)
                    .join(' · ')}
                  . Se revierten automáticamente cuando Blanco detenga el ejercicio.
                </p>
              )}
            </div>
          )}

          {/* Never-does reminder */}
          <div
            className="mt-4 border-t pt-3 text-xs"
            style={{borderColor: 'var(--border-hairline)', color: 'var(--text-muted)'}}
          >
            <strong>Nunca hace ({activeFramework.name}):</strong> {activeFramework.neverDoes.join(' ')}
          </div>
        </div>

        {/* Live interaction feed across all 5 hats */}
        {recentEvents.length > 0 && (
          <div className="mt-4 rounded-2xl border p-4" style={{backgroundColor: 'var(--bg-canvas)', borderColor: 'var(--border-hairline)'}}>
            <h3 className="text-xs font-bold uppercase tracking-wide" style={{color: 'var(--text-muted)'}}>
              Interacción reciente entre sombreros
            </h3>
            <ul className="mt-2 space-y-1.5 text-xs">
              {recentEvents.map((ev) => (
                <li
                  key={ev.id}
                  className="flex flex-wrap items-baseline gap-x-2 gap-y-0.5"
                  style={{color: 'var(--text-secondary)'}}
                >
                  <span className="font-code text-[11px]" style={{color: 'var(--text-muted)'}}>
                    {ev.time}
                  </span>
                  <strong style={{color: ev.role === 'negro_simulado' ? 'var(--danger-text)' : 'var(--accent-text)'}}>
                    {EVENT_ROLE_LABEL[ev.role]}:
                  </strong>
                  <span>{ev.action}</span>
                  <span style={{color: 'var(--text-muted)'}}>→ {ev.result}</span>
                </li>
              ))}
            </ul>
          </div>
        )}

        {/* Shared Files Inspector (/seguridad) */}
        <div className="mt-5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h3 className="flex items-center gap-2 text-sm font-bold" style={{color: 'var(--text-primary)'}}>
              <FileCode2 className="h-4 w-4 shrink-0" style={{color: 'var(--accent-text)'}} aria-hidden="true" />
              Archivos compartidos locales (<span className="font-code">/seguridad</span>)
            </h3>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={handleCopyFile}
                className="flex min-h-[38px] items-center gap-1.5 rounded-xl border px-3 text-xs font-semibold whitespace-nowrap"
                style={{
                  backgroundColor: 'var(--bg-canvas)',
                  borderColor: 'var(--border-hairline)',
                  color: 'var(--text-primary)',
                }}
              >
                {copiedFile ? (
                  <>
                    <Check className="h-3.5 w-3.5" aria-hidden="true" />
                    Copiado
                  </>
                ) : (
                  <>
                    <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                    Copiar
                  </>
                )}
              </button>
              <button
                type="button"
                onClick={() => downloadTextFile(activeFile, sharedFileContent)}
                className="flex min-h-[38px] items-center gap-1.5 rounded-xl border px-3 text-xs font-semibold whitespace-nowrap"
                style={{
                  backgroundColor: 'var(--bg-canvas)',
                  borderColor: 'var(--border-strong)',
                  color: 'var(--accent-text)',
                }}
              >
                <Download className="h-3.5 w-3.5" aria-hidden="true" />
                Descargar
              </button>
            </div>
          </div>

          <div
            role="group"
            aria-label="Seleccionar archivo compartido de seguridad"
            className="mt-2.5 flex flex-wrap gap-1.5 rounded-2xl p-1.5"
            style={{backgroundColor: 'var(--bg-subtle)'}}
          >
            {SHARED_FILES.map((file) => {
              const selected = activeFile === file.name;
              return (
                <button
                  key={file.name}
                  type="button"
                  aria-pressed={selected}
                  onClick={() => setActiveFile(file.name)}
                  className="font-code min-h-[38px] rounded-xl px-3 text-xs font-semibold whitespace-nowrap transition-colors"
                  style={{
                    backgroundColor: selected ? 'var(--bg-surface)' : 'transparent',
                    color: selected ? 'var(--accent-text)' : 'var(--text-secondary)',
                  }}
                >
                  {file.name}
                </button>
              );
            })}
          </div>

          <pre
            className="font-code mt-2.5 max-h-64 overflow-auto rounded-2xl border p-4 text-xs leading-relaxed"
            style={{
              backgroundColor: 'var(--bg-code)',
              borderColor: 'var(--border-hairline)',
              color: 'var(--text-primary)',
            }}
          >
            <code>{sharedFileContent}</code>
          </pre>
        </div>

        <p className="mt-3 text-[11px] leading-relaxed" style={{color: 'var(--text-muted)'}}>
          Nota honesta: las simulaciones de Sombrero Negro, Equipo Rojo y Equipo Azul dentro del
          navegador son análisis locales y no generan exploits reales ni reemplazan auditorías
          autorizadas en entorno aislado ni herramientas CLI reales (<span className="font-code">cppcheck</span>,{' '}
          <span className="font-code">eslint-plugin-security</span>, <span className="font-code">AFL++</span>).
        </p>
      </div>
    </section>
  );
};
