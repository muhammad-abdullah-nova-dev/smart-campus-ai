"""Shared ANN feature encoding module for training and runtime inference.

Transforms canonical request attributes into a fixed 7-element numeric vector
in the exact order mandated by the master architecture specification.
"""

from typing import List, Sequence, Union
import numpy as np
from smart_campus.domain.enums import (
    CrowdLevel,
    EligibilitySignal,
    RequestType,
    Role,
    Severity,
)
from smart_campus.domain.models import NormalizedRequest

FEATURE_NAMES: List[str] = [
    "role",
    "request_type",
    "severity",
    "time_sensitivity",
    "crowd_level",
    "distance",
    "eligibility_signal",
]

DEFAULT_CONFIGURED_MAX_DISTANCE: float = 1000.0
DEFAULT_NEUTRAL_DISTANCE: float = 500.0

ROLE_MAPPING = {
    Role.STUDENT: 0.0,
    Role.INSTRUCTOR: 0.5,
    Role.STAFF: 1.0,
}

REQUEST_TYPE_MAPPING = {
    RequestType.NAVIGATION_ONLY: 0.00,
    RequestType.ELIGIBILITY_CHECK: 0.25,
    RequestType.BOOKING_OR_SCHEDULING: 0.50,
    RequestType.URGENT_SERVICE_REQUEST: 0.75,
    RequestType.FULL_SERVICE_REQUEST: 1.00,
}

SEVERITY_MAPPING = {
    Severity.LOW: 0.00,
    Severity.MEDIUM: 0.33,
    Severity.HIGH: 0.67,
    Severity.CRITICAL: 1.00,
}

CROWD_LEVEL_MAPPING = {
    CrowdLevel.LOW: 0.0,
    CrowdLevel.MODERATE: 0.5,
    CrowdLevel.HIGH: 1.0,
}

ELIGIBILITY_SIGNAL_MAPPING = {
    EligibilitySignal.INELIGIBLE: 0.0,
    EligibilitySignal.UNKNOWN: 0.5,
    EligibilitySignal.ELIGIBLE: 1.0,
}


def encode_scalar_features(
    role: Union[Role, str],
    request_type: Union[RequestType, str],
    severity: Union[Severity, str],
    time_sensitivity: bool,
    crowd_level: Union[CrowdLevel, str],
    distance: float,
    eligibility_signal: Union[EligibilitySignal, str],
    configured_max_distance: float = DEFAULT_CONFIGURED_MAX_DISTANCE,
) -> List[float]:
    """Encode raw domain attributes into a deterministic 7-element float vector."""
    # Normalize enums if passed as strings
    role_enum = Role(role) if isinstance(role, str) else role
    req_type_enum = RequestType(request_type) if isinstance(request_type, str) else request_type
    sev_enum = Severity(severity) if isinstance(severity, str) else severity
    crowd_enum = CrowdLevel(crowd_level) if isinstance(crowd_level, str) else crowd_level
    elig_enum = EligibilitySignal(eligibility_signal) if isinstance(eligibility_signal, str) else eligibility_signal

    # Map categorical features to continuous values
    f1_role = ROLE_MAPPING[role_enum]
    f2_req = REQUEST_TYPE_MAPPING[req_type_enum]
    f3_sev = SEVERITY_MAPPING[sev_enum]
    f4_time = 1.0 if time_sensitivity else 0.0
    f5_crowd = CROWD_LEVEL_MAPPING[crowd_enum]

    # Distance scaling with bounds clamping
    max_d = configured_max_distance if configured_max_distance > 0 else DEFAULT_CONFIGURED_MAX_DISTANCE
    clamped_distance = max(0.0, min(float(distance), max_d))
    f6_dist = clamped_distance / max_d

    # Eligibility signal mapping (non-authoritative)
    f7_elig = ELIGIBILITY_SIGNAL_MAPPING[elig_enum]

    return [f1_role, f2_req, f3_sev, f4_time, f5_crowd, f6_dist, f7_elig]


def encode_request(
    request: NormalizedRequest,
    configured_max_distance: float = DEFAULT_CONFIGURED_MAX_DISTANCE,
) -> np.ndarray:
    """Encode a NormalizedRequest instance into a 1D NumPy float array of length 7."""
    distance_val = (
        request.distance
        if request.distance is not None and not np.isnan(request.distance)
        else DEFAULT_NEUTRAL_DISTANCE
    )
    feature_list = encode_scalar_features(
        role=request.role,
        request_type=request.request_type,
        severity=request.severity,
        time_sensitivity=request.time_sensitivity,
        crowd_level=request.crowd_level,
        distance=distance_val,
        eligibility_signal=request.eligibility_signal,
        configured_max_distance=configured_max_distance,
    )
    return np.array(feature_list, dtype=np.float64)


def get_feature_names() -> List[str]:
    """Return the discoverable fixed ordered list of ANN feature names."""
    return list(FEATURE_NAMES)
