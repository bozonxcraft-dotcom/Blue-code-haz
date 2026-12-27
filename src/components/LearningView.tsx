import React, {useMemo, useState} from 'react';
import {
  ArrowLeft,
  ArrowRight,
  BookOpen,
  CalendarClock,
  CheckCircle2,
  Hammer,
  Search,
  Sun,
} from 'lucide-react';
import {HowToUseSection} from './HowToUseSection';
import {ToolCosmicIcon} from './ToolCosmicIcon';
import type {AdaptiveLevel} from '../lib/adaptive';
import newFeaturesData from '../data/learning-knowledge.json';
import {
  getCurriculumForLevel,
  getLevelUpProgress,
  type CurriculumMission,
} from '../lib/curriculum';
import {
  buildProgressHeadline,
  getDueReviewCards,
  getEncouragingMessage,
  getSkillStatusText,
  getTodayChallenge,
  getUpcomingReviewList,
  searchPlainTerms,
  SKILL_LABELS,
  todayKey,
  type LearningState,
  type PlainTerm,
  type PracticeMission,
  type SkillKey,
} from '../lib/learning';
import type {AppView} from './AppHeader';

interface LearningViewProps {
  state: LearningState;
  level: AdaptiveLevel;
  levelUpBanner?: string | null;
  onDismissLevelUp?: () => void;
  onBack: () => void;
  onStartMission: (mission: PracticeMission | CurriculumMission) => void;
  onCompleteDaily: () => void;
  onNavigateTool: (view: Exclude<AppView, 'home' | 'learn'>) => void;
  onAnswerReview: (cardId: string, gotIt: boolean) => number;
  onOpenTerm: (term: PlainTerm) => void;
}

const CORE_SKILLS: ReadonlyArray<SkillKey> = ['html', 'qr', 'security', 'legal'];
const EXTRA_SKILLS: ReadonlyArray<SkillKey> = ['format'];

export const LearningView: React.FC<LearningViewProps> = ({
  state,
  level,
  levelUpBanner,
  onDismissLevelUp,
  onBack,
  onStartMission,
  onCompleteDaily,
  onNavigateTool,
  onAnswerReview,
  onOpenTerm,
}) => {
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedTermId, setSelectedTermId] = useState<string | null>(null);
  const [showAnswer, setShowAnswer] = useState(false);
  const [reviewFeedback, setReviewFeedback] = useState<string | null>(null);
  const [dailyCheer, setDailyCheer] = useState<string | null>(null);
  const [newFilter, setNewFilter] = useState<'all' | 'controladores' | 'agente'>('all');
  const [activeSection, setActiveSection] = useState<'today' | 'missions' | 'review' | 'translate' | 'guides'>('today');

  const filteredNewLessons = useMemo(
    () => (newFilter === 'all' ? newFeaturesData : newFeaturesData.filter((x) => x.group === newFilter)),
    [newFilter],
  );

  const today = todayKey();
  const daily = useMemo(() => getTodayChallenge(), []);
  const dailyDone = state.completedDailyDates.includes(today);
  const curriculum = useMemo(() => getCurriculumForLevel(level), [level]);
  const levelUp = useMemo(
    () => getLevelUpProgress(level, state.completedMissions),
    [level, state.completedMissions],
  );

  const coreScores = useMemo(
    () => ({
      html: state.skillScores.html ?? 0,
      qr: state.skillScores.qr ?? 0,
      format: state.skillScores.format ?? 0,
      security: state.skillScores.security ?? 0,
      legal: state.skillScores.legal ?? 0,
    }),
    [state.skillScores],
  );

  const progressHeadline = useMemo(() => {
    const coreOnly: Record<SkillKey, number> = {
      ...coreScores,
    };
    const entries: Array<[SkillKey, number]> = CORE_SKILLS.map((k) => [k, coreOnly[k]]);
    entries.sort((a, b) => b[1] - a[1]);
    const [topSkill, topVal] = entries[0];
    const [lowSkill, lowVal] = entries[entries.length - 1];
    if (topVal === lowVal) {
      return buildProgressHeadline(coreOnly);
    }
    const topPart =
      topVal >= 80
        ? `Ya dominas ${SKILL_LABELS[topSkill]}`
        : `Vas en ${Math.round(topVal)}% en ${SKILL_LABELS[topSkill]}`;
    const lowPart = lowVal >= 80 ? 'todo va muy parejo' : `te falta ${SKILL_LABELS[lowSkill]}`;
    return `${topPart}, ${lowPart}.`;
  }, [coreScores]);

  const levelLessons = curriculum.lessons;

  const dueCards = useMemo(() => getDueReviewCards(state), [state]);
  const currentCard = dueCards[0] ?? null;
  const upcomingList = useMemo(() => getUpcomingReviewList(state), [state]);

  const filteredTerms = useMemo(() => searchPlainTerms(searchTerm), [searchTerm]);

  const activeInlineTerm = useMemo(() => {
    const trimmed = searchTerm.trim();
    if (selectedTermId) {
      const explicit = filteredTerms.find((t) => t.id === selectedTermId);
      if (explicit) return explicit;
    }
    if (trimmed.length > 0 && filteredTerms.length > 0) {
      return filteredTerms[0];
    }
    return null;
  }, [filteredTerms, searchTerm, selectedTermId]);

  const handleCompleteDailyClick = () => {
    if (dailyDone) return;
    onCompleteDaily();
    setDailyCheer(getEncouragingMessage(state.completedDailyDates.length));
  };

  const handleReviewChoice = (gotIt: boolean) => {
    if (!currentCard) return;
    const waitDays = onAnswerReview(currentCard.id, gotIt);
    setShowAnswer(false);
    setReviewFeedback(
      gotIt
        ? `¡Bien! Volverá tranquilamente en ${waitDays} ${waitDays === 1 ? 'día' : 'días'}.`
        : `Sin afán. Lo guardo para mostrártelo en ${waitDays} días, sin presión.`,
    );
    window.setTimeout(() => setReviewFeedback(null), 4000);
  };

  const sectionTabs: ReadonlyArray<{id: 'today' | 'missions' | 'review' | 'translate' | 'guides'; label: string; meta: string}> = [
    {id: 'today', label: 'Hoy', meta: dailyDone ? 'Hecho' : 'Pendiente'},
    {id: 'missions', label: 'Rutas', meta: `${levelLessons.length} retos`},
    {id: 'review', label: 'Repasos', meta: `${dueCards.length} hoy`},
    {id: 'translate', label: 'Traductor', meta: 'Fácil'},
    {id: 'guides', label: 'Guías', meta: `${newFeaturesData.length}`},
  ];

  return (
    <div className="mx-auto w-full max-w-6xl px-4 py-4 sm:px-6 sm:py-6">
      <div
        className="cosmic-header-banner rounded-2xl px-4 py-3.5 sm:px-5 sm:py-4"
        style={{'--cosmic-pos': '62% 34%'} as React.CSSProperties}
      >
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={onBack}
              className="flex min-h-[44px] items-center gap-2 rounded-xl border px-3.5 text-sm font-medium whitespace-nowrap"
              style={{
                backgroundColor: 'var(--bg-surface)',
                borderColor: 'var(--border-hairline)',
                color: 'var(--text-primary)',
              }}
            >
              <ArrowLeft className="h-4 w-4 shrink-0" aria-hidden="true" />
              Inicio
            </button>
            <ToolCosmicIcon id="learn" cosmicPos="62% 32%" sizeClass="h-11 w-11" />
            <div>
              <h1
                className="text-xl font-bold tracking-tight sm:text-2xl"
                style={{color: 'var(--text-primary)'}}
              >
                Aprende
              </h1>
              <p className="text-xs" style={{color: 'var(--text-secondary)'}}>
                Nivel <strong style={{color: 'var(--accent-text)'}}>{curriculum.label}</strong> · {curriculum.stepRuleLabel}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-4">
            <div className="text-right">
              <p className="font-code text-sm font-bold tabular-nums" style={{color: 'var(--accent-text)'}}>
                {state.points} pts
              </p>
              <p className="font-code text-[11px] tabular-nums" style={{color: 'var(--text-muted)'}}>
                Nivel {levelUp.percent}%
              </p>
            </div>
          </div>
        </div>
      </div>

      {levelUpBanner && (
        <div
          role="status"
          aria-live="polite"
          className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-2xl border px-5 py-3.5 text-sm font-semibold"
          style={{
            backgroundColor: 'var(--success-bg)',
            borderColor: 'var(--success-text)',
            color: 'var(--success-text)',
          }}
        >
          <span>{levelUpBanner}</span>
          {onDismissLevelUp && (
            <button
              type="button"
              onClick={onDismissLevelUp}
              className="text-xs underline"
            >
              Entendido
            </button>
          )}
        </div>
      )}

      {/* Pestañas compactas en móvil */}
      <nav
        role="tablist"
        aria-label="Secciones de Aprende"
        className="b3-hstrip mt-3 flex gap-1.5 rounded-2xl border p-1.5 lg:hidden"
        style={{backgroundColor: 'var(--bg-subtle)', borderColor: 'var(--border-hairline)'}}
      >
        {sectionTabs.map((tab) => {
          const active = activeSection === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => setActiveSection(tab.id)}
              className="min-h-[42px] shrink-0 rounded-xl px-3.5 text-sm font-semibold whitespace-nowrap transition-colors"
              style={{
                backgroundColor: active ? 'var(--bg-surface)' : 'transparent',
                color: active ? 'var(--accent-text)' : 'var(--text-secondary)',
                border: active ? '1px solid var(--border-strong)' : '1px solid transparent',
              }}
            >
              {tab.label}
            </button>
          );
        })}
      </nav>

      {/* Estructura tipo Academia: menú lateral fijo en escritorio + un solo espacio abierto */}
      <div className="mt-4 grid grid-cols-1 items-start gap-5 lg:grid-cols-[248px_minmax(0,1fr)]">
        <aside className="hidden space-y-3 lg:sticky lg:top-20 lg:block">
          <nav
            role="tablist"
            aria-label="Menú lateral de Aprende"
            className="calm-surface rounded-2xl p-2"
          >
            <p className="px-3 py-1.5 text-[11px] font-semibold" style={{color: 'var(--text-muted)'}}>
              Áreas de estudio
            </p>
            <div className="space-y-1">
              {sectionTabs.map((tab) => {
                const active = activeSection === tab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    role="tab"
                    aria-selected={active}
                    onClick={() => setActiveSection(tab.id)}
                    className="flex min-h-[44px] w-full items-center justify-between gap-2 rounded-xl px-3 text-left text-sm font-semibold transition-colors"
                    style={{
                      backgroundColor: active ? 'var(--accent-soft)' : 'transparent',
                      color: active ? 'var(--accent-text)' : 'var(--text-primary)',
                    }}
                  >
                    <span>{tab.label}</span>
                    <span className="font-code text-[11px] font-normal tabular-nums" style={{color: active ? 'var(--accent-text)' : 'var(--text-muted)'}}>
                      {tab.meta}
                    </span>
                  </button>
                );
              })}
            </div>
          </nav>

          {/* Resumen compacto de habilidades en el lateral */}
          <section aria-label="Resumen de progreso" className="calm-surface rounded-2xl p-3.5">
            <div className="flex items-baseline justify-between gap-2">
              <p className="text-xs font-bold" style={{color: 'var(--text-primary)'}}>Tu avance</p>
              <span className="font-code text-xs font-bold tabular-nums" style={{color: 'var(--accent-text)'}}>
                {levelUp.percent}%
              </span>
            </div>
            <div className="mt-2.5 space-y-2">
              {CORE_SKILLS.map((skill) => {
                const val = Math.round(coreScores[skill]);
                return (
                  <div key={skill}>
                    <div className="flex justify-between text-[11px]">
                      <span style={{color: 'var(--text-secondary)'}}>{SKILL_LABELS[skill]}</span>
                      <span className="font-code tabular-nums" style={{color: 'var(--text-muted)'}}>{val}%</span>
                    </div>
                    <div className="mt-1 h-1.5 w-full overflow-hidden rounded-full" style={{backgroundColor: 'var(--border-hairline)'}}>
                      <div className="h-full rounded-full" style={{width: `${val}%`, backgroundColor: 'var(--accent)'}} />
                    </div>
                  </div>
                );
              })}
            </div>
          </section>
        </aside>

        {/* Área principal: solo la sección seleccionada */}
        <div className="min-w-0 space-y-4">
          {activeSection === 'today' && (
          <>
          {/* Barra de progreso real para subir de nivel */}
          <section
            aria-label="Progreso para subir de nivel"
            className="calm-surface rounded-3xl p-5"
          >
            <div className="flex flex-wrap items-baseline justify-between gap-2">
              <div>
                <p className="text-xs font-semibold" style={{color: 'var(--text-muted)'}}>
                  Currículo {curriculum.label} · {curriculum.stepRuleLabel}
                </p>
                <h2 className="mt-0.5 text-base font-bold sm:text-lg" style={{color: 'var(--text-primary)'}}>
                  {levelUp.headline}
                </h2>
              </div>
              <span className="font-code text-sm font-bold tabular-nums" style={{color: 'var(--accent-text)'}}>
                {levelUp.percent}%
              </span>
            </div>
            <div
              className="mt-3 h-2.5 w-full overflow-hidden rounded-full"
              role="progressbar"
              aria-label={levelUp.headline}
              aria-valuenow={levelUp.completed}
              aria-valuemin={0}
              aria-valuemax={levelUp.total}
              style={{backgroundColor: 'var(--border-hairline)'}}
            >
              <div
                className="h-full rounded-full transition-[width] duration-300"
                style={{width: `${levelUp.percent}%`, backgroundColor: 'var(--accent)'}}
              />
            </div>
            <p className="mt-2 text-xs leading-relaxed" style={{color: 'var(--text-secondary)'}}>
              {curriculum.summary}{' '}
              {levelUp.nextLabel
                ? `Al completar los ${levelUp.total} retos subes automáticamente a ${levelUp.nextLabel}.`
                : 'Estás en el nivel de mayor autonomía y dificultad.'}
            </p>
          </section>

          {/* 2. Reto Diario */}
          <section
            id="aprende-reto"
            aria-label="Reto Diario"
            className="calm-surface rounded-3xl p-5 sm:p-6"
          >
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-start gap-4">
            <span
              className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl"
              style={{
                backgroundColor: dailyDone ? 'var(--success-bg)' : 'var(--accent-soft)',
                color: dailyDone ? 'var(--success-text)' : 'var(--accent-text)',
              }}
            >
              {dailyDone ? (
                <CheckCircle2 className="h-6 w-6" aria-hidden="true" />
              ) : (
                <Sun className="h-6 w-6" aria-hidden="true" />
              )}
            </span>
            <div>
              <p className="text-xs font-semibold" style={{color: 'var(--text-muted)'}}>
                Reto diario · {daily.durationLabel} · +{daily.points} pts
              </p>
              <h2
                className="mt-0.5 text-lg font-bold sm:text-xl"
                style={{color: 'var(--text-primary)'}}
              >
                {daily.title}
              </h2>
              <p className="mt-1 text-sm leading-relaxed" style={{color: 'var(--text-secondary)'}}>
                {dailyDone
                  ? dailyCheer || getEncouragingMessage(state.completedDailyDates.length)
                  : `${daily.shortPrompt} Si hoy no puedes, no pasa nada.`}
              </p>
            </div>
          </div>

          {!dailyDone && (
            <div className="flex shrink-0 flex-wrap gap-2">
              <button
                type="button"
                onClick={() => onNavigateTool(daily.targetView)}
                className="flex min-h-[46px] items-center gap-2 rounded-xl px-4 text-sm font-semibold text-white whitespace-nowrap"
                style={{backgroundColor: 'var(--accent)'}}
              >
                Hacer reto de hoy
                <ArrowRight className="h-4 w-4 shrink-0" aria-hidden="true" />
              </button>
              <button
                type="button"
                onClick={handleCompleteDailyClick}
                className="flex min-h-[46px] items-center gap-2 rounded-xl border px-4 text-sm font-semibold whitespace-nowrap"
                style={{
                  backgroundColor: 'var(--bg-canvas)',
                  borderColor: 'var(--border-hairline)',
                  color: 'var(--text-primary)',
                }}
              >
                <CheckCircle2 className="h-4 w-4 shrink-0" aria-hidden="true" />
                Ya lo completé (+{daily.points} pts)
              </button>
            </div>
          )}
        </div>
      </section>

      {/* Mapa de Progreso completo dentro de Hoy */}
      <section aria-label="Mapa de Progreso" className="calm-surface rounded-3xl p-5">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <h2 className="text-base font-bold sm:text-lg" style={{color: 'var(--text-primary)'}}>
            Mapa de Progreso
          </h2>
          <p className="text-xs font-semibold sm:text-sm" style={{color: 'var(--accent-text)'}}>
            {progressHeadline}
          </p>
        </div>
        <div className="mt-3 grid grid-cols-1 gap-2.5 sm:grid-cols-2">
          {[...CORE_SKILLS, ...EXTRA_SKILLS].map((skill) => {
            const val = Math.round(coreScores[skill]);
            return (
              <div key={skill} className="rounded-xl p-3" style={{backgroundColor: 'var(--bg-subtle)'}}>
                <div className="flex items-baseline justify-between gap-2">
                  <span className="text-xs font-bold" style={{color: 'var(--text-primary)'}}>{SKILL_LABELS[skill]}</span>
                  <span className="font-code text-xs font-bold tabular-nums" style={{color: 'var(--accent-text)'}}>{val}%</span>
                </div>
                <div className="mt-1.5 h-2 w-full overflow-hidden rounded-full" style={{backgroundColor: 'var(--border-hairline)'}}>
                  <div className="h-full rounded-full" style={{width: `${val}%`, backgroundColor: 'var(--accent)'}} />
                </div>
                <p className="mt-1 text-[11px]" style={{color: 'var(--text-muted)'}}>{getSkillStatusText(val)}</p>
              </div>
            );
          })}
        </div>
      </section>
      </>
      )}

      {/* 1. Aprende Haciendo */}
      {activeSection === 'missions' && (
      <section
        id="aprende-haciendo"
        aria-label="Aprende Haciendo"
        className="calm-surface scroll-mt-32 rounded-3xl p-5 sm:p-6"
      >
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2.5">
            <Hammer className="h-5 w-5 shrink-0" style={{color: 'var(--accent-text)'}} aria-hidden="true" />
            <h2 className="text-lg font-bold sm:text-xl" style={{color: 'var(--text-primary)'}}>
              Aprende Haciendo · Nivel {curriculum.label}
            </h2>
          </div>
          <span className="font-code text-xs font-semibold" style={{color: 'var(--accent-text)'}}>
            {curriculum.stepRuleLabel}
          </span>
        </div>
        <p className="mt-1 text-sm" style={{color: 'var(--text-secondary)'}}>
          {curriculum.focusTitle}. Mostrando únicamente los {levelLessons.length} retos del currículo{' '}
          <strong>{curriculum.label}</strong>.
        </p>

        <div className="mt-5 grid grid-cols-1 gap-4 xl:grid-cols-2">
          {levelLessons.map((mission, idx) => {
            const done = state.completedMissions.includes(mission.id);
            return (
              <article
                key={mission.id}
                className="flex flex-col justify-between rounded-2xl border p-5"
                style={{
                  backgroundColor: 'var(--bg-canvas)',
                  borderColor: done ? 'var(--success-text)' : 'var(--border-hairline)',
                }}
              >
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-code text-xs font-semibold" style={{color: 'var(--text-muted)'}}>
                      Reto {idx + 1} · {mission.steps.length}{' '}
                      {mission.steps.length === 1 ? 'paso' : 'pasos'}
                    </span>
                    <span
                      className="text-xs font-semibold"
                      style={{color: done ? 'var(--success-text)' : 'var(--accent-text)'}}
                    >
                      {done ? 'Completado' : `+${mission.points} pts`}
                    </span>
                  </div>
                  <h3 className="mt-2 text-base font-bold" style={{color: 'var(--text-primary)'}}>
                    {mission.title}
                  </h3>
                  <p className="mt-1 text-xs leading-relaxed" style={{color: 'var(--text-secondary)'}}>
                    {mission.instruction}
                  </p>

                  <ol className="mt-3.5 space-y-2 text-xs leading-relaxed" style={{color: 'var(--text-primary)'}}>
                    {mission.steps.map((stepText, stepIdx) => (
                      <li key={`${mission.id}-${stepIdx}`} className="flex items-start gap-2">
                        <span
                          className="font-code mt-0.5 flex h-4 w-4 shrink-0 items-center justify-center rounded-full text-[11px] font-bold"
                          style={{
                            backgroundColor: 'var(--accent-soft)',
                            color: 'var(--accent-text)',
                          }}
                        >
                          {stepIdx + 1}
                        </span>
                        <span>{stepText}</span>
                      </li>
                    ))}
                  </ol>

                  {curriculum.showHints && mission.verifyHint && (
                    <p className="mt-3 text-xs italic" style={{color: 'var(--text-muted)'}}>
                      Pista: {mission.verifyHint}
                    </p>
                  )}
                </div>

                <button
                  type="button"
                  onClick={() => onStartMission(mission)}
                  className="mt-5 flex min-h-[44px] w-full items-center justify-center gap-2 rounded-xl px-4 text-sm font-semibold whitespace-nowrap"
                  style={{
                    backgroundColor: done ? 'var(--bg-subtle)' : 'var(--accent)',
                    color: done ? 'var(--text-primary)' : '#FFFFFF',
                  }}
                >
                  {done ? 'Practicar otra vez' : mission.ctaLabel}
                  <ArrowRight className="h-4 w-4 shrink-0" aria-hidden="true" />
                </button>
              </article>
            );
          })}
        </div>
      </section>
      )}

      {/* 3. Traductor de Difícil a Fácil */}
      {activeSection === 'translate' && (
      <section
        id="aprende-traductor"
        aria-label="Traductor de Difícil a Fácil"
        className="calm-surface scroll-mt-32 rounded-3xl p-5 sm:p-6"
      >
        <div className="flex items-center gap-2.5">
          <BookOpen className="h-5 w-5 shrink-0" style={{color: 'var(--accent-text)'}} aria-hidden="true" />
          <h2 className="text-lg font-bold sm:text-xl" style={{color: 'var(--text-primary)'}}>
            Traductor de Difícil a Fácil
          </h2>
        </div>
        <p className="mt-1 text-sm" style={{color: 'var(--text-secondary)'}}>
          Escribe o toca una palabra difícil y te la explico en 2 líneas como si tuvieras 10 años, con ejemplo.
        </p>

        <div className="relative mt-4">
          <Search
            className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2"
            style={{color: 'var(--text-muted)'}}
            aria-hidden="true"
          />
          <input
            type="search"
            value={searchTerm}
            onChange={(e) => {
              setSearchTerm(e.target.value);
              setSelectedTermId(null);
            }}
            placeholder="Ej: Cadenas de Markov, Ley 1581, Phishing..."
            aria-label="Buscar palabra difícil para traducir"
            className="min-h-[48px] w-full rounded-xl border pr-4 pl-10 text-sm sm:text-base"
            style={{
              backgroundColor: 'var(--bg-code)',
              borderColor: 'var(--border-hairline)',
              color: 'var(--text-primary)',
            }}
          />
        </div>

        {activeInlineTerm && (
          <div
            role="region"
            aria-live="polite"
            aria-label={`Explicación de ${activeInlineTerm.term}`}
            className="mt-4 rounded-2xl border p-4 sm:p-5"
            style={{
              backgroundColor: 'var(--accent-soft)',
              borderColor: 'var(--border-strong)',
            }}
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="text-base font-bold" style={{color: 'var(--text-primary)'}}>
                {activeInlineTerm.shortTitle}
              </h3>
              <button
                type="button"
                onClick={() => onOpenTerm(activeInlineTerm)}
                className="text-xs font-semibold underline"
                style={{color: 'var(--accent-text)'}}
              >
                Ver en grande
              </button>
            </div>
            <p className="mt-2 text-sm leading-relaxed sm:text-base" style={{color: 'var(--text-primary)'}}>
              {activeInlineTerm.explanation10yo}
            </p>
            <p className="mt-2 text-xs leading-relaxed sm:text-sm" style={{color: 'var(--text-secondary)'}}>
              <strong style={{color: 'var(--accent-text)'}}>Ejemplo:</strong> {activeInlineTerm.example}
            </p>
          </div>
        )}

        <div className="mt-4 grid grid-cols-1 gap-2.5 sm:grid-cols-2">
          {filteredTerms.map((term) => {
            const isSelected = activeInlineTerm?.id === term.id;
            return (
              <button
                key={term.id}
                type="button"
                onClick={() => setSelectedTermId(term.id)}
                aria-pressed={isSelected}
                className="flex min-h-[48px] items-center justify-between gap-2 rounded-xl border px-4 py-2.5 text-left text-sm font-semibold transition-colors"
                style={{
                  backgroundColor: isSelected ? 'var(--accent-soft)' : 'var(--bg-canvas)',
                  borderColor: isSelected ? 'var(--accent)' : 'var(--border-hairline)',
                  color: isSelected ? 'var(--accent-text)' : 'var(--text-primary)',
                }}
              >
                <span>{term.term}</span>
              </button>
            );
          })}
        </div>

        {filteredTerms.length === 0 && (
          <p className="mt-4 text-sm" style={{color: 'var(--text-muted)'}}>
            No encontré esa palabra todavía. Prueba con Cadenas de Markov, Ley 1581, Phishing o Cookies.
          </p>
        )}
      </section>
      )}

      {/* 4. Repetición con Paz */}
      {activeSection === 'review' && (
      <section
        id="aprende-repeticion"
        aria-label="Repetición con Paz"
        className="calm-surface scroll-mt-32 rounded-3xl p-5 sm:p-6"
      >
        <div className="flex items-center gap-2.5">
          <CalendarClock className="h-5 w-5 shrink-0" style={{color: 'var(--accent-text)'}} aria-hidden="true" />
          <h2 className="text-lg font-bold sm:text-xl" style={{color: 'var(--text-primary)'}}>
            Repetición con Paz
          </h2>
        </div>
        <p className="mt-1 text-sm" style={{color: 'var(--text-secondary)'}}>
          Guarda los temas que te costaron y te los vuelve a mostrar a los 2 días y a los 5 días, suavecito y sin presión.
        </p>

        {reviewFeedback && (
          <p
            role="status"
            aria-live="polite"
            className="mt-4 rounded-xl px-4 py-2.5 text-sm font-medium"
            style={{
              backgroundColor: 'var(--success-bg)',
              color: 'var(--success-text)',
            }}
          >
            {reviewFeedback}
          </p>
        )}

        {currentCard ? (
          <div className="mt-5 rounded-2xl p-5" style={{backgroundColor: 'var(--bg-subtle)'}}>
            <p className="text-xs font-semibold" style={{color: 'var(--text-muted)'}}>
              {SKILL_LABELS[currentCard.skill]} · {dueCards.length}{' '}
              {dueCards.length === 1 ? 'repaso' : 'repasos'} suaves hoy
            </p>
            <h3 className="mt-2 text-lg font-bold" style={{color: 'var(--text-primary)'}}>
              {currentCard.question}
            </h3>

            {showAnswer ? (
              <div className="mt-4">
                <p className="text-sm leading-relaxed sm:text-base" style={{color: 'var(--text-primary)'}}>
                  {currentCard.answer}
                </p>
                <p className="mt-2 text-xs font-medium" style={{color: 'var(--text-secondary)'}}>
                  Consejo: {currentCard.tip}
                </p>
                <div className="mt-5 flex flex-wrap gap-2.5">
                  <button
                    type="button"
                    onClick={() => handleReviewChoice(true)}
                    className="min-h-[46px] flex-1 rounded-xl px-4 text-sm font-semibold text-white whitespace-nowrap"
                    style={{backgroundColor: 'var(--accent)'}}
                  >
                    Sí, me acuerdo (5 días)
                  </button>
                  <button
                    type="button"
                    onClick={() => handleReviewChoice(false)}
                    className="min-h-[46px] flex-1 rounded-xl border px-4 text-sm font-semibold whitespace-nowrap"
                    style={{
                      backgroundColor: 'var(--bg-surface)',
                      borderColor: 'var(--border-hairline)',
                      color: 'var(--text-primary)',
                    }}
                  >
                    Me costó (ver en 2 días)
                  </button>
                </div>
              </div>
            ) : (
              <button
                type="button"
                onClick={() => setShowAnswer(true)}
                className="mt-4 min-h-[46px] rounded-xl px-5 text-sm font-semibold text-white"
                style={{backgroundColor: 'var(--accent)'}}
              >
                Ver respuesta
              </button>
            )}
          </div>
        ) : (
          <div
            className="mt-4 rounded-2xl p-5"
            style={{backgroundColor: 'var(--success-bg)', color: 'var(--success-text)'}}
          >
            <p className="text-sm font-semibold">
              No tienes repasos pendientes por hoy. Todo está guardado con calma.
            </p>
          </div>
        )}

        {upcomingList.length > 0 && (
          <div className="mt-5">
            <p className="text-xs font-semibold" style={{color: 'var(--text-muted)'}}>
              Temas guardados para volver con calma
            </p>
            <ul className="mt-2 space-y-2">
              {upcomingList.slice(0, 4).map((item) => (
                <li
                  key={item.cardId}
                  className="flex flex-wrap items-center justify-between gap-2 rounded-xl px-3.5 py-2.5 text-xs"
                  style={{backgroundColor: 'var(--bg-canvas)'}}
                >
                  <span className="font-medium" style={{color: 'var(--text-primary)'}}>
                    {item.question}
                  </span>
                  <span
                    className="font-code shrink-0 font-semibold"
                    style={{
                      color:
                        item.lastResult === 'wrong'
                          ? 'var(--warning-text)'
                          : 'var(--accent-text)',
                    }}
                  >
                    En {item.daysLeft} {item.daysLeft === 1 ? 'día' : 'días'}
                  </span>
                </li>
              ))}
            </ul>
          </div>
        )}
      </section>
      )}

      {/* 5. Funciones nuevas (compartidas con el agente local vía tool_learning) */}
      {activeSection === 'guides' && (
      <>
      <section
        id="aprende-novedades"
        aria-label="Funciones nuevas para aprender"
        className="calm-surface scroll-mt-32 rounded-3xl p-5 sm:p-6"
      >
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <h2 className="text-lg font-bold sm:text-xl" style={{color: 'var(--text-primary)'}}>
              Funciones nuevas (tú y tu agente)
            </h2>
            <p className="mt-1 text-xs leading-relaxed sm:text-sm" style={{color: 'var(--text-secondary)'}}>
              Todo lo nuevo de Controladores, espectro EM, redes y el agente local está aquí. Tu agente lee exactamente
              esta misma guía (<code className="font-code">tool_learning</code>) al conectarse.
            </p>
          </div>
          <div className="flex flex-wrap gap-1.5">
            {(
              [
                {id: 'all', label: `Todas (${newFeaturesData.length})`},
                {id: 'controladores', label: 'Controladores / EM'},
                {id: 'agente', label: 'Agente local'},
              ] as const
            ).map((opt) => (
              <button
                key={opt.id}
                type="button"
                onClick={() => setNewFilter(opt.id)}
                aria-pressed={newFilter === opt.id}
                className="min-h-[36px] rounded-xl border px-3 text-xs font-semibold transition-colors"
                style={{
                  backgroundColor: newFilter === opt.id ? 'var(--accent)' : 'var(--bg-canvas)',
                  borderColor: newFilter === opt.id ? 'var(--accent)' : 'var(--border-hairline)',
                  color: newFilter === opt.id ? '#FFFFFF' : 'var(--text-primary)',
                }}
              >
                {opt.label}
              </button>
            ))}
          </div>
        </div>

        <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2">
          {filteredNewLessons.map((item) => (
            <article
              key={item.id}
              className="flex flex-col justify-between gap-2.5 rounded-2xl border p-4"
              style={{backgroundColor: 'var(--bg-subtle)', borderColor: 'var(--border-hairline)'}}
            >
              <div>
                <h3 className="text-sm font-bold" style={{color: 'var(--text-primary)'}}>
                  {item.title}
                </h3>
                <p className="mt-1 text-xs leading-relaxed" style={{color: 'var(--text-secondary)'}}>
                  {item.summary}
                </p>
                <p className="font-code mt-2 text-[11px] font-semibold" style={{color: 'var(--accent-text)'}}>
                  {item.keyFact}
                </p>
              </div>
              <button
                type="button"
                onClick={() => onNavigateTool(item.targetView as 'toolbox' | 'settings')}
                className="inline-flex min-h-[38px] items-center justify-between gap-2 rounded-xl border px-3 text-xs font-bold"
                style={{
                  backgroundColor: 'var(--bg-surface)',
                  borderColor: 'var(--border-hairline)',
                  color: 'var(--accent-text)',
                }}
              >
                <span>{item.cta}</span>
                <ArrowRight className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              </button>
            </article>
          ))}
        </div>
      </section>
      <HowToUseSection
        onSelectTool={(view) => {
          if (view === 'learn') {
            window.scrollTo({top: 0, behavior: 'smooth'});
            return;
          }
          onNavigateTool(view);
        }}
      />
      </>
      )}
        </div>
      </div>
    </div>
  );
};
