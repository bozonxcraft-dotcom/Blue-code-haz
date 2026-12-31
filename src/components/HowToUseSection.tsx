import React from 'react';
import {ArrowRight} from 'lucide-react';
import type {AppView} from './AppHeader';
import {ToolCosmicIcon, type CosmicToolIconId} from './ToolCosmicIcon';

interface HowToUseSectionProps {
  onSelectTool: (view: Exclude<AppView, 'home'>) => void;
}

type ToolGuideId =
  | 'converter'
  | 'qr'
  | 'formatter'
  | 'doctor'
  | 'legal'
  | 'files'
  | 'performance'
  | 'containment'
  | 'toolbox'
  | 'learn'
  | 'bolsa'
  | 'os';

interface ToolGuideCard {
  id: ToolGuideId;
  targetView: Exclude<AppView, 'home'>;
  name: string;
  purpose: string;
  realExample: string;
  steps: readonly [string, string, string];
  tip?: string;
}

const GUIDE_CARDS: ReadonlyArray<ToolGuideCard> = [
  {
    id: 'converter',
    targetView: 'converter',
    name: '1. Convertidor',
    purpose: 'Para pasar tu código HTML, CSS y JS de un formato a otro sin dañarlo (unir, separar o pasar CSS a inline).',
    realExample: 'Tienes una página en 3 archivos separados y necesitas unirla en uno solo para compartirla.',
    steps: [
      'Pega tu código HTML, CSS o JS.',
      'Elige a qué formato lo quieres convertir.',
      'Copia o guarda el resultado listo.',
    ],
  },
  {
    id: 'qr',
    targetView: 'qr',
    name: '2. Generador QR',
    purpose: 'Para crear un QR de tu link, texto, Wi-Fi o proyecto para compartirlo.',
    realExample: 'Quieres que tu primo vea tu proyecto sin escribir el link: solo escanea.',
    steps: [
      'Escribe el link o texto.',
      'Dale a Generar QR.',
      'Descarga la imagen PNG o compártela.',
    ],
  },
  {
    id: 'formatter',
    targetView: 'formatter',
    name: '3. Formateador',
    purpose: 'Para dejar tu código bonito, ordenado, con espacios claros (o minificado para pesar menos).',
    realExample: 'Tu código está todo pegado y no se entiende: esto lo ordena en segundos.',
    steps: [
      'Pega tu código desordenado.',
      'Dale a Formatear (u Ordenar).',
      'Copia el código ya limpio.',
    ],
  },
  {
    id: 'doctor',
    targetView: 'doctor',
    name: '4. Doctor de Seguridad · Fase 2',
    purpose: 'Para revisar si tu proyecto tiene errores peligrosos, APIs externas, malware oculto o riesgos con los 5 sombreros ejecutables.',
    realExample: 'Tienes una contraseña "12345" metida en el código: el Doctor te avisa.',
    steps: [
      'Pega tu HTML / CSS / JS o sube tu archivo (hasta 2 MB) o .zip.',
      'Dale a Revisar mi proyecto o haz clic en un sombrero (Blanco, Gris, Rojo, Azul o Negro).',
      'Mira el semáforo: Seguro / Ojo / Grave y sigue el "Arréglalo así: paso 1, 2, 3".',
    ],
    tip: 'En Básico te explica largo con ejemplo; en Avanzado solo te muestra el error y tú lo corriges.',
  },
  {
    id: 'legal',
    targetView: 'legal',
    name: '5. Doctor Legal · Fase 3',
    purpose: 'Para generar borradores legales según el país (Colombia Ley 1581, EE. UU., Venezuela, Reino Unido, UE, China) y revisar tratados internacionales.',
    realExample: 'Quieres publicar tu app o juego en varios países y no sabes qué normativa consultar.',
    steps: [
      'Elige el país o filtra los tratados (Ciberseguridad, Datos y Web, Juegos).',
      'Escribe tu nombre o razón social, identificación y datos básicos de tu app.',
      'Marca el checklist y descarga tus Términos y tu Política.',
    ],
  },
  {
    id: 'learn',
    targetView: 'learn',
    name: '6. Aprende',
    purpose: 'Para aprender poco a poco, con retos que suben de dificultad real.',
    realExample: 'Hoy aprendes qué es un QR, mañana aprendes a hacer uno avanzado.',
    steps: [
      'Entra a Aprende y mira tu nivel actual.',
      'Completa el reto del día y tus mini retos.',
      'Cuando completes 10 retos, subes de Básico a Normal y luego a Avanzado.',
    ],
  },
  {
    id: 'files',
    targetView: 'files',
    name: '7. Mis Archivos · Fase 6',
    purpose: 'Para ver tu código con comodidad, sin copiar y pegar.',
    realExample: 'Tienes una carpeta o .zip con 10 archivos y quieres verlos uno por uno.',
    steps: [
      'Dale a Abrir carpeta o Abrir archivo / .zip.',
      'Toca el archivo que quieres ver en la lista del lado.',
      'Dale a "Enviar al Doctor" o "Enviar al Formateador" sin copiar nada.',
    ],
    tip: 'Ojo: si es .exe o .apk, Blue Codet NO lo ejecuta; solo te muestra nombre y peso por seguridad.',
  },
  {
    id: 'performance',
    targetView: 'files',
    name: '8. Rendimiento',
    purpose: 'Para ver si tu app está pesada o liviana y qué tipo de archivo ocupa más.',
    realExample: 'Tu app pesa demasiado y no sabes qué carpeta o archivo reducir primero.',
    steps: [
      'Entra a Mis Archivos y Rendimiento.',
      'Alterna entre gráfica Circular (dona), Barra o Graficar (modelos 3D y archivos .obj).',
      'Detecta los archivos más pesados o gira tus modelos 3D antes de publicar.',
    ],
  },
  {
    id: 'containment',
    targetView: 'containment',
    name: '9. Contención / Ayuda',
    purpose: 'Para cuando te estresas con el código y necesitas calmarte y proteger tu trabajo.',
    realExample: 'Llevas 1 hora y no te sale nada: entras aquí, bajas el ritmo y vuelves tranquilo.',
    steps: [
      'Entra a Contención / Ayuda.',
      'Usa el Modo Tranquilo o el checklist guiado para calmarte.',
      'Exporta tu respaldo y vuelve a tu proyecto con calma.',
    ],
  },
  {
    id: 'toolbox',
    targetView: 'toolbox',
    name: '10. Navaja Suiza',
    purpose: 'Para tener herramientas útiles en un solo lugar: HTML↔Texto, Lector QR, Plantillas, Notas y Controladores (teclado/ratón/USB/TV).',
    realExample: 'Conectas un teclado a Linux, Android o Smart TV y necesitas identificarlo, corregir teclas o saber los pasos.',
    steps: [
      'Abre la Navaja Suiza y elige la pestaña que necesites (incluida Controladores).',
      'Usa utilidades offline, pega tu salida de lsusb o elige tu dispositivo.',
      'Revisa la explicación y cómo deshacer cada script antes de ejecutarlo.',
    ],
  },
  {
    id: 'bolsa',
    targetView: 'bolsa',
    name: '11. Bolsa de Valores (Híbrida)',
    purpose: 'Para hacer análisis cuantitativo educativo con o sin internet: gráficas en Canvas puro, estadísticas, Markov, Monte Carlo, bootstrap y simulador de aportes.',
    realExample: 'Quieres probar escenarios de una acción con datos guardados, tu propio CSV o la descarga opcional en línea.',
    steps: [
      'Abre Bolsa de Valores y revisa la insignia de origen de datos (En línea / Caché local / Ejemplo).',
      'Sube un CSV válido (Date, Open, High, Low, Close, Volume) o usa las 6 empresas integradas.',
      'Explora las pestañas de Gráficas, Estadísticas, Estado de resultados, Proyección y Aportes.',
    ],
    tip: 'Todo se calcula en el navegador sin librerías externas. Datos con fines educativos; no es asesoría financiera.',
  },
  {
    id: 'os',
    targetView: 'settings',
    name: '12. Blue Codet OS y Seguridad',
    purpose: 'Guía del sistema de ventanas y reglas de seguridad.',
    realExample: 'Cambiar de app o desbloquear el modo administrador.',
    steps: [
      'Menú ☰ o barra lateral y hexágono central para abrir apps.',
      'Todo corre offline: no ejecuta .exe/.apk ni sube archivos sin permiso.',
      'Admin protegido: toca 3 veces a Robetbot y valida la clave local.',
    ],
  },
];

const GUIDE_ICON_META: Record<ToolGuideId, {iconId: CosmicToolIconId; cosmicPos: string}> = {
  converter: {iconId: 'converter', cosmicPos: '24% 26%'},
  qr: {iconId: 'qr', cosmicPos: '46% 36%'},
  formatter: {iconId: 'formatter', cosmicPos: '68% 48%'},
  doctor: {iconId: 'doctor', cosmicPos: '52% 40%'},
  legal: {iconId: 'legal', cosmicPos: '32% 58%'},
  files: {iconId: 'files', cosmicPos: '44% 62%'},
  performance: {iconId: 'bolsa', cosmicPos: '58% 44%'},
  containment: {iconId: 'containment', cosmicPos: '20% 66%'},
  toolbox: {iconId: 'toolbox', cosmicPos: '78% 28%'},
  learn: {iconId: 'learn', cosmicPos: '62% 32%'},
  bolsa: {iconId: 'bolsa', cosmicPos: '58% 44%'},
  os: {iconId: 'doctor', cosmicPos: '52% 40%'},
};

const CustomToolIcon: React.FC<{id: ToolGuideId}> = ({id}) => {
  const meta = GUIDE_ICON_META[id];
  return <ToolCosmicIcon id={meta.iconId} cosmicPos={meta.cosmicPos} sizeClass="h-12 w-12" />;
};

export const HowToUseSection: React.FC<HowToUseSectionProps> = ({onSelectTool}) => {
  return (
    <section
      id="como-usar-blue-codet"
      aria-label="Cómo usar Blue Codet"
      className="relative z-10 mt-14 scroll-mt-24 border-t pt-12 sm:mt-16"
      style={{borderColor: 'rgba(198, 222, 255, 0.28)'}}
    >
      <div className="mx-auto max-w-2xl text-center">
        <h2 className="cosmos-text-primary text-2xl font-bold tracking-tight sm:text-3xl">
          Cómo usar Blue Codet
        </h2>
        <p className="cosmos-text-secondary mt-2.5 text-sm leading-relaxed sm:text-base">
          Guía rápida de cada herramienta con un ejemplo real y 3 pasos claros para empezar sin enredos.
        </p>
      </div>

      <div className="mt-8 grid grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-3">
        {GUIDE_CARDS.map((card) => (
          <article
            key={card.id}
            className={`calm-surface flex flex-col justify-between rounded-3xl p-5 sm:p-6 ${
              card.id === 'bolsa' ? 'md:col-span-2 lg:col-span-2' : ''
            }`}
          >
            <div>
              <div className="flex items-center gap-3.5">
                <CustomToolIcon id={card.id} />
                <h3 className="text-lg font-bold tracking-tight" style={{color: 'var(--text-primary)'}}>
                  {card.name}
                </h3>
              </div>

              <p className="mt-3 text-sm leading-relaxed" style={{color: 'var(--text-primary)'}}>
                {card.purpose}
              </p>

              <p className="mt-2.5 text-xs leading-relaxed" style={{color: 'var(--text-secondary)'}}>
                <strong style={{color: 'var(--accent-text)'}}>Ejemplo real:</strong> {card.realExample}
              </p>

              <ol className="mt-3.5 space-y-1.5 text-xs leading-relaxed" style={{color: 'var(--text-secondary)'}}>
                {card.steps.map((step, idx) => (
                  <li key={`${card.id}-step-${idx}`} className="flex items-start gap-2">
                    <span
                      className="font-code mt-0.5 flex h-4 w-4 shrink-0 items-center justify-center rounded-full text-[11px] font-bold"
                      style={{
                        backgroundColor: 'var(--bg-subtle)',
                        color: 'var(--accent-text)',
                      }}
                    >
                      {idx + 1}
                    </span>
                    <span>{step}</span>
                  </li>
                ))}
              </ol>

              {card.tip && (
                <p
                  className="mt-3 rounded-xl px-3 py-2 text-xs leading-relaxed"
                  style={{
                    backgroundColor: 'var(--bg-subtle)',
                    color: 'var(--text-secondary)',
                  }}
                >
                  <strong style={{color: 'var(--accent-text)'}}>Tip:</strong> {card.tip}
                </p>
              )}
            </div>

            <button
              type="button"
              onClick={() => onSelectTool(card.targetView)}
              className="mt-5 flex min-h-[44px] w-full items-center justify-center gap-2 rounded-xl px-4 text-sm font-semibold text-white transition-opacity hover:opacity-95"
              style={{backgroundColor: 'var(--accent)'}}
            >
              Probar ahora
              <ArrowRight className="h-4 w-4 shrink-0" aria-hidden="true" />
            </button>
          </article>
        ))}
      </div>
    </section>
  );
};
