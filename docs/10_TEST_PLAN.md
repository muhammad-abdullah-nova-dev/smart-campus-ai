# 10 - Verification and Test Plan

## 1. Test levels

- Unit tests for encoders, policy rules, search algorithms, CSP constraints/heuristics, and response aggregation.
- Integration tests for each canonical request type and conditional route/allocation behavior.
- UI smoke tests for app launch, submit, visible response, and error display where practical.
- End-to-end regression tests for accepted and rejected requests.

## 2. Minimum acceptance suite

### Preprocessing

1. Valid request normalizes successfully.
2. Missing request type is rejected.
3. Unknown role/request type is rejected, not silently mapped.
4. Negative/non-finite distance is rejected.
5. `Navigation_Only` without origin/destination receives a validation message.
6. Missing optional facts remain unknown, never implicitly true.

### Router and integration

1. Navigation-only calls Search but not ANN, Logic/KB, or CSP.
2. Eligibility check calls Logic/KB only.
3. Booking calls Logic/KB before CSP.
4. Logic denial prevents CSP execution.
5. Urgent request calls ANN and Logic/KB; CSP/Search only when required.
6. Full service can run ANN -> Logic/KB -> CSP -> Search.
7. Route guidance false means Search is skipped and the reason is recorded.

### ANN

1. Encoder produces seven finite values in fixed order.
2. Perceptron produces only binary outputs.
3. MLP produces one of Urgent/High/Normal/Low.
4. Synthetic data generation is repeatable with the same seed.
5. Evaluation values are computed, not hardcoded.
6. Changing the ANN prediction cannot change an independently evaluated Logic/KB denial.

### Logic/KB

1. Explicit permission returns ALLOWED with matched rule trace.
2. Disallowed role/action returns DENIED.
3. Missing required course/prerequisite fact returns NEEDS_INFORMATION or the configured explicit denial, never allow-by-default.
4. Rule trace lists the relevant rule ID and plain-language explanation.

### CSP

1. Known satisfiable problem returns assignments satisfying every hard constraint.
2. Conflict-linked variables do not share a forbidden slot.
3. Precedence constraint is respected.
4. Forward checking prunes inconsistent values.
5. MRV, degree, and LCV are actually invoked, not merely named in UI.
6. Unsatisfiable problem returns NO_SOLUTION with no fabricated assignments.
7. Scheduler is never called after Logic/KB denial.

### Navigation

1. BFS finds minimum-hop path on a small graph.
2. UCS finds minimum-cost path on a weighted test graph.
3. A* matches UCS cost when using the supported admissible heuristic.
4. Weighted graph without usable heuristic falls back to UCS.
5. Unknown nodes, negative costs, start=goal, and unreachable destination are handled.
6. Route includes cost/hops and expanded-node trace.

### Response and UI

1. Optional module fields are absent/null when that module did not run.
2. Rejection never contains an assignment.
3. CSP success plus route failure preserves the assignment and reports a partial failure.
4. Each request form results in readable status and explanation.
5. Full demo can be run without external API credentials.

## 3. Suggested test graph fixtures

Use tiny graphs with known answers in tests rather than only the campus graph. Example weighted graph: `A-B=2`, `A-C=1`, `C-B=1`, `B-D=1`, `C-D=9`; shortest cost from A to D is 3. Example BFS graph: `A-B`, `A-C`, `B-D`, `C-E`, `E-D`; route must have minimum hop count.

## 4. Quality gate before delivery

- Run formatter/linter if adopted.
- Run the full test suite from a clean environment.
- Run the app's documented command and exercise all five request types.
- Confirm model data and policy are clearly identified as synthetic/configurable.
- Capture real screenshots for input, allowed result, denied result, ANN output, CSP assignment/no-solution, and route result.
- Report the exact test command and actual test summary; never claim a test passed unless run and observed.
