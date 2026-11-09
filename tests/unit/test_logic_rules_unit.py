"""Unit tests for First-Order Logic reasoning engine and policy verification.

Covers positive, negative, and boundary test cases for campus security policies,
role authorization, prerequisite satisfaction, and fail-closed security logic.
"""

import pytest

from smart_campus.domain.enums import LogicStatus, RequestType, Role
from smart_campus.domain.models import LogicResult, NormalizedRequest
from smart_campus.logic.engine import KnowledgeBase


@pytest.mark.unit
class TestLogicRulesUnit:
    """Test suite covering positive, negative, and boundary cases for logic rules."""

    def test_student_study_room_allowed_positive(self, knowledge_base: KnowledgeBase) -> None:
        """Verify that a Student booking a study_room is allowed under policy rule L-010."""
        req = NormalizedRequest(
            request_id="REQ-UNIT-01",
            user_id="demo-student-01",
            role=Role.STUDENT,
            request_type=RequestType.BOOKING_OR_SCHEDULING,
            requested_action="book",
            resource_type="study_room",
        )
        decision = knowledge_base.evaluate(req)
        assert isinstance(decision, LogicResult)
        assert decision.status == LogicStatus.ALLOWED
        assert "L-010" in decision.matched_rules

    def test_instructor_exam_hall_booking_allowed_positive(self, knowledge_base: KnowledgeBase) -> None:
        """Verify that an Instructor is authorized to book an exam hall under rule L-020."""
        req = NormalizedRequest(
            request_id="REQ-UNIT-02",
            user_id="demo-instructor-01",
            role=Role.INSTRUCTOR,
            request_type=RequestType.BOOKING_OR_SCHEDULING,
            requested_action="book",
            resource_type="exam_hall",
        )
        decision = knowledge_base.evaluate(req)
        assert isinstance(decision, LogicResult)
        assert decision.status == LogicStatus.ALLOWED
        assert "L-020" in decision.matched_rules

    def test_course_prerequisites_fully_satisfied_positive(self, knowledge_base: KnowledgeBase) -> None:
        """Verify that a student meeting course prerequisites is eligible for AI101."""
        req = NormalizedRequest(
            request_id="REQ-UNIT-03",
            user_id="demo-student-01",
            role=Role.STUDENT,
            request_type=RequestType.ELIGIBILITY_CHECK,
            requested_action="check_course_eligibility",
            course_id="AI101",
            program="SE",
            completed_prerequisites=["PRG101", "MATH101"],
        )
        decision = knowledge_base.evaluate(req)
        assert decision.status == LogicStatus.ALLOWED
        assert decision.eligible is True
        assert decision.reason_code == "ELIGIBILITY_CONFIRMED"

    def test_student_exam_hall_booking_denied_negative(self, knowledge_base: KnowledgeBase) -> None:
        """Verify that a Student attempting to book an exam hall is denied under fail-closed security."""
        req = NormalizedRequest(
            request_id="REQ-UNIT-04",
            user_id="demo-student-01",
            role=Role.STUDENT,
            request_type=RequestType.BOOKING_OR_SCHEDULING,
            requested_action="book",
            resource_type="exam_hall",
        )
        decision = knowledge_base.evaluate(req)
        assert decision.status == LogicStatus.DENIED
        assert decision.authorized is False
        assert decision.reason_code == "ROLE_NOT_AUTHORIZED"

    def test_missing_course_prerequisite_returns_needs_information_boundary(
        self, knowledge_base: KnowledgeBase
    ) -> None:
        """Verify that an unfulfilled prerequisite transitions to NEEDS_INFORMATION."""
        req = NormalizedRequest(
            request_id="REQ-UNIT-05",
            user_id="demo-student-01",
            role=Role.STUDENT,
            request_type=RequestType.ELIGIBILITY_CHECK,
            requested_action="check_course_eligibility",
            course_id="AI201",
            program="CS",
            completed_prerequisites=["MATH101"],
        )
        decision = knowledge_base.evaluate(req)
        assert decision.status == LogicStatus.NEEDS_INFORMATION
        assert decision.eligible is False
        assert decision.reason_code == "MISSING_PREREQUISITE_FACTS"
        assert "prerequisite_AI101" in decision.missing_facts

    def test_missing_course_id_returns_needs_information_boundary(
        self, knowledge_base: KnowledgeBase
    ) -> None:
        """Verify that omitting course_id on an eligibility check returns NEEDS_INFORMATION under rule L-001."""
        req = NormalizedRequest(
            request_id="REQ-UNIT-06",
            user_id="demo-student-01",
            role=Role.STUDENT,
            request_type=RequestType.ELIGIBILITY_CHECK,
            requested_action="check_course_eligibility",
            course_id=None,
        )
        decision = knowledge_base.evaluate(req)
        assert decision.status == LogicStatus.NEEDS_INFORMATION
        assert "L-001" in decision.matched_rules

    def test_unknown_arbitrary_action_defaults_to_fail_closed_denial_boundary(
        self, knowledge_base: KnowledgeBase
    ) -> None:
        """Verify fail-closed security: unconfigured action/resource tuples must default to DENIED."""
        req = NormalizedRequest(
            request_id="REQ-UNIT-07",
            user_id="demo-student-01",
            role=Role.STUDENT,
            request_type=RequestType.BOOKING_OR_SCHEDULING,
            requested_action="modify_security_firewall",
            resource_type="server_room",
        )
        decision = knowledge_base.evaluate(req)
        assert decision.status == LogicStatus.DENIED
        assert decision.authorized is False
        assert decision.reason_code == "ROLE_NOT_AUTHORIZED"
