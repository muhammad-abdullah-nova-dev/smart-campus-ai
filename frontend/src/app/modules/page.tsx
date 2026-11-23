"use client";

import React, { useEffect, useState } from "react";
import dynamic from "next/dynamic";
import {
  Clock,
  ShieldCheck,
  Calendar,
  Compass,
  Play,
  Loader2,
  CheckCircle2,
  AlertCircle,
  HelpCircle,
  Sparkles,
} from "lucide-react";
import { AppShell } from "@/components/AppShell";
import { getAIModulesMetadata, runCSPDemo } from "@/lib/api";
import { AIModulesMetadata } from "@/lib/types";

// Dynamically import 3D AI visualizers (SSR disabled to ensure client-side WebGL stability)
const NeuralNetwork3D = dynamic(
  () => import("@/components/NeuralNetwork3D").then((m) => m.NeuralNetwork3D),
  {
    ssr: false,
    loading: () => (
      <div
        style={{
          height: "440px",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          backgroundColor: "#070d18",
          borderRadius: "var(--radius-lg)",
          color: "var(--ink-muted)",
          border: "1px solid var(--border)",
        }}
      >
        <Loader2 size={24} className="animate-spin" style={{ marginRight: "10px", color: "var(--primary)" }} />
        Loading 3D Synaptic Mesh Architecture...
      </div>
    ),
  }
);

const LogicGate3D = dynamic(
  () => import("@/components/LogicGate3D").then((m) => m.LogicGate3D),
  {
    ssr: false,
    loading: () => (
      <div
        style={{
          height: "420px",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          backgroundColor: "#070d18",
          borderRadius: "var(--radius-lg)",
          color: "var(--ink-muted)",
          border: "1px solid var(--border)",
        }}
      >
        <Loader2 size={24} className="animate-spin" style={{ marginRight: "10px", color: "var(--primary)" }} />
        Loading 3D Holographic Logic Security Vault...
      </div>
    ),
  }
);

const CSPHypercube3D = dynamic(
  () => import("@/components/CSPHypercube3D").then((m) => m.CSPHypercube3D),
  {
    ssr: false,
    loading: () => (
      <div
        style={{
          height: "440px",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          backgroundColor: "#070d18",
          borderRadius: "var(--radius-lg)",
          color: "var(--ink-muted)",
          border: "1px solid var(--border)",
        }}
      >
        <Loader2 size={24} className="animate-spin" style={{ marginRight: "10px", color: "var(--primary)" }} />
        Loading 3D Timetable CSP Hypercube...
      </div>
    ),
  }
);

export default function AIModulesPage() {
  const [data, setData] = useState<AIModulesMetadata | null>(null);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<"priority" | "logic" | "csp" | "search">("priority");

  // CSP Demo Interactive State
  const [cspFixture, setCspFixture] = useState<"satisfiable" | "unsatisfiable">("satisfiable");
  const [cspRunning, setCspRunning] = useState(false);
  const [cspResult, setCspResult] = useState<any>(null);

  useEffect(() => {
    let active = true;
    getAIModulesMetadata()
      .then((m) => {
        if (active) {
          setData(m);
          setLoading(false);
        }
      })
      .catch(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, []);

  const handleRunCsp = async () => {
    setCspRunning(true);
    try {
      const res = await runCSPDemo(cspFixture);
      setCspResult(res);
      setCspRunning(false);
    } catch {
      setCspRunning(false);
    }
  };

  return (
    <AppShell breadcrumbs={[{ label: "Overview", href: "/" }, { label: "AI Modules" }]}>
      <div style={{ display: "flex", flexDirection: "column", gap: "24px" }}>
        {/* Title */}
        <div>
          <h1 style={{ fontSize: "24px", fontWeight: 700, color: "var(--ink)", letterSpacing: "-0.4px" }}>
            AI Subsystems & Algorithmic Introspection
          </h1>
          <p style={{ fontSize: "13.5px", color: "var(--ink-soft)", marginTop: "4px" }}>
            Inspect model parameters, logic rule inventories, CSP heuristics, and search policies directly from backend engine telemetry.
          </p>
        </div>

        {/* Tab Navigation */}
        <div
          style={{
            display: "flex",
            gap: "8px",
            borderBottom: "1px solid var(--border)",
            paddingBottom: "8px",
          }}
        >
          {[
            { id: "priority", label: "Priority Models (ANN)", icon: Clock },
            { id: "logic", label: "Knowledge Base (Logic)", icon: ShieldCheck },
            { id: "csp", label: "CSP Scheduler (Constraint Satisfaction)", icon: Calendar },
            { id: "search", label: "Campus Navigation (Search)", icon: Compass },
          ].map((tab) => {
            const Icon = tab.icon;
            const isActive = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id as any)}
                style={{
                  display: "inline-flex",
                  alignItems: "center",
                  gap: "8px",
                  padding: "8px 16px",
                  borderRadius: "var(--radius-md)",
                  fontSize: "13px",
                  fontWeight: 600,
                  backgroundColor: isActive ? "var(--primary-soft)" : "transparent",
                  color: isActive ? "var(--primary)" : "var(--ink-soft)",
                  border: isActive ? "1px solid var(--primary-border)" : "1px solid transparent",
                  cursor: "pointer",
                }}
              >
                <Icon size={15} />
                <span>{tab.label}</span>
              </button>
            );
          })}
        </div>

        {loading ? (
          <div className="surface-panel" style={{ padding: "48px", textAlign: "center", color: "var(--ink-muted)" }}>
            Loading AI modules telemetry from backend engine...
          </div>
        ) : !data ? (
          <div className="surface-panel" style={{ padding: "48px", textAlign: "center", color: "var(--danger)" }}>
            Failed to connect to backend engine. Please check FastAPI server status.
          </div>
        ) : (
          <div>
            {/* Tab 1: Priority Models */}
            {activeTab === "priority" && (
              <div style={{ display: "flex", flexDirection: "column", gap: "20px" }}>
                {/* 3D Neural Network Synapse Architecture */}
                <div className="surface-panel" style={{ padding: "16px" }}>
                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "14px" }}>
                    <div>
                      <h2 style={{ fontSize: "16px", fontWeight: 700, color: "var(--ink)" }}>
                        3D Neural Network Synapse Architecture
                      </h2>
                      <p style={{ fontSize: "12.5px", color: "var(--ink-soft)" }}>
                        Interactive 3D visualization of the MLP (7-4-3-4) feedforward network with real-time synaptic pulse propagation.
                      </p>
                    </div>
                  </div>
                  <NeuralNetwork3D />
                </div>

                <div className="surface-panel">
                  <h2 style={{ fontSize: "16px", fontWeight: 700, color: "var(--ink)", marginBottom: "4px" }}>
                    Machine Learning Priority Classifiers
                  </h2>
                  <p style={{ fontSize: "13px", color: "var(--ink-soft)", marginBottom: "16px" }}>
                    {data.priority.synthetic_notice}
                  </p>

                  <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "20px" }}>
                    {/* Perceptron */}
                    <div style={{ padding: "16px", backgroundColor: "var(--canvas)", borderRadius: "var(--radius-md)", border: "1px solid var(--border)" }}>
                      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "8px" }}>
                        <span style={{ fontSize: "14px", fontWeight: 700, color: "var(--ink)" }}>
                          {data.priority.baseline.name}
                        </span>
                        <span style={{ fontSize: "11px", fontWeight: 600, color: "var(--success)", padding: "2px 8px", backgroundColor: "var(--success-soft)", borderRadius: "4px" }}>
                          Active & Trained
                        </span>
                      </div>
                      <p style={{ fontSize: "12px", color: "var(--ink-soft)", marginBottom: "12px" }}>
                        Linear threshold unit for binary triage (urgent vs. not_urgent).
                      </p>

                      <div style={{ fontSize: "12px", display: "flex", flexDirection: "column", gap: "6px" }}>
                        <div style={{ display: "flex", justifyContent: "space-between" }}>
                          <span>Accuracy:</span>
                          <strong className="font-mono">{((data.priority.baseline.metrics.accuracy || 0) * 100).toFixed(1)}%</strong>
                        </div>
                        <div style={{ display: "flex", justifyContent: "space-between" }}>
                          <span>Precision:</span>
                          <strong className="font-mono">{((data.priority.baseline.metrics.precision || 0) * 100).toFixed(1)}%</strong>
                        </div>
                        <div style={{ display: "flex", justifyContent: "space-between" }}>
                          <span>Recall:</span>
                          <strong className="font-mono">{((data.priority.baseline.metrics.recall || 0) * 100).toFixed(1)}%</strong>
                        </div>
                        <div style={{ display: "flex", justifyContent: "space-between" }}>
                          <span>F1-Score:</span>
                          <strong className="font-mono">{((data.priority.baseline.metrics.f1_score || 0) * 100).toFixed(1)}%</strong>
                        </div>
                      </div>
                    </div>

                    {/* MLP */}
                    <div style={{ padding: "16px", backgroundColor: "var(--canvas)", borderRadius: "var(--radius-md)", border: "1px solid var(--border)" }}>
                      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "8px" }}>
                        <span style={{ fontSize: "14px", fontWeight: 700, color: "var(--ink)" }}>
                          {data.priority.operational.name}
                        </span>
                        <span style={{ fontSize: "11px", fontWeight: 600, color: "var(--success)", padding: "2px 8px", backgroundColor: "var(--success-soft)", borderRadius: "4px" }}>
                          Active & Trained
                        </span>
                      </div>
                      <p style={{ fontSize: "12px", color: "var(--ink-soft)", marginBottom: "12px" }}>
                        Feedforward network with hidden layers (4, 3) classifying 4 canonical priority tiers.
                      </p>

                      <div style={{ fontSize: "12px", display: "flex", flexDirection: "column", gap: "6px" }}>
                        <div style={{ display: "flex", justifyContent: "space-between" }}>
                          <span>Architecture:</span>
                          <strong className="font-mono">Input(7) → Layer1(4) → Layer2(3) → Softmax(4)</strong>
                        </div>
                        <div style={{ display: "flex", justifyContent: "space-between" }}>
                          <span>Accuracy:</span>
                          <strong className="font-mono">{((data.priority.operational.metrics.accuracy || 0) * 100).toFixed(1)}%</strong>
                        </div>
                        <div style={{ display: "flex", justifyContent: "space-between" }}>
                          <span>Macro F1:</span>
                          <strong className="font-mono">{((data.priority.operational.metrics.macro_f1 || 0) * 100).toFixed(1)}%</strong>
                        </div>
                      </div>
                    </div>
                  </div>

                  <div style={{ marginTop: "20px" }}>
                    <div style={{ fontSize: "12.5px", fontWeight: 700, color: "var(--ink)", marginBottom: "6px" }}>
                      Feature Vector Ordering (7 inputs):
                    </div>
                    <div style={{ display: "flex", gap: "6px", flexWrap: "wrap" }}>
                      {data.priority.feature_order.map((f, i) => (
                        <span
                          key={f}
                          className="font-mono"
                          style={{
                            fontSize: "11.5px",
                            padding: "4px 8px",
                            backgroundColor: "var(--surface-muted)",
                            borderRadius: "4px",
                            border: "1px solid var(--border)",
                            color: "var(--ink)",
                          }}
                        >
                          x[{i}] = {f}
                        </span>
                      ))}
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* Tab 2: Logic Engine */}
            {activeTab === "logic" && (
              <div style={{ display: "flex", flexDirection: "column", gap: "20px" }}>
                {/* 3D Symbolic Logic Vault */}
                <div className="surface-panel" style={{ padding: "16px" }}>
                  <div style={{ marginBottom: "14px" }}>
                    <h2 style={{ fontSize: "16px", fontWeight: 700, color: "var(--ink)" }}>
                      3D Holographic Logic Security Vault
                    </h2>
                    <p style={{ fontSize: "12.5px", color: "var(--ink-soft)" }}>
                      Visual representation of First-Order Logic (FOL) Horn-clause policy resolution and laser token evaluation.
                    </p>
                  </div>
                  <LogicGate3D />
                </div>

                <div className="surface-panel">
                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "14px" }}>
                    <div>
                      <h2 style={{ fontSize: "16px", fontWeight: 700, color: "var(--ink)" }}>
                        First-Order Logic Policy Rules
                      </h2>
                      <p style={{ fontSize: "12.5px", color: "var(--ink-soft)" }}>
                        Symbolic entailment and prerequisite checking. Fail-closed default: if no allowing rule matches, access is DENIED.
                      </p>
                    </div>
                    <span style={{ fontSize: "12px", fontWeight: 600, color: "var(--primary)" }}>
                      {data.logic.rules.length} Configured Rules
                    </span>
                  </div>

                  <div className="data-table-container">
                    <table className="data-table">
                      <thead>
                        <tr>
                          <th>Rule ID</th>
                          <th>Role</th>
                          <th>Action</th>
                          <th>Resource</th>
                          <th>Effect</th>
                          <th>Policy Reason</th>
                        </tr>
                      </thead>
                      <tbody>
                        {data.logic.rules.map((r) => (
                          <tr key={r.id}>
                            <td className="font-mono" style={{ fontWeight: 600, color: "var(--primary)" }}>
                              {r.id}
                            </td>
                            <td>{r.role || "Any"}</td>
                            <td>{r.action || "Any"}</td>
                            <td>{r.resource_type || "Any"}</td>
                            <td>
                              <span
                                style={{
                                  fontSize: "11px",
                                  fontWeight: 700,
                                  color: r.effect === "allow" ? "var(--success)" : "var(--danger)",
                                  textTransform: "uppercase",
                                }}
                              >
                                {r.effect}
                              </span>
                            </td>
                            <td style={{ fontSize: "12.5px", color: "var(--ink-soft)" }}>
                              {r.reason}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              </div>
            )}

            {/* Tab 3: CSP Scheduler */}
            {activeTab === "csp" && (
              <div style={{ display: "flex", flexDirection: "column", gap: "20px" }}>
                {/* 3D Timetable CSP Hypercube */}
                <div className="surface-panel" style={{ padding: "16px" }}>
                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "14px", flexWrap: "wrap", gap: "10px" }}>
                    <div>
                      <h2 style={{ fontSize: "16px", fontWeight: 700, color: "var(--ink)" }}>
                        3D Multi-Variable CSP Timetable Hypercube
                      </h2>
                      <p style={{ fontSize: "12.5px", color: "var(--ink-soft)" }}>
                        Spatial coordinate matrix (Variables × Slots × Rooms) with dynamic tension cords resolving conflict constraints.
                      </p>
                    </div>
                  </div>
                  <CSPHypercube3D
                    assignments={cspResult?.assignments}
                    status={cspResult?.status}
                    running={cspRunning}
                    onRunDemo={handleRunCsp}
                  />
                </div>

                <div className="surface-panel">
                  <h2 style={{ fontSize: "16px", fontWeight: 700, color: "var(--ink)", marginBottom: "4px" }}>
                    Constraint Satisfaction Problem (CSP) Solver
                  </h2>
                  <p style={{ fontSize: "12.5px", color: "var(--ink-soft)", marginBottom: "16px" }}>
                    Backtracking search augmented with MRV (variable ordering), Degree tie-break, LCV (value ordering), and Forward Checking with domain restoration.
                  </p>

                  <div style={{ display: "flex", gap: "8px", flexWrap: "wrap", marginBottom: "16px" }}>
                    {data.csp.heuristics.map((h) => (
                      <span
                        key={h}
                        style={{
                          fontSize: "12px",
                          fontWeight: 600,
                          padding: "6px 12px",
                          backgroundColor: "var(--primary-soft)",
                          color: "var(--primary)",
                          border: "1px solid var(--primary-border)",
                          borderRadius: "var(--radius-md)",
                        }}
                      >
                        {h}
                      </span>
                    ))}
                  </div>

                  {/* Interactive CSP Demo Runner */}
                  <div
                    style={{
                      padding: "18px",
                      backgroundColor: "var(--canvas)",
                      border: "1px solid var(--border)",
                      borderRadius: "var(--radius-lg)",
                    }}
                  >
                    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "12px", flexWrap: "wrap", gap: "10px" }}>
                      <div>
                        <h3 style={{ fontSize: "14px", fontWeight: 700, color: "var(--ink)" }}>
                          Run Multi-Variable Activity Scheduling Demo (G1-G6)
                        </h3>
                        <p style={{ fontSize: "12px", color: "var(--ink-soft)" }}>
                          Tests 6 activity variables against capacity and time conflict constraints.
                        </p>
                      </div>

                      <div style={{ display: "flex", alignItems: "center", gap: "10px" }}>
                        <select
                          className="form-control"
                          value={cspFixture}
                          onChange={(e) => setCspFixture(e.target.value as any)}
                          style={{ height: "34px", fontSize: "12.5px" }}
                        >
                          <option value="satisfiable">Satisfiable Fixture (Valid schedule exists)</option>
                          <option value="unsatisfiable">Unsatisfiable Fixture (Proof of No Solution)</option>
                        </select>

                        <button
                          type="button"
                          className="btn-primary"
                          onClick={handleRunCsp}
                          disabled={cspRunning}
                          style={{ height: "34px" }}
                        >
                          {cspRunning ? <Loader2 size={14} className="animate-spin" /> : <Play size={14} />}
                          <span>Run Solver</span>
                        </button>
                      </div>
                    </div>

                    {cspResult && (
                      <div
                        style={{
                          marginTop: "14px",
                          padding: "14px",
                          backgroundColor: "var(--surface)",
                          borderRadius: "var(--radius-md)",
                          border: "1px solid var(--border)",
                        }}
                      >
                        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "8px" }}>
                          <span style={{ fontSize: "13px", fontWeight: 700, color: "var(--ink)" }}>
                            Solver Result: {cspResult.status}
                          </span>
                          <span style={{ fontSize: "12px", color: "var(--ink-muted)" }}>
                            Backtracks: {cspResult.search_stats?.backtracks ?? 0}
                          </span>
                        </div>
                        <p style={{ fontSize: "12.5px", color: "var(--ink-soft)", marginBottom: "10px" }}>
                          {cspResult.explanation}
                        </p>

                        {cspResult.assignments && cspResult.assignments.length > 0 && (
                          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(200px, 1fr))", gap: "8px" }}>
                            {cspResult.assignments.map((a: any, idx: number) => (
                              <div
                                key={idx}
                                className="font-mono"
                                style={{
                                  fontSize: "11.5px",
                                  padding: "6px 10px",
                                  backgroundColor: "var(--success-soft)",
                                  border: "1px solid var(--success-border)",
                                  borderRadius: "4px",
                                }}
                              >
                                <strong>{a.variable}</strong> → {a.resource} @ {a.slot}
                              </div>
                            ))}
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                </div>
              </div>
            )}

            {/* Tab 4: Search Engine */}
            {activeTab === "search" && (
              <div style={{ display: "flex", flexDirection: "column", gap: "20px" }}>
                <div className="surface-panel">
                  <h2 style={{ fontSize: "16px", fontWeight: 700, color: "var(--ink)", marginBottom: "4px" }}>
                    Search and Navigation Subsystem
                  </h2>
                  <p style={{ fontSize: "12.5px", color: "var(--ink-soft)", marginBottom: "16px" }}>
                    Graph traversal algorithms supporting both topological minimum hops and metric least-cost routing.
                  </p>

                  <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr", gap: "16px" }}>
                    <div style={{ padding: "16px", backgroundColor: "var(--canvas)", borderRadius: "var(--radius-md)", border: "1px solid var(--border)" }}>
                      <div style={{ fontWeight: 700, fontSize: "14px", color: "var(--ink)", marginBottom: "4px" }}>
                        Breadth-First Search (BFS)
                      </div>
                      <p style={{ fontSize: "12px", color: "var(--ink-soft)", lineHeight: 1.5 }}>
                        Guarantees shortest path by number of hops on unweighted campus networks. Uses FIFO queue frontier.
                      </p>
                    </div>

                    <div style={{ padding: "16px", backgroundColor: "var(--canvas)", borderRadius: "var(--radius-md)", border: "1px solid var(--border)" }}>
                      <div style={{ fontWeight: 700, fontSize: "14px", color: "var(--ink)", marginBottom: "4px" }}>
                        Uniform Cost Search (UCS)
                      </div>
                      <p style={{ fontSize: "12px", color: "var(--ink-soft)", lineHeight: 1.5 }}>
                        Dijkstra variant expanding lowest cumulative path cost g(n). Guarantees optimal route on weighted graphs without heuristics.
                      </p>
                    </div>

                    <div style={{ padding: "16px", backgroundColor: "var(--canvas)", borderRadius: "var(--radius-md)", border: "1px solid var(--border)" }}>
                      <div style={{ fontWeight: 700, fontSize: "14px", color: "var(--ink)", marginBottom: "4px" }}>
                        A* Search
                      </div>
                      <p style={{ fontSize: "12px", color: "var(--ink-soft)", lineHeight: 1.5 }}>
                        Evaluates f(n) = g(n) + h(n). Uses scaled Euclidean distance h(n) = s · d(n, dest) where scale s = {data.search.euclidean_scale_factor.toFixed(3)}.
                      </p>
                      <div style={{ marginTop: "8px", fontSize: "11px", color: "var(--primary)", fontWeight: 600 }}>
                        {data.search.fallback_policy}
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            )}
          </div>
        )}
      </div>
    </AppShell>
  );
}
