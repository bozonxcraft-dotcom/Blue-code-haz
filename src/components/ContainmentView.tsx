import React, {useRef, useState} from 'react';
import {ToolCosmicIcon} from './ToolCosmicIcon';
import {
  ArrowLeft,
  Check,
  Copy,
  Download,
  FileText,
  HeartHandshake,
  LifeBuoy,
  MessageSquareText,
} from 'lucide-react';
import {
  DAMAGE_GUIDES,
  generateContextExport,
  generateHelpMessage,
  getDamageGuide,
  HOSTING_LABELS,
  type ContainmentState,
  type ContextSnapshot,
  type DamageKind,
  type HostingOption,
} from '../lib/containment';
import {copyToClipboard} from '../lib/clipboard';
import {downloadTextFile} from '../lib/storage';

interface ContainmentViewProps {
  state: ContainmentState;
  onChange: (next: ContainmentState) => void;
  snapshot: ContextSnapshot;
  onBack: () => void;
  onExportBackup: () => void;
  onEnterCalmMode: () => void;
  focusUrgent?: boolean;
}

const HOSTINGS: ReadonlyArray<HostingOption> = [
  'netlify',
  'cloudflare',
  'github-pages',
  'vercel',
  'otro',
];

export const ContainmentView: React.FC<ContainmentViewProps> = ({
  state,
  onChange,
  snapshot,
  onBack,
  onExportBackup,
  onEnterCalmMode,
}) => {
  const [section, setSection] = useState<'urgent' | 'context'>('urgent');
  const [contextOutput, setContextOutput] = useState<string>('');
  const [helpOutput, setHelpOutput] = useState<string>('');
  const [copiedKey, setCopiedKey] = useState<'context' | 'help' | null>(null);
  const [backupSaved, setBackupSaved] = useState(false);
  const urgentRef = useRef<HTMLElement | null>(null);

  const guide = getDamageGuide(state.selectedDamage);
  const checked = state.checkedSteps[state.selectedDamage] ?? [];
  const stepPct = guide.steps.length > 0 ? Math.round((checked.length / guide.steps.length) * 100) : 0;

  const update = (patch: Partial<ContainmentState>) => {
    onChange({...state, ...patch});
  };

  const toggleStep = (stepText: string) => {
    const nextList = checked.includes(stepText)
      ? checked.filter((s) => s !== stepText)
      : [...checked, stepText];
    update({
      checkedSteps: {...state.checkedSteps, [state.selectedDamage]: nextList},
    });
  };

  const copyText = async (text: string, key: 'context' | 'help') => {
    if (await copyToClipboard(text)) {
      setCopiedKey(key);
      window.setTimeout(() => setCopiedKey((prev) => (prev === key ? null : prev)), 2200);
    }
  };

  const handleBackupClick = () => {
    onExportBackup();
    setBackupSaved(true);
    window.setTimeout(() => setBackupSaved(false), 3200);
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
            <ToolCosmicIcon id="containment" cosmicPos="20% 66%" sizeClass="h-10 w-10" />
            <div className="min-w-0">
              <h1 className="cosmos-text-primary truncate text-xl font-bold tracking-tight sm:text-2xl">
                Contención / Ayuda
              </h1>
              <p className="text-xs" style={{color: 'var(--text-muted)'}}>
                Guarda tu trabajo, ordena el error en pasos y lleva tu contexto listo
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onEnterCalmMode}
            className="b3-tab-btn flex min-h-[42px] shrink-0 items-center gap-2 rounded-xl px-4 text-xs font-bold text-white whitespace-nowrap sm:text-sm"
            style={{backgroundColor: 'var(--accent)'}}
          >
            <HeartHandshake className="h-4 w-4 shrink-0" aria-hidden="true" />
            Modo tranquilo
          </button>
        </div>
      </header>

      <div
        role="tablist"
        aria-label="Opciones de contención"
        className="b3-hstrip mt-4 flex gap-1.5 rounded-2xl p-1.5"
        style={{backgroundColor: 'var(--bg-subtle)'}}
      >
        {(
          [
            {id: 'urgent', label: '1. Resolver lo urgente', Icon: LifeBuoy},
            {id: 'context', label: '2. Contexto para otra IA', Icon: FileText},
          ] as const
        ).map(({id, label, Icon}) => {
          const active = section === id;
          return (
            <button
              key={id}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => setSection(id)}
              className="b3-tab-btn flex min-h-[42px] shrink-0 items-center gap-2 rounded-xl px-4 text-xs font-semibold whitespace-nowrap sm:text-sm"
              style={{
                backgroundColor: active ? 'var(--accent)' : 'transparent',
                color: active ? '#FFFFFF' : 'var(--text-secondary)',
              }}
            >
              <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
              {label}
            </button>
          );
        })}
      </div>

      <div key={section} className="b3-panel-in mt-4">
        {section === 'urgent' ? (
          <section
            ref={urgentRef}
            id="lo-urgente"
            aria-label="Contención de errores"
            className="calm-surface rounded-2xl p-5 sm:p-6"
          >
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="text-base font-bold sm:text-lg" style={{color: 'var(--text-primary)'}}>
                  ¿Qué se dañó?
                </h2>
                <p className="mt-0.5 text-xs sm:text-sm" style={{color: 'var(--text-secondary)'}}>
                  Elige el problema para seguir un checklist corto paso a paso.
                </p>
              </div>
              <button
                type="button"
                onClick={handleBackupClick}
                className="b3-tab-btn flex min-h-[42px] items-center gap-2 rounded-xl border px-4 text-xs font-semibold whitespace-nowrap sm:text-sm"
                style={{
                  backgroundColor: 'var(--bg-canvas)',
                  borderColor: 'var(--border-strong)',
                  color: 'var(--accent-text)',
                }}
              >
                <Download className="h-4 w-4 shrink-0" aria-hidden="true" />
                Guardar copia de seguridad
              </button>
            </div>

            {backupSaved && (
              <p
                role="status"
                aria-live="polite"
                className="b3-panel-in mt-3 rounded-xl px-4 py-2.5 text-sm font-medium"
                style={{backgroundColor: 'var(--success-bg)', color: 'var(--success-text)'}}
              >
                Copia JSON guardada en tu equipo. Ya puedes revisar con calma sin miedo a perder nada.
              </p>
            )}

            <div className="mt-4 flex flex-wrap gap-2">
              {DAMAGE_GUIDES.map((item) => {
                const active = state.selectedDamage === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => update({selectedDamage: item.id as DamageKind})}
                    aria-pressed={active}
                    className="b3-tab-btn min-h-[40px] rounded-xl border px-3.5 text-xs font-semibold whitespace-nowrap sm:text-sm"
                    style={{
                      backgroundColor: active ? 'var(--accent)' : 'var(--bg-canvas)',
                      borderColor: active ? 'var(--accent)' : 'var(--border-hairline)',
                      color: active ? '#FFFFFF' : 'var(--text-primary)',
                    }}
                  >
                    {item.label}
                  </button>
                );
              })}
            </div>

            <div
              key={state.selectedDamage}
              className="b3-panel-in mt-5 rounded-2xl p-4 sm:p-5"
              style={{backgroundColor: 'var(--bg-subtle)'}}
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h3 className="text-base font-bold" style={{color: 'var(--text-primary)'}}>
                    Checklist: {guide.label}
                  </h3>
                  <p className="mt-0.5 text-xs sm:text-sm" style={{color: 'var(--text-secondary)'}}>
                    {guide.summary}
                  </p>
                </div>
                <span className="font-code text-xs font-bold" style={{color: 'var(--accent-text)'}}>
                  {checked.length}/{guide.steps.length} · {stepPct}%
                </span>
              </div>

              <div className="mt-3 h-1.5 w-full overflow-hidden rounded-full" style={{backgroundColor: 'var(--bg-surface)'}}>
                <div
                  className="b3-progress-smooth h-full rounded-full"
                  style={{
                    width: `${stepPct}%`,
                    backgroundColor: stepPct === 100 ? 'var(--success-text)' : 'var(--accent)',
                  }}
                />
              </div>

              <ol className="mt-4 space-y-2">
                {guide.steps.map((stepText) => {
                  const isDone = checked.includes(stepText);
                  return (
                    <li key={stepText}>
                      <button
                        type="button"
                        onClick={() => toggleStep(stepText)}
                        aria-pressed={isDone}
                        className="b3-card-lift flex min-h-[44px] w-full items-start gap-3 rounded-xl border px-3.5 py-2.5 text-left text-sm"
                        style={{
                          backgroundColor: isDone ? 'var(--success-bg)' : 'var(--bg-surface)',
                          borderColor: isDone ? 'var(--success-text)' : 'var(--border-hairline)',
                          color: isDone ? 'var(--success-text)' : 'var(--text-primary)',
                        }}
                      >
                        <span
                          className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-md border"
                          style={{
                            backgroundColor: isDone ? 'var(--success-text)' : 'transparent',
                            borderColor: isDone ? 'var(--success-text)' : 'var(--border-strong)',
                            color: '#FFFFFF',
                          }}
                        >
                          {isDone && <Check className="h-3.5 w-3.5" aria-hidden="true" />}
                        </span>
                        <span className={isDone ? 'line-through opacity-90' : ''}>{stepText}</span>
                      </button>
                    </li>
                  );
                })}
              </ol>

              <div className="mt-4 flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() => setHelpOutput(generateHelpMessage(state))}
                  className="b3-tab-btn flex min-h-[44px] items-center gap-2 rounded-xl px-5 text-sm font-semibold text-white"
                  style={{backgroundColor: 'var(--accent)'}}
                >
                  <MessageSquareText className="h-4 w-4 shrink-0" aria-hidden="true" />
                  Generar mensaje de ayuda
                </button>
                {helpOutput && (
                  <button
                    type="button"
                    onClick={() => void copyText(helpOutput, 'help')}
                    className="b3-tab-btn flex min-h-[44px] items-center gap-2 rounded-xl border px-4 text-sm font-semibold"
                    style={{
                      backgroundColor: 'var(--bg-surface)',
                      borderColor: 'var(--border-hairline)',
                      color: 'var(--text-primary)',
                    }}
                  >
                    {copiedKey === 'help' ? <Check className="h-4 w-4" style={{color: 'var(--success-text)'}} aria-hidden="true" /> : <Copy className="h-4 w-4" aria-hidden="true" />}
                    {copiedKey === 'help' ? 'Copiado' : 'Copiar mensaje'}
                  </button>
                )}
              </div>

              {helpOutput && (
                <textarea
                  readOnly
                  value={helpOutput}
                  rows={8}
                  aria-label="Mensaje de ayuda listo para copiar"
                  className="b3-panel-in font-code mt-4 w-full rounded-xl border p-3.5 text-xs leading-relaxed sm:text-sm"
                  style={{
                    backgroundColor: 'var(--bg-code)',
                    borderColor: 'var(--border-hairline)',
                    color: 'var(--text-primary)',
                  }}
                />
              )}
            </div>
          </section>
        ) : (
          <div className="grid grid-cols-1 items-start gap-5 lg:grid-cols-[minmax(0,1fr)_360px]">
            <section aria-label="Caja de contexto para otras IA" className="calm-surface rounded-2xl p-5 sm:p-6">
              <h2 className="text-base font-bold sm:text-lg" style={{color: 'var(--text-primary)'}}>
                Caja de contexto para otras IA
              </h2>
              <p className="mt-1 text-xs sm:text-sm" style={{color: 'var(--text-secondary)'}}>
                Resumen listo para copiar y pegar sin empezar desde cero.
              </p>

              <div className="mt-4 grid grid-cols-1 gap-3.5 sm:grid-cols-3">
                <label className="block">
                  <span className="mb-1 block text-xs font-semibold" style={{color: 'var(--text-secondary)'}}>Proyecto</span>
                  <input
                    id="ctx-project"
                    type="text"
                    value={state.projectName}
                    onChange={(e) => update({projectName: e.target.value})}
                    className="min-h-[42px] w-full rounded-xl border px-3 text-sm"
                    style={fieldStyle}
                  />
                </label>
                <label className="block">
                  <span className="mb-1 block text-xs font-semibold" style={{color: 'var(--text-secondary)'}}>Fase actual</span>
                  <input
                    id="ctx-phase"
                    type="text"
                    value={state.currentPhase}
                    onChange={(e) => update({currentPhase: e.target.value})}
                    className="min-h-[42px] w-full rounded-xl border px-3 text-sm"
                    style={fieldStyle}
                  />
                </label>
                <label className="block">
                  <span className="mb-1 block text-xs font-semibold" style={{color: 'var(--text-secondary)'}}>Hosting</span>
                  <select
                    id="ctx-hosting"
                    value={state.hosting}
                    onChange={(e) => update({hosting: e.target.value as HostingOption})}
                    className="min-h-[42px] w-full rounded-xl border px-3 text-sm"
                    style={fieldStyle}
                  >
                    {HOSTINGS.map((h) => (
                      <option key={h} value={h}>{HOSTING_LABELS[h]}</option>
                    ))}
                  </select>
                </label>
              </div>

              <div className="mt-3.5 grid grid-cols-1 gap-3.5 sm:grid-cols-2">
                <label className="block">
                  <span className="mb-1 block text-xs font-semibold" style={{color: 'var(--text-secondary)'}}>Qué falta por terminar</span>
                  <textarea
                    id="ctx-pending"
                    rows={3}
                    value={state.pendingWork}
                    onChange={(e) => update({pendingWork: e.target.value})}
                    placeholder="Ej: conectar mi dominio..."
                    className="w-full rounded-xl border p-3 text-sm"
                    style={fieldStyle}
                  />
                </label>
                <label className="block">
                  <span className="mb-1 block text-xs font-semibold" style={{color: 'var(--text-secondary)'}}>Error actual</span>
                  <textarea
                    id="ctx-error"
                    rows={3}
                    value={state.currentError}
                    onChange={(e) => update({currentError: e.target.value})}
                    placeholder="Ej: Error 404 al recargar..."
                    className="w-full rounded-xl border p-3 text-sm"
                    style={fieldStyle}
                  />
                </label>
              </div>

              <label className="mt-3.5 block">
                <span className="mb-1 block text-xs font-semibold" style={{color: 'var(--text-secondary)'}}>Qué ya intentaste</span>
                <textarea
                  id="ctx-tried"
                  rows={2}
                  value={state.alreadyTried}
                  onChange={(e) => update({alreadyTried: e.target.value})}
                  placeholder="Ej: volví a subir la carpeta dist, borré caché..."
                  className="w-full rounded-xl border p-3 text-sm"
                  style={fieldStyle}
                />
              </label>
            </section>

            <aside className="calm-surface rounded-2xl p-5 lg:sticky lg:top-20">
              <button
                type="button"
                onClick={() => setContextOutput(generateContextExport(state, snapshot))}
                className="b3-tab-btn flex min-h-[46px] w-full items-center justify-center gap-2 rounded-xl px-5 text-sm font-bold text-white"
                style={{backgroundColor: 'var(--accent)'}}
              >
                <FileText className="h-4 w-4 shrink-0" aria-hidden="true" />
                Exportar mi contexto
              </button>

              {contextOutput && (
                <div className="b3-panel-in mt-3 space-y-2.5">
                  <div className="flex gap-2">
                    <button
                      type="button"
                      onClick={() => void copyText(contextOutput, 'context')}
                      className="b3-tab-btn flex min-h-[40px] flex-1 items-center justify-center gap-1.5 rounded-xl border px-3 text-xs font-semibold"
                      style={{
                        backgroundColor: 'var(--bg-canvas)',
                        borderColor: 'var(--border-hairline)',
                        color: 'var(--text-primary)',
                      }}
                    >
                      {copiedKey === 'context' ? <Check className="h-3.5 w-3.5" style={{color: 'var(--success-text)'}} aria-hidden="true" /> : <Copy className="h-3.5 w-3.5" aria-hidden="true" />}
                      {copiedKey === 'context' ? 'Copiado' : 'Copiar'}
                    </button>
                    <button
                      type="button"
                      onClick={() => downloadTextFile('contexto-blue-codet.txt', contextOutput, 'text/plain')}
                      className="b3-tab-btn flex min-h-[40px] flex-1 items-center justify-center gap-1.5 rounded-xl border px-3 text-xs font-semibold"
                      style={{
                        backgroundColor: 'var(--bg-canvas)',
                        borderColor: 'var(--border-hairline)',
                        color: 'var(--text-primary)',
                      }}
                    >
                      <Download className="h-3.5 w-3.5" aria-hidden="true" />
                      .txt
                    </button>
                  </div>
                  <textarea
                    readOnly
                    value={contextOutput}
                    rows={12}
                    aria-label="Contexto exportado listo para copiar"
                    className="font-code w-full rounded-xl border p-3 text-xs leading-relaxed"
                    style={fieldStyle}
                  />
                </div>
              )}
            </aside>
          </div>
        )}
      </div>
    </div>
  );
};

const fieldStyle: React.CSSProperties = {
  backgroundColor: 'var(--bg-code)',
  borderColor: 'var(--border-hairline)',
  color: 'var(--text-primary)',
};
