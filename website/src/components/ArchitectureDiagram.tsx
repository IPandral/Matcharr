import { useMemo, useState } from 'react';
import { ArrowUpRight, FileCode2, ShieldCheck } from 'lucide-react';
import { ARCHITECTURE_EDGES, ARCHITECTURE_NODES } from '../data/matcharrData';
import { REPO_URL } from '../lib/release';
import type { ArchEdge, ArchNode } from '../types';

function getLayerStyle(layer: ArchNode['layer']) {
  switch (layer) {
    case 'client':
      return {
        stroke: '#f5b942',
        badge: 'border-[#f5b942]/45 bg-[#f5b942]/12 text-[#ffd47a]',
        dot: '#f5b942',
        label: 'Client Layer',
      };
    case 'database':
      return {
        stroke: '#58a6ff',
        badge: 'border-[#58a6ff]/45 bg-[#58a6ff]/12 text-[#58a6ff]',
        dot: '#58a6ff',
        label: 'RustyDB Wire Layer',
      };
    case 'media':
      return {
        stroke: '#3ddc97',
        badge: 'border-[#3ddc97]/45 bg-[#3ddc97]/12 text-[#3ddc97]',
        dot: '#3ddc97',
        label: 'Media & Proxy Layer',
      };
    default:
      return {
        stroke: '#f7f7f2',
        badge: 'border-[#f7f7f2]/30 bg-[#1b202b] text-[#f7f7f2]',
        dot: '#ffd47a',
        label: 'Flask App Layer',
      };
  }
}

function getEdgeColor(kind: ArchEdge['kind']): string {
  switch (kind) {
    case 'tls-wire':
      return '#58a6ff';
    case 'media-api':
      return '#3ddc97';
    case 'http':
      return '#f5b942';
    default:
      return '#9da4b3';
  }
}

function buildEdgeGeometry(from: ArchNode, to: ArchNode) {
  const x1 = from.x + from.width;
  const y1 = from.y + from.height / 2;
  const x2 = to.x;
  const y2 = to.y + to.height / 2;
  const dx = Math.max(24, (x2 - x1) * 0.55);

  const path = `M ${x1} ${y1} C ${x1 + dx} ${y1}, ${x2 - dx} ${y2}, ${x2} ${y2}`;

  // Offset diagonal edge labels cleanly so crossed paths never collide.
  const isDiagonal = Math.abs(y2 - y1) > 40;
  let labelX = (x1 + x2) / 2;
  let labelY = (y1 + y2) / 2 - 10;

  if (isDiagonal) {
    if (y2 > y1) {
      // Top-left to bottom-right
      labelX = x1 + (x2 - x1) * 0.42;
      labelY = y1 + (y2 - y1) * 0.32 - 8;
    } else {
      // Bottom-left to top-right
      labelX = x1 + (x2 - x1) * 0.58;
      labelY = y1 + (y2 - y1) * 0.68 + 14;
    }
  }

  return { path, labelX, labelY };
}

export function ArchitectureDiagram() {
  const [selectedId, setSelectedId] = useState<string>('matching-engine');

  const nodeMap = useMemo(() => {
    const map = new Map<string, ArchNode>();
    for (const node of ARCHITECTURE_NODES) {
      map.set(node.id, node);
    }
    return map;
  }, []);

  const selectedNode =
    nodeMap.get(selectedId) ?? ARCHITECTURE_NODES[0];
  const selectedLayerStyle = getLayerStyle(selectedNode.layer);

  return (
    <section
      id="architecture"
      className="scroll-mt-20 border-b border-[#2a303c]/80 py-20"
    >
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="max-w-3xl">
          <p className="font-mono text-xs font-semibold uppercase tracking-[0.18em] text-[#58a6ff]">
            System Architecture
          </p>
          <h2 className="mt-2.5 text-3xl font-bold tracking-tight text-[#f7f7f2] sm:text-4xl">
            Interactive request, consensus &amp; TLS wire topology.
          </h2>
          <p className="mt-3 text-base leading-relaxed text-[#9da4b3]">
            Click or focus any component node to highlight its live connections,
            inspect protocol guarantees, and jump straight to the backing source files
            in GitHub.
          </p>
        </div>

        {/* Layer Legend */}
        <div className="mt-7 flex flex-wrap items-center gap-4 font-mono text-xs text-[#9da4b3]">
          <span className="inline-flex items-center gap-2">
            <span className="h-2.5 w-2.5 rounded-full bg-[#f5b942]" />
            Browser / HTTP
          </span>
          <span className="inline-flex items-center gap-2">
            <span className="h-2.5 w-2.5 rounded-full bg-[#f7f7f2]" />
            Flask Web &amp; Services
          </span>
          <span className="inline-flex items-center gap-2">
            <span className="h-2.5 w-2.5 rounded-full bg-[#58a6ff]" />
            RustyDB MySQL Wire TLS :3307 (dashed)
          </span>
          <span className="inline-flex items-center gap-2">
            <span className="h-2.5 w-2.5 rounded-full bg-[#3ddc97]" />
            Plex / Jellyfin Proxy &amp; Sync
          </span>
        </div>

        <div className="mt-6 grid grid-cols-1 gap-6 lg:grid-cols-12">
          {/* Interactive SVG Canvas */}
          <div className="overflow-hidden rounded-2xl border border-[#2a303c] bg-[#141821] p-4 lg:col-span-7 xl:col-span-8">
            <div className="overflow-x-auto">
              <svg
                viewBox="0 0 860 420"
                role="img"
                aria-label="Interactive Matcharr system architecture diagram"
                className="h-auto w-full min-w-[660px]"
              >
                <defs>
                  <pattern
                    id="arch-grid"
                    width="32"
                    height="32"
                    patternUnits="userSpaceOnUse"
                  >
                    <path
                      d="M 32 0 L 0 0 0 32"
                      fill="none"
                      stroke="#2a303c"
                      strokeOpacity="0.28"
                      strokeWidth="1"
                    />
                  </pattern>
                  <marker
                    id="arrow-amber"
                    viewBox="0 0 10 10"
                    refX="8"
                    refY="5"
                    markerWidth="6"
                    markerHeight="6"
                    orient="auto"
                  >
                    <path d="M 0 1 L 10 5 L 0 9 z" fill="#f5b942" />
                  </marker>
                  <marker
                    id="arrow-wire"
                    viewBox="0 0 10 10"
                    refX="8"
                    refY="5"
                    markerWidth="6"
                    markerHeight="6"
                    orient="auto"
                  >
                    <path d="M 0 1 L 10 5 L 0 9 z" fill="#58a6ff" />
                  </marker>
                  <marker
                    id="arrow-media"
                    viewBox="0 0 10 10"
                    refX="8"
                    refY="5"
                    markerWidth="6"
                    markerHeight="6"
                    orient="auto"
                  >
                    <path d="M 0 1 L 10 5 L 0 9 z" fill="#3ddc97" />
                  </marker>
                  <marker
                    id="arrow-muted"
                    viewBox="0 0 10 10"
                    refX="8"
                    refY="5"
                    markerWidth="6"
                    markerHeight="6"
                    orient="auto"
                  >
                    <path d="M 0 1 L 10 5 L 0 9 z" fill="#9da4b3" />
                  </marker>
                </defs>

                <rect width="860" height="420" rx="14" fill="#0b0d12" />
                <rect width="860" height="420" rx="14" fill="url(#arch-grid)" />

                {/* Column Layer Headers */}
                <text
                  x="112"
                  y="28"
                  textAnchor="middle"
                  fill="#9da4b3"
                  fontSize="10"
                  fontFamily="JetBrains Mono, monospace"
                  letterSpacing="1.2"
                >
                  CLIENTS
                </text>
                <text
                  x="330"
                  y="28"
                  textAnchor="middle"
                  fill="#9da4b3"
                  fontSize="10"
                  fontFamily="JetBrains Mono, monospace"
                  letterSpacing="1.2"
                >
                  HTTP / API EDGE
                </text>
                <text
                  x="552"
                  y="28"
                  textAnchor="middle"
                  fill="#9da4b3"
                  fontSize="10"
                  fontFamily="JetBrains Mono, monospace"
                  letterSpacing="1.2"
                >
                  DOMAIN SERVICES
                </text>
                <text
                  x="758"
                  y="28"
                  textAnchor="middle"
                  fill="#9da4b3"
                  fontSize="10"
                  fontFamily="JetBrains Mono, monospace"
                  letterSpacing="1.2"
                >
                  DATA &amp; MEDIA
                </text>

                {/* Edges */}
                {ARCHITECTURE_EDGES.map((edge) => {
                  const fromNode = nodeMap.get(edge.from);
                  const toNode = nodeMap.get(edge.to);
                  if (!fromNode || !toNode) {
                    return null;
                  }

                  const isConnected =
                    edge.from === selectedNode.id || edge.to === selectedNode.id;
                  const stroke = getEdgeColor(edge.kind);
                  const markerId =
                    edge.kind === 'tls-wire'
                      ? 'url(#arrow-wire)'
                      : edge.kind === 'media-api'
                        ? 'url(#arrow-media)'
                        : edge.kind === 'http'
                          ? 'url(#arrow-amber)'
                          : 'url(#arrow-muted)';

                  const { path, labelX, labelY } = buildEdgeGeometry(fromNode, toNode);

                  return (
                    <g
                      key={edge.id}
                      style={{
                        opacity: isConnected ? 1 : 0.25,
                        transition: 'opacity 180ms ease',
                      }}
                    >
                      <path
                        d={path}
                        fill="none"
                        stroke={stroke}
                        strokeWidth={isConnected ? 2.4 : 1.5}
                        strokeDasharray={edge.kind === 'tls-wire' ? '6 4' : undefined}
                        markerEnd={markerId}
                      />
                      <rect
                        x={labelX - 58}
                        y={labelY - 10}
                        width={116}
                        height={18}
                        rx={5}
                        fill="#0b0d12"
                        stroke={isConnected ? stroke : '#2a303c'}
                        strokeWidth={1}
                      />
                      <text
                        x={labelX}
                        y={labelY + 2.5}
                        textAnchor="middle"
                        fill={isConnected ? '#f7f7f2' : '#9da4b3'}
                        fontSize="9.5"
                        fontFamily="JetBrains Mono, monospace"
                      >
                        {edge.label}
                      </text>
                    </g>
                  );
                })}

                {/* Interactive Nodes */}
                {ARCHITECTURE_NODES.map((node) => {
                  const isSelected = node.id === selectedNode.id;
                  const style = getLayerStyle(node.layer);

                  return (
                    <g
                      key={node.id}
                      role="button"
                      tabIndex={0}
                      aria-pressed={isSelected}
                      aria-label={`Inspect ${node.label} (${node.protocol})`}
                      onClick={() => setSelectedId(node.id)}
                      onKeyDown={(event) => {
                        if (event.key === 'Enter' || event.key === ' ') {
                          event.preventDefault();
                          setSelectedId(node.id);
                        }
                      }}
                      className="cursor-pointer focus:outline-none focus-visible:outline-2 focus-visible:outline-[#f5b942] focus-visible:outline-offset-4"
                    >
                      {isSelected && (
                        <rect
                          x={node.x - 4}
                          y={node.y - 4}
                          width={node.width + 8}
                          height={node.height + 8}
                          rx={15}
                          fill="none"
                          stroke={style.stroke}
                          strokeOpacity={0.35}
                          strokeWidth={3}
                        />
                      )}

                      <rect
                        x={node.x}
                        y={node.y}
                        width={node.width}
                        height={node.height}
                        rx={12}
                        fill={isSelected ? '#1b202b' : '#141821'}
                        stroke={isSelected ? style.stroke : '#2a303c'}
                        strokeWidth={isSelected ? 2 : 1.4}
                      />

                      {/* Accent Top Rail */}
                      <rect
                        x={node.x + 12}
                        y={node.y + 12}
                        width={28}
                        height={4}
                        rx={2}
                        fill={style.dot}
                      />

                      {/* Protocol Pill */}
                      <text
                        x={node.x + node.width - 12}
                        y={node.y + 18}
                        textAnchor="end"
                        fill="#9da4b3"
                        fontSize="9.5"
                        fontFamily="JetBrains Mono, monospace"
                      >
                        {node.protocol}
                      </text>

                      {/* Main Label */}
                      <text
                        x={node.x + 12}
                        y={node.y + 52}
                        fill="#f7f7f2"
                        fontSize="13.5"
                        fontWeight="700"
                        fontFamily="Inter, system-ui, sans-serif"
                      >
                        {node.label}
                      </text>

                      {/* Sublabel */}
                      <text
                        x={node.x + 12}
                        y={node.y + 72}
                        fill="#9da4b3"
                        fontSize="10.5"
                        fontFamily="JetBrains Mono, monospace"
                      >
                        {node.sublabel}
                      </text>

                      {/* Interactive Footer Cue */}
                      <text
                        x={node.x + 12}
                        y={node.y + node.height - 14}
                        fill={isSelected ? style.stroke : '#9da4b3'}
                        fontSize="9.5"
                        fontFamily="JetBrains Mono, monospace"
                      >
                        {isSelected
                          ? '● Selected'
                          : `${node.sourceFiles.length} source files →`}
                      </text>
                    </g>
                  );
                })}
              </svg>
            </div>
          </div>

          {/* Component Inspector Panel */}
          <aside
            aria-label="Selected architecture component details"
            className="flex flex-col justify-between rounded-2xl border border-[#2a303c] bg-[#141821] p-6 lg:col-span-5 xl:col-span-4"
          >
            <div className="space-y-5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span
                  className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 font-mono text-[11px] font-semibold ${selectedLayerStyle.badge}`}
                >
                  {selectedLayerStyle.label}
                </span>
                <span className="rounded-md border border-[#2a303c] bg-[#0b0d12] px-2.5 py-1 font-mono text-[11px] text-[#9da4b3]">
                  {selectedNode.protocol}
                </span>
              </div>

              <div>
                <h3 className="text-xl font-bold text-[#f7f7f2]">
                  {selectedNode.label}
                </h3>
                <p className="mt-2 text-sm leading-relaxed text-[#9da4b3]">
                  {selectedNode.summary}
                </p>
              </div>

              <div>
                <h4 className="font-mono text-[11px] font-semibold uppercase tracking-wider text-[#f5b942]">
                  Responsibilities
                </h4>
                <ul className="mt-2.5 space-y-2 text-xs leading-relaxed text-[#f7f7f2]/90">
                  {selectedNode.responsibilities.map((item) => (
                    <li key={item} className="flex items-start gap-2">
                      <span className="mt-0.5 font-mono text-[#f5b942]">›</span>
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>
              </div>

              <div className="rounded-xl border border-[#3ddc97]/25 bg-[#3ddc97]/5 p-3.5">
                <h4 className="flex items-center gap-1.5 font-mono text-[11px] font-semibold uppercase tracking-wider text-[#3ddc97]">
                  <ShieldCheck className="h-3.5 w-3.5" />
                  <span>Security Guarantees</span>
                </h4>
                <ul className="mt-2 space-y-1.5 text-xs leading-relaxed text-[#f7f7f2]/90">
                  {selectedNode.securityNotes.map((note) => (
                    <li key={note} className="flex items-start gap-2">
                      <span className="mt-0.5 font-mono text-[#3ddc97]">•</span>
                      <span>{note}</span>
                    </li>
                  ))}
                </ul>
              </div>
            </div>

            <div className="mt-6 border-t border-[#2a303c] pt-4">
              <h4 className="flex items-center gap-1.5 font-mono text-[11px] font-semibold uppercase tracking-wider text-[#9da4b3]">
                <FileCode2 className="h-3.5 w-3.5 text-[#58a6ff]" />
                <span>Source Files</span>
              </h4>
              <ul className="mt-2.5 space-y-2">
                {selectedNode.sourceFiles.map((file) => (
                  <li key={file.path}>
                    <a
                      href={`${REPO_URL}/blob/main/${file.path}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="group block rounded-lg border border-[#2a303c] bg-[#0b0d12] px-3 py-2 transition-colors hover:border-[#f5b942]/50"
                    >
                      <div className="flex items-center justify-between gap-2 font-mono text-xs font-medium text-[#ffd47a] group-hover:text-[#f5b942]">
                        <span className="truncate">{file.path}</span>
                        <ArrowUpRight className="h-3.5 w-3.5 shrink-0" />
                      </div>
                      <p className="mt-0.5 text-[11px] text-[#9da4b3]">{file.note}</p>
                    </a>
                  </li>
                ))}
              </ul>
            </div>
          </aside>
        </div>
      </div>
    </section>
  );
}
