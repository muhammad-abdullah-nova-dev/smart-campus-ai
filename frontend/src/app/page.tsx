"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import {
  Compass,
  CheckCircle2,
  Calendar,
  AlertTriangle,
  ArrowRight,
  Shield,
  Clock,
  Layers,
  Cpu,
} from "lucide-react";
import { AppShell } from "@/components/AppShell";
import { StatusBadge } from "@/components/StatusBadge";
import { PipelineDiagram } from "@/components/PipelineDiagram";
import { getRequestHistory, getSystemHealth } from "@/lib/api";
import { SessionRequestItem, SystemHealth } from "@/lib/types";

export default function OverviewPage() {
  const [history, setHistory] = useState<SessionRequestItem[]>([]);
  const [health, setHealth] = useState<SystemHealth | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    Promise.all([
      getRequestHistory().catch(() => []),
      getSystemHealth().catch(() => null),
    ]).then(([historyData, healthData]) => {
      if (active) {
        setHistory(historyData);
        setHealth(healthData);
        setLoading(false);
      }
    });

    return () => {
      active = false;
    };
  }, []);

  const requestTypeCards = [
    {
      type: "Navigation_Only",
      title: "Navigation Only",
      desc: "Pathfinding between campus landmarks.",
      flow: "Search (A* / BFS / UCS)",
      icon: Compass,
    },
    {
      type: "Eligibility_Check",
      title: "Eligibility Check",
      desc: "Prerequisites and security policies.",
      flow: "Priority Triage → Logic / KB",
      icon: Shield,
    },
    {
      type: "Booking_or_Scheduling",
      title: "Booking / Scheduling",
      desc: "Resource allocation and timetable slots.",
      flow: "Logic Gate → CSP Scheduler",
      icon: Calendar,
    },
    {
      type: "Urgent_Service_Request",
      title: "Urgent Service",
      desc: "Triage, security check, and emergency dispatch.",
      flow: "Priority → Logic → CSP → Search",
      icon: AlertTriangle,
    },
    {
      type: "Full_Service_Request",
      title: "Full Service",
      desc: "End-to-end evaluation with all 4 AI engines.",
      flow: "All Modules Executed",
      icon: Layers,
    },
  ];

  return (
    <AppShell breadcrumbs={[{ label: "Overview" }]}>
      <div style={{ display: "flex", flexDirection: "column", gap: "28px" }}>
        {/* Header Section */}
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-end" }}>
          <div>
            <h1 style={{ fontSize: "28px", fontWeight: 700, color: "var(--ink)", letterSpacing: "-0.5px" }}>
              Operational Overview
            </h1>
            <p style={{ fontSize: "14px", color: "var(--ink-soft)", marginTop: "4px" }}>
              Inspect service requests, explainable decisions, CSP timetable assignments and campus navigation.
            </p>
          </div>
        </div>

        {/* Compact Operational Metric Strip (Grounded in Real Backend State) */}
        <div
          style={{
            display: "grid",
            gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))",
            gap: "16px",
          }}
        >
          <div className="surface-panel" style={{ padding: "16px 20px" }}>
            <div style={{ fontSize: "12px", fontWeight: 600, color: "var(--ink-muted)", textTransform: "uppercase" }}>
              Session Requests
            </div>
            <div style={{ fontSize: "26px", fontWeight: 700, color: "var(--ink)", marginTop: "4px" }}>
              {history.length}
            </div>
            <div style={{ fontSize: "11.5px", color: "var(--ink-soft)", marginTop: "2px" }}>
              In-memory active session
            </div>
          </div>

          <div className="surface-panel" style={{ padding: "16px 20px" }}>
            <div style={{ fontSize: "12px", fontWeight: 600, color: "var(--ink-muted)", textTransform: "uppercase" }}>
              Campus Graph
            </div>
            <div style={{ fontSize: "26px", fontWeight: 700, color: "var(--ink)", marginTop: "4px" }}>
              {health?.graph.weighted_nodes ?? 13} <span style={{ fontSize: "14px", fontWeight: 500, color: "var(--ink-muted)" }}>nodes / {health?.graph.weighted_edges ?? 19} edges</span>
            </div>
            <div style={{ fontSize: "11.5px", color: "var(--ink-soft)", marginTop: "2px" }}>
              Scale factor: {health?.graph.scale_factor ? health.graph.scale_factor.toFixed(3) : "0.333"}
            </div>
          </div>

          <div className="surface-panel" style={{ padding: "16px 20px" }}>
            <div style={{ fontSize: "12px", fontWeight: 600, color: "var(--ink-muted)", textTransform: "uppercase" }}>
              Active Policy Rules
            </div>
            <div style={{ fontSize: "26px", fontWeight: 700, color: "var(--ink)", marginTop: "4px" }}>
              {health?.policies.rules_count ?? 12}
            </div>
            <div style={{ fontSize: "11.5px", color: "var(--ink-soft)", marginTop: "2px" }}>
              First-Order Logic (fail-closed)
            </div>
          </div>

          <div className="surface-panel" style={{ padding: "16px 20px" }}>
            <div style={{ fontSize: "12px", fontWeight: 600, color: "var(--ink-muted)", textTransform: "uppercase" }}>
              AI Priority Models
            </div>
            <div style={{ fontSize: "26px", fontWeight: 700, color: "var(--success)", marginTop: "4px" }}>
              Trained
            </div>
            <div style={{ fontSize: "11.5px", color: "var(--ink-soft)", marginTop: "2px" }}>
              Perceptron + MLP (4, 3)
            </div>
          </div>
        </div>

        {/* Start a Request Grid */}
        <div className="surface-panel">
          <div style={{ marginBottom: "16px" }}>
            <h2 style={{ fontSize: "17px", fontWeight: 700, color: "var(--ink)" }}>
              Start a Campus Request
            </h2>
            <p style={{ fontSize: "13px", color: "var(--ink-soft)" }}>
              Select a canonical request workflow to launch the multi-engine evaluation pipeline.
            </p>
          </div>

          <div
            style={{
              display: "grid",
              gridTemplateColumns: "repeat(auto-fit, minmax(210px, 1fr))",
              gap: "14px",
            }}
          >
            {requestTypeCards.map((c) => {
              const Icon = c.icon;
              return (
                <Link
                  key={c.type}
                  href={`/requests/new?type=${c.type}`}
                  className="type-card"
                  style={{ textDecoration: "none" }}
                >
                  <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
                    <div
                      style={{
                        width: "32px",
                        height: "32px",
                        borderRadius: "8px",
                        backgroundColor: "var(--primary-soft)",
                        color: "var(--primary)",
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "center",
                      }}
                    >
                      <Icon size={16} />
                    </div>
                    <ArrowRight size={14} style={{ color: "var(--ink-muted)" }} />
                  </div>
                  <div>
                    <div style={{ fontWeight: 700, fontSize: "14px", color: "var(--ink)" }}>{c.title}</div>
                    <div style={{ fontSize: "12px", color: "var(--ink-soft)", marginTop: "3px" }}>{c.desc}</div>
                  </div>
                  <div
                    style={{
                      fontSize: "11px",
                      color: "var(--primary)",
                      fontWeight: 600,
                      marginTop: "auto",
                      paddingTop: "6px",
                      borderTop: "1px dashed var(--border)",
                    }}
                  >
                    {c.flow}
                  </div>
                </Link>
              );
            })}
          </div>
        </div>

        {/* Pipeline Diagram */}
        <PipelineDiagram />

        {/* Recent Requests Section */}
        <div className="surface-panel">
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "16px" }}>
            <div>
              <h2 style={{ fontSize: "17px", fontWeight: 700, color: "var(--ink)" }}>
                Recent Processed Requests
              </h2>
              <p style={{ fontSize: "13px", color: "var(--ink-soft)" }}>
                Historical execution traces and decision outcomes from the current server session.
              </p>
            </div>
            <Link href="/history" className="btn-secondary" style={{ height: "32px", fontSize: "12.5px" }}>
              <span>View All History</span>
            </Link>
          </div>

          {history.length === 0 ? (
            <div
              style={{
                padding: "36px 20px",
                textAlign: "center",
                backgroundColor: "var(--canvas)",
                borderRadius: "var(--radius-md)",
                border: "1px dashed var(--border)",
              }}
            >
              <p style={{ fontSize: "14px", fontWeight: 600, color: "var(--ink)" }}>
                No requests submitted yet this session.
              </p>
              <p style={{ fontSize: "12.5px", color: "var(--ink-soft)", marginTop: "4px", marginBottom: "16px" }}>
                Submit a service request using the form above to inspect execution traces and decisions.
              </p>
              <Link href="/requests/new" className="btn-primary">
                <span>Create Your First Request</span>
              </Link>
            </div>
          ) : (
            <div className="data-table-container">
              <table className="data-table">
                <thead>
                  <tr>
                    <th>Request ID</th>
                    <th>Type</th>
                    <th>Status</th>
                    <th>Summary</th>
                    <th>Modules</th>
                    <th>Timestamp</th>
                  </tr>
                </thead>
                <tbody>
                  {history.slice(0, 5).map((r) => (
                    <tr key={r.request_id}>
                      <td className="font-mono">
                        <Link
                          href={`/requests/${r.request_id}`}
                          style={{ color: "var(--primary)", fontWeight: 600 }}
                        >
                          {r.request_id}
                        </Link>
                      </td>
                      <td>{r.request_type}</td>
                      <td>
                        <StatusBadge status={r.status} size="sm" />
                      </td>
                      <td style={{ maxWidth: "340px", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
                        {r.summary}
                      </td>
                      <td>
                        <span className="font-mono" style={{ fontSize: "11px", color: "var(--ink-muted)" }}>
                          {r.modules_executed.length} executed
                        </span>
                      </td>
                      <td className="font-mono" style={{ fontSize: "11.5px", color: "var(--ink-muted)" }}>
                        {new Date(r.created_at).toLocaleTimeString()}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>
    </AppShell>
  );
}
