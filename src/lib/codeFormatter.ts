import type {FormatAction, FormatLanguage, IndentStyle} from './storage';

export type ResolvedLanguage = Exclude<FormatLanguage, 'auto'>;

export interface FormatResult {
  output: string;
  detectedLanguage: ResolvedLanguage;
  elapsedMs: number;
  error?: string;
}

const VOID_TAGS = new Set([
  'area', 'base', 'br', 'col', 'embed', 'hr', 'img', 'input',
  'link', 'meta', 'param', 'source', 'track', 'wbr',
]);

const RAW_TEXT_TAGS = new Set(['pre', 'code', 'textarea']);

const CSS_SAMPLE_REGEX = /([.#a-z][\w\s,>+~.:[\]="'-]*)\s*\{[^}]*:[^}]+;?\s*\}/i;
const CSS_AT_REGEX = /@media|@keyframes|@import/;
const JS_SIGNAL_REGEX = /\b(const|let|var|function|return|import|export|class|async|await|console\.log|document\.|window\.)\b|=>/;
const HTML_SIGNAL_REGEX = /<!doctype\s+html|<\/?[a-z][\w-]*(\s[^>]*)?>/i;
const JS_KEYWORDS_AFTER_CLOSE = ['else', 'catch', 'finally'] as const;

function nowMs(): number {
  return typeof performance !== 'undefined' && typeof performance.now === 'function'
    ? performance.now()
    : Date.now();
}

function isWhitespaceCode(code: number): boolean {
  return code === 32 || code === 9 || code === 10 || code === 13 || code === 12 || code === 11;
}

function isWordCode(code: number): boolean {
  return (
    (code >= 48 && code <= 57) || // 0-9
    (code >= 65 && code <= 90) || // A-Z
    (code >= 97 && code <= 122) || // a-z
    code === 95 || // _
    code === 36 // $
  );
}

function createIndentCache(unit: string): (depth: number) => string {
  const cache: string[] = [''];
  return (depth: number) => {
    const safe = depth > 0 ? depth : 0;
    if (safe >= cache.length) {
      for (let k = cache.length; k <= safe; k += 1) {
        cache.push(cache[k - 1] + unit);
      }
    }
    return cache[safe];
  };
}

function trimTrailingInlineSpaces(line: string): string {
  let end = line.length;
  while (end > 0) {
    const c = line.charCodeAt(end - 1);
    if (c === 32 || c === 9) end -= 1;
    else break;
  }
  return end === line.length ? line : line.slice(0, end);
}

function collapseWhitespace(text: string): string {
  const parts: string[] = [];
  const len = text.length;
  let i = 0;

  while (i < len && isWhitespaceCode(text.charCodeAt(i))) i += 1;
  let start = i;

  while (i < len) {
    if (isWhitespaceCode(text.charCodeAt(i))) {
      parts.push(text.slice(start, i));
      while (i < len && isWhitespaceCode(text.charCodeAt(i))) i += 1;
      if (i < len) parts.push(' ');
      start = i;
      continue;
    }
    i += 1;
  }
  if (start < len) parts.push(text.slice(start, len));
  return parts.length === 1 ? parts[0] : parts.join('');
}

function peekNextNonWs(source: string, from: number): number {
  let i = from;
  const len = source.length;
  while (i < len && isWhitespaceCode(source.charCodeAt(i))) i += 1;
  return i;
}

function startsWithKeywordAt(source: string, idx: number, keyword: string): boolean {
  if (!source.startsWith(keyword, idx)) return false;
  const after = idx + keyword.length;
  return after >= source.length || !isWordCode(source.charCodeAt(after));
}

export function detectLanguage(code: string): ResolvedLanguage {
  const trimmed = code.trim();
  if (!trimmed) return 'html';

  const first = trimmed.charCodeAt(0);
  const last = trimmed.charCodeAt(trimmed.length - 1);
  if ((first === 123 && last === 125) || (first === 91 && last === 93)) {
    try {
      JSON.parse(trimmed);
      return 'json';
    } catch {
      // No es JSON válido; seguimos con detección rápida por muestra
    }
  }

  // Muestra de los primeros 4 KB para evitar regex lentas en archivos grandes
  const sample = trimmed.length > 4096 ? trimmed.slice(0, 4096) : trimmed;

  if (HTML_SIGNAL_REGEX.test(sample)) return 'html';
  if (JS_SIGNAL_REGEX.test(sample)) return 'js';
  if (CSS_SAMPLE_REGEX.test(sample) || CSS_AT_REGEX.test(sample)) return 'css';
  return 'js';
}

function getIndentUnit(style: IndentStyle): string {
  if (style === 'tab') return '\t';
  if (style === '4') return '    ';
  return '  ';
}

export function formatCode(
  input: string,
  language: FormatLanguage,
  action: FormatAction,
  indentStyle: IndentStyle,
  removeComments: boolean,
): FormatResult {
  const t0 = nowMs();
  const detected = language === 'auto' ? detectLanguage(input) : language;
  const trimmed = input.trim();

  if (!trimmed) {
    return {output: '', detectedLanguage: detected, elapsedMs: Math.max(0, nowMs() - t0)};
  }

  const unit = getIndentUnit(indentStyle);

  if (detected === 'json') {
    try {
      const parsed = JSON.parse(trimmed);
      const output = action === 'minify'
        ? JSON.stringify(parsed)
        : JSON.stringify(parsed, null, unit);
      return {output, detectedLanguage: 'json', elapsedMs: Math.max(0, nowMs() - t0)};
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'JSON inválido';
      return {
        output: input,
        detectedLanguage: 'json',
        elapsedMs: Math.max(0, nowMs() - t0),
        error: `No se pudo leer el JSON: ${msg}. Revisa comas y comillas.`,
      };
    }
  }

  let output: string;
  if (detected === 'css') {
    output = action === 'minify'
      ? minifyCss(trimmed)
      : beautifyCss(trimmed, unit, removeComments);
  } else if (detected === 'html') {
    output = action === 'minify'
      ? minifyHtml(trimmed, removeComments)
      : beautifyHtml(trimmed, unit, removeComments);
  } else {
    output = action === 'minify'
      ? minifyJs(trimmed, removeComments)
      : beautifyJs(trimmed, unit, removeComments);
  }

  return {output, detectedLanguage: detected, elapsedMs: Math.max(0, nowMs() - t0)};
}

/** Minificador CSS lineal O(n) que respeta cadenas de texto (p. ej. content: "...") */
function minifyCss(code: string): string {
  const parts: string[] = [];
  const len = code.length;
  let i = 0;
  let pendingSpace = false;
  let lastChar = '';

  const isDelim = (ch: string) =>
    ch === '{' || ch === '}' || ch === ':' || ch === ';' || ch === ',' || ch === '>' || ch === '+' || ch === '~';

  const emit = (chunk: string) => {
    if (!chunk) return;
    parts.push(chunk);
    lastChar = chunk[chunk.length - 1];
  };

  while (i < len) {
    const c = code.charCodeAt(i);
    const next = i + 1 < len ? code.charCodeAt(i + 1) : 0;

    if (c === 34 || c === 39) {
      const start = i;
      const quote = c;
      i += 1;
      while (i < len) {
        const sc = code.charCodeAt(i);
        if (sc === 92 && i + 1 < len) {
          i += 2;
          continue;
        }
        i += 1;
        if (sc === quote) break;
      }
      if (pendingSpace && lastChar && !isDelim(lastChar)) emit(' ');
      pendingSpace = false;
      emit(code.slice(start, i));
      continue;
    }

    if (c === 47 && next === 42) {
      const end = code.indexOf('*/', i + 2);
      i = end === -1 ? len : end + 2;
      continue;
    }

    if (isWhitespaceCode(c)) {
      pendingSpace = true;
      while (i < len && isWhitespaceCode(code.charCodeAt(i))) i += 1;
      continue;
    }

    const ch = code[i];
    if (ch === '}' && lastChar === ';') {
      // Quitar punto y coma innecesario justo antes de "}"
      const prevChunk = parts[parts.length - 1];
      if (prevChunk.length === 1) parts.pop();
      else parts[parts.length - 1] = prevChunk.slice(0, -1);
      lastChar = parts.length > 0 ? parts[parts.length - 1].slice(-1) : '';
    }

    if (pendingSpace && lastChar && !isDelim(lastChar) && !isDelim(ch)) {
      emit(' ');
    }
    pendingSpace = false;
    emit(ch);
    i += 1;
  }

  return parts.join('');
}

/** Embellecedor CSS lineal O(n) con buffer por línea y caché de sangría */
function beautifyCss(code: string, unit: string, removeComments: boolean): string {
  const indent = createIndentCache(unit);
  const lines: string[] = [];
  const len = code.length;
  let i = 0;
  let depth = 0;
  let bufStart = 0;
  const bufParts: string[] = [];

  const takeBuffer = (): string => {
    if (bufStart < i) bufParts.push(code.slice(bufStart, i));
    const joined = bufParts.length === 0 ? '' : bufParts.length === 1 ? bufParts[0] : bufParts.join('');
    bufParts.length = 0;
    return joined;
  };

  const flushLine = (raw: string) => {
    const clean = collapseWhitespace(raw);
    if (clean) lines.push(`${indent(depth)}${clean}`);
  };

  while (i < len) {
    const c = code.charCodeAt(i);
    const next = i + 1 < len ? code.charCodeAt(i + 1) : 0;

    if (c === 34 || c === 39) {
      const quote = c;
      i += 1;
      while (i < len) {
        const sc = code.charCodeAt(i);
        if (sc === 92 && i + 1 < len) {
          i += 2;
          continue;
        }
        i += 1;
        if (sc === quote) break;
      }
      continue;
    }

    if (c === 47 && next === 42) {
      flushLine(takeBuffer());
      const end = code.indexOf('*/', i + 2);
      const commentEnd = end === -1 ? len : end + 2;
      if (!removeComments) {
        const comment = collapseWhitespace(code.slice(i, commentEnd));
        if (comment) lines.push(`${indent(depth)}${comment}`);
      }
      i = commentEnd;
      bufStart = i;
      continue;
    }

    if (c === 123) { // {
      const selector = collapseWhitespace(takeBuffer());
      lines.push(selector ? `${indent(depth)}${selector} {` : `${indent(depth)}{`);
      depth += 1;
      i += 1;
      bufStart = i;
      continue;
    }

    if (c === 125) { // }
      flushLine(takeBuffer());
      depth = Math.max(0, depth - 1);
      lines.push(`${indent(depth)}}`);
      if (depth === 0) lines.push('');
      i += 1;
      bufStart = i;
      continue;
    }

    if (c === 59) { // ;
      const decl = collapseWhitespace(takeBuffer());
      if (decl) {
        const colonIdx = decl.indexOf(':');
        const formatted = colonIdx !== -1
          ? `${decl.slice(0, colonIdx).trimEnd()}: ${decl.slice(colonIdx + 1).trimStart()}`
          : decl;
        lines.push(`${indent(depth)}${formatted};`);
      }
      i += 1;
      bufStart = i;
      continue;
    }

    i += 1;
  }

  flushLine(takeBuffer());
  while (lines.length > 0 && lines[lines.length - 1] === '') lines.pop();
  return lines.join('\n');
}

function minifyHtml(code: string, removeComments: boolean): string {
  const preserved: string[] = [];
  let work = code.replace(/<(pre|code|textarea|script|style)\b[^>]*>[\s\S]*?<\/\1>/gi, (match, tag: string) => {
    let inner = match;
    const lower = tag.toLowerCase();
    if (lower === 'style') {
      inner = match.replace(/(<style\b[^>]*>)([\s\S]*?)(<\/style>)/i, (_m, open, body, close) => {
        return `${open}${minifyCss(body)}${close}`;
      });
    } else if (lower === 'script') {
      inner = match.replace(/(<script\b[^>]*>)([\s\S]*?)(<\/script>)/i, (_m, open, body, close) => {
        return `${open}${minifyJs(body, true)}${close}`;
      });
    }
    const idx = preserved.push(inner) - 1;
    return `__BC_KEEP_${idx}__`;
  });

  if (removeComments) {
    work = work.replace(/<!--[\s\S]*?-->/g, '');
  }

  work = work
    .replace(/\s+/g, ' ')
    .replace(/>\s+</g, '><')
    .trim();

  return work.replace(/__BC_KEEP_(\d+)__/g, (_m, i: string) => preserved[Number(i)] ?? '');
}

/** Embellecedor HTML lineal O(n) sin copiar el resto del texto en etiquetas raw */
function beautifyHtml(code: string, unit: string, removeComments: boolean): string {
  const tokens: string[] = [];
  const len = code.length;
  let i = 0;

  while (i < len) {
    if (code.charCodeAt(i) === 60) { // <
      if (code.startsWith('<!--', i)) {
        const end = code.indexOf('-->', i + 4);
        const commentEnd = end === -1 ? len : end + 3;
        if (!removeComments) tokens.push(code.slice(i, commentEnd));
        i = commentEnd;
        continue;
      }

      const end = findTagEnd(code, i);
      const tag = code.slice(i, end + 1);
      tokens.push(tag);
      const rawMatch = tag.match(/^<(pre|code|textarea|script|style)\b[^>]*>$/i);
      if (rawMatch) {
        const rawTag = rawMatch[1].toLowerCase();
        const closeRegex = new RegExp(`</${rawTag}\\s*>`, 'gi');
        closeRegex.lastIndex = end + 1;
        const closeMatch = closeRegex.exec(code);
        if (closeMatch) {
          tokens.push(code.slice(end + 1, closeMatch.index));
          tokens.push(closeMatch[0]);
          i = closeMatch.index + closeMatch[0].length;
          continue;
        }
      }
      i = end + 1;
      continue;
    }

    const nextTag = code.indexOf('<', i);
    const textEnd = nextTag === -1 ? len : nextTag;
    tokens.push(code.slice(i, textEnd));
    i = textEnd;
  }

  const indent = createIndentCache(unit);
  let depth = 0;
  let inRawTag: string | null = null;
  const lines: string[] = [];

  for (let idx = 0; idx < tokens.length; idx += 1) {
    const token = tokens[idx];

    if (inRawTag) {
      if (token.length >= 2 && token[0] === '<' && token[1] === '/' && token.toLowerCase().startsWith(`</${inRawTag}`)) {
        lines.push(`${indent(depth)}${token}`);
        inRawTag = null;
      } else if (inRawTag === 'style') {
        const formatted = beautifyCss(token, unit, removeComments);
        if (formatted) {
          const pad = indent(depth + 1);
          const sub = formatted.split('\n');
          for (let s = 0; s < sub.length; s += 1) {
            lines.push(sub[s] ? `${pad}${sub[s]}` : '');
          }
        }
      } else if (inRawTag === 'script') {
        const formatted = beautifyJs(token, unit, removeComments);
        if (formatted) {
          const pad = indent(depth + 1);
          const sub = formatted.split('\n');
          for (let s = 0; s < sub.length; s += 1) {
            lines.push(sub[s] ? `${pad}${sub[s]}` : '');
          }
        }
      } else {
        lines.push(token);
      }
      continue;
    }

    if (token.startsWith('<!--') || token.startsWith('<!')) {
      lines.push(`${indent(depth)}${token}`);
      continue;
    }

    if (token.startsWith('</')) {
      depth = Math.max(0, depth - 1);
      lines.push(`${indent(depth)}${token}`);
      continue;
    }

    if (token.startsWith('<')) {
      const nameMatch = token.match(/^<([a-zA-Z][\w-]*)/);
      const tagName = nameMatch ? nameMatch[1].toLowerCase() : '';
      const isSelfClosing = token.endsWith('/>') || VOID_TAGS.has(tagName);
      const cleanTag = collapseWhitespace(token).replace(/\s+>/g, '>');

      if (tagName === 'style' || tagName === 'script') {
        lines.push(`${indent(depth)}${cleanTag}`);
        inRawTag = tagName;
        continue;
      }

      if (RAW_TEXT_TAGS.has(tagName)) {
        const nextText = tokens[idx + 1] ?? '';
        const nextClose = tokens[idx + 2] ?? '';
        if (nextClose.toLowerCase().startsWith(`</${tagName}`)) {
          lines.push(`${indent(depth)}${cleanTag}${nextText}${nextClose}`);
          idx += 2;
          continue;
        }
      }

      lines.push(`${indent(depth)}${cleanTag}`);
      if (!isSelfClosing) depth += 1;
      continue;
    }

    const collapsed = collapseWhitespace(token);
    if (collapsed) {
      lines.push(`${indent(depth)}${collapsed}`);
    }
  }

  return lines.join('\n').replace(/\n{3,}/g, '\n\n').trim();
}

function findTagEnd(code: string, start: number): number {
  let quote = 0;
  const len = code.length;
  for (let i = start + 1; i < len; i += 1) {
    const c = code.charCodeAt(i);
    if (quote !== 0) {
      if (c === quote) quote = 0;
      continue;
    }
    if (c === 34 || c === 39) quote = c;
    else if (c === 62) return i;
  }
  return len - 1;
}

/** Minificador JS lineal O(n) con arreglos de fragmentos y charCodes rápidos */
function minifyJs(code: string, removeComments: boolean): string {
  const parts: string[] = [];
  const len = code.length;
  let i = 0;
  let lastChar = '';
  let lastWord = '';

  const emit = (chunk: string) => {
    if (!chunk) return;
    parts.push(chunk);
    lastChar = chunk[chunk.length - 1];
  };

  while (i < len) {
    const c = code.charCodeAt(i);
    const next = i + 1 < len ? code.charCodeAt(i + 1) : 0;

    if (c === 34 || c === 39 || c === 96) {
      const start = i;
      const quote = c;
      i += 1;
      while (i < len) {
        const sc = code.charCodeAt(i);
        if (sc === 92 && i + 1 < len) {
          i += 2;
          continue;
        }
        i += 1;
        if (sc === quote) break;
      }
      emit(code.slice(start, i));
      lastWord = '';
      continue;
    }

    if (c === 47 && next === 47) {
      const nl = code.indexOf('\n', i + 2);
      if (!removeComments) {
        emit(nl === -1 ? code.slice(i) : code.slice(i, nl + 1));
      } else if (nl !== -1 && lastChar !== '\n') {
        emit('\n');
      }
      i = nl === -1 ? len : nl + 1;
      lastWord = '';
      continue;
    }

    if (c === 47 && next === 42) {
      const end = code.indexOf('*/', i + 2);
      if (!removeComments) {
        emit(end === -1 ? code.slice(i) : code.slice(i, end + 2));
      }
      i = end === -1 ? len : end + 2;
      continue;
    }

    if (isWhitespaceCode(c)) {
      let hasNewline = c === 10;
      let j = i + 1;
      while (j < len) {
        const wc = code.charCodeAt(j);
        if (!isWhitespaceCode(wc)) break;
        if (wc === 10) hasNewline = true;
        j += 1;
      }
      const after = j < len ? code[j] : '';
      const afterCode = j < len ? code.charCodeAt(j) : 0;
      const prevCode = lastChar ? lastChar.charCodeAt(0) : 0;

      if (needsSpaceBetween(prevCode, afterCode)) {
        emit(hasNewline && !'{};,()[]'.includes(lastChar) ? ';' : ' ');
      } else if (
        hasNewline &&
        lastChar &&
        after &&
        (isWordCode(prevCode) || ")'\"`]".includes(lastChar)) &&
        (isWordCode(afterCode) || "('\"`[{".includes(after)) &&
        lastWord !== 'return'
      ) {
        if (lastChar !== '\n') emit('\n');
      }
      i = j;
      lastWord = '';
      continue;
    }

    if (isWordCode(c)) {
      const start = i;
      while (i < len && isWordCode(code.charCodeAt(i))) i += 1;
      const word = code.slice(start, i);
      emit(word);
      lastWord = word;
      continue;
    }

    if (code[i] === '}' && lastChar === ';') {
      const prevChunk = parts[parts.length - 1];
      if (prevChunk.length === 1) parts.pop();
      else parts[parts.length - 1] = prevChunk.slice(0, -1);
    }

    emit(code[i]);
    lastWord = '';
    i += 1;
  }

  return parts.join('').replace(/\n+/g, '\n').trim();
}

function needsSpaceBetween(prevCode: number, nextCode: number): boolean {
  if (!prevCode || !nextCode) return false;
  if (isWordCode(prevCode) && isWordCode(nextCode)) return true;
  if ((prevCode === 43 && nextCode === 43) || (prevCode === 45 && nextCode === 45)) return true;
  return false;
}

/** Embellecedor JS lineal O(n): usa array de líneas y lookahead sin slice masivo */
function beautifyJs(code: string, unit: string, removeComments: boolean): string {
  const source = code.includes('\r') ? code.replace(/\r\n/g, '\n') : code;
  const indent = createIndentCache(unit);
  const lines: string[] = [];
  let lineParts: string[] = [];
  let lineHasContent = false;
  let lastChar = '';
  let depth = 0;
  let parenDepth = 0;
  let i = 0;
  const len = source.length;

  const ensureIndent = () => {
    if (!lineHasContent) {
      const pad = indent(depth);
      if (pad) lineParts.push(pad);
      lineHasContent = true;
    }
  };

  const append = (chunk: string) => {
    if (!chunk) return;
    lineParts.push(chunk);
    lastChar = chunk[chunk.length - 1];
  };

  const pushNewline = () => {
    if (lineParts.length > 0) {
      const joined = lineParts.length === 1 ? lineParts[0] : lineParts.join('');
      lines.push(trimTrailingInlineSpaces(joined));
      lineParts = [];
    } else {
      lines.push('');
    }
    lineHasContent = false;
    lastChar = '';
  };

  while (i < len) {
    const c = source.charCodeAt(i);
    const next = i + 1 < len ? source.charCodeAt(i + 1) : 0;

    if (c === 34 || c === 39 || c === 96) {
      ensureIndent();
      const start = i;
      const quote = c;
      i += 1;
      while (i < len) {
        const sc = source.charCodeAt(i);
        if (sc === 92 && i + 1 < len) {
          i += 2;
          continue;
        }
        i += 1;
        if (sc === quote) break;
      }
      append(source.slice(start, i));
      continue;
    }

    if (c === 47 && next === 47) {
      const nl = source.indexOf('\n', i + 2);
      const end = nl === -1 ? len : nl;
      if (!removeComments) {
        ensureIndent();
        append(source.slice(i, end));
        pushNewline();
      }
      i = nl === -1 ? len : nl + 1;
      continue;
    }

    if (c === 47 && next === 42) {
      const endIdx = source.indexOf('*/', i + 2);
      const end = endIdx === -1 ? len : endIdx + 2;
      if (!removeComments) {
        ensureIndent();
        append(source.slice(i, end));
        pushNewline();
      }
      i = end;
      continue;
    }

    if (c === 40) { // (
      parenDepth += 1;
      ensureIndent();
      append('(');
      i += 1;
      continue;
    }

    if (c === 41) { // )
      parenDepth = Math.max(0, parenDepth - 1);
      ensureIndent();
      append(')');
      i += 1;
      continue;
    }

    if (c === 123) { // {
      if (lineHasContent) {
        const cur = trimTrailingInlineSpaces(lineParts.join(''));
        lineParts = cur ? [cur] : [];
        const tail = cur ? cur[cur.length - 1] : '';
        if (cur && tail !== '(' && tail !== '[') append(' ');
      } else {
        ensureIndent();
      }
      append('{');
      depth += 1;
      pushNewline();
      i += 1;
      continue;
    }

    if (c === 125) { // }
      depth = Math.max(0, depth - 1);
      if (lineHasContent) pushNewline();
      ensureIndent();
      append('}');
      const look = peekNextNonWs(source, i + 1);
      const nextCh = look < len ? source[look] : '';
      const isContinueKw = JS_KEYWORDS_AFTER_CLOSE.some((kw) => startsWithKeywordAt(source, look, kw));
      if (nextCh === ';' || nextCh === ',' || nextCh === ')' || isContinueKw) {
        if (isContinueKw) append(' ');
      } else {
        pushNewline();
      }
      i += 1;
      continue;
    }

    if (c === 59) { // ;
      ensureIndent();
      append(';');
      if (parenDepth === 0) pushNewline();
      else append(' ');
      i += 1;
      continue;
    }

    if (c === 10) { // \n
      if (lineHasContent) pushNewline();
      i += 1;
      continue;
    }

    if (c === 32 || c === 9) {
      if (!lineHasContent) {
        i += 1;
        continue;
      }
      if (lastChar !== ' ') append(' ');
      i += 1;
      continue;
    }

    // Leer un tramo contiguo de caracteres normales de una sola vez
    ensureIndent();
    const start = i;
    i += 1;
    while (i < len) {
      const chCode = source.charCodeAt(i);
      if (
        chCode === 34 || chCode === 39 || chCode === 96 ||
        chCode === 47 || chCode === 40 || chCode === 41 ||
        chCode === 123 || chCode === 125 || chCode === 59 ||
        chCode === 10 || chCode === 32 || chCode === 9
      ) {
        break;
      }
      i += 1;
    }
    append(source.slice(start, i));
  }

  if (lineParts.length > 0) {
    lines.push(trimTrailingInlineSpaces(lineParts.join('')));
  }

  while (lines.length > 0 && lines[lines.length - 1] === '') lines.pop();
  return lines.join('\n').replace(/\n{3,}/g, '\n\n');
}
