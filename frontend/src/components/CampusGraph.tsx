import React, { useMemo } from "react";
import { CampusNode, CampusEdge } from "@/lib/types";

interface CampusGraphProps {
  nodes: CampusNode[];
  edges: CampusEdge[];
  highlightedPath?: string[];
  selectedNodeId?: string | null;
  onSelectNode?: (node: CampusNode | null) => void;
  startNodeId?: string | null;
  destNodeId?: string | null;
}

export function CampusGraph({
  nodes,
  edges,
  highlightedPath = [],
  selectedNodeId,
  onSelectNode,
  startNodeId,
  destNodeId,
}: CampusGraphProps) {
  // Coordinate bounds mapping to SVG viewBox 0 0 920 540
  const nodeCoords = useMemo(() => {
    const coords: Record<string, { x: number; y: number; label: string }> = {};
    if (!nodes || nodes.length === 0) return coords;

    const minX = 0;
    const maxX = 10;
    const minY = 0;
    const maxY = 5;

    nodes.forEach((n) => {
      const px = 70 + (n.x / maxX) * 780;
      const py = 470 - (n.y / maxY) * 400;
      coords[n.id] = { x: px, y: py, label: n.label };
    });

    return coords;
  }, [nodes]);

  // Determine which edges are part of the highlighted route path
  const routeEdgeKeys = useMemo(() => {
    const keys = new Set<string>();
    if (!highlightedPath || highlightedPath.length < 2) return keys;

    for (let i = 0; i < highlightedPath.length - 1; i++) {
      const u = highlightedPath[i];
      const v = highlightedPath[i + 1];
      keys.add(`${u}---${v}`);
      keys.add(`${v}---${u}`);
    }
    return keys;
  }, [highlightedPath]);

  return (
    <div style={{ position: "relative", width: "100%", overflowX: "auto" }}>
      <svg
        viewBox="0 0 920 540"
        className="campus-canvas"
        style={{ width: "100%", height: "auto", minWidth: "600px", display: "block" }}
      >
        {/* Graph Edges */}
        <g id="edges-group">
          {edges.map((e, idx) => {
            const u = nodeCoords[e.source];
            const v = nodeCoords[e.target];
            if (!u || !v) return null;

            const isHighlighted = routeEdgeKeys.has(`${e.source}---${e.target}`);
            const midX = (u.x + v.x) / 2;
            const midY = (u.y + v.y) / 2;

            return (
              <g key={`edge-${e.source}-${e.target}-${idx}`}>
                <line
                  x1={u.x}
                  y1={u.y}
                  x2={v.x}
                  y2={v.y}
                  className={`graph-edge ${isHighlighted ? "route-highlight" : ""}`}
                />
                {e.weight !== undefined && (
                  <g transform={`translate(${midX}, ${midY})`}>
                    <rect
                      x="-11"
                      y="-8"
                      width="22"
                      height="16"
                      rx="3"
                      fill={isHighlighted ? "#0284C7" : "#1E2E42"}
                      stroke={isHighlighted ? "#38BDF8" : "#334155"}
                      strokeWidth="1"
                    />
                    <text
                      textAnchor="middle"
                      dy="4"
                      fill="#E2E8F0"
                      fontSize="9.5"
                      fontWeight="bold"
                      fontFamily="monospace"
                    >
                      {e.weight}
                    </text>
                  </g>
                )}
              </g>
            );
          })}
        </g>

        {/* Graph Nodes */}
        <g id="nodes-group">
          {nodes.map((n) => {
            const pt = nodeCoords[n.id];
            if (!pt) return null;

            const isSelected = selectedNodeId === n.id;
            const isStart = startNodeId === n.id;
            const isDest = destNodeId === n.id;
            const isInRoute = highlightedPath.includes(n.id);

            let nodeClass = "graph-node-circle";
            if (isStart) nodeClass += " start-node";
            else if (isDest) nodeClass += " dest-node";
            else if (isSelected || isInRoute) nodeClass += " active";

            return (
              <g
                key={`node-${n.id}`}
                transform={`translate(${pt.x}, ${pt.y})`}
                onClick={() => onSelectNode && onSelectNode(n)}
                style={{ cursor: "pointer" }}
              >
                <circle r={isSelected ? 16 : 14} className={nodeClass} />

                {/* Node icon / indicator */}
                <circle
                  r={4}
                  fill={isStart ? "#10B981" : isDest ? "#EF4444" : isSelected ? "#38BDF8" : "#94A3B8"}
                />

                {/* Node Label with background pill */}
                <g transform="translate(0, 24)">
                  <rect
                    x={-(n.label.length * 3.8 + 8)}
                    y="-11"
                    width={n.label.length * 7.6 + 16}
                    height="18"
                    rx="4"
                    fill="rgba(15, 23, 42, 0.85)"
                    stroke={isSelected ? "#38BDF8" : "rgba(255, 255, 255, 0.15)"}
                    strokeWidth="1"
                  />
                  <text className="graph-node-label" dy="2">
                    {n.label}
                  </text>
                </g>
              </g>
            );
          })}
        </g>
      </svg>
    </div>
  );
}
