"""Logic and Knowledge Base reasoning package for the Smart Campus AI System."""

from smart_campus.logic.engine import KnowledgeBase
from smart_campus.logic.facts import CourseFact, DemoUserFact, FactStore, PermissionFact

__all__ = [
    "KnowledgeBase",
    "FactStore",
    "DemoUserFact",
    "CourseFact",
    "PermissionFact",
]
