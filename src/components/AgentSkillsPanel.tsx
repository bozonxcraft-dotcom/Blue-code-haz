import React, {useMemo, useState} from 'react';
import {Calculator, ShieldCheck, Wrench} from 'lucide-react';
import {
  AGENT_EFFECTIVENESS_UPGRADES,
  ALL_AGENT_TOOLS,
  getEffectiveToolStatus,
  type AgentToolSpec,
  type ToolCategory,
} from '../lib/agentRegistry';

interface AgentSkillsPanelProps {
  /** true solo cuando el servidor local y Ollama responden en el PC de casa */
  connected: boolean;
  permissionLevel?: 1 | 2 | 3;
  internetEnabled?: boolean;
}

const FILTER_OPTIONS: ReadonlyArray<{id: 'all' | ToolCategory; label: string}> = [
  {id: 'all', label: 'Todas'},
  {id: 'habilidad', label: 'Habilidades'},
  {id: 'herramienta', label: 'Herramientas Blue Codet'},
  {id: 'sistema', label: 'Sistema local'},
];

const FOCUS_RING =
  'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent)]';

function badgeStyle(tone: 'dormant' | 'active' | 'locked' | 'pending'): React.CSSProperties {
  if (tone === 'active') {
    return {backgroundColor: 'var(--success-bg)', color: 'var(--success-text)'};
  }
  if (tone === 'locked' || tone === 'pending') {
    return {backgroundColor: 'var(--warning-bg)', color: 'var(--warning-text)'};
  }
  return {backgroundColor: 'var(--bg-surface)', color: 'var(--text-muted)'};
}

function renderIcon(tool: AgentToolSpec) {
  if (tool.id === 'skill_cyber_defense') {
    return <ShieldCheck className="h-4 w-4 shrink-0" style={{color: 'var(--accent-text)'}} aria-hidden="true" />;
  }
  if (tool.id === 'skill_calc_algorithms') {
    return <Calculator className="h-4 w-4 shrink-0" style={{color: 'var(--accent-text)'}} aria-hidden="true" />;
  }
  return <Wrench className="h-4 w-4 shrink-0" style={{color: 'var(--text-muted)'}} aria-hidden="true" />;
}

export const AgentSkillsPanel: React.FC<AgentSkillsPanelProps> = ({
  connected,
  permissionLevel = 1,
  internetEnabled = false,
}) => {
  const [filter, setFilter] = useState<'all' | ToolCategory>('all');

  const items = useMemo(
    () =>
      filter === 'all'
        ? ALL_AGENT_TOOLS
        : ALL_AGENT_TOOLS.filter((t) => t.category === filter),
    [filter],
  );

  return (
    <section
      aria-label="Habilidades y herramientas registradas del agente"
      className="calm-surface space-y-5 rounded-3xl p-5 sm:p-7"
    >
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 className="text-lg font-bold sm:text-xl" style={{color: 'var(--text-primary)'}}>
            Habilidades y herramientas registradas
          </h2>
          <p className="mt-1 text-xs leading-relaxed sm:text-sm" style={{color: 'var(--text-secondary)'}}>
            {connected
              ? `Conexión activa con el computador de casa. Permiso actual: nivel ${permissionLevel}. Las acciones sensibles siempre piden tu aprobación.`
              : 'Agente dormido: todas las habilidades y herramientas están desactivadas hasta conectar el servidor local y Ollama. No se simulan respuestas ni resultados.'}
          </p>
        </div>

        <span
          className="rounded-xl border px-3 py-1.5 text-xs font-bold whitespace-nowrap"
          style={{
            backgroundColor: connected ? 'var(--success-bg)' : 'var(--bg-subtle)',
            borderColor: connected ? 'var(--success-text)' : 'var(--border-hairline)',
            color: connected ? 'var(--success-text)' : 'var(--text-secondary)',
          }}
        >
          {connected ? 'Conectado al PC' : 'Agente dormido'}
        </span>
      </div>

      {/* Filtros */}
      <div
        role="group"
        aria-label="Filtrar habilidades y herramientas"
        className="flex flex-wrap gap-1.5 rounded-2xl p-1"
        style={{backgroundColor: 'var(--bg-subtle)'}}
      >
        {FILTER_OPTIONS.map((opt) => (
          <button
            key={opt.id}
            type="button"
            onClick={() => setFilter(opt.id)}
            aria-pressed={filter === opt.id}
            className={`min-h-[38px] rounded-xl px-3 text-xs font-semibold transition-colors ${FOCUS_RING}`}
            style={{
              backgroundColor: filter === opt.id ? 'var(--bg-surface)' : 'transparent',
              color: filter === opt.id ? 'var(--accent-text)' : 'var(--text-secondary)',
            }}
          >
            {opt.label}
          </button>
        ))}
      </div>

      {/* Lista de habilidades y herramientas (todas desactivadas mientras no haya conexión) */}
      <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
        {items.map((tool) => {
          const st = getEffectiveToolStatus(tool, connected, permissionLevel, internetEnabled);
          return (
            <article
              key={tool.id}
              aria-disabled={!connected}
              className="flex flex-col justify-between gap-3 rounded-2xl border p-4 transition-opacity"
              style={{
                backgroundColor: 'var(--bg-subtle)',
                borderColor:
                  tool.category === 'habilidad' ? 'var(--border-strong)' : 'var(--border-hairline)',
                opacity: connected ? 1 : 0.88,
              }}
            >
              <div className="space-y-2">
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div className="flex items-center gap-2">
                    {renderIcon(tool)}
                    <h3 className="text-sm font-bold" style={{color: 'var(--text-primary)'}}>
                      {tool.name}
                    </h3>
                  </div>
                  <span
                    className="rounded-lg border px-2 py-0.5 text-[11px] font-semibold whitespace-nowrap"
                    style={{
                      ...badgeStyle(st.tone),
                      borderColor: 'var(--border-hairline)',
                    }}
                  >
                    {st.badge}
                  </span>
                </div>

                <p className="text-xs leading-relaxed" style={{color: 'var(--text-secondary)'}}>
                  {tool.purpose}
                </p>

                <p className="text-[11px]" style={{color: 'var(--text-muted)'}}>
                  <strong style={{color: 'var(--text-secondary)'}}>Datos que pide:</strong> {tool.inputs}
                </p>

                {tool.limits && (
                  <p className="text-[11px] leading-snug" style={{color: 'var(--warning-text)'}}>
                    {tool.limits}
                  </p>
                )}
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2 border-t pt-2.5 text-[11px]" style={{borderColor: 'var(--border-hairline)', color: 'var(--text-muted)'}}>
                <span>Permiso mínimo: nivel {tool.minPermission}</span>
                <span>{tool.requiresApproval ? 'Siempre requiere aprobación' : 'Solo lectura / local'}</span>
              </div>
            </article>
          );
        })}
      </div>

      <p className="text-xs" style={{color: 'var(--text-muted)'}}>
        Total registrado: {ALL_AGENT_TOOLS.length} entradas ({items.length} visibles). Toda función nueva de Blue Codet
        se añade a este registro y respeta tus permisos.
      </p>

      {/* 6 mejoras de efectividad de bajo consumo */}
      <div
        className="space-y-3 border-t pt-5"
        style={{borderColor: 'var(--border-hairline)'}}
      >
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h3 className="text-base font-bold" style={{color: 'var(--text-primary)'}}>
              Mejoras de efectividad (bajo consumo)
            </h3>
            <p className="mt-0.5 text-xs" style={{color: 'var(--text-secondary)'}}>
              Optimizaciones pensadas para aprovechar mejor un modelo local pequeño en 8 GB de RAM.
            </p>
          </div>
          <span
            className="rounded-lg border px-2.5 py-1 text-[11px] font-semibold whitespace-nowrap"
            style={{
              ...badgeStyle(connected ? 'active' : 'dormant'),
              borderColor: 'var(--border-hairline)',
            }}
          >
            {connected ? 'Activas en el PC' : 'Disponible al conectar'}
          </span>
        </div>

        <div className="grid grid-cols-1 gap-2.5 md:grid-cols-2">
          {AGENT_EFFECTIVENESS_UPGRADES.map((up) => (
            <article
              key={up.id}
              aria-disabled={!connected}
              className="rounded-2xl border p-3.5"
              style={{
                backgroundColor: 'var(--bg-subtle)',
                borderColor: 'var(--border-hairline)',
                opacity: connected ? 1 : 0.88,
              }}
            >
              <div className="flex items-start justify-between gap-2">
                <h4 className="text-xs font-bold sm:text-sm" style={{color: 'var(--text-primary)'}}>
                  {up.title}
                </h4>
                <span
                  className="rounded-lg border px-2 py-0.5 text-[10px] font-semibold whitespace-nowrap"
                  style={{
                    ...badgeStyle(connected ? 'active' : 'dormant'),
                    borderColor: 'var(--border-hairline)',
                  }}
                >
                  {connected ? 'Activa' : 'Disponible al conectar'}
                </span>
              </div>
              <p className="mt-1.5 text-xs leading-relaxed" style={{color: 'var(--text-secondary)'}}>
                {up.description}
              </p>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
};
