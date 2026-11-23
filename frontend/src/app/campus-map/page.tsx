"use client";

import React, { useEffect, useState } from "react";
import dynamic from "next/dynamic";
import { Compass, RotateCcw, ArrowRight, Loader2, Info, Sparkles, Box } from "lucide-react";
import { AppShell } from "@/components/AppShell";
import { CampusGraph } from "@/components/CampusGraph";
import { StatusBadge } from "@/components/StatusBadge";
import { getCampusGraph, calculateRoute } from "@/lib/api";
import { CampusNode, CampusEdge, RouteResult } from "@/lib/types";

// Dynamically import 3D WebGL Digital Twin without SSR
const CampusGraph3D = dynamic(
  () => import("@/components/CampusGraph3D").then((m) => m.CampusGraph3D),
  {
    ssr: false,
    loading: () => (
      <div
        style={{
          height: "540px",
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          justifyContent: "center",
          gap: "12px",
          backgroundColor: "#070d18",
          borderRadius: "var(--radius-lg)",
          color: "var(--ink-soft)",
          border: "1px solid var(--border)",
        }}
      >
        <Loader2 className="animate-spin" size={28} style={{ color: "var(--primary)" }} />
        <span style={{ fontSize: "13px", fontWeight: 600 }}>
          Initializing 3D WebGL Digital Twin Engine & Procedural Shaders...
        </span>
      </div>
    ),
  }
);

export default function CampusMapPage() {
  const [mode, setMode] = useState<"weighted" | "unweighted">("weighted");
  const [engineMode, setEngineMode] = useState<"3d" | "2d">("3d");
  const [nodes, setNodes] = useState<CampusNode[]>([]);
  const [edges, setEdges] = useState<CampusEdge[]>([]);
  const [scaleFactor, setScaleFactor] = useState<number>(0.3333);
  const [loading, setLoading] = useState(true);

  // Route Planning State
  const [origin, setOrigin] = useState("Main_Gate");
  const [destination, setDestination] = useState("Sports_Complex");
  const [algorithm, setAlgorithm] = useState<"A*" | "BFS" | "UCS">("A*");
  const [routeResult, setRouteResult] = useState<RouteResult | null>(null);
  const [calculating, setCalculating] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [selectedNode, setSelectedNode] = useState<CampusNode | null>(null);

  const loadGraph = (targetMode: "weighted" | "unweighted") => {
    setLoading(true);
    getCampusGraph(targetMode)
      .then((g) => {
        setNodes(g.nodes || []);
        setEdges(g.edges || []);
        if (g.scale_factor) setScaleFactor(g.scale_factor);
        setLoading(false);
      })
      .catch((err) => {
        setErrorMsg(err.message || "Failed to load campus graph");
        setLoading(false);
      });
  };

  useEffect(() => {
    loadGraph(mode);
  }, [mode]);

  const handleFindRoute = async (e: React.FormEvent) => {
    e.preventDefault();
    setCalculating(true);
    setErrorMsg(null);

    try {
      const res = await calculateRoute({
        origin,
        destination,
        mode,
        algorithm,
      });
      setRouteResult(res);
      setCalculating(false);
    } catch (err: any) {
      setErrorMsg(err.message || "Route calculation failed");
      setCalculating(false);
    }
  };

  const handleResetRoute = () => {
    setRouteResult(null);
    setErrorMsg(null);
    setSelectedNode(null);
  };

  return (
    <AppShell breadcrumbs={[{ label: "Overview", href: "/" }, { label: "Campus Map" }]}>
      <div style={{ display: "flex", flexDirection: "column", gap: "24px" }}>
        {/* Title Bar */}
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-end", flexWrap: "wrap", gap: "12px" }}>
          <div>
            <h1 style={{ fontSize: "24px", fontWeight: 700, color: "var(--ink)", letterSpacing: "-0.4px" }}>
              Campus Graph & Navigation Engine
            </h1>
            <p style={{ fontSize: "13.5px", color: "var(--ink-soft)", marginTop: "4px" }}>
              Interactive 3D Digital Twin and topological schematic campus graph grounded in classroom-demo configuration data.
            </p>
          </div>

          {/* Mode Switcher */}
          <div style={{ display: "flex", alignItems: "center", gap: "6px" }}>
            <span style={{ fontSize: "12px", fontWeight: 600, color: "var(--ink-muted)" }}>Graph Mode:</span>
            <div
              style={{
                display: "inline-flex",
                backgroundColor: "var(--surface-muted)",
                padding: "3px",
                borderRadius: "var(--radius-md)",
                border: "1px solid var(--border)",
              }}
            >
              <button
                type="button"
                onClick={() => {
                  setMode("weighted");
                  if (algorithm === "BFS") setAlgorithm("A*");
                }}
                style={{
                  padding: "5px 12px",
                  borderRadius: "var(--radius-sm)",
                  fontSize: "12px",
                  fontWeight: 600,
                  border: "none",
                  backgroundColor: mode === "weighted" ? "var(--primary)" : "transparent",
                  color: mode === "weighted" ? "#030712" : "var(--ink-soft)",
                  boxShadow: mode === "weighted" ? "0 0 10px rgba(0, 240, 255, 0.35)" : "none",
                  cursor: "pointer",
                }}
              >
                Weighted Graph
              </button>
              <button
                type="button"
                onClick={() => {
                  setMode("unweighted");
                  setAlgorithm("BFS");
                }}
                style={{
                  padding: "5px 12px",
                  borderRadius: "var(--radius-sm)",
                  fontSize: "12px",
                  fontWeight: 600,
                  border: "none",
                  backgroundColor: mode === "unweighted" ? "var(--primary)" : "transparent",
                  color: mode === "unweighted" ? "#030712" : "var(--ink-soft)",
                  boxShadow: mode === "unweighted" ? "0 0 10px rgba(0, 240, 255, 0.35)" : "none",
                  cursor: "pointer",
                }}
              >
                Unweighted Graph
              </button>
            </div>
          </div>
        </div>

        {/* Content Layout */}
        <div style={{ display: "grid", gridTemplateColumns: "320px 1fr", gap: "24px", alignItems: "start" }}>
          {/* Left Column: Route Planner & Node Details */}
          <div style={{ display: "flex", flexDirection: "column", gap: "20px" }}>
            {/* Route Planner Form */}
            <div className="surface-panel">
              <h2 style={{ fontSize: "15px", fontWeight: 700, color: "var(--ink)", marginBottom: "12px" }}>
                Find Route
              </h2>

              <form onSubmit={handleFindRoute} style={{ display: "flex", flexDirection: "column", gap: "12px" }}>
                <div className="form-group" style={{ marginBottom: "0" }}>
                  <label className="form-label">Origin</label>
                  <select
                    className="form-control"
                    value={origin}
                    onChange={(e) => setOrigin(e.target.value)}
                  >
                    {nodes.map((n) => (
                      <option key={`orig-${n.id}`} value={n.id}>
                        {n.label}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="form-group" style={{ marginBottom: "0" }}>
                  <label className="form-label">Destination</label>
                  <select
                    className="form-control"
                    value={destination}
                    onChange={(e) => setDestination(e.target.value)}
                  >
                    {nodes.map((n) => (
                      <option key={`dest-${n.id}`} value={n.id}>
                        {n.label}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="form-group" style={{ marginBottom: "0" }}>
                  <label className="form-label">Search Algorithm</label>
                  <select
                    className="form-control"
                    value={algorithm}
                    onChange={(e) => setAlgorithm(e.target.value as any)}
                  >
                    {mode === "weighted" ? (
                      <>
                        <option value="A*">A* (Scaled Euclidean Heuristic)</option>
                        <option value="UCS">Uniform Cost Search (Dijkstra)</option>
                      </>
                    ) : (
                      <option value="BFS">Breadth-First Search (Min-Hop)</option>
                    )}
                  </select>
                  <span className="form-hint">
                    {algorithm === "A*"
                      ? `Heuristic scale factor: ${scaleFactor.toFixed(3)} (Admissible)`
                      : algorithm === "UCS"
                      ? "Least cumulative edge cost"
                      : "Fewest edge hops on unweighted topology"}
                  </span>
                </div>

                {errorMsg && (
                  <div
                    style={{
                      padding: "8px 12px",
                      backgroundColor: "var(--danger-soft)",
                      color: "var(--danger)",
                      fontSize: "12px",
                      borderRadius: "var(--radius-sm)",
                    }}
                  >
                    {errorMsg}
                  </div>
                )}

                <div style={{ display: "flex", gap: "8px", marginTop: "6px" }}>
                  <button
                    type="submit"
                    className="btn-primary"
                    style={{ flex: 1 }}
                    disabled={calculating}
                  >
                    {calculating ? (
                      <>
                        <Loader2 size={14} className="animate-spin" />
                        <span>Finding...</span>
                      </>
                    ) : (
                      <>
                        <Compass size={14} />
                        <span>Find Route</span>
                      </>
                    )}
                  </button>

                  {routeResult && (
                    <button
                      type="button"
                      className="btn-secondary"
                      onClick={handleResetRoute}
                      title="Clear route"
                    >
                      <RotateCcw size={14} />
                    </button>
                  )}
                </div>
              </form>
            </div>

            {/* Route Metrics Panel (when route is calculated) */}
            {routeResult && (
              <div className="surface-panel" style={{ borderLeft: "4px solid var(--primary)" }}>
                <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: "8px" }}>
                  <span style={{ fontSize: "13px", fontWeight: 700, color: "var(--ink)" }}>
                    Route Metrics
                  </span>
                  <StatusBadge status={routeResult.status} size="sm" />
                </div>

                <div style={{ display: "flex", flexDirection: "column", gap: "8px", fontSize: "12.5px" }}>
                  <div style={{ display: "flex", justifyContent: "space-between" }}>
                    <span style={{ color: "var(--ink-muted)" }}>Algorithm:</span>
                    <strong className="font-mono">{routeResult.algorithm_used}</strong>
                  </div>

                  {routeResult.total_cost !== null && routeResult.total_cost !== undefined && (
                    <div style={{ display: "flex", justifyContent: "space-between" }}>
                      <span style={{ color: "var(--ink-muted)" }}>Total Cost:</span>
                      <strong>{routeResult.total_cost}</strong>
                    </div>
                  )}

                  <div style={{ display: "flex", justifyContent: "space-between" }}>
                    <span style={{ color: "var(--ink-muted)" }}>Hops:</span>
                    <strong>{routeResult.hops}</strong>
                  </div>

                  <div style={{ display: "flex", justifyContent: "space-between" }}>
                    <span style={{ color: "var(--ink-muted)" }}>Nodes Expanded:</span>
                    <strong>{routeResult.expanded_count}</strong>
                  </div>

                  <div style={{ marginTop: "6px", paddingTop: "8px", borderTop: "1px dashed var(--border)" }}>
                    <div style={{ fontSize: "11px", fontWeight: 700, color: "var(--ink-soft)", marginBottom: "4px" }}>
                      Computed Path:
                    </div>
                    <div className="font-mono" style={{ fontSize: "11.5px", color: "var(--primary)", lineHeight: 1.4 }}>
                      {routeResult.path.join(" → ")}
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* Selected Node Inspector */}
            {selectedNode && (
              <div className="surface-panel">
                <h3 style={{ fontSize: "13.5px", fontWeight: 700, color: "var(--ink)", marginBottom: "8px" }}>
                  Selected Node
                </h3>
                <div style={{ fontSize: "12.5px", display: "flex", flexDirection: "column", gap: "4px" }}>
                  <div>Name: <strong>{selectedNode.label}</strong></div>
                  <div className="font-mono" style={{ color: "var(--ink-muted)" }}>
                    ID: {selectedNode.id}
                  </div>
                  <div style={{ color: "var(--ink-soft)" }}>
                    Grid Coordinates: ({selectedNode.x}, {selectedNode.y})
                  </div>
                  <div style={{ display: "flex", gap: "6px", marginTop: "8px" }}>
                    <button
                      type="button"
                      className="btn-secondary"
                      style={{ height: "28px", fontSize: "11px", padding: "0 8px" }}
                      onClick={() => setOrigin(selectedNode.id)}
                    >
                      Set Origin
                    </button>
                    <button
                      type="button"
                      className="btn-secondary"
                      style={{ height: "28px", fontSize: "11px", padding: "0 8px" }}
                      onClick={() => setDestination(selectedNode.id)}
                    >
                      Set Destination
                    </button>
                  </div>
                </div>
              </div>
            )}
          </div>

          {/* Right Column: Dual Engine Campus Viewport */}
          <div className="surface-panel" style={{ padding: "16px" }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "12px", flexWrap: "wrap", gap: "10px" }}>
              <div style={{ display: "flex", alignItems: "center", gap: "16px", fontSize: "12px", color: "var(--ink-soft)" }}>
                <span style={{ display: "flex", alignItems: "center", gap: "5px" }}>
                  <span style={{ width: "8px", height: "8px", borderRadius: "50%", backgroundColor: "#10B981" }} />
                  Origin ({origin})
                </span>
                <span style={{ display: "flex", alignItems: "center", gap: "5px" }}>
                  <span style={{ width: "8px", height: "8px", borderRadius: "50%", backgroundColor: "#EF4444" }} />
                  Destination ({destination})
                </span>
                {routeResult && (
                  <span style={{ display: "flex", alignItems: "center", gap: "5px", color: "#38BDF8", fontWeight: 600 }}>
                    <span style={{ width: "16px", height: "3px", backgroundColor: "#38BDF8" }} />
                    Active Path ({routeResult.path.length} nodes)
                  </span>
                )}
              </div>

              {/* Viewport Dual Engine Switcher */}
              <div
                style={{
                  display: "inline-flex",
                  backgroundColor: "var(--surface-muted)",
                  padding: "3px",
                  borderRadius: "var(--radius-md)",
                  border: "1px solid var(--border)",
                }}
              >
                <button
                  type="button"
                  onClick={() => setEngineMode("3d")}
                  style={{
                    display: "inline-flex",
                    alignItems: "center",
                    gap: "6px",
                    padding: "4px 10px",
                    borderRadius: "var(--radius-sm)",
                    fontSize: "12px",
                    fontWeight: 600,
                    border: "none",
                    backgroundColor: engineMode === "3d" ? "var(--primary)" : "transparent",
                    color: engineMode === "3d" ? "#030712" : "var(--ink-soft)",
                    boxShadow: engineMode === "3d" ? "0 0 10px rgba(0, 240, 255, 0.35)" : "none",
                    cursor: "pointer",
                    transition: "all 0.15s ease",
                  }}
                >
                  <Sparkles size={13} />
                  <span>3D Digital Twin (WebGL)</span>
                </button>

                <button
                  type="button"
                  onClick={() => setEngineMode("2d")}
                  style={{
                    display: "inline-flex",
                    alignItems: "center",
                    gap: "6px",
                    padding: "4px 10px",
                    borderRadius: "var(--radius-sm)",
                    fontSize: "12px",
                    fontWeight: 600,
                    border: "none",
                    backgroundColor: engineMode === "2d" ? "var(--primary)" : "transparent",
                    color: engineMode === "2d" ? "#030712" : "var(--ink-soft)",
                    boxShadow: engineMode === "2d" ? "0 0 10px rgba(0, 240, 255, 0.35)" : "none",
                    cursor: "pointer",
                    transition: "all 0.15s ease",
                  }}
                >
                  <Compass size={13} />
                  <span>2D Tactical Schematic (SVG)</span>
                </button>
              </div>
            </div>

            {/* 3D WebGL Digital Twin View */}
            {engineMode === "3d" && (
              <div style={{ marginBottom: "12px" }}>
                <CampusGraph3D
                  nodes={nodes}
                  edges={edges}
                  highlightedPath={routeResult?.path || []}
                  selectedNodeId={selectedNode?.id}
                  onSelectNode={setSelectedNode}
                  startNodeId={origin}
                  destNodeId={destination}
                />
              </div>
            )}

            {/* 2D SVG Schematic Canvas is ALWAYS preserved in the DOM for Selenium WebDriver automated tests */}
            <div style={{ display: engineMode === "2d" ? "block" : "none" }}>
              <CampusGraph
                nodes={nodes}
                edges={edges}
                highlightedPath={routeResult?.path || []}
                selectedNodeId={selectedNode?.id}
                onSelectNode={setSelectedNode}
                startNodeId={origin}
                destNodeId={destination}
              />
            </div>
          </div>
        </div>
      </div>
    </AppShell>
  );
}
