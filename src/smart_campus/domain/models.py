"""Domain data models and typed contracts for the Smart Campus AI System.

Contains dataclasses for normalized requests, intermediate module results,
and the final aggregated response conforming to the JSON schema contracts.
"""

from dataclasses import dataclass, field
from typing import Any, Dict, List, Optional
from smart_campus.domain.enums import (
    CrowdLevel,
    CSPStatus,
    EligibilitySignal,
    LogicStatus,
    OverallStatus,
    RequestType,
    Role,
    RouteStatus,
    Severity,
)


@dataclass
class NormalizedRequest:
    """Canonical representation of a validated user service request."""

    request_id: str
    user_id: str
    role: Role
    request_type: RequestType
    severity: Severity = Severity.MEDIUM
    time_sensitivity: bool = False
    crowd_level: CrowdLevel = CrowdLevel.MODERATE
    distance: Optional[float] = None
    eligibility_signal: EligibilitySignal = EligibilitySignal.UNKNOWN
    origin: Optional[str] = None
    destination: Optional[str] = None
    route_guidance_required: bool = False
    requires_allocation: bool = False
    resource_type: Optional[str] = None
    requested_action: Optional[str] = None
    course_id: Optional[str] = None
    program: Optional[str] = None
    completed_prerequisites: List[str] = field(default_factory=list)
    requested_slot: Optional[str] = None
    metadata: Dict[str, Any] = field(default_factory=dict)

    def to_dict(self) -> Dict[str, Any]:
        """Serialize the normalized request into a standard dictionary."""
        return {
            "request_id": self.request_id,
            "user_id": self.user_id,
            "role": self.role.value,
            "request_type": self.request_type.value,
            "severity": self.severity.value,
            "time_sensitivity": self.time_sensitivity,
            "crowd_level": self.crowd_level.value,
            "distance": self.distance,
            "eligibility_signal": self.eligibility_signal.value,
            "origin": self.origin,
            "destination": self.destination,
            "route_guidance_required": self.route_guidance_required,
            "requires_allocation": self.requires_allocation,
            "resource_type": self.resource_type,
            "requested_action": self.requested_action,
            "course_id": self.course_id,
            "program": self.program,
            "completed_prerequisites": list(self.completed_prerequisites),
            "requested_slot": self.requested_slot,
            "metadata": dict(self.metadata),
        }


@dataclass
class ErrorDetail:
    """Structured error descriptor included in final response outputs."""

    code: str
    message: str
    field: Optional[str] = None

    def to_dict(self) -> Dict[str, Any]:
        """Convert the error detail to a dictionary."""
        return {
            "code": self.code,
            "message": self.message,
            "field": self.field,
        }


@dataclass
class PriorityResult:
    """Result emitted by the ANN Priority assessment module."""

    model: str
    label: str
    binary_urgent: Optional[bool] = None
    probabilities: Optional[Dict[str, float]] = None
    explanation: str = ""

    def to_dict(self) -> Dict[str, Any]:
        """Serialize PriorityResult to the contract schema dictionary."""
        return {
            "model": self.model,
            "label": self.label,
            "binary_urgent": self.binary_urgent,
            "probabilities": self.probabilities,
            "explanation": self.explanation,
        }


@dataclass
class LogicResult:
    """Result emitted by the Knowledge Base and Logical Rule Engine."""

    status: LogicStatus
    explanation: str
    eligible: Optional[bool] = None
    authorized: Optional[bool] = None
    matched_rules: List[str] = field(default_factory=list)
    facts_used: List[str] = field(default_factory=list)
    reason_code: Optional[str] = None
    missing_facts: List[str] = field(default_factory=list)

    def to_dict(self) -> Dict[str, Any]:
        """Serialize LogicResult to the contract schema dictionary."""
        return {
            "status": self.status.value,
            "eligible": self.eligible,
            "authorized": self.authorized,
            "matched_rules": list(self.matched_rules),
            "facts_used": list(self.facts_used),
            "reason_code": self.reason_code,
            "explanation": self.explanation,
            "missing_facts": list(self.missing_facts),
        }


@dataclass
class AssignmentResult:
    """Result emitted by the Constraint Satisfaction Problem scheduler."""

    status: CSPStatus
    explanation: str
    assignments: List[Dict[str, Any]] = field(default_factory=list)
    search_stats: Dict[str, Any] = field(default_factory=dict)
    heuristics_used: List[str] = field(default_factory=list)

    def to_dict(self) -> Dict[str, Any]:
        """Serialize AssignmentResult to the contract schema dictionary."""
        return {
            "status": self.status.value,
            "assignments": [dict(a) for a in self.assignments],
            "search_stats": dict(self.search_stats),
            "heuristics_used": list(self.heuristics_used),
            "explanation": self.explanation,
        }


@dataclass
class RouteResult:
    """Result emitted by the Search and Navigation pathfinding engine."""

    status: RouteStatus
    path: List[str]
    expanded_count: int
    explanation: str
    algorithm: Optional[str] = None
    graph_type: Optional[str] = None
    total_cost: Optional[float] = None
    hop_count: Optional[int] = None
    expanded_nodes: List[str] = field(default_factory=list)

    def to_dict(self) -> Dict[str, Any]:
        """Serialize RouteResult to the contract schema dictionary."""
        return {
            "status": self.status.value,
            "algorithm": self.algorithm,
            "algorithm_used": self.algorithm,
            "graph_type": self.graph_type,
            "path": list(self.path),
            "total_cost": self.total_cost,
            "hop_count": self.hop_count,
            "hops": self.hop_count if self.hop_count is not None else (len(self.path) - 1 if self.path else 0),
            "expanded_nodes": list(self.expanded_nodes),
            "expanded_count": self.expanded_count,
            "explanation": self.explanation,
        }


@dataclass
class FinalResponse:
    """Consolidated explainable response payload for client presentation."""

    request_id: str
    request_type: str
    status: OverallStatus
    modules_executed: List[str]
    routing_decisions: List[str]
    summary: str
    explanation: str
    priority: Optional[PriorityResult] = None
    logic: Optional[LogicResult] = None
    assignment: Optional[AssignmentResult] = None
    route: Optional[RouteResult] = None
    errors: List[ErrorDetail] = field(default_factory=list)
    warnings: List[str] = field(default_factory=list)

    def to_dict(self) -> Dict[str, Any]:
        """Serialize FinalResponse conforming to contracts/response.schema.json."""
        return {
            "request_id": self.request_id,
            "request_type": self.request_type,
            "status": self.status.value,
            "modules_executed": list(self.modules_executed),
            "priority": self.priority.to_dict() if self.priority else None,
            "logic": self.logic.to_dict() if self.logic else None,
            "assignment": self.assignment.to_dict() if self.assignment else None,
            "route": self.route.to_dict() if self.route else None,
            "routing_decisions": list(self.routing_decisions),
            "summary": self.summary,
            "explanation": self.explanation,
            "errors": [err.to_dict() for err in self.errors],
            "warnings": list(self.warnings),
        }
