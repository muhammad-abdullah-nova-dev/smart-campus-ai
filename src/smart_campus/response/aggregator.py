"""Response aggregation module for the Smart Campus AI System.

Synthesizes intermediate outputs from executed modules into a single, cohesive,
strictly-validated FinalResponse object upholding all schema and domain invariants.
"""

from typing import List, Optional
from smart_campus.domain.enums import (
    CSPStatus,
    LogicStatus,
    OverallStatus,
    RequestType,
    RouteStatus,
)
from smart_campus.domain.models import (
    AssignmentResult,
    ErrorDetail,
    FinalResponse,
    LogicResult,
    NormalizedRequest,
    PriorityResult,
    RouteResult,
)


class ResponseAggregator:
    """Combines module outcomes into an explainable, standardized FinalResponse."""

    def __init__(self) -> None:
        """Initialize the ResponseAggregator."""

    def build(
        self,
        request: NormalizedRequest,
        modules_executed: List[str],
        routing_decisions: List[str],
        priority_res: Optional[PriorityResult] = None,
        logic_res: Optional[LogicResult] = None,
        assignment_res: Optional[AssignmentResult] = None,
        route_res: Optional[RouteResult] = None,
        errors: Optional[List[ErrorDetail]] = None,
        warnings: Optional[List[str]] = None,
    ) -> FinalResponse:
        """Aggregate module results while strictly maintaining response invariants."""
        active_errors = list(errors) if errors else []
        active_warnings = list(warnings) if warnings else []

        # Enforce module presence invariants:
        # If a module did not execute, its corresponding result field must be None
        effective_priority = priority_res if "PriorityService" in modules_executed else None
        effective_logic = logic_res if "KnowledgeBase" in modules_executed else None
        effective_assignment = assignment_res if "CSPScheduler" in modules_executed else None
        effective_route = route_res if "SearchService" in modules_executed else None

        # Determine Overall Status
        status = self._determine_overall_status(
            request=request,
            logic_res=effective_logic,
            assignment_res=effective_assignment,
            route_res=effective_route,
            errors=active_errors,
        )

        # Synthesize Human-Readable Summary and Detailed Explanation
        summary, explanation = self._synthesize_explanations(
            request=request,
            status=status,
            priority_res=effective_priority,
            logic_res=effective_logic,
            assignment_res=effective_assignment,
            route_res=effective_route,
            errors=active_errors,
        )

        return FinalResponse(
            request_id=request.request_id,
            request_type=request.request_type.value,
            status=status,
            modules_executed=list(modules_executed),
            routing_decisions=list(routing_decisions),
            summary=summary,
            explanation=explanation,
            priority=effective_priority,
            logic=effective_logic,
            assignment=effective_assignment,
            route=effective_route,
            errors=active_errors,
            warnings=active_warnings,
        )

    def _determine_overall_status(
        self,
        request: NormalizedRequest,
        logic_res: Optional[LogicResult],
        assignment_res: Optional[AssignmentResult],
        route_res: Optional[RouteResult],
        errors: List[ErrorDetail],
    ) -> OverallStatus:
        """Determine terminal status code based on module outcomes and hierarchy of importance."""
        if errors:
            return OverallStatus.INVALID_REQUEST

        # Navigation_Only status determination
        if request.request_type == RequestType.NAVIGATION_ONLY:
            if route_res and route_res.status == RouteStatus.FOUND:
                return OverallStatus.SUCCESS
            return OverallStatus.NO_ROUTE

        # Check Logic / KB outcome
        if logic_res is not None:
            if logic_res.status == LogicStatus.DENIED:
                return OverallStatus.REJECTED
            if logic_res.status == LogicStatus.NEEDS_INFORMATION:
                return OverallStatus.NEEDS_INFORMATION

        # Check CSP outcome if an allocation was required
        if request.requires_allocation:
            if assignment_res is not None and assignment_res.status == CSPStatus.NO_SOLUTION:
                return OverallStatus.NO_SOLUTION

        # Check route outcome if route guidance was required
        if request.route_guidance_required and route_res is not None:
            if route_res.status == RouteStatus.NO_ROUTE:
                # Partial success if logic/assignment succeeded but route was not found
                return OverallStatus.PARTIAL_SUCCESS

        return OverallStatus.SUCCESS

    def _synthesize_explanations(
        self,
        request: NormalizedRequest,
        status: OverallStatus,
        priority_res: Optional[PriorityResult],
        logic_res: Optional[LogicResult],
        assignment_res: Optional[AssignmentResult],
        route_res: Optional[RouteResult],
        errors: List[ErrorDetail],
    ) -> tuple[str, str]:
        """Generate cohesive natural language summary and detailed technical explanation."""
        if errors:
            err_msg = "; ".join(e.message for e in errors)
            return (
                "The request could not be processed due to validation errors.",
                f"Validation failure details: {err_msg}",
            )

        summary_parts = []
        explanation_parts = []

        # 1. Priority description
        if priority_res:
            summary_parts.append(f"Triage priority: {priority_res.label}.")
            explanation_parts.append(f"ANN Triage: {priority_res.explanation}")

        # 2. Logic description
        if logic_res:
            if logic_res.status == LogicStatus.ALLOWED:
                summary_parts.append("Policy authorization granted.")
                explanation_parts.append(f"Logic / KB: {logic_res.explanation}")
            elif logic_res.status == LogicStatus.DENIED:
                summary_parts.append("Request rejected by campus policy.")
                explanation_parts.append(
                    f"Logic / KB Rejection: {logic_res.explanation} (Reason: {logic_res.reason_code}). "
                    "Downstream resource allocation was blocked."
                )
            elif logic_res.status == LogicStatus.NEEDS_INFORMATION:
                summary_parts.append("Additional information required to establish eligibility.")
                missing = ", ".join(logic_res.missing_facts)
                explanation_parts.append(
                    f"Logic / KB Needs Info: {logic_res.explanation} Missing: [{missing}]."
                )

        # 3. Assignment description
        if assignment_res:
            if assignment_res.status == CSPStatus.ASSIGNED:
                alloc = assignment_res.assignments[0] if assignment_res.assignments else {}
                r_id = alloc.get("resource_id", "resource")
                s_id = alloc.get("slot_id", "slot")
                summary_parts.append(f"Allocated {r_id} at {s_id}.")
                explanation_parts.append(f"CSP Allocation: {assignment_res.explanation}")
            elif assignment_res.status == CSPStatus.NO_SOLUTION:
                summary_parts.append("No available slot/resource found.")
                explanation_parts.append(f"CSP Scheduler: {assignment_res.explanation}")

        # 4. Route description
        if route_res:
            if route_res.status == RouteStatus.FOUND:
                summary_parts.append(
                    f"Route found ({route_res.hop_count} hops, cost: {route_res.total_cost})."
                )
                path_str = " -> ".join(route_res.path)
                explanation_parts.append(
                    f"Navigation ({route_res.algorithm}): {path_str}. {route_res.explanation}"
                )
            elif route_res.status == RouteStatus.NO_ROUTE:
                summary_parts.append("Destination unreachable in campus graph.")
                explanation_parts.append(f"Navigation Failure: {route_res.explanation}")

        overall_summary = " ".join(summary_parts) if summary_parts else f"Request completed with status {status.value}."
        overall_explanation = " | ".join(explanation_parts) if explanation_parts else "All pipeline checks executed."

        return overall_summary, overall_explanation
