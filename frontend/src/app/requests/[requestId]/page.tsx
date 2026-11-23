"use client";

import React, { useEffect, useState, use } from "react";
import Link from "next/link";
import dynamic from "next/dynamic";
import { useRouter } from "next/navigation";
import {
  ArrowLeft,
  Copy,
  Check,
  ShieldCheck,
  Clock,
  Calendar,
  Compass,
  FileCode,
  AlertTriangle,
  ChevronDown,
  ChevronUp,
  Sparkles,
} from "lucide-react";
import { AppShell } from "@/components/AppShell";
import { StatusBadge } from "@/components/StatusBadge";
import { PriorityBadge } from "@/components/PriorityBadge";
import { ExecutionTimeline } from "@/components/ExecutionTimeline";
import { getRequestDetail } from "@/lib/api";
import { FinalResponse } from "@/lib/types";

const NeuralNetwork3D = dynamic(
  () => import("@/components/NeuralNetwork3D").then((m) => m.NeuralNetwork3D),
  { ssr: false }
);

const LogicGate3D = dynamic(
  () => import("@/components/LogicGate3D").then((m) => m.LogicGate3D),
  { ssr: false }
);

export default function RequestDetailPage({
  params,
}: {
  params: Promise<{ requestId: string }>;
}) {
  const resolvedParams = use(params);
  const requestId = decodeURIComponent(resolvedParams.requestId);
  const router = useRouter();

  const [data, setData] = useState<FinalResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [copiedJson, setCopiedJson] = useState(false);
  const [copiedId, setCopiedId] = useState(false);
  const [showJson, setShowJson] = useState(false);
  const [show3DPriority, setShow3DPriority] = useState(false);
  const [show3DLogic, setShow3DLogic] = useState(false);

  useEffect(() => {
    let active = true;
    getRequestDetail(requestId)
      .then((res) => {
        if (active) {
          setData(res);
          setLoading(false);
        }
      })
      .catch((err) => {
        if (active) {
          setError(err.message || "Failed to load request detail");
          setLoading(false);
        }
      });

    return () => {
      active = false;
    };
  }, [requestId]);

  const handleCopyId = () => {
    if (data?.request_id) {
      navigator.clipboard.writeText(data.request_id);
      setCopiedId(true);
      setTimeout(() => setCopiedId(false), 2000);
    }
  };

  const handleCopyJson = () => {
    if (data) {
      navigator.clipboard.writeText(JSON.stringify(data, null, 2));
      setCopiedJson(true);
      setTimeout(() => setCopiedJson(false), 2000);
    }
  };

  if (loading) {
    return (
      <AppShell breadcrumbs={[{ label: "Requests", href: "/history" }, { label: requestId }]}>
        <div className="surface-panel" style={{ padding: "48px 24px", textAlign: "center" }}>
          <div style={{ fontSize: "15px", fontWeight: 600, color: "var(--ink)" }}>
            Loading request execution trace...
          </div>
          <div style={{ fontSize: "13px", color: "var(--ink-muted)", marginTop: "4px" }}>
            Retrieving grounded module outputs for request {requestId}
          </div>
        </div>
      </AppShell>
    );
  }

  if (error || !data) {
    return (
      <AppShell breadcrumbs={[{ label: "Requests", href: "/history" }, { label: requestId }]}>
        <div
          className="surface-panel"
          style={{
            padding: "48px 24px",
            textAlign: "center",
            borderColor: "var(--danger-border)",
            backgroundColor: "var(--danger-soft)",
          }}
        >
          <AlertTriangle size={32} style={{ color: "var(--danger)", margin: "0 auto 12px auto" }} />
          <h2 style={{ fontSize: "18px", fontWeight: 700, color: "var(--danger)" }}>
            Request Not Found
          </h2>
          <p style={{ fontSize: "13.5px", color: "var(--ink-soft)", marginTop: "6px", marginBottom: "20px" }}>
            {error || `Request '${requestId}' is not present in active server session history.`}
          </p>
          <Link href="/history" className="btn-secondary">
            <ArrowLeft size={14} />
            <span>Return to History</span>
          </Link>
        </div>
      </AppShell>
    );
  }

  return (
    <AppShell
      breadcrumbs={[{ label: "Requests", href: "/history" }, { label: data.request_id }]}
      action={
        <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
          <button
            type="button"
            className="btn-secondary"
            onClick={handleCopyId}
            style={{ height: "34px", fontSize: "12px" }}
          >
            {copiedId ? <Check size={13} /> : <Copy size={13} />}
            <span>{copiedId ? "Copied ID" : "Copy ID"}</span>
          </button>
          <button
            type="button"
            className="btn-secondary"
            onClick={handleCopyJson}
            style={{ height: "34px", fontSize: "12px" }}
          >
            {copiedJson ? <Check size={13} /> : <FileCode size={13} />}
            <span>{copiedJson ? "Copied JSON" : "Copy JSON"}</span>
          </button>
        </div>
      }
    >
      <div style={{ display: "flex", flexDirection: "column", gap: "24px" }}>
        {/* Outcome Summary Header */}
        <div className="surface-panel" style={{ borderLeft: "4px solid var(--primary)" }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", flexWrap: "wrap", gap: "12px" }}>
            <div>
              <div style={{ display: "flex", alignItems: "center", gap: "10px", marginBottom: "6px" }}>
                <StatusBadge status={data.status} />
                <span className="font-mono" style={{ fontSize: "14px", fontWeight: 600, color: "var(--ink)" }}>
                  {data.request_id}
                </span>
                <span style={{ fontSize: "12px", color: "var(--ink-muted)" }}>•</span>
                <span style={{ fontSize: "13px", fontWeight: 600, color: "var(--ink-soft)" }}>
                  {data.request_type}
                </span>
              </div>
              <h1 style={{ fontSize: "20px", fontWeight: 700, color: "var(--ink)", letterSpacing: "-0.3px" }}>
                {data.summary}
              </h1>
            </div>

            <Link
              href={`/requests/new?type=${data.request_type}`}
              className="btn-secondary"
              style={{ height: "34px", fontSize: "12.5px" }}
            >
              Start Similar Request
            </Link>
          </div>
        </div>

        {/* Execution Timeline */}
        <div className="surface-panel">
          <h2 style={{ fontSize: "16px", fontWeight: 700, color: "var(--ink)", marginBottom: "4px" }}>
            Execution Sequence & Trace
          </h2>
          <p style={{ fontSize: "12.5px", color: "var(--ink-soft)", marginBottom: "16px" }}>
            Exact order of AI subsystems executed by the orchestrator for this request.
          </p>
          <ExecutionTimeline modulesExecuted={data.modules_executed} />
        </div>

        {/* 4 Modular Result Panels */}
        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "20px" }}>
          {/* 1. Priority Triage Result */}
          <div className="surface-panel">
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "12px", flexWrap: "wrap", gap: "8px" }}>
              <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
                <Clock size={18} style={{ color: "var(--primary)" }} />
                <h2 style={{ fontSize: "16px", fontWeight: 700, color: "var(--ink)" }}>
                  Priority Triage Estimate
                </h2>
              </div>
              {data.priority && (
                <button
                  type="button"
                  onClick={() => setShow3DPriority(!show3DPriority)}
                  className="btn-secondary"
                  style={{ fontSize: "11px", height: "26px", padding: "0 8px", display: "inline-flex", alignItems: "center", gap: "4px" }}
                >
                  <Sparkles size={12} />
                  <span>{show3DPriority ? "Hide 3D" : "3D Synapse View"}</span>
                </button>
              )}
            </div>

            {data.priority ? (
              <div style={{ display: "flex", flexDirection: "column", gap: "12px" }}>
                <div style={{ display: "flex", alignItems: "center", gap: "12px" }}>
                  <PriorityBadge label={data.priority.label} />
                  <span style={{ fontSize: "12.5px", color: "var(--ink-soft)" }}>
                    Model: <strong>{data.priority.model}</strong>
                  </span>
                </div>
                <p style={{ fontSize: "13px", color: "var(--ink-soft)", lineHeight: 1.5 }}>
                  {data.priority.explanation}
                </p>

                {show3DPriority && (
                  <div style={{ marginTop: "4px" }}>
                    <NeuralNetwork3D />
                  </div>
                )}

                <div
                  style={{
                    padding: "8px 12px",
                    backgroundColor: "var(--canvas)",
                    borderRadius: "var(--radius-sm)",
                    border: "1px dashed var(--border)",
                    fontSize: "11.5px",
                    color: "var(--ink-muted)",
                  }}
                >
                  Notice: Priority estimates are used exclusively for operational queue sorting. They do NOT confer access permissions or confirm prerequisite fulfillment.
                </div>
              </div>
            ) : (
              <div style={{ color: "var(--ink-muted)", fontSize: "13px" }}>
                Priority triage was bypassed for this request type.
              </div>
            )}
          </div>

          {/* 2. Logic / Knowledge Base Decision */}
          <div className="surface-panel">
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "12px", flexWrap: "wrap", gap: "8px" }}>
              <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
                <ShieldCheck size={18} style={{ color: "var(--primary)" }} />
                <h2 style={{ fontSize: "16px", fontWeight: 700, color: "var(--ink)" }}>
                  First-Order Logic Decision
                </h2>
              </div>
              {data.logic && (
                <button
                  type="button"
                  onClick={() => setShow3DLogic(!show3DLogic)}
                  className="btn-secondary"
                  style={{ fontSize: "11px", height: "26px", padding: "0 8px", display: "inline-flex", alignItems: "center", gap: "4px" }}
                >
                  <Sparkles size={12} />
                  <span>{show3DLogic ? "Hide 3D" : "3D Security Vault"}</span>
                </button>
              )}
            </div>

            {data.logic ? (
              <div style={{ display: "flex", flexDirection: "column", gap: "12px" }}>
                <div style={{ display: "flex", alignItems: "center", gap: "10px" }}>
                  <StatusBadge status={data.logic.status} />
                  {data.logic.reason_code && (
                    <span className="font-mono" style={{ fontSize: "12px", color: "var(--ink-muted)" }}>
                      [{data.logic.reason_code}]
                    </span>
                  )}
                </div>

                <p style={{ fontSize: "13px", color: "var(--ink-soft)", lineHeight: 1.5 }}>
                  {data.logic.explanation}
                </p>

                {show3DLogic && (
                  <div style={{ marginTop: "4px" }}>
                    <LogicGate3D />
                  </div>
                )}

                {data.logic.matched_rules && data.logic.matched_rules.length > 0 && (
                  <div style={{ fontSize: "12px" }}>
                    <span style={{ fontWeight: 600, color: "var(--ink)" }}>Matched Rules: </span>
                    <span className="font-mono" style={{ color: "var(--primary)" }}>
                      {data.logic.matched_rules.join(", ")}
                    </span>
                  </div>
                )}

                {data.logic.facts_used && data.logic.facts_used.length > 0 && (
                  <div style={{ fontSize: "12px" }}>
                    <span style={{ fontWeight: 600, color: "var(--ink)" }}>Facts Grounded: </span>
                    <span className="font-mono" style={{ color: "var(--ink-soft)" }}>
                      {data.logic.facts_used.join(" ∧ ")}
                    </span>
                  </div>
                )}

                {data.logic.missing_facts && data.logic.missing_facts.length > 0 && (
                  <div style={{ fontSize: "12px", color: "var(--warning)" }}>
                    <span style={{ fontWeight: 600 }}>Missing Required Facts: </span>
                    <span className="font-mono">{data.logic.missing_facts.join(", ")}</span>
                  </div>
                )}
              </div>
            ) : (
              <div style={{ color: "var(--ink-muted)", fontSize: "13px" }}>
                Logic reasoning was not applicable or was bypassed for this request.
              </div>
            )}
          </div>

          {/* 3. CSP Scheduler Timetable Assignment */}
          <div className="surface-panel">
            <div style={{ display: "flex", alignItems: "center", gap: "8px", marginBottom: "12px" }}>
              <Calendar size={18} style={{ color: "var(--primary)" }} />
              <h2 style={{ fontSize: "16px", fontWeight: 700, color: "var(--ink)" }}>
                CSP Timetable Assignment
              </h2>
            </div>

            {data.csp ? (
              <div style={{ display: "flex", flexDirection: "column", gap: "12px" }}>
                <div style={{ display: "flex", alignItems: "center", gap: "10px" }}>
                  <StatusBadge status={data.csp.status} />
                  {data.csp.heuristics_used && (
                    <span style={{ fontSize: "11.5px", color: "var(--ink-muted)" }}>
                      {data.csp.heuristics_used.join(" • ")}
                    </span>
                  )}
                </div>

                <p style={{ fontSize: "13px", color: "var(--ink-soft)", lineHeight: 1.5 }}>
                  {data.csp.explanation}
                </p>

                {data.csp.assignments && data.csp.assignments.length > 0 && (
                  <div
                    style={{
                      padding: "10px 14px",
                      backgroundColor: "var(--success-soft)",
                      border: "1px solid var(--success-border)",
                      borderRadius: "var(--radius-md)",
                    }}
                  >
                    <div style={{ fontSize: "12.5px", fontWeight: 700, color: "var(--success)", marginBottom: "4px" }}>
                      Assigned Resource Allocation
                    </div>
                    {data.csp.assignments.map((asgn, i) => (
                      <div key={i} className="font-mono" style={{ fontSize: "12px", color: "var(--ink)" }}>
                        {asgn.variable} → <strong>{asgn.resource}</strong> @ {asgn.slot}
                      </div>
                    ))}
                  </div>
                )}

                {data.csp.search_stats && Object.keys(data.csp.search_stats).length > 0 && (
                  <div style={{ fontSize: "12px", color: "var(--ink-muted)", display: "flex", gap: "14px" }}>
                    <span>Backtracks: <strong>{data.csp.search_stats.backtracks ?? 0}</strong></span>
                    <span>Elapsed: <strong>{data.csp.search_stats.elapsed_ms ? `${data.csp.search_stats.elapsed_ms.toFixed(1)}ms` : "0ms"}</strong></span>
                  </div>
                )}
              </div>
            ) : (
              <div style={{ color: "var(--ink-muted)", fontSize: "13px" }}>
                {data.logic?.status === "DENIED"
                  ? "CSP Scheduler did not run because the request was denied by the Logic authorization gate."
                  : "CSP scheduling was not required for this request type."}
              </div>
            )}
          </div>

          {/* 4. Campus Navigation Route */}
          <div className="surface-panel">
            <div style={{ display: "flex", alignItems: "center", gap: "8px", marginBottom: "12px" }}>
              <Compass size={18} style={{ color: "var(--primary)" }} />
              <h2 style={{ fontSize: "16px", fontWeight: 700, color: "var(--ink)" }}>
                Campus Route Guidance
              </h2>
            </div>

            {data.navigation ? (
              <div style={{ display: "flex", flexDirection: "column", gap: "12px" }}>
                <div style={{ display: "flex", alignItems: "center", gap: "10px" }}>
                  <StatusBadge status={data.navigation.status} />
                  <span style={{ fontSize: "12.5px", fontWeight: 600, color: "var(--ink-soft)" }}>
                    Algorithm: {data.navigation.algorithm_used}
                  </span>
                </div>

                <p style={{ fontSize: "13px", color: "var(--ink-soft)", lineHeight: 1.5 }}>
                  {data.navigation.explanation}
                </p>

                {data.navigation.path && data.navigation.path.length > 0 && (
                  <div
                    style={{
                      padding: "10px 14px",
                      backgroundColor: "var(--canvas)",
                      border: "1px solid var(--border)",
                      borderRadius: "var(--radius-md)",
                    }}
                  >
                    <div style={{ fontSize: "12px", fontWeight: 700, color: "var(--ink)", marginBottom: "4px" }}>
                      Computed Path ({data.navigation.hops} hops{data.navigation.total_cost !== null && data.navigation.total_cost !== undefined ? `, cost ${data.navigation.total_cost}` : ""}):
                    </div>
                    <div className="font-mono" style={{ fontSize: "12px", color: "var(--primary)", fontWeight: 600 }}>
                      {data.navigation.path.join(" → ")}
                    </div>
                  </div>
                )}

                <div style={{ fontSize: "12px", color: "var(--ink-muted)" }}>
                  Expanded Nodes: <strong>{data.navigation.expanded_count}</strong>
                </div>
              </div>
            ) : (
              <div style={{ color: "var(--ink-muted)", fontSize: "13px" }}>
                Route guidance was not requested or was not reached in the pipeline.
              </div>
            )}
          </div>
        </div>

        {/* Collapsible Technical Details / Raw JSON */}
        <div className="surface-panel">
          <button
            type="button"
            onClick={() => setShowJson(!showJson)}
            style={{
              width: "100%",
              display: "flex",
              justifyContent: "space-between",
              alignItems: "center",
              fontSize: "14px",
              fontWeight: 600,
              color: "var(--ink)",
            }}
          >
            <span>Technical Inspection (Raw JSON Payload)</span>
            {showJson ? <ChevronUp size={16} /> : <ChevronDown size={16} />}
          </button>

          {showJson && (
            <div style={{ marginTop: "14px" }}>
              <pre
                className="font-mono"
                style={{
                  padding: "16px",
                  backgroundColor: "#0F172A",
                  color: "#E2E8F0",
                  borderRadius: "var(--radius-md)",
                  fontSize: "12px",
                  overflowX: "auto",
                  lineHeight: 1.5,
                }}
              >
                {JSON.stringify(data, null, 2)}
              </pre>
            </div>
          )}
        </div>
      </div>
    </AppShell>
  );
}
