"""Unit tests for the Logic and Knowledge Base reasoning module.

Tests deterministic rule evaluation, student and instructor permissions,
course prerequisite eligibility verification, and fail-closed security behavior.
"""

import pytest
from smart_campus.domain.enums import LogicStatus, RequestType, Role
from smart_campus.domain.models import LogicResult, NormalizedRequest
from smart_campus.logic.engine import KnowledgeBase


def test_allowed_student_study_room_booking(knowledge_base: KnowledgeBase) -> None:
    """Test that a Student is allowed to book a study_room under rule L-010."""
    req = NormalizedRequest(
        request_id="L-TEST-01",
        user_id="demo-student-01",
        role=Role.STUDENT,
        request_type=RequestType.BOOKING_OR_SCHEDULING,
        requested_action="book",
        resource_type="study_room",
    )
    result = knowledge_base.evaluate(req)
    assert isinstance(result, LogicResult)
    assert result.status == LogicStatus.ALLOWED
    assert result.authorized is True
    assert "L-010" in result.matched_rules
    assert result.reason_code == "PERMISSION_GRANTED"
    assert len(result.facts_used) > 0


def test_denied_student_exam_hall_booking(knowledge_base: KnowledgeBase) -> None:
    """Test that a Student is denied booking an exam_hall due to lack of permission."""
    req = NormalizedRequest(
        request_id="L-TEST-02",
        user_id="demo-student-01",
        role=Role.STUDENT,
        request_type=RequestType.BOOKING_OR_SCHEDULING,
        requested_action="book",
        resource_type="exam_hall",
    )
    result = knowledge_base.evaluate(req)
    assert result.status == LogicStatus.DENIED
    assert result.authorized is False
    assert result.reason_code == "ROLE_NOT_AUTHORIZED"
    assert "exam_hall" in result.explanation


def test_allowed_instructor_exam_hall_booking(knowledge_base: KnowledgeBase) -> None:
    """Test that an Instructor is allowed to book an exam_hall under rule L-020."""
    req = NormalizedRequest(
        request_id="L-TEST-03",
        user_id="demo-instructor-01",
        role=Role.INSTRUCTOR,
        request_type=RequestType.BOOKING_OR_SCHEDULING,
        requested_action="book",
        resource_type="exam_hall",
    )
    result = knowledge_base.evaluate(req)
    assert result.status == LogicStatus.ALLOWED
    assert result.authorized is True
    assert "L-020" in result.matched_rules
    assert result.reason_code == "PERMISSION_GRANTED"


def test_course_eligibility_fully_satisfied(knowledge_base: KnowledgeBase) -> None:
    """Test that student with completed prerequisites and valid program is ALLOWED for AI101."""
    req = NormalizedRequest(
        request_id="L-TEST-04",
        user_id="demo-student-01",
        role=Role.STUDENT,
        request_type=RequestType.ELIGIBILITY_CHECK,
        requested_action="check_course_eligibility",
        course_id="AI101",
        program="SE",
        completed_prerequisites=["PRG101", "MATH101"],
    )
    result = knowledge_base.evaluate(req)
    assert result.status == LogicStatus.ALLOWED
    assert result.eligible is True
    assert result.reason_code == "ELIGIBILITY_CONFIRMED"
    assert "AI101" in result.explanation


def test_course_eligibility_missing_prerequisites_returns_needs_information(
    knowledge_base: KnowledgeBase,
) -> None:
    """Test that student missing prerequisites returns NEEDS_INFORMATION with missing facts listed."""
    req = NormalizedRequest(
        request_id="L-TEST-05",
        user_id="demo-student-01",
        role=Role.STUDENT,
        request_type=RequestType.ELIGIBILITY_CHECK,
        requested_action="check_course_eligibility",
        course_id="AI201",  # Requires AI101 and MATH101
        program="CS",
        completed_prerequisites=["MATH101"],  # Missing AI101
    )
    result = knowledge_base.evaluate(req)
    assert result.status == LogicStatus.NEEDS_INFORMATION
    assert result.eligible is False
    assert result.reason_code == "MISSING_PREREQUISITE_FACTS"
    assert "prerequisite_AI101" in result.missing_facts


def test_missing_course_id_returns_needs_information(knowledge_base: KnowledgeBase) -> None:
    """Test that an eligibility query without a course_id returns NEEDS_INFORMATION."""
    req = NormalizedRequest(
        request_id="L-TEST-06",
        user_id="demo-student-01",
        role=Role.STUDENT,
        request_type=RequestType.ELIGIBILITY_CHECK,
        requested_action="check_course_eligibility",
        course_id=None,
    )
    result = knowledge_base.evaluate(req)
    assert result.status == LogicStatus.NEEDS_INFORMATION
    assert "course_id" in result.missing_facts
    assert result.reason_code == "MISSING_COURSE_ID"


def test_unknown_action_defaults_to_fail_closed_denial(knowledge_base: KnowledgeBase) -> None:
    """Test that undefined permissions result in strict fail-closed DENIED."""
    req = NormalizedRequest(
        request_id="L-TEST-07",
        user_id="demo-student-01",
        role=Role.STUDENT,
        request_type=RequestType.BOOKING_OR_SCHEDULING,
        requested_action="demolish_building",
        resource_type="admin_block",
    )
    result = knowledge_base.evaluate(req)
    assert result.status == LogicStatus.DENIED
    assert result.authorized is False
    assert result.reason_code == "ROLE_NOT_AUTHORIZED"
