"""Unit tests for payload validation, normalization, and request constraints.

Covers positive, negative, and boundary test cases for incoming request data,
ensuring invalid fields, illegal enums, and edge values are detected safely.
"""

import pytest

from smart_campus.domain.enums import ErrorCode, RequestType, Role
from smart_campus.domain.errors import ValidationError
from smart_campus.domain.models import NormalizedRequest
from smart_campus.preprocessing.validator import RequestPreprocessor


@pytest.mark.unit
class TestInputValidationUnit:
    """Test suite covering positive, negative, and boundary cases for request input validation."""

    def test_valid_navigation_request_normalization_positive(self) -> None:
        """Verify that a valid Navigation_Only payload is properly normalized with defaults."""
        preprocessor = RequestPreprocessor()
        raw_payload = {
            "user_id": "U-1001",
            "role": "Student",
            "request_type": "Navigation_Only",
            "origin": "Main_Gate",
            "destination": "Library",
        }
        normalized = preprocessor.normalize(raw_payload)
        assert isinstance(normalized, NormalizedRequest)
        assert normalized.request_type == RequestType.NAVIGATION_ONLY
        assert normalized.role == Role.STUDENT
        assert normalized.origin == "Main_Gate"
        assert normalized.destination == "Library"
        assert normalized.request_id.startswith("REQ-")

    def test_missing_request_type_raises_validation_error_negative(self) -> None:
        """Verify that omitting request_type immediately raises ValidationError."""
        preprocessor = RequestPreprocessor()
        raw_payload = {
            "user_id": "U-1001",
            "role": "Student",
            "origin": "Main_Gate",
        }
        with pytest.raises(ValidationError) as exc_info:
            preprocessor.normalize(raw_payload)
        assert exc_info.value.code == ErrorCode.MISSING_FIELD
        assert exc_info.value.field == "request_type"

    def test_invalid_enum_role_raises_validation_error_negative(self) -> None:
        """Verify that an illegal role name (e.g., GuestUser) is rejected, not silently mapped."""
        preprocessor = RequestPreprocessor()
        raw_payload = {
            "user_id": "U-1001",
            "role": "GuestUser",
            "request_type": "Navigation_Only",
            "origin": "Main_Gate",
            "destination": "Library",
        }
        with pytest.raises(ValidationError) as exc_info:
            preprocessor.normalize(raw_payload)
        assert exc_info.value.code == ErrorCode.INVALID_ENUM
        assert exc_info.value.field == "role"

    def test_navigation_without_destination_raises_error_boundary(self) -> None:
        """Verify boundary requirement: Navigation_Only requires both origin and destination."""
        preprocessor = RequestPreprocessor()
        raw_payload = {
            "user_id": "U-1001",
            "role": "Student",
            "request_type": "Navigation_Only",
            "origin": "Main_Gate",
        }
        with pytest.raises(ValidationError) as exc_info:
            preprocessor.normalize(raw_payload)
        assert exc_info.value.field == "destination"

    def test_booking_without_action_or_resource_raises_error_boundary(self) -> None:
        """Verify boundary requirement: Booking_or_Scheduling requires action and resource_type."""
        preprocessor = RequestPreprocessor()
        raw_payload = {
            "user_id": "U-1001",
            "role": "Student",
            "request_type": "Booking_or_Scheduling",
        }
        with pytest.raises(ValidationError) as exc_info:
            preprocessor.normalize(raw_payload)
        assert exc_info.value.field in ["requested_action", "resource_type"]

    def test_whitespace_and_casing_normalization_boundary(self) -> None:
        """Verify that user_id and string fields are stripped of extraneous whitespace."""
        preprocessor = RequestPreprocessor()
        raw_payload = {
            "user_id": "  U-1005  ",
            "role": "Student",
            "request_type": "Navigation_Only",
            "origin": "Main_Gate",
            "destination": "Library",
        }
        normalized = preprocessor.normalize(raw_payload)
        assert normalized.user_id == "U-1005"
        assert normalized.role == Role.STUDENT
