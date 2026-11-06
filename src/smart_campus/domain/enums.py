"""Domain enumeration types for the Smart Campus AI System.

Defines canonical enums for request types, user roles, priorities,
logic statuses, and error codes adhering to JSON contract schemas.
"""

from enum import Enum


class RequestType(str, Enum):
    """Canonical campus request types."""

    NAVIGATION_ONLY = "Navigation_Only"
    ELIGIBILITY_CHECK = "Eligibility_Check"
    BOOKING_OR_SCHEDULING = "Booking_or_Scheduling"
    URGENT_SERVICE_REQUEST = "Urgent_Service_Request"
    FULL_SERVICE_REQUEST = "Full_Service_Request"


class Role(str, Enum):
    """Canonical user roles on campus."""

    STUDENT = "Student"
    INSTRUCTOR = "Instructor"
    STAFF = "Staff"


class Severity(str, Enum):
    """Severity levels for campus incidents or service requests."""

    LOW = "low"
    MEDIUM = "medium"
    HIGH = "high"
    CRITICAL = "critical"


class CrowdLevel(str, Enum):
    """Crowd density levels at campus locations."""

    LOW = "low"
    MODERATE = "moderate"
    HIGH = "high"


class EligibilitySignal(str, Enum):
    """Non-authoritative eligibility signal used strictly as an ANN input feature."""

    ELIGIBLE = "eligible"
    INELIGIBLE = "ineligible"
    UNKNOWN = "unknown"


class PriorityClass(str, Enum):
    """Four-class priority labels predicted by the operational MLP model."""

    URGENT = "Urgent"
    HIGH = "High"
    NORMAL = "Normal"
    LOW = "Low"


class LogicStatus(str, Enum):
    """Outcomes produced by the Logic and Knowledge Base engine."""

    ALLOWED = "ALLOWED"
    DENIED = "DENIED"
    NEEDS_INFORMATION = "NEEDS_INFORMATION"
    NOT_APPLICABLE = "NOT_APPLICABLE"


class CSPStatus(str, Enum):
    """Outcomes produced by the Constraint Satisfaction Problem scheduler."""

    ASSIGNED = "ASSIGNED"
    NO_SOLUTION = "NO_SOLUTION"
    NOT_RUN = "NOT_RUN"


class RouteStatus(str, Enum):
    """Outcomes produced by the search and navigation routing engine."""

    FOUND = "FOUND"
    NO_ROUTE = "NO_ROUTE"
    NOT_RUN = "NOT_RUN"


class OverallStatus(str, Enum):
    """Overall terminal status codes for the aggregated final response."""

    SUCCESS = "SUCCESS"
    REJECTED = "REJECTED"
    NEEDS_INFORMATION = "NEEDS_INFORMATION"
    INVALID_REQUEST = "INVALID_REQUEST"
    NO_SOLUTION = "NO_SOLUTION"
    NO_ROUTE = "NO_ROUTE"
    PARTIAL_SUCCESS = "PARTIAL_SUCCESS"
    MODULE_ERROR = "MODULE_ERROR"


class ErrorCode(str, Enum):
    """Standardized error and warning codes across all system modules."""

    MISSING_FIELD = "MISSING_FIELD"
    INVALID_ENUM = "INVALID_ENUM"
    INVALID_NUMERIC_VALUE = "INVALID_NUMERIC_VALUE"
    UNKNOWN_NODE = "UNKNOWN_NODE"
    NO_ROUTE = "NO_ROUTE"
    ROLE_NOT_AUTHORIZED = "ROLE_NOT_AUTHORIZED"
    ELIGIBILITY_NOT_ESTABLISHED = "ELIGIBILITY_NOT_ESTABLISHED"
    NO_CSP_DOMAIN = "NO_CSP_DOMAIN"
    CSP_NO_SOLUTION = "CSP_NO_SOLUTION"
    ANN_TRAINING_FAILED = "ANN_TRAINING_FAILED"
    CONFIGURATION_INVALID = "CONFIGURATION_INVALID"
    UNEXPECTED_ERROR = "UNEXPECTED_ERROR"
