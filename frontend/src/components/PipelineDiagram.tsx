import React from "react";
import { ArrowRight, ShieldCheck, Calendar, Navigation, Sparkles, Layers } from "lucide-react";

export function PipelineDiagram() {
  const pipelines = [
    {
      type: "Navigation_Only",
      name: "Navigation Only",
      desc: "Direct pathfinding between campus landmarks.",
      stages: [
        { name: "Priority Triage", status: "skipped", note: "Bypassed" },
        { name: "Logic / KB", status: "skipped", note: "Bypassed" },
        { name: "CSP Scheduler", status: "skipped", note: "Bypassed" },
        { name: "Search / Navigation", status: "active", note: "A* / BFS / UCS" },
      ],
    },
    {
      type: "Eligibility_Check",
      name: "Eligibility Check",
      desc: "First-Order Logic evaluation for security and prerequisites.",
      stages: [
        { name: "Priority Triage", status: "active", note: "Queue sorting" },
        { name: "Logic / KB", status: "active", note: "Rule evaluation (fail-closed)" },
        { name: "CSP Scheduler", status: "skipped", note: "No allocation needed" },
        { name: "Search / Navigation", status: "skipped", note: "No route needed" },
      ],
    },
    {
      type: "Booking_or_Scheduling",
      name: "Booking or Scheduling",
      desc: "Logic eligibility gate followed by CSP timetable resource assignment.",
      stages: [
        { name: "Priority Triage", status: "active", note: "Operational triage" },
        { name: "Logic / KB Gate", status: "gate", note: "Must ALLOW to proceed" },
        { name: "CSP Scheduler", status: "active", note: "MRV + Degree + LCV" },
        { name: "Search / Navigation", status: "skipped", note: "Bypassed (unless requested)" },
      ],
    },
    {
      type: "Urgent_Service_Request",
      name: "Urgent Service Request",
      desc: "Rapid response pipeline with priority triage, security gate, and emergency dispatch.",
      stages: [
        { name: "Priority Triage", status: "active", note: "Perceptron + MLP urgency" },
        { name: "Logic / KB Gate", status: "gate", note: "Security verification" },
        { name: "CSP Scheduler", status: "active", note: "Fast-track assignment" },
        { name: "Search / Navigation", status: "active", note: "Direct route guidance" },
      ],
    },
    {
      type: "Full_Service_Request",
      name: "Full Service Request",
      desc: "Complete end-to-end operational pipeline invoking all 4 intelligent subsystems.",
      stages: [
        { name: "Priority Triage", status: "active", note: "ANN Classification" },
        { name: "Logic / KB Gate", status: "gate", note: "Authorization Gate" },
        { name: "CSP Scheduler", status: "active", note: "Slot Allocation" },
        { name: "Search / Navigation", status: "active", note: "Route Finding" },
      ],
    },
  ];

  return (
    <div className="surface-panel" style={{ display: "flex", flexDirection: "column", gap: "20px" }}>
      <div>
        <h3 style={{ fontSize: "16px", fontWeight: 700, color: "var(--ink)", marginBottom: "4px" }}>
          Configured AI Pipeline Architecture
        </h3>
        <p style={{ fontSize: "13px", color: "var(--ink-soft)" }}>
          Strict architectural invariant: Logic authorization is an unbypassable gate before the CSP scheduler can run.
        </p>
      </div>

      <div style={{ display: "flex", flexDirection: "column", gap: "12px" }}>
        {pipelines.map((p) => (
          <div
            key={p.type}
            style={{
              padding: "14px 18px",
              backgroundColor: "var(--canvas)",
              borderRadius: "var(--radius-md)",
              border: "1px solid var(--border)",
              display: "flex",
              flexDirection: "column",
              gap: "10px",
            }}
          >
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline" }}>
              <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
                <span style={{ fontWeight: 700, fontSize: "14px", color: "var(--ink)" }}>{p.name}</span>
                <span className="font-mono" style={{ fontSize: "11px", color: "var(--ink-muted)" }}>
                  {p.type}
                </span>
              </div>
              <span style={{ fontSize: "12px", color: "var(--ink-soft)" }}>{p.desc}</span>
            </div>

            <div style={{ display: "flex", alignItems: "center", gap: "8px", flexWrap: "wrap" }}>
              {p.stages.map((stage, idx) => {
                const isGate = stage.status === "gate";
                const isActive = stage.status === "active";
                const isSkipped = stage.status === "skipped";

                return (
                  <React.Fragment key={stage.name}>
                    <div
                      style={{
                        padding: "6px 12px",
                        borderRadius: "6px",
                        fontSize: "12px",
                        fontWeight: 600,
                        backgroundColor: isGate
                          ? "var(--warning-soft)"
                          : isActive
                          ? "var(--primary-soft)"
                          : "var(--surface-muted)",
                        color: isGate
                          ? "var(--warning)"
                          : isActive
                          ? "var(--primary)"
                          : "var(--ink-muted)",
                        border: isGate
                          ? "1px solid var(--warning-border)"
                          : isActive
                          ? "1px solid var(--primary-border)"
                          : "1px solid var(--border)",
                        display: "flex",
                        flexDirection: "column",
                        gap: "2px",
                      }}
                    >
                      <div style={{ display: "flex", alignItems: "center", gap: "5px" }}>
                        {isGate && <ShieldCheck size={13} />}
                        <span>{stage.name}</span>
                      </div>
                      <span style={{ fontSize: "10.5px", fontWeight: 400, opacity: 0.85 }}>
                        {stage.note}
                      </span>
                    </div>

                    {idx < p.stages.length - 1 && (
                      <ArrowRight size={14} style={{ color: "var(--ink-muted)", opacity: 0.5 }} />
                    )}
                  </React.Fragment>
                );
              })}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
