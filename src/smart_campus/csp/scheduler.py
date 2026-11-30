"""Campus resource scheduling service integrating CSP constraints with campus inventory.

Handles single-request resource bookings as well as complex multi-variable
scheduling problems with clashes and precedence constraints.
"""

from typing import Any, Dict, List, Optional
from smart_campus.csp.solver import (
    CSPProblem,
    CSPSolver,
    NotEqualConstraint,
    PrecedenceConstraint,
)
from smart_campus.domain.enums import CSPStatus
from smart_campus.domain.models import AssignmentResult, NormalizedRequest


class CSPScheduler:
    """Schedules campus resources subject to temporal, conflict, and capacity constraints."""

    def __init__(
        self,
        resource_data: Optional[Dict[str, Any]] = None,
        scheduling_problem_data: Optional[Dict[str, Any]] = None,
    ) -> None:
        """Initialize the scheduler with resource inventory and scheduling demo problem data."""
        self.resource_data = resource_data or {}
        self.scheduling_problem_data = scheduling_problem_data or {}
        self.solver = CSPSolver()

    def schedule_booking(self, request: NormalizedRequest) -> AssignmentResult:
        """Allocate a resource and slot for a single validated user booking request."""
        target_type = (request.resource_type or "").strip().lower()
        raw_slot = request.requested_slot.strip() if request.requested_slot else None
        
        # Map friendly UI slot names to canonical slot IDs
        slot_map = {
            "morning_slot_1": "S1",
            "morning_slot_2": "S2",
            "afternoon_slot_1": "S3",
            "afternoon_slot_2": "S4",
            "09:00-10:00": "S1",
            "10:00-11:00": "S2",
            "11:00-12:00": "S3",
            "12:00-13:00": "S4",
        }
        requested_slot = slot_map.get(raw_slot.lower(), raw_slot) if raw_slot else None

        resources = self.resource_data.get("resources", [])
        existing_bookings = self.resource_data.get("existing_bookings", [])

        # Build set of reserved (resource_id, slot_id) pairs
        booked_pairs = {
            (b.get("resource_id"), b.get("slot_id"))
            for b in existing_bookings
            if isinstance(b, dict)
        }

        # Filter candidate assignments
        candidate_values = []
        for r in resources:
            r_type = str(r.get("resource_type", "")).strip().lower()
            if target_type and r_type != target_type:
                continue

            r_id = str(r.get("resource_id"))
            campus_node = str(r.get("campus_node", "Main_Gate"))
            disp_name = str(r.get("display_name", r_id))
            avail_slots = list(r.get("available_slots", []))

            for s_id in avail_slots:
                if (r_id, s_id) in booked_pairs:
                    continue
                if requested_slot and s_id != requested_slot:
                    continue

                candidate_values.append(
                    {
                        "resource_id": r_id,
                        "slot_id": s_id,
                        "campus_node": campus_node,
                        "display_name": disp_name,
                        "resource_type": r_type,
                    }
                )

        if not candidate_values:
            explanation = (
                f"No available resource of type '{target_type}' found"
                + (f" for slot '{requested_slot}'" if requested_slot else "")
                + ". All matching candidate slots are booked or unavailable."
            )
            return AssignmentResult(
                status=CSPStatus.NO_SOLUTION,
                assignments=[],
                search_stats={"assignments_tried": 0, "backtracks": 0, "domain_prunes": 0},
                heuristics_used=self.solver.heuristics_used,
                explanation=explanation,
            )

        # Formulate as a 1-variable CSP problem
        var_name = f"BOOKING_{request.request_id}"
        problem = CSPProblem(
            variables=[var_name],
            domains={var_name: candidate_values},
            constraints=[],
        )

        solution = self.solver.solve(problem)

        if solution and var_name in solution:
            assignment_info = solution[var_name]
            stats = {
                "assignments_tried": self.solver.assignments_tried,
                "backtracks": self.solver.backtracks,
                "domain_prunes": self.solver.domain_prunes,
            }
            explanation = (
                f"Successfully allocated {assignment_info['display_name']} "
                f"({assignment_info['resource_id']}) at slot {assignment_info['slot_id']} "
                f"located at campus node '{assignment_info['campus_node']}'."
            )
            return AssignmentResult(
                status=CSPStatus.ASSIGNED,
                assignments=[assignment_info],
                search_stats=stats,
                heuristics_used=self.solver.heuristics_used,
                explanation=explanation,
            )

        return AssignmentResult(
            status=CSPStatus.NO_SOLUTION,
            assignments=[],
            search_stats={
                "assignments_tried": self.solver.assignments_tried,
                "backtracks": self.solver.backtracks,
                "domain_prunes": self.solver.domain_prunes,
            },
            heuristics_used=self.solver.heuristics_used,
            explanation="CSP solver proved the booking problem unsatisfiable under active constraints.",
        )

    def solve_multivariable_demo(
        self,
        problem_config: Optional[Dict[str, Any]] = None,
    ) -> AssignmentResult:
        """Solve the G1-G6 multi-variable scheduling problem from the assignment specification."""
        cfg = problem_config or self.scheduling_problem_data
        variables = list(cfg.get("variable_order", ["G1", "G2", "G3", "G4", "G5", "G6"]))
        slot_order = list(cfg.get("slot_order", ["S1", "S2", "S3", "S4"]))
        domains = {
            v: list(cfg.get("domains", {}).get(v, slot_order))
            for v in variables
        }

        constraints = []
        for ne in cfg.get("not_equal_constraints", []):
            constraints.append(
                NotEqualConstraint(
                    var1=ne["left"],
                    var2=ne["right"],
                    name=ne.get("label", "conflict"),
                )
            )

        for prec in cfg.get("precedence_constraints", []):
            constraints.append(
                PrecedenceConstraint(
                    before_var=prec["before"],
                    after_var=prec["after"],
                    slot_order=slot_order,
                    name=prec.get("label", "precedence"),
                )
            )

        problem = CSPProblem(
            variables=variables,
            domains=domains,
            constraints=constraints,
        )

        solution = self.solver.solve(problem)
        stats = {
            "assignments_tried": self.solver.assignments_tried,
            "backtracks": self.solver.backtracks,
            "domain_prunes": self.solver.domain_prunes,
        }

        if solution:
            assignment_list = [
                {"variable": var, "assigned_slot": solution[var]}
                for var in variables
            ]
            explanation = (
                f"CSP solver found a complete, conflict-free schedule for {len(variables)} activities "
                f"using MRV, degree tie-break, LCV, and Forward Checking."
            )
            return AssignmentResult(
                status=CSPStatus.ASSIGNED,
                assignments=assignment_list,
                search_stats=stats,
                heuristics_used=self.solver.heuristics_used,
                explanation=explanation,
            )

        return AssignmentResult(
            status=CSPStatus.NO_SOLUTION,
            assignments=[],
            search_stats=stats,
            heuristics_used=self.solver.heuristics_used,
            explanation="No valid assignment exists satisfying all conflict and precedence constraints.",
        )

    def solve_unsatisfiable_fixture(self) -> AssignmentResult:
        """Solve a known unsatisfiable problem fixture to verify NO_SOLUTION handling."""
        cfg = self.scheduling_problem_data.get("unsatisfiable_demo", {
            "domains": {"X1": ["S1"], "X2": ["S1"]},
            "not_equal_constraints": [{"left": "X1", "right": "X2", "label": "forced_conflict"}],
        })

        variables = list(cfg.get("domains", {}).keys())
        domains = {v: list(cfg["domains"][v]) for v in variables}
        constraints = [
            NotEqualConstraint(var1=ne["left"], var2=ne["right"], name=ne.get("label", "conflict"))
            for ne in cfg.get("not_equal_constraints", [])
        ]

        problem = CSPProblem(variables=variables, domains=domains, constraints=constraints)
        solution = self.solver.solve(problem)

        stats = {
            "assignments_tried": self.solver.assignments_tried,
            "backtracks": self.solver.backtracks,
            "domain_prunes": self.solver.domain_prunes,
        }

        return AssignmentResult(
            status=CSPStatus.NO_SOLUTION if solution is None else CSPStatus.ASSIGNED,
            assignments=[] if solution is None else [{"variable": v, "val": solution[v]} for v in variables],
            search_stats=stats,
            heuristics_used=self.solver.heuristics_used,
            explanation="Unsatisfiable fixture: domain wipeout under forced conflict constraint.",
        )

    def solve_multi_variable_problem(
        self,
        problem_config: Optional[Dict[str, Any]] = None,
        unsatisfiable: bool = False,
    ) -> AssignmentResult:
        """Solve multi-variable activity scheduling problem, optionally using unsatisfiable fixture."""
        if unsatisfiable:
            return self.solve_unsatisfiable_fixture()
        return self.solve_multivariable_demo(problem_config)
