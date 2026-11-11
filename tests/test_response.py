"""Unit tests for the Final Response Aggregator and Schema compliance.

Validates that responses strictly satisfy contracts/response.schema.json,
preserve partial outcomes, and never invent assignments on rejection.
"""

import json
from pathlib import Path
import jsonschema
import pytest
from smart_campus.domain.enums import (
    CSPStatus,
    LogicStatus,
    OverallStatus,
    RequestType,
    Role,
    RouteStatus,
)
from smart_campus.domain.models import (
    AssignmentResult,
    FinalResponse,
    LogicResult,
    NormalizedRequest,
    RouteResult,
)
from smart_campus.response.aggregator import ResponseAggregator


@pytest.fixture
def response_schema(project_root: Path) -> dict:
    """Fixture providing the parsed JSON schema from contracts/response.schema.json."""
    schema_path = project_root / "contracts" / "response.schema.json"
    with open(schema_path, "r", encoding="utf-8") as f:
        return json.load(f)


def test_response_conforms_to_json_schema(response_schema: dict) -> None:
    """Test that serialized FinalResponse strictly passes validation against the JSON schema."""
    aggregator = ResponseAggregator()
    req = NormalizedRequest(
        request_id="SCHEMA-01",
        user_id="user-01",
        role=Role.STUDENT,
        request_type=RequestType.NAVIGATION_ONLY,
        origin="Main_Gate",
        destination="AI_Lab",
    )
    route_res = RouteResult(
        status=RouteStatus.FOUND,
        algorithm="BFS",
        graph_type="unweighted",
        path=["Main_Gate", "AI_Lab"],
        total_cost=1.0,
        hop_count=1,
        expanded_nodes=["Main_Gate", "AI_Lab"],
        expanded_count=2,
        explanation="Shortest hop path.",
    )
    response = aggregator.build(
        request=req,
        modules_executed=["RequestPreprocessor", "RequestRouter", "SearchService", "ResponseAggregator"],
        routing_decisions=["ANN, Logic, CSP skipped."],
        route_res=route_res,
    )

    data = response.to_dict()
    # Validate against JSON Schema
    jsonschema.validate(instance=data, schema=response_schema)


def test_partial_success_when_csp_allocates_but_route_fails() -> None:
    """Test that when Logic/CSP succeed but Route fails, status is PARTIAL_SUCCESS and assignment is preserved."""
    aggregator = ResponseAggregator()
    req = NormalizedRequest(
        request_id="PARTIAL-01",
        user_id="user-01",
        role=Role.STUDENT,
        request_type=RequestType.BOOKING_OR_SCHEDULING,
        requires_allocation=True,
        route_guidance_required=True,
    )
    logic_res = LogicResult(
        status=LogicStatus.ALLOWED,
        explanation="Allowed by rule.",
    )
    assignment_res = AssignmentResult(
        status=CSPStatus.ASSIGNED,
        assignments=[{"resource_id": "STUDY_ROOM_A", "slot_id": "S1"}],
        explanation="Slot S1 assigned.",
    )
    route_res = RouteResult(
        status=RouteStatus.NO_ROUTE,
        path=[],
        expanded_count=5,
        explanation="Destination unreachable.",
    )

    response = aggregator.build(
        request=req,
        modules_executed=["RequestPreprocessor", "RequestRouter", "KnowledgeBase", "CSPScheduler", "SearchService", "ResponseAggregator"],
        routing_decisions=[],
        logic_res=logic_res,
        assignment_res=assignment_res,
        route_res=route_res,
    )

    assert response.status == OverallStatus.PARTIAL_SUCCESS
    assert response.assignment is not None
    assert response.assignment.status == CSPStatus.ASSIGNED
    assert response.route is not None
    assert response.route.status == RouteStatus.NO_ROUTE


def test_unexecuted_modules_remain_null() -> None:
    """Test that module result fields remain null when that module did not execute."""
    aggregator = ResponseAggregator()
    req = NormalizedRequest(
        request_id="NULL-01",
        user_id="user-01",
        role=Role.STUDENT,
        request_type=RequestType.ELIGIBILITY_CHECK,
    )
    logic_res = LogicResult(status=LogicStatus.ALLOWED, explanation="Eligible.")

    response = aggregator.build(
        request=req,
        modules_executed=["RequestPreprocessor", "RequestRouter", "KnowledgeBase", "ResponseAggregator"],
        routing_decisions=["ANN, CSP, Search skipped."],
        logic_res=logic_res,
    )

    data = response.to_dict()
    assert data["priority"] is None
    assert data["assignment"] is None
    assert data["route"] is None
    assert data["logic"] is not None
