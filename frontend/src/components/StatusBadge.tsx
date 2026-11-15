import React from "react";
import { CheckCircle2, XCircle, AlertTriangle, HelpCircle, MinusCircle } from "lucide-react";
import { FinalStatus, LogicStatus, CSPStatus, RouteStatus } from "@/lib/types";

interface StatusBadgeProps {
  status: FinalStatus | LogicStatus | CSPStatus | RouteStatus | string;
  size?: "sm" | "md";
}

export function StatusBadge({ status, size = "md" }: StatusBadgeProps) {
  const norm = (status || "").toUpperCase();

  let badgeClass = "neutral";
  let label = norm;
  let Icon = HelpCircle;

  switch (norm) {
    case "SUCCESS":
    case "ALLOWED":
    case "ASSIGNMENT_FOUND":
    case "ROUTE_FOUND":
      badgeClass = "allowed";
      Icon = CheckCircle2;
      label = norm === "ASSIGNMENT_FOUND" ? "Assigned" : norm === "ROUTE_FOUND" ? "Routed" : norm === "ALLOWED" ? "Allowed" : "Success";
      break;

    case "REJECTED":
    case "DENIED":
    case "NO_SOLUTION":
    case "NO_ROUTE":
    case "FAILED":
      badgeClass = "denied";
      Icon = XCircle;
      label = norm === "NO_SOLUTION" ? "No Solution" : norm === "NO_ROUTE" ? "No Route" : norm === "DENIED" ? "Denied" : "Rejected";
      break;

    case "NEEDS_INFORMATION":
    case "INCOMPLETE":
    case "PARTIAL":
      badgeClass = "needs_information";
      Icon = AlertTriangle;
      label = norm === "NEEDS_INFORMATION" ? "Needs Info" : norm === "INCOMPLETE" ? "Incomplete" : "Partial";
      break;

    case "NOT_APPLICABLE":
      badgeClass = "neutral";
      Icon = MinusCircle;
      label = "Bypassed";
      break;

    default:
      badgeClass = "neutral";
      label = norm || "Unknown";
  }

  const iconSize = size === "sm" ? 12 : 14;

  return (
    <span className={`status-badge ${badgeClass}`}>
      <Icon size={iconSize} />
      <span>{label}</span>
    </span>
  );
}
