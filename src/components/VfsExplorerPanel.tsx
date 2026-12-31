import React, {useMemo, useState} from 'react';
import {
  ArrowLeft,
  ArrowRight,
  ArrowUp,
  BarChart3,
  ChevronRight,
  FileCode2,
  FilePlus2,
  FileText,
  Folder,
  FolderOpen,
  FolderPlus,
  HardDrive,
  Pencil,
  Save,
  Search,
  Sparkles,
  Trash2,
  X,
} from 'lucide-react';
import {
  vfsCreateFile,
  vfsCreateFolder,
  vfsDeleteNode,
  vfsGetChildren,
  vfsGetPath,
  vfsRenameNode,
  vfsUpdateFileContent,
  type VfsNode,
  type VfsState,
} from '../lib/vfs';

interface VfsExplorerPanelProps {
  vfs: VfsState;
  onChangeVfs: (next: VfsState) => void;
  initialFileId?: string | null;
  onOpenInFormatter?: (language: 'html' | 'css' | 'js' | 'json', code: string) => void;
  onSendToDoctor?: (projectName: string, code: string) => void;
  onNotify?: (title: string, body: string) => void;
  compactOs?: boolean;
  onOpenExternalTab?: (tab: 'explorer' | 'performance') => void;
}

const CODE_LANGS = new Set(['json', 'css', 'html', 'js']);

export const VfsExplorerPanel: React.FC<VfsExplorerPanelProps> = ({
  vfs,
  onChangeVfs,
  initialFileId = null,
  onOpenInFormatter,
  onSendToDoctor,
  onNotify,
  compactOs = false,
  onOpenExternalTab,
}) => {
  const initialFile = initialFileId
    ? vfs.nodes.find((n) => n.id === initialFileId && n.type === 'file')
    : null;
  const [history, setHistory] = useState<{stack: string[]; idx: number}>({
    stack: [initialFile?.parentId ?? 'f-code'],
    idx: 0,
  });
  const currentFolderId = history.stack[history.idx] ?? 'root';
  const [selectedFileId, setSelectedFileId] = useState<string | null>(initialFile?.id ?? null);
  const [query, setQuery] = useState('');
  const [newName, setNewName] = useState('');
  const [createKind, setCreateKind] = useState<'file' | 'folder' | null>(null);
  const [renamingId, setRenamingId] = useState<string | null>(null);
  const [renameText, setRenameText] = useState('');
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [draft, setDraft] = useState(initialFile?.content ?? '');
  const [dirty, setDirty] = useState(false);

  const navigateTo = (id: string) => {
    if (id === currentFolderId) return;
    setHistory((h) => {
      const next = [...h.stack.slice(0, h.idx + 1), id].slice(-16);
      return {stack: next, idx: next.length - 1};
    });
    setConfirmDeleteId(null);
  };

  const folders = useMemo(() => vfs.nodes.filter((n) => n.type === 'folder'), [vfs.nodes]);
  const breadcrumbs = useMemo(() => vfsGetPath(vfs, currentFolderId), [vfs, currentFolderId]);
  const parentId = breadcrumbs.length > 1 ? breadcrumbs[breadcrumbs.length - 2].id : null;

  const visibleNodes = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return vfsGetChildren(vfs, currentFolderId);
    return vfs.nodes
      .filter((n) => n.id !== 'root' && n.name.toLowerCase().includes(q))
      .sort((a, b) => (a.type === b.type ? a.name.localeCompare(b.name, 'es') : a.type === 'folder' ? -1 : 1));
  }, [vfs, currentFolderId, query]);

  const selectedFile = useMemo(
    () => vfs.nodes.find((n) => n.id === selectedFileId && n.type === 'file') ?? null,
    [vfs.nodes, selectedFileId],
  );

  const selectFile = (file: VfsNode) => {
    setSelectedFileId(file.id);
    setDraft(file.content ?? '');
    setDirty(false);
    setConfirmDeleteId(null);
  };

  const handleCreate = () => {
    const name = newName.trim();
    if (!createKind || !name) return;
    if (createKind === 'folder') {
      onChangeVfs(vfsCreateFolder(vfs, currentFolderId, name));
      onNotify?.('Carpeta creada', `Se creó «${name}».`);
    } else {
      const {state, file} = vfsCreateFile(vfs, currentFolderId, name, '');
      onChangeVfs(state);
      selectFile(file);
      onNotify?.('Archivo creado', `Se creó «${file.name}».`);
    }
    setNewName('');
    setCreateKind(null);
  };

  const handleRenameSubmit = (id: string) => {
    if (renameText.trim()) onChangeVfs(vfsRenameNode(vfs, id, renameText));
    setRenamingId(null);
    setRenameText('');
  };

  const handleDelete = (id: string) => {
    const target = vfs.nodes.find((n) => n.id === id);
    onChangeVfs(vfsDeleteNode(vfs, id));
    if (selectedFileId === id) { setSelectedFileId(null); setDraft(''); setDirty(false); }
    if (currentFolderId === id) navigateTo('root');
    setConfirmDeleteId(null);
    if (target) onNotify?.('Eliminado', `Se quitó «${target.name}».`);
  };

  const handleSave = () => {
    if (!selectedFile) return;
    onChangeVfs(vfsUpdateFileContent(vfs, selectedFile.id, draft));
    setDirty(false);
    onNotify?.('Guardado en VFS', `«${selectedFile.name}» actualizado.`);
  };

  const fmtLang = selectedFile?.language && CODE_LANGS.has(selectedFile.language)
    ? (selectedFile.language as 'html' | 'css' | 'js' | 'json')
    : null;

  return (
    <div className={`flex flex-col ${compactOs ? 'bcos-fill-clip' : 'overflow-hidden rounded-2xl border border-white/10'}`} style={{color: 'var(--text-primary)'}}>
      <div className="bcos-bar flex-wrap px-2.5 py-1.5 sm:flex-nowrap">
        <div className="flex shrink-0 items-center gap-0.5">
          <button type="button" disabled={history.idx <= 0} onClick={() => setHistory((h) => ({...h, idx: h.idx - 1}))} aria-label="Carpeta anterior" className="bcos-win-ctrl disabled:opacity-30">
            <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
          </button>
          <button type="button" disabled={history.idx >= history.stack.length - 1} onClick={() => setHistory((h) => ({...h, idx: h.idx + 1}))} aria-label="Carpeta siguiente" className="bcos-win-ctrl disabled:opacity-30">
            <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
          </button>
          <button type="button" disabled={!parentId} onClick={() => parentId && navigateTo(parentId)} aria-label="Subir de carpeta" className="bcos-win-ctrl disabled:opacity-30">
            <ArrowUp className="h-3.5 w-3.5" aria-hidden="true" />
          </button>
        </div>

        <nav aria-label="Ruta de carpeta" className="bcos-in flex min-h-[30px] min-w-0 flex-1 items-center gap-1 overflow-x-auto px-2 text-xs">
          <Folder className="h-3.5 w-3.5 shrink-0" style={{color: 'var(--accent)'}} aria-hidden="true" />
          {breadcrumbs.map((c, idx) => (
            <React.Fragment key={c.id}>
              <ChevronRight className="h-3 w-3 shrink-0 opacity-50" aria-hidden="true" />
              <button
                type="button"
                onClick={() => { setQuery(''); navigateTo(c.id); }}
                className="shrink-0 rounded px-1 py-0.5 whitespace-nowrap hover:bg-white/10"
                style={{fontWeight: idx === breadcrumbs.length - 1 ? 600 : 400, color: idx === breadcrumbs.length - 1 ? '#F1F5F9' : '#B6C6DC'}}
              >
                {c.name}
              </button>
            </React.Fragment>
          ))}
        </nav>

        <div className="relative w-full shrink-0 sm:w-36">
          <Search className="pointer-events-none absolute top-1/2 left-2.5 h-3.5 w-3.5 -translate-y-1/2 opacity-60" aria-hidden="true" />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Buscar"
            aria-label="Buscar en Mis Archivos"
            className="bcos-in min-h-[30px] w-full pr-2 pl-7 text-xs"
          />
        </div>
      </div>

      <div className="bcos-split-vfs grid min-h-0 flex-1">
        <aside aria-label="Favoritos y secciones" className="bcos-rail flex flex-col gap-3 border-b p-2 sm:border-r sm:border-b-0">
          <div>
            <p className="mb-1 px-2 text-[11px] font-semibold" style={{color: 'var(--text-muted)'}}>Favoritos</p>
            <ul className="flex flex-wrap gap-0.5 sm:flex-col">
              {folders.map((folder) => {
                const active = !query && folder.id === currentFolderId;
                const depth = Math.max(0, Math.min(2, vfsGetPath(vfs, folder.id).length - 1));
                return (
                  <li key={folder.id}>
                    <button
                      type="button"
                      onClick={() => { setQuery(''); navigateTo(folder.id); }}
                      style={{paddingLeft: compactOs ? `${6 + depth * 10}px` : undefined}}
                      className={`bcos-row ${active ? 'bcos-row--on' : ''}`}
                    >
                      <ChevronRight className={`h-3 w-3 shrink-0 opacity-50 ${active ? 'rotate-90' : ''}`} aria-hidden="true" />
                      {active ? <FolderOpen className="h-3.5 w-3.5 shrink-0" style={{color: 'var(--accent)'}} aria-hidden="true" /> : <Folder className="h-3.5 w-3.5 shrink-0 opacity-75" style={{color: 'var(--accent-text)'}} aria-hidden="true" />}
                      <span className="truncate">{folder.name}</span>
                    </button>
                  </li>
                );
              })}
            </ul>
          </div>

          {onOpenExternalTab && (
            <div className="border-t pt-2" style={{borderColor: 'var(--bc-glass-border)'}}>
              <p className="mb-1 px-2 text-[11px] font-semibold" style={{color: 'var(--text-muted)'}}>Herramientas</p>
              <button type="button" onClick={() => onOpenExternalTab('explorer')} className="bcos-row">
                <HardDrive className="h-3.5 w-3.5 shrink-0" style={{color: 'var(--accent)'}} aria-hidden="true" />
                <span className="truncate">Carpetas / ZIP</span>
              </button>
              <button type="button" onClick={() => onOpenExternalTab('performance')} className="bcos-row">
                <BarChart3 className="h-3.5 w-3.5 shrink-0" style={{color: 'var(--accent)'}} aria-hidden="true" />
                <span className="truncate">Rendimiento</span>
              </button>
            </div>
          )}
        </aside>

        <div className="bcos-pane flex min-w-0 flex-col justify-between">
          <div className="min-h-0 flex-1 overflow-y-auto p-3">
            <div className="mb-2.5 flex flex-wrap items-center justify-between gap-2">
              <span className="text-[11px] tabular-nums" style={{color: 'var(--text-muted)'}}>
                {query ? `Resultados: ${visibleNodes.length}` : `${visibleNodes.length} elementos`}
              </span>
              <div className="flex items-center gap-1.5">
                <button type="button" onClick={() => { setCreateKind('folder'); setNewName(''); }} className="bcos-act">
                  <FolderPlus className="h-3.5 w-3.5" style={{color: 'var(--accent)'}} aria-hidden="true" />Carpeta
                </button>
                <button type="button" onClick={() => { setCreateKind('file'); setNewName(''); }} className="bcos-act">
                  <FilePlus2 className="h-3.5 w-3.5" style={{color: 'var(--accent)'}} aria-hidden="true" />Archivo
                </button>
              </div>
            </div>

            {createKind && (
              <form onSubmit={(e) => { e.preventDefault(); handleCreate(); }} className="mb-3 flex flex-wrap items-center gap-1.5 border-b pb-2.5" style={{borderColor: 'var(--bc-glass-border)'}}>
                <input
                  type="text"
                  value={newName}
                  onChange={(e) => setNewName(e.target.value)}
                  placeholder={createKind === 'folder' ? 'Nombre de carpeta…' : 'ej: notas.json'}
                  aria-label="Nombre del nuevo elemento"
                  autoFocus
                  className="bcos-in min-h-[30px] min-w-0 flex-1 px-2.5 text-xs"
                />
                <button type="submit" className="bcos-act bcos-act--pri min-h-[30px]">Crear</button>
                <button type="button" onClick={() => setCreateKind(null)} className="bcos-act min-h-[30px]">Cancelar</button>
              </form>
            )}

            {visibleNodes.length === 0 ? (
              <p className="py-10 text-center text-xs" style={{color: 'var(--text-muted)'}}>
                {query ? `Sin coincidencias para «${query}».` : 'Carpeta vacía. Usa + Carpeta o + Archivo.'}
              </p>
            ) : (
              <div className="bcos-vfs-grid grid gap-2">
                {visibleNodes.map((node) => {
                  const isSelected = node.id === selectedFileId;
                  const isCode = node.type === 'file' && node.language && CODE_LANGS.has(node.language);
                  return (
                    <div
                      key={node.id}
                      className={`group flex flex-col items-center rounded-xl p-2 text-center ${isSelected ? 'bcos-row--on' : 'hover:bg-white/5'}`}
                    >
                      {renamingId === node.id ? (
                        <form onSubmit={(e) => { e.preventDefault(); handleRenameSubmit(node.id); }} className="flex w-full flex-col gap-1">
                          <input type="text" value={renameText} onChange={(e) => setRenameText(e.target.value)} autoFocus className="bcos-in w-full px-1.5 py-0.5 text-[11px]" />
                          <div className="flex gap-1">
                            <button type="submit" className="bcos-act bcos-act--pri flex-1 justify-center">OK</button>
                            <button type="button" onClick={() => setRenamingId(null)} className="bcos-act flex-1 justify-center">No</button>
                          </div>
                        </form>
                      ) : (
                        <>
                          <button
                            type="button"
                            onClick={() => { if (node.type === 'folder') { setQuery(''); navigateTo(node.id); } else selectFile(node); }}
                            className="flex w-full flex-col items-center gap-1.5"
                          >
                            {node.type === 'folder' ? (
                              <Folder className="h-10 w-10" style={{color: '#7DD3FC', fill: 'rgba(56,189,248,0.72)'}} aria-hidden="true" />
                            ) : isCode ? (
                              <FileCode2 className="h-10 w-10" style={{color: '#38BDF8'}} aria-hidden="true" />
                            ) : (
                              <FileText className="h-10 w-10" style={{color: '#CBD5E1'}} aria-hidden="true" />
                            )}
                            <span className="line-clamp-2 w-full break-words text-[11px] leading-tight font-medium">{node.name}</span>
                          </button>

                          {!node.system && (
                            <div className="mt-1 flex items-center gap-1 opacity-0 transition-opacity group-hover:opacity-100 focus-within:opacity-100">
                              <button type="button" onClick={() => { setRenamingId(node.id); setRenameText(node.name); }} aria-label={`Renombrar ${node.name}`} className="bcos-win-ctrl">
                                <Pencil className="h-3 w-3" aria-hidden="true" />
                              </button>
                              <button type="button" onClick={() => setConfirmDeleteId(node.id)} aria-label={`Eliminar ${node.name}`} className="bcos-win-ctrl">
                                <Trash2 className="h-3 w-3" aria-hidden="true" />
                              </button>
                            </div>
                          )}
                        </>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          {confirmDeleteId && (
            <div role="alertdialog" className="flex flex-wrap items-center justify-between gap-2 border-t px-3 py-2 text-xs font-semibold" style={{background: 'var(--warning-bg)', borderColor: 'var(--warning-text)', color: 'var(--warning-text)'}}>
              <span>¿Eliminar este elemento?</span>
              <div className="flex gap-1.5">
                <button type="button" onClick={() => setConfirmDeleteId(null)} className="bcos-act">Cancelar</button>
                <button type="button" onClick={() => handleDelete(confirmDeleteId)} className="bcos-act" style={{background: 'var(--danger-bg)', color: 'var(--danger-text)', borderColor: 'var(--danger-text)'}}>Eliminar</button>
              </div>
            </div>
          )}

          {selectedFile && (
            <div className="border-t" style={{borderColor: 'var(--bc-glass-border)', background: 'rgba(6,14,30,0.85)'}}>
              <div className="bcos-bar flex-wrap justify-between px-3 py-1.5">
                <div className="flex min-w-0 items-center gap-1.5">
                  <FileCode2 className="h-3.5 w-3.5 shrink-0" style={{color: '#38BDF8'}} aria-hidden="true" />
                  <span className="font-code truncate text-xs font-bold">{selectedFile.name}</span>
                  {dirty && <span className="text-[10px] font-semibold" style={{color: 'var(--warning-text)'}}>· Sin guardar</span>}
                </div>
                <div className="flex items-center gap-1">
                  <button type="button" onClick={handleSave} disabled={!dirty} className="bcos-act bcos-act--pri">
                    <Save className="h-3 w-3" aria-hidden="true" />Guardar
                  </button>
                  {fmtLang && onOpenInFormatter && (
                    <button type="button" onClick={() => onOpenInFormatter(fmtLang, draft)} className="bcos-act">
                      <Sparkles className="h-3 w-3" style={{color: '#38BDF8'}} aria-hidden="true" />Formatear
                    </button>
                  )}
                  {onSendToDoctor && (
                    <button type="button" onClick={() => onSendToDoctor(selectedFile.name, draft)} className="bcos-act">Seguridad</button>
                  )}
                  <button type="button" onClick={() => { setSelectedFileId(null); setConfirmDeleteId(null); }} aria-label="Cerrar vista previa" className="bcos-win-ctrl">
                    <X className="h-3.5 w-3.5" aria-hidden="true" />
                  </button>
                </div>
              </div>
              <textarea
                value={draft}
                onChange={(e) => { setDraft(e.target.value); setDirty(true); }}
                rows={5}
                aria-label={`Contenido de ${selectedFile.name}`}
                className="font-code block w-full resize-y border-0 bg-transparent p-2.5 text-xs leading-relaxed outline-none"
                style={{color: '#F1F5F9'}}
              />
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
