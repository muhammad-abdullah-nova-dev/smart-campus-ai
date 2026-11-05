# 02 - System Architecture

## 1. Layered architecture

```mermaid
flowchart LR
    UI[Structured Request UI] --> PRE[Input & Preprocessing]
    PRE --> ROUTER[Request Router]
    ROUTER -->|Navigation_Only| SEARCH[Search & Navigation]
    ROUTER -->|Eligibility_Check| KB[Logic / Knowledge Base]
    ROUTER -->|Booking_or_Scheduling| KB
    ROUTER -->|Urgent_Service_Request| ANN[ANN Priority]
    ROUTER -->|Full_Service_Request| ANN
    ANN --> KB
    KB -->|Denied / unsupported| RESP[Final Response]
    KB -->|Allowed and allocation required| CSP[CSP Scheduler]
    KB -->|Allowed, no allocation; route requested| SEARCH
    CSP -->|Assignment + route requested| SEARCH
    CSP -->|Assignment only| RESP
    SEARCH --> RESP
    RESP --> UI
```

This diagram captures the control flow. `Request Router` chooses the pipeline; modules return typed results; `Final Response` aggregates results. Modules do not directly manipulate the UI.

## 2. Components and responsibilities

### Input & Preprocessing

- Parse the raw form/request.
- Verify required and conditional fields.
- Normalize enum spellings, trim strings, reject unknown values, validate numeric ranges.
- Create one canonical request object.
- Build the seven-feature ANN vector only when the selected route needs ANN.
- Never set the authoritative eligibility decision. The feature `eligibility_signal` is an ANN input signal, not an authorization verdict.

### Request Router / Orchestrator

- Map `request_type` to an explicit base pipeline.
- Call modules in order and collect typed module results.
- Never implement priority, logic, CSP, or route algorithms itself.
- Never invoke CSP until Logic/KB returns allowed.
- Skip modules that are not needed; record the actual execution order.

### ANN Priority Module

- Binary Perceptron baseline: urgent vs. not urgent.
- MLP operational model: Urgent / High / Normal / Low.
- Return label, confidence/probabilities when the library provides them, and model metadata.
- Cannot set `authorization_status` or `eligibility_status`.

### Logic / Knowledge Base

- Store/evaluate facts and configured rules for role authorization, request validity, eligibility, entitlements, and resource access.
- Return `ALLOWED`, `DENIED`, or `NEEDS_INFORMATION` with rule trace and an explanatory message.
- Treat unknown facts explicitly; do not silently treat unknown as true.
- Denial is a terminal gate for any downstream allocation action.

### CSP Scheduler

- Build a finite-domain CSP from an allocation/scheduling request and the editable resource/slot inventory.
- Enforce domain membership, resource availability, conflict constraints, and any configured precedence constraints.
- Use MRV, degree tie-break, LCV, backtracking, and forward checking.
- Return an assignment or `NO_SOLUTION` plus useful reason/search statistics.

### Search & Navigation

- Load the configured graph.
- BFS on an unweighted graph.
- A* on a weighted graph only when a valid heuristic is available; otherwise use UCS.
- Return ordered path, total cost or hop count, expanded nodes, visited order, algorithm chosen, and a no-route explanation where appropriate.

### Final Response Layer

- Combine all results into a stable response contract.
- Include only values produced by modules that ran.
- List `modules_executed` in exact order.
- Distinguish rejected, needs-information, no-solution, no-route, and success states.
- Present short user-facing explanation plus technical details expandable in the UI.

## 3. Request routing matrix

| Request type | ANN | Logic/KB | CSP | Search | Notes |
|---|---|---|---|---|---|
| `Navigation_Only` | No | No | No | Yes | Requires valid source and destination. Route algorithm depends on graph mode/heuristic. |
| `Eligibility_Check` | No | Yes | No | No | Return eligibility/authorization result and reason. |
| `Booking_or_Scheduling` | No | Yes first | Yes only if allowed | Only when route guidance is requested and destination is known | Never schedule before the logic gate. |
| `Urgent_Service_Request` | Yes | Yes after priority prediction | Only if the request explicitly needs resource allocation | Only if route guidance is requested and destination is known | Priority informs triage; it cannot approve/deny. |
| `Full_Service_Request` | Yes | Yes after priority prediction | Yes if an assignment is required by the request/demo policy | Yes when route guidance is requested and an assigned/requested destination is available | This is the integrated end-to-end scenario. |

The request type defines the base path. Conditional needs such as allocation and route guidance can add optional modules. The router must record why a conditional module was skipped.

## 4. Interfaces

Prefer small service classes/functions with contracts like:

- `RequestPreprocessor.normalize(raw_request) -> NormalizedRequest`
- `RequestRouter.execute(request) -> FinalResponse`
- `PriorityService.predict(features) -> PriorityResult`
- `KnowledgeBase.evaluate(request) -> LogicResult`
- `CSPScheduler.solve(problem) -> AssignmentResult`
- `SearchService.find_route(route_request) -> RouteResult`
- `ResponseAggregator.build(request, module_results) -> FinalResponse`

Function and class names may differ if the implementation preserves these boundaries.

## 5. Dependency direction

UI -> application orchestration -> domain services -> config/data loaders. Domain modules must not import Streamlit. `Final Response` must not call algorithms; it only aggregates results. Keep configuration parsing separate from algorithm implementations.

## 6. Suggested project structure

```text
smart_campus_ai/
  app.py
  requirements.txt
  README.md
  config/
    campus_graph_weighted.json
    campus_graph_unweighted.json
    policies.json
    resources.json
    scheduling_problem.json
  data/
    priority_training.csv
  src/smart_campus/
    domain/        # enums, request/response dataclasses, errors
    preprocessing/ # input validation and ANN feature encoding
    routing/       # request router and pipeline plan
    priority/      # Perceptron, MLP, data generation/loading
    logic/         # facts, rules, evaluator, rule trace
    csp/           # variables, domains, constraints, solver/heuristics
    navigation/    # graph model, BFS, UCS, A*
    response/      # response aggregation/render-safe contract
    config/        # JSON readers and configuration validation
  tests/
  scripts/
  report/
```

This is a recommendation. The exact directory names can vary; boundaries, testability, and module contracts cannot.
