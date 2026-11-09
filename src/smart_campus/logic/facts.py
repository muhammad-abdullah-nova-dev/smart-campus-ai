"""Fact store for symbolic First-Order Logic reasoning in the Smart Campus AI System.

Maintains known facts about demo campus users, enrolled courses, prerequisites,
and resource permissions loaded from configuration.
"""

from dataclasses import dataclass, field
from typing import Any, Dict, List, Optional, Set


@dataclass
class DemoUserFact:
    """Fact representing a registered user profile in the campus demo directory."""

    user_id: str
    role: str
    active: bool = True
    program: Optional[str] = None
    enrolled_courses: List[str] = field(default_factory=list)
    completed_prerequisites: List[str] = field(default_factory=list)


@dataclass
class CourseFact:
    """Fact representing course requirements, prerequisites, and program restrictions."""

    course_id: str
    required_programs: List[str] = field(default_factory=list)
    prerequisites: List[str] = field(default_factory=list)


@dataclass
class PermissionFact:
    """Fact representing an explicit security policy entitlement rule."""

    rule_id: str
    role: str
    action: str
    resource_type: str
    effect: str
    reason: str


class FactStore:
    """In-memory fact repository supporting rule queries and entailment checks."""

    def __init__(self, policy_data: Optional[Dict[str, Any]] = None) -> None:
        """Initialize fact store with optional policy configuration dictionary."""
        self.users: Dict[str, DemoUserFact] = {}
        self.courses: Dict[str, CourseFact] = {}
        self.permissions: List[PermissionFact] = []
        self.staff_role_enabled: bool = True
        self.default_for_missing_permission: str = "deny"
        self.default_for_missing_fact: str = "needs_information"

        if policy_data:
            self.load_from_dict(policy_data)

    def load_from_dict(self, policy_data: Dict[str, Any]) -> None:
        """Populate facts from a validated policy dictionary."""
        self.staff_role_enabled = bool(policy_data.get("staff_role_enabled", True))
        self.default_for_missing_permission = str(
            policy_data.get("default_for_missing_permission", "deny")
        ).lower()
        self.default_for_missing_fact = str(
            policy_data.get("default_for_missing_required_fact", "needs_information")
        ).lower()

        # Load demo users
        self.users.clear()
        for u in policy_data.get("demo_users", []):
            user_fact = DemoUserFact(
                user_id=str(u.get("user_id")),
                role=str(u.get("role")),
                active=bool(u.get("active", True)),
                program=u.get("program"),
                enrolled_courses=list(u.get("enrolled_courses", [])),
                completed_prerequisites=list(u.get("completed_prerequisites", [])),
            )
            self.users[user_fact.user_id] = user_fact

        # Load courses
        self.courses.clear()
        for c in policy_data.get("courses", []):
            course_fact = CourseFact(
                course_id=str(c.get("course_id")),
                required_programs=list(c.get("required_programs", [])),
                prerequisites=list(c.get("prerequisites", [])),
            )
            self.courses[course_fact.course_id] = course_fact

        # Load permissions
        self.permissions.clear()
        for p in policy_data.get("permissions", []):
            perm_fact = PermissionFact(
                rule_id=str(p.get("rule_id")),
                role=str(p.get("role")),
                action=str(p.get("action")),
                resource_type=str(p.get("resource_type")),
                effect=str(p.get("effect", "allow")).lower(),
                reason=str(p.get("reason", "")),
            )
            self.permissions.append(perm_fact)

    def get_user(self, user_id: str) -> Optional[DemoUserFact]:
        """Lookup a user by user_id in the fact repository."""
        return self.users.get(user_id)

    def get_course(self, course_id: str) -> Optional[CourseFact]:
        """Lookup a course by course_id in the fact repository."""
        return self.courses.get(course_id)

    def find_matching_permission(
        self,
        role: str,
        action: str,
        resource_type: str,
    ) -> Optional[PermissionFact]:
        """Find an explicit permission fact matching role, action, and resource_type."""
        for perm in self.permissions:
            if (
                perm.role.lower() == role.lower()
                and perm.action.lower() == action.lower()
                and perm.resource_type.lower() == resource_type.lower()
            ):
                return perm
        return None
