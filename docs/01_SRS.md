# 01 - Software Requirements Specification (SRS)

## 1. Purpose

Build a local smart-campus decision-support application that accepts a structured campus-service request, selects a type-specific AI pipeline, executes the required modules, and produces one coherent, explainable response.

## 2. Users and roles

- **Student**: requests navigation, eligibility checks, bookings, or service assistance.
- **Instructor**: may request the same service categories, subject to editable demo policy.
- **Staff**: optional role, enabled by default in demo configuration and subject to editable policy.

Authentication is not required by the assignment. The UI should let the user select a demo role and must clearly call it a simulated identity/context, not real authentication.

## 3. Functional requirements

| ID | Requirement | Acceptance evidence |
|---|---|---|
| FR-01 | Accept a structured request containing a canonical request type and user context. | UI submits each of the five request types. |
| FR-02 | Validate, normalize, and standardize request input. | Required-field and malformed-input tests pass. |
| FR-03 | Route by request type; do not execute all modules for all requests. | Router tests assert exact module order per type. |
| FR-04 | Train/use a binary Perceptron baseline that predicts urgent vs. not urgent. | Prediction includes model name and binary label. |
| FR-05 | Train/use a multiclass MLP that predicts Urgent, High, Normal, or Low priority. | Prediction includes class and per-class probabilities if available. |
| FR-06 | Keep ANN output separate from authorization decisions. | Tests show an ANN label cannot bypass a denial from Logic/KB. |
| FR-07 | Evaluate configurable eligibility and role/resource authorization rules. | Allowed and rejected fixtures return rule traces and reasons. |
| FR-08 | Stop denied allocation requests before CSP. | Denied request has no assignment and CSP is not in modules executed. |
| FR-09 | Solve valid scheduling/allocation problems as a CSP using MRV, degree tie-break, LCV, and forward checking. | Valid solution respects all constraints; unsatisfiable case is explained. |
| FR-10 | Compute unweighted routes with BFS. | Path has minimum number of edges on test graph. |
| FR-11 | Compute weighted routes with A* when a suitable admissible heuristic exists, otherwise UCS. | Cost/path tests include unreachable nodes and fallback. |
| FR-12 | For full-service requests, perform allocation if required and route to the destination when route guidance is requested. | End-to-end full-service test. |
| FR-13 | Aggregate module results, path, assignment, priority, and explanation. | Response matches the response schema. |
| FR-14 | Return useful, non-crashing errors for invalid fields, unknown nodes, denied access, no CSP solution, and unavailable routes. | Negative tests pass. |
| FR-15 | Include demonstrable example requests and synthetic-data/policy disclosures. | Demo scenarios and README are present. |
| FR-16 | Package source and create a report with genuine screenshots, code snippets, module status, test results, and exact run instructions. | Report checklist completed before final submission. |

## 4. Non-functional requirements

- **Explainability**: each response states what ran, what it found, and why a request was rejected or a decision was made.
- **Modularity**: modules are isolated behind small interfaces and independently testable.
- **Determinism**: random seeds and demo data generation are fixed for reproducible runs.
- **Robustness**: invalid user input must not crash the application.
- **Clarity**: readable names, type hints where practical, a short descriptive docstring/comment block at the start of every function, conventional formatting, and focused functions.
- **Local operation**: core demo should not require external API keys, a database server, or internet access after dependencies have been installed.
- **Configuration**: sample policy, graph, resource, and scheduling settings should be editable without rewriting algorithm logic.
- **Auditability**: the final response should list module execution order and relevant rule/algorithm traces.

## 5. Out of scope

- Production campus identity integration or real student records.
- Live GPS, live occupancy sensors, booking APIs, notifications, or real room availability.
- A production-grade security/authentication system.
- Claims that generated synthetic priority labels or demo permissions represent real campus policy.

## 6. Success criteria

A reviewer can launch the app, submit each request category, observe that different pipelines run, see an authorization rejection stop before scheduling, compare BFS/A*/UCS behavior, demonstrate a solvable and an unsatisfiable CSP, and understand every result from its displayed explanation.
