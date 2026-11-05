# 12 - Implementation Plan and Definition of Done

## Phase 0 - Inspect and plan

- Read this entire pack and the original PDF/diagram.
- Inspect any existing repository; preserve valid work and report conflicts.
- Create an implementation checklist mapped to `docs/13_TRACEABILITY_MATRIX.md`.
- Confirm the current working directory and do not overwrite unrelated files.

**Exit gate:** all requirements have a file/module owner and tests planned.

## Phase 1 - Contracts and config

- Implement enums, request/response dataclasses, typed result objects, error codes.
- Validate example JSON graph/policy/resource/CSP configuration at startup.
- Implement input normalization and field-level validation.

**Exit gate:** contract and validation tests pass.

## Phase 2 - Classical AI algorithms

- Implement unweighted BFS and weighted UCS/A* with paths/statistics and edge cases.
- Implement CSP backtracking, MRV, degree tie-break, LCV, and forward checking.
- Unit test algorithms against small graphs/problems with known results.

**Exit gate:** algorithm unit tests pass before UI work is accepted.

## Phase 3 - Logic/KB

- Implement facts, rule evaluation, configurable role/action/resource rules, and explanation traces.
- Add allowed, denied, and missing-information fixtures.
- Enforce the allocation gate.

**Exit gate:** logic tests and “denied => CSP not called” integration test pass.

## Phase 4 - ANN

- Implement single feature encoder and synthetic-data generator/loader.
- Train Perceptron and MLP with fixed seeds and stated architecture.
- Add evaluation, prediction result contract, and explicit synthetic-data note.

**Exit gate:** models train; fixed-order 7-feature test, class tests, and evaluation tests pass.

## Phase 5 - Routing and response aggregation

- Implement request-type pipeline table and conditional modules.
- Implement final response aggregation and invariants.
- Add end-to-end tests for the five request types.

**Exit gate:** integration tests confirm exact module order and skip logic.

## Phase 6 - User interface

- Build form, dynamic field requirements, result views, module trace, algorithm detail panels, and recoverable validation errors.
- Keep Streamlit out of domain modules.

**Exit gate:** documented local run works and required demo scenarios run.

## Phase 7 - Quality and packaging

- Run all tests, resolve failures, check imports from a clean working directory.
- Add requirements, run instructions, editable config docs, and project tree.
- Capture genuine screenshots and produce a report with code excerpts, actual test results, module completion, and run sequence.
- Build a source ZIP that excludes virtual environments, caches, secrets, and personal identifiers not intentionally supplied.
- If student IDs are unknown, use a neutral archive filename and explain how to rename it to the instructor's required pattern.

**Final definition of done:** every mandatory traceability item is implemented and tested, app runs locally, all five request types are demonstrated, rejection-before-CSP is proven, sample data limitations are disclosed, report and source archive are verified.
