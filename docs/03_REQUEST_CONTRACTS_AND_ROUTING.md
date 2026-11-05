# 03 - Request Contracts, Validation, and Routing

## 1. Canonical enums

`request_type` must be exactly one of:

- `Navigation_Only`
- `Eligibility_Check`
- `Booking_or_Scheduling`
- `Urgent_Service_Request`
- `Full_Service_Request`

Canonical roles: `Student`, `Instructor`, `Staff`. If Staff support is disabled in config, reject it as a configured unsupported role instead of crashing.

## 2. Canonical request fields

The JSON Schema under `contracts/request.schema.json` is the machine-readable baseline. Internally, use typed fields.

- `request_id`: generated UUID or stable unique demo identifier.
- `user_id`: demo identifier, not a real credential.
- `role`: canonical role.
- `request_type`: canonical request type.
- `severity`: `low | medium | high | critical`.
- `time_sensitivity`: boolean or normalized 0/1.
- `crowd_level`: `low | moderate | high`.
- `distance`: finite non-negative numeric distance estimate; if absent for requests that need ANN, derive it from origin/destination graph shortest route when reasonable, or use the explicitly documented neutral default.
- `eligibility_signal`: optional `eligible | ineligible | unknown` used only as an ANN input feature. Logic/KB independently computes the authoritative result from facts/rules.
- `origin` and `destination`: campus node IDs/labels; required for `Navigation_Only`, and required for other types only when route guidance is requested and no assignment destination can supply it.
- `route_guidance_required`: whether a route should be included.
- `requires_allocation`: whether room/slot/resource assignment is needed; `Full_Service_Request` demo can default this to true, but the field must remain visible/editable.
- `resource_type`, `requested_action`, `course_id`, `program`, `completed_prerequisites`, and `requested_slot`: optional contextual fields with request-type-specific validation.

Do not require irrelevant fields for request types that do not use them. Validate conditional rules by request type.

## 3. Preprocessing rules

1. Trim strings and normalize enum input only where safe. Do not silently transform unknown enum values into a nearby supported value.
2. Reject missing `request_type`, missing role, unsupported role, negative distance, non-finite numeric values, malformed booleans, or unknown graph node IDs where a route is requested.
3. Assign an ID if none is supplied.
4. Record normalization warnings for values derived rather than provided.
5. Never treat user-submitted `eligibility_signal` as proof of eligibility or permission.
6. For an invalid request, return a structured `INVALID_REQUEST` response or surface field-level validation errors before orchestration.

## 4. Routing policy

Pseudocode:

```text
normalize request
if request_type == Navigation_Only:
    Search
elif request_type == Eligibility_Check:
    Logic/KB
elif request_type == Booking_or_Scheduling:
    Logic/KB
    if denied: stop
    if requires_allocation: CSP
    if route requested and destination available: Search
elif request_type == Urgent_Service_Request:
    ANN
    Logic/KB
    if denied: stop allocation
    if requires_allocation: CSP
    if route requested and destination available: Search
elif request_type == Full_Service_Request:
    ANN
    Logic/KB
    if denied: stop allocation
    if requires_allocation: CSP
    if route requested and destination available: Search
aggregate response
```

A non-allocation urgent service request can be valid; the exact demo should show both triage-only and allocation-required variants. The `Full_Service_Request` should default to allocation-required in the sample demo to demonstrate integration, but its flag remains part of the request contract.

## 5. Failure behavior by route

- Invalid input: stop before AI module invocation.
- ANN unavailable or training fails: surface a module error; never replace it with a fabricated model label. A separately documented safe rule-based fallback may be provided for local resilience, but the response must label it as fallback and the tests must cover it.
- Logic/KB denies: stop all downstream allocation; return the exact rule/reason.
- Logic/KB says needs information: ask for/identify missing facts; do not treat as allowed.
- CSP unsatisfiable: preserve eligibility/authorization success, state no assignment was found, and do not invent a slot.
- Search no route: preserve previous results and state destination is unreachable in selected graph.
- Invalid route endpoints: validation error before search, not an uncaught key error.

## 6. Routing observability

Every response includes `modules_executed`, in order, plus a compact `routing_decisions` or explanation trace describing skipped branches, such as `Search skipped: route_guidance_required=false`.
