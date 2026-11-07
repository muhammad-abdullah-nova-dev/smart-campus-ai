"""Unit tests for the Input Preprocessing and Feature Encoding module.

Validates normalization of canonical request fields, strict enum rejections,
conditional validation rules, and the 7-feature ANN encoding vector.
"""

import numpy as np
import pytest
from smart_campus.domain.enums import (
    CrowdLevel,
    EligibilitySignal,
    ErrorCode,
    RequestType,
    Role,
    Severity,
)
from smart_campus.domain.errors import ValidationError
from smart_campus.domain.models import NormalizedRequest
from smart_campus.preprocessing.encoder import (
    FEATURE_NAMES,
    encode_request,
    encode_scalar_features,
    get_feature_names,
)
from smart_campus.preprocessing.validator import RequestPreprocessor


def test_valid_request_normalization() -> None:
    """Test that a well-formed dictionary normalizes cleanly into a NormalizedRequest."""
    preprocessor = RequestPreprocessor()
    payload = {
        "request_type": "Navigation_Only",
        "role": "Student",
        "origin": "Main_Gate",
        "destination": "AI_Lab",
        "severity": "high",
        "time_sensitivity": True,
        "crowd_level": "low",
        "distance": 320.5,
    }
    req = preprocessor.normalize(payload)
    assert isinstance(req, NormalizedRequest)
    assert req.request_type == RequestType.NAVIGATION_ONLY
    assert req.role == Role.STUDENT
    assert req.origin == "Main_Gate"
    assert req.destination == "AI_Lab"
    assert req.severity == Severity.HIGH
    assert req.time_sensitivity is True
    assert req.crowd_level == CrowdLevel.LOW
    assert req.distance == 320.5


def test_missing_request_type_raises_validation_error() -> None:
    """Test that missing request_type raises ValidationError with MISSING_FIELD code."""
    preprocessor = RequestPreprocessor()
    with pytest.raises(ValidationError) as exc_info:
        preprocessor.normalize({"role": "Student"})
    assert exc_info.value.code == ErrorCode.MISSING_FIELD
    assert exc_info.value.field == "request_type"


def test_unknown_enum_is_rejected_not_silently_mapped() -> None:
    """Test that unknown enum strings raise INVALID_ENUM and are not silently transformed."""
    preprocessor = RequestPreprocessor()
    with pytest.raises(ValidationError) as exc_info:
        preprocessor.normalize({"request_type": "Teleportation_Service", "role": "Student"})
    assert exc_info.value.code == ErrorCode.INVALID_ENUM
    assert exc_info.value.field == "request_type"

    with pytest.raises(ValidationError) as exc_info_role:
        preprocessor.normalize({"request_type": "Navigation_Only", "role": "Visitor_Astronaut"})
    assert exc_info_role.value.code == ErrorCode.INVALID_ENUM
    assert exc_info_role.value.field == "role"


def test_invalid_distance_raises_numeric_error() -> None:
    """Test that negative, infinite, or non-numeric distance raises INVALID_NUMERIC_VALUE."""
    preprocessor = RequestPreprocessor()
    base = {"request_type": "Navigation_Only", "role": "Student", "origin": "A", "destination": "B"}

    with pytest.raises(ValidationError) as exc_info:
        preprocessor.normalize({**base, "distance": -42.0})
    assert exc_info.value.code == ErrorCode.INVALID_NUMERIC_VALUE

    with pytest.raises(ValidationError) as exc_nan:
        preprocessor.normalize({**base, "distance": float("nan")})
    assert exc_nan.value.code == ErrorCode.INVALID_NUMERIC_VALUE

    with pytest.raises(ValidationError) as exc_str:
        preprocessor.normalize({**base, "distance": "far_away"})
    assert exc_str.value.code == ErrorCode.INVALID_NUMERIC_VALUE


def test_navigation_only_requires_origin_and_destination() -> None:
    """Test that Navigation_Only requests require both origin and destination endpoints."""
    preprocessor = RequestPreprocessor()
    with pytest.raises(ValidationError) as exc_dest:
        preprocessor.normalize({"request_type": "Navigation_Only", "role": "Student", "origin": "Main_Gate"})
    assert exc_dest.value.field == "destination"

    with pytest.raises(ValidationError) as exc_orig:
        preprocessor.normalize({"request_type": "Navigation_Only", "role": "Student", "destination": "Library"})
    assert exc_orig.value.field == "origin"


def test_booking_requires_action_and_resource_type() -> None:
    """Test that Booking_or_Scheduling requires requested_action and resource_type."""
    preprocessor = RequestPreprocessor()
    payload = {"request_type": "Booking_or_Scheduling", "role": "Student"}
    with pytest.raises(ValidationError) as exc_action:
        preprocessor.normalize(payload)
    assert exc_action.value.field == "requested_action"

    payload["requested_action"] = "book"
    with pytest.raises(ValidationError) as exc_res:
        preprocessor.normalize(payload)
    assert exc_res.value.field == "resource_type"


def test_ann_feature_encoder_output_dimensions_and_order() -> None:
    """Test that the ANN feature encoder produces exactly seven finite values in prescribed order."""
    req = NormalizedRequest(
        request_id="TEST-01",
        user_id="user-01",
        role=Role.STUDENT,
        request_type=RequestType.URGENT_SERVICE_REQUEST,
        severity=Severity.HIGH,
        time_sensitivity=True,
        crowd_level=CrowdLevel.HIGH,
        distance=450.0,
        eligibility_signal=EligibilitySignal.ELIGIBLE,
    )
    features = encode_request(req, configured_max_distance=1000.0)

    assert isinstance(features, np.ndarray)
    assert features.shape == (7,)
    assert np.all(np.isfinite(features))

    # Verify expected values based on mappings
    # role=Student(0.0), req=Urgent_Service_Request(0.75), sev=High(0.67), time=1.0, crowd=High(1.0), dist=0.45, elig=1.0
    assert features[0] == pytest.approx(0.0, abs=1e-3)
    assert features[1] == pytest.approx(0.75, abs=1e-3)
    assert features[2] == pytest.approx(0.67, abs=1e-2)
    assert features[3] == pytest.approx(1.0, abs=1e-3)
    assert features[4] == pytest.approx(1.0, abs=1e-3)
    assert features[5] == pytest.approx(0.45, abs=1e-3)
    assert features[6] == pytest.approx(1.0, abs=1e-3)

    # Verify feature names list matches master specification
    assert get_feature_names() == [
        "role",
        "request_type",
        "severity",
        "time_sensitivity",
        "crowd_level",
        "distance",
        "eligibility_signal",
    ]
