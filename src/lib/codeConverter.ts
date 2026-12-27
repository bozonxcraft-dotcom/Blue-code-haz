import type {JsWrapStyle} from './storage';

function escapeTemplateLiteral(str: string): string {
  return str
    .replace(/\\/g, '\\\\')
    .replace(/`/g, '\\`')
    .replace(/\$\{/g, '\\${');
}

function escapeSingleQuoted(str: string): string {
  return str
    .replace(/\\/g, '\\\\')
    .replace(/'/g, "\\'")
    .replace(/\r/g, '')
    .replace(/\n/g, '\\n');
}

export function convertHtmlToJs(html: string, style: JsWrapStyle): string {
  const trimmed = html.trim();
  if (!trimmed) return '';

  if (style === 'template') {
    const escaped = escapeTemplateLiteral(trimmed);
    // Ojo: innerHTML puede ser riesgo XSS. Si es texto plano, usa textContent.
    return `export const htmlTemplate = \`\n${escaped}\n\`;\n\n// Si es solo texto plano, usa: contenedor.textContent = texto;\n// Si necesitas HTML, limpia antes con DOMPurify:\n// contenedor.innerHTML = DOMPurify.sanitize(htmlTemplate);`;
  }

  if (style === 'inner-html') {
    const lines = trimmed
      .split(/\r?\n/)
      .map((line) => `  '${escapeSingleQuoted(line)}'`)
      .join(',\n');
    // Ojo: innerHTML puede ser riesgo XSS. Si es texto plano, usa textContent.
    return `const contenedor = document.getElementById('app');\nconst htmlLimpio = [\n${lines}\n].join('\\n');\nif (contenedor) {\n  // Ojo: innerHTML puede ser riesgo XSS. Si es texto plano, usa textContent.\n  contenedor.innerHTML = typeof DOMPurify !== 'undefined' ? DOMPurify.sanitize(htmlLimpio) : htmlLimpio;\n}`;
  }

  // Safe DOM element builder using DOMParser
  if (typeof DOMParser === 'undefined') {
    return convertHtmlToJs(html, 'template');
  }

  const parser = new DOMParser();
  const doc = parser.parseFromString(trimmed, 'text/html');
  const lines: string[] = ['const fragment = document.createDocumentFragment();'];
  let counter = 0;

  function emitNode(node: ChildNode, parentVar: string): void {
    if (node.nodeType === Node.TEXT_NODE) {
      const value = node.textContent ?? '';
      if (!value.trim()) return;
      lines.push(`${parentVar}.appendChild(document.createTextNode('${escapeSingleQuoted(value.trim())}'));`);
      return;
    }

    if (node.nodeType !== Node.ELEMENT_NODE) return;
    const el = node as Element;
    counter += 1;
    const varName = `el${counter}`;
    const tag = el.tagName.toLowerCase();
    lines.push(`const ${varName} = document.createElement('${tag}');`);

    for (const attr of Array.from(el.attributes)) {
      lines.push(`${varName}.setAttribute('${escapeSingleQuoted(attr.name)}', '${escapeSingleQuoted(attr.value)}');`);
    }

    for (const child of Array.from(el.childNodes)) {
      emitNode(child, varName);
    }

    lines.push(`${parentVar}.appendChild(${varName});`);
  }

  for (const child of Array.from(doc.body.childNodes)) {
    emitNode(child, 'fragment');
  }

  lines.push("document.getElementById('app')?.appendChild(fragment);");
  return lines.join('\n');
}

export function bundleToSingleHtml(html: string, css: string, js: string, title = 'Proyecto Blue Codet'): string {
  const cleanHtml = html.trim();
  const cleanCss = css.trim();
  const cleanJs = js.trim();

  const styleBlock = cleanCss ? `  <style>\n${indentBlock(cleanCss, 4)}\n  </style>\n` : '';
  const scriptBlock = cleanJs ? `  <script>\n${indentBlock(cleanJs, 4)}\n  </script>\n` : '';

  if (/<!doctype\s+html/i.test(cleanHtml) || /<html[\s>]/i.test(cleanHtml)) {
    let output = cleanHtml;
    if (cleanCss) {
      output = /<\/head>/i.test(output)
        ? output.replace(/<\/head>/i, `${styleBlock}</head>`)
        : `${styleBlock}${output}`;
    }
    if (cleanJs) {
      output = /<\/body>/i.test(output)
        ? output.replace(/<\/body>/i, `${scriptBlock}</body>`)
        : `${output}\n${scriptBlock}`;
    }
    return output;
  }

  return `<!doctype html>
<html lang="es">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>${escapeHtmlAttr(title)}</title>
${styleBlock}</head>
<body>
${indentBlock(cleanHtml || '<p>Sin contenido HTML</p>', 2)}
${scriptBlock}</body>
</html>`;
}

export interface SplitResult {
  html: string;
  css: string;
  js: string;
}

export function splitSingleHtml(single: string): SplitResult {
  const trimmed = single.trim();
  if (!trimmed) return {html: '', css: '', js: ''};

  const styles: string[] = [];
  const scripts: string[] = [];

  let html = trimmed.replace(/<style\b[^>]*>([\s\S]*?)<\/style>/gi, (_match, inner: string) => {
    const content = inner.trim();
    if (content) styles.push(dedentBlock(content));
    return '';
  });

  html = html.replace(/<script\b(?![^>]*\bsrc=)[^>]*>([\s\S]*?)<\/script>/gi, (_match, inner: string) => {
    const content = inner.trim();
    if (content) scripts.push(dedentBlock(content));
    return '';
  });

  html = html
    .replace(/\n{3,}/g, '\n\n')
    .trim();

  return {
    html,
    css: styles.join('\n\n'),
    js: scripts.join('\n\n'),
  };
}

export function applyCssInline(html: string, css: string): {output: string; rulesApplied: number; warning?: string} {
  const cleanHtml = html.trim();
  if (!cleanHtml) return {output: '', rulesApplied: 0};

  if (typeof DOMParser === 'undefined') {
    return {output: cleanHtml, rulesApplied: 0, warning: 'DOMParser no disponible.'};
  }

  const parser = new DOMParser();
  const isFullDoc = /<!doctype\s+html/i.test(cleanHtml) || /<html[\s>]/i.test(cleanHtml);
  const doc = parser.parseFromString(cleanHtml, 'text/html');

  // Remove CSS comments and parse top-level rule blocks (skips @media / @keyframes)
  const stripped = css.replace(/\/\*[\s\S]*?\*\//g, '');
  const ruleRegex = /([^{}@]+)\{([^{}]+)\}/g;
  let rulesApplied = 0;
  let match: RegExpExecArray | null;

  while ((match = ruleRegex.exec(stripped)) !== null) {
    const rawSelectors = match[1].trim();
    const declarations = match[2].trim();
    if (!rawSelectors || !declarations) continue;

    const selectors = rawSelectors.split(',').map((s) => s.trim()).filter(Boolean);
    for (const selector of selectors) {
      // Skip pseudo-classes/elements that cannot be inlined in style=""
      if (selector.includes(':')) continue;
      try {
        const targets = doc.querySelectorAll(selector);
        targets.forEach((el) => {
          const existing = el.getAttribute('style') ?? '';
          const merged = mergeDeclarations(existing, declarations);
          el.setAttribute('style', merged);
          rulesApplied += 1;
        });
      } catch {
        // Ignore unsupported selectors safely
      }
    }
  }

  // Ojo: innerHTML puede ser riesgo XSS. Si es texto plano, usa textContent.
  // Aquí solo serializa un documento aislado de DOMParser (no se inserta en el DOM vivo).
  const output = isFullDoc
    ? `<!doctype html>\n${doc.documentElement.outerHTML}`
    : doc.body.innerHTML.trim();

  return {output, rulesApplied};
}

export function extractInlineCss(html: string): {html: string; css: string; classesCreated: number} {
  const cleanHtml = html.trim();
  if (!cleanHtml) return {html: '', css: '', classesCreated: 0};

  if (typeof DOMParser === 'undefined') {
    return {html: cleanHtml, css: '', classesCreated: 0};
  }

  const parser = new DOMParser();
  const isFullDoc = /<!doctype\s+html/i.test(cleanHtml) || /<html[\s>]/i.test(cleanHtml);
  const doc = parser.parseFromString(cleanHtml, 'text/html');
  const styleMap = new Map<string, string>();
  const cssRules: string[] = [];
  let index = 0;

  doc.querySelectorAll('[style]').forEach((el) => {
    const raw = (el.getAttribute('style') ?? '').trim();
    if (!raw) {
      el.removeAttribute('style');
      return;
    }

    const normalized = raw
      .split(';')
      .map((part) => part.trim())
      .filter(Boolean)
      .map((part) => {
        const colon = part.indexOf(':');
        if (colon === -1) return '';
        return `${part.slice(0, colon).trim().toLowerCase()}: ${part.slice(colon + 1).trim()}`;
      })
      .filter(Boolean)
      .join('; ');

    if (!normalized) {
      el.removeAttribute('style');
      return;
    }

    let className = styleMap.get(normalized);
    if (!className) {
      index += 1;
      className = `bc-estilo-${index}`;
      styleMap.set(normalized, className);
      const declLines = normalized.split('; ').map((d) => `  ${d};`).join('\n');
      cssRules.push(`.${className} {\n${declLines}\n}`);
    }

    el.classList.add(className);
    el.removeAttribute('style');
  });

  // Ojo: innerHTML puede ser riesgo XSS. Si es texto plano, usa textContent.
  // Aquí solo serializa un documento aislado de DOMParser (no se inserta en el DOM vivo).
  const outputHtml = isFullDoc
    ? `<!doctype html>\n${doc.documentElement.outerHTML}`
    : doc.body.innerHTML.trim();

  return {
    html: outputHtml,
    css: cssRules.join('\n\n'),
    classesCreated: cssRules.length,
  };
}

function mergeDeclarations(existing: string, incoming: string): string {
  const map = new Map<string, string>();
  const add = (block: string) => {
    block.split(';').forEach((item) => {
      const idx = item.indexOf(':');
      if (idx === -1) return;
      const prop = item.slice(0, idx).trim().toLowerCase();
      const val = item.slice(idx + 1).trim();
      if (prop && val) map.set(prop, val);
    });
  };
  add(existing);
  add(incoming);
  return Array.from(map.entries())
    .map(([k, v]) => `${k}: ${v}`)
    .join('; ');
}

function indentBlock(text: string, spaces: number): string {
  const pad = ' '.repeat(spaces);
  return text
    .split(/\r?\n/)
    .map((line) => (line.trim() ? `${pad}${line}` : ''))
    .join('\n');
}

function dedentBlock(text: string): string {
  const lines = text.split(/\r?\n/);
  let minIndent = Infinity;
  for (const line of lines) {
    if (!line.trim()) continue;
    const match = line.match(/^(\s*)/);
    if (match) minIndent = Math.min(minIndent, match[1].length);
  }
  if (!Number.isFinite(minIndent) || minIndent === 0) return text;
  return lines.map((line) => line.slice(minIndent)).join('\n');
}

function escapeHtmlAttr(value: string): string {
  return value.replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
}
