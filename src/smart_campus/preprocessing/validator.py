"""Request validation and normalization module for the Smart Campus AI System.

Validates schema constraints, canonical enums, and request-type-specific field rules,
converting raw incoming dictionary payloads into strongly-typed NormalizedRequest objects.
"""

import math
import uuid
from typing import Any, Dict, List, Optional, Set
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


class RequestPreprocessor:
    """Validates and standardizes campus service requests."""

    def __init__(self, valid_campus_nodes: Optional[Set[str]] = None) -> None:
        """Initialize preprocessor with an optional set of canonical campus node IDs."""
        self.valid_campus_nodes = valid_campus_nodes

    def normalize(self, raw: Dict[str, Any]) -> NormalizedRequest:
        """Validate and normalize a raw request dictionary into a canonical NormalizedRequest."""
        if not isinstance(raw, dict):
            raise ValidationError(
                "Request payload must be a JSON object / dictionary.",
                code=ErrorCode.MISSING_FIELD,
            )

        # 1. Request Type validation
        raw_type = raw.get("request_type")
        if raw_type is None or (isinstance(raw_type, str) and not raw_type.strip()):
            raise ValidationError(
                "Missing required field 'request_type'.",
                code=ErrorCode.MISSING_FIELD,
                field="request_type",
            )
        try:
            request_type = RequestType(str(raw_type).strip())
        except ValueError as exc:
            raise ValidationError(
                f"Invalid request_type '{raw_type}'. Supported: {[e.value for e in RequestType]}.",
                code=ErrorCode.INVALID_ENUM,
                field="request_type",
            ) from exc

        # 2. Role validation
        raw_role = raw.get("role")
        if raw_role is None or (isinstance(raw_role, str) and not raw_role.strip()):
            raise ValidationError(
                "Missing required field 'role'.",
                code=ErrorCode.MISSING_FIELD,
                field="role",
            )
        try:
            role = Role(str(raw_role).strip())
        except ValueError as exc:
            raise ValidationError(
                f"Invalid role '{raw_role}'. Supported roles: {[e.value for e in Role]}.",
                code=ErrorCode.INVALID_ENUM,
                field="role",
            ) from exc

        # 3. Severity validation
        raw_sev = raw.get("severity", Severity.MEDIUM.value)
        try:
            severity = Severity(str(raw_sev).strip().lower())
        except ValueError as exc:
            raise ValidationError(
                f"Invalid severity '{raw_sev}'. Supported: {[e.value for e in Severity]}.",
                code=ErrorCode.INVALID_ENUM,
                field="severity",
            ) from exc

        # 4. Crowd level validation
        raw_crowd = raw.get("crowd_level", CrowdLevel.MODERATE.value)
        try:
            crowd_level = CrowdLevel(str(raw_crowd).strip().lower())
        except ValueError as exc:
            raise ValidationError(
                f"Invalid crowd_level '{raw_crowd}'. Supported: {[e.value for e in CrowdLevel]}.",
                code=ErrorCode.INVALID_ENUM,
                field="crowd_level",
            ) from exc

        # 5. Eligibility signal validation (ANN feature only)
        raw_elig = raw.get("eligibility_signal", EligibilitySignal.UNKNOWN.value)
        try:
            eligibility_signal = EligibilitySignal(str(raw_elig).strip().lower())
        except ValueError as exc:
            raise ValidationError(
                f"Invalid eligibility_signal '{raw_elig}'. Supported: {[e.value for e in EligibilitySignal]}.",
                code=ErrorCode.INVALID_ENUM,
                field="eligibility_signal",
            ) from exc

        # 6. Time sensitivity boolean validation
        raw_ts = raw.get("time_sensitivity", False)
        if not isinstance(raw_ts, bool):
            if str(raw_ts).lower() in ("true", "1", "yes"):
                time_sensitivity = True
            elif str(raw_ts).lower() in ("false", "0", "no"):
                time_sensitivity = False
            else:
                raise ValidationError(
                    f"Field 'time_sensitivity' must be a boolean, got '{raw_ts}'.",
                    code=ErrorCode.INVALID_ENUM,
                    field="time_sensitivity",
                )
        else:
            time_sensitivity = raw_ts

        # 7. Distance validation
        raw_dist = raw.get("distance")
        distance: Optional[float] = None
        if raw_dist is not None:
            try:
                distance = float(raw_dist)
            except (ValueError, TypeError) as exc:
                raise ValidationError(
                    f"Field 'distance' must be a numeric value, got '{raw_dist}'.",
                    code=ErrorCode.INVALID_NUMERIC_VALUE,
                    field="distance",
                ) from exc
            if math.isnan(distance) or math.isinf(distance) or distance < 0:
                raise ValidationError(
                    f"Field 'distance' must be a finite, non-negative number, got '{raw_dist}'.",
                    code=ErrorCode.INVALID_NUMERIC_VALUE,
                    field="distance",
                )

        # 8. Request ID and User ID
        req_id = raw.get("request_id")
        request_id = str(req_id).strip() if req_id and str(req_id).strip() else f"REQ-{uuid.uuid4().hex[:8]}"

        u_id = raw.get("user_id")
        user_id = str(u_id).strip() if u_id and str(u_id).strip() else "demo-user"

        # 9. Routing and conditional flags (strict boolean parsing, same policy as time_sensitivity)
        def _parse_bool(value: Any, field_name: str) -> bool:
            """Convert a raw flag value into a strict boolean, rejecting ambiguous strings."""
            if isinstance(value, bool):
                return value
            if isinstance(value, (int, float)) and value in (0, 1):
                return bool(value)
            if isinstance(value, str):
                lowered = value.strip().lower()
                if lowered in ("true", "1", "yes"):
                    return True
                if lowered in ("false", "0", "no", "", "none"):
                    return False
            raise ValidationError(
                f"Field '{field_name}' must be a boolean, got '{value}'.",
                code=ErrorCode.INVALID_ENUM,
                field=field_name,
            )

        route_guidance = _parse_bool(raw.get("route_guidance_required", False), "route_guidance_required")
        requires_allocation = _parse_bool(raw.get("requires_allocation", False), "requires_allocation")

        origin = str(raw["origin"]).strip() if raw.get("origin") else None
        destination = str(raw["destination"]).strip() if raw.get("destination") else None
        resource_type = str(raw["resource_type"]).strip() if raw.get("resource_type") else None
        requested_action = str(raw["requested_action"]).strip() if raw.get("requested_action") else None
        course_id = str(raw["course_id"]).strip() if raw.get("course_id") else None
        program = str(raw["program"]).strip() if raw.get("program") else None
        requested_slot = str(raw["requested_slot"]).strip() if raw.get("requested_slot") else None

        raw_prereqs = raw.get("completed_prerequisites", [])
        if isinstance(raw_prereqs, list):
            completed_prerequisites = [str(p).strip() for p in raw_prereqs if str(p).strip()]
        else:
            completed_prerequisites = []

        metadata = dict(raw.get("metadata", {})) if isinstance(raw.get("metadata"), dict) else {}

        # 10. Request-type-specific required fields enforcement
        if request_type == RequestType.NAVIGATION_ONLY:
            if not origin:
                raise ValidationError(
                    "Request type 'Navigation_Only' requires an 'origin' node.",
                    code=ErrorCode.MISSING_FIELD,
                    field="origin",
                )
            if not destination:
                raise ValidationError(
                    "Request type 'Navigation_Only' requires a 'destination' node.",
                    code=ErrorCode.MISSING_FIELD,
                    field="destination",
                )

        if route_guidance and not origin:
            raise ValidationError(
                "Origin campus node is required when route guidance is enabled.",
                code=ErrorCode.MISSING_FIELD,
                field="origin",
            )

        if request_type == RequestType.BOOKING_OR_SCHEDULING:
            if not requested_action:
                raise ValidationError(
                    "Request type 'Booking_or_Scheduling' requires 'requested_action'.",
                    code=ErrorCode.MISSING_FIELD,
                    field="requested_action",
                )
            if not resource_type:
                raise ValidationError(
                    "Request type 'Booking_or_Scheduling' requires 'resource_type'.",
                    code=ErrorCode.MISSING_FIELD,
                    field="resource_type",
                )

        if request_type == RequestType.ELIGIBILITY_CHECK:
            if not requested_action:
                raise ValidationError(
                    "Request type 'Eligibility_Check' requires 'requested_action'.",
                    code=ErrorCode.MISSING_FIELD,
                    field="requested_action",
                )

        if request_type in (RequestType.URGENT_SERVICE_REQUEST, RequestType.FULL_SERVICE_REQUEST):
            if not requested_action:
                raise ValidationError(
                    f"Request type '{request_type.value}' requires 'requested_action'.",
                    code=ErrorCode.MISSING_FIELD,
                    field="requested_action",
                )
            if not resource_type:
                raise ValidationError(
                    f"Request type '{request_type.value}' requires 'resource_type'.",
                    code=ErrorCode.MISSING_FIELD,
                    field="resource_type",
                )

        # 11. Campus node existence checks if node catalog is provided
        if self.valid_campus_nodes:
            if origin and origin not in self.valid_campus_nodes:
                raise ValidationError(
                    f"Origin node '{origin}' does not exist in the campus graph.",
                    code=ErrorCode.UNKNOWN_NODE,
                    field="origin",
                )
            if destination and destination not in self.valid_campus_nodes:
                raise ValidationError(
                    f"Destination node '{destination}' does not exist in the campus graph.",
                    code=ErrorCode.UNKNOWN_NODE,
                    field="destination",
                )

        return NormalizedRequest(
            request_id=request_id,
            user_id=user_id,
            role=role,
            request_type=request_type,
            severity=severity,
            time_sensitivity=time_sensitivity,
            crowd_level=crowd_level,
            distance=distance,
            eligibility_signal=eligibility_signal,
            origin=origin,
            destination=destination,
            route_guidance_required=route_guidance,
            requires_allocation=requires_allocation,
            resource_type=resource_type,
            requested_action=requested_action,
            course_id=course_id,
            program=program,
            completed_prerequisites=completed_prerequisites,
            requested_slot=requested_slot,
            metadata=metadata,
        )
