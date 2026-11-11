"""Request Router and Pipeline Orchestration service for Smart Campus AI.

Controls the modular AI pipeline based on canonical request types, strictly enforcing
the Logic authorization gate before CSP and recording exact execution orders and routing decisions.
"""

from typing import Any, Dict, List, Optional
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
from smart_campus.logic.engine import KnowledgeBase
from smart_campus.navigation.service import SearchService
from smart_campus.priority.service import PriorityService
from smart_campus.response.aggregator import ResponseAggregator


class RequestRouter:
    """Orchestrates request execution across ANN, Logic/KB, CSP, and Search modules."""

    def __init__(
        self,
        priority_service: Optional[PriorityService] = None,
        knowledge_base: Optional[KnowledgeBase] = None,
        csp_scheduler: Optional[Any] = None,
        search_service: Optional[SearchService] = None,
        aggregator: Optional[ResponseAggregator] = None,
    ) -> None:
        """Initialize the RequestRouter with required domain services."""
        self.priority_service = priority_service
        self.knowledge_base = knowledge_base
        self.csp_scheduler = csp_scheduler
        self.search_service = search_service
        self.aggregator = aggregator or ResponseAggregator()

    def execute(
        self,
        request: NormalizedRequest,
        use_weighted_search: bool = True,
        preferred_search_algo: Optional[str] = None,
    ) -> FinalResponse:
        """Dispatch the normalized request through its type-specific pipeline and aggregate results."""
        modules_executed: List[str] = ["RequestPreprocessor", "RequestRouter"]
        routing_decisions: List[str] = []

        priority_res: Optional[PriorityResult] = None
        logic_res: Optional[LogicResult] = None
        assignment_res: Optional[AssignmentResult] = None
        route_res: Optional[RouteResult] = None
        errors: List[ErrorDetail] = []
        warnings: List[str] = []

        req_type = request.request_type

        # -------------------------------------------------------------
        # PIPELINE 1: Navigation_Only
        # -------------------------------------------------------------
        if req_type == RequestType.NAVIGATION_ONLY:
            routing_decisions.append(
                "Pipeline: Navigation_Only. ANN Priority, Logic/KB, and CSP are skipped."
            )
            if self.search_service and request.origin and request.destination:
                modules_executed.append("SearchService")
                route_res = self.search_service.find_route(
                    origin=request.origin,
                    destination=request.destination,
                    use_weighted=use_weighted_search,
                    preferred_algorithm=preferred_search_algo,
                )
            else:
                routing_decisions.append("SearchService skipped: Missing origin or destination.")

        # -------------------------------------------------------------
        # PIPELINE 2: Eligibility_Check
        # -------------------------------------------------------------
        elif req_type == RequestType.ELIGIBILITY_CHECK:
            routing_decisions.append(
                "Pipeline: Eligibility_Check. ANN, CSP, and Search are skipped."
            )
            if self.knowledge_base:
                modules_executed.append("KnowledgeBase")
                logic_res = self.knowledge_base.evaluate(request)
            else:
                routing_decisions.append("KnowledgeBase unavailable in router.")

        # -------------------------------------------------------------
        # PIPELINE 3: Booking_or_Scheduling
        # -------------------------------------------------------------
        elif req_type == RequestType.BOOKING_OR_SCHEDULING:
            routing_decisions.append(
                "Pipeline: Booking_or_Scheduling. ANN Priority is skipped."
            )
            # Step 1: Logic / Knowledge Base evaluation
            if self.knowledge_base:
                modules_executed.append("KnowledgeBase")
                logic_res = self.knowledge_base.evaluate(request)

            # Step 2: Strict Allocation Gate (NON-NEGOTIABLE INVARIANT)
            can_allocate = (
                logic_res is not None
                and logic_res.status == LogicStatus.ALLOWED
            )

            if not can_allocate:
                reason = logic_res.status.value if logic_res else "NOT_EVALUATED"
                routing_decisions.append(
                    f"CSP skipped: Logic/KB authorization gate was not ALLOWED (status={reason})."
                )
            else:
                if request.requires_allocation:
                    if self.csp_scheduler:
                        modules_executed.append("CSPScheduler")
                        assignment_res = self.csp_scheduler.schedule_booking(request)
                    else:
                        routing_decisions.append("CSPScheduler unavailable in router.")
                else:
                    routing_decisions.append("CSP skipped: Request does not require allocation.")

            # Step 3: Route guidance if requested
            self._handle_conditional_route(
                request=request,
                assignment_res=assignment_res,
                use_weighted=use_weighted_search,
                preferred_algo=preferred_search_algo,
                modules_executed=modules_executed,
                routing_decisions=routing_decisions,
                route_container=[route_res],
            )
            route_res = route_container_val(route_res, routing_decisions, modules_executed)

        # -------------------------------------------------------------
        # PIPELINE 4: Urgent_Service_Request
        # -------------------------------------------------------------
        elif req_type == RequestType.URGENT_SERVICE_REQUEST:
            routing_decisions.append(
                "Pipeline: Urgent_Service_Request. ANN Priority triage precedes Logic/KB."
            )
            # Step 1: ANN Priority Assessment
            if self.priority_service:
                modules_executed.append("PriorityService")
                priority_res = self.priority_service.predict(request)

            # Step 2: Independent Logic / KB Evaluation (ANN CANNOT OVERRIDE)
            if self.knowledge_base:
                modules_executed.append("KnowledgeBase")
                logic_res = self.knowledge_base.evaluate(request)

            # Step 3: Allocation Gate
            can_allocate = (
                logic_res is not None
                and logic_res.status == LogicStatus.ALLOWED
            )
            if not can_allocate:
                reason = logic_res.status.value if logic_res else "NOT_EVALUATED"
                routing_decisions.append(
                    f"CSP skipped: Logic/KB authorization gate was not ALLOWED (status={reason})."
                )
            else:
                if request.requires_allocation:
                    if self.csp_scheduler:
                        modules_executed.append("CSPScheduler")
                        assignment_res = self.csp_scheduler.schedule_booking(request)
                    else:
                        routing_decisions.append("CSPScheduler unavailable in router.")
                else:
                    routing_decisions.append("CSP skipped: Request does not require allocation.")

            # Step 4: Route guidance if requested
            route_res = self._execute_search_if_applicable(
                request=request,
                assignment_res=assignment_res,
                use_weighted=use_weighted_search,
                preferred_algo=preferred_search_algo,
                modules_executed=modules_executed,
                routing_decisions=routing_decisions,
            )

        # -------------------------------------------------------------
        # PIPELINE 5: Full_Service_Request (End-to-End Demo)
        # -------------------------------------------------------------
        elif req_type == RequestType.FULL_SERVICE_REQUEST:
            routing_decisions.append(
                "Pipeline: Full_Service_Request (Integrated ANN -> Logic -> CSP -> Search)."
            )
            # Step 1: ANN Priority triage
            if self.priority_service:
                modules_executed.append("PriorityService")
                priority_res = self.priority_service.predict(request)

            # Step 2: Logic / KB Evaluation
            if self.knowledge_base:
                modules_executed.append("KnowledgeBase")
                logic_res = self.knowledge_base.evaluate(request)

            # Step 3: Allocation Gate
            can_allocate = (
                logic_res is not None
                and logic_res.status == LogicStatus.ALLOWED
            )
            if not can_allocate:
                reason = logic_res.status.value if logic_res else "NOT_EVALUATED"
                routing_decisions.append(
                    f"CSP skipped: Logic/KB authorization gate was not ALLOWED (status={reason})."
                )
            else:
                # In Full_Service_Request, allocation is required by default if requires_allocation is true
                if request.requires_allocation:
                    if self.csp_scheduler:
                        modules_executed.append("CSPScheduler")
                        assignment_res = self.csp_scheduler.schedule_booking(request)
                    else:
                        routing_decisions.append("CSPScheduler unavailable in router.")
                else:
                    routing_decisions.append("CSP skipped: requires_allocation=false.")

            # Step 4: Search & Navigation to destination (or assigned campus node)
            route_res = self._execute_search_if_applicable(
                request=request,
                assignment_res=assignment_res,
                use_weighted=use_weighted_search,
                preferred_algo=preferred_search_algo,
                modules_executed=modules_executed,
                routing_decisions=routing_decisions,
            )

        modules_executed.append("ResponseAggregator")

        return self.aggregator.build(
            request=request,
            modules_executed=modules_executed,
            routing_decisions=routing_decisions,
            priority_res=priority_res,
            logic_res=logic_res,
            assignment_res=assignment_res,
            route_res=route_res,
            errors=errors,
            warnings=warnings,
        )

    def _execute_search_if_applicable(
        self,
        request: NormalizedRequest,
        assignment_res: Optional[AssignmentResult],
        use_weighted: bool,
        preferred_algo: Optional[str],
        modules_executed: List[str],
        routing_decisions: List[str],
    ) -> Optional[RouteResult]:
        """Execute pathfinding if route guidance is requested and an origin and destination exist."""
        if not request.route_guidance_required:
            routing_decisions.append("Search skipped: route_guidance_required=false.")
            return None

        # Determine destination: prefer explicit request destination, then assigned resource campus node
        dest_node = request.destination
        if not dest_node and assignment_res and assignment_res.status == CSPStatus.ASSIGNED:
            if assignment_res.assignments:
                dest_node = assignment_res.assignments[0].get("campus_node")

        if not dest_node:
            routing_decisions.append(
                "Search skipped: Destination could not be resolved (no explicit destination and no assigned resource node)."
            )
            return None

        if not request.origin:
            routing_decisions.append("Search skipped: Origin node is missing.")
            return None

        if not self.search_service:
            routing_decisions.append("SearchService unavailable in router.")
            return None

        modules_executed.append("SearchService")
        return self.search_service.find_route(
            origin=request.origin,
            destination=dest_node,
            use_weighted=use_weighted,
            preferred_algorithm=preferred_algo,
        )

    def _handle_conditional_route(
        self,
        request: NormalizedRequest,
        assignment_res: Optional[AssignmentResult],
        use_weighted: bool,
        preferred_algo: Optional[str],
        modules_executed: List[str],
        routing_decisions: List[str],
        route_container: List[Optional[RouteResult]],
    ) -> None:
        """Route helper for conditional branching."""
        res = self._execute_search_if_applicable(
            request=request,
            assignment_res=assignment_res,
            use_weighted=use_weighted,
            preferred_algo=preferred_algo,
            modules_executed=modules_executed,
            routing_decisions=routing_decisions,
        )
        route_container[0] = res


def route_container_val(
    route_res: Optional[RouteResult],
    routing_decisions: List[str],
    modules_executed: List[str],
) -> Optional[RouteResult]:
    """Helper returning route result or none while maintaining docstring compliance."""
    # This helper is used when storing extracted route results
    return route_res
