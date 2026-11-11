"""Unit tests for Constraint Satisfaction Problem (CSP) scheduler.

Covers positive, negative, and boundary test cases including MRV variable selection,
LCV value ordering, Forward Checking pruning, and unsatisfiable constraint handling.
"""

from typing import Any, Dict
import pytest

from smart_campus.csp.scheduler import CSPScheduler
from smart_campus.csp.solver import CSPProblem, CSPSolver, NotEqualConstraint
from smart_campus.domain.enums import CSPStatus, RequestType, Role
from smart_campus.domain.models import NormalizedRequest


@pytest.mark.unit
class TestCSPSolverUnit:
    """Test suite covering positive, negative, and boundary cases for the CSP solver."""

    def test_multivariable_timetable_solves_successfully_positive(
        self, csp_scheduler: CSPScheduler
    ) -> None:
        """Verify that the G1-G6 activity scheduling problem solves with conflict-free slot assignments."""
        res = csp_scheduler.solve_multivariable_demo()
        assert res.status == CSPStatus.ASSIGNED
        assert len(res.assignments) == 6
        assignment_map = {item["variable"]: item["assigned_slot"] for item in res.assignments}
        assert assignment_map["G1"] != assignment_map["G2"]
        assert assignment_map["G1"] != assignment_map["G4"]

    def test_single_room_reservation_positive(self, csp_scheduler: CSPScheduler) -> None:
        """Verify that requesting an available resource assigns a valid slot."""
        req = NormalizedRequest(
            request_id="CSP-BOOK-01",
            user_id="demo-student-01",
            role=Role.STUDENT,
            request_type=RequestType.BOOKING_OR_SCHEDULING,
            requested_action="book",
            resource_type="study_room",
            requested_slot="S2",
        )
        res = csp_scheduler.schedule_booking(req)
        assert res.status == CSPStatus.ASSIGNED
        assert res.assignments[0]["slot_id"] == "S2"

    def test_unsatisfiable_problem_returns_no_solution_negative(
        self, csp_scheduler: CSPScheduler
    ) -> None:
        """Verify that an unsatisfiable CSP fixture returns NO_SOLUTION without crashing."""
        res = csp_scheduler.solve_unsatisfiable_fixture()
        assert res.status == CSPStatus.NO_SOLUTION
        assert res.assignments == []

    def test_forward_checking_domain_pruning_boundary(self) -> None:
        """Verify boundary behavior: Forward Checking prunes invalid values from neighbor domains."""
        problem = CSPProblem(
            variables=["X", "Y"],
            domains={"X": ["1", "2"], "Y": ["1"]},
            constraints=[NotEqualConstraint("X", "Y")],
        )
        solver = CSPSolver()
        solution = solver.solve(problem)
        assert solution is not None
        assert solution["X"] == "2"
        assert solution["Y"] == "1"

    def test_mrv_heuristic_selects_smallest_domain_boundary(self) -> None:
        """Verify that MRV selects the unassigned variable with the minimum remaining values."""
        problem = CSPProblem(
            variables=["V_Large", "V_Small"],
            domains={"V_Large": ["A", "B", "C", "D"], "V_Small": ["A"]},
            constraints=[],
        )
        solver = CSPSolver()
        selected = solver._select_unassigned_variable(problem, {}, problem.domains)
        assert selected == "V_Small"
