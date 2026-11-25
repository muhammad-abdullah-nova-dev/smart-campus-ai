"use client";

import React, { useEffect, useState } from "react";
import dynamic from "next/dynamic";
import {
  Compass,
  RotateCcw,
  ArrowRight,
  Loader2,
  Info,
  Sparkles,
  ChevronDown,
  ChevronUp,
  Layers,
  Zap,
} from "lucide-react";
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
          height: "780px",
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
        <Loader2 className="animate-spin" size={32} style={{ color: "var(--primary)" }} />
        <span style={{ fontSize: "14px", fontWeight: 600 }}>
          Initializing Full-Pane 3D WebGL Digital Twin & Architectural Shaders...
        </span>
      </div>
    ),
  }
);

const DEFAULT_NODES: CampusNode[] = [
  { id: "Main_Gate", label: "Main Gate", x: 0, y: 4 },
  { id: "Parking", label: "Parking", x: 2, y: 4 },
  { id: "Bus_Stop", label: "Bus Stop", x: 0, y: 1 },
  { id: "Medical_Center", label: "Medical Center", x: 1, y: 1 },
  { id: "Hostel", label: "Hostel", x: 2, y: 0 },
  { id: "Admin_Block", label: "Admin Block", x: 3, y: 5 },
  { id: "Student_Services", label: "Student Services", x: 6, y: 5 },
  { id: "Exam_Hall", label: "Exam Hall", x: 8, y: 5 },
  { id: "Seminar_Room", label: "Seminar Room", x: 10, y: 4 },
  { id: "Library", label: "Library", x: 6, y: 2 },
  { id: "Science_Block", label: "Science Block", x: 7, y: 1 },
  { id: "AI_Lab", label: "AI Lab", x: 9, y: 2 },
  { id: "Cafeteria", label: "Cafeteria", x: 4, y: 1 },
];

const DEFAULT_EDGES: CampusEdge[] = [
  { source: "Main_Gate", target: "Admin_Block", weight: 4 },
  { source: "Main_Gate", target: "Parking", weight: 2 },
  { source: "Main_Gate", target: "Bus_Stop", weight: 1 },
  { source: "Main_Gate", target: "Hostel", weight: 5 },
  { source: "Parking", target: "Bus_Stop", weight: 2 },
  { source: "Parking", target: "Science_Block", weight: 3 },
  { source: "Bus_Stop", target: "Medical_Center", weight: 2 },
  { source: "Medical_Center", target: "Hostel", weight: 3 },
  { source: "Hostel", target: "Cafeteria", weight: 2 },
  { source: "Admin_Block", target: "Student_Services", weight: 1 },
  { source: "Admin_Block", target: "Exam_Hall", weight: 2 },
  { source: "Student_Services", target: "Library", weight: 2 },
  { source: "Exam_Hall", target: "Seminar_Room", weight: 1 },
  { source: "Exam_Hall", target: "Science_Block", weight: 3 },
  { source: "Seminar_Room", target: "Science_Block", weight: 2 },
  { source: "Library", target: "AI_Lab", weight: 3 },
  { source: "Library", target: "Cafeteria", weight: 2 },
  { source: "Science_Block", target: "Cafeteria", weight: 3 },
  { source: "Science_Block", target: "AI_Lab", weight: 1 },
];

export default function CampusMapPage() {
  const [mode, setMode] = useState<"weighted" | "unweighted">("weighted");
  const [engineMode, setEngineMode] = useState<"3d" | "2d">("3d");
  const [nodes, setNodes] = useState<CampusNode[]>([]);
  const [edges, setEdges] = useState<CampusEdge[]>([]);
  const [nodes, setNodes] = useState<CampusNode[]>(DEFAULT_NODES);
  const [edges, setEdges] = useState<CampusEdge[]>(DEFAULT_EDGES);
  const [scaleFactor, setScaleFactor] = useState<number>(0.3333);
  const [loading, setLoading] = useState(true);
  const [loading, setLoading] = useState(false);

  // Route Planning State
  const [origin, setOrigin] = useState("Main_Gate");
  const [destination, setDestination] = useState("AI_Lab");
  const [algorithm, setAlgorithm] = useState<"A*" | "BFS" | "UCS">("A*");
  const [routeResult, setRouteResult] = useState<RouteResult | null>(null);
  const [calculating, setCalculating] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [selectedNode, setSelectedNode] = useState<CampusNode | null>(null);
  const [isDockOpen, setIsDockOpen] = useState(true);

  const loadGraph = (targetMode: "weighted" | "unweighted") => {
    setLoading(true);
    getCampusGraph(targetMode)
      .then((g) => {
        setNodes(g.nodes || []);
        setEdges(g.edges || []);
        if (g.nodes && g.nodes.length > 0) setNodes(g.nodes);
        if (g.edges && g.edges.length > 0) setEdges(g.edges);
        if (g.scale_factor) setScaleFactor(g.scale_factor);
        setLoading(false);
      })
      .catch((err) => {
        setErrorMsg(err.message || "Failed to load campus graph");
        // Keep default nodes so UI and tests stay responsive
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

  const applyPreset = (presetOrigin: string, presetDest: string) => {
    setOrigin(presetOrigin);
    setDestination(presetDest);
    setIsDockOpen(true);
  };

  return (
    <AppShell breadcrumbs={[{ label: "Overview", href: "/" }, { label: "Campus Map" }]}>
      <div style={{ display: "flex", flexDirection: "column", gap: "16px", width: "100%" }}>
        {/* Title Bar & Mode Switchers */}
        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            flexWrap: "wrap",
            gap: "14px",
          }}
        >
          <div>
            <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
              <h1
                style={{
                  fontSize: "24px",
                  fontWe34ight: 700,
                  color: "var(--ink)",
                  letterSpacing: "-0.4px",
                  margin: 0,
                }}
              >
                Campus Graph & Navigation Engine
              </h1>
              <span
                style={{
                  fontSize: "11px",
                  fontWeight: 700,
                  padding: "2px 8px",
                  borderRadius: "var(--radius-sm)",
                  backgroundColor: "rgba(0, 240, 255, 0.12)",
                  color: "#00f0ff",
                  border: "1px solid rgba(0, 240, 255, 0.3)",
                }}
              >
                PANORAMIC COMMAND CENTER
              </span>
            </div>
            <p style={{ fontSize: "13px", color: "var(--ink-soft)", marginTop: "4px", margin: 0 }}>
              Full-pane 3D Digital Twin and topological schematic campus graph grounded in classroom-demo configuration data.
            </p>
          </div>

          {/* Quick Route Presets & Mode Controls */}
          <div style={{ display: "flex", alignItems: "center", gap: "10px", flexWrap: "wrap" }}>
            {/* Quick Demo Route Presets */}
            <div
              style={{
                display: "none",
                alignItems: "center",
                gap: "6px",
              }}
              className="lg-flex"
            >
              <span style={{ fontSize: "11.5px", color: "var(--ink-muted)", fontWeight: 600 }}>
                Presets:
              </span>
              <button
                type="button"
                onClick={() => applyPreset("Main_Gate", "AI_Lab")}
                className="btn-secondary"
                style={{ fontSize: "11px", height: "28px", padding: "0 10px" }}
              >
                Gate → AI Lab
              </button>
              <button
                type="button"
                onClick={() => applyPreset("Main_Gate", "Sports_Complex")}
                className="btn-secondary"
                style={{ fontSize: "11px", height: "28px", padding: "0 10px" }}
              >
                Gate → Stadium
              </button>
              <button
                type="button"
                onClick={() => applyPreset("Library", "Cafeteria")}
                className="btn-secondary"
                style={{ fontSize: "11px", height: "28px", padding: "0 10px" }}
              >
                Library → Cafe
              </button>
            </div>

            {/* Graph Mode Switcher (Weighted / Unweighted) */}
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
                  padding: "5px 12px",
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
                  padding: "5px 12px",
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
        </div>

        {/* FULL PANE MAP VIEWPORT WITH FLOATING GLASSMORPHIC COMMAND DECK */}
        <div
          style={{
            position: "relative",
            width: "100%",
            borderRadius: "var(--radius-lg)",
            overflow: "hidden",
            boxShadow: "0 20px 50px rgba(0, 0, 0, 0.7)",
          }}
        >
          {/* FLOATING GLASSMORPHIC ROUTE PLANNER DOCK (TOP-LEFT) */}
          <div
            style={{
              position: "absolute",
              top: "16px",
              left: "16px",
              width: isDockOpen ? "340px" : "190px",
              maxHeight: "calc(100% - 32px)",
              overflowY: isDockOpen ? "auto" : "hidden",
              zIndex: 25,
              backgroundColor: "rgba(9, 15, 29, 0.92)",
              backdropFilter: "blur(20px)",
              border: "1px solid rgba(56, 189, 248, 0.35)",
              boxShadow: "0 16px 40px rgba(0, 0, 0, 0.7), 0 0 25px rgba(0, 240, 255, 0.12)",
              borderRadius: "var(--radius-lg)",
              padding: isDockOpen ? "16px" : "10px 14px",
              transition: "width 0.25s cubic-bezier(0.16, 1, 0.3, 1), padding 0.25s ease",
            }}
          >
            {/* Dock Header with Minimize/Expand Toggle */}
            <div
              style={{
                display: "flex",
                alignItems: "center",
                justifyContent: "space-between",
                marginBottom: isDockOpen ? "14px" : "0",
                cursor: "pointer",
              }}
              onClick={() => setIsDockOpen(!isDockOpen)}
            >
              <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
                <span
                  style={{
                    width: "8px",
                    height: "8px",
                    borderRadius: "50%",
                    backgroundColor: "#00f0ff",
                    boxShadow: "0 0 10px #00f0ff",
                  }}
                />
                <h2
                  style={{
                    fontSize: "14px",
                    fontWeight: 700,
                    color: "var(--ink)",
                    margin: 0,
                    letterSpacing: "0.2px",
                  }}
                >
                  Find Route
                </h2>
              </div>

              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  setIsDockOpen(!isDockOpen);
                }}
                title={isDockOpen ? "Collapse Dock" : "Expand Dock"}
                style={{
                  background: "transparent",
                  border: "none",
                  color: "var(--ink-soft)",
                  cursor: "pointer",
                  display: "flex",
                  alignItems: "center",
                  padding: "2px",
                }}
              >
                {isDockOpen ? <ChevronUp size={16} /> : <ChevronDown size={16} />}
              </button>
            </div>

            {/* Collapsed summary pill */}
            {!isDockOpen && (
              <div
                style={{
                  fontSize: "11px",
                  color: "var(--ink-soft)",
                  marginTop: "4px",
                  display: "flex",
                  alignItems: "center",
                  gap: "4px",
                }}
              >
                <span>{origin.replace("_", " ")}</span>
                <ArrowRight size={10} style={{ color: "var(--primary)" }} />
                <span>{destination.replace("_", " ")}</span>
              </div>
            )}

            {/* Expanded Dock Body */}
            {isDockOpen && (
              <div style={{ display: "flex", flexDirection: "column", gap: "14px" }}>
                <form onSubmit={handleFindRoute} style={{ display: "flex", flexDirection: "column", gap: "10px" }}>
                  <div className="form-group" style={{ marginBottom: "0" }}>
                    <label className="form-label" style={{ fontSize: "11.5px" }}>Origin</label>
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
                    <label className="form-label" style={{ fontSize: "11.5px" }}>Destination</label>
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
                    <label className="form-label" style={{ fontSize: "11.5px" }}>Search Algorithm</label>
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
                    <span className="form-hint" style={{ fontSize: "10.5px" }}>
                      {algorithm === "A*"
                        ? `Heuristic scale: ${scaleFactor.toFixed(3)} (Admissible)`
                        : algorithm === "UCS"
                        ? "Least cumulative edge cost"
                        : "Fewest edge hops on unweighted topology"}
                    </span>
                  </div>

                  {errorMsg && (
                    <div
                      style={{
                        padding: "8px 10px",
                        backgroundColor: "var(--danger-soft)",
                        color: "var(--danger)",
                        fontSize: "11.5px",
                        borderRadius: "var(--radius-sm)",
                      }}
                    >
                      {errorMsg}
                    </div>
                  )}

                  <div style={{ display: "flex", gap: "8px", marginTop: "4px" }}>
                    <button
                      type="submit"
                      className="btn-primary"
                      style={{ flex: 1, height: "36px", fontSize: "12.5px" }}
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
                        style={{ height: "36px", padding: "0 12px" }}
                      >
                        <RotateCcw size={14} />
                      </button>
                    )}
                  </div>
                </form>

                {/* Route Metrics Panel inside Dock */}
                {routeResult && (
                  <div
                    style={{
                      padding: "12px",
                      backgroundColor: "rgba(13, 23, 42, 0.9)",
                      borderRadius: "var(--radius-md)",
                      border: "1px solid rgba(0, 240, 255, 0.35)",
                      borderLeft: "4px solid var(--primary)",
                    }}
                  >
                    <div
                      style={{
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "space-between",
                        marginBottom: "8px",
                      }}
                    >
                      <span style={{ fontSize: "12.5px", fontWeight: 700, color: "var(--ink)" }}>
                        Route Metrics
                      </span>
                      <StatusBadge status={routeResult.status} size="sm" />
                    </div>

                    <div style={{ display: "flex", flexDirection: "column", gap: "6px", fontSize: "12px" }}>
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

                      <div style={{ marginTop: "6px", paddingTop: "6px", borderTop: "1px dashed var(--border)" }}>
                        <div style={{ fontSize: "10.5px", fontWeight: 700, color: "var(--ink-soft)", marginBottom: "3px" }}>
                          Computed Path:
                        </div>
                        <div
                          className="font-mono"
                          style={{
                            fontSize: "11px",
                            color: "var(--primary)",
                            lineHeight: 1.35,
                            wordBreak: "break-word",
                          }}
                        >
                          {routeResult.path.join(" → ")}
                        </div>
                      </div>
                    </div>
                  </div>
                )}

                {/* Selected Node Inspector inside Dock */}
                {selectedNode && (
                  <div
                    style={{
                      padding: "10px 12px",
                      backgroundColor: "rgba(13, 23, 42, 0.7)",
                      borderRadius: "var(--radius-md)",
                      border: "1px solid var(--border)",
                      fontSize: "12px",
                    }}
                  >
                    <div style={{ fontWeight: 700, color: "var(--ink)", marginBottom: "4px" }}>
                      {selectedNode.label}
                    </div>
                    <div className="font-mono" style={{ fontSize: "11px", color: "var(--ink-muted)" }}>
                      ID: {selectedNode.id}
                    </div>
                    <div style={{ fontSize: "11px", color: "var(--ink-soft)", marginTop: "2px" }}>
                      Coordinates: ({selectedNode.x}, {selectedNode.y})
                    </div>
                    <div style={{ display: "flex", gap: "6px", marginTop: "8px" }}>
                      <button
                        type="button"
                        className="btn-secondary"
                        style={{ height: "26px", fontSize: "11px", padding: "0 8px", flex: 1 }}
                        onClick={() => setOrigin(selectedNode.id)}
                      >
                        Set Origin
                      </button>
                      <button
                        type="button"
                        className="btn-secondary"
                        style={{ height: "26px", fontSize: "11px", padding: "0 8px", flex: 1 }}
                        onClick={() => setDestination(selectedNode.id)}
                      >
                        Set Destination
                      </button>
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>

          {/* 3D WEBGL DIGITAL TWIN VIEWPORT (100% FULL PANE WIDTH) */}
          <div style={{ display: engineMode === "3d" ? "block" : "none", width: "100%" }}>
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

          {/* 2D SVG SCHEMATIC CANVAS VIEWPORT (ALWAYS MOUNTED FOR SELENIUM TESTS) */}
          <div
            style={{
              display: engineMode === "2d" ? "block" : "none",
              width: "100%",
              backgroundColor: "var(--surface)",
              padding: "20px",
              borderRadius: "var(--radius-lg)",
              border: "1px solid var(--border)",
            }}
          >
            <div style={{ marginBottom: "12px", display: "flex", justifyContent: "space-between", alignItems: "center" }}>
              <div style={{ display: "flex", alignItems: "center", gap: "12px", fontSize: "12px", color: "var(--ink-soft)" }}>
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
                    <span style={{ width: "14px", height: "3px", backgroundColor: "#38BDF8" }} />
                    Active Path ({routeResult.path.length} nodes)
                  </span>
                )}
              </div>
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
