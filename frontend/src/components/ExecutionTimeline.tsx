import React from "react";
import { CheckCircle2, ArrowRight } from "lucide-react";

interface ExecutionTimelineProps {
  modulesExecuted: string[];
}

export function ExecutionTimeline({ modulesExecuted }: ExecutionTimelineProps) {
  if (!modulesExecuted || modulesExecuted.length === 0) {
    return (
      <div style={{ color: "var(--ink-muted)", fontSize: "13px" }}>
        No modules recorded in execution trace.
      </div>
    );
  }

  const moduleDescriptions: Record<string, string> = {
    RequestPreprocessor: "Payload schema validation and canonical normalization",
    RequestRouter: "Request-type dispatch and pipeline execution control",
    PriorityService: "ANN Perceptron and MLP priority classification triage",
    KnowledgeBase: "Symbolic First-Order Logic policy and entitlement verification",
    CSPScheduler: "Constraint satisfaction problem resource & time-slot assignment",
    SearchService: "Campus graph pathfinding (BFS / UCS / A*)",
    ResponseAggregator: "Synthesizing execution trace and final decision summary",
  };

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: "12px" }}>
      <div style={{ display: "flex", alignItems: "center", gap: "8px", flexWrap: "wrap" }}>
        {modulesExecuted.map((modName, idx) => (
          <React.Fragment key={`${modName}-${idx}`}>
            <div
              style={{
                display: "inline-flex",
                alignItems: "center",
                gap: "6px",
                padding: "6px 12px",
                backgroundColor: "var(--primary-soft)",
                color: "var(--primary)",
                border: "1px solid var(--primary-border)",
                borderRadius: "var(--radius-md)",
                fontSize: "12.5px",
                fontWeight: 600,
              }}
            >
              <CheckCircle2 size={13} />
              <span className="font-mono">{modName}</span>
            </div>
            {idx < modulesExecuted.length - 1 && (
              <ArrowRight size={14} style={{ color: "var(--ink-muted)", opacity: 0.6 }} />
            )}
          </React.Fragment>
        ))}
      </div>

      <div style={{ marginTop: "4px", display: "flex", flexDirection: "column", gap: "6px" }}>
        {modulesExecuted.map((modName, idx) => (
          <div
            key={`detail-${modName}-${idx}`}
            style={{
              fontSize: "12px",
              color: "var(--ink-soft)",
              display: "flex",
              alignItems: "baseline",
              gap: "8px",
            }}
          >
            <span style={{ fontWeight: 600, color: "var(--ink)" }}>Step {idx + 1}:</span>
            <span className="font-mono" style={{ color: "var(--primary)", fontWeight: 500 }}>
              {modName}
            </span>
            <span style={{ color: "var(--ink-muted)" }}>—</span>
            <span>{moduleDescriptions[modName] || "Pipeline subsystem execution"}</span>
          </div>
        ))}
      </div>
    </div>
  );
}
