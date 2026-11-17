"use client";

import React, { useEffect, useState } from "react";
import { Compass, RotateCcw, ArrowRight, Loader2, Info } from "lucide-react";
import { AppShell } from "@/components/AppShell";
import { CampusGraph } from "@/components/CampusGraph";
import { StatusBadge } from "@/components/StatusBadge";
import { getCampusGraph, calculateRoute } from "@/lib/api";
import { CampusNode, CampusEdge, RouteResult } from "@/lib/types";

export default function CampusMapPage() {
  const [mode, setMode] = useState<"weighted" | "unweighted">("weighted");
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
              Interactive schematic campus graph grounded in classroom-demo configuration data.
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
                  padding: "4px 12px",
                  fontSize: "12px",
                  fontWeight: 600,
                  borderRadius: "6px",
                  backgroundColor: mode === "weighted" ? "var(--surface)" : "transparent",
                  color: mode === "weighted" ? "var(--ink)" : "var(--ink-soft)",
                  boxShadow: mode === "weighted" ? "var(--shadow-sm)" : "none",
                }}
              >
                Weighted Graph (19 edges)
              </button>
              <button
                type="button"
                onClick={() => {
                  setMode("unweighted");
                  setAlgorithm("BFS");
                }}
                style={{
                  padding: "4px 12px",
                  fontSize: "12px",
                  fontWeight: 600,
                  borderRadius: "6px",
                  backgroundColor: mode === "unweighted" ? "var(--surface)" : "transparent",
                  color: mode === "unweighted" ? "var(--ink)" : "var(--ink-soft)",
                  boxShadow: mode === "unweighted" ? "var(--shadow-sm)" : "none",
                }}
              >
                Unweighted Graph (Min-Hop)
              </button>
            </div>
          </div>
        </div>

        {/* Main Grid: Left Route Planner, Right Interactive SVG Graph */}
        <div style={{ display: "grid", gridTemplateColumns: "320px 1fr", gap: "20px", alignItems: "start" }}>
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

          {/* Right Column: Campus SVG Canvas */}
          <div className="surface-panel" style={{ padding: "16px" }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "12px" }}>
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

              <span style={{ fontSize: "11px", color: "var(--ink-muted)" }}>
                Click any building to select or set endpoints
              </span>
            </div>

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
    </AppShell>
  );
}
