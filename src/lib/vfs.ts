/**
 * Sistema de Archivos Virtual (VFS) compartido entre apps de Blue Codet OS.
 * Persiste en localStorage bajo `bluecodet:vfs:v1`.
 */

import {getLocalItem, setLocalItem} from './localDb';

export type VfsNodeType = 'folder' | 'file';

export interface VfsNode {
  id: string;
  name: string;
  type: VfsNodeType;
  parentId: string | null;
  content?: string;
  language?: 'json' | 'css' | 'html' | 'js' | 'md' | 'txt';
  updatedAt: number;
  system?: boolean;
}

export interface VfsState {
  version: 1;
  nodes: VfsNode[];
}

export const VFS_STORAGE_KEY = 'bluecodet:vfs:v1';

const NOW = () => Date.now();

function detectLang(name: string): VfsNode['language'] {
  const lower = name.toLowerCase();
  if (lower.endsWith('.json')) return 'json';
  if (lower.endsWith('.css')) return 'css';
  if (lower.endsWith('.html') || lower.endsWith('.htm')) return 'html';
  if (lower.endsWith('.js') || lower.endsWith('.ts') || lower.endsWith('.tsx')) return 'js';
  if (lower.endsWith('.md')) return 'md';
  return 'txt';
}

export function createDefaultVfs(): VfsState {
  const ts = NOW();
  return {
    version: 1,
    nodes: [
      {id: 'root', name: 'Mis Archivos', type: 'folder', parentId: null, updatedAt: ts, system: true},
      {id: 'f-desktop', name: 'Desktop', type: 'folder', parentId: 'root', updatedAt: ts, system: true},
      {id: 'f-docs', name: 'Documentos', type: 'folder', parentId: 'root', updatedAt: ts, system: true},
      {id: 'f-projects', name: 'Proyectos', type: 'folder', parentId: 'root', updatedAt: ts, system: true},
      {id: 'f-code', name: 'Código', type: 'folder', parentId: 'f-projects', updatedAt: ts},
      {
        id: 'file-welcome',
        name: 'bienvenida.md',
        type: 'file',
        parentId: 'f-docs',
        language: 'md',
        updatedAt: ts,
        content:
          '# Bienvenido a Blue Codet OS\n\nEste árbol de archivos es compartido entre **Mis Archivos**, **Formateador** y la paleta **Ctrl+K**.\n\nTodo queda guardado localmente en tu navegador.',
      },
      {
        id: 'file-sample-json',
        name: 'proyecto.json',
        type: 'file',
        parentId: 'f-code',
        language: 'json',
        updatedAt: ts,
        content: JSON.stringify(
          {
            sistema: 'Blue Codet OS',
            version: '1.0',
            offline: true,
            modulos: ['Mis Archivos', 'Formateador', 'Aprende', 'Seguridad', 'Ajustes'],
            tema: {fondo: '#0B1730', tarjeta: '#16294D', acento: '#38BDF8'},
          },
          null,
          2,
        ),
      },
      {
        id: 'file-sample-css',
        name: 'code.css',
        type: 'file',
        parentId: 'f-code',
        language: 'css',
        updatedAt: ts,
        content: `.bc-window {\n  background: #16294D;\n  border: 1px solid rgba(56, 189, 248, 0.35);\n  border-radius: 14px;\n  color: #F1F5F9;\n}\n`,
      },
      {
        id: 'file-sample-html',
        name: 'index.html',
        type: 'file',
        parentId: 'f-desktop',
        language: 'html',
        updatedAt: ts,
        content: `<!doctype html>\n<html lang="es">\n<head><title>Blue Codet OS</title></head>\n<body>\n  <h1>Hola desde el VFS</h1>\n</body>\n</html>\n`,
      },
    ],
  };
}

export function loadVfs(): VfsState {
  try {
    const raw = getLocalItem(VFS_STORAGE_KEY);
    if (!raw) return createDefaultVfs();
    const parsed = JSON.parse(raw) as Partial<VfsState>;
    if (parsed && Array.isArray(parsed.nodes) && parsed.nodes.some((n) => n.id === 'root')) {
      return {version: 1, nodes: parsed.nodes};
    }
  } catch {
    // fallback to default
  }
  return createDefaultVfs();
}

export function saveVfs(state: VfsState): void {
  try {
    setLocalItem(VFS_STORAGE_KEY, JSON.stringify(state));
  } catch {
    // quota full or blocked
  }
}

function makeId(prefix: string): string {
  return `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`;
}

export function vfsCreateFolder(state: VfsState, parentId: string, rawName: string): VfsState {
  const name = rawName.trim() || 'Nueva carpeta';
  const node: VfsNode = {
    id: makeId('dir'),
    name,
    type: 'folder',
    parentId,
    updatedAt: NOW(),
  };
  return {...state, nodes: [...state.nodes, node]};
}

export function vfsCreateFile(
  state: VfsState,
  parentId: string,
  rawName: string,
  content = '',
): {state: VfsState; file: VfsNode} {
  const name = rawName.trim() || 'archivo.txt';
  const file: VfsNode = {
    id: makeId('file'),
    name,
    type: 'file',
    parentId,
    content,
    language: detectLang(name),
    updatedAt: NOW(),
  };
  return {state: {...state, nodes: [...state.nodes, file]}, file};
}

export function vfsRenameNode(state: VfsState, id: string, rawName: string): VfsState {
  const name = rawName.trim();
  if (!name) return state;
  return {
    ...state,
    nodes: state.nodes.map((n) =>
      n.id === id
        ? {...n, name, language: n.type === 'file' ? detectLang(name) : undefined, updatedAt: NOW()}
        : n,
    ),
  };
}

export function vfsUpdateFileContent(state: VfsState, id: string, content: string): VfsState {
  return {
    ...state,
    nodes: state.nodes.map((n) =>
      n.id === id && n.type === 'file' ? {...n, content, updatedAt: NOW()} : n,
    ),
  };
}

export function vfsDeleteNode(state: VfsState, id: string): VfsState {
  const target = state.nodes.find((n) => n.id === id);
  if (!target || target.id === 'root') return state;
  const toRemove = new Set<string>([id]);
  let expanded = true;
  while (expanded) {
    expanded = false;
    for (const node of state.nodes) {
      if (node.parentId && toRemove.has(node.parentId) && !toRemove.has(node.id)) {
        toRemove.add(node.id);
        expanded = true;
      }
    }
  }
  return {...state, nodes: state.nodes.filter((n) => !toRemove.has(n.id))};
}

export function vfsGetPath(state: VfsState, nodeId: string): VfsNode[] {
  const map = new Map(state.nodes.map((n) => [n.id, n]));
  const chain: VfsNode[] = [];
  let cur = map.get(nodeId);
  let guard = 0;
  while (cur && guard < 32) {
    chain.unshift(cur);
    cur = cur.parentId ? map.get(cur.parentId) : undefined;
    guard += 1;
  }
  return chain;
}

export function vfsGetChildren(state: VfsState, folderId: string): VfsNode[] {
  return state.nodes
    .filter((n) => n.parentId === folderId)
    .sort((a, b) => {
      if (a.type !== b.type) return a.type === 'folder' ? -1 : 1;
      return a.name.localeCompare(b.name, 'es', {sensitivity: 'base'});
    });
}
