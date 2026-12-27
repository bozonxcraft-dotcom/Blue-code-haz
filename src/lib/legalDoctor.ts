export type LegalCountryCode = 'CO' | 'US' | 'VE' | 'UK' | 'EU' | 'CN';

export type LegalLight = 'green' | 'yellow' | 'red';

export type LegalDocTab = 'terms' | 'privacy' | 'cookies';

export type TreatyCategory = 'all' | 'cybersecurity' | 'web_data' | 'games';

export interface LegalChecklist {
  hasTerms: boolean;
  hasPrivacyPolicy: boolean;
  hasConsentButton: boolean;
  hasVisibleNit: boolean;
  knowsStoredData: boolean;
}

export interface LegalCountryConfig {
  code: LegalCountryCode;
  name: string;
  authority: string;
  mainLawLabel: string;
  taxIdLabel: string;
  privacyTabLabel: string;
  privacyFilename: string;
  currencyLabel: string;
  webAndGamesNote: string;
  keyRequirements: ReadonlyArray<string>;
  active: boolean;
}

export interface InternationalTreaty {
  id: string;
  name: string;
  category: Exclude<TreatyCategory, 'all'>;
  scope: string;
  summary: string;
  appliesTo: string;
}

export const LEGAL_COUNTRIES: ReadonlyArray<LegalCountryConfig> = [
  {
    code: 'CO',
    name: 'Colombia',
    authority: 'Superintendencia de Industria y Comercio (SIC)',
    mainLawLabel: 'Ley 1581 de 2012 · Ley 1480 de 2011 · Ley 2439 de 2024',
    taxIdLabel: 'NIT',
    privacyTabLabel: 'Política Ley 1581',
    privacyFilename: 'politica-privacidad-ley-1581.md',
    currencyLabel: 'pesos colombianos (COP)',
    webAndGamesNote:
      'Para apps y juegos con pagos en línea en Colombia aplica el Estatuto del Consumidor (Ley 1480) y protección reforzada para menores.',
    keyRequirements: [
      'Autorización previa y expresa para tratar datos personales (Ley 1581).',
      'Derecho de retracto y reversión de pago en ventas a distancia.',
      'Verificar si corresponde inscribir bases de datos en el RNBD.',
    ],
    active: true,
  },
  {
    code: 'US',
    name: 'Estados Unidos',
    authority: 'FTC · Autoridades estatales (p. ej. CPPA en California)',
    mainLawLabel: 'CCPA/CPRA · COPPA · DMCA · CAN-SPAM · Estándares FTC',
    taxIdLabel: 'EIN / ID fiscal',
    privacyTabLabel: 'Privacidad (CCPA / COPPA)',
    privacyFilename: 'politica-privacidad-us.md',
    currencyLabel: 'dólares estadounidenses (USD)',
    webAndGamesNote:
      'Si tu app o juego atiende menores de 13 años aplica COPPA (consentimiento parental verificable). Para contenido de usuarios, considera aviso DMCA.',
    keyRequirements: [
      'Publicar aviso claro de qué datos se recopilan, venden o comparten (CCPA/CPRA si aplica).',
      'Obtener permiso verificable de padres para usuarios menores de 13 años (COPPA).',
      'En correos comerciales incluir dirección y botón fácil de baja (CAN-SPAM).',
    ],
    active: true,
  },
  {
    code: 'VE',
    name: 'Venezuela',
    authority: 'SUSCERTE · CONATEL · SUNDDE (según materia)',
    mainLawLabel: 'Ley Especial contra los Delitos Informáticos · Ley de Mensajes de Datos · Art. 28 CRBV',
    taxIdLabel: 'RIF',
    privacyTabLabel: 'Privacidad y Habeas Data',
    privacyFilename: 'politica-privacidad-ve.md',
    currencyLabel: 'bolívares (VES) / moneda acordada',
    webAndGamesNote:
      'Protege la integridad de sistemas y datos conforme a la Ley Especial contra los Delitos Informáticos (2001) y valida firmas/documentos electrónicos.',
    keyRequirements: [
      'Respetar el derecho constitucional de acceso, rectificación y privacidad (Art. 28 CRBV).',
      'No acceder ni alterar sistemas sin permiso (Ley Especial contra los Delitos Informáticos).',
      'Incluir datos visibles de identificación del prestador y vías de atención.',
    ],
    active: true,
  },
  {
    code: 'UK',
    name: 'Inglaterra (Reino Unido)',
    authority: 'Information Commissioner’s Office (ICO)',
    mainLawLabel: 'UK GDPR · Data Protection Act 2018 · PECR · Online Safety Act',
    taxIdLabel: 'Company No. / VAT',
    privacyTabLabel: 'Privacidad (UK GDPR)',
    privacyFilename: 'politica-privacidad-uk.md',
    currencyLabel: 'libras esterlinas (GBP)',
    webAndGamesNote:
      'Para webs y juegos accesibles a menores en Reino Unido aplica el Age Appropriate Design Code (Children’s Code) y Online Safety Act.',
    keyRequirements: [
      'Definir base legal clara para tratar datos personales (UK GDPR).',
      'Solicitar permiso previo antes de instalar cookies no esenciales (PECR).',
      'Aplicar privacidad por defecto para menores (Children’s Code de la ICO).',
    ],
    active: true,
  },
  {
    code: 'EU',
    name: 'Unión Europea (Web y Juegos)',
    authority: 'Autoridad de Protección de Datos del Estado miembro · EDPB',
    mainLawLabel: 'GDPR (RGPD) · ePrivacy · DSA · NIS2 · PEGI (juegos)',
    taxIdLabel: 'NIF-IVA / VAT',
    privacyTabLabel: 'Privacidad (GDPR)',
    privacyFilename: 'politica-privacidad-eu.md',
    currencyLabel: 'euros (EUR)',
    webAndGamesNote:
      'En sistemas de juegos y plataformas digitales en la UE: usa clasificación por edades (PEGI), informa compras integradas y probabilidades de objetos aleatorios (loot boxes) y cumple las reglas de transparencia de la DSA.',
    keyRequirements: [
      'Consentimiento explícito, informado y revocable para cookies y rastreadores (GDPR/ePrivacy).',
      'Permitir acceso, rectificación, borrado ("derecho al olvido") y portabilidad de datos.',
      'En juegos digitales: mostrar edad PEGI, costos reales de microtransacciones y control parental.',
    ],
    active: true,
  },
  {
    code: 'CN',
    name: 'China',
    authority: 'Cyberspace Administration of China (CAC) · MIIT · NPPA',
    mainLawLabel: 'PIPL · DSL (Seguridad de Datos) · CSL (Ciberseguridad) · Licencia ICP',
    taxIdLabel: 'USCC / Registro ICP',
    privacyTabLabel: 'Privacidad (PIPL)',
    privacyFilename: 'politica-privacidad-cn.md',
    currencyLabel: 'yuanes chinos (CNY)',
    webAndGamesNote:
      'Alojar una web accesible en China continental suele exigir licencia/registro ICP ante el MIIT. Para videojuegos comerciales aplican aprobación NPPA, verificación de identidad real y límites de horario para menores.',
    keyRequirements: [
      'Obtener consentimiento separado para datos sensibles y transferencias fuera de China (PIPL).',
      'Clasificar y proteger datos importantes según la Ley de Seguridad de Datos (DSL).',
      'Verificar requisitos de registro ICP (webs) y aprobación NPPA / anti-adicción (juegos).',
    ],
    active: true,
  },
];

export const INTERNATIONAL_TREATIES: ReadonlyArray<InternationalTreaty> = [
  {
    id: 'budapest',
    name: 'Convenio de Budapest sobre Cibercrimen',
    category: 'cybersecurity',
    scope: 'Internacional (Consejo de Europa + países adheridos)',
    summary:
      'Primer tratado internacional contra delitos informáticos (acceso ilícito, fraude digital, malware e interferencia de sistemas). Fomenta cooperación entre países.',
    appliesTo: 'Aplicaciones web, servidores y gestión de incidentes de ciberseguridad.',
  },
  {
    id: 'convenio-108',
    name: 'Convenio 108+ (Protección de Datos)',
    category: 'web_data',
    scope: 'Internacional',
    summary:
      'Tratado vinculante sobre tratamiento automatizado de datos personales y flujo transfronterizo seguro de información.',
    appliesTo: 'Páginas web, formularios, bases de datos y apps con usuarios en varios países.',
  },
  {
    id: 'berna-ompi',
    name: 'Convenio de Berna y Tratados OMPI (WCT/WPPT)',
    category: 'web_data',
    scope: 'Internacional (OMPI / WIPO)',
    summary:
      'Protege automáticamente los derechos de autor de código fuente, interfaces, música, gráficos y textos sin exigir registro en cada país.',
    appliesTo: 'Páginas web, software, bibliotecas open source y videojuegos.',
  },
  {
    id: 'iso-27001',
    name: 'ISO/IEC 27001 y 27002',
    category: 'cybersecurity',
    scope: 'Estándar internacional de gestión',
    summary:
      'Marco de referencia para gestionar seguridad de la información: control de accesos, copias de respaldo, cifrado y respuesta ante incidentes.',
    appliesTo: 'Organizaciones y proyectos que custodian datos o código crítico.',
  },
  {
    id: 'owasp',
    name: 'OWASP Top 10 / ASVS',
    category: 'cybersecurity',
    scope: 'Estándar técnico global',
    summary:
      'Lista abierta de los riesgos web más críticos (inyección, control de acceso roto, fallas criptográficas, SSRF) y criterios de verificación.',
    appliesTo: 'Desarrollo y auditoría de páginas web, APIs y backends.',
  },
  {
    id: 'wcag',
    name: 'WCAG 2.1 / 2.2 (Nivel AA)',
    category: 'web_data',
    scope: 'Estándar internacional (W3C)',
    summary:
      'Guía global de accesibilidad web: contraste legible, navegación con teclado y soporte para lectores de pantalla.',
    appliesTo: 'Sitios web, apps educativas y servicios públicos o comerciales.',
  },
  {
    id: 'juegos-clasificacion',
    name: 'Estándares globales de juegos (IARC · PEGI · ESRB)',
    category: 'games',
    scope: 'Internacional (UE, Reino Unido, América y tiendas digitales)',
    summary:
      'Sistemas de clasificación por edades, advertencias de violencia o lenguaje, compras dentro del juego y transparencia en mecánicas aleatorias.',
    appliesTo: 'Videojuegos web, móviles, de escritorio y plataformas interactivas.',
  },
];

export const COLOMBIA_CHECKLIST_ITEMS: ReadonlyArray<LegalChecklistItemMeta> = [
  {
    key: 'hasTerms',
    label: 'Tengo Términos y Condiciones',
    critical: true,
    helper: 'Explica reglas de uso, pagos, entregas o soporte de tu proyecto.',
  },
  {
    key: 'hasPrivacyPolicy',
    label: 'Tengo Política de Privacidad y Tratamiento de Datos',
    critical: true,
    helper: 'Debe estar visible desde el pie de página en todas tus pantallas.',
  },
  {
    key: 'hasConsentButton',
    label: 'Tengo botón o casilla de "Acepto tratamiento de datos"',
    critical: true,
    helper: 'Casilla sin marcar de antemano junto a cada formulario donde pidas datos.',
  },
  {
    key: 'hasVisibleNit',
    label: 'Puse mi identificación fiscal / registro visible si es negocio',
    critical: false,
    helper: 'Ej: NIT (CO), EIN (US), RIF (VE), VAT (UK/EU) o USCC/ICP (CN).',
  },
  {
    key: 'knowsStoredData',
    label: 'Sé qué datos guardo en mi base de datos y por qué',
    critical: false,
    helper: 'Pide solo lo necesario y explica para qué usas cada dato.',
  },
];

export interface LegalChecklistItemMeta {
  key: keyof LegalChecklist;
  label: string;
  critical: boolean;
  helper: string;
}

export const LEGAL_DO_LIST: ReadonlyArray<string> = [
  'Pedir solo los datos que de verdad necesitas (por ejemplo: nombre y correo).',
  'Explicar con palabras claras para qué usas esos datos y cómo pueden pedir que los borres.',
  'Poner la casilla de autorización sin marcar y separada de publicidad o boletines.',
  'Guardar constancia de cuándo y qué versión del texto aceptó la persona.',
  'Usar el banner de cookies solo si tienes analítica, píxeles o anuncios.',
  'Si publicas juegos o apps para menores, aplicar clasificación por edades y permisos claros.',
];

export const LEGAL_DONT_LIST: ReadonlyArray<string> = [
  'Usar casillas premarcadas o frases como "al seguir navegando aceptas todo".',
  'Publicar textos legales con datos inventados o con espacios [[...]] sin llenar.',
  'Comprar, compartir o usar listas de contactos sin permiso expreso.',
  'Ocultar el precio final, suscripciones automáticas o microtransacciones.',
  'Enviar mensajes comerciales fuera de horario o sin opción fácil para darse de baja.',
];

export interface LegalFormInput {
  country: LegalCountryCode;
  businessName: string;
  nit: string;
  email: string;
  city: string;
  address: string;
  phone: string;
  website: string;
  usesNonEssentialCookies: boolean;
  checklist: LegalChecklist;
}

export interface LegalEvaluation {
  light: LegalLight;
  completedCount: number;
  totalCount: number;
  missingCritical: string[];
  missingOptional: string[];
  missingFields: string[];
  summary: string;
}

export function getCountryConfig(code: LegalCountryCode): LegalCountryConfig {
  return LEGAL_COUNTRIES.find((c) => c.code === code) ?? LEGAL_COUNTRIES[0];
}

export function evaluateLegalReadiness(input: LegalFormInput): LegalEvaluation {
  const missingCritical: string[] = [];
  const missingOptional: string[] = [];

  for (const item of COLOMBIA_CHECKLIST_ITEMS) {
    if (!input.checklist[item.key]) {
      if (item.critical) missingCritical.push(item.label);
      else missingOptional.push(item.label);
    }
  }

  const missingFields: string[] = [];
  if (!input.businessName.trim()) missingFields.push('Nombre del negocio');
  if (!input.email.trim()) missingFields.push('Correo de contacto');
  if (!input.city.trim()) missingFields.push('Ciudad');

  const totalCount = COLOMBIA_CHECKLIST_ITEMS.length;
  const completedCount = totalCount - missingCritical.length - missingOptional.length;

  if (missingCritical.length > 0) {
    return {
      light: 'red',
      completedCount,
      totalCount,
      missingCritical,
      missingOptional,
      missingFields,
      summary: `Te faltan ${missingCritical.length} ${missingCritical.length === 1 ? 'punto clave' : 'puntos clave'} antes de publicar. Puedes continuar bajo tu responsabilidad, pero conviene completarlos primero.`,
    };
  }

  if (missingOptional.length > 0 || missingFields.length > 0) {
    return {
      light: 'yellow',
      completedCount,
      totalCount,
      missingCritical,
      missingOptional,
      missingFields,
      summary: 'Ya cubriste lo más importante, pero aún quedan detalles o datos por completar en tus textos.',
    };
  }

  return {
    light: 'green',
    completedCount,
    totalCount,
    missingCritical,
    missingOptional,
    missingFields,
    summary: 'Cumples todos los puntos del checklist inicial y tus textos ya tienen tus datos básicos. Recuerda que conviene revisarlos con un abogado local antes de publicar.',
  };
}

function fieldOrPlaceholder(value: string, placeholder: string): string {
  const clean = value.trim();
  return clean ? clean : placeholder;
}

export function getTodayLabel(): string {
  const now = new Date();
  return now.toLocaleDateString('es-CO', {
    year: 'numeric',
    month: 'long',
    day: 'numeric',
  });
}

export function generateLegalDocuments(input: LegalFormInput): {
  terms: string;
  privacy: string;
  cookies: string;
  cookieBanner: string;
  hasPlaceholders: boolean;
} {
  const cfg = getCountryConfig(input.country);
  const name = fieldOrPlaceholder(input.businessName, '[[RAZON_SOCIAL]]');
  const nit = fieldOrPlaceholder(input.nit, `[[${cfg.code === 'CO' ? 'NIT' : 'ID_FISCAL'}]]`);
  const email = fieldOrPlaceholder(input.email, '[[CORREO_HABEAS_DATA]]');
  const city = fieldOrPlaceholder(input.city, '[[CIUDAD]]');
  const address = fieldOrPlaceholder(input.address, '[[DIRECCION]]');
  const phone = fieldOrPlaceholder(input.phone, '[[TELEFONO]]');
  const site = fieldOrPlaceholder(input.website, '[[SITIO_WEB]]');
  const today = getTodayLabel();

  if (input.country === 'CO') {
    const terms = `# Términos y Condiciones

Versión: 1.0  |  Vigente desde: ${today}

## 1. Quiénes somos
${name}, identificado con NIT ${nit}, con domicilio en ${address}, ${city}, Colombia.
Correo de atención: ${email}  |  Teléfono: ${phone}  |  Sitio web: ${site}.

## 2. Uso del sitio
Al usar este sitio o sus herramientas te comprometes a hacer un uso lícito y respetuoso. No está permitido intentar vulnerar la seguridad ni usar el contenido sin autorización.

## 3. Productos o servicios
Describimos los productos y servicios de forma clara y veraz. Las imágenes de referencia buscan representar el resultado lo más fielmente posible.

## 4. Precios y pagos (si aplica)
Los precios se muestran en pesos colombianos (COP) con impuestos incluidos. Antes de pagar verás cualquier costo adicional de envío o comisión. Los pagos electrónicos se procesan mediante pasarelas certificadas; no almacenamos números completos de tarjeta ni códigos de seguridad.

## 5. Derecho de retracto (compras a distancia)
Si compras productos o servicios en línea, puedes ejercer el derecho de retracto dentro de los cinco (5) días hábiles siguientes a la entrega del bien o a la celebración del contrato de servicio, escribiendo a ${email}. La devolución del dinero se realiza en un máximo de quince (15) días calendario desde que ejerces el derecho y cumples las condiciones de ley. Solo aplican las excepciones previstas en la ley colombiana.

## 6. Reversión del pago
Cuando pagues con tarjeta o instrumento electrónico y ocurra fraude, operación no solicitada, no entrega del pedido o entrega defectuosa o distinta, puedes solicitar la reversión dentro de los cinco (5) días hábiles siguientes presentando tu queja ante nosotros (${email}) y ante tu entidad financiera.

## 7. Peticiones, quejas y reclamos (PQRS)
Puedes enviarnos tus consultas, quejas, reclamos o sugerencias al correo ${email} o al teléfono ${phone}. Cada solicitud queda registrada con fecha y se atiende en los plazos legales.

## 8. Propiedad intelectual
El diseño, marca y textos propios pertenecen a ${name} o a sus respectivos licenciantes.

## 9. Protección de datos personales
El tratamiento de tus datos se rige por nuestra Política de Privacidad y Tratamiento de Datos Personales (Ley 1581 de 2012).

## 10. Ley aplicable y autoridad
Estos términos se rigen por las leyes de la República de Colombia. Para dudas o quejas como consumidor puedes acudir a la Superintendencia de Industria y Comercio (SIC).`;

    const privacy = `# Política de Privacidad y Tratamiento de Datos Personales

Versión: 1.0  |  Vigente desde: ${today}

## 1. Responsable del tratamiento
${name}, NIT ${nit}, domicilio en ${address}, ${city}, Colombia.
Correo de habeas data: ${email}  |  Teléfono: ${phone}  |  Sitio web: ${site}.

## 2. Marco legal
Esta política se rige por la Ley Estatutaria 1581 de 2012 y sus normas reglamentarias en Colombia.

## 3. Datos que recogemos
Recogemos únicamente los datos estrictamente necesarios para prestar el servicio o responder tu solicitud (por ejemplo: nombre, correo, teléfono o los datos que decidas escribir en un formulario). No pedimos datos sensibles salvo que sean indispensables y siempre de forma voluntaria.

## 4. Para qué usamos los datos (finalidades)
- Atender tus mensajes, solicitudes, pedidos o soporte.
- Cumplir obligaciones legales, contables o contractuales cuando correspondan.
- Enviar comunicaciones comerciales solo si marcaste una casilla opcional y separada para ello.

## 5. Terceros y encargados
Si compartimos datos con proveedores (por ejemplo: alojamiento, correo o pasarela de pagos), se hace únicamente para cumplir las finalidades anteriores y con deberes de confidencialidad y seguridad. Si algún proveedor opera fuera de Colombia, se informa en este documento.

## 6. Tus derechos como titular
Tienes derecho a:
- Conocer, actualizar y rectificar tus datos personales.
- Solicitar prueba de la autorización otorgada.
- Ser informado sobre el uso que se da a tus datos.
- Presentar quejas ante la Superintendencia de Industria y Comercio (SIC).
- Revocar tu autorización y pedir la supresión de tus datos cuando no exista un deber legal de conservarlos.
- Acceder de forma gratuita a tus datos personales.

## 7. Cómo ejercer tus derechos
Escribe a ${email} indicando tu nombre, documento, descripción de tu solicitud y un medio de contacto.
- Consultas: máximo diez (10) días hábiles (prorrogables por cinco (5) días hábiles adicionales).
- Reclamos: máximo quince (15) días hábiles (prorrogables por ocho (8) días hábiles adicionales).

## 8. Menores de edad
No recogemos datos de niñas, niños o adolescentes sin autorización de su representante legal.

## 9. Seguridad y conservación
Aplicamos medidas técnicas y administrativas razonables para cuidar la información. Conservamos los datos solo durante el tiempo necesario para cumplir la finalidad o una obligación legal.

## 10. Cambios a esta política
Publicaremos cualquier actualización en esta misma página indicando su nueva fecha de vigencia.

## 11. Registro Nacional de Bases de Datos (RNBD)
Confirmar con tu asesor o con la SIC si por tamaño y tipo de empresa te corresponde inscribir tus bases de datos en el RNBD.`;

    const cookies = input.usesNonEssentialCookies
      ? `# Aviso y Política de Cookies

Versión: 1.0  |  Vigente desde: ${today}

Usamos cookies esenciales para que el sitio funcione correctamente y, únicamente con tu permiso, cookies de analítica o publicidad para mejorar el servicio.

| Tipo | Para qué sirve | ¿Requiere permiso? |
|---|---|---|
| Esenciales | Mantener la sesión, preferencias (como modo oscuro) y funcionamiento básico | No |
| Analítica | Entender cuántas personas visitan el sitio y qué mejorar | Sí |
| Publicidad | Medir o mostrar anuncios relevantes | Sí |

No activamos cookies de analítica ni publicidad hasta que pulses "Aceptar". Puedes cambiar tu decisión en cualquier momento desde el enlace "Preferencias de cookies" en el pie de página.

Responsable: ${name} · Contacto: ${email}.`
      : `# Aviso de Cookies

Versión: 1.0  |  Vigente desde: ${today}

Este sitio funciona únicamente con almacenamiento y cookies esenciales (por ejemplo, recordar tu tema claro u oscuro o tus borradores en este dispositivo).

No usamos cookies de analítica, seguimiento ni publicidad de terceros, por lo que no se muestra un banner de consentimiento de cookies.

Responsable: ${name} · Contacto: ${email}.`;

    const cookieBanner = input.usesNonEssentialCookies
      ? 'Usamos cookies esenciales para que el sitio funcione. Con tu permiso, también de analítica o publicidad. [Más información]  |  [Aceptar]  [Rechazar]  [Configurar]'
      : 'No necesitas banner de cookies mientras solo uses almacenamiento esencial en el dispositivo.';

    const hasPlaceholders = /\[\[[A-Z_]+\]\]/.test(`${terms}\n${privacy}\n${cookies}`);
    return {terms, privacy, cookies, cookieBanner, hasPlaceholders};
  }

  // Jurisdicciones adicionales: US, VE, UK, EU, CN (borradores informativos en español)
  const terms = `# Términos y Condiciones — ${cfg.name}

Versión: 1.0  |  Vigente desde: ${today}

## 1. Identificación del responsable
${name}, ${cfg.taxIdLabel}: ${nit}, con domicilio en ${address}, ${city}, ${cfg.name}.
Correo: ${email}  |  Teléfono: ${phone}  |  Sitio web: ${site}.

## 2. Uso aceptable y ciberseguridad
El uso del sitio o aplicación debe ser lícito y respetuoso. Está prohibido intentar accesos no autorizados, interferir con el servicio o extraer datos sin permiso (alineado con estándares internacionales como el Convenio de Budapest y OWASP).

## 3. Servicios, pagos y transparencia
Los precios aplicables (si los hay) se muestran en ${cfg.currencyLabel} antes de confirmar cualquier compra, indicando impuestos o cargos adicionales.

## 4. Aplicaciones web y juegos digitales
${cfg.webAndGamesNote}

## 5. Propiedad intelectual
El código, marca, interfaz y contenido propio están protegidos por la normativa local y por tratados internacionales (Convenio de Berna / OMPI).

## 6. Protección de datos personales
El tratamiento de datos personales se rige por nuestra Política de Privacidad (${cfg.mainLawLabel}).

## 7. Ley aplicable y autoridad de referencia
Este borrador orientativo toma como referencia la normativa de ${cfg.name} (${cfg.mainLawLabel}). Autoridad de referencia: ${cfg.authority}. Debe ser revisado por un abogado matriculado en ${cfg.name} antes de su publicación oficial.`;

  const privacy = `# Política de Privacidad — ${cfg.name}

Versión: 1.0  |  Vigente desde: ${today}

## 1. Responsable del tratamiento
${name} (${cfg.taxIdLabel}: ${nit}), ${address}, ${city}, ${cfg.name}.
Contacto de privacidad: ${email}  |  Teléfono: ${phone}  |  Sitio web: ${site}.

## 2. Marco normativo de referencia
${cfg.mainLawLabel}. Autoridad de referencia: ${cfg.authority}.

## 3. Requisitos clave considerados en este borrador
${cfg.keyRequirements.map((r) => `- ${r}`).join('\n')}

## 4. Datos recolectados y finalidades
Recopilamos únicamente los datos mínimos necesarios para operar el servicio, responder solicitudes o cumplir obligaciones legales. No vendemos ni cedemos datos sin base legal válida ni consentimiento expreso cuando sea obligatorio.

## 5. Derechos de las personas titulares
Puedes solicitar acceso, rectificación, eliminación, limitación u oposición al tratamiento de tus datos escribiendo a ${email}, según los plazos y alcances de la ley aplicable en ${cfg.name}.

## 6. Menores de edad y juegos digitales
${cfg.webAndGamesNote}

## 7. Seguridad y transferencias internacionales
Aplicamos medidas técnicas y organizativas razonables (referencia ISO/IEC 27001 y Convenio 108+). Si algún proveedor procesa datos en otro país, se evaluará la salvaguardia exigida por la norma local.

## 8. Aviso importante
Este documento es un borrador educativo generado en tu dispositivo y no constituye asesoría jurídica. Revísalo con un especialista en derecho digital de ${cfg.name}.`;

  const cookies = input.usesNonEssentialCookies
    ? `# Aviso de Cookies y Rastreadores — ${cfg.name}

Versión: 1.0  |  Vigente desde: ${today}

Este sitio utiliza cookies esenciales para funcionar y, solo con tu consentimiento cuando la norma lo exija (${cfg.mainLawLabel}), tecnologías de analítica o publicidad.

- Esenciales: necesarias para navegación, seguridad y preferencias locales.
- Analítica / Rendimiento: requieren permiso previo en jurisdicciones con opt-in (como UE, Reino Unido y China).
- Publicidad: requieren permiso claro y opción simple para rechazar o retirar el consentimiento.

Responsable: ${name} · Contacto: ${email}.`
    : `# Aviso de Almacenamiento Esencial — ${cfg.name}

Versión: 1.0  |  Vigente desde: ${today}

Este sitio utiliza únicamente almacenamiento local esencial en tu navegador (preferencias de interfaz y borradores). No activa cookies de analítica ni publicidad de terceros.

Responsable: ${name} · Contacto: ${email}.`;

  const cookieBanner = input.usesNonEssentialCookies
    ? `[${cfg.name}] Usamos cookies esenciales para el funcionamiento básico y, solo con tu permiso, de analítica o publicidad. [Preferencias]  |  [Aceptar]  [Rechazar]`
    : 'No necesitas banner de cookies mientras solo uses almacenamiento esencial en el dispositivo.';

  const hasPlaceholders = /\[\[[A-Z_]+\]\]/.test(`${terms}\n${privacy}\n${cookies}`);
  return {terms, privacy, cookies, cookieBanner, hasPlaceholders};
}
