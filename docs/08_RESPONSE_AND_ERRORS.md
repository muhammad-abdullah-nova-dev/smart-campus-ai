# 08 - Final Response Contract and Error Handling

## 1. Final response fields

The JSON Schema in `contracts/response.schema.json` is the minimum stable external contract. Each result should include:

- request ID and request type;
- overall status;
- actual module execution order;
- priority object only if ANN ran;
- logic/eligibility result only if Logic/KB ran;
- assignment only if CSP ran;
- route only if Search ran;
- routing decisions/skipped-module reasons;
- human-readable summary and detailed explanation;
- structured errors/warnings where relevant.

## 2. Suggested overall statuses

- `SUCCESS`
- `REJECTED`
- `NEEDS_INFORMATION`
- `INVALID_REQUEST`
- `NO_SOLUTION`
- `NO_ROUTE`
- `PARTIAL_SUCCESS`
- `MODULE_ERROR`

Choose the final status based on the most important outcome without discarding successful intermediate results. Example: if permission is allowed and a room is assigned but there is no path to that room in the configured campus graph, return `PARTIAL_SUCCESS` or a carefully defined `NO_ROUTE` status while preserving the assignment. Document the rule once and test it.

## 3. Aggregation invariants

- Do not include a priority result if ANN did not run.
- Do not include an assignment unless CSP ran and produced one.
- Do not include a route unless Search ran.
- A denial has no assignment and the explanation must state that CSP was skipped.
- A missing fact cannot appear as an affirmative authorization.
- ANN cannot overwrite a Logic/KB decision.
- Route failure does not erase a successful Logic/KB or CSP result.
- `modules_executed` lists actual executed components, not the theoretical path.

## 4. Example response: denied booking

```json
{
  "request_id": "demo-001",
  "request_type": "Booking_or_Scheduling",
  "status": "REJECTED",
  "modules_executed": ["InputPreprocessor", "RequestRouter", "LogicKB", "ResponseAggregator"],
  "priority": null,
  "logic": {"status": "DENIED", "reason_code": "ROLE_NOT_AUTHORIZED"},
  "assignment": null,
  "route": null,
  "routing_decisions": ["CSP skipped because Logic/KB did not return ALLOWED"],
  "summary": "The booking request was rejected by the configured demo policy.",
  "explanation": "Rule L-003 did not permit this role to book the selected resource type.",
  "errors": []
}
```

The payload is an illustrative example; the implementation's internal structure may be richer, but external output must remain consistent.

## 5. Error model

Use domain-specific errors/result codes such as:

- `MISSING_FIELD`
- `INVALID_ENUM`
- `INVALID_NUMERIC_VALUE`
- `UNKNOWN_NODE`
- `NO_ROUTE`
- `ROLE_NOT_AUTHORIZED`
- `ELIGIBILITY_NOT_ESTABLISHED`
- `NO_CSP_DOMAIN`
- `CSP_NO_SOLUTION`
- `ANN_TRAINING_FAILED`
- `CONFIGURATION_INVALID`

Catch expected failures at the UI/application boundary; keep detailed stack traces in developer logs, not in ordinary user messages. Tests should assert response code and state, not brittle full sentences.
