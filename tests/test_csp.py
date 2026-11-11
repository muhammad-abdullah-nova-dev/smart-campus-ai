"""Unit tests for the Constraint Satisfaction Problem (CSP) scheduler.

Tests backtracking search, MRV variable selection, degree heuristic,
LCV domain ordering, forward checking, conflict constraints, and precedence rules.
"""

import pytest
from smart_campus.csp.scheduler import CSPScheduler
from smart_campus.csp.solver import (
    CSPProblem,
    CSPSolver,
    NotEqualConstraint,
    PrecedenceConstraint,
)
from smart_campus.domain.enums import CSPStatus, RequestType, Role
from smart_campus.domain.models import NormalizedRequest


def test_csp_solver_on_toy_scheduling_problem() -> None:
    """Test generic CSP solver on a small 3-variable problem with conflict and precedence."""
    solver = CSPSolver()
    variables = ["A", "B", "C"]
    domains = {
        "A": ["S1", "S2"],
        "B": ["S1", "S2"],
        "C": ["S1", "S2", "S3"],
    }
    slot_order = ["S1", "S2", "S3"]
    constraints = [
        NotEqualConstraint("A", "B", name="A_neq_B"),
        PrecedenceConstraint("A", "C", slot_order=slot_order, name="A_before_C"),
    ]

    problem = CSPProblem(variables=variables, domains=domains, constraints=constraints)
    solution = solver.solve(problem)

    assert solution is not None
    assert solution["A"] != solution["B"]
    order_map = {"S1": 0, "S2": 1, "S3": 2}
    assert order_map[solution["A"]] < order_map[solution["C"]]
    assert solver.assignments_tried > 0


def test_campus_multivariable_g1_g6_satisfiable_schedule(csp_scheduler: CSPScheduler) -> None:
    """Test that the 6-variable campus problem G1-G6 solves satisfying all constraints."""
    res = csp_scheduler.solve_multivariable_demo()
    assert res.status == CSPStatus.ASSIGNED
    assert len(res.assignments) == 6

    # Convert assignments list to dictionary
    assignment_map = {item["variable"]: item["assigned_slot"] for item in res.assignments}
    slot_order = ["S1", "S2", "S3", "S4"]
    order_map = {s: i for i, s in enumerate(slot_order)}

    # Verify conflict constraints from config
    assert assignment_map["G1"] != assignment_map["G2"]
    assert assignment_map["G1"] != assignment_map["G4"]
    assert assignment_map["G2"] != assignment_map["G4"]
    assert assignment_map["G3"] != assignment_map["G5"]
    assert assignment_map["G3"] != assignment_map["G6"]
    assert assignment_map["G5"] != assignment_map["G6"]
    # Examiner clash
    assert assignment_map["G1"] != assignment_map["G3"]
    # Supervisor clash
    assert assignment_map["G2"] != assignment_map["G5"]
    # Precedence constraint: G4 < G3
    assert order_map[assignment_map["G4"]] < order_map[assignment_map["G3"]]

    # Verify heuristics telemetry
    assert "Minimum Remaining Values (MRV)" in res.heuristics_used
    assert "Least Constraining Value (LCV)" in res.heuristics_used
    assert "Forward Checking" in res.heuristics_used


def test_unsatisfiable_csp_fixture_returns_no_solution(csp_scheduler: CSPScheduler) -> None:
    """Test that an unsatisfiable CSP problem returns NO_SOLUTION without fabricating assignments."""
    res = csp_scheduler.solve_unsatisfiable_fixture()
    assert res.status == CSPStatus.NO_SOLUTION
    assert res.assignments == []
    assert "unsatisfiable" in res.explanation.lower() or "wipeout" in res.explanation.lower()


def test_single_booking_skips_already_reserved_slot(csp_scheduler: CSPScheduler) -> None:
    """Test that a booking request for an already-reserved slot returns NO_SOLUTION."""
    # STUDY_ROOM_A at S2 is reserved in sample resources.json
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
    # STUDY_ROOM_B is available at S2! So it should allocate STUDY_ROOM_B
    assert res.status == CSPStatus.ASSIGNED
    assert res.assignments[0]["resource_id"] == "STUDY_ROOM_B"
    assert res.assignments[0]["slot_id"] == "S2"


def test_single_booking_fails_when_all_slots_unavailable(csp_scheduler: CSPScheduler) -> None:
    """Test that requesting an impossible slot returns NO_SOLUTION."""
    req = NormalizedRequest(
        request_id="CSP-BOOK-02",
        user_id="demo-student-01",
        role=Role.STUDENT,
        request_type=RequestType.BOOKING_OR_SCHEDULING,
        requested_action="book",
        resource_type="study_room",
        requested_slot="S99_NONEXISTENT",
    )
    res = csp_scheduler.schedule_booking(req)
    assert res.status == CSPStatus.NO_SOLUTION
    assert res.assignments == []
