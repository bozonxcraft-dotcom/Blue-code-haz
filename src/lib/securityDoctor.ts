export type FindingSeverity = 'red' | 'yellow';

export type FindingCategory =
  | 'passwords'
  | 'forms'
  | 'links'
  | 'personal_data'
  | 'code_holes'
  | 'ai_safety_rules'
  | 'api_detector'
  | 'malware_hidden';

export interface SecurityFinding {
  id: string;
  severity: FindingSeverity;
  category: FindingCategory;
  title: string;
  line: number;
  filePath?: string;
  snippet: string;
  whereBad: string;
  steps: [string, string, string];
}

export interface ApiReference {
  kind: 'fetch' | 'axios' | 'xhr' | 'websocket' | 'endpoint' | 'webhook' | 'sdk';
  label: string;
  value: string;
  line: number;
  filePath?: string;
  external: boolean;
}

export type TrafficLight = 'green' | 'yellow' | 'red';

export interface DoctorReport {
  light: TrafficLight;
  redCount: number;
  yellowCount: number;
  totalIssues: number;
  checkedCategories: number;
  findings: SecurityFinding[];
  apiInventory: ApiReference[];
  scannedFilesCount?: number;
  blockedFiles?: string[];
  summary: string;
}

export const CATEGORY_LABELS: Record<FindingCategory, string> = {
  passwords: 'Contraseñas y claves',
  forms: 'Formularios',
  links: 'Enlaces y HTTP',
  personal_data: 'Datos personales',
  code_holes: 'Huecos comunes',
  ai_safety_rules: 'Plugin IA y control',
  api_detector: 'Detector de API',
  malware_hidden: 'Malware oculto',
};

export interface SecurityRoleCard {
  id: string;
  name: string;
  shortTag: string;
  explanation: string;
}

export const SECURITY_ROLES: ReadonlyArray<SecurityRoleCard> = [
  {
    id: 'white',
    name: 'Sombrero Blanco',
    shortTag: 'Defiende con permiso',
    explanation:
      'Es quien revisa sistemas con permiso del dueño para encontrar fallas y ayudar a arreglarlas antes de que alguien malo las aproveche.',
  },
  {
    id: 'grey',
    name: 'Sombrero Gris',
    shortTag: 'Zona intermedia',
    explanation:
      'A veces prueba o encuentra fallas sin permiso previo, pero suele avisar al dueño en lugar de robar o dañar. Aun así, entrar sin permiso es riesgoso.',
  },
  {
    id: 'black',
    name: 'Sombrero Negro',
    shortTag: 'Ataca sin permiso',
    explanation:
      'Es quien entra sin autorización para robar datos, pedir dinero, dañar páginas o engañar personas. Es lo que queremos evitar.',
  },
  {
    id: 'red',
    name: 'Equipo Rojo',
    shortTag: 'Simula el ataque',
    explanation:
      'Un grupo que actúa como atacante real (pero con permiso) para poner a prueba qué tan bien resiste un proyecto.',
  },
  {
    id: 'blue',
    name: 'Equipo Azul',
    shortTag: 'Protege y vigila',
    explanation:
      'El grupo encargado de defender, vigilar, cerrar huecos y responder rápido cuando ocurre un problema de seguridad.',
  },
];

const WEAK_PASSWORDS = new Set([
  '1234', '12345', '123456', '12345678', '123456789', '1234567890',
  'password', 'pass', 'clave', 'contrasena', 'contraseña', 'admin',
  'admin123', 'root', 'qwerty', 'abc123', 'test', 'prueba', '0000',
  '1111', 'hola', 'secret', 'secreto', 'usuario', 'user', 'demo',
]);

const SHORTENERS = /\bhttps?:\/\/(?:www\.)?(bit\.ly|tinyurl\.com|t\.co|is\.gd|goo\.gl|cutt\.ly|rb\.gy|shorturl\.at)\//i;

const PERSONAL_KEY_PATTERN = /(password|passwd|clave|contrase[nñ]a|token|jwt|auth|secret|tarjeta|card|cvv|cvc|ccv|cedula|c[eé]dula|dni|nit|rut|pasaporte|passport|telefono|tel[eé]fono|celular|phone|correo|email|mail|direccion|direcci[oó]n|address|salud|health|biometr)/i;

function lineNumberAt(source: string, index: number): number {
  let line = 1;
  for (let i = 0; i < index && i < source.length; i++) {
    if (source.charCodeAt(i) === 10) line += 1;
  }
  return line;
}

function getLineSnippet(lines: string[], line: number, maskValue = false): string {
  const raw = (lines[line - 1] ?? '').trim();
  const clipped = raw.length > 92 ? `${raw.slice(0, 89)}...` : raw;
  if (!maskValue) return clipped;
  return clipped.replace(/(["'`])([^"'`]{3,})\1/g, '$1••••$1');
}

function isPlaceholderValue(val: string): boolean {
  const clean = val.trim().toLowerCase();
  if (!clean) return true;
  return (
    clean.includes('tu_clave') ||
    clean.includes('tu-clave') ||
    clean.includes('your_') ||
    clean.includes('my_') ||
    clean.includes('xxx') ||
    clean.includes('ejemplo') ||
    clean.includes('example') ||
    clean.includes('placeholder') ||
    clean.includes('••••') ||
    clean.startsWith('process.env') ||
    clean.startsWith('import.meta.env')
  );
}

export function analyzeProjectCode(code: string, filePath?: string): DoctorReport {
  const source = code ?? '';
  const lines = source.split(/\r?\n/);
  const findings: SecurityFinding[] = [];
  const apiInventory: ApiReference[] = [];
  const seen = new Set<string>();
  const seenApis = new Set<string>();

  const add = (item: Omit<SecurityFinding, 'id'>) => {
    const key = `${filePath ?? ''}:${item.category}:${item.title}:${item.line}`;
    if (seen.has(key)) return;
    seen.add(key);
    findings.push({
      ...item,
      ...(filePath ? {filePath} : {}),
      id: `${item.category}-${findings.length + 1}`,
    });
  };

  const addApi = (item: Omit<ApiReference, 'filePath'>) => {
    const cleanVal = item.value.trim().slice(0, 120);
    const key = `${filePath ?? ''}:${item.kind}:${cleanVal.toLowerCase()}`;
    if (seenApis.has(key)) return;
    seenApis.add(key);
    apiInventory.push({
      ...item,
      value: cleanVal,
      ...(filePath ? {filePath} : {}),
    });
  };

  // 1. Contraseñas débiles o escritas en el código
  const secretAssignRegex = /\b(password|passwd|pwd|clave|contrasena|contraseña|api[_-]?key|apikey|secret|token|private[_-]?key|access[_-]?key)\b\s*[:=]\s*(["'`])([^"'`\n]{1,120})\2/gi;
  let match: RegExpExecArray | null;
  while ((match = secretAssignRegex.exec(source)) !== null) {
    const keyName = match[1];
    const value = match[3].trim();
    if (isPlaceholderValue(value)) continue;
    const line = lineNumberAt(source, match.index);
    const isPasswordWord = /password|passwd|pwd|clave|contrasena|contraseña/i.test(keyName);
    const isWeak = WEAK_PASSWORDS.has(value.toLowerCase()) || (isPasswordWord && value.length < 8);

    add({
      severity: 'red',
      category: 'passwords',
      title: isWeak ? 'Contraseña débil escrita en el código' : 'Clave o contraseña escrita a la vista',
      line,
      snippet: getLineSnippet(lines, line, true),
      whereBad: isWeak
        ? `Pusiste una clave muy fácil de adivinar ("${keyName}") directamente dentro del código.`
        : `Escribiste un dato secreto ("${keyName}") dentro del archivo. Cualquiera que abra tu página o tu repositorio puede verlo.`,
      steps: [
        'Borra esa clave del código ahora mismo y cámbiala por una nueva (larga, de 12 caracteres o más).',
        'Guárdala en un archivo privado de entorno (.env) que solo viva en tu servidor y nunca se suba a internet.',
        'Lee la clave desde el servidor usando variables de entorno en vez de escribirla en texto.',
      ],
    });
  }

  const knownKeyPatterns: ReadonlyArray<{regex: RegExp; label: string}> = [
    {regex: /\bAIza[0-9A-Za-z_-]{20,}\b/g, label: 'clave de Google/API'},
    {regex: /\bsk-[0-9A-Za-z_-]{20,}\b/g, label: 'clave privada tipo sk-'},
    {regex: /\bghp_[0-9A-Za-z]{20,}\b/g, label: 'token de GitHub'},
    {regex: /\bAKIA[0-9A-Z]{16}\b/g, label: 'clave de Amazon AWS'},
    {regex: /\bpk_live_[0-9A-Za-z]{16,}\b|\bsk_live_[0-9A-Za-z]{16,}\b/g, label: 'clave real de pagos'},
  ];
  for (const {regex, label} of knownKeyPatterns) {
    while ((match = regex.exec(source)) !== null) {
      const line = lineNumberAt(source, match.index);
      add({
        severity: 'red',
        category: 'passwords',
        title: `Posible ${label} expuesta`,
        line,
        snippet: getLineSnippet(lines, line, true),
        whereBad: `Aparece una ${label} escrita directamente en el texto. Puede ser robada y usada a tu nombre.`,
        steps: [
          'Entra al servicio donde creaste esa clave y anúlala o crea una nueva de inmediato.',
          'Quítala de tu archivo HTML, CSS o JS.',
          'Colócala solo en el servidor como variable de entorno segura y añade .env a tu .gitignore.',
        ],
      });
    }
  }

  const publicSecretVar = /\b(VITE_|NEXT_PUBLIC_|PUBLIC_)[A-Z0-9_]*(SECRET|PRIVATE|PASSWORD|TOKEN|KEY)\b/g;
  while ((match = publicSecretVar.exec(source)) !== null) {
    const line = lineNumberAt(source, match.index);
    add({
      severity: 'red',
      category: 'passwords',
      title: 'Variable secreta marcada como pública',
      line,
      snippet: getLineSnippet(lines, line, true),
      whereBad: `El nombre "${match[0]}" hace que el programa envíe esa variable al navegador, donde cualquiera puede verla.`,
      steps: [
        'Quita el prefijo público (VITE_, NEXT_PUBLIC_ o PUBLIC_) de cualquier variable secreta.',
        'Mueve la llamada que usa esa clave a una función del servidor.',
        'Si esa clave ya se publicó, cámbiala por una nueva.',
      ],
    });
  }

  // 2. Formularios sin protección
  const formRegex = /<form\b([^>]*)>([\s\S]*?)<\/form>/gi;
  while ((match = formRegex.exec(source)) !== null) {
    const attrs = match[1];
    const inner = match[2];
    const line = lineNumberAt(source, match.index);
    const hasPasswordInput = /type\s*=\s*["']?password["']?/i.test(inner);
    const methodMatch = attrs.match(/method\s*=\s*["']?([a-z]+)["']?/i);
    const method = methodMatch ? methodMatch[1].toLowerCase() : 'get';
    const actionMatch = attrs.match(/action\s*=\s*["']([^"']+)["']/i);
    const action = actionMatch ? actionMatch[1] : '';

    if (hasPasswordInput && method !== 'post') {
      add({
        severity: 'red',
        category: 'forms',
        title: 'Formulario de contraseña envía datos por la dirección',
        line,
        snippet: getLineSnippet(lines, line),
        whereBad: 'Este formulario pide contraseña pero no usa envío seguro (method="post"), así que la clave puede quedar visible en el historial y en la barra del navegador.',
        steps: [
          'Añade method="post" en la etiqueta <form>.',
          'Asegúrate de que la dirección de destino empiece por https://.',
          'Valida la contraseña siempre en el servidor y limita los intentos fallidos.',
        ],
      });
    }

    if (/^http:\/\//i.test(action) && !/^http:\/\/(localhost|127\.0\.0\.1)/i.test(action)) {
      add({
        severity: 'red',
        category: 'forms',
        title: 'Formulario envía datos sin candado (http)',
        line,
        snippet: getLineSnippet(lines, line),
        whereBad: 'Los datos de este formulario viajan sin cifrar por internet usando http://, así que otra persona en la red podría leerlos.',
        steps: [
          'Cambia la dirección del atributo action para que empiece por https://.',
          'Verifica que tu servidor tenga certificado de seguridad activo.',
          'Prueba enviando un dato de prueba y confirma que la barra muestre candado.',
        ],
      });
    }

    const hasCsrfHint = /csrf|xsrf|_token|authenticity_token/i.test(inner);
    if (method === 'post' && !hasCsrfHint) {
      add({
        severity: 'yellow',
        category: 'forms',
        title: 'Formulario sin señal de protección CSRF',
        line,
        snippet: getLineSnippet(lines, line),
        whereBad: 'Este formulario envía cambios al servidor pero no se ve un código oculto de verificación contra envíos falsos desde otra página.',
        steps: [
          'Agrega un campo oculto con un token CSRF generado por tu servidor (o usa la protección automática de tu framework).',
          'Verifica ese token en el servidor antes de guardar o cambiar cualquier dato.',
          'Configura las cookies de sesión con la opción SameSite=Lax o Strict.',
        ],
      });
    }

    if (/\bnovalidate\b/i.test(attrs)) {
      add({
        severity: 'yellow',
        category: 'forms',
        title: 'Validación básica del formulario desactivada',
        line,
        snippet: getLineSnippet(lines, line),
        whereBad: 'Usaste "novalidate", lo que apaga las ayudas rápidas del navegador para detectar campos vacíos o correos mal escritos.',
        steps: [
          'Quita "novalidate" si no tienes una validación propia clara que muestre errores junto a cada campo.',
          'Agrega atributos útiles como required y type="email".',
          'Recuerda validar también en el servidor porque el navegador se puede saltar.',
        ],
      });
    }
  }

  // Campo de contraseña disfrazado de texto normal
  const textPassInput = /<input\b[^>]*name\s*=\s*["']?(password|clave|contrasena|contraseña|pin)["']?[^>]*>/gi;
  while ((match = textPassInput.exec(source)) !== null) {
    const tag = match[0];
    if (!/type\s*=\s*["']?password["']?/i.test(tag)) {
      const line = lineNumberAt(source, match.index);
      add({
        severity: 'yellow',
        category: 'forms',
        title: 'Campo de contraseña visible en pantalla',
        line,
        snippet: getLineSnippet(lines, line),
        whereBad: 'El campo parece pedir una contraseña, pero no oculta lo que la persona escribe.',
        steps: [
          'Cambia o agrega type="password" en la etiqueta <input>.',
          'Si quieres permitir verla, agrega un botón opcional de "Mostrar contraseña".',
          'Añade autocomplete="current-password" o "new-password" según el caso.',
        ],
      });
    }
  }

  // 3. Enlaces sospechosos o http sin s
  const httpRegex = /\bhttp:\/\/[^\s"'`<>)]+/gi;
  while ((match = httpRegex.exec(source)) !== null) {
    const url = match[0];
    if (/^http:\/\/(localhost|127\.0\.0\.1|www\.w3\.org)/i.test(url)) continue;
    const line = lineNumberAt(source, match.index);
    add({
      severity: 'yellow',
      category: 'links',
      title: 'Enlace o recurso sin https',
      line,
      snippet: getLineSnippet(lines, line),
      whereBad: 'Un enlace usa http:// en lugar de https://. La conexión no va protegida y algunos navegadores lo bloquean.',
      steps: [
        'Cambia http:// por https:// en esa dirección.',
        'Abre el enlace en el navegador para confirmar que carga bien con candado.',
        'Si el sitio destino no soporta https, busca una alternativa segura o descárgalo en local.',
      ],
    });
  }

  const dangerousSchemeRegex = /(href|src|action)\s*=\s*["']\s*(javascript:|data:text\/html)/gi;
  while ((match = dangerousSchemeRegex.exec(source)) !== null) {
    const line = lineNumberAt(source, match.index);
    add({
      severity: 'red',
      category: 'links',
      title: 'Enlace peligroso (javascript: o data:)',
      line,
      snippet: getLineSnippet(lines, line),
      whereBad: 'Ese enlace puede ejecutar código oculto al hacer clic, en vez de llevar a una página real.',
      steps: [
        'Borra el enlace que empieza por javascript: o data:text/html.',
        'Si necesitas una acción, usa un <button type="button"> con su evento limpio.',
        'Si aceptas enlaces escritos por usuarios, permite solo https://, mailto: o tel:.',
      ],
    });
  }

  const blankAnchorRegex = /<a\b[^>]*target\s*=\s*["']?_blank["']?[^>]*>/gi;
  while ((match = blankAnchorRegex.exec(source)) !== null) {
    const tag = match[0];
    const hasNoopener = /rel\s*=\s*["'][^"']*\bnoopener\b[^"']*["']/i.test(tag);
    const hasNoreferrer = /rel\s*=\s*["'][^"']*\bnoreferrer\b[^"']*["']/i.test(tag);
    if (!hasNoopener || !hasNoreferrer) {
      const line = lineNumberAt(source, match.index);
      add({
        severity: 'yellow',
        category: 'links',
        title: 'Enlace en pestaña nueva sin protección',
        line,
        snippet: getLineSnippet(lines, line),
        whereBad: 'Este enlace abre una pestaña nueva sin rel="noopener noreferrer", lo que puede dar acceso innecesario a tu página.',
        steps: [
          'Agrega rel="noopener noreferrer" en la misma etiqueta <a>.',
          'Verifica que el destino empiece por https://.',
          'Repite este ajuste en todos los enlaces que tengan target="_blank".',
        ],
      });
    }
  }

  while ((match = SHORTENERS.exec(source)) !== null) {
    const line = lineNumberAt(source, match.index);
    add({
      severity: 'yellow',
      category: 'links',
      title: 'Enlace acortado sospechoso',
      line,
      snippet: getLineSnippet(lines, line),
      whereBad: 'Los enlaces acortados esconden a dónde llevan realmente. Las personas desconfían y pueden ocultar páginas peligrosas.',
      steps: [
        'Reemplaza el enlace acortado por la dirección completa y real del sitio.',
        'Confirma que el dominio pertenezca a quien dices enlazar.',
        'Muestra un texto claro que describa exactamente a dónde llevará el clic.',
      ],
    });
    break;
  }

  const tokenInUrlRegex = /[?&](token|password|passwd|clave|api_key|apikey|secret|email)=/gi;
  while ((match = tokenInUrlRegex.exec(source)) !== null) {
    const line = lineNumberAt(source, match.index);
    add({
      severity: 'red',
      category: 'links',
      title: 'Dato privado metido en la dirección (URL)',
      line,
      snippet: getLineSnippet(lines, line, true),
      whereBad: `El parámetro "${match[1]}" viaja en la dirección web. Queda guardado en el historial y puede filtrarse a otros sitios.`,
      steps: [
        'Saca ese dato de la dirección (URL).',
        'Envíalo dentro del cuerpo de una petición POST protegida con https.',
        'Si es un enlace temporal, usa un código aleatorio de un solo uso y con caducidad corta.',
      ],
    });
  }

  // 4. Datos personales guardados sin cifrar
  const storageRegex = /(localStorage|sessionStorage)\.setItem\s*\(\s*(["'`])([^"'`]+)\2/gi;
  while ((match = storageRegex.exec(source)) !== null) {
    const storageName = match[1];
    const key = match[3];
    if (PERSONAL_KEY_PATTERN.test(key)) {
      const line = lineNumberAt(source, match.index);
      const isCritical = /password|passwd|clave|contrase[nñ]a|token|jwt|secret|tarjeta|card|cvv|cvc/i.test(key);
      add({
        severity: isCritical ? 'red' : 'yellow',
        category: 'personal_data',
        title: `Dato delicado en ${storageName} sin cifrar`,
        line,
        snippet: getLineSnippet(lines, line),
        whereBad: `Guardas "${key}" dentro del navegador sin cifrar. Cualquier script malicioso o persona con acceso al equipo podría leerlo.`,
        steps: [
          'Evita guardar contraseñas, tokens o tarjetas en localStorage o sessionStorage.',
          'Si es una sesión, usa cookies seguras creadas por el servidor (HttpOnly, Secure, SameSite).',
          'Si necesitas guardar un dato personal temporal en el dispositivo, minimiza qué guardas y explica al usuario cómo borrarlo.',
        ],
      });
    }
  }

  const cookieWriteRegex = /document\.cookie\s*=/gi;
  while ((match = cookieWriteRegex.exec(source)) !== null) {
    const line = lineNumberAt(source, match.index);
    const snippet = lines[line - 1] ?? '';
    if (!/Secure/i.test(snippet) || !/SameSite/i.test(snippet)) {
      add({
        severity: 'yellow',
        category: 'personal_data',
        title: 'Cookie guardada sin opciones de seguridad',
        line,
        snippet: getLineSnippet(lines, line),
        whereBad: 'Al crear cookies desde JavaScript sin Secure ni SameSite, quedan más expuestas a robos o envíos desde otros sitios.',
        steps: [
          'Crea las cookies de sesión en el servidor usando HttpOnly, Secure y SameSite=Lax.',
          'Si la cookie es solo de preferencia (como tema oscuro), agrega al menos SameSite=Lax; Secure.',
          'Nunca guardes contraseñas ni datos de identidad dentro de una cookie.',
        ],
      });
    }
  }

  const logSecretRegex = /console\.(log|info|warn|error)\s*\([^)\n]*(password|passwd|clave|token|secret|tarjeta|cvv|cedula|dni|nit)/gi;
  while ((match = logSecretRegex.exec(source)) !== null) {
    const line = lineNumberAt(source, match.index);
    add({
      severity: 'yellow',
      category: 'personal_data',
      title: 'Datos sensibles mostrados en la consola',
      line,
      snippet: getLineSnippet(lines, line),
      whereBad: 'Escribir claves o datos personales en console.log deja información privada visible en la consola del navegador o en registros.',
      steps: [
        'Borra ese console.log antes de publicar tu proyecto.',
        'Si necesitas revisar un paso, imprime solo un mensaje simple sin datos reales (por ejemplo: "Paso completado").',
        'Revisa que no queden registros parecidos en otros archivos.',
      ],
    });
  }

  // 5. Código con huecos comunes
  const domXssRegex = /(\.innerHTML\s*=|\.outerHTML\s*=|document\.write\s*\(|\.insertAdjacentHTML\s*\(|dangerouslySetInnerHTML)/g;
  while ((match = domXssRegex.exec(source)) !== null) {
    const line = lineNumberAt(source, match.index);
    add({
      severity: 'red',
      category: 'code_holes',
      title: 'Inserción directa de HTML (riesgo de código infiltrado)',
      line,
      snippet: getLineSnippet(lines, line),
      whereBad: `Usas "${match[1].trim()}" para meter HTML directamente. Si algún texto viene del usuario, podría colar un script malicioso (XSS).`,
      steps: [
        'Si solo vas a mostrar texto, usa textContent en lugar de innerHTML.',
        'Si necesitas crear etiquetas HTML, usa document.createElement y appendChild.',
        'Si de verdad necesitas HTML dinámico, límpialo primero con una librería confiable como DOMPurify.',
      ],
    });
  }

  const evalRegex = /\b(eval\s*\(|new\s+Function\s*\(|setTimeout\s*\(\s*["'`]|setInterval\s*\(\s*["'`])/g;
  while ((match = evalRegex.exec(source)) !== null) {
    const line = lineNumberAt(source, match.index);
    add({
      severity: 'red',
      category: 'code_holes',
      title: 'Ejecución dinámica de texto como código',
      line,
      snippet: getLineSnippet(lines, line),
      whereBad: `La instrucción "${match[1].trim()}" convierte texto en código ejecutable. Es un hueco clásico para que ejecuten órdenes maliciosas.`,
      steps: [
        'Elimina eval() o new Function() y reemplázalo por lógica normal o JSON.parse() si lees datos.',
        'En setTimeout o setInterval, pasa una función real (() => { ... }) en lugar de un texto entre comillas.',
        'Valida siempre cualquier dato externo antes de usarlo.',
      ],
    });
  }

  const sqlConcatRegex = /(SELECT|INSERT|UPDATE|DELETE)\b[^;\n`]*(\+\s*[a-zA-Z_$]|\$\{)/gi;
  while ((match = sqlConcatRegex.exec(source)) !== null) {
    const line = lineNumberAt(source, match.index);
    add({
      severity: 'red',
      category: 'code_holes',
      title: 'Consulta de base de datos armada con texto pegado',
      line,
      snippet: getLineSnippet(lines, line),
      whereBad: 'Unes texto directamente dentro de una consulta SQL. Alguien podría escribir texto trampa para leer o borrar toda tu base de datos.',
      steps: [
        'Usa siempre consultas con parámetros separados (por ejemplo, ? o $1).',
        'No uses concatenación (+) ni plantillas ${...} para meter datos del usuario en SQL.',
        'Si usas un ORM, utiliza sus filtros seguros y dale permisos mínimos al usuario de base de datos.',
      ],
    });
  }

  const corsWildcardRegex = /(Access-Control-Allow-Origin["']?\s*[:=]\s*["']\*["']|cors\s*\(\s*\{[^}]*origin\s*:\s*["']\*["'])/gi;
  while ((match = corsWildcardRegex.exec(source)) !== null) {
    const line = lineNumberAt(source, match.index);
    add({
      severity: 'yellow',
      category: 'code_holes',
      title: 'Permiso CORS abierto a cualquier sitio',
      line,
      snippet: getLineSnippet(lines, line),
      whereBad: 'Permitir "*" deja que cualquier página web llame a tu servidor, y es riesgoso si manejas sesiones o datos privados.',
      steps: [
        'Cambia "*" por una lista exacta con los dominios que sí son tuyos.',
        'Nunca combines origin: "*" con credenciales o cookies activadas.',
        'Prueba desde otro dominio para confirmar que se bloquean peticiones no autorizadas.',
      ],
    });
  }

  const postMsgWildcard = /\.postMessage\s*\([^,\n]+,\s*["']\*["']\s*\)/g;
  while ((match = postMsgWildcard.exec(source)) !== null) {
    const line = lineNumberAt(source, match.index);
    add({
      severity: 'yellow',
      category: 'code_holes',
      title: 'Mensaje entre ventanas enviado a cualquiera',
      line,
      snippet: getLineSnippet(lines, line),
      whereBad: 'Usar "*" en postMessage envía datos sin comprobar qué página los recibe.',
      steps: [
        'Reemplaza "*" por la dirección exacta de destino (por ejemplo, https://tudominio.com).',
        'Al recibir mensajes, comprueba siempre event.origin antes de confiar en los datos.',
        'No envíes contraseñas ni tokens por postMessage.',
      ],
    });
  }

  const debugOnRegex = /\b(DEBUG\s*[:=]\s*true|debug\s*:\s*true|display_errors\s*=\s*On)\b/gi;
  while ((match = debugOnRegex.exec(source)) !== null) {
    const line = lineNumberAt(source, match.index);
    add({
      severity: 'yellow',
      category: 'code_holes',
      title: 'Modo de prueba o depuración encendido',
      line,
      snippet: getLineSnippet(lines, line),
      whereBad: 'Dejar el modo depuración encendido en una página publicada puede mostrar rutas internas y detalles útiles para atacantes.',
      steps: [
        'Apaga el modo depuración (ponlo en false) antes de publicar tu proyecto.',
        'Muestra mensajes simples al usuario sin detalles internos ni rutas de archivos.',
        'Guarda los errores técnicos solo en registros privados del servidor.',
      ],
    });
  }

  // 6. Reglas del Plugin de Seguridad + IA (Instrucciones del sistema)

  // 6.1 Nada crítico en el cliente (auth, rol, CAPTCHA o aprobación en navegador)
  const clientCriticalRegex = /\b(isAdmin|is_admin|hasAccess|verifyCaptcha|checkCaptcha|captchaAnswer|expectedCaptcha|hitlApproved|approvalPhrase)\s*===?\s*(true|["'`][^"'`\n]+["'`])/gi;
  while ((match = clientCriticalRegex.exec(source)) !== null) {
    const line = lineNumberAt(source, match.index);
    add({
      severity: 'red',
      category: 'ai_safety_rules',
      title: 'Verificación crítica decidida en el cliente',
      line,
      snippet: getLineSnippet(lines, line, true),
      whereBad: `Comparas "${match[1]}" directamente en código visible. En el navegador cualquiera puede cambiar esa condición y saltarse el control (Regla 1).`,
      steps: [
        'Mueve la verificación de autenticación, CAPTCHA o aprobación humana exclusivamente al servidor.',
        'Haz que el navegador solo envíe los datos y reciba un token o resultado firmado del servidor.',
        'Aplica fail-closed: si falta la respuesta válida del servidor, deniega el acceso por defecto.',
      ],
    });
  }

  // 6.2 IP usada como condición de bloqueo en lugar de señal de auditoría
  const ipBlockRegex = /\b(blockIp|bannedIps?|ipBlacklist|denyByIp|blockByIp)\b|(?:req\.ip|x-forwarded-for|clientIp)[^\n;]{0,60}(?:403|deny|block|ban|reject)/gi;
  while ((match = ipBlockRegex.exec(source)) !== null) {
    const line = lineNumberAt(source, match.index);
    add({
      severity: 'yellow',
      category: 'ai_safety_rules',
      title: 'IP usada como bloqueo en lugar de auditoría',
      line,
      snippet: getLineSnippet(lines, line),
      whereBad: 'Bloquear por dirección IP expulsa a usuarios legítimos en redes móviles, VPN o CGNAT (Regla 2).',
      steps: [
        'Usa como identidad primaria el correo verificado más un ID de sesión firmado.',
        'Registra la IP solo como señal de auditoría o para frenar ráfagas temporales (rate limit).',
        'Combina el límite temporal por IP con un límite por correo para frenar ataques distribuidos.',
      ],
    });
  }

  // 6.3 CAPTCHA débil o verificado del lado del cliente
  const weakCaptchaRegex = /\b(captcha|desafio|challenge)\b[^\n;]{0,80}(Math\.random\(\)\s*\*\s*\d{1,2}\b|===?\s*a\s*\+\s*b|clientSide|localStorage)/gi;
  while ((match = weakCaptchaRegex.exec(source)) !== null) {
    const line = lineNumberAt(source, match.index);
    add({
      severity: 'yellow',
      category: 'ai_safety_rules',
      title: 'CAPTCHA débil o sin verificación en servidor',
      line,
      snippet: getLineSnippet(lines, line),
      whereBad: 'Este desafío parece fácil de predecir o se comprueba en el navegador, donde se puede saltar (Regla 3).',
      steps: [
        'Genera dos primos aleatorios (≥ 64 bits) en el servidor y verifica su producto solo en el servidor.',
        'Permite máximo 3 intentos por desafío y consúmelo (un solo uso) únicamente cuando se acierta.',
        'Agrega tests para entrada vacía, negativa, enorme, inyección y doble envío (Reglas 9–10).',
      ],
    });
  }

  // 6.4 Rutas de acceso/login sin rastro de doble límite de intentos (IP + correo)
  const hasAuthRoute = /(?:app|router)\.(?:post|put)\s*\(\s*["'`][^"'`]*(login|signin|auth|reset-password|recover|captcha|verify)/i.test(source);
  const hasRateLimitHint = /\b(rateLimit|rate_limit|limiter|slowDown|429|tooManyRequests|maxAttempts)\b/i.test(source);
  if (hasAuthRoute && !hasRateLimitHint) {
    const routeMatch = /(?:app|router)\.(?:post|put)\s*\(\s*["'`][^"'`]*(login|signin|auth|reset-password|recover|captcha|verify)/i.exec(source);
    const line = routeMatch ? lineNumberAt(source, routeMatch.index) : 1;
    add({
      severity: 'yellow',
      category: 'ai_safety_rules',
      title: 'Ruta sensible sin límite de intentos doble (IP + correo)',
      line,
      snippet: getLineSnippet(lines, line),
      whereBad: 'Se detecta una ruta de acceso, recuperación o CAPTCHA sin señales de rate limiting (Regla 4).',
      steps: [
        'Agrega un límite por IP para frenar ráfagas desde un mismo origen.',
        'Agrega un segundo límite por correo electrónico para frenar ataques aunque cambien de IP.',
        'Responde con código 429 y espera creciente al superar el máximo, y pruébalo con tests automáticos.',
      ],
    });
  }

  // 6.5 Puerta de aprobación humana (HITL) faltante en acciones sensibles de IA/archivos
  const aiWriteRouteRegex = /(?:app|router)\.(?:post|put|patch|delete)\s*\(\s*["'`][^"'`]*(ai-edit|apply-patch|modify-code|write-code|agent|codegen|auto-fix)[^"'`]*["'`]/gi;
  while ((match = aiWriteRouteRegex.exec(source)) !== null) {
    const nearby = source.slice(match.index, match.index + 600);
    const hasHitlHint = /\b(hitl|approval|approvedPhrase|confirmPhrase|humanApproval|oneTimeToken|expiresAt)\b/i.test(nearby);
    if (!hasHitlHint) {
      const line = lineNumberAt(source, match.index);
      add({
        severity: 'red',
        category: 'ai_safety_rules',
        title: 'Ruta de modificación por IA sin puerta humana (HITL)',
        line,
        snippet: getLineSnippet(lines, line),
        whereBad: 'Esta ruta parece permitir cambios de código sin comprobar una frase de aprobación humana (Regla 5).',
        steps: [
          'Exige una frase de aprobación explícita de un solo uso antes de ejecutar cambios.',
          'Haz que la frase expire en 5 minutos o menos y solo sirva para el mismo correo autenticado que la creó.',
          'Si falta la sesión, el correo o la aprobación, rechaza la petición por defecto (fail-closed, Regla 6).',
        ],
      });
    }
  }

  // 6.6 Patrones fail-open (permitir acceso cuando falta o falla una verificación)
  const failOpenRegex = /catch\s*(?:\([^)]*\))?\s*\{\s*(?:return\s+true\b|next\s*\(\s*\)\s*;?)|if\s*\(\s*!\s*(?:session|token|auth|approval|hitl)\s*\)\s*(?:return\s+true\b|next\s*\(\s*\))/gi;
  while ((match = failOpenRegex.exec(source)) !== null) {
    const line = lineNumberAt(source, match.index);
    add({
      severity: 'red',
      category: 'ai_safety_rules',
      title: 'Fallo abierto (fail-open): deja pasar cuando algo falla',
      line,
      snippet: getLineSnippet(lines, line),
      whereBad: 'Ante un error o una credencial ausente, el código permite continuar en vez de denegar (Regla 6 — fail-closed).',
      steps: [
        'Cambia el comportamiento ante error o ausencia de token para devolver false, 401 o 403.',
        'Nunca uses next() ni return true dentro de un catch de seguridad.',
        'Añade un test de caso borde que simule sesión vacía o corrupta y compruebe el rechazo.',
      ],
    });
  }

  // 6.7 Ofuscación aplicada al código de servidor (debería quedarse fuera del cliente)
  const hasServerSignals = /\b(express\(|createServer|process\.env|fs\.writeFile|readFileSync|req\.headers|res\.status)\b/.test(source);
  const hasObfuscator = /\b(javascript-obfuscator|obfuscate\s*\(|obfuscator)\b/i.test(source);
  if (hasServerSignals && hasObfuscator) {
    const obfMatch = /\b(javascript-obfuscator|obfuscate\s*\(|obfuscator)\b/i.exec(source);
    const line = obfMatch ? lineNumberAt(source, obfMatch.index) : 1;
    add({
      severity: 'yellow',
      category: 'ai_safety_rules',
      title: 'Ofuscación detectada junto a lógica de servidor',
      line,
      snippet: getLineSnippet(lines, line),
      whereBad: 'La ofuscación polimórfica solo aplica al código de cliente; el de servidor nunca debe enviarse al navegador (Reglas 7–8).',
      steps: [
        'Mantén toda la lógica sensible en el servidor sin enviarla al navegador.',
        'Usa ofuscación polimórfica con semilla distinta por build únicamente en bundles de cliente si lo necesitas.',
        'Recuerda: la ofuscación no equivale a cifrado ni reemplaza las validaciones del servidor.',
      ],
    });
  }

  // 7. Detector de APIs y conexiones externas (Blue Codet no llama a ninguna API; solo las identifica en el código revisado)
  const webhookRegex = /https?:\/\/(?:discord(?:app)?\.com\/api\/webhooks|api\.telegram\.org\/bot|hooks\.slack\.com\/services)[^\s"'`<>)]*/gi;
  while ((match = webhookRegex.exec(source)) !== null) {
    const line = lineNumberAt(source, match.index);
    const masked = match[0].replace(/(\/webhooks\/\d+\/|\/bot\d+:|\/services\/)[A-Za-z0-9_/-]+/i, '$1••••');
    addApi({
      kind: 'webhook',
      label: 'Webhook / Bot externo',
      value: masked,
      line,
      external: true,
    });
    add({
      severity: 'red',
      category: 'api_detector',
      title: 'Webhook o bot externo expuesto en el código',
      line,
      snippet: getLineSnippet(lines, line, true),
      whereBad: 'Se encontró un enlace de webhook o bot (Discord, Telegram o Slack). Cualquiera con esa dirección puede enviar mensajes o sacar datos.',
      steps: [
        'Revoca o regenera ese webhook/token desde el servicio correspondiente.',
        'Muévelo a una variable de entorno privada en un servidor backend.',
        'Si tu app es 100% offline, elimina esa llamada externa por completo.',
      ],
    });
  }

  const fetchCallRegex = /\bfetch\s*\(\s*([`'"])([^`'"\n]{1,180})\1/gi;
  while ((match = fetchCallRegex.exec(source)) !== null) {
    const url = match[2].trim();
    const line = lineNumberAt(source, match.index);
    const isExternal = /^https?:\/\//i.test(url) && !/^https?:\/\/(localhost|127\.0\.0\.1)/i.test(url);
    addApi({kind: 'fetch', label: 'Llamada fetch()', value: url, line, external: isExternal});
    add({
      severity: 'yellow',
      category: 'api_detector',
      title: isExternal ? 'Llamada a API externa (fetch)' : 'Llamada a ruta o API local (fetch)',
      line,
      snippet: getLineSnippet(lines, line),
      whereBad: isExternal
        ? `El código intenta conectarse a "${url}". Si esperabas una app sin internet o sin terceros, aquí hay una salida de datos.`
        : `El código hace peticiones a "${url}". Requiere un servidor activo y no funcionará en modo totalmente offline.`,
      steps: [
        'Confirma si realmente confías en esa dirección y para qué envía o recibe datos.',
        'Si necesitas que la app funcione sin internet, reemplaza la llamada por datos locales.',
        'Si sí es necesaria, usa siempre https:// y no envíes claves secretas desde el navegador.',
      ],
    });
  }

  const axiosCallRegex = /\baxios(?:\.(?:get|post|put|patch|delete|request))?\s*\(\s*(?:\{\s*url\s*:\s*)?([`'"])([^`'"\n]{1,180})\1/gi;
  while ((match = axiosCallRegex.exec(source)) !== null) {
    const url = match[2].trim();
    const line = lineNumberAt(source, match.index);
    const isExternal = /^https?:\/\//i.test(url) && !/^https?:\/\/(localhost|127\.0\.0\.1)/i.test(url);
    addApi({kind: 'axios', label: 'Cliente HTTP axios', value: url, line, external: isExternal});
    add({
      severity: 'yellow',
      category: 'api_detector',
      title: isExternal ? 'Llamada a API externa (axios)' : 'Llamada a ruta o API (axios)',
      line,
      snippet: getLineSnippet(lines, line),
      whereBad: `Se detectó una petición HTTP mediante axios hacia "${url}".`,
      steps: [
        'Verifica qué servidor responde a esa ruta y qué información viaja en la petición.',
        'Si es una app offline, elimina la dependencia y la llamada externa.',
        'En proyectos con servidor, valida el destino y pon un tiempo máximo de espera (timeout).',
      ],
    });
  }

  const xhrBeaconRegex = /\b(new\s+XMLHttpRequest\s*\(|new\s+EventSource\s*\(|navigator\.sendBeacon\s*\()/g;
  while ((match = xhrBeaconRegex.exec(source)) !== null) {
    const token = match[1].trim();
    const line = lineNumberAt(source, match.index);
    addApi({kind: 'xhr', label: 'Conexión en red', value: token, line, external: true});
    add({
      severity: 'yellow',
      category: 'api_detector',
      title: 'Canal de red detectado (XHR / EventSource / sendBeacon)',
      line,
      snippet: getLineSnippet(lines, line),
      whereBad: `El código usa "${token}", que permite enviar datos o recibir eventos desde un servidor en segundo plano.`,
      steps: [
        'Revisa a qué URL se conecta y asegúrate de que sea legítima.',
        'Ojo con sendBeacon(): suele usarse para analítica o envío silencioso al cerrar la pestaña.',
        'Si el proyecto no debería usar internet, retira esa llamada.',
      ],
    });
  }

  const wsRegex = /new\s+WebSocket\s*\(\s*([`'"])([^`'"\n]{1,180})\1/gi;
  while ((match = wsRegex.exec(source)) !== null) {
    const url = match[2].trim();
    const line = lineNumberAt(source, match.index);
    const isExternal = /^wss?:\/\//i.test(url) && !/^wss?:\/\/(localhost|127\.0\.0\.1)/i.test(url);
    addApi({kind: 'websocket', label: 'Conexión WebSocket', value: url, line, external: isExternal});
    add({
      severity: 'yellow',
      category: 'api_detector',
      title: 'Conexión WebSocket detectada',
      line,
      snippet: getLineSnippet(lines, line),
      whereBad: `Se abre un canal persistente de doble vía hacia "${url}".`,
      steps: [
        'Si usa ws:// sin "s", cámbialo a wss:// para cifrar la conexión.',
        'Confirma quién controla ese servidor antes de ejecutar o publicar la app.',
        'Si no necesitas tiempo real, elimina la conexión WebSocket.',
      ],
    });
  }

  const apiUrlRegex = /(?:https?:\/\/[A-Za-z0-9.-]+)?\/(?:api\/v\d+|api|graphql|rest\/v\d+)\/[A-Za-z0-9._/?&=-]*/gi;
  while ((match = apiUrlRegex.exec(source)) !== null) {
    const endpoint = match[0].trim();
    if (/discord|telegram|slack/i.test(endpoint)) continue;
    const line = lineNumberAt(source, match.index);
    const isExternal = /^https?:\/\//i.test(endpoint) && !/^https?:\/\/(localhost|127\.0\.0\.1)/i.test(endpoint);
    addApi({kind: 'endpoint', label: 'Ruta / endpoint API', value: endpoint, line, external: isExternal});
    if (isExternal) {
      add({
        severity: 'yellow',
        category: 'api_detector',
        title: 'Dirección de API externa encontrada',
        line,
        snippet: getLineSnippet(lines, line),
        whereBad: `Aparece la ruta "${endpoint}" en el código, señal de integración con un servidor o servicio externo.`,
        steps: [
          'Comprueba a qué empresa o servicio pertenece ese dominio.',
          'Verifica que no se envíen datos personales sin aviso ni consentimiento.',
          'Si buscas una app 100% local, desactiva o elimina esa referencia.',
        ],
      });
    }
  }

  const knownSdkRegex = /\b(api\.openai\.com|api\.anthropic\.com|generativelanguage\.googleapis\.com|firebaseio\.com|supabase\.co|api\.stripe\.com|api\.paypal\.com|graph\.facebook\.com|google-analytics\.com|googletagmanager\.com)\b/gi;
  while ((match = knownSdkRegex.exec(source)) !== null) {
    const host = match[1].toLowerCase();
    const line = lineNumberAt(source, match.index);
    addApi({kind: 'sdk', label: 'Servicio externo conocido', value: host, line, external: true});
    add({
      severity: 'yellow',
      category: 'api_detector',
      title: `Servicio o rastreador externo detectado (${host})`,
      line,
      snippet: getLineSnippet(lines, line),
      whereBad: `El código hace referencia a "${host}", un servicio externo de API, pagos, nube o analítica.`,
      steps: [
        'Confirma si el proyecto declara el uso de ese servicio en su política de privacidad.',
        'Verifica que ninguna clave privada de ese servicio esté escrita en el cliente.',
        'Si te prometieron una app offline sin API, aquí hay una dependencia externa.',
      ],
    });
  }

  // 8. Detector estático de señales de malware oculto (NO reemplaza un antivirus real)
  const obfuscatedExecRegex = /\b(?:eval|new\s+Function)\s*\([^)\n]{0,40}\b(?:atob|decodeURIComponent|unescape|Buffer\.from|String\.fromCharCode)\b|\batob\s*\([^)\n]{16,}\)/gi;
  while ((match = obfuscatedExecRegex.exec(source)) !== null) {
    const line = lineNumberAt(source, match.index);
    add({
      severity: 'red',
      category: 'malware_hidden',
      title: 'Código oculto o codificado (posible carga escondida)',
      line,
      snippet: getLineSnippet(lines, line),
      whereBad: 'Se combinan funciones para decodificar texto oculto (Base64 / atob / fromCharCode) o ejecutarlo. Es una técnica frecuente para esconder malware.',
      steps: [
        'No ejecutes este archivo en tu equipo principal ni en producción.',
        'Si necesitas revisar qué esconde el texto, decodifícalo solo en modo texto (sin ejecutarlo).',
        'Si no reconoces el origen del código, elimínalo y pásale un antivirus actualizado.',
      ],
    });
  }

  const charCodeChainRegex = /String\.fromCharCode\s*\((?:\s*\d+\s*,){4,}\s*\d+\s*\)/g;
  while ((match = charCodeChainRegex.exec(source)) !== null) {
    const line = lineNumberAt(source, match.index);
    add({
      severity: 'red',
      category: 'malware_hidden',
      title: 'Texto escondido con números (String.fromCharCode)',
      line,
      snippet: getLineSnippet(lines, line),
      whereBad: 'Construir texto o comandos a partir de una cadena larga de números suele usarse para evadir revisiones de seguridad.',
      steps: [
        'Desconfía de archivos con cadenas largas de códigos numéricos sin explicación.',
        'Verifica quién escribió el archivo antes de ejecutarlo.',
        'Reemplaza cualquier texto legítimo por texto normal y legible.',
      ],
    });
  }

  const hexEscapeRegex = /(?:\\x[0-9a-fA-F]{2}){8,}/g;
  while ((match = hexEscapeRegex.exec(source)) !== null) {
    const line = lineNumberAt(source, match.index);
    add({
      severity: 'red',
      category: 'malware_hidden',
      title: 'Bloque ofuscado en hexadecimal (posible malware oculto)',
      line,
      snippet: getLineSnippet(lines, line),
      whereBad: 'Aparece una secuencia larga de bytes escapados (\\x..) que oculta instrucciones reales a simple vista.',
      steps: [
        'No ejecutes el script ni lo subas a tu página.',
        'Consigue una copia limpia desde la fuente oficial del proyecto o librería.',
        'Escanea la carpeta completa con un antivirus si descargaste esto de terceros.',
      ],
    });
  }

  const trojanBidiRegex = /[\u202A-\u202E\u2066-\u2069]/;
  const bidiMatch = trojanBidiRegex.exec(source);
  if (bidiMatch) {
    const line = lineNumberAt(source, bidiMatch.index);
    add({
      severity: 'red',
      category: 'malware_hidden',
      title: 'Caracteres invisibles peligrosos (Trojan Source)',
      line,
      snippet: getLineSnippet(lines, line),
      whereBad: 'El archivo contiene caracteres invisibles que invierten la dirección del texto y pueden ocultar código malicioso a simple vista.',
      steps: [
        'Revisa esa línea en un editor que muestre caracteres ocultos o bórrala y escríbela de nuevo.',
        'No apruebes cambios ni ejecutes el archivo hasta eliminar esos caracteres.',
        'Compara el archivo con su versión original de confianza.',
      ],
    });
  }

  const shellDropperRegex = /\b(child_process|execSync|os\.system|subprocess\.(?:Popen|run|call)|powershell(?:\.exe)?\s+[^\n]*-(?:enc|encodedcommand|w\s+hidden)|(?:curl|wget)\s+[^\n|]{4,140}\|\s*(?:sh|bash|zsh))\b/gi;
  while ((match = shellDropperRegex.exec(source)) !== null) {
    const line = lineNumberAt(source, match.index);
    add({
      severity: 'red',
      category: 'malware_hidden',
      title: 'Ejecución de comandos del sistema o descarga automática',
      line,
      snippet: getLineSnippet(lines, line),
      whereBad: `Se encontró "${match[1].trim().slice(0, 48)}", capaz de lanzar comandos ocultos o descargar e instalar programas en el equipo.`,
      steps: [
        'No corras este archivo si no entiendes exactamente qué comando ejecuta.',
        'Desconfía especialmente de patrones como "curl | sh" o "powershell -enc".',
        'Si es una herramienta legítima de servidor, revísala en un entorno aislado (no en tu equipo personal).',
      ],
    });
  }

  const cryptoMinerRegex = /\b(coinhive|cryptonight|crypto-loot|coin-imp|webminerpool|stratum\+tcp:\/\/|deepminer)\b/gi;
  while ((match = cryptoMinerRegex.exec(source)) !== null) {
    const line = lineNumberAt(source, match.index);
    add({
      severity: 'red',
      category: 'malware_hidden',
      title: 'Posible minero de criptomonedas oculto',
      line,
      snippet: getLineSnippet(lines, line),
      whereBad: `Se encontró referencia a "${match[1]}", usada para consumir el procesador de los visitantes sin su permiso.`,
      steps: [
        'Elimina ese script o referencia de inmediato.',
        'Revisa qué archivo o plantilla trajo ese código.',
        'Cambia las contraseñas de tu hosting o repositorio si apareció sin que tú lo pusieras.',
      ],
    });
  }

  const keyloggerExfilRegex = /addEventListener\s*\(\s*["'`](?:keydown|keypress|keyup)["'`][\s\S]{0,360}\b(?:fetch|XMLHttpRequest|sendBeacon|WebSocket)\b|document\.cookie[\s\S]{0,160}\b(?:fetch|sendBeacon|new\s+Image\s*\(|\.src\s*=)/gi;
  while ((match = keyloggerExfilRegex.exec(source)) !== null) {
    const line = lineNumberAt(source, match.index);
    add({
      severity: 'red',
      category: 'malware_hidden',
      title: 'Posible robo de teclas o cookies hacia internet',
      line,
      snippet: getLineSnippet(lines, line),
      whereBad: 'Se observa código que escucha lo que escribe la persona o lee document.cookie y luego intenta enviarlo por red.',
      steps: [
        'No publiques esta página ni ingreses claves en ella.',
        'Aísla esa función y verifica a qué destino enviaría los datos.',
        'Si se ejecutó en tu navegador, cierra sesión y cambia tus contraseñas importantes.',
      ],
    });
  }

  const hiddenIframeRegex = /<iframe\b[^>]*style\s*=\s*["'][^"']*(?:display\s*:\s*none|visibility\s*:\s*hidden|opacity\s*:\s*0|width\s*:\s*0|height\s*:\s*0)[^"']*["'][^>]*>/gi;
  while ((match = hiddenIframeRegex.exec(source)) !== null) {
    const line = lineNumberAt(source, match.index);
    add({
      severity: 'yellow',
      category: 'malware_hidden',
      title: 'Iframe invisible escondido en la página',
      line,
      snippet: getLineSnippet(lines, line),
      whereBad: 'Un iframe oculto puede cargar páginas externas, rastreadores o publicidad engañosa sin que el usuario lo vea.',
      steps: [
        'Revisa el atributo src del iframe para saber qué página carga.',
        'Si no reconoces su origen o no es necesario, bórralo.',
        'Si es un embed legítimo, usa la fachada visible y el atributo sandbox.',
      ],
    });
  }

  const redCount = findings.filter((f) => f.severity === 'red').length;
  const yellowCount = findings.filter((f) => f.severity === 'yellow').length;
  const totalIssues = findings.length;

  let light: TrafficLight = 'green';
  let summary = 'No encontramos problemas en las 8 revisiones automáticas (incluye Detector de API y señales de malware oculto). Recuerda: no reemplaza un antivirus real.';

  if (redCount > 0) {
    light = 'red';
    summary = `Encontramos ${redCount} ${redCount === 1 ? 'problema grave' : 'problemas graves'}${yellowCount > 0 ? ` y ${yellowCount} ${yellowCount === 1 ? 'aviso' : 'avisos'}` : ''}. Empieza corrigiendo los rojos.`;
  } else if (yellowCount > 0) {
    light = 'yellow';
    summary = `No hay fallas graves, pero hay ${yellowCount} ${yellowCount === 1 ? 'punto para revisar' : 'puntos para revisar'} con calma.`;
  }

  // Sort red first, then line number
  findings.sort((a, b) => {
    if (a.severity !== b.severity) return a.severity === 'red' ? -1 : 1;
    return a.line - b.line;
  });

  return {
    light,
    redCount,
    yellowCount,
    totalIssues,
    checkedCategories: 8,
    findings,
    apiInventory,
    summary,
  };
}

export interface ProjectBundleFile {
  path: string;
  content: string;
}

export function analyzeProjectBundle(
  files: ProjectBundleFile[],
  blockedFiles: string[] = [],
): DoctorReport {
  const allFindings: SecurityFinding[] = [];
  const allApis: ApiReference[] = [];

  for (const blockedPath of blockedFiles) {
    allFindings.push({
      id: `blocked-${allFindings.length + 1}`,
      severity: 'red',
      category: 'malware_hidden',
      title: 'Archivo ejecutable o peligroso detectado en el paquete',
      line: 1,
      filePath: blockedPath,
      snippet: blockedPath,
      whereBad: 'Este archivo (.exe, .apk, .bat, .ps1, .vbs u otro ejecutable) puede correr programas o comandos. Blue Codet no lo descomprime ni lo ejecuta por seguridad.',
      steps: [
        'No lo abras ni lo ejecutes si no estás 100% seguro de su origen.',
        'Escanea el paquete completo con tu antivirus actualizado antes de instalar nada.',
        'Si esperabas solo código web (HTML, CSS, JS), desconfía de cualquier ejecutable escondido.',
      ],
    });
  }

  for (const file of files) {
    const sub = analyzeProjectCode(file.content, file.path);
    for (const f of sub.findings) {
      allFindings.push({
        ...f,
        id: `${f.category}-${allFindings.length + 1}`,
      });
    }
    allApis.push(...sub.apiInventory);
  }

  allFindings.sort((a, b) => {
    if (a.severity !== b.severity) return a.severity === 'red' ? -1 : 1;
    return (a.filePath ?? '').localeCompare(b.filePath ?? '') || a.line - b.line;
  });

  const redCount = allFindings.filter((f) => f.severity === 'red').length;
  const yellowCount = allFindings.filter((f) => f.severity === 'yellow').length;
  const totalIssues = allFindings.length;

  let light: TrafficLight = 'green';
  let summary = `Revisados ${files.length} archivos en las 8 categorías: 0 hallazgos y ${allApis.length} APIs detectadas. Recuerda: no reemplaza un antivirus real.`;

  if (redCount > 0) {
    light = 'red';
    summary = `En ${files.length} archivos${blockedFiles.length > 0 ? ` (+${blockedFiles.length} ejecutables bloqueados)` : ''}: ${redCount} graves y ${yellowCount} avisos. APIs detectadas: ${allApis.length}.`;
  } else if (yellowCount > 0) {
    light = 'yellow';
    summary = `En ${files.length} archivos: sin fallas graves, ${yellowCount} avisos para revisar y ${allApis.length} APIs detectadas.`;
  }

  return {
    light,
    redCount,
    yellowCount,
    totalIssues,
    checkedCategories: 8,
    findings: allFindings,
    apiInventory: allApis,
    scannedFilesCount: files.length,
    blockedFiles,
    summary,
  };
}

export function buildComparisonMessage(currentTotal: number, previousTotal: number | null): string {
  if (previousTotal === null) {
    return currentTotal === 0
      ? 'Primera revisión guardada: 0 errores detectados.'
      : `Primera revisión guardada: ${currentTotal} ${currentTotal === 1 ? 'hallazgo' : 'hallazgos'} para mejorar.`;
  }

  const prevWord = previousTotal === 1 ? 'error' : 'errores';
  const currWord = currentTotal === 1 ? 'error' : 'errores';

  if (currentTotal < previousTotal) {
    return `Antes tenías ${previousTotal} ${prevWord}, ahora tienes ${currentTotal}. Vas mejorando.`;
  }
  if (currentTotal > previousTotal) {
    return `Antes tenías ${previousTotal} ${prevWord}, ahora tienes ${currentTotal}. Conviene revisar lo nuevo.`;
  }
  return `Igual que antes: sigues con ${currentTotal} ${currWord}.`;
}
