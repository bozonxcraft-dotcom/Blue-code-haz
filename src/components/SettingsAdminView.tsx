import React, {lazy, Suspense, useCallback, useEffect, useRef, useState} from 'react';
import {
  Activity,
  ArrowLeft,
  BookOpen,
  Bot,
  Brain,
  Check,
  Cloud,
  Database,
  Download,
  FlaskConical,
  GitBranch,
  Lock,
  LogOut,
  Palette,
  Power,
  RefreshCw,
  Search,
  Send,
  Shield,
  Smartphone,
  Sparkles,
  Trash2,
  Undo2,
  Wrench,
  X,
} from 'lucide-react';
import {AgentLoopPreviewPanel} from './AgentLoopPreviewPanel';
import {AgentSkillsPanel} from './AgentSkillsPanel';
import {PracticeRoomPanel} from './PracticeRoomPanel';
import {SettingsControlPanel} from './SettingsControlPanel';
import {SleepingAgentMascot} from './SleepingAgentBadge';

const AgentKnowledgeLibraryPanel = lazy(() =>
  import('./AgentKnowledgeLibraryPanel').then((m) => ({default: m.AgentKnowledgeLibraryPanel})),
);
const CloudSyncPanel = lazy(() =>
  import('./CloudSyncPanel').then((m) => ({default: m.CloudSyncPanel})),
);
const MascotSettingsPanel = lazy(() =>
  import('./MascotSettingsPanel').then((m) => ({default: m.MascotSettingsPanel})),
);
const DesignSettingsPanel = lazy(() =>
  import('./DesignSettingsPanel').then((m) => ({default: m.DesignSettingsPanel})),
);
import type {DesignPrefs} from '../lib/designPrefs';
import {
  agentClearMemories,
  agentCreateMemory,
  agentCreateProposal,
  agentDeleteMemory,
  agentFetchMemories,
  agentFetchNetwork,
  agentFetchPredictions,
  agentFetchProposals,
  agentLogin,
  agentLogout,
  agentProposalAction,
  agentRunBenchmark,
  agentScanDiagnostics,
  agentSendPredictionFeedback,
  agentSetupPassword,
  agentStreamChat,
  agentUpdateConfig,
  agentUpdateMemory,
  loadFullRepoPref,
  probeAgentStatus,
  saveFullRepoPref,
  type AgentBenchmarkReport,
  type AgentMemory,
  type AgentPrediction,
  type AgentProposal,
  type AgentStatus,
  type DiagnosticCheck,
  type NetworkInfo,
} from '../lib/agentClient';
import {downloadTextFile, type ThemeMode} from '../lib/storage';

interface SettingsAdminViewProps {
  onBack: () => void;
  desktopMode?: boolean;
  onToggleDesktopMode?: () => void;
  theme?: ThemeMode;
  onToggleTheme?: () => void;
  onExportBackup?: () => void;
  externalToken?: string | null;
  onAdminTokenChange?: (token: string | null) => void;
  initialTabRequest?: {tab: 'mascota' | 'diseno'; seq: number} | null;
  designPrefs?: DesignPrefs;
  customBgUrl?: string | null;
  onUpdateDesignPrefs?: (patch: Partial<DesignPrefs>) => void;
  onUploadDesignBg?: (file: File) => Promise<void>;
  onRemoveDesignBg?: () => Promise<void>;
  onResetDesign?: () => Promise<void>;
  textScale?: number;
  onChangeTextScale?: (direction: -1 | 1) => void;
  onResetTextScale?: () => void;
  density?: 'comfortable' | 'compact';
  onChangeDensity?: (density: 'comfortable' | 'compact') => void;
  compactOs?: boolean;
}

type AdminTab =
  | 'habilidades'
  | 'biblioteca'
  | 'bucle'
  | 'practica'
  | 'chat'
  | 'errores'
  | 'propuestas'
  | 'memoria'
  | 'predicciones'
  | 'permisos'
  | 'celular'
  | 'mascota';

interface ChatItem {
  id: string;
  role: 'user' | 'assistant';
  text: string;
  meta?: string;
}

const FOCUS_RING =
  'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent)]';

const PERMISSION_LABELS: Record<1 | 2 | 3, {title: string; desc: string}> = {
  1: {title: '1. Observar (inicial)', desc: 'Leer, analizar y explicar.'},
  2: {title: '2. Proponer', desc: 'Preparar cambios y diffs para tu aprobación.'},
  3: {title: '3. Aplicar', desc: 'Aplicar cambios pequeños con respaldo automático.'},
};

export const SettingsAdminView: React.FC<SettingsAdminViewProps> = ({
  onBack,
  desktopMode,
  onToggleDesktopMode,
  theme,
  onToggleTheme,
  onExportBackup,
  externalToken = null,
  onAdminTokenChange,
  initialTabRequest = null,
  designPrefs,
  customBgUrl = null,
  onUpdateDesignPrefs,
  onUploadDesignBg,
  onRemoveDesignBg,
  onResetDesign,
  textScale = 100,
  onChangeTextScale,
  onResetTextScale,
  density = 'comfortable',
  onChangeDensity,
  compactOs = false,
}) => {
  const [fullRepoMode, setFullRepoMode] = useState<boolean>(
    () => Boolean(externalToken) || loadFullRepoPref(),
  );
  const [status, setStatus] = useState<AgentStatus>({available: false});
  const [checking, setChecking] = useState<boolean>(false);
  const [token, setToken] = useState<string | null>(externalToken);
  const [passwordInput, setPasswordInput] = useState<string>('');
  const [authError, setAuthError] = useState<string | null>(null);
  const [tab, setTab] = useState<AdminTab>(() =>
    initialTabRequest?.tab === 'mascota' ? 'mascota' : 'chat',
  );
  const [offlineTab, setOfflineTab] = useState<
    'resumen' | 'diseno' | 'mascota' | 'bucle' | 'habilidades' | 'biblioteca' | 'practica' | 'nube'
  >(() =>
    initialTabRequest?.tab === 'diseno'
      ? 'diseno'
      : initialTabRequest?.tab === 'mascota'
        ? 'mascota'
        : 'resumen',
  );
  const [notice, setNotice] = useState<{type: 'ok' | 'error'; text: string} | null>(null);
  const contentRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!initialTabRequest) return;
    if (initialTabRequest.tab === 'diseno') {
      setOfflineTab('diseno');
    } else if (initialTabRequest.tab === 'mascota') {
      setOfflineTab('mascota');
      setTab('mascota');
    }
  }, [initialTabRequest]);

  useEffect(() => {
    const el = contentRef.current;
    if (el) el.scrollTop = 0;
    const winBody = el?.closest('.bcos-win-body');
    if (winBody) winBody.scrollTop = 0;
  }, [offlineTab]);

  // Chat
  const [chatItems, setChatItems] = useState<ChatItem[]>([]);
  const [chatInput, setChatInput] = useState<string>('');
  const [reasoningMode, setReasoningMode] = useState<'auto' | 'on' | 'off'>('auto');
  const [streaming, setStreaming] = useState<boolean>(false);

  // Errores / diagnóstico y evaluación de 10 tareas fijas
  const [checks, setChecks] = useState<DiagnosticCheck[]>([]);
  const [scanning, setScanning] = useState<boolean>(false);
  const [benchReport, setBenchReport] = useState<AgentBenchmarkReport | null>(null);
  const [benchRunning, setBenchRunning] = useState<boolean>(false);

  // Propuestas
  const [proposals, setProposals] = useState<AgentProposal[]>([]);
  const [propKind, setPropKind] = useState<AgentProposal['kind']>('mejora');
  const [propTitle, setPropTitle] = useState<string>('');
  const [propExplanation, setPropExplanation] = useState<string>('');
  const [propFile, setPropFile] = useState<string>('');
  const [propText, setPropText] = useState<string>('');

  // Memoria FTS5
  const [memories, setMemories] = useState<AgentMemory[]>([]);
  const [memQuery, setMemQuery] = useState<string>('');
  const [newMemTitle, setNewMemTitle] = useState<string>('');
  const [newMemContent, setNewMemContent] = useState<string>('');
  const [clearConfirm, setClearConfirm] = useState<string>('');

  // Predicciones
  const [predictions, setPredictions] = useState<AgentPrediction[]>([]);

  // Permisos y ajustes del agente
  const [modelDraft, setModelDraft] = useState<string>('nemotron-3-nano:4b');
  const [codeModelDraft, setCodeModelDraft] = useState<string>('');
  const [maxLoopStepsDraft, setMaxLoopStepsDraft] = useState<number>(5);
  const [contextDraft, setContextDraft] = useState<number>(4096);
  const [idleDraft, setIdleDraft] = useState<number>(5);

  // Celular por Wi-Fi
  const [networkInfo, setNetworkInfo] = useState<NetworkInfo | null>(null);

  const flash = (type: 'ok' | 'error', text: string) => {
    setNotice({type, text});
    window.setTimeout(() => setNotice(null), 4000);
  };

  const refreshStatus = useCallback(
    async (activeToken: string | null) => {
      setChecking(true);
      const res = await probeAgentStatus(activeToken);
      setStatus(res);
      if (res.model) setModelDraft(res.model);
      if (typeof res.codeModel === 'string') setCodeModelDraft(res.codeModel);
      if (res.maxLoopSteps) setMaxLoopStepsDraft(res.maxLoopSteps);
      if (res.contextTokens) setContextDraft(res.contextTokens);
      if (res.idleMinutes) setIdleDraft(res.idleMinutes);
      setChecking(false);
    },
    [],
  );

  useEffect(() => {
    if (externalToken && externalToken !== token) {
      saveFullRepoPref(true);
      setFullRepoMode(true);
      setToken(externalToken);
    }
  }, [externalToken, token]);

  // Solo consulta el servidor local si el usuario activó "Repositorio completo"
  useEffect(() => {
    if (!fullRepoMode) {
      setStatus({available: false});
      setToken(null);
      onAdminTokenChange?.(null);
      return;
    }
    void refreshStatus(token);
  }, [fullRepoMode, refreshStatus, token, onAdminTokenChange]);

  const loadProtectedData = useCallback(async (activeToken: string) => {
    try {
      const [mems, preds, props, net] = await Promise.all([
        agentFetchMemories(activeToken),
        agentFetchPredictions(activeToken),
        agentFetchProposals(activeToken),
        agentFetchNetwork(activeToken),
      ]);
      setMemories(mems);
      setPredictions(preds);
      setProposals(props);
      setNetworkInfo(net);
    } catch {
      // Silencioso; cada pestaña muestra su propio estado
    }
  }, []);

  useEffect(() => {
    if (token && status.available) {
      void loadProtectedData(token);
    }
  }, [token, status.available, loadProtectedData]);

  const handleToggleFullRepo = (next: boolean) => {
    saveFullRepoPref(next);
    setFullRepoMode(next);
    setAuthError(null);
    if (!next) {
      setToken(null);
      onAdminTokenChange?.(null);
      setStatus({available: false});
    }
  };

  const handleAuthSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError(null);
    try {
      const nextToken = status.authConfigured
        ? await agentLogin(passwordInput)
        : await agentSetupPassword(passwordInput);
      setToken(nextToken);
      onAdminTokenChange?.(nextToken);
      setPasswordInput('');
      await refreshStatus(nextToken);
    } catch (err) {
      setAuthError(err instanceof Error ? err.message : 'No se pudo iniciar sesión.');
    }
  };

  const handleLogout = async () => {
    if (token) await agentLogout(token);
    setToken(null);
    onAdminTokenChange?.(null);
    setChatItems([]);
  };

  const handleSendChat = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!token || !chatInput.trim() || streaming) return;
    const text = chatInput.trim();
    setChatInput('');
    const userId = `u-${Date.now()}`;
    const botId = `a-${Date.now()}`;
    setChatItems((prev) => [
      ...prev,
      {id: userId, role: 'user', text},
      {id: botId, role: 'assistant', text: ''},
    ]);
    setStreaming(true);

    const reasoningParam = reasoningMode === 'auto' ? undefined : reasoningMode === 'on';
    try {
      const ms = await agentStreamChat(
        token,
        text,
        reasoningParam,
        (chunk) => {
          setChatItems((prev) =>
            prev.map((m) => (m.id === botId ? {...m, text: m.text + chunk} : m)),
          );
        },
        (meta) => {
          setChatItems((prev) =>
            prev.map((m) =>
              m.id === botId
                ? {...m, meta: `${meta.model} · razonamiento ${meta.reasoning ? 'activo' : 'desactivado'}`}
                : m,
            ),
          );
        },
      );
      setChatItems((prev) =>
        prev.map((m) =>
          m.id === botId && m.meta ? {...m, meta: `${m.meta} · ${ms} ms`} : m,
        ),
      );
      void refreshStatus(token);
    } catch (err) {
      setChatItems((prev) =>
        prev.map((m) =>
          m.id === botId
            ? {...m, text: err instanceof Error ? err.message : 'Error al consultar Ollama.'}
            : m,
        ),
      );
    } finally {
      setStreaming(false);
    }
  };

  const handleRunDiagnostics = async () => {
    if (!token || scanning) return;
    setScanning(true);
    try {
      const res = await agentScanDiagnostics(token);
      setChecks(res);
      const failed = res.filter((c) => !c.ok).length;
      flash(failed > 0 ? 'error' : 'ok', failed > 0 ? `${failed} comprobación(es) con errores.` : 'Todo en orden.');
    } catch (err) {
      flash('error', err instanceof Error ? err.message : 'No se pudo escanear el proyecto.');
    } finally {
      setScanning(false);
    }
  };

  const handleRunBenchmark = async () => {
    if (!token || benchRunning) return;
    setBenchRunning(true);
    try {
      const report = await agentRunBenchmark(token);
      setBenchReport(report);
      flash(
        report.passed === report.total ? 'ok' : 'error',
        `Evaluación completada: ${report.passed}/${report.total} en ${report.totalMs} ms.`,
      );
    } catch (err) {
      flash('error', err instanceof Error ? err.message : 'No se pudo ejecutar la evaluación.');
    } finally {
      setBenchRunning(false);
    }
  };

  const handleCreateProposal = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!token) return;
    try {
      const created = await agentCreateProposal(token, {
        kind: propKind,
        title: propTitle,
        explanation: propExplanation,
        filePath: propFile,
        proposedText: propText,
      });
      setProposals((prev) => [created, ...prev]);
      setPropTitle('');
      setPropExplanation('');
      setPropFile('');
      setPropText('');
      flash('ok', 'Propuesta guardada con vista previa de diferencias.');
    } catch (err) {
      flash('error', err instanceof Error ? err.message : 'No se pudo crear la propuesta.');
    }
  };

  const handleProposalAction = async (id: number, action: 'apply' | 'revert' | 'reject') => {
    if (!token) return;
    try {
      const updated = await agentProposalAction(token, id, action);
      setProposals((prev) => prev.map((p) => (p.id === id ? updated : p)));
      flash(
        'ok',
        action === 'apply'
          ? 'Cambio aplicado con punto de respaldo.'
          : action === 'revert'
            ? 'Cambio deshecho y archivo restaurado.'
            : 'Propuesta descartada.',
      );
    } catch (err) {
      flash('error', err instanceof Error ? err.message : 'No se pudo completar la acción.');
    }
  };

  const handleSearchMemory = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!token) return;
    try {
      setMemories(await agentFetchMemories(token, memQuery));
    } catch (err) {
      flash('error', err instanceof Error ? err.message : 'Error buscando en memoria.');
    }
  };

  const handleAddMemory = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!token || !newMemTitle.trim() || !newMemContent.trim()) return;
    try {
      const item = await agentCreateMemory(token, {
        kind: 'preferencia',
        title: newMemTitle.trim(),
        content: newMemContent.trim(),
      });
      setMemories((prev) => [item, ...prev]);
      setNewMemTitle('');
      setNewMemContent('');
      flash('ok', 'Memoria guardada en SQLite.');
    } catch (err) {
      flash('error', err instanceof Error ? err.message : 'No se pudo guardar.');
    }
  };

  const handleExportMemory = () => {
    const stamp = new Date().toISOString().slice(0, 10);
    downloadTextFile(
      `blue-codet-memoria-${stamp}.json`,
      JSON.stringify({exportedAt: new Date().toISOString(), items: memories}, null, 2),
      'application/json',
    );
    flash('ok', 'Memoria exportada a JSON.');
  };

  const handleSaveConfig = async (
    patch: Parameters<typeof agentUpdateConfig>[1],
    msg = 'Ajustes guardados.',
  ) => {
    if (!token) return;
    try {
      await agentUpdateConfig(token, patch);
      await refreshStatus(token);
      flash('ok', msg);
    } catch (err) {
      flash('error', err instanceof Error ? err.message : 'No se pudo guardar.');
    }
  };

  const OFFLINE_TABS = [
    {id: 'resumen', label: 'Panel', group: 'Sistema', Icon: Power},
    {id: 'diseno', label: 'Diseño', group: 'Sistema', Icon: Palette},
    {id: 'mascota', label: 'Mascota', group: 'Sistema', Icon: Bot},
    {id: 'nube', label: 'Nube', group: 'Sistema', Icon: Cloud},
    {id: 'bucle', label: 'Bucle / Tools', group: 'Agente', Icon: Activity},
    {id: 'habilidades', label: 'Habilidades', group: 'Agente', Icon: Sparkles},
    {id: 'biblioteca', label: 'Biblioteca', group: 'Agente', Icon: BookOpen},
    {id: 'practica', label: 'Práctica', group: 'Agente', Icon: FlaskConical},
  ] as const;

  return (
    <div className={compactOs ? 'bcos-fill w-full' : 'mx-auto w-full max-w-6xl px-4 py-5 sm:px-6 sm:py-7'}>
      {!compactOs && (
      <header
        className="cosmic-header-banner rounded-2xl p-4 sm:px-5 sm:py-4"
        style={{'--cosmic-pos': '54% 44%'} as React.CSSProperties}
      >
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex min-w-0 items-center gap-3">
            <button
              type="button"
              onClick={onBack}
              className={`b3-tab-btn flex min-h-[40px] shrink-0 items-center gap-1.5 rounded-xl border px-3 text-sm font-medium whitespace-nowrap ${FOCUS_RING}`}
              style={{
                backgroundColor: 'var(--bg-surface)',
                borderColor: 'var(--border-hairline)',
                color: 'var(--text-primary)',
              }}
            >
              <ArrowLeft className="h-4 w-4 shrink-0" aria-hidden="true" />
              Inicio
            </button>
            <span
              className="cosmic-icon-tile flex h-10 w-10 shrink-0 items-center justify-center rounded-xl"
              style={{'--cosmic-pos': '50% 38%'} as React.CSSProperties}
            >
              <SleepingAgentMascot awake={fullRepoMode && status.available} size={28} />
            </span>
            <div className="min-w-0">
              <h1 className="truncate text-xl font-bold tracking-tight sm:text-2xl" style={{color: 'var(--text-primary)'}}>
                Ajustes y Agente
              </h1>
              <p className="text-xs" style={{color: 'var(--text-muted)'}}>
                Agente local con Ollama y SQLite · sin claves ni notificaciones
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => handleToggleFullRepo(!fullRepoMode)}
            aria-pressed={fullRepoMode}
            className={`b3-tab-btn flex min-h-[40px] items-center gap-2 rounded-xl border px-3.5 text-xs font-bold whitespace-nowrap sm:text-sm ${FOCUS_RING}`}
            style={{
              backgroundColor: fullRepoMode ? 'var(--accent-soft)' : 'var(--bg-surface)',
              borderColor: fullRepoMode ? 'var(--accent)' : 'var(--border-hairline)',
              color: fullRepoMode ? 'var(--accent-text)' : 'var(--text-primary)',
            }}
          >
            <Power className="h-4 w-4 shrink-0" aria-hidden="true" />
            Repo local: {fullRepoMode ? 'Activo' : 'Dormido'}
          </button>
        </div>
      </header>
      )}

      {/* Estado dormido / sin servidor local: 2 paneles en OS, pestañas horizontales en clásico/móvil */}
      {(!fullRepoMode || !status.available) && (
        <div className={compactOs ? 'bcos-split-cfg bcos-fill grid' : 'mt-4 space-y-4'}>
          <nav
            role="tablist"
            aria-label="Secciones de Ajustes y Agente"
            className={compactOs ? 'bcos-rail flex flex-col justify-between border-b p-2 sm:border-r sm:border-b-0' : 'b3-hstrip flex gap-1.5 rounded-2xl p-1.5'}
            style={compactOs ? undefined : {backgroundColor: 'var(--bg-subtle)'}}
          >
            {compactOs ? (
              <div className="bcos-cfg-nav">
                {(['Sistema', 'Agente'] as const).map((group) => (
                  <div key={group} className="bcos-cfg-grp">
                    <p className="hidden px-2 pb-0.5 text-[11px] font-semibold sm:block" style={{color: 'var(--text-muted)'}}>{group}</p>
                    {OFFLINE_TABS.filter((t) => t.group === group).map(({id, label, Icon}) => {
                      const active = offlineTab === id;
                      return (
                        <button
                          key={id}
                          type="button"
                          role="tab"
                          aria-selected={active}
                          onClick={() => setOfflineTab(id)}
                          className={`bcos-row shrink-0 whitespace-nowrap ${FOCUS_RING} ${active ? 'bcos-row--on' : ''}`}
                        >
                          <Icon className="h-3.5 w-3.5 shrink-0" style={{color: active ? '#38BDF8' : undefined}} aria-hidden="true" />
                          <span>{label}</span>
                        </button>
                      );
                    })}
                  </div>
                ))}
              </div>
            ) : (
              OFFLINE_TABS.map(({id, label, Icon}) => {
                const active = offlineTab === id;
                return (
                  <button
                    key={id}
                    type="button"
                    role="tab"
                    aria-selected={active}
                    onClick={() => setOfflineTab(id)}
                    className={`b3-tab-btn flex min-h-[44px] shrink-0 items-center gap-2 rounded-xl px-3.5 text-xs font-semibold whitespace-nowrap sm:text-sm ${FOCUS_RING}`}
                    style={{
                      backgroundColor: active ? 'var(--accent)' : 'transparent',
                      color: active ? 'var(--accent-fg, #FFFFFF)' : 'var(--text-secondary)',
                    }}
                  >
                    <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
                    {label}
                  </button>
                );
              })
            )}

            {compactOs && (
              <button
                type="button"
                onClick={() => handleToggleFullRepo(!fullRepoMode)}
                aria-pressed={fullRepoMode}
                className={`bcos-act mt-2 hidden min-h-[34px] w-full justify-center sm:inline-flex ${fullRepoMode ? 'bcos-act--pri' : ''} ${FOCUS_RING}`}
              >
                <Power className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                <span className="truncate">Repo: {fullRepoMode ? 'Activo' : 'Dormido'}</span>
              </button>
            )}
          </nav>

          <div ref={contentRef} key={offlineTab} className={`b3-panel-in ${compactOs ? 'bcos-cfg-body min-w-0 p-3.5' : ''}`}>
            {offlineTab === 'resumen' && (
              <div className="space-y-4">
                <SettingsControlPanel
                  fullRepoMode={fullRepoMode}
                  agentAvailable={Boolean(status.available)}
                  checking={checking}
                  onToggleFullRepo={handleToggleFullRepo}
                  onRetryAgent={() => void refreshStatus(token)}
                  onJumpTab={(nextTab) => setOfflineTab(nextTab)}
                  desktopMode={desktopMode}
                  onToggleDesktopMode={onToggleDesktopMode}
                  theme={theme}
                  onToggleTheme={onToggleTheme}
                  onExportBackup={onExportBackup}
                />
                <section
                  aria-label="Guía del agente local en casa"
                  className="calm-surface space-y-4 rounded-2xl p-5 sm:p-6"
                >
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <h2 className="text-base font-bold sm:text-lg" style={{color: 'var(--text-primary)'}}>
                      Agente dormido · disponible solo en casa
                    </h2>
                  {fullRepoMode && (
                    <button
                      type="button"
                      onClick={() => void refreshStatus(token)}
                      disabled={checking}
                      className={`b3-tab-btn flex min-h-[40px] items-center gap-2 rounded-xl border px-3.5 text-xs font-semibold ${FOCUS_RING}`}
                      style={{
                        backgroundColor: 'var(--bg-surface)',
                        borderColor: 'var(--border-hairline)',
                        color: 'var(--accent-text)',
                      }}
                    >
                      <RefreshCw className={`h-3.5 w-3.5 ${checking ? 'animate-spin' : ''}`} aria-hidden="true" />
                      {checking ? 'Buscando servidor…' : 'Reintentar conexión'}
                    </button>
                  )}
                </div>

                <p className="text-sm leading-relaxed" style={{color: 'var(--text-secondary)'}}>
                  {fullRepoMode
                    ? 'Activaste Repositorio completo, pero el servidor local de casa todavía no responde en /api/agent/status.'
                    : 'En esta vista previa (o sin el servidor de casa) el agente permanece dormido: no se ejecuta, no consume recursos ni simula respuestas.'}
                </p>

                <div
                  className="space-y-2.5 rounded-xl border p-4 text-xs sm:text-sm"
                  style={{
                    backgroundColor: 'var(--bg-subtle)',
                    borderColor: 'var(--border-hairline)',
                    color: 'var(--text-primary)',
                  }}
                >
                  <p className="font-bold">Cómo encenderlo en tu computador (8 GB RAM, sin GPU):</p>
                  <ol className="list-decimal space-y-1.5 pl-5" style={{color: 'var(--text-secondary)'}}>
                    <li>Instala Node.js 22+ y Ollama (escuchando solo en tu computador).</li>
                    <li>
                      Descarga el modelo:{' '}
                      <code className="font-code rounded px-1.5 py-0.5" style={{backgroundColor: 'var(--bg-code)'}}>
                        ollama pull nemotron-3-nano:4b
                      </code>
                    </li>
                    <li>
                      Compila la app y arranca el servidor local:{' '}
                      <code className="font-code rounded px-1.5 py-0.5" style={{backgroundColor: 'var(--bg-code)'}}>
                        npm run build && npm run agent
                      </code>
                    </li>
                    <li>
                      Abre Blue Codet en el PC o desde tu celular conectado al Wi-Fi de casa usando la dirección que imprime
                      la consola (sin abrir puertos del router).
                    </li>
                  </ol>
                </div>
              </section>
              </div>
            )}

            {offlineTab === 'diseno' && designPrefs && onUpdateDesignPrefs && onUploadDesignBg && onRemoveDesignBg && onResetDesign && (
              <Suspense
                fallback={
                  <div className="bc-glass-panel rounded-2xl p-6 text-center text-sm" style={{color: 'var(--text-secondary)'}}>
                    Cargando ajustes de diseño…
                  </div>
                }
              >
                <DesignSettingsPanel
                  prefs={designPrefs}
                  customBgUrl={customBgUrl}
                  theme={theme ?? 'dark'}
                  onToggleTheme={onToggleTheme}
                  textScale={textScale}
                  onChangeTextScale={onChangeTextScale}
                  onResetTextScale={onResetTextScale}
                  onUpdatePrefs={onUpdateDesignPrefs}
                  onUploadImage={onUploadDesignBg}
                  onRemoveImage={onRemoveDesignBg}
                  onResetDesign={onResetDesign}
                  density={density}
                  onChangeDensity={onChangeDensity}
                />
              </Suspense>
            )}

            {offlineTab === 'mascota' && (
              <Suspense
                fallback={
                  <div className="calm-surface rounded-2xl p-6 text-center text-sm" style={{color: 'var(--text-secondary)'}}>
                    Cargando configuración de mascota…
                  </div>
                }
              >
                <MascotSettingsPanel
                  agentAwake={Boolean(status.available)}
                  adminActive={Boolean(token)}
                  desktopMode={Boolean(desktopMode)}
                />
              </Suspense>
            )}
            {offlineTab === 'bucle' && <AgentLoopPreviewPanel connected={false} />}
            {offlineTab === 'habilidades' && <AgentSkillsPanel connected={false} />}
            {offlineTab === 'biblioteca' && (
              <Suspense
                fallback={
                  <div className="calm-surface rounded-2xl p-6 text-center text-sm" style={{color: 'var(--text-secondary)'}}>
                    Cargando biblioteca del agente…
                  </div>
                }
              >
                <AgentKnowledgeLibraryPanel />
              </Suspense>
            )}
            {offlineTab === 'practica' && <PracticeRoomPanel connected={false} />}
            {offlineTab === 'nube' && (
              <Suspense
                fallback={
                  <div className="calm-surface rounded-2xl p-6 text-center text-sm" style={{color: 'var(--text-secondary)'}}>
                    Cargando sincronización en la nube…
                  </div>
                }
              >
                <CloudSyncPanel />
              </Suspense>
            )}
          </div>
        </div>
      )}

      {/* Acceso protegido por contraseña (verificada en el servidor local) */}
      {fullRepoMode && status.available && !token && (
        <section className="calm-surface mx-auto mt-6 max-w-md rounded-3xl p-6 sm:p-8">
          <div className="flex items-center gap-2.5">
            <Lock className="h-5 w-5" style={{color: 'var(--accent-text)'}} aria-hidden="true" />
            <h2 className="text-lg font-bold" style={{color: 'var(--text-primary)'}}>
              {status.authConfigured ? 'Entrar a Administración' : 'Crear contraseña inicial'}
            </h2>
          </div>
          <p className="mt-2 text-xs leading-relaxed sm:text-sm" style={{color: 'var(--text-secondary)'}}>
            {status.authConfigured
              ? 'Tu contraseña se verifica únicamente en el servidor local. La sesión vive solo en memoria.'
              : 'Primera vez en tu computador: elige una contraseña de al menos 8 caracteres para proteger Administración.'}
          </p>

          <form onSubmit={handleAuthSubmit} className="mt-4 space-y-3">
            <div>
              <label htmlFor="admin-pass" className="block text-xs font-semibold" style={{color: 'var(--text-secondary)'}}>
                Contraseña de Administración
              </label>
              <input
                id="admin-pass"
                type="password"
                value={passwordInput}
                onChange={(e) => setPasswordInput(e.target.value)}
                required
                minLength={status.authConfigured ? 1 : 8}
                className={`mt-1 min-h-[44px] w-full rounded-xl border px-3 text-sm ${FOCUS_RING}`}
                style={{
                  backgroundColor: 'var(--bg-surface)',
                  borderColor: 'var(--border-hairline)',
                  color: 'var(--text-primary)',
                }}
              />
            </div>

            {authError && (
              <p role="alert" className="text-xs font-semibold" style={{color: 'var(--danger-text)'}}>
                {authError}
              </p>
            )}

            <button
              type="submit"
              className={`min-h-[44px] w-full rounded-xl px-4 text-sm font-bold text-white ${FOCUS_RING}`}
              style={{backgroundColor: 'var(--accent)'}}
            >
              {status.authConfigured ? 'Iniciar sesión' : 'Guardar y entrar'}
            </button>
          </form>
        </section>
      )}

      {/* Panel completo del agente autenticado en casa */}
      {fullRepoMode && status.available && token && (
        <div className="mt-6 space-y-5">
          {/* Estado compacto en vivo */}
          <section
            aria-label="Estado del agente local"
            className="b3-stagger grid grid-cols-2 gap-2.5 lg:grid-cols-5"
          >
            <article className="b3-kpi-card rounded-xl px-3.5 py-3">
              <p className="text-[11px] font-semibold" style={{color: 'var(--text-muted)'}}>
                Ollama
              </p>
              <p className="mt-0.5 text-sm font-bold" style={{color: status.ollamaOnline ? 'var(--success-text)' : 'var(--danger-text)'}}>
                {status.ollamaOnline ? 'Conectado' : 'Apagado'}
              </p>
            </article>
            <article className="b3-kpi-card rounded-xl px-3.5 py-3">
              <p className="text-[11px] font-semibold" style={{color: 'var(--text-muted)'}}>
                Modelo activo
              </p>
              <p className="font-code mt-0.5 truncate text-xs font-bold sm:text-sm" style={{color: 'var(--text-primary)'}}>
                {status.model}
              </p>
            </article>
            <article className="b3-kpi-card rounded-xl px-3.5 py-3">
              <p className="text-[11px] font-semibold" style={{color: 'var(--text-muted)'}}>
                Memoria RAM
              </p>
              <p className="font-code mt-0.5 text-xs font-bold sm:text-sm" style={{color: 'var(--text-primary)'}}>
                {status.memoryMb ? `${status.memoryMb.serverRss} MB · libre ${status.memoryMb.systemFree} MB` : '—'}
              </p>
            </article>
            <article className="b3-kpi-card rounded-xl px-3.5 py-3">
              <p className="text-[11px] font-semibold" style={{color: 'var(--text-muted)'}}>
                Última respuesta
              </p>
              <p className="font-code mt-0.5 text-xs font-bold sm:text-sm" style={{color: 'var(--text-primary)'}}>
                {status.lastResponseMs ? `${status.lastResponseMs} ms` : '—'}
                {status.queueWaiting ? ` · cola ${status.queueWaiting}` : ''}
              </p>
            </article>
            <article className="b3-kpi-card col-span-2 flex items-center justify-between gap-2 rounded-xl px-3 py-2.5 lg:col-span-1">
              <button
                type="button"
                onClick={() => void handleSaveConfig({enabled: !status.enabled}, status.enabled ? 'Agente apagado.' : 'Agente encendido.')}
                className={`b3-tab-btn flex min-h-[38px] flex-1 items-center justify-center gap-1.5 rounded-xl px-2.5 text-xs font-bold text-white ${FOCUS_RING}`}
                style={{backgroundColor: status.enabled ? '#0f766e' : '#b91c1c'}}
              >
                <Power className="h-3.5 w-3.5" aria-hidden="true" />
                {status.enabled ? 'Activo' : 'Apagado'}
              </button>
              <button
                type="button"
                onClick={() => void handleLogout()}
                aria-label="Cerrar sesión de Administración"
                className={`b3-tab-btn flex min-h-[38px] min-w-[38px] items-center justify-center rounded-xl border ${FOCUS_RING}`}
                style={{borderColor: 'var(--border-hairline)', color: 'var(--text-secondary)'}}
              >
                <LogOut className="h-4 w-4" aria-hidden="true" />
              </button>
            </article>
          </section>

          {notice && (
            <p
              role="status"
              className="b3-panel-in rounded-xl px-4 py-2.5 text-xs font-semibold"
              style={{
                backgroundColor: notice.type === 'ok' ? 'var(--success-bg)' : 'var(--danger-bg)',
                color: notice.type === 'ok' ? 'var(--success-text)' : 'var(--danger-text)',
              }}
            >
              {notice.text}
            </p>
          )}

          {/* Pestañas horizontales */}
          <nav aria-label="Secciones del agente" className="b3-hstrip flex gap-1 rounded-2xl p-1.5" style={{backgroundColor: 'var(--bg-subtle)'}}>
            {(
              [
                {id: 'chat', label: 'Chat', Icon: Bot},
                {id: 'biblioteca', label: 'Biblioteca', Icon: BookOpen},
                {id: 'bucle', label: 'Bucle / Tools', Icon: Activity},
                {id: 'habilidades', label: 'Habilidades', Icon: Sparkles},
                {id: 'practica', label: 'Práctica', Icon: FlaskConical},
                {id: 'errores', label: 'Errores', Icon: Wrench},
                {id: 'propuestas', label: 'Propuestas', Icon: GitBranch},
                {id: 'memoria', label: 'Memoria', Icon: Database},
                {id: 'predicciones', label: 'Predicciones', Icon: Brain},
                {id: 'permisos', label: 'Permisos', Icon: Shield},
                {id: 'celular', label: 'Celular', Icon: Smartphone},
                {id: 'mascota', label: 'Mascota', Icon: Sparkles},
              ] as const
            ).map(({id, label, Icon}) => (
              <button
                key={id}
                type="button"
                onClick={() => setTab(id)}
                aria-current={tab === id ? 'page' : undefined}
                className={`b3-tab-btn flex min-h-[40px] shrink-0 items-center gap-1.5 rounded-xl px-3 text-xs font-semibold whitespace-nowrap sm:text-sm ${FOCUS_RING}`}
                style={{
                  backgroundColor: tab === id ? 'var(--accent)' : 'transparent',
                  color: tab === id ? '#FFFFFF' : 'var(--text-secondary)',
                }}
              >
                <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
                {label}
              </button>
            ))}
          </nav>

          <div key={tab} className="b3-panel-in">

          {tab === 'mascota' && (
            <Suspense
              fallback={
                <div className="calm-surface rounded-2xl p-6 text-center text-sm" style={{color: 'var(--text-secondary)'}}>
                  Cargando configuración de mascota…
                </div>
              }
            >
              <MascotSettingsPanel
                agentAwake={Boolean(status.available)}
                adminActive={Boolean(token)}
                desktopMode={Boolean(desktopMode)}
              />
            </Suspense>
          )}

          {tab === 'bucle' && (
            <AgentLoopPreviewPanel
              connected={Boolean(fullRepoMode && status.available)}
              token={token}
              permissionLevel={(status.permissionLevel as 1 | 2 | 3) || 1}
              model={status.model || modelDraft}
              codeModel={status.codeModel ?? codeModelDraft}
              maxLoopSteps={status.maxLoopSteps ?? maxLoopStepsDraft}
            />
          )}

          {/* BIBLIOTECA DEL AGENTE */}
          {tab === 'biblioteca' && (
            <Suspense
              fallback={
                <div className="calm-surface rounded-3xl p-6 text-center text-sm" style={{color: 'var(--text-secondary)'}}>
                  Cargando biblioteca del agente…
                </div>
              }
            >
              <AgentKnowledgeLibraryPanel />
            </Suspense>
          )}

          {/* HABILIDADES */}
          {tab === 'habilidades' && (
            <AgentSkillsPanel
              connected={Boolean(status.available && status.ollamaOnline)}
              permissionLevel={status.permissionLevel ?? 1}
              internetEnabled={Boolean(status.internetEnabled)}
            />
          )}

          {/* CUARTO DE PRÁCTICA */}
          {tab === 'practica' && (
            <PracticeRoomPanel
              connected={Boolean(status.available && token)}
              token={token}
            />
          )}

          {/* CHAT */}
          {tab === 'chat' && (
            <section className="calm-surface space-y-4 rounded-3xl p-5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h2 className="text-base font-bold" style={{color: 'var(--text-primary)'}}>
                  Chat local (streaming vía servidor)
                </h2>
                <div className="flex items-center gap-1.5 text-xs">
                  <span style={{color: 'var(--text-muted)'}}>Razonamiento:</span>
                  {(['auto', 'off', 'on'] as const).map((mode) => (
                    <button
                      key={mode}
                      type="button"
                      onClick={() => setReasoningMode(mode)}
                      className={`min-h-[32px] rounded-lg px-2 font-semibold ${FOCUS_RING}`}
                      style={{
                        backgroundColor: reasoningMode === mode ? 'var(--accent-soft)' : 'var(--bg-subtle)',
                        color: reasoningMode === mode ? 'var(--accent-text)' : 'var(--text-secondary)',
                      }}
                    >
                      {mode === 'auto' ? 'Auto' : mode === 'on' ? 'Profundo' : 'Rápido'}
                    </button>
                  ))}
                </div>
              </div>

              <div
                className="max-h-[400px] min-h-[220px] space-y-3 overflow-y-auto rounded-2xl border p-4"
                style={{backgroundColor: 'var(--bg-code)', borderColor: 'var(--border-hairline)'}}
              >
                {chatItems.length === 0 && (
                  <p className="text-xs" style={{color: 'var(--text-muted)'}}>
                    Pregúntame sobre el proyecto, errores o mejoras. Respondo corto y en español usando SQLite FTS5.
                  </p>
                )}
                {chatItems.map((m) => (
                  <div
                    key={m.id}
                    className={`rounded-2xl px-3.5 py-2.5 text-sm whitespace-pre-wrap ${
                      m.role === 'user' ? 'ml-auto max-w-[85%] text-white' : 'max-w-[92%]'
                    }`}
                    style={
                      m.role === 'user'
                        ? {backgroundColor: 'var(--accent)'}
                        : {backgroundColor: 'var(--bg-surface)', color: 'var(--text-primary)'}
                    }
                  >
                    {m.text || (streaming ? 'Pensando…' : '')}
                    {m.meta && (
                      <p className="font-code mt-1.5 text-[11px]" style={{color: 'var(--text-muted)'}}>
                        {m.meta}
                      </p>
                    )}
                  </div>
                ))}
              </div>

              <form onSubmit={handleSendChat} className="flex gap-2">
                <input
                  type="text"
                  value={chatInput}
                  onChange={(e) => setChatInput(e.target.value)}
                  placeholder="Escribe tu pregunta para el agente local…"
                  disabled={streaming || !status.enabled}
                  className={`min-h-[44px] flex-1 rounded-xl border px-3 text-sm ${FOCUS_RING}`}
                  style={{
                    backgroundColor: 'var(--bg-surface)',
                    borderColor: 'var(--border-hairline)',
                    color: 'var(--text-primary)',
                  }}
                />
                <button
                  type="submit"
                  disabled={streaming || !status.enabled || !chatInput.trim()}
                  className={`flex min-h-[44px] items-center gap-1.5 rounded-xl px-4 text-sm font-semibold text-white disabled:opacity-50 ${FOCUS_RING}`}
                  style={{backgroundColor: 'var(--accent)'}}
                >
                  <Send className="h-4 w-4" aria-hidden="true" />
                  Enviar
                </button>
              </form>
            </section>
          )}

          {/* ERRORES */}
          {tab === 'errores' && (
            <section className="calm-surface space-y-4 rounded-3xl p-5">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h2 className="text-base font-bold" style={{color: 'var(--text-primary)'}}>
                    Errores detectados
                  </h2>
                  <p className="text-xs" style={{color: 'var(--text-secondary)'}}>
                    Ejecuta tipos TypeScript y la suite de pruebas sin usar shell ni entrada del usuario.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => void handleRunDiagnostics()}
                  disabled={scanning}
                  className={`flex min-h-[42px] items-center gap-2 rounded-xl px-4 text-xs font-bold text-white ${FOCUS_RING}`}
                  style={{backgroundColor: 'var(--accent)'}}
                >
                  <Activity className={`h-4 w-4 ${scanning ? 'animate-pulse' : ''}`} aria-hidden="true" />
                  {scanning ? 'Analizando…' : 'Escanear proyecto'}
                </button>
              </div>
              {checks.length === 0 ? (
                <p className="text-xs" style={{color: 'var(--text-muted)'}}>
                  Pulsa «Escanear proyecto» para revisar errores reales en tu copia local.
                </p>
              ) : (
                <div className="space-y-3">
                  {checks.map((c) => (
                    <article
                      key={c.name}
                      className="rounded-2xl border p-4"
                      style={{backgroundColor: 'var(--bg-subtle)', borderColor: 'var(--border-hairline)'}}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <strong className="text-sm" style={{color: 'var(--text-primary)'}}>
                          {c.name}
                        </strong>
                        <span
                          className="font-code text-xs font-bold"
                          style={{color: c.ok ? 'var(--success-text)' : 'var(--danger-text)'}}
                        >
                          {c.ok ? `OK · ${c.durationMs} ms` : `Error · ${c.durationMs} ms`}
                        </span>
                      </div>
                      <pre
                        className="font-code mt-2 max-h-48 overflow-auto rounded-xl p-3 text-xs"
                        style={{backgroundColor: 'var(--bg-code)', color: 'var(--text-secondary)'}}
                      >
                        {c.output}
                      </pre>
                    </article>
                  ))}
                </div>
              )}

              {/* 6. Medir: 10 tareas fijas (solo real en el PC de casa) */}
              <div
                className="space-y-3 border-t pt-4"
                style={{borderColor: 'var(--border-hairline)'}}
              >
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <h3 className="text-sm font-bold" style={{color: 'var(--text-primary)'}}>
                      Medir efectividad (10 tareas fijas)
                    </h3>
                    <p className="text-xs" style={{color: 'var(--text-secondary)'}}>
                      Ejecuta en memoria aislada sin alterar tus recuerdos guardados y mide aciertos, ms y RAM.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => void handleRunBenchmark()}
                    disabled={benchRunning}
                    className={`flex min-h-[40px] items-center gap-2 rounded-xl border px-3.5 text-xs font-bold ${FOCUS_RING}`}
                    style={{
                      backgroundColor: 'var(--bg-subtle)',
                      borderColor: 'var(--border-strong)',
                      color: 'var(--accent-text)',
                    }}
                  >
                    <Sparkles className={`h-3.5 w-3.5 ${benchRunning ? 'animate-pulse' : ''}`} aria-hidden="true" />
                    {benchRunning ? 'Midiendo…' : 'Ejecutar 10 tareas de prueba'}
                  </button>
                </div>

                {benchReport && (
                  <div
                    className="space-y-3 rounded-2xl border p-4"
                    style={{backgroundColor: 'var(--bg-subtle)', borderColor: 'var(--border-hairline)'}}
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-bold">
                      <span
                        style={{
                          color:
                            benchReport.passed === benchReport.total ? 'var(--success-text)' : 'var(--warning-text)',
                        }}
                      >
                        Resultado: {benchReport.passed}/{benchReport.total} aprobadas
                      </span>
                      <span className="font-code" style={{color: 'var(--text-secondary)'}}>
                        {benchReport.totalMs} ms · RAM {benchReport.rssMb} MB (Δ {benchReport.rssDeltaMb} MB)
                      </span>
                    </div>
                    <ul className="grid grid-cols-1 gap-1.5 sm:grid-cols-2">
                      {benchReport.results.map((r) => (
                        <li
                          key={r.name}
                          className="flex items-center justify-between gap-2 rounded-xl px-2.5 py-1.5 text-[11px]"
                          style={{backgroundColor: 'var(--bg-surface)', color: 'var(--text-primary)'}}
                        >
                          <span className="truncate">{r.name}</span>
                          <span
                            className="font-code shrink-0 font-bold"
                            style={{color: r.ok ? 'var(--success-text)' : 'var(--danger-text)'}}
                          >
                            {r.ok ? 'OK' : 'Fallo'} · {r.ms} ms
                          </span>
                        </li>
                      ))}
                    </ul>
                  </div>
                )}
              </div>
            </section>
          )}

          {/* PROPUESTAS */}
          {tab === 'propuestas' && (
            <section className="calm-surface space-y-5 rounded-3xl p-5">
              <div>
                <h2 className="text-base font-bold" style={{color: 'var(--text-primary)'}}>
                  Propuestas con vista previa de diferencias y respaldo
                </h2>
                <p className="text-xs" style={{color: 'var(--text-secondary)'}}>
                  Un modelo 4B puede equivocarse: revisa cada diff antes de aprobar. Nivel 2 permite proponer; nivel 3
                  aplica con respaldo y botón Deshacer.
                </p>
              </div>

              <form onSubmit={handleCreateProposal} className="grid grid-cols-1 gap-3 rounded-2xl border p-4 sm:grid-cols-2" style={{backgroundColor: 'var(--bg-subtle)', borderColor: 'var(--border-hairline)'}}>
                <select
                  value={propKind}
                  onChange={(e) => setPropKind(e.target.value as AgentProposal['kind'])}
                  className="min-h-[40px] rounded-xl border px-3 text-xs font-semibold"
                  style={{backgroundColor: 'var(--bg-surface)', borderColor: 'var(--border-hairline)', color: 'var(--text-primary)'}}
                >
                  <option value="mejora">Mejora</option>
                  <option value="error">Arreglo de error</option>
                  <option value="diseno">Cambio de diseño</option>
                </select>
                <input
                  type="text"
                  required
                  value={propFile}
                  onChange={(e) => setPropFile(e.target.value)}
                  placeholder="Ruta relativa (ej. src/components/HomeView.tsx)"
                  className="min-h-[40px] rounded-xl border px-3 text-xs"
                  style={{backgroundColor: 'var(--bg-surface)', borderColor: 'var(--border-hairline)', color: 'var(--text-primary)'}}
                />
                <input
                  type="text"
                  required
                  value={propTitle}
                  onChange={(e) => setPropTitle(e.target.value)}
                  placeholder="Título corto de la propuesta"
                  className="min-h-[40px] rounded-xl border px-3 text-xs sm:col-span-2"
                  style={{backgroundColor: 'var(--bg-surface)', borderColor: 'var(--border-hairline)', color: 'var(--text-primary)'}}
                />
                <input
                  type="text"
                  value={propExplanation}
                  onChange={(e) => setPropExplanation(e.target.value)}
                  placeholder="Explicación breve"
                  className="min-h-[40px] rounded-xl border px-3 text-xs sm:col-span-2"
                  style={{backgroundColor: 'var(--bg-surface)', borderColor: 'var(--border-hairline)', color: 'var(--text-primary)'}}
                />
                <textarea
                  rows={4}
                  required
                  value={propText}
                  onChange={(e) => setPropText(e.target.value)}
                  placeholder="Contenido propuesto para el archivo"
                  className="font-code rounded-xl border p-3 text-xs sm:col-span-2"
                  style={{backgroundColor: 'var(--bg-surface)', borderColor: 'var(--border-hairline)', color: 'var(--text-primary)'}}
                />
                <button
                  type="submit"
                  className="flex min-h-[40px] items-center justify-center gap-1.5 rounded-xl px-4 text-xs font-bold text-white sm:col-span-2"
                  style={{backgroundColor: 'var(--accent)'}}
                >
                  <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
                  Guardar propuesta y ver diff
                </button>
              </form>

              <div className="space-y-3">
                {proposals.map((p) => (
                  <article
                    key={p.id}
                    className="rounded-2xl border p-4"
                    style={{backgroundColor: 'var(--bg-subtle)', borderColor: 'var(--border-hairline)'}}
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div>
                        <strong className="text-sm" style={{color: 'var(--text-primary)'}}>
                          {p.title}
                        </strong>
                        <p className="font-code text-xs" style={{color: 'var(--text-muted)'}}>
                          {p.file_path} · {p.kind} · {p.status}
                        </p>
                      </div>
                      <div className="flex flex-wrap gap-2">
                        {p.status === 'pending' && (
                          <>
                            <button
                              type="button"
                              onClick={() => void handleProposalAction(p.id, 'apply')}
                              className="flex min-h-[34px] items-center gap-1 rounded-lg px-3 text-xs font-bold text-white"
                              style={{backgroundColor: '#0f766e'}}
                            >
                              <Check className="h-3.5 w-3.5" aria-hidden="true" />
                              Aplicar con respaldo
                            </button>
                            <button
                              type="button"
                              onClick={() => void handleProposalAction(p.id, 'reject')}
                              className="flex min-h-[34px] items-center gap-1 rounded-lg border px-2.5 text-xs font-semibold"
                              style={{borderColor: 'var(--border-hairline)', color: 'var(--text-secondary)'}}
                            >
                              <X className="h-3.5 w-3.5" aria-hidden="true" />
                              Descartar
                            </button>
                          </>
                        )}
                        {p.status === 'applied' && (
                          <button
                            type="button"
                            onClick={() => void handleProposalAction(p.id, 'revert')}
                            className="flex min-h-[34px] items-center gap-1 rounded-lg border px-3 text-xs font-bold"
                            style={{borderColor: 'var(--warning-text)', color: 'var(--warning-text)'}}
                          >
                            <Undo2 className="h-3.5 w-3.5" aria-hidden="true" />
                            Deshacer cambio
                          </button>
                        )}
                      </div>
                    </div>
                    {p.explanation && (
                      <p className="mt-1.5 text-xs" style={{color: 'var(--text-secondary)'}}>
                        {p.explanation}
                      </p>
                    )}
                    <pre
                      className="font-code mt-2 max-h-56 overflow-auto rounded-xl p-3 text-[11px]"
                      style={{backgroundColor: 'var(--bg-code)', color: 'var(--text-primary)'}}
                    >
                      {p.diff_text}
                    </pre>
                  </article>
                ))}
              </div>
            </section>
          )}

          {/* MEMORIA SQLite FTS5 */}
          {tab === 'memoria' && (
            <section className="calm-surface space-y-4 rounded-3xl p-5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h2 className="text-base font-bold" style={{color: 'var(--text-primary)'}}>
                  Memoria local (SQLite FTS5)
                </h2>
                <button
                  type="button"
                  onClick={handleExportMemory}
                  className="flex min-h-[38px] items-center gap-1.5 rounded-xl border px-3 text-xs font-semibold"
                  style={{borderColor: 'var(--border-hairline)', color: 'var(--accent-text)'}}
                >
                  <Download className="h-3.5 w-3.5" aria-hidden="true" />
                  Exportar JSON
                </button>
              </div>

              <form onSubmit={handleSearchMemory} className="flex gap-2">
                <input
                  type="search"
                  value={memQuery}
                  onChange={(e) => setMemQuery(e.target.value)}
                  placeholder="Buscar en memoria (FTS5)…"
                  className="min-h-[40px] flex-1 rounded-xl border px-3 text-xs"
                  style={{backgroundColor: 'var(--bg-surface)', borderColor: 'var(--border-hairline)', color: 'var(--text-primary)'}}
                />
                <button
                  type="submit"
                  className="flex min-h-[40px] items-center gap-1.5 rounded-xl px-3.5 text-xs font-bold text-white"
                  style={{backgroundColor: 'var(--accent)'}}
                >
                  <Search className="h-3.5 w-3.5" aria-hidden="true" />
                  Buscar
                </button>
              </form>

              <form onSubmit={handleAddMemory} className="grid grid-cols-1 gap-2 rounded-2xl border p-3 sm:grid-cols-[1fr_2fr_auto]" style={{backgroundColor: 'var(--bg-subtle)', borderColor: 'var(--border-hairline)'}}>
                <input
                  type="text"
                  value={newMemTitle}
                  onChange={(e) => setNewMemTitle(e.target.value)}
                  placeholder="Título o preferencia"
                  className="min-h-[38px] rounded-lg border px-2.5 text-xs"
                  style={{backgroundColor: 'var(--bg-surface)', borderColor: 'var(--border-hairline)', color: 'var(--text-primary)'}}
                />
                <input
                  type="text"
                  value={newMemContent}
                  onChange={(e) => setNewMemContent(e.target.value)}
                  placeholder="Contenido (las claves se ocultan automáticamente)"
                  className="min-h-[38px] rounded-lg border px-2.5 text-xs"
                  style={{backgroundColor: 'var(--bg-surface)', borderColor: 'var(--border-hairline)', color: 'var(--text-primary)'}}
                />
                <button
                  type="submit"
                  className="min-h-[38px] rounded-lg px-3 text-xs font-bold text-white"
                  style={{backgroundColor: 'var(--accent)'}}
                >
                  Guardar
                </button>
              </form>

              <ul className="space-y-2">
                {memories.map((m) => (
                  <li
                    key={m.id}
                    className="flex flex-wrap items-start justify-between gap-2 rounded-2xl border p-3 text-xs"
                    style={{backgroundColor: 'var(--bg-subtle)', borderColor: 'var(--border-hairline)'}}
                  >
                    <div className="min-w-0 flex-1">
                      <p className="font-bold" style={{color: 'var(--text-primary)'}}>
                        [{m.kind}] {m.title}{' '}
                        <span className="font-code font-normal" style={{color: 'var(--text-muted)'}}>
                          · peso {m.weight}
                        </span>
                      </p>
                      <p className="mt-1" style={{color: 'var(--text-secondary)'}}>
                        {m.content}
                      </p>
                    </div>
                    <div className="flex gap-1.5">
                      <button
                        type="button"
                        onClick={async () => {
                          const updated = await agentUpdateMemory(token, m.id, {feedback: 'accept'});
                          setMemories((prev) => prev.map((x) => (x.id === m.id ? updated : x)));
                        }}
                        aria-label="Dar más peso a esta memoria"
                        className="rounded-lg border px-2 py-1 text-xs"
                        style={{borderColor: 'var(--border-hairline)', color: 'var(--success-text)'}}
                      >
                        + Peso
                      </button>
                      <button
                        type="button"
                        onClick={async () => {
                          await agentDeleteMemory(token, m.id);
                          setMemories((prev) => prev.filter((x) => x.id !== m.id));
                        }}
                        aria-label="Borrar memoria"
                        className="rounded-lg border px-2 py-1 text-xs"
                        style={{borderColor: 'var(--border-hairline)', color: 'var(--danger-text)'}}
                      >
                        <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                      </button>
                    </div>
                  </li>
                ))}
              </ul>

              <div className="flex flex-wrap items-center gap-2 border-t pt-3" style={{borderColor: 'var(--border-hairline)'}}>
                <input
                  type="text"
                  value={clearConfirm}
                  onChange={(e) => setClearConfirm(e.target.value)}
                  placeholder='Escribe "BORRAR" para vaciar memoria'
                  className="min-h-[38px] rounded-lg border px-2.5 text-xs"
                  style={{backgroundColor: 'var(--bg-surface)', borderColor: 'var(--border-hairline)', color: 'var(--text-primary)'}}
                />
                <button
                  type="button"
                  disabled={clearConfirm !== 'BORRAR'}
                  onClick={async () => {
                    await agentClearMemories(token);
                    setMemories([]);
                    setClearConfirm('');
                    flash('ok', 'Memoria vaciada.');
                  }}
                  className="min-h-[38px] rounded-lg px-3 text-xs font-bold text-white disabled:opacity-45"
                  style={{backgroundColor: '#b91c1c'}}
                >
                  Borrar toda la memoria
                </button>
              </div>
            </section>
          )}

          {/* PREDICCIONES */}
          {tab === 'predicciones' && (
            <section className="calm-surface space-y-4 rounded-3xl p-5">
              <div>
                <h2 className="text-base font-bold" style={{color: 'var(--text-primary)'}}>
                  Predicciones (Markov + frecuencias)
                </h2>
                <p className="text-xs" style={{color: 'var(--text-secondary)'}}>
                  Aprendizaje incremental sobre tus acciones sin reentrenar el modelo. Aceptar aumenta el peso; descartar
                  lo reduce.
                </p>
              </div>
              {predictions.length === 0 ? (
                <p className="text-xs" style={{color: 'var(--text-muted)'}}>
                  Aún no hay suficientes acciones registradas.
                </p>
              ) : (
                <ul className="space-y-2.5">
                  {predictions.map((pr) => (
                    <li
                      key={`${pr.fromAction}-${pr.suggestedAction}`}
                      className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border p-3.5"
                      style={{backgroundColor: 'var(--bg-subtle)', borderColor: 'var(--border-hairline)'}}
                    >
                      <div>
                        <p className="text-sm font-bold" style={{color: 'var(--text-primary)'}}>
                          {pr.suggestedAction}{' '}
                          <span className="font-code text-xs" style={{color: 'var(--accent-text)'}}>
                            {pr.probability}%
                          </span>
                        </p>
                        <p className="text-xs" style={{color: 'var(--text-muted)'}}>
                          Tras «{pr.fromAction}» · {pr.source} · +{pr.accepted} / -{pr.rejected}
                        </p>
                      </div>
                      <div className="flex gap-2">
                        <button
                          type="button"
                          onClick={async () => {
                            setPredictions(
                              await agentSendPredictionFeedback(token, pr.fromAction, pr.suggestedAction, 'accept'),
                            );
                          }}
                          className="min-h-[34px] rounded-lg px-3 text-xs font-bold text-white"
                          style={{backgroundColor: '#0f766e'}}
                        >
                          Aceptar
                        </button>
                        <button
                          type="button"
                          onClick={async () => {
                            setPredictions(
                              await agentSendPredictionFeedback(token, pr.fromAction, pr.suggestedAction, 'reject'),
                            );
                          }}
                          className="min-h-[34px] rounded-lg border px-3 text-xs font-semibold"
                          style={{borderColor: 'var(--border-hairline)', color: 'var(--text-secondary)'}}
                        >
                          Descartar
                        </button>
                      </div>
                    </li>
                  ))}
                </ul>
              )}
            </section>
          )}

          {/* PERMISOS */}
          {tab === 'permisos' && (
            <section className="calm-surface space-y-5 rounded-3xl p-5">
              <div>
                <h2 className="text-base font-bold" style={{color: 'var(--text-primary)'}}>
                  Permisos y parámetros del modelo
                </h2>
                <p className="text-xs" style={{color: 'var(--text-secondary)'}}>
                  Solo tú puedes cambiar el nivel. Borrar datos, instalar programas, ejecutar comandos o cambiar seguridad
                  siempre requieren aprobación.
                </p>
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                {([1, 2, 3] as const).map((lvl) => (
                  <button
                    key={lvl}
                    type="button"
                    onClick={() => void handleSaveConfig({permissionLevel: lvl}, `Permiso cambiado a nivel ${lvl}.`)}
                    aria-pressed={status.permissionLevel === lvl}
                    className={`rounded-2xl border p-4 text-left ${FOCUS_RING}`}
                    style={{
                      backgroundColor: status.permissionLevel === lvl ? 'var(--accent-soft)' : 'var(--bg-subtle)',
                      borderColor: status.permissionLevel === lvl ? 'var(--accent)' : 'var(--border-hairline)',
                    }}
                  >
                    <p className="text-sm font-bold" style={{color: 'var(--text-primary)'}}>
                      {PERMISSION_LABELS[lvl].title}
                    </p>
                    <p className="mt-1 text-xs" style={{color: 'var(--text-secondary)'}}>
                      {PERMISSION_LABELS[lvl].desc}
                    </p>
                  </button>
                ))}
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                <div>
                  <label htmlFor="cfg-model" className="block text-xs font-semibold" style={{color: 'var(--text-secondary)'}}>
                    Modelo de Ollama
                  </label>
                  <input
                    id="cfg-model"
                    type="text"
                    value={modelDraft}
                    onChange={(e) => setModelDraft(e.target.value)}
                    className="font-code mt-1 min-h-[40px] w-full rounded-xl border px-3 text-xs"
                    style={{backgroundColor: 'var(--bg-surface)', borderColor: 'var(--border-hairline)', color: 'var(--text-primary)'}}
                  />
                </div>
                <div>
                  <label htmlFor="cfg-ctx" className="block text-xs font-semibold" style={{color: 'var(--text-secondary)'}}>
                    Contexto (tokens)
                  </label>
                  <input
                    id="cfg-ctx"
                    type="number"
                    min={1024}
                    max={16384}
                    step={512}
                    value={contextDraft}
                    onChange={(e) => setContextDraft(Number(e.target.value))}
                    className="font-code mt-1 min-h-[40px] w-full rounded-xl border px-3 text-xs"
                    style={{backgroundColor: 'var(--bg-surface)', borderColor: 'var(--border-hairline)', color: 'var(--text-primary)'}}
                  />
                </div>
                <div>
                  <label htmlFor="cfg-idle" className="block text-xs font-semibold" style={{color: 'var(--text-secondary)'}}>
                    Descargar modelo tras (min)
                  </label>
                  <input
                    id="cfg-idle"
                    type="number"
                    min={1}
                    max={60}
                    value={idleDraft}
                    onChange={(e) => setIdleDraft(Number(e.target.value))}
                    className="font-code mt-1 min-h-[40px] w-full rounded-xl border px-3 text-xs"
                    style={{backgroundColor: 'var(--bg-surface)', borderColor: 'var(--border-hairline)', color: 'var(--text-primary)'}}
                  />
                </div>
                <div>
                  <label htmlFor="cfg-code-model" className="block text-xs font-semibold" style={{color: 'var(--text-secondary)'}}>
                    Modelo Nivel 2 · código (opcional)
                  </label>
                  <input
                    id="cfg-code-model"
                    type="text"
                    placeholder="ej. qwen2.5-coder:7b"
                    value={codeModelDraft}
                    onChange={(e) => setCodeModelDraft(e.target.value)}
                    className="font-code mt-1 min-h-[40px] w-full rounded-xl border px-3 text-xs"
                    style={{backgroundColor: 'var(--bg-surface)', borderColor: 'var(--border-hairline)', color: 'var(--text-primary)'}}
                  />
                </div>
                <div>
                  <label htmlFor="cfg-loop-steps" className="block text-xs font-semibold" style={{color: 'var(--text-secondary)'}}>
                    Máx. pasos del bucle (1–6)
                  </label>
                  <input
                    id="cfg-loop-steps"
                    type="number"
                    min={1}
                    max={6}
                    value={maxLoopStepsDraft}
                    onChange={(e) => setMaxLoopStepsDraft(Number(e.target.value))}
                    className="font-code mt-1 min-h-[40px] w-full rounded-xl border px-3 text-xs"
                    style={{backgroundColor: 'var(--bg-surface)', borderColor: 'var(--border-hairline)', color: 'var(--text-primary)'}}
                  />
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-3">
                <label className="flex items-center gap-2 text-xs font-semibold" style={{color: 'var(--text-primary)'}}>
                  <input
                    type="checkbox"
                    checked={Boolean(status.internetEnabled)}
                    onChange={(e) =>
                      void handleSaveConfig(
                        {internetEnabled: e.target.checked},
                        e.target.checked ? 'Internet opcional encendido (solo lectura).' : 'Internet opcional apagado.',
                      )
                    }
                    className="h-4 w-4 accent-[var(--accent)]"
                  />
                  Internet opcional (apagado por defecto, nunca envía datos privados)
                </label>

                <button
                  type="button"
                  onClick={() =>
                    void handleSaveConfig({
                      model: modelDraft,
                      codeModel: codeModelDraft,
                      maxLoopSteps: maxLoopStepsDraft,
                      contextTokens: contextDraft,
                      idleMinutes: idleDraft,
                    })
                  }
                  className="min-h-[40px] rounded-xl px-4 text-xs font-bold text-white"
                  style={{backgroundColor: 'var(--accent)'}}
                >
                  Guardar parámetros
                </button>
              </div>
            </section>
          )}

          {/* CELULAR WI-FI */}
          {tab === 'celular' && (
            <section className="calm-surface space-y-4 rounded-3xl p-5">
              <h2 className="text-base font-bold" style={{color: 'var(--text-primary)'}}>
                Conectar tu celular por el Wi-Fi de casa
              </h2>
              <p className="text-xs leading-relaxed sm:text-sm" style={{color: 'var(--text-secondary)'}}>
                {networkInfo?.warning || 'No abras puertos del router hacia internet. Usa solo el Wi-Fi de casa.'}
              </p>
              {networkInfo && networkInfo.addresses.length > 0 ? (
                <ul className="space-y-2">
                  {networkInfo.addresses.map((addr) => (
                    <li
                      key={addr.url}
                      className="rounded-2xl border p-3.5"
                      style={{backgroundColor: 'var(--bg-subtle)', borderColor: 'var(--border-hairline)'}}
                    >
                      <p className="text-xs" style={{color: 'var(--text-muted)'}}>
                        Interfaz {addr.interface}
                      </p>
                      <p className="font-code mt-0.5 text-sm font-bold" style={{color: 'var(--accent-text)'}}>
                        {addr.url}
                      </p>
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="text-xs" style={{color: 'var(--text-muted)'}}>
                  No se detectó una IP de red Wi-Fi local. Verifica que el computador esté conectado a tu red de casa.
                </p>
              )}
            </section>
          )}
          </div>
        </div>
      )}
    </div>
  );
};
