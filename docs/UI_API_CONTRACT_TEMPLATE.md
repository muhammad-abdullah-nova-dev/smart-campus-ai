# Smart Campus UI API Contract — Implementation Template

This document must be completed/updated by the implementation agent to match the API that is actually present. It is a contract template, not proof that endpoints exist.

## Design principles

- The Python application layer owns validation, request routing, priority inference, Logic/KB, CSP, Search and final response aggregation.
- The API is a thin transport layer, not a second orchestration engine.
- Use the existing JSON Schema and Pydantic/domain models as the source of field names and status values.
- All endpoints return structured JSON and consistent error objects. Do not leak internal stack traces to the browser.
- Never trust frontend-supplied module results, permission statuses or assignments.

## Candidate endpoints

| Method | Path | Purpose | Implementation status |
|---|---|---|---|
| GET | `/api/health` | Backend availability and safe health details | To be verified |
| GET | `/api/overview` | Real configuration counts, stored request outcomes and available model/config state | To be verified |
| POST | `/api/requests` | Validate, execute and return one actual request result | To be verified |
| GET | `/api/requests` | Real persisted history with pagination/filtering if supported | To be verified |
| GET | `/api/requests/{request_id}` | Read an actual previous result | To be verified |
| GET | `/api/config` | Safe configuration metadata and graph nodes/edges | To be verified |
| GET | `/api/modules` | Actual module/model readiness and available metrics | To be verified |
| GET | `/api/navigation/route` | Optional direct route computation using the Python Search service | To be verified |

Final endpoint paths may include a version prefix; revise this table based on real code and document all deviations.

## Error envelope recommendation

Use a consistent envelope compatible with the existing response contracts, for example:

```json
{
  "error": {
    "code": "VALIDATION_ERROR",
    "message": "One or more fields need attention.",
    "field_errors": {
      "destination": "Select a valid destination node."
    },
    "request_id": null
  }
}
```

Do not force this exact envelope if the existing application already has a good structured error schema. Maintain one format consistently and type it in TypeScript.

## Request history semantics

If the backend persists results, document storage location, retention, ordering and filter semantics. If not, explicitly say `session-only` in the UI and report. Never label in-memory state as permanent history.

## Cross-cutting requirements

- The frontend must call a same-origin route proxy or another documented safe API boundary.
- Keep `BACKEND_API_URL` server-side.
- Avoid permissive wildcard CORS unless technically necessary and documented.
- Add API contract tests for successful request, validation failure, denied request, CSP no-solution, route failure and service unavailable behavior.
