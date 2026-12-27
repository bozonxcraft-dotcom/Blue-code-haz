export interface QuickNote {
  id: string;
  title: string;
  content: string;
  pinned: boolean;
  updatedAt: string;
}

export interface ToolboxState {
  translatorMode: 'html-to-text' | 'text-to-html';
  translatorInput: string;
  notes: QuickNote[];
}

export interface ProjectTemplate {
  id: 'don-baratillo' | 'portafolio' | 'negocio-nit';
  title: string;
  subtitle: string;
  bestFor: string;
  tags: readonly string[];
  html: string;
}

export const DEFAULT_TOOLBOX_STATE: ToolboxState = {
  translatorMode: 'html-to-text',
  translatorInput: `<article>\n  <h1>Bienvenido a mi tienda</h1>\n  <p>Productos frescos con entrega rápida.</p>\n  <ul>\n    <li>Café molido</li>\n    <li>Panelas artesanales</li>\n  </ul>\n</article>`,
  notes: [
    {
      id: 'nota-inicial',
      title: 'Ideas para mi proyecto',
      content: 'Ejemplo: definir nombre del negocio, revisar el semáforo de seguridad y preparar el QR del menú.',
      pinned: false,
      updatedAt: new Date().toISOString(),
    },
  ],
};

function escapeHtml(text: string): string {
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function decodeEntities(text: string): string {
  return text
    .replace(/&nbsp;/gi, ' ')
    .replace(/&amp;/gi, '&')
    .replace(/&lt;/gi, '<')
    .replace(/&gt;/gi, '>')
    .replace(/&quot;/gi, '"')
    .replace(/&#39;/gi, "'");
}

export function htmlToPlainText(html: string): string {
  if (!html.trim()) return '';
  let text = html
    .replace(/<script[\s\S]*?<\/script>/gi, '')
    .replace(/<style[\s\S]*?<\/style>/gi, '')
    .replace(/<!--[\s\S]*?-->/g, '')
    .replace(/<br\s*\/?>/gi, '\n')
    .replace(/<\/(p|div|h[1-6]|li|tr|section|article|header|footer)>/gi, '\n')
    .replace(/<li[^>]*>/gi, '- ')
    .replace(/<[^>]+>/g, '');

  text = decodeEntities(text)
    .replace(/\r\n/g, '\n')
    .replace(/[ \t]+\n/g, '\n')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
  return text;
}

export function plainTextToHtml(text: string): string {
  const cleaned = text.replace(/\r\n/g, '\n').trim();
  if (!cleaned) return '';

  const blocks = cleaned.split(/\n{2,}/);
  const out: string[] = [];

  for (const block of blocks) {
    const lines = block
      .split('\n')
      .map((l) => l.trim())
      .filter(Boolean);
    if (lines.length === 0) continue;

    if (lines.every((l) => /^[-*•]\s+/.test(l))) {
      const items = lines
        .map((l) => `  <li>${escapeHtml(l.replace(/^[-*•]\s+/, ''))}</li>`)
        .join('\n');
      out.push(`<ul>\n${items}\n</ul>`);
      continue;
    }

    for (const line of lines) {
      if (line.startsWith('# ')) {
        out.push(`<h1>${escapeHtml(line.slice(2).trim())}</h1>`);
      } else if (line.startsWith('## ')) {
        out.push(`<h2>${escapeHtml(line.slice(3).trim())}</h2>`);
      } else if (line.startsWith('### ')) {
        out.push(`<h3>${escapeHtml(line.slice(4).trim())}</h3>`);
      } else {
        const linked = escapeHtml(line).replace(
          /(https?:\/\/[^\s<]+)/g,
          '<a href="$1" target="_blank" rel="noopener noreferrer">$1</a>',
        );
        out.push(`<p>${linked}</p>`);
      }
    }
  }

  return out.join('\n');
}

export function classifyQrPayload(payload: string): {
  kind: 'Enlace seguro' | 'Enlace sin candado (http)' | 'Wi-Fi' | 'Correo' | 'Teléfono' | 'Texto';
  warning: string | null;
} {
  const value = payload.trim();
  const lower = value.toLowerCase();

  if (lower.startsWith('wifi:')) {
    return {kind: 'Wi-Fi', warning: null};
  }
  if (lower.startsWith('mailto:')) {
    return {kind: 'Correo', warning: null};
  }
  if (lower.startsWith('tel:')) {
    return {kind: 'Teléfono', warning: null};
  }
  if (lower.startsWith('https://')) {
    const isShort = /^https:\/\/(bit\.ly|tinyurl\.com|t\.co|rb\.gy|shorturl\.at)\//i.test(value);
    return {
      kind: 'Enlace seguro',
      warning: isShort
        ? 'Ojo: es un enlace acortado. No puedes ver el destino final hasta abrirlo.'
        : null,
    };
  }
  if (lower.startsWith('http://')) {
    return {
      kind: 'Enlace sin candado (http)',
      warning: 'Este enlace usa http:// sin s. Evita escribir claves o datos personales ahí.',
    };
  }
  return {kind: 'Texto', warning: null};
}

export const PROJECT_TEMPLATES: ReadonlyArray<ProjectTemplate> = [
  {
    id: 'don-baratillo',
    title: 'Tienda como Don Baratillo',
    subtitle: 'Catálogo sencillo con precios en pesos y carrito local sin internet.',
    bestFor: 'Ideal para tiendas, emprendimientos y catálogos rápidos.',
    tags: ['HTML + CSS + JS', 'Carrito local', 'Responsive'],
    html: `<!doctype html>
<html lang="es">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>Don Baratillo · Catálogo</title>
  <style>
    * { box-sizing: border-box; }
    body { margin: 0; font-family: system-ui, sans-serif; background: #f2f7fd; color: #0f223d; }
    header { background: #1e5fc9; color: #fff; padding: 20px; display: flex; justify-content: space-between; align-items: center; }
    main { max-width: 960px; margin: 24px auto; padding: 0 16px; }
    .grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(220px, 1fr)); gap: 16px; }
    .card { background: #fff; border: 1px solid #d4e3f5; border-radius: 16px; padding: 18px; }
    .price { font-size: 1.2rem; font-weight: 700; color: #154ba6; }
    button { width: 100%; padding: 10px; border: 0; border-radius: 10px; background: #1e5fc9; color: #fff; font-weight: 600; cursor: pointer; }
    .cart { margin-top: 24px; background: #e6effa; padding: 18px; border-radius: 16px; }
  </style>
</head>
<body>
  <header>
    <strong>Don Baratillo</strong>
    <span id="contador">0 en el carrito</span>
  </header>
  <main>
    <h1>Ofertas del día</h1>
    <div class="grid">
      <div class="card">
        <h3>Café Molido 500g</h3>
        <p class="price">$18.000 COP</p>
        <button type="button" onclick="agregar('Café Molido', 18000)">Agregar</button>
      </div>
      <div class="card">
        <h3>Panela Artesanal</h3>
        <p class="price">$7.500 COP</p>
        <button type="button" onclick="agregar('Panela Artesanal', 7500)">Agregar</button>
      </div>
      <div class="card">
        <h3>Aceite de Cocina 1L</h3>
        <p class="price">$14.900 COP</p>
        <button type="button" onclick="agregar('Aceite 1L', 14900)">Agregar</button>
      </div>
    </div>
    <section class="cart">
      <h2>Tu carrito</h2>
      <p id="resumen">Aún no agregas productos.</p>
      <strong id="total">Total: $0 COP</strong>
    </section>
  </main>
  <script>
    const items = [];
    function agregar(nombre, precio) {
      items.push({ nombre, precio });
      const total = items.reduce((s, p) => s + p.precio, 0);
      document.getElementById('contador').textContent = items.length + ' en el carrito';
      document.getElementById('resumen').textContent = items.map(p => p.nombre).join(', ');
      document.getElementById('total').textContent = 'Total: $' + total.toLocaleString('es-CO') + ' COP';
    }
  </script>
</body>
</html>`,
  },
  {
    id: 'portafolio',
    title: 'Portafolio personal',
    subtitle: 'Presentación clara, proyectos destacados y botón de contacto.',
    bestFor: 'Ideal para mostrar tu trabajo sin distraer al visitante.',
    tags: ['Limpio', '1 solo archivo', 'Mobile first'],
    html: `<!doctype html>
<html lang="es">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>Mi Portafolio</title>
  <style>
    * { box-sizing: border-box; }
    body { margin: 0; font-family: system-ui, sans-serif; background: #f4f8fc; color: #0f223d; line-height: 1.6; }
    main { max-width: 820px; margin: 0 auto; padding: 48px 20px; }
    .hero { margin-bottom: 36px; }
    h1 { font-size: 2.2rem; margin: 0 0 10px; }
    .grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(240px, 1fr)); gap: 16px; }
    .card { background: #fff; border: 1px solid #d4e3f5; border-radius: 16px; padding: 20px; }
    .cta { display: inline-block; margin-top: 12px; padding: 12px 20px; border-radius: 12px; background: #1e5fc9; color: #fff; text-decoration: none; font-weight: 600; }
    footer { margin-top: 40px; padding-top: 20px; border-top: 1px solid #d4e3f5; font-size: 0.9rem; color: #476082; }
  </style>
</head>
<body>
  <main>
    <section class="hero">
      <h1>Hola, soy Tu Nombre</h1>
      <p>Creo páginas rápidas, claras y pensadas para funcionar bien en celular y computador.</p>
      <a class="cta" href="mailto:tu-correo@ejemplo.com">Escríbeme</a>
    </section>
    <section>
      <h2>Proyectos destacados</h2>
      <div class="grid">
        <article class="card">
          <h3>Proyecto 1</h3>
          <p>Catálogo digital liviano y fácil de usar para un negocio local.</p>
        </article>
        <article class="card">
          <h3>Proyecto 2</h3>
          <p>Generador de menús con código QR listo para imprimir.</p>
        </article>
      </div>
    </section>
    <footer>
      <p>Hecho con calma · Bogotá, Colombia</p>
    </footer>
  </main>
</body>
</html>`,
  },
  {
    id: 'negocio-nit',
    title: 'Página de negocio con NIT y Términos',
    subtitle: 'Servicios, NIT visible, casilla de autorización Ley 1581 y pie legal.',
    bestFor: 'Ideal para negocios formales en Colombia listos para publicar.',
    tags: ['NIT visible', 'Ley 1581', 'Términos'],
    html: `<!doctype html>
<html lang="es">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>Mi Negocio · Colombia</title>
  <style>
    * { box-sizing: border-box; }
    body { margin: 0; font-family: system-ui, sans-serif; background: #f2f7fd; color: #0f223d; line-height: 1.55; }
    header { background: #fff; border-bottom: 1px solid #d4e3f5; padding: 18px 20px; }
    main { max-width: 820px; margin: 28px auto; padding: 0 20px; }
    .box { background: #fff; border: 1px solid #d4e3f5; border-radius: 16px; padding: 24px; margin-bottom: 20px; }
    label.check { display: flex; gap: 10px; align-items: flex-start; font-size: 0.9rem; margin: 12px 0; }
    input[type="text"], input[type="email"] { width: 100%; padding: 10px 12px; border: 1px solid #b8cceb; border-radius: 10px; margin-top: 6px; }
    button { padding: 12px 20px; border: 0; border-radius: 10px; background: #1e5fc9; color: #fff; font-weight: 600; cursor: pointer; }
    footer { background: #eaf2fa; padding: 24px 20px; font-size: 0.85rem; color: #365073; text-align: center; }
  </style>
</head>
<body>
  <header>
    <strong>[[NOMBRE DEL NEGOCIO]]</strong> · NIT: [[NIT]]
  </header>
  <main>
    <section class="box">
      <h1>Soluciones confiables para tu ciudad</h1>
      <p>Atención en [[CIUDAD]], Colombia. Escríbenos para solicitar información o cotización.</p>
    </section>
    <section class="box">
      <h2>Contacto</h2>
      <form onsubmit="event.preventDefault(); document.getElementById('estado-form').textContent = 'Solicitud lista. Conecta este formulario a tu correo seguro.';">
        <label>Nombre completo<input type="text" required /></label>
        <label style="display:block; margin-top:12px;">Correo<input type="email" required /></label>
        <label class="check">
          <input type="checkbox" required />
          <span>Acepto el tratamiento de mis datos personales según la Ley 1581 de 2012.</span>
        </label>
        <button type="submit">Enviar solicitud</button>
        <p id="estado-form" style="margin-top:10px; font-size:0.9rem; color:#154ba6;"></p>
      </form>
    </section>
    <section class="box">
      <h2>Términos y privacidad (resumen)</h2>
      <p>Usamos tus datos únicamente para responder tu consulta. Puedes pedir corrección o eliminación escribiendo a [[CORREO]].</p>
    </section>
  </main>
  <footer>
    <p>[[NOMBRE DEL NEGOCIO]] · NIT [[NIT]] · [[CIUDAD]], Colombia · [[CORREO]]</p>
    <p>Términos y Condiciones · Política de Privacidad Ley 1581</p>
  </footer>
</body>
</html>`,
  },
];
