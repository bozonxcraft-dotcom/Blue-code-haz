import React, {useState} from 'react';
import {Check, ChevronDown, ChevronUp, Copy, Shield} from 'lucide-react';
import {copyToClipboard} from '../lib/clipboard';

type GuideTab = 'security' | 'testing' | 'delivery';

interface RuleItem {
  num: string;
  title: string;
  detail: string;
}

const PLUGIN_RULES: Record<GuideTab, ReadonlyArray<RuleItem>> = {
  security: [
    {
      num: '1',
      title: 'Nada crítico en el cliente',
      detail: 'CAPTCHA, autenticación, autorización y aprobación humana se validan siempre en el servidor. El navegador solo envía datos y recibe un token de sesión.',
    },
    {
      num: '2',
      title: 'Correo verificado + sesión firmada (no bloquear por IP)',
      detail: 'La IP solo sirve como señal de auditoría porque cambia en redes móviles, VPN o CGNAT; bloquear por IP expulsa a usuarios legítimos.',
    },
    {
      num: '3',
      title: 'CAPTCHA de producto de dos primos',
      detail: 'Dos primos aleatorios de al menos 64 bits verificados solo en el servidor. Máximo 3 intentos; se consume (un solo uso) únicamente al acertar.',
    },
    {
      num: '4',
      title: 'Límite de intentos doble (IP + correo)',
      detail: 'Por IP para frenar ráfagas desde un mismo origen y por correo para frenar ataques aunque cambien de IP.',
    },
    {
      num: '5',
      title: 'Puerta de aprobación humana (HITL)',
      detail: 'Ninguna ruta de IA que modifique código corre sin frase explícita de un solo uso, con caducidad ≤ 5 minutos y vinculada al mismo correo autenticado.',
    },
    {
      num: '6',
      title: 'Fail-closed por defecto',
      detail: 'Si falta cualquier verificación (sesión, correo, aprobación) o ocurre un fallo, la respuesta por defecto es denegar el acceso.',
    },
    {
      num: '7',
      title: 'Ofuscación polimórfica solo en cliente',
      detail: 'Nunca ofuscar lógica de servidor (simplemente no se envía al navegador). Si se ofusca código de cliente, usar semilla distinta por build.',
    },
    {
      num: '8',
      title: 'Honestidad sobre los límites',
      detail: 'Ninguna ofuscación equivale a cifrado ni existe detección de bots infalible. Explica qué tan sólida es cada capa y su límite real.',
    },
  ],
  testing: [
    {
      num: '9',
      title: 'Caso feliz y caso borde',
      detail: 'Toda función crítica (CAPTCHA, sesión, puerta HITL, límite de intentos) lleva al menos un test del caso feliz y uno de caso borde.',
    },
    {
      num: '10',
      title: 'Casos borde obligatorios',
      detail: 'Entrada vacía, nula, negativa, valores enormes, caracteres especiales o inyección (p. ej. SQL) y doble envío del formulario.',
    },
    {
      num: '11',
      title: 'Test de regresión por cada error',
      detail: 'Cada falla corregida deja una prueba que la reproduce para que no regrese en silencio.',
    },
    {
      num: '12',
      title: 'Pruebas de seguridad activas',
      detail: 'Simular fuerza bruta al CAPTCHA, robo/reuso de la frase HITL e inyección en respuestas, guardando evidencia real.',
    },
    {
      num: '13',
      title: 'Nunca probar contra producción',
      detail: 'Ejecutar siempre en entorno aislado (contenedores locales o CI efímero), nunca sobre datos reales.',
    },
    {
      num: '14',
      title: 'Cobertura honesta',
      detail: '100% en ramas críticas de seguridad y 70–80% global orientativo. Una prueba sin verificación real no cuenta.',
    },
    {
      num: '15',
      title: 'Reportar resultados reales',
      detail: 'Indicar siempre qué se probó, qué no se pudo probar y el resultado real; nunca afirmar "todo probado" sin ejecutarlo.',
    },
  ],
  delivery: [
    {
      num: '16',
      title: 'Variables distintas por entorno',
      detail: 'Separar desarrollo, pruebas y producción; nunca reutilizar el secreto de sesión ni claves de producción en pruebas.',
    },
    {
      num: '17',
      title: 'Plan de reversión (rollback) probado',
      detail: 'Identificar la versión anterior desplegable antes de publicar y probar el rollback al menos una vez.',
    },
    {
      num: '18',
      title: 'Controles previos al despliegue',
      detail: 'Pruebas en verde, auditoría de dependencias sin vulnerabilidades graves y linter sin advertencias.',
    },
    {
      num: '19',
      title: 'Evidencia verificable en la checklist',
      detail: 'Ningún ítem bloqueante se marca como completado sin salida de comando, captura o enlace comprobable.',
    },
    {
      num: '20',
      title: 'No inventar secciones faltantes',
      detail: 'Si falta documentación referenciada, declararlo explícitamente en vez de suponer su contenido.',
    },
  ],
};

const QUICK_AI_PROMPT =
  'Sigue las reglas de seguridad, pruebas y despliegue de las instrucciones del sistema (Plugin de seguridad + calidad/entrega: nada crítico en cliente, correo+sesión, CAPTCHA de dos primos en servidor, rate limit doble IP+correo, puerta HITL ≤5 min de un uso, fail-closed, pruebas con casos borde y evidencia real antes de desplegar).';

export const SecurityPluginGuide: React.FC = () => {
  const [open, setOpen] = useState(false);
  const [tab, setTab] = useState<GuideTab>('security');
  const [copied, setCopied] = useState(false);

  const handleCopyPrompt = async () => {
    const ok = await copyToClipboard(QUICK_AI_PROMPT);
    if (ok) {
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2200);
    }
  };

  return (
    <section
      aria-label="Reglas del Plugin de Seguridad y Calidad para IA"
      className="mt-6"
    >
      <div className="calm-surface rounded-3xl p-5 sm:p-6">
        <button
          type="button"
          onClick={() => setOpen((v) => !v)}
          aria-expanded={open}
          aria-controls="plugin-seguridad-panel"
          className="flex min-h-[44px] w-full items-center justify-between gap-3 text-left"
        >
          <div className="flex items-start gap-3">
            <span
              className="mt-0.5 flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl"
              style={{
                backgroundColor: 'var(--accent-soft)',
                color: 'var(--accent-text)',
              }}
            >
              <Shield className="h-5 w-5" aria-hidden="true" />
            </span>
            <div>
              <h2 className="text-base font-bold sm:text-lg" style={{color: 'var(--text-primary)'}}>
                Reglas del Sistema de Seguridad + Calidad/Entrega (20 reglas)
              </h2>
              <p className="mt-0.5 text-sm" style={{color: 'var(--text-secondary)'}}>
                Integradas en el análisis automático del Doctor (categoría 6: Plugin IA y control) y listas para copiar a otra IA.
              </p>
            </div>
          </div>
          {open ? (
            <ChevronUp className="h-5 w-5 shrink-0" style={{color: 'var(--text-secondary)'}} aria-hidden="true" />
          ) : (
            <ChevronDown className="h-5 w-5 shrink-0" style={{color: 'var(--text-secondary)'}} aria-hidden="true" />
          )}
        </button>

        {open && (
          <div
            id="plugin-seguridad-panel"
            className="mt-5 border-t pt-5"
            style={{borderColor: 'var(--border-hairline)'}}
          >
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div
                role="tablist"
                aria-label="Secciones de las reglas de seguridad"
                className="flex flex-wrap gap-1.5 rounded-2xl p-1"
                style={{backgroundColor: 'var(--bg-subtle)'}}
              >
                {(
                  [
                    {id: 'security', label: 'Seguridad (1–8)'},
                    {id: 'testing', label: 'Pruebas (9–15)'},
                    {id: 'delivery', label: 'Entrega (16–20)'},
                  ] as const
                ).map((item) => {
                  const active = tab === item.id;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      role="tab"
                      aria-selected={active}
                      onClick={() => setTab(item.id)}
                      className="min-h-[38px] rounded-xl px-3.5 text-xs font-semibold whitespace-nowrap transition-colors sm:text-sm"
                      style={{
                        backgroundColor: active ? 'var(--bg-surface)' : 'transparent',
                        color: active ? 'var(--accent-text)' : 'var(--text-secondary)',
                      }}
                    >
                      {item.label}
                    </button>
                  );
                })}
              </div>

              <button
                type="button"
                onClick={() => void handleCopyPrompt()}
                className="flex min-h-[40px] items-center gap-2 rounded-xl px-3.5 text-xs font-semibold text-white whitespace-nowrap sm:text-sm"
                style={{backgroundColor: 'var(--accent)'}}
              >
                {copied ? (
                  <>
                    <Check className="h-4 w-4 shrink-0" aria-hidden="true" />
                    Instrucción copiada
                  </>
                ) : (
                  <>
                    <Copy className="h-4 w-4 shrink-0" aria-hidden="true" />
                    Copiar orden rápida para IA
                  </>
                )}
              </button>
            </div>

            <ul className="mt-4 grid grid-cols-1 gap-3 md:grid-cols-2">
              {PLUGIN_RULES[tab].map((rule) => (
                <li
                  key={rule.num}
                  className="rounded-2xl border p-4"
                  style={{
                    backgroundColor: 'var(--bg-canvas)',
                    borderColor: 'var(--border-hairline)',
                  }}
                >
                  <div className="flex items-start gap-2.5">
                    <span
                      className="font-code mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-lg text-xs font-bold"
                      style={{
                        backgroundColor: 'var(--accent-soft)',
                        color: 'var(--accent-text)',
                      }}
                    >
                      {rule.num}
                    </span>
                    <div className="min-w-0">
                      <h3 className="text-sm font-bold" style={{color: 'var(--text-primary)'}}>
                        {rule.title}
                      </h3>
                      <p className="mt-1 text-xs leading-relaxed sm:text-sm" style={{color: 'var(--text-secondary)'}}>
                        {rule.detail}
                      </p>
                    </div>
                  </div>
                </li>
              ))}
            </ul>

            <p
              className="mt-4 rounded-2xl px-4 py-3 text-xs leading-relaxed"
              style={{
                backgroundColor: 'var(--bg-subtle)',
                color: 'var(--text-secondary)',
              }}
            >
              <strong style={{color: 'var(--text-primary)'}}>Límite real (Regla 8):</strong>{' '}
              Blue Codet es una app 100% local y sin servidor: no ejecuta login, CAPTCHA, rutas de
              IA ni ofuscación. Estas reglas te sirven como referencia y como revisión automática
              cuando analices código de proyectos web o servidores en el Doctor. La protección real
              viene de combinar capas en el servidor, aprobación humana, pruebas y auditoría.
            </p>
          </div>
        )}
      </div>
    </section>
  );
};
