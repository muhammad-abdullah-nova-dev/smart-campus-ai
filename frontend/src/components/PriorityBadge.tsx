import React from "react";
import { AlertCircle, Clock, Check, ChevronDown } from "lucide-react";

interface PriorityBadgeProps {
  label: string;
  showTriageNotice?: boolean;
}

export function PriorityBadge({ label, showTriageNotice = false }: PriorityBadgeProps) {
  const norm = (label || "normal").toLowerCase();

  let badgeClass = "normal";
  let Icon = Clock;

  if (norm.includes("urgent")) {
    badgeClass = "urgent";
    Icon = AlertCircle;
  } else if (norm.includes("high")) {
    badgeClass = "high";
    Icon = AlertCircle;
  } else if (norm.includes("low")) {
    badgeClass = "low";
    Icon = ChevronDown;
  } else {
    badgeClass = "normal";
    Icon = Check;
  }

  return (
    <div style={{ display: "inline-flex", flexDirection: "column", gap: "2px" }}>
      <span className={`priority-badge ${badgeClass}`}>
        <Icon size={12} />
        <span>{label}</span>
      </span>
      {showTriageNotice && (
        <span style={{ fontSize: "11px", color: "var(--ink-muted)" }}>
          Triage estimate only — does not authorize
        </span>
      )}
    </div>
  );
}
