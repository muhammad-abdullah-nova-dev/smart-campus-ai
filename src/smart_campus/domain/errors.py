"""Structured exception types for the Smart Campus AI System.

Provides clear domain-specific exception hierarchy with structured error codes
and optional field-level context for graceful error handling.
"""

from typing import Optional
from smart_campus.domain.enums import ErrorCode


class SmartCampusError(Exception):
    """Base exception for all domain-specific errors in Smart Campus AI."""

    def __init__(
        self,
        message: str,
        code: ErrorCode = ErrorCode.UNEXPECTED_ERROR,
        field: Optional[str] = None,
    ) -> None:
        """Initialize the base SmartCampusError with a message, code, and optional field."""
        super().__init__(message)
        self.message = message
        self.code = code
        self.field = field

    def to_dict(self) -> dict:
        """Convert the exception details into a structured dictionary."""
        return {
            "code": self.code.value,
            "message": self.message,
            "field": self.field,
        }


class ValidationError(SmartCampusError):
    """Raised when request payload fails schema or business validation rules."""

    def __init__(
        self,
        message: str,
        code: ErrorCode = ErrorCode.MISSING_FIELD,
        field: Optional[str] = None,
    ) -> None:
        """Initialize ValidationError with validation-specific defaults."""
        super().__init__(message, code=code, field=field)


class ConfigurationError(SmartCampusError):
    """Raised when JSON configuration files are missing, malformed, or invalid."""

    def __init__(
        self,
        message: str,
        code: ErrorCode = ErrorCode.CONFIGURATION_INVALID,
        field: Optional[str] = None,
    ) -> None:
        """Initialize ConfigurationError with configuration-specific defaults."""
        super().__init__(message, code=code, field=field)


class RoutingError(SmartCampusError):
    """Raised when an invalid routing pipeline configuration or dispatch occurs."""

    def __init__(
        self,
        message: str,
        code: ErrorCode = ErrorCode.UNEXPECTED_ERROR,
        field: Optional[str] = None,
    ) -> None:
        """Initialize RoutingError with routing-specific defaults."""
        super().__init__(message, code=code, field=field)
