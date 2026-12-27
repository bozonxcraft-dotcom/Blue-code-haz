import React from 'react';
import type {CodeLanguage} from './myFiles';

type TokenKind =
  | 'plain'
  | 'comment'
  | 'string'
  | 'keyword'
  | 'number'
  | 'tag'
  | 'attr'
  | 'heading'
  | 'punct';

interface Token {
  kind: TokenKind;
  text: string;
}

const TOKEN_COLORS: Record<TokenKind, string | undefined> = {
  plain: undefined,
  comment: 'var(--tok-comment)',
  string: 'var(--tok-string)',
  keyword: 'var(--tok-keyword)',
  number: 'var(--tok-number)',
  tag: 'var(--tok-tag)',
  attr: 'var(--tok-attr)',
  heading: 'var(--tok-heading)',
  punct: 'var(--tok-punct)',
};

const JS_KEYWORDS = new Set([
  'async', 'await', 'break', 'case', 'catch', 'class', 'const', 'continue',
  'default', 'delete', 'else', 'export', 'extends', 'false', 'finally', 'for',
  'from', 'function', 'if', 'import', 'in', 'let', 'new', 'null', 'of',
  'return', 'static', 'switch', 'this', 'throw', 'true', 'try', 'typeof',
  'undefined', 'var', 'void', 'while',
]);

const PY_KEYWORDS = new Set([
  'and', 'as', 'assert', 'break', 'class', 'continue', 'def', 'del', 'elif',
  'else', 'except', 'False', 'finally', 'for', 'from', 'global', 'if', 'import',
  'in', 'is', 'lambda', 'None', 'not', 'or', 'pass', 'raise', 'return', 'True',
  'try', 'while', 'with', 'yield',
]);

function tokenizeLine(line: string, language: CodeLanguage): Token[] {
  if (language === 'txt' || !line) {
    return [{kind: 'plain', text: line}];
  }

  if (language === 'md') {
    if (/^\s*#{1,6}\s/.test(line)) {
      return [{kind: 'heading', text: line}];
    }
    const tokens: Token[] = [];
    const mdRegex = /(`[^`]+`|\*\*[^*]+\*\*|\[[^\]]+\]\([^)]+\)|^\s*[-*]\s)/g;
    let last = 0;
    let m: RegExpExecArray | null;
    while ((m = mdRegex.exec(line)) !== null) {
      if (m.index > last) tokens.push({kind: 'plain', text: line.slice(last, m.index)});
      const part = m[0];
      if (part.startsWith('`')) tokens.push({kind: 'string', text: part});
      else if (part.startsWith('**')) tokens.push({kind: 'keyword', text: part});
      else if (part.startsWith('[')) tokens.push({kind: 'tag', text: part});
      else tokens.push({kind: 'punct', text: part});
      last = m.index + part.length;
    }
    if (last < line.length) tokens.push({kind: 'plain', text: line.slice(last)});
    return tokens;
  }

  if (language === 'html') {
    const tokens: Token[] = [];
    const htmlRegex = /(<!--.*?-->|<\/?[a-zA-Z0-9-]+|\/?>|"[^"]*"|'[^']*'|\s+[a-zA-Z_:][-a-zA-Z0-9_:.]*(?==))/g;
    let last = 0;
    let m: RegExpExecArray | null;
    while ((m = htmlRegex.exec(line)) !== null) {
      if (m.index > last) tokens.push({kind: 'plain', text: line.slice(last, m.index)});
      const part = m[0];
      if (part.startsWith('<!--')) tokens.push({kind: 'comment', text: part});
      else if (part.startsWith('<') || part === '>' || part === '/>') {
        tokens.push({kind: 'tag', text: part});
      } else if (part.startsWith('"') || part.startsWith("'")) {
        tokens.push({kind: 'string', text: part});
      } else {
        tokens.push({kind: 'attr', text: part});
      }
      last = m.index + part.length;
    }
    if (last < line.length) tokens.push({kind: 'plain', text: line.slice(last)});
    return tokens;
  }

  if (language === 'css') {
    const tokens: Token[] = [];
    const cssRegex = /(\/\*.*?\*\/|"[^"]*"|'[^']*'|@[a-zA-Z-]+|#[0-9a-fA-F]{3,8}\b|\b\d+(?:\.\d+)?(?:px|rem|em|%|vh|vw|s|ms|deg)?\b|([a-zA-Z-]+)(?=\s*:))/g;
    let last = 0;
    let m: RegExpExecArray | null;
    while ((m = cssRegex.exec(line)) !== null) {
      if (m.index > last) tokens.push({kind: 'plain', text: line.slice(last, m.index)});
      const part = m[0];
      if (part.startsWith('/*')) tokens.push({kind: 'comment', text: part});
      else if (part.startsWith('"') || part.startsWith("'")) {
        tokens.push({kind: 'string', text: part});
      } else if (part.startsWith('@')) tokens.push({kind: 'keyword', text: part});
      else if (part.startsWith('#') || /^\d/.test(part)) {
        tokens.push({kind: 'number', text: part});
      } else {
        tokens.push({kind: 'attr', text: part});
      }
      last = m.index + part.length;
    }
    if (last < line.length) tokens.push({kind: 'plain', text: line.slice(last)});
    return tokens;
  }

  if (language === 'json') {
    const tokens: Token[] = [];
    const jsonRegex = /("(?:\\.|[^"\\])*"\s*:|"(?:\\.|[^"\\])*"|\b(?:true|false|null)\b|-?\d+(?:\.\d+)?(?:[eE][+-]?\d+)?)/g;
    let last = 0;
    let m: RegExpExecArray | null;
    while ((m = jsonRegex.exec(line)) !== null) {
      if (m.index > last) tokens.push({kind: 'plain', text: line.slice(last, m.index)});
      const part = m[0];
      if (part.endsWith(':')) {
        const colonIdx = part.lastIndexOf(':');
        tokens.push({kind: 'attr', text: part.slice(0, colonIdx)});
        tokens.push({kind: 'punct', text: part.slice(colonIdx)});
      } else if (part.startsWith('"')) {
        tokens.push({kind: 'string', text: part});
      } else if (part === 'true' || part === 'false' || part === 'null') {
        tokens.push({kind: 'keyword', text: part});
      } else {
        tokens.push({kind: 'number', text: part});
      }
      last = m.index + part.length;
    }
    if (last < line.length) tokens.push({kind: 'plain', text: line.slice(last)});
    return tokens;
  }

  // JS and Python
  const isPy = language === 'py';
  const keywords = isPy ? PY_KEYWORDS : JS_KEYWORDS;
  const regex = isPy
    ? /(#.*|"""[\s\S]*?"""|'''[\s\S]*?'''|"(?:\\.|[^"\\])*"|'(?:\\.|[^'\\])*'|\b\d+(?:\.\d+)?\b|\b[A-Za-z_][A-Za-z0-9_]*\b)/g
    : /(\/\/.*|\/\*.*?\*\/|"(?:\\.|[^"\\])*"|'(?:\\.|[^'\\])*'|`(?:\\.|[^`\\])*`|\b\d+(?:\.\d+)?\b|\b[A-Za-z_$][A-Za-z0-9_$]*\b)/g;

  const tokens: Token[] = [];
  let last = 0;
  let m: RegExpExecArray | null;
  while ((m = regex.exec(line)) !== null) {
    if (m.index > last) tokens.push({kind: 'plain', text: line.slice(last, m.index)});
    const part = m[0];
    if (isPy ? part.startsWith('#') : part.startsWith('//') || part.startsWith('/*')) {
      tokens.push({kind: 'comment', text: part});
    } else if (part.startsWith('"') || part.startsWith("'") || part.startsWith('`')) {
      tokens.push({kind: 'string', text: part});
    } else if (/^\d/.test(part)) {
      tokens.push({kind: 'number', text: part});
    } else if (keywords.has(part)) {
      tokens.push({kind: 'keyword', text: part});
    } else {
      tokens.push({kind: 'plain', text: part});
    }
    last = m.index + part.length;
  }
  if (last < line.length) tokens.push({kind: 'plain', text: line.slice(last)});
  return tokens;
}

interface HighlightedCodeProps {
  code: string;
  language: CodeLanguage;
}

const MAX_HIGHLIGHT_LINES = 1500;

export const HighlightedCode: React.FC<HighlightedCodeProps> = ({code, language}) => {
  const lines = code.split(/\r?\n/);
  const shouldHighlight = lines.length <= MAX_HIGHLIGHT_LINES && language !== 'txt';

  return (
    <pre
      className="font-code overflow-x-auto rounded-2xl border p-4 text-xs leading-relaxed sm:text-[13px]"
      style={{
        backgroundColor: 'var(--bg-code)',
        borderColor: 'var(--border-hairline)',
        color: 'var(--text-primary)',
      }}
    >
      <code>
        {lines.map((line, idx) => (
          <div key={idx} className="flex min-w-max gap-4">
            <span
              aria-hidden="true"
              className="w-8 shrink-0 select-none text-right tabular-nums"
              style={{color: 'var(--text-muted)'}}
            >
              {idx + 1}
            </span>
            <span className="whitespace-pre">
              {shouldHighlight
                ? tokenizeLine(line, language).map((tok, tokIdx) => (
                    <span
                      key={tokIdx}
                      style={{
                        color: TOKEN_COLORS[tok.kind],
                        fontStyle: tok.kind === 'comment' ? 'italic' : undefined,
                        fontWeight:
                          tok.kind === 'keyword' || tok.kind === 'heading' ? 600 : undefined,
                      }}
                    >
                      {tok.text}
                    </span>
                  ))
                : line || ' '}
            </span>
          </div>
        ))}
      </code>
    </pre>
  );
};
