"""Domain models, enums, and error types for the Smart Campus AI System."""

from smart_campus.domain.enums import (
    CrowdLevel,
    CSPStatus,
    EligibilitySignal,
    ErrorCode,
    LogicStatus,
    OverallStatus,
    PriorityClass,
    RequestType,
    Role,
    RouteStatus,
    Severity,
)
from smart_campus.domain.errors import (
    ConfigurationError,
    RoutingError,
    SmartCampusError,
    ValidationError,
)
from smart_campus.domain.models import (
    AssignmentResult,
    ErrorDetail,
    FinalResponse,
    LogicResult,
    NormalizedRequest,
    PriorityResult,
    RouteResult,
)

__all__ = [
    "RequestType",
    "Role",
    "Severity",
    "CrowdLevel",
    "EligibilitySignal",
    "PriorityClass",
    "LogicStatus",
    "CSPStatus",
    "RouteStatus",
    "OverallStatus",
    "ErrorCode",
    "SmartCampusError",
    "ValidationError",
    "ConfigurationError",
    "RoutingError",
    "NormalizedRequest",
    "ErrorDetail",
    "PriorityResult",
    "LogicResult",
    "AssignmentResult",
    "RouteResult",
    "FinalResponse",
]
