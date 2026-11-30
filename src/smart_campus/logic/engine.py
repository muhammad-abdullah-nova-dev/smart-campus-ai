"""Logical inference and rule reasoning engine for the Smart Campus AI System.

Evaluates security permissions, course eligibility, and resource access rules
with full explanation traces and strict fail-closed enforcement.
"""

from typing import Any, Dict, List, Optional
from smart_campus.domain.enums import LogicStatus, RequestType, Role
from smart_campus.domain.models import LogicResult, NormalizedRequest
from smart_campus.logic.facts import FactStore


class KnowledgeBase:
    """Symbolic rule-based reasoning engine verifying eligibility and access authorization."""

    def __init__(self, policy_data: Optional[Dict[str, Any]] = None) -> None:
        """Initialize the KnowledgeBase with policy rules and campus facts."""
        self.fact_store = FactStore(policy_data)

    def evaluate(self, request: NormalizedRequest) -> LogicResult:
        """Evaluate a normalized service request against configured policy rules and facts."""
        # 1. Navigation_Only requests do not require logic evaluation in standard pipeline
        if request.request_type == RequestType.NAVIGATION_ONLY:
            return LogicResult(
                status=LogicStatus.NOT_APPLICABLE,
                eligible=None,
                authorized=None,
                matched_rules=[],
                facts_used=[],
                reason_code="NAVIGATION_BYPASS",
                explanation="Navigation-only requests bypass Logic/KB evaluation in the standard pipeline.",
                missing_facts=[],
            )

        # 2. Check if Staff role is disabled in configuration
        if request.role == Role.STAFF and not self.fact_store.staff_role_enabled:
            return LogicResult(
                status=LogicStatus.DENIED,
                eligible=False,
                authorized=False,
                matched_rules=[],
                facts_used=["Role(Staff)"],
                reason_code="STAFF_ROLE_DISABLED",
                explanation="The Staff role is currently disabled in system configuration.",
                missing_facts=[],
            )

        # 3. Retrieve user fact if registered
        user_fact = self.fact_store.get_user(request.user_id)
        facts_used: List[str] = [f"Role({request.role.value})"]
        if user_fact:
            facts_used.append(f"User({user_fact.user_id})")
            if user_fact.active:
                facts_used.append("ActiveUser(true)")
            else:
                return LogicResult(
                    status=LogicStatus.DENIED,
                    eligible=False,
                    authorized=False,
                    matched_rules=["L-002"],
                    facts_used=facts_used,
                    reason_code="USER_INACTIVE",
                    explanation=f"User '{request.user_id}' is marked inactive in campus records.",
                    missing_facts=[],
                )

        # 4. Handle Course Eligibility Checks vs General Resource Access Checks
        is_course_eligibility = (
            request.requested_action == "check_course_eligibility"
            or (request.request_type == RequestType.ELIGIBILITY_CHECK and (request.course_id or request.resource_type == "course"))
        )
        if is_course_eligibility:
            return self._evaluate_course_eligibility(request, user_fact, facts_used)

        # 5. Handle General Resource Access / Booking / Service Authorization
        return self._evaluate_resource_permission(request, facts_used)

    def _evaluate_course_eligibility(
        self,
        request: NormalizedRequest,
        user_fact: Any,
        facts_used: List[str],
    ) -> LogicResult:
        """Evaluate course prerequisite and program requirements for an eligibility check."""
        role_str = request.role.value
        action = request.requested_action or "check_course_eligibility"
        resource_type = request.resource_type or "course"

        # Check role permission to perform eligibility query
        perm = self.fact_store.find_matching_permission(role_str, action, resource_type)
        if not perm or perm.effect != "allow":
            return LogicResult(
                status=LogicStatus.DENIED,
                eligible=False,
                authorized=False,
                matched_rules=[],
                facts_used=facts_used,
                reason_code="ROLE_NOT_AUTHORIZED",
                explanation=f"Role '{role_str}' is not authorized to query course eligibility.",
                missing_facts=[],
            )

        matched_rules = [perm.rule_id]
        facts_used.append(f"Action({action})")
        facts_used.append(f"ResourceType({resource_type})")

        # Must specify a course_id
        if not request.course_id:
            return LogicResult(
                status=LogicStatus.NEEDS_INFORMATION,
                eligible=None,
                authorized=True,
                matched_rules=matched_rules,
                facts_used=facts_used,
                reason_code="MISSING_COURSE_ID",
                explanation="Course ID must be specified to evaluate enrollment eligibility.",
                missing_facts=["course_id"],
            )

        course_id = request.course_id.strip()
        course_fact = self.fact_store.get_course(course_id)
        if not course_fact:
            return LogicResult(
                status=LogicStatus.DENIED,
                eligible=False,
                authorized=True,
                matched_rules=matched_rules,
                facts_used=facts_used + [f"Course({course_id})"],
                reason_code="COURSE_NOT_FOUND",
                explanation=f"Course '{course_id}' is not recognized in the campus academic catalog.",
                missing_facts=[],
            )

        facts_used.append(f"CourseRequirements({course_id})")

        # Determine user program
        user_program = (
            request.program
            or (user_fact.program if user_fact else None)
        )
        if course_fact.required_programs:
            if not user_program:
                return LogicResult(
                    status=LogicStatus.NEEDS_INFORMATION,
                    eligible=None,
                    authorized=True,
                    matched_rules=matched_rules,
                    facts_used=facts_used,
                    reason_code="MISSING_PROGRAM_FACT",
                    explanation=f"Academic program information is required to evaluate eligibility for '{course_id}'.",
                    missing_facts=["program"],
                )
            facts_used.append(f"ProgramOf({user_program})")
            if user_program not in course_fact.required_programs:
                return LogicResult(
                    status=LogicStatus.DENIED,
                    eligible=False,
                    authorized=True,
                    matched_rules=matched_rules,
                    facts_used=facts_used,
                    reason_code="PROGRAM_INELIGIBLE",
                    explanation=(
                        f"Program '{user_program}' does not satisfy degree requirements for '{course_id}'. "
                        f"Eligible programs: {course_fact.required_programs}."
                    ),
                    missing_facts=[],
                )

        # Determine completed prerequisites
        completed = set(request.completed_prerequisites)
        if user_fact and user_fact.completed_prerequisites:
            completed.update(user_fact.completed_prerequisites)

        missing_prereqs = [p for p in course_fact.prerequisites if p not in completed]
        if missing_prereqs:
            for p in course_fact.prerequisites:
                if p in completed:
                    facts_used.append(f"CompletedPrerequisite({p})")
            return LogicResult(
                status=LogicStatus.NEEDS_INFORMATION,
                eligible=False,
                authorized=True,
                matched_rules=matched_rules,
                facts_used=facts_used,
                reason_code="MISSING_PREREQUISITE_FACTS",
                explanation=(
                    f"Eligibility not established for '{course_id}'. "
                    f"Missing completed prerequisite(s): {missing_prereqs}."
                ),
                missing_facts=[f"prerequisite_{p}" for p in missing_prereqs],
            )

        for p in course_fact.prerequisites:
            facts_used.append(f"CompletedPrerequisite({p})")

        return LogicResult(
            status=LogicStatus.ALLOWED,
            eligible=True,
            authorized=True,
            matched_rules=matched_rules,
            facts_used=facts_used,
            reason_code="ELIGIBILITY_CONFIRMED",
            explanation=f"All prerequisites and academic requirements for '{course_id}' are verified.",
            missing_facts=[],
        )

    def _evaluate_resource_permission(
        self,
        request: NormalizedRequest,
        facts_used: List[str],
    ) -> LogicResult:
        """Evaluate role authorization to book or access a campus resource."""
        role_str = request.role.value
        action = request.requested_action or "access"
        resource_type = request.resource_type or "general_facility"

        facts_used.append(f"Action({action})")
        facts_used.append(f"ResourceType({resource_type})")

        perm = self.fact_store.find_matching_permission(role_str, action, resource_type)

        if perm is not None and perm.effect == "allow":
            return LogicResult(
                status=LogicStatus.ALLOWED,
                eligible=True,
                authorized=True,
                matched_rules=[perm.rule_id],
                facts_used=facts_used,
                reason_code="PERMISSION_GRANTED",
                explanation=perm.reason,
                missing_facts=[],
            )

        if perm is not None and perm.effect == "deny":
            return LogicResult(
                status=LogicStatus.DENIED,
                eligible=False,
                authorized=False,
                matched_rules=[perm.rule_id],
                facts_used=facts_used,
                reason_code="PERMISSION_EXPLICITLY_DENIED",
                explanation=perm.reason or f"Policy rule {perm.rule_id} explicitly denies access.",
                missing_facts=[],
            )

        # Fail-closed: missing permission results in denial
        explanation = (
            f"Rule evaluation failed for tuple (role={role_str}, action={action}, resource_type={resource_type}). "
            "Under fail-closed security policy, missing permission is denied."
        )
        return LogicResult(
            status=LogicStatus.DENIED,
            eligible=False,
            authorized=False,
            matched_rules=[],
            facts_used=facts_used,
            reason_code="ROLE_NOT_AUTHORIZED",
            explanation=explanation,
            missing_facts=[],
        )
