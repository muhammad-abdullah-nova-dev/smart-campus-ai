"""Integration tests for the Request Router and Pipeline Orchestrator.

Verifies type-specific pipeline routing, exact module execution sequences,
and the strict allocation gate preventing CSP invocation on non-allowed logic verdicts.
"""

from unittest.mock import MagicMock
import pytest
from smart_campus.domain.enums import (
    CrowdLevel,
    LogicStatus,
    OverallStatus,
    PriorityClass,
    RequestType,
    Role,
    Severity,
)
from smart_campus.domain.models import NormalizedRequest, PriorityResult
from smart_campus.routing.orchestrator import RequestRouter


def test_pipeline_navigation_only(request_router: RequestRouter) -> None:
    """Test Navigation_Only pipeline: only Preprocessor, Router, Search, and Aggregator execute."""
    req = NormalizedRequest(
        request_id="ROUTE-01",
        user_id="user-01",
        role=Role.STUDENT,
        request_type=RequestType.NAVIGATION_ONLY,
        origin="Main_Gate",
        destination="Library",
        route_guidance_required=True,
    )
    res = request_router.execute(req)

    assert res.modules_executed == [
        "RequestPreprocessor",
        "RequestRouter",
        "SearchService",
        "ResponseAggregator",
    ]
    assert res.priority is None
    assert res.logic is None
    assert res.assignment is None
    assert res.route is not None
    assert res.status == OverallStatus.SUCCESS


def test_pipeline_eligibility_check(request_router: RequestRouter) -> None:
    """Test Eligibility_Check pipeline: only Preprocessor, Router, KnowledgeBase, and Aggregator execute."""
    req = NormalizedRequest(
        request_id="ELIG-01",
        user_id="demo-student-01",
        role=Role.STUDENT,
        request_type=RequestType.ELIGIBILITY_CHECK,
        requested_action="check_course_eligibility",
        course_id="AI101",
        program="SE",
        completed_prerequisites=["PRG101", "MATH101"],
    )
    res = request_router.execute(req)

    assert res.modules_executed == [
        "RequestPreprocessor",
        "RequestRouter",
        "KnowledgeBase",
        "ResponseAggregator",
    ]
    assert res.priority is None
    assert res.logic is not None
    assert res.logic.status == LogicStatus.ALLOWED
    assert res.assignment is None
    assert res.route is None
    assert res.status == OverallStatus.SUCCESS


def test_strict_allocation_gate_blocks_csp_on_denial(request_router: RequestRouter) -> None:
    """Spy test strictly verifying that CSP is NEVER invoked when Logic/KB returns DENIED."""
    # Student booking exam_hall is denied by policy
    req = NormalizedRequest(
        request_id="GATE-01",
        user_id="demo-student-01",
        role=Role.STUDENT,
        request_type=RequestType.BOOKING_OR_SCHEDULING,
        requested_action="book",
        resource_type="exam_hall",
        requires_allocation=True,
    )

    # Attach a spy mock to the scheduler to prove it is never called
    original_scheduler = request_router.csp_scheduler
    spy_scheduler = MagicMock()
    request_router.csp_scheduler = spy_scheduler

    try:
        res = request_router.execute(req)
        # Verify the CSP scheduler was NEVER called
        spy_scheduler.schedule_booking.assert_not_called()
        assert "CSPScheduler" not in res.modules_executed
        assert res.assignment is None
        assert res.logic.status == LogicStatus.DENIED
        assert res.status == OverallStatus.REJECTED
        assert any("CSP skipped" in dec for dec in res.routing_decisions)
    finally:
        request_router.csp_scheduler = original_scheduler


def test_urgent_priority_cannot_override_logic_denial(request_router: RequestRouter) -> None:
    """Test that an Urgent priority prediction from ANN cannot bypass a Logic/KB denial."""
    # Urgent service request where student tries to access an unauthorized resource
    req = NormalizedRequest(
        request_id="GATE-02",
        user_id="demo-student-01",
        role=Role.STUDENT,
        request_type=RequestType.URGENT_SERVICE_REQUEST,
        requested_action="book",
        resource_type="exam_hall",
        severity=Severity.CRITICAL,
        time_sensitivity=True,
        crowd_level=CrowdLevel.HIGH,
        distance=950.0,
        requires_allocation=True,
    )

    # Mock priority service to return an emphatic URGENT priority result
    original_priority = request_router.priority_service
    mock_priority = MagicMock()
    mock_priority.predict.return_value = PriorityResult(
        model="MockUrgent",
        label=PriorityClass.URGENT.value,
        binary_urgent=True,
        probabilities={"Urgent": 0.99},
        explanation="Forced urgent test prediction",
    )
    request_router.priority_service = mock_priority

    original_scheduler = request_router.csp_scheduler
    spy_scheduler = MagicMock()
    request_router.csp_scheduler = spy_scheduler

    try:
        res = request_router.execute(req)
        # Assert priority ran
        assert res.priority.label == "Urgent"
        # Assert logic denied
        assert res.logic.status == LogicStatus.DENIED
        # Assert CSP was STILL blocked despite Urgent priority!
        spy_scheduler.schedule_booking.assert_not_called()
        assert "CSPScheduler" not in res.modules_executed
        assert res.assignment is None
        assert res.status == OverallStatus.REJECTED
    finally:
        request_router.priority_service = original_priority
        request_router.csp_scheduler = original_scheduler


def test_pipeline_full_service_request_end_to_end(request_router: RequestRouter) -> None:
    """Test Full_Service_Request: executes ANN -> Logic/KB -> CSP -> Search in exact sequence."""
    req = NormalizedRequest(
        request_id="FULL-01",
        user_id="demo-student-01",
        role=Role.STUDENT,
        request_type=RequestType.FULL_SERVICE_REQUEST,
        requested_action="book",
        resource_type="study_room",
        requested_slot="S1",
        severity=Severity.HIGH,
        time_sensitivity=True,
        crowd_level=CrowdLevel.MODERATE,
        distance=400.0,
        origin="Main_Gate",
        route_guidance_required=True,
        requires_allocation=True,
    )
    res = request_router.execute(req)

    expected_modules = [
        "RequestPreprocessor",
        "RequestRouter",
        "PriorityService",
        "KnowledgeBase",
        "CSPScheduler",
        "SearchService",
        "ResponseAggregator",
    ]
    assert res.modules_executed == expected_modules
    assert res.priority is not None
    assert res.logic.status == LogicStatus.ALLOWED
    assert res.assignment.status.value == "ASSIGNED"
    assert res.route.status.value == "FOUND"
    assert res.status == OverallStatus.SUCCESS
