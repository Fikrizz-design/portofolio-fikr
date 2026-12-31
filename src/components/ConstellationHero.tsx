import { useEffect, useMemo, useRef, useState } from "react";
import { useNavigate } from "react-router";
import { ArrowUpRight, RotateCcw, Sparkles } from "lucide-react";
import { useResearch } from "@/context/ResearchContext";

interface GNode {
  id: string;
  label: string;
  title: string;
  kind: "analisis" | "jurnal" | "paper" | "kompetensi";
  summary: string;
  tags: string[];
  x: number;
  y: number;
  evidenceCount?: number;
}

interface GEdge {
  source: string;
  target: string;
}

const COLORS: Record<GNode["kind"], string> = {
  analisis: "#7fd8cc",
  jurnal: "#f2b84b",
  paper: "#9cc4a8",
  kompetensi: "#5d80d9",
};

export function ConstellationGraph() {
  const { items, competencies } = useResearch();
  const [filter, setFilter] = useState<"all" | "analisis" | "jurnal" | "paper" | "kompetensi">("all");
  const [seedTick, setSeedTick] = useState(0);
  const [positions, setPositions] = useState<Record<string, { x: number; y: number }>>({});
  const [selectedId, setSelectedId] = useState<string>("");
  const [hoverId, setHoverId] = useState<string | null>(null);
  const svgRef = useRef<SVGSVGElement | null>(null);
  const dragRef = useRef<{ id: string; moved: boolean } | null>(null);
  const navigate = useNavigate();

  const { baseNodes, edges } = useMemo(() => {
    const nodes: GNode[] = [
      ...items.map((it, idx) => ({
        id: it.id,
        label: it.code,
        title: it.title,
        kind: it.kind,
        summary: it.abstract,
        tags: it.tags,
        x: 410 + Math.cos(idx * 2.399 + seedTick) * (130 + ((idx * 47) % 180)),
        y: 255 + Math.sin(idx * 2.399 + seedTick) * (105 + ((idx * 31) % 135)),
      })),
      ...competencies.map((c, idx) => ({
        id: c.id,
        label: c.code,
        title: c.name,
        kind: "kompetensi" as const,
        summary: c.summary,
        tags: c.tools,
        x: 410 + Math.cos(idx * 1.6 + 0.7 + seedTick) * 95,
        y: 255 + Math.sin(idx * 1.6 + 0.7 + seedTick) * 85,
        evidenceCount: c.evidenceIds.length,
      })),
    ];
    const e: GEdge[] = [];
    const itemById = new Map(items.map((i) => [i.id, i]));
    for (const it of items) {
      for (const cp of it.linkedCompetencies) e.push({ source: it.id, target: cp });
      const related = items.filter((o) => o.id !== it.id && o.tags.some((t) => it.tags.includes(t)));
      related.slice(0, 2).forEach((o) => {
        const rev = `${o.id}-${it.id}`;
        if (!e.some((x) => `${x.source}-${x.target}` === rev)) e.push({ source: it.id, target: o.id });
      });
      void itemById;
    }
    return { baseNodes: nodes, edges: e };
  }, [items, competencies, seedTick]);

  useEffect(() => {
    const pos: Record<string, { x: number; y: number }> = {};
    baseNodes.forEach((n) => (pos[n.id] = { x: n.x, y: n.y }));
    for (let iter = 0; iter < 170; iter++) {
      const forces: Record<string, { fx: number; fy: number }> = {};
      baseNodes.forEach((n) => (forces[n.id] = { fx: 0, fy: 0 }));
      for (let i = 0; i < baseNodes.length; i++) {
        for (let j = i + 1; j < baseNodes.length; j++) {
          const a = baseNodes[i];
          const b = baseNodes[j];
          const dx = pos[a.id].x - pos[b.id].x;
          const dy = pos[a.id].y - pos[b.id].y;
          const d2 = Math.max(dx * dx + dy * dy, 120);
          const f = 5400 / d2;
          const d = Math.sqrt(d2);
          forces[a.id].fx += (dx / d) * f;
          forces[a.id].fy += (dy / d) * f;
          forces[b.id].fx -= (dx / d) * f;
          forces[b.id].fy -= (dy / d) * f;
        }
      }
      for (const edge of edges) {
        const a = pos[edge.source];
        const b = pos[edge.target];
        if (!a || !b) continue;
        const dx = b.x - a.x;
        const dy = b.y - a.y;
        const d = Math.max(Math.sqrt(dx * dx + dy * dy), 1);
        const pull = (d - 165) * 0.015;
        forces[edge.source].fx += (dx / d) * pull;
        forces[edge.source].fy += (dy / d) * pull;
        forces[edge.target].fx -= (dx / d) * pull;
        forces[edge.target].fy -= (dy / d) * pull;
      }
      for (const n of baseNodes) {
        forces[n.id].fx += (410 - pos[n.id].x) * 0.0028;
        forces[n.id].fy += (255 - pos[n.id].y) * 0.0035;
        pos[n.id].x = Math.max(54, Math.min(766, pos[n.id].x + forces[n.id].fx));
        pos[n.id].y = Math.max(46, Math.min(464, pos[n.id].y + forces[n.id].fy));
      }
    }
    setPositions(pos);
    setSelectedId((prev) => (prev && baseNodes.some((n) => n.id === prev) ? prev : baseNodes[0]?.id || ""));
  }, [baseNodes, edges]);

  const visibleNodes = baseNodes.filter((n) => filter === "all" || n.kind === filter);
  const visibleIds = new Set(visibleNodes.map((n) => n.id));
  const activeId = hoverId || selectedId;
  const connectedIds = new Set<string>();
  const linkFocusId = hoverId || selectedId;
  edges.forEach((e) => {
    if (e.source === linkFocusId) connectedIds.add(e.target);
    if (e.target === linkFocusId) connectedIds.add(e.source);
  });
  const selected = baseNodes.find((n) => n.id === selectedId) || visibleNodes[0];

  const toSvgPoint = (clientX: number, clientY: number) => {
    const svg = svgRef.current;
    if (!svg) return { x: 0, y: 0 };
    const pt = svg.createSVGPoint();
    pt.x = clientX;
    pt.y = clientY;
    const ctm = svg.getScreenCTM();
    if (!ctm) return { x: 0, y: 0 };
    const local = pt.matrixTransform(ctm.inverse());
    return { x: Math.max(48, Math.min(772, local.x)), y: Math.max(42, Math.min(478, local.y)) };
  };

  const openSelected = (n: GNode) => {
    if (n.kind === "kompetensi") navigate(`/kompetensi?focus=${n.id}`);
    else navigate(`/${n.kind === "paper" ? "paper" : n.kind}?open=${n.id}`);
  };

  return (
    <div className="constellation-wrap">
      <div className="constellation-toolbar">
        <div className="constellation-filters" role="group" aria-label="Filter konstelasi">
          {(
            [
              ["all", "Semua"],
              ["analisis", "Analisis"],
              ["jurnal", "Jurnal"],
              ["paper", "Paper"],
              ["kompetensi", "Kompetensi"],
            ] as const
          ).map(([key, label]) => (
            <button type="button" key={key} className={filter === key ? "active" : ""} onClick={() => setFilter(key)} aria-pressed={filter === key}>
              {label}
            </button>
          ))}
        </div>
        <button type="button" className="constellation-reset" onClick={() => setSeedTick((n) => n + 1)}>
          <RotateCcw size={13} /> Susun ulang
        </button>
      </div>

      <div className="constellation-stage">
        <svg
          ref={svgRef}
          viewBox="0 0 820 520"
          className="constellation-svg"
          role="group"
          aria-label="Konstelasi dokumen riset dan kompetensi. Seret simpul atau pilih dengan keyboard."
        >
          <defs>
            <pattern id="gridDots" width="40" height="40" patternUnits="userSpaceOnUse">
              <circle cx="1" cy="1" r="1" fill="#eef4f8" opacity="0.12" />
            </pattern>
          </defs>
          <rect width="820" height="520" fill="url(#gridDots)" />
          {edges.map((e) => {
            const a = positions[e.source];
            const b = positions[e.target];
            if (!a || !b || !visibleIds.has(e.source) || !visibleIds.has(e.target)) return null;
            const connected = e.source === activeId || e.target === activeId;
            return (
              <line
                key={`${e.source}-${e.target}`}
                x1={a.x}
                y1={a.y}
                x2={b.x}
                y2={b.y}
                stroke={connected ? "#7fd8cc" : "#eef4f8"}
                strokeOpacity={connected ? 0.85 : activeId ? 0.1 : 0.24}
                strokeWidth={connected ? 1.8 : 1}
              />
            );
          })}
          {visibleNodes.map((n) => {
            const p = positions[n.id];
            if (!p) return null;
            const isActive = n.id === selectedId || n.id === hoverId;
            const dimmed = hoverId && n.id !== hoverId && !connectedIds.has(n.id);
            return (
              <g
                key={n.id}
                transform={`translate(${p.x}, ${p.y})`}
                className={`constellation-node ${isActive ? "selected" : ""}`}
                style={{ opacity: dimmed ? 0.4 : 1, cursor: "grab", transition: "opacity 0.2s ease" }}
                role="button"
                tabIndex={0}
                aria-label={`${n.label}: ${n.title}`}
                onPointerDown={(e) => {
                  e.currentTarget.setPointerCapture(e.pointerId);
                  dragRef.current = { id: n.id, moved: false };
                }}
                onPointerMove={(e) => {
                  if (dragRef.current?.id !== n.id) return;
                  dragRef.current.moved = true;
                  const p2 = toSvgPoint(e.clientX, e.clientY);
                  setPositions((prev) => ({ ...prev, [n.id]: p2 }));
                }}
                onPointerUp={() => {
                  if (dragRef.current && !dragRef.current.moved) setSelectedId(n.id);
                  dragRef.current = null;
                }}
                onMouseEnter={() => setHoverId(n.id)}
                onMouseLeave={() => setHoverId(null)}
                onFocus={() => setHoverId(n.id)}
                onBlur={() => setHoverId(null)}
                onKeyDown={(e) => {
                  if (e.key === "Enter" || e.key === " ") {
                    e.preventDefault();
                    setSelectedId(n.id);
                  }
                  if (e.key.startsWith("Arrow")) {
                    e.preventDefault();
                    const delta = e.key === "ArrowLeft" ? -18 : e.key === "ArrowRight" ? 18 : e.key === "ArrowUp" ? -18 : 18;
                    setPositions((prev) => ({
                      ...prev,
                      [n.id]: { x: Math.max(48, Math.min(772, p.x + (e.key === "ArrowLeft" || e.key === "ArrowRight" ? delta : 0))), y: Math.max(42, Math.min(478, p.y + (e.key === "ArrowUp" || e.key === "ArrowDown" ? delta : 0))) },
                    }));
                  }
                }}
              >
                {isActive && <circle r={31} fill="none" stroke={COLORS[n.kind]} strokeWidth={1.5} strokeDasharray="4 3" />}
                {n.kind === "kompetensi" ? (
                  <rect x={-18} y={-18} width={36} height={36} rx={9} fill={COLORS[n.kind]} stroke="#0f2233" strokeWidth={2} transform="rotate(45)" />
                ) : (
                  <circle r={n.kind === "paper" ? 19 : 15} fill={COLORS[n.kind]} stroke="#0f2233" strokeWidth={2} />
                )}
                <rect x={-n.label.length * 3.8 - 8} y={26} width={n.label.length * 7.6 + 16} height={20} rx={4} fill={isActive ? "#7fd8cc" : "#0f2233"} stroke={isActive ? "#7fd8cc" : "#4c4741"} />
                <text y={40} textAnchor="middle" fill={isActive ? "#0f2233" : "#eef4f8"} fontFamily="IBM Plex Mono, monospace" fontSize="11" fontWeight="600">
                  {n.label}
                </text>
              </g>
            );
          })}
        </svg>
        <div className="constellation-legend" aria-hidden="true">
          <span><i style={{ background: COLORS.analisis }} /> Analisis</span>
          <span><i style={{ background: COLORS.jurnal }} /> Jurnal</span>
          <span><i style={{ background: COLORS.paper }} /> Paper</span>
          <span><i style={{ background: COLORS.kompetensi, borderRadius: 2 }} /> Kompetensi</span>
        </div>
      </div>

      {selected && (
        <div className="constellation-inspector">
          <div>
            <span className="inspector-code">{selected.label} · {selected.kind.toUpperCase()}</span>
            <h3>{selected.title}</h3>
          </div>
          <p>{selected.summary}</p>
          <div className="inspector-actions">
            <button type="button" className="btn btn-coral btn-compact" onClick={() => openSelected(selected)}>
              Buka {selected.kind === "kompetensi" ? "kompetensi" : "dokumen"} <ArrowUpRight size={15} />
            </button>
            {selected.kind !== "kompetensi" && (
              <button type="button" className="btn btn-outline btn-compact on-dark-outline" onClick={() => navigate(`/asisten?item=${selected.id}`)}>
                <Sparkles size={14} /> Tanya AI
              </button>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
