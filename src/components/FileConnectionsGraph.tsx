import React, {useEffect, useMemo, useState} from 'react';
import {Link2} from 'lucide-react';
import {
  analyzeFileLinks,
  MAX_LINK_FILES,
  type AnalyzableFile,
  type FileGraphNode,
  type FileLinkGraph,
  type FileLinkKind,
} from '../lib/fileLinks';
import type {ColorMode3D} from '../lib/graficador3d';
import {readEntryText, type VirtualFileEntry} from '../lib/myFiles';

interface FileConnectionsGraphProps {
  entries: VirtualFileEntry[];
  colorMode: ColorMode3D;
  hueShift: number;
  isDark: boolean;
}

const VIEW_W = 860;
const VIEW_H = 420;
const MAX_DISPLAY_NODES = 36;

const GROUP_COLOR_DARK: Record<FileGraphNode['group'], string> = {
  html: '#38bdf8',
  css: '#a78bfa',
  js: '#facc15',
  data: '#34d399',
  media: '#fb7185',
  other: '#94a3b8',
};

const GROUP_COLOR_LIGHT: Record<FileGraphNode['group'], string> = {
  html: '#0284c7',
  css: '#6d28d9',
  js: '#b45309',
  data: '#047857',
  media: '#be123c',
  other: '#475569',
};

const KIND_LABELS: Record<FileLinkKind, string> = {
  script: 'script',
  estilo: 'estilo',
  import: 'import',
  recurso: 'recurso',
  enlace: 'enlace',
  fetch: 'fetch',
};

function normHue(deg: number): number {
  const m = deg % 360;
  return m < 0 ? m + 360 : m;
}

function shortName(name: string, max = 18): string {
  return name.length <= max ? name : `${name.slice(0, max - 1)}…`;
}

export const FileConnectionsGraph: React.FC<FileConnectionsGraphProps> = ({
  entries,
  colorMode,
  hueShift,
  isDark,
}) => {
  const [graph, setGraph] = useState<FileLinkGraph | null>(null);
  const [loading, setLoading] = useState<boolean>(false);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [hoveredId, setHoveredId] = useState<string | null>(null);

  useEffect(() => {
    if (entries.length === 0) {
      setGraph(null);
      return;
    }

    let cancelled = false;
    setLoading(true);

    const run = async () => {
      const subset = entries.slice(0, MAX_LINK_FILES);
      const analyzable: AnalyzableFile[] = await Promise.all(
        subset.map(async (entry) => {
          let content = '';
          if (entry.kind === 'code') {
            try {
              const res = await readEntryText(entry);
              content = res.text;
            } catch {
              content = '';
            }
          }
          return {
            id: entry.id,
            name: entry.name,
            path: entry.path,
            extension: entry.extension,
            size: entry.size,
            content,
          };
        }),
      );

      if (!cancelled) {
        setGraph(analyzeFileLinks(analyzable));
        setSelectedId(null);
        setLoading(false);
      }
    };

    void run();
    return () => {
      cancelled = true;
    };
  }, [entries]);

  // Posiciones radiales deterministas (sin saltos): nodos centrales con más conexiones
  const layout = useMemo(() => {
    if (!graph || graph.nodes.length === 0) return null;

    const visibleNodes = graph.nodes.slice(0, MAX_DISPLAY_NODES);
    const visibleIds = new Set(visibleNodes.map((n) => n.id));
    const visibleEdges = graph.edges.filter(
      (e) => visibleIds.has(e.from) && visibleIds.has(e.to),
    );

    const cx = VIEW_W * 0.5;
    const cy = VIEW_H * 0.5;
    const positions = new Map<string, {x: number; y: number; hueIndex: number}>();

    const connected = visibleNodes.filter((n) => n.inDegree + n.outDegree > 0);
    const isolated = visibleNodes.filter((n) => n.inDegree + n.outDegree === 0);

    if (connected.length === 1) {
      positions.set(connected[0].id, {x: cx, y: cy, hueIndex: 0});
    } else if (connected.length > 1) {
      // Coloca los archivos más conectados en el anillo interior
      const hubCount = connected.length >= 9 ? Math.min(3, Math.ceil(connected.length * 0.25)) : 1;
      const hubs = connected.slice(0, hubCount);
      const outer = connected.slice(hubCount);

      if (hubs.length === 1) {
        positions.set(hubs[0].id, {x: cx, y: cy, hueIndex: 0});
      } else {
        hubs.forEach((n, idx) => {
          const a = (idx / hubs.length) * Math.PI * 2 - Math.PI / 2;
          positions.set(n.id, {
            x: cx + Math.cos(a) * 92,
            y: cy + Math.sin(a) * 58,
            hueIndex: idx / Math.max(1, visibleNodes.length),
          });
        });
      }

      const rx = isolated.length > 0 ? 255 : 320;
      const ry = isolated.length > 0 ? 128 : 148;
      outer.forEach((n, idx) => {
        const a = (idx / outer.length) * Math.PI * 2 - Math.PI / 2;
        positions.set(n.id, {
          x: cx + Math.cos(a) * rx,
          y: cy + Math.sin(a) * ry,
          hueIndex: (hubCount + idx) / Math.max(1, visibleNodes.length),
        });
      });
    }

    if (isolated.length > 0) {
      const rx = connected.length > 0 ? 355 : 295;
      const ry = connected.length > 0 ? 168 : 142;
      isolated.forEach((n, idx) => {
        const a = (idx / isolated.length) * Math.PI * 2 + 0.35;
        positions.set(n.id, {
          x: cx + Math.cos(a) * rx,
          y: cy + Math.sin(a) * ry,
          hueIndex: (connected.length + idx) / Math.max(1, visibleNodes.length),
        });
      });
    }

    const nodeMap = new Map(visibleNodes.map((n) => [n.id, n]));
    return {
      nodes: visibleNodes,
      edges: visibleEdges,
      positions,
      nodeMap,
      hiddenCount: Math.max(0, graph.nodes.length - visibleNodes.length),
    };
  }, [graph]);

  // Regla estricta: si no hay archivos cargados, esta sección no hace ni muestra nada
  if (entries.length === 0) return null;

  const activeId = hoveredId ?? selectedId;
  const activeNeighbors = new Set<string>();
  if (activeId && layout) {
    activeNeighbors.add(activeId);
    for (const e of layout.edges) {
      if (e.from === activeId) activeNeighbors.add(e.to);
      if (e.to === activeId) activeNeighbors.add(e.from);
    }
  }

  const getNodeColor = (node: FileGraphNode, hueIndex: number): string => {
    if (colorMode === 'cromatica') {
      const h = Math.round(normHue(hueShift + hueIndex * 360));
      return isDark ? `hsl(${h} 92% 66%)` : `hsl(${h} 84% 40%)`;
    }
    return isDark ? GROUP_COLOR_DARK[node.group] : GROUP_COLOR_LIGHT[node.group];
  };

  const selectedNode = selectedId && layout ? layout.nodeMap.get(selectedId) ?? null : null;
  const selectedOut =
    selectedId && layout
      ? layout.edges.filter((e) => e.from === selectedId)
      : [];
  const selectedIn =
    selectedId && layout
      ? layout.edges.filter((e) => e.to === selectedId)
      : [];

  return (
    <section
      aria-label="Mapa de enlaces entre archivos subidos"
      className="mt-6 space-y-3 rounded-2xl border p-4 sm:p-5"
      style={{
        backgroundColor: 'var(--bg-subtle)',
        borderColor: 'var(--border-hairline)',
      }}
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <Link2 className="h-4 w-4 shrink-0" style={{color: 'var(--accent-text)'}} aria-hidden="true" />
          <h3 className="text-sm font-bold sm:text-base" style={{color: 'var(--text-primary)'}}>
            Conexiones entre archivos
          </h3>
        </div>
        <p className="font-code text-xs" style={{color: 'var(--text-secondary)'}}>
          {loading
            ? 'Analizando enlaces...'
            : graph
              ? `${graph.nodes.length} ${graph.nodes.length === 1 ? 'archivo' : 'archivos'} · ${graph.totalLinks} ${graph.totalLinks === 1 ? 'enlace' : 'enlaces'}`
              : ''}
        </p>
      </div>

      {layout && (
        <div
          className="relative overflow-hidden rounded-2xl border"
          style={{
            borderColor: 'var(--border-strong)',
            backgroundColor: 'var(--bg-code)',
          }}
        >
          <svg
            viewBox={`0 0 ${VIEW_W} ${VIEW_H}`}
            className="block h-[320px] w-full sm:h-[380px]"
            role="img"
            aria-label={`Grafo interactivo de ${layout.nodes.length} archivos y ${layout.edges.length} enlaces detectados`}
          >
            <defs>
              <marker
                id="bc-link-arrow"
                viewBox="0 0 10 10"
                refX="8.5"
                refY="5"
                markerWidth="5.5"
                markerHeight="5.5"
                orient="auto-start-reverse"
              >
                <path
                  d="M 0 1 L 10 5 L 0 9 z"
                  fill={isDark ? '#38bdf8' : '#1E5FC9'}
                  fillOpacity="0.88"
                />
              </marker>
            </defs>

            {/* Enlaces curvos entre archivos */}
            {layout.edges.map((edge) => {
              const p1 = layout.positions.get(edge.from);
              const p2 = layout.positions.get(edge.to);
              if (!p1 || !p2) return null;

              const dx = p2.x - p1.x;
              const dy = p2.y - p1.y;
              const dist = Math.hypot(dx, dy) || 1;
              const pad = 26;
              const sx = p1.x + (dx / dist) * pad;
              const sy = p1.y + (dy / dist) * pad;
              const tx = p2.x - (dx / dist) * (pad + 4);
              const ty = p2.y - (dy / dist) * (pad + 4);
              const mx = (sx + tx) * 0.5 - (dy / dist) * Math.min(34, dist * 0.14);
              const my = (sy + ty) * 0.5 + (dx / dist) * Math.min(34, dist * 0.14);

              const fromNode = layout.nodeMap.get(edge.from);
              const strokeCol = fromNode ? getNodeColor(fromNode, p1.hueIndex) : (isDark ? '#38bdf8' : '#1E5FC9');
              const isRelated = !activeId || edge.from === activeId || edge.to === activeId;
              const isIncoming = Boolean(activeId && edge.to === activeId);

              const pathD = `M ${sx.toFixed(1)} ${sy.toFixed(1)} Q ${mx.toFixed(1)} ${my.toFixed(1)} ${tx.toFixed(1)} ${ty.toFixed(1)}`;

              return (
                <g key={`${edge.from}->${edge.to}:${edge.kind}`} opacity={isRelated ? 1 : 0.16}>
                  <path
                    d={pathD}
                    fill="none"
                    stroke={strokeCol}
                    strokeWidth={activeId && isRelated ? 4.5 : 3}
                    strokeOpacity={isDark ? 0.18 : 0.12}
                  />
                  <path
                    d={pathD}
                    fill="none"
                    stroke={strokeCol}
                    strokeWidth={activeId && isRelated ? 1.9 : 1.35}
                    strokeDasharray={isIncoming ? '5 4' : undefined}
                    markerEnd="url(#bc-link-arrow)"
                  >
                    <title>
                      {fromNode?.name ?? edge.from} → {layout.nodeMap.get(edge.to)?.name ?? edge.to} ({KIND_LABELS[edge.kind]}: {edge.rawRef})
                    </title>
                  </path>
                </g>
              );
            })}

            {/* Nodos de archivo */}
            {layout.nodes.map((node) => {
              const pos = layout.positions.get(node.id);
              if (!pos) return null;
              const color = getNodeColor(node, pos.hueIndex);
              const deg = node.inDegree + node.outDegree;
              const radius = Math.min(20, 11 + deg * 1.4);
              const isSelected = selectedId === node.id;
              const isDimmed = Boolean(activeId && !activeNeighbors.has(node.id));

              return (
                <g
                  key={node.id}
                  transform={`translate(${pos.x.toFixed(1)}, ${pos.y.toFixed(1)})`}
                  opacity={isDimmed ? 0.28 : 1}
                  role="button"
                  tabIndex={0}
                  aria-label={`${node.name}: ${node.outDegree} enlaces salientes, ${node.inDegree} entrantes`}
                  className="cursor-pointer outline-none"
                  onMouseEnter={() => setHoveredId(node.id)}
                  onMouseLeave={() => setHoveredId(null)}
                  onClick={() => setSelectedId((prev) => (prev === node.id ? null : node.id))}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault();
                      setSelectedId((prev) => (prev === node.id ? null : node.id));
                    }
                  }}
                >
                  <circle
                    r={radius + 6}
                    fill={color}
                    fillOpacity={isSelected ? (isDark ? 0.28 : 0.2) : isDark ? 0.14 : 0.1}
                  />
                  <circle
                    r={radius}
                    fill={isDark ? '#0b1220' : '#ffffff'}
                    stroke={color}
                    strokeWidth={isSelected ? 2.8 : 1.9}
                  />
                  <text
                    y={4}
                    textAnchor="middle"
                    fill={color}
                    fontSize="9"
                    fontWeight="700"
                    className="font-code pointer-events-none select-none"
                  >
                    {(node.extension || 'file').replace('.', '').slice(0, 4).toUpperCase()}
                  </text>
                  <text
                    y={radius + 14}
                    textAnchor="middle"
                    fill={isDark ? '#e2e8f0' : '#0f172a'}
                    fontSize="10.5"
                    fontWeight="600"
                    className="pointer-events-none select-none"
                  >
                    {shortName(node.name)}
                  </text>
                </g>
              );
            })}
          </svg>
        </div>
      )}

      {graph && graph.totalLinks === 0 && !loading && (
        <p className="text-xs" style={{color: 'var(--text-secondary)'}}>
          Sin enlaces cruzados detectados entre los archivos cargados. Si subes una carpeta con HTML, CSS o JS que se
          referencien entre sí, verás las flechas de conexión aquí.
        </p>
      )}

      {layout && layout.hiddenCount > 0 && (
        <p className="text-xs" style={{color: 'var(--text-muted)'}}>
          Mostrando los {MAX_DISPLAY_NODES} archivos más relevantes ({layout.hiddenCount} adicionales ocultos para mantener
          claridad).
        </p>
      )}

      {selectedNode && (
        <div
          className="rounded-xl border p-3 text-xs"
          style={{
            backgroundColor: 'var(--bg-surface)',
            borderColor: 'var(--border-hairline)',
            color: 'var(--text-primary)',
          }}
        >
          <p className="font-code font-bold">{selectedNode.path}</p>
          <div className="mt-1.5 flex flex-wrap gap-x-5 gap-y-1" style={{color: 'var(--text-secondary)'}}>
            <span>
              <strong>Sale hacia ({selectedOut.length}):</strong>{' '}
              {selectedOut.length > 0
                ? selectedOut
                    .map((e) => `${layout?.nodeMap.get(e.to)?.name ?? e.to} (${KIND_LABELS[e.kind]})`)
                    .join(', ')
                : 'ninguno'}
            </span>
            <span>
              <strong>Usado por ({selectedIn.length}):</strong>{' '}
              {selectedIn.length > 0
                ? selectedIn
                    .map((e) => `${layout?.nodeMap.get(e.from)?.name ?? e.from} (${KIND_LABELS[e.kind]})`)
                    .join(', ')
                : 'ninguno'}
            </span>
          </div>
        </div>
      )}
    </section>
  );
};
