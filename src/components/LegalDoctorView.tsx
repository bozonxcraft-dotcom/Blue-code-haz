import React, {useMemo, useState} from 'react';
import {ToolCosmicIcon} from './ToolCosmicIcon';
import {
  AlertTriangle,
  ArrowLeft,
  Building2,
  Check,
  CheckCircle2,
  ClipboardCheck,
  Copy,
  Download,
  FileText,
  Globe,
  OctagonAlert,
  RotateCcw,
  ShieldCheck,
} from 'lucide-react';
import {
  COLOMBIA_CHECKLIST_ITEMS,
  evaluateLegalReadiness,
  generateLegalDocuments,
  getCountryConfig,
  INTERNATIONAL_TREATIES,
  LEGAL_COUNTRIES,
  LEGAL_DO_LIST,
  LEGAL_DONT_LIST,
  type LegalChecklist,
  type LegalCountryCode,
  type LegalDocTab,
  type LegalLight,
  type TreatyCategory,
} from '../lib/legalDoctor';
import {
  DEFAULT_LEGAL_STATE,
  downloadTextFile,
  type LegalDoctorState,
} from '../lib/storage';
import {TermLink} from './TermModal';

interface LegalDoctorViewProps {
  state: LegalDoctorState;
  onChange: (next: LegalDoctorState) => void;
  onBack: () => void;
  onOpenTermId?: (termId: string) => void;
}

type LegalSectionTab = 'checklist' | 'business' | 'documents' | 'treaties';

const SECTION_TABS: ReadonlyArray<{
  id: LegalSectionTab;
  label: string;
  Icon: React.ComponentType<{className?: string}>;
}> = [
  {id: 'checklist', label: '1. País y checklist', Icon: ClipboardCheck},
  {id: 'business', label: '2. Datos del negocio', Icon: Building2},
  {id: 'documents', label: '3. Documentos', Icon: FileText},
  {id: 'treaties', label: '4. Tratados y guía', Icon: Globe},
];

const TREATY_FILTERS: ReadonlyArray<{id: TreatyCategory; label: string}> = [
  {id: 'all', label: 'Todos'},
  {id: 'cybersecurity', label: 'Ciberseguridad'},
  {id: 'web_data', label: 'Datos y Web'},
  {id: 'games', label: 'Juegos'},
];

const TREATY_CATEGORY_LABEL: Record<Exclude<TreatyCategory, 'all'>, string> = {
  cybersecurity: 'Ciberseguridad',
  web_data: 'Datos y Web',
  games: 'Juegos digitales',
};

const TAX_PLACEHOLDER: Record<LegalCountryCode, string> = {
  CO: 'Ej: 900.123.456-7',
  US: 'Ej: 12-3456789',
  VE: 'Ej: J-12345678-9',
  UK: 'Ej: GB123456789',
  EU: 'Ej: ESB12345678',
  CN: 'Ej: 91110000XXXXXXXX / ICP',
};

const CITY_PLACEHOLDER: Record<LegalCountryCode, string> = {
  CO: 'Ej: Medellín',
  US: 'Ej: Miami, FL',
  VE: 'Ej: Caracas',
  UK: 'Ej: Londres',
  EU: 'Ej: Madrid / Berlín',
  CN: 'Ej: Shanghái',
};

const PHONE_PLACEHOLDER: Record<LegalCountryCode, string> = {
  CO: 'Ej: +57 300 000 0000',
  US: 'Ej: +1 305 000 0000',
  VE: 'Ej: +58 412 000 0000',
  UK: 'Ej: +44 20 0000 0000',
  EU: 'Ej: +34 600 000 000',
  CN: 'Ej: +86 21 0000 0000',
};

function lightStyles(light: LegalLight): {
  bg: string;
  text: string;
  short: string;
  label: string;
  Icon: React.ComponentType<{className?: string}>;
} {
  if (light === 'red') {
    return {
      bg: 'var(--danger-bg)',
      text: 'var(--danger-text)',
      short: 'Rojo',
      label: 'No publiques todavía, te falta lo importante',
      Icon: OctagonAlert,
    };
  }
  if (light === 'yellow') {
    return {
      bg: 'var(--warning-bg)',
      text: 'var(--warning-text)',
      short: 'Amarillo',
      label: 'Te falta algo por completar',
      Icon: AlertTriangle,
    };
  }
  return {
    bg: 'var(--success-bg)',
    text: 'var(--success-text)',
    short: 'Verde',
    label: 'Listo para publicar',
    Icon: CheckCircle2,
  };
}

export const LegalDoctorView: React.FC<LegalDoctorViewProps> = ({
  state,
  onChange,
  onBack,
  onOpenTermId,
}) => {
  const [section, setSection] = useState<LegalSectionTab>('checklist');
  const [activeDoc, setActiveDoc] = useState<LegalDocTab>('terms');
  const [treatyFilter, setTreatyFilter] = useState<TreatyCategory>('all');
  const [copied, setCopied] = useState(false);

  const update = (patch: Partial<LegalDoctorState>) => {
    onChange({...state, ...patch});
  };

  const toggleChecklist = (key: keyof LegalChecklist) => {
    onChange({
      ...state,
      checklist: {
        ...state.checklist,
        [key]: !state.checklist[key],
      },
    });
  };

  const selectedCountry = getCountryConfig(state.country);
  const docTabs = useMemo<ReadonlyArray<{id: LegalDocTab; label: string; filename: string}>>(
    () => [
      {
        id: 'terms',
        label: 'Términos y Condiciones',
        filename: `terminos-y-condiciones-${selectedCountry.code.toLowerCase()}.md`,
      },
      {id: 'privacy', label: selectedCountry.privacyTabLabel, filename: selectedCountry.privacyFilename},
      {
        id: 'cookies',
        label: 'Aviso de Cookies',
        filename: `aviso-de-cookies-${selectedCountry.code.toLowerCase()}.md`,
      },
    ],
    [selectedCountry],
  );
  const filteredTreaties = useMemo(
    () =>
      treatyFilter === 'all'
        ? INTERNATIONAL_TREATIES
        : INTERNATIONAL_TREATIES.filter((item) => item.category === treatyFilter),
    [treatyFilter],
  );
  const evaluation = useMemo(() => evaluateLegalReadiness(state), [state]);
  const docs = useMemo(() => generateLegalDocuments(state), [state]);

  const progressPct =
    evaluation.totalCount > 0
      ? Math.round((evaluation.completedCount / evaluation.totalCount) * 100)
      : 0;
  const requiredFieldsFilled = [state.businessName, state.nit, state.email, state.city].filter(
    (v) => v.trim().length > 0,
  ).length;

  const currentDocMeta = docTabs.find((t) => t.id === activeDoc) ?? docTabs[0];
  const currentDocText =
    activeDoc === 'terms' ? docs.terms : activeDoc === 'privacy' ? docs.privacy : docs.cookies;

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(currentDocText);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      // Clipboard API unavailable
    }
  };

  const handleReset = () => {
    onChange(DEFAULT_LEGAL_STATE);
  };

  const st = lightStyles(evaluation.light);
  const StatusIcon = st.Icon;

  return (
    <div className="mx-auto w-full max-w-6xl px-4 py-5 sm:px-6 sm:py-7">
      {/* Encabezado dossier */}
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
            <ToolCosmicIcon id="legal" cosmicPos="32% 58%" sizeClass="h-10 w-10" />
            <div className="min-w-0">
              <h1 className="cosmos-text-primary truncate text-xl font-bold tracking-tight sm:text-2xl">
                Doctor Legal
              </h1>
              <p className="text-xs" style={{color: 'var(--text-muted)'}}>
                Orientación local y borradores editables antes de publicar
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {onOpenTermId && (
              <div className="hidden items-center gap-1 md:flex">
                <span className="text-xs" style={{color: 'var(--text-muted)'}}>
                  En fácil:
                </span>
                {selectedCountry.code === 'CO' && (
                  <>
                    <TermLink label="Ley 1581" onClick={() => onOpenTermId('ley-1581')} />
                    <TermLink label="NIT" onClick={() => onOpenTermId('nit')} />
                    <TermLink label="RNBD" onClick={() => onOpenTermId('rnbd')} />
                  </>
                )}
                <TermLink label="Cookies" onClick={() => onOpenTermId('cookies')} />
              </div>
            )}
            <button
              type="button"
              onClick={handleReset}
              className="b3-tab-btn flex min-h-[40px] items-center gap-1.5 rounded-xl border px-3 text-xs font-semibold whitespace-nowrap sm:text-sm"
              style={{
                backgroundColor: 'var(--bg-surface)',
                borderColor: 'var(--border-hairline)',
                color: 'var(--text-secondary)',
              }}
            >
              <RotateCcw className="h-4 w-4 shrink-0" aria-hidden="true" />
              Reiniciar
            </button>
          </div>
        </div>

        {/* Barra de progreso animada */}
        <div className="mt-3.5">
          <div className="mb-1 flex items-center justify-between text-[11px] font-medium" style={{color: 'var(--text-muted)'}}>
            <span>Avance de revisión ({selectedCountry.name})</span>
            <span className="font-code">{progressPct}%</span>
          </div>
          <div
            className="h-1.5 w-full overflow-hidden rounded-full"
            style={{backgroundColor: 'var(--bg-subtle)'}}
          >
            <div
              className="b3-progress-smooth h-full rounded-full"
              style={{
                width: `${progressPct}%`,
                backgroundColor: evaluation.light === 'green' ? 'var(--success-text)' : 'var(--accent)',
              }}
            />
          </div>
        </div>
      </header>

      {/* Franja KPI */}
      <div className="b3-stagger mt-4 grid grid-cols-2 gap-2.5 sm:grid-cols-4">
        <div className="b3-kpi-card rounded-xl px-3.5 py-2.5">
          <p className="text-[11px] font-medium" style={{color: 'var(--text-muted)'}}>
            País
          </p>
          <p className="mt-0.5 truncate text-sm font-bold sm:text-base" style={{color: 'var(--text-primary)'}}>
            {selectedCountry.name}
          </p>
        </div>
        <div className="b3-kpi-card rounded-xl px-3.5 py-2.5">
          <p className="text-[11px] font-medium" style={{color: 'var(--text-muted)'}}>
            Checklist
          </p>
          <p className="font-code mt-0.5 text-sm font-bold sm:text-base" style={{color: 'var(--accent-text)'}}>
            {evaluation.completedCount} / {evaluation.totalCount}
          </p>
        </div>
        <div className="b3-kpi-card rounded-xl px-3.5 py-2.5">
          <p className="text-[11px] font-medium" style={{color: 'var(--text-muted)'}}>
            Datos base
          </p>
          <p className="font-code mt-0.5 text-sm font-bold sm:text-base" style={{color: 'var(--text-primary)'}}>
            {requiredFieldsFilled} / 4
            <span className="ml-1.5 text-[11px] font-normal" style={{color: 'var(--text-muted)'}}>
              {docs.hasPlaceholders ? 'con [[...]]' : 'completos'}
            </span>
          </p>
        </div>
        <div className="b3-kpi-card rounded-xl px-3.5 py-2.5">
          <p className="text-[11px] font-medium" style={{color: 'var(--text-muted)'}}>
            Semáforo
          </p>
          <p className="mt-0.5 flex items-center gap-1.5 text-sm font-bold sm:text-base" style={{color: st.text}}>
            <StatusIcon className="h-4 w-4 shrink-0" aria-hidden="true" />
            {st.short}
          </p>
        </div>
      </div>

      {/* Pestañas numeradas */}
      <nav
        role="tablist"
        aria-label="Secciones de Doctor Legal"
        className="b3-hstrip mt-4 flex gap-1.5 rounded-2xl p-1.5"
        style={{backgroundColor: 'var(--bg-subtle)'}}
      >
        {SECTION_TABS.map(({id, label, Icon}) => {
          const active = section === id;
          return (
            <button
              key={id}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => setSection(id)}
              className="b3-tab-btn flex min-h-[42px] shrink-0 items-center gap-2 rounded-xl px-3.5 text-xs font-semibold whitespace-nowrap sm:text-sm"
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
      </nav>

      {/* Split dossier: contenido activo + Semáforo fijo a la derecha */}
      <div className="mt-4 grid grid-cols-1 items-start gap-5 lg:grid-cols-[minmax(0,1fr)_316px]">
        <div key={section} className="b3-panel-in min-w-0 space-y-4">
          {section === 'checklist' && (
            <>
              <section className="calm-surface rounded-2xl p-5">
                <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
                  <div className="flex-1 sm:max-w-xs">
                    <label
                      htmlFor="legal-country"
                      className="mb-1.5 block text-sm font-bold"
                      style={{color: 'var(--text-primary)'}}
                    >
                      ¿En qué país o región publicas?
                    </label>
                    <select
                      id="legal-country"
                      value={state.country}
                      onChange={(e) => update({country: e.target.value as LegalCountryCode})}
                      className="min-h-[46px] w-full rounded-xl border px-3.5 text-sm font-medium"
                      style={inputStyle}
                    >
                      {LEGAL_COUNTRIES.map((country) => (
                        <option key={country.code} value={country.code}>
                          {country.name}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="text-xs leading-relaxed sm:text-right sm:text-sm" style={{color: 'var(--text-secondary)'}}>
                    <p className="font-semibold" style={{color: 'var(--text-primary)'}}>
                      {selectedCountry.mainLawLabel}
                    </p>
                    <p className="mt-0.5 text-xs" style={{color: 'var(--text-muted)'}}>
                      Autoridad: {selectedCountry.authority}
                    </p>
                  </div>
                </div>

                <div
                  className="mt-4 rounded-xl border p-4"
                  style={{
                    backgroundColor: 'var(--bg-subtle)',
                    borderColor: 'var(--border-hairline)',
                  }}
                >
                  <div className="flex items-start gap-2.5">
                    <ShieldCheck className="mt-0.5 h-5 w-5 shrink-0" style={{color: 'var(--accent-text)'}} aria-hidden="true" />
                    <div className="space-y-1.5 text-xs leading-relaxed sm:text-sm">
                      <p className="font-semibold" style={{color: 'var(--text-primary)'}}>
                        Páginas web y juegos en {selectedCountry.name}
                      </p>
                      <p style={{color: 'var(--text-secondary)'}}>{selectedCountry.webAndGamesNote}</p>
                      <ul className="space-y-1 pt-1 text-xs" style={{color: 'var(--text-secondary)'}}>
                        {selectedCountry.keyRequirements.map((req) => (
                          <li key={req}>· {req}</li>
                        ))}
                      </ul>
                    </div>
                  </div>
                </div>
              </section>

              <section aria-label="Checklist legal antes de publicar" className="calm-surface rounded-2xl p-5">
                <div className="flex flex-wrap items-baseline justify-between gap-2">
                  <h2 className="text-base font-bold sm:text-lg" style={{color: 'var(--text-primary)'}}>
                    Checklist antes de publicar
                  </h2>
                  <span className="font-code text-xs" style={{color: 'var(--text-muted)'}}>
                    {evaluation.completedCount} / {evaluation.totalCount} listos
                  </span>
                </div>

                <div className="mt-3 space-y-2">
                  {COLOMBIA_CHECKLIST_ITEMS.map((item) => {
                    const checked = state.checklist[item.key];
                    return (
                      <label
                        key={item.key}
                        className="b3-card-lift flex cursor-pointer items-start gap-3 rounded-xl border p-3.5"
                        style={{
                          backgroundColor: checked ? 'var(--accent-soft)' : 'var(--bg-canvas)',
                          borderColor: checked ? 'var(--accent)' : 'var(--border-hairline)',
                        }}
                      >
                        <input
                          type="checkbox"
                          checked={checked}
                          onChange={() => toggleChecklist(item.key)}
                          className="mt-0.5 h-5 w-5 shrink-0"
                          style={{accentColor: 'var(--accent)'}}
                        />
                        <span className="flex-1">
                          <span className="block text-sm font-semibold" style={{color: 'var(--text-primary)'}}>
                            {item.label}
                          </span>
                          <span className="mt-0.5 block text-xs leading-relaxed" style={{color: 'var(--text-secondary)'}}>
                            {item.helper}
                          </span>
                        </span>
                      </label>
                    );
                  })}
                </div>
              </section>
            </>
          )}

          {section === 'business' && (
            <section aria-label="Datos para tus textos legales" className="calm-surface rounded-2xl p-5">
              <h2 className="text-base font-bold sm:text-lg" style={{color: 'var(--text-primary)'}}>
                Tus datos para llenar los textos
              </h2>
              <p className="mt-1 text-xs leading-relaxed sm:text-sm" style={{color: 'var(--text-secondary)'}}>
                Solo se guardan en tu navegador. Lo que dejes vacío quedará marcado como{' '}
                <span className="font-code">[[DATO]]</span> para que nunca se invente información.
              </p>

              <div className="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-2">
                <Field label="Nombre del negocio o responsable" htmlFor="legal-name">
                  <input
                    id="legal-name"
                    type="text"
                    value={state.businessName}
                    onChange={(e) => update({businessName: e.target.value})}
                    placeholder="Ej: Panadería El Sol S.A.S."
                    className="min-h-[46px] w-full rounded-xl border px-3.5 text-sm"
                    style={inputStyle}
                  />
                </Field>
                <Field label={`${selectedCountry.taxIdLabel} o documento`} htmlFor="legal-nit">
                  <input
                    id="legal-nit"
                    type="text"
                    value={state.nit}
                    onChange={(e) => update({nit: e.target.value})}
                    placeholder={TAX_PLACEHOLDER[selectedCountry.code]}
                    className="min-h-[46px] w-full rounded-xl border px-3.5 text-sm"
                    style={inputStyle}
                  />
                </Field>
                <Field label="Correo de contacto / privacidad" htmlFor="legal-email">
                  <input
                    id="legal-email"
                    type="email"
                    inputMode="email"
                    value={state.email}
                    onChange={(e) => update({email: e.target.value})}
                    placeholder="Ej: datos@tunegocio.com"
                    className="min-h-[46px] w-full rounded-xl border px-3.5 text-sm"
                    style={inputStyle}
                  />
                </Field>
                <Field label="Ciudad" htmlFor="legal-city">
                  <input
                    id="legal-city"
                    type="text"
                    value={state.city}
                    onChange={(e) => update({city: e.target.value})}
                    placeholder={CITY_PLACEHOLDER[selectedCountry.code]}
                    className="min-h-[46px] w-full rounded-xl border px-3.5 text-sm"
                    style={inputStyle}
                  />
                </Field>
                <Field label="Dirección (opcional)" htmlFor="legal-address">
                  <input
                    id="legal-address"
                    type="text"
                    value={state.address}
                    onChange={(e) => update({address: e.target.value})}
                    placeholder="Ej: Calle 10 # 20-30"
                    className="min-h-[46px] w-full rounded-xl border px-3.5 text-sm"
                    style={inputStyle}
                  />
                </Field>
                <Field label="Teléfono (opcional)" htmlFor="legal-phone">
                  <input
                    id="legal-phone"
                    type="tel"
                    inputMode="tel"
                    value={state.phone}
                    onChange={(e) => update({phone: e.target.value})}
                    placeholder={PHONE_PLACEHOLDER[selectedCountry.code]}
                    className="min-h-[46px] w-full rounded-xl border px-3.5 text-sm"
                    style={inputStyle}
                  />
                </Field>
                <div className="sm:col-span-2">
                  <Field label="Sitio web (opcional)" htmlFor="legal-website">
                    <input
                      id="legal-website"
                      type="url"
                      inputMode="url"
                      value={state.website}
                      onChange={(e) => update({website: e.target.value})}
                      placeholder="Ej: https://tunegocio.com"
                      className="min-h-[46px] w-full rounded-xl border px-3.5 text-sm"
                      style={inputStyle}
                    />
                  </Field>
                </div>
              </div>

              <label
                className="b3-card-lift mt-5 flex cursor-pointer items-center gap-3 rounded-xl border p-3.5 text-sm font-medium"
                style={{
                  backgroundColor: 'var(--bg-canvas)',
                  borderColor: state.usesNonEssentialCookies ? 'var(--accent)' : 'var(--border-hairline)',
                  color: 'var(--text-primary)',
                }}
              >
                <input
                  type="checkbox"
                  checked={state.usesNonEssentialCookies}
                  onChange={(e) => update({usesNonEssentialCookies: e.target.checked})}
                  className="h-5 w-5 shrink-0"
                  style={{accentColor: 'var(--accent)'}}
                />
                Mi sitio usa cookies de analítica, píxeles o publicidad (además de las esenciales)
              </label>
            </section>
          )}

          {section === 'documents' && (
            <section aria-label="Textos generados" className="space-y-3">
              <div
                role="tablist"
                aria-label="Documentos legales generados"
                className="b3-hstrip flex gap-1 rounded-xl p-1"
                style={{backgroundColor: 'var(--bg-subtle)'}}
              >
                {docTabs.map((tab) => {
                  const active = activeDoc === tab.id;
                  return (
                    <button
                      key={tab.id}
                      type="button"
                      role="tab"
                      aria-selected={active}
                      onClick={() => {
                        setActiveDoc(tab.id);
                        setCopied(false);
                      }}
                      className="b3-tab-btn min-h-[40px] shrink-0 rounded-lg px-3.5 text-xs font-semibold whitespace-nowrap sm:text-sm"
                      style={{
                        backgroundColor: active ? 'var(--bg-surface)' : 'transparent',
                        color: active ? 'var(--accent-text)' : 'var(--text-secondary)',
                      }}
                    >
                      {tab.label}
                    </button>
                  );
                })}
              </div>

              <div key={activeDoc} className="b3-panel-in calm-surface rounded-2xl p-5">
                {docs.hasPlaceholders && (
                  <p
                    className="mb-3 rounded-xl px-4 py-2.5 text-xs font-medium sm:text-sm"
                    style={{
                      backgroundColor: 'var(--warning-bg)',
                      color: 'var(--warning-text)',
                    }}
                  >
                    Aún hay espacios <span className="font-code">[[...]]</span> por completar. No publiques estos textos sin reemplazarlos con tus datos reales.
                  </p>
                )}

                {activeDoc === 'cookies' && (
                  <p className="mb-3 text-xs leading-relaxed sm:text-sm" style={{color: 'var(--text-secondary)'}}>
                    <strong style={{color: 'var(--text-primary)'}}>Texto corto para el banner:</strong>{' '}
                    {docs.cookieBanner}
                  </p>
                )}

                <textarea
                  readOnly
                  value={currentDocText}
                  rows={16}
                  aria-label={currentDocMeta.label}
                  className="font-code w-full resize-y rounded-xl border p-4 text-xs leading-relaxed sm:text-sm"
                  style={inputStyle}
                />

                <div className="mt-4 flex flex-wrap gap-2.5">
                  <button
                    type="button"
                    onClick={handleCopy}
                    className="b3-tab-btn flex min-h-[44px] flex-1 items-center justify-center gap-2 rounded-xl px-5 text-sm font-semibold text-white whitespace-nowrap"
                    style={{backgroundColor: 'var(--accent)'}}
                  >
                    {copied ? (
                      <>
                        <Check className="h-4 w-4 shrink-0" aria-hidden="true" />
                        Copiado
                      </>
                    ) : (
                      <>
                        <Copy className="h-4 w-4 shrink-0" aria-hidden="true" />
                        Copiar texto
                      </>
                    )}
                  </button>
                  <button
                    type="button"
                    onClick={() => downloadTextFile(currentDocMeta.filename, currentDocText, 'text/markdown')}
                    className="b3-tab-btn flex min-h-[44px] items-center justify-center gap-2 rounded-xl border px-4 text-sm font-medium whitespace-nowrap"
                    style={{
                      backgroundColor: 'var(--bg-canvas)',
                      borderColor: 'var(--border-hairline)',
                      color: 'var(--text-primary)',
                    }}
                  >
                    <Download className="h-4 w-4 shrink-0" aria-hidden="true" />
                    Descargar .md
                  </button>
                </div>
              </div>
            </section>
          )}

          {section === 'treaties' && (
            <>
              <section aria-label="Tratados y estándares internacionales" className="calm-surface rounded-2xl p-5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h2 className="flex items-center gap-2 text-base font-bold sm:text-lg" style={{color: 'var(--text-primary)'}}>
                      <Globe className="h-5 w-5 shrink-0" style={{color: 'var(--accent-text)'}} aria-hidden="true" />
                      Tratados y estándares internacionales
                    </h2>
                    <p className="mt-1 text-xs sm:text-sm" style={{color: 'var(--text-secondary)'}}>
                      Referencias globales para web, apps, juegos y ciberseguridad (100% local).
                    </p>
                  </div>
                  <span className="font-code text-xs" style={{color: 'var(--text-muted)'}}>
                    {filteredTreaties.length} / {INTERNATIONAL_TREATIES.length}
                  </span>
                </div>

                <div
                  role="tablist"
                  aria-label="Filtrar tratados internacionales"
                  className="b3-hstrip mt-4 flex gap-1 rounded-xl p-1"
                  style={{backgroundColor: 'var(--bg-subtle)'}}
                >
                  {TREATY_FILTERS.map((f) => {
                    const active = treatyFilter === f.id;
                    return (
                      <button
                        key={f.id}
                        type="button"
                        role="tab"
                        aria-selected={active}
                        onClick={() => setTreatyFilter(f.id)}
                        className="b3-tab-btn min-h-[38px] shrink-0 rounded-lg px-3 text-xs font-semibold whitespace-nowrap sm:text-sm"
                        style={{
                          backgroundColor: active ? 'var(--bg-surface)' : 'transparent',
                          color: active ? 'var(--accent-text)' : 'var(--text-secondary)',
                        }}
                      >
                        {f.label}
                      </button>
                    );
                  })}
                </div>

                <div key={treatyFilter} className="b3-panel-in mt-4 grid grid-cols-1 gap-3 md:grid-cols-2">
                  {filteredTreaties.map((treaty) => (
                    <article
                      key={treaty.id}
                      className="b3-card-lift rounded-xl border p-4"
                      style={{
                        backgroundColor: 'var(--bg-canvas)',
                        borderColor: 'var(--border-hairline)',
                      }}
                    >
                      <div className="flex flex-wrap items-baseline justify-between gap-2">
                        <h3 className="text-sm font-bold" style={{color: 'var(--text-primary)'}}>
                          {treaty.name}
                        </h3>
                        <span className="text-[11px] font-semibold" style={{color: 'var(--accent-text)'}}>
                          {TREATY_CATEGORY_LABEL[treaty.category]}
                        </span>
                      </div>
                      <p className="mt-0.5 text-[11px]" style={{color: 'var(--text-muted)'}}>
                        Alcance: {treaty.scope}
                      </p>
                      <p className="mt-2 text-xs leading-relaxed sm:text-sm" style={{color: 'var(--text-secondary)'}}>
                        {treaty.summary}
                      </p>
                      <p className="mt-2 text-xs leading-relaxed" style={{color: 'var(--text-secondary)'}}>
                        <strong style={{color: 'var(--text-primary)'}}>Aplica a:</strong> {treaty.appliesTo}
                      </p>
                    </article>
                  ))}
                </div>
              </section>

              <section aria-label="Qué sí puedes hacer y qué no" className="calm-surface rounded-2xl p-5">
                <h2 className="text-base font-bold sm:text-lg" style={{color: 'var(--text-primary)'}}>
                  Esto sí puedes hacerlo, esto no
                </h2>
                <p className="mt-1 text-xs sm:text-sm" style={{color: 'var(--text-secondary)'}}>
                  Te avisamos con calma y sin bloquearte. Si decides publicar saltando alguno de estos puntos, lo haces bajo tu responsabilidad.
                </p>

                <div className="mt-4 grid grid-cols-1 gap-5 md:grid-cols-2">
                  <div>
                    <h3 className="flex items-center gap-2 text-sm font-bold" style={{color: 'var(--success-text)'}}>
                      <CheckCircle2 className="h-4 w-4 shrink-0" aria-hidden="true" />
                      Sí puedes hacer esto
                    </h3>
                    <ul className="mt-2 space-y-1.5 text-xs leading-relaxed sm:text-sm" style={{color: 'var(--text-secondary)'}}>
                      {LEGAL_DO_LIST.map((line) => (
                        <li key={line}>· {line}</li>
                      ))}
                    </ul>
                  </div>

                  <div>
                    <h3 className="flex items-center gap-2 text-sm font-bold" style={{color: 'var(--danger-text)'}}>
                      <OctagonAlert className="h-4 w-4 shrink-0" aria-hidden="true" />
                      Evita hacer esto
                    </h3>
                    <ul className="mt-2 space-y-1.5 text-xs leading-relaxed sm:text-sm" style={{color: 'var(--text-secondary)'}}>
                      {LEGAL_DONT_LIST.map((line) => (
                        <li key={line}>· {line}</li>
                      ))}
                    </ul>
                  </div>
                </div>
              </section>
            </>
          )}
        </div>

        {/* Panel fijo derecho: Semáforo legal en vivo */}
        <aside aria-label="Semáforo legal" className="lg:sticky lg:top-20">
          <div
            className="rounded-2xl border p-5"
            style={{
              backgroundColor: st.bg,
              borderColor: 'var(--border-hairline)',
              color: st.text,
            }}
          >
            <div className="flex items-start gap-3">
              <StatusIcon className="mt-0.5 h-7 w-7 shrink-0" aria-hidden="true" />
              <div>
                <p className="text-xs font-semibold opacity-90">
                  Semáforo legal · {selectedCountry.name}
                </p>
                <h2 className="mt-0.5 text-lg font-bold leading-snug">{st.short} · {st.label}</h2>
              </div>
            </div>

            <p className="mt-3 text-xs leading-relaxed sm:text-sm">{evaluation.summary}</p>

            <div className="mt-4 flex items-center justify-between border-t border-current/20 pt-3 text-xs font-semibold">
              <span>Checklist completado</span>
              <span className="font-code">
                {evaluation.completedCount}/{evaluation.totalCount}
              </span>
            </div>

            {(evaluation.missingCritical.length > 0 ||
              evaluation.missingOptional.length > 0 ||
              evaluation.missingFields.length > 0) && (
              <div className="mt-3 space-y-1.5 border-t border-current/20 pt-3 text-xs leading-relaxed">
                {evaluation.missingCritical.length > 0 && (
                  <p>
                    <strong>Falta lo importante:</strong> {evaluation.missingCritical.join(', ')}.
                  </p>
                )}
                {evaluation.missingOptional.length > 0 && (
                  <p>
                    <strong>Recomendados:</strong> {evaluation.missingOptional.join(', ')}.
                  </p>
                )}
                {evaluation.missingFields.length > 0 && (
                  <p>
                    <strong>Sin llenar:</strong> {evaluation.missingFields.join(', ')}.
                  </p>
                )}
              </div>
            )}

            <div className="mt-4 flex flex-col gap-2">
              {section !== 'documents' && (
                <button
                  type="button"
                  onClick={() => setSection('documents')}
                  className="b3-tab-btn flex min-h-[40px] w-full items-center justify-center gap-2 rounded-xl px-4 text-xs font-semibold text-white"
                  style={{backgroundColor: 'var(--accent)'}}
                >
                  <FileText className="h-4 w-4 shrink-0" aria-hidden="true" />
                  Ver borradores listos
                </button>
              )}
              {section !== 'business' && docs.hasPlaceholders && (
                <button
                  type="button"
                  onClick={() => setSection('business')}
                  className="b3-tab-btn flex min-h-[38px] w-full items-center justify-center rounded-xl border border-current/30 px-3 text-xs font-semibold"
                >
                  Completar datos [[...]]
                </button>
              )}
            </div>

            <p className="mt-4 text-[11px] leading-relaxed opacity-90">
              Nota: Blue Codet no ofrece asesoría legal ni reemplaza a un abogado. Verifica la normativa vigente en {selectedCountry.name} ({selectedCountry.authority}) y los tratados internacionales aplicables antes de publicar; lo haces bajo tu propia responsabilidad.
            </p>
          </div>
        </aside>
      </div>
    </div>
  );
};

const inputStyle: React.CSSProperties = {
  backgroundColor: 'var(--bg-code)',
  borderColor: 'var(--border-hairline)',
  color: 'var(--text-primary)',
};

const Field: React.FC<{label: string; htmlFor: string; children: React.ReactNode}> = ({
  label,
  htmlFor,
  children,
}) => (
  <div>
    <label htmlFor={htmlFor} className="mb-1.5 block text-xs font-semibold sm:text-sm" style={{color: 'var(--text-primary)'}}>
      {label}
    </label>
    {children}
  </div>
);
