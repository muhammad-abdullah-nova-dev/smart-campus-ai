# 11 - UI and Demonstration Scenarios

## 1. UI recommendation

Use a compact local Streamlit app with a sidebar for request type and demo mode, a structured input form, a clearly labeled `Run request` action, and tabs/expanders for final summary, module trace, priority, logic rules, CSP, and navigation. Keep all algorithm/service code outside Streamlit modules.

Display a persistent note: **Classroom demo only. Priority training examples and policy rules are synthetic/configurable, not official campus data.**

## 2. Main form fields

- Role and demo user ID.
- Request type.
- Severity, time sensitivity, and crowd level.
- Optional course/action/resource context.
- Route origin/destination and route-guidance toggle.
- Allocation-required toggle, resource type, preferred slot.
- Optional eligibility signal for the priority feature (with help text explaining it does not decide eligibility).

Show or require fields based on request type. Avoid requiring source/destination in a pure eligibility check.

## 3. Required demo scenarios

Use synthetic demo records with stable names/IDs. The report should capture actual app screens after implementation.

### D1 - Navigation-only request

- Example: Student asks for a route from `Main_Gate` to `AI_Lab`.
- Expected: Search runs directly; BFS on unweighted graph or A*/UCS on weighted graph; ANN/Logic/CSP skipped.
- Show path, path cost/hops, visited nodes, and algorithm choice.

### D2 - Eligibility check allowed

- Example: demo Student asks whether they meet an example course/resource rule and all required facts are present.
- Expected: Logic/KB only; allow result and rule trace; no ANN, CSP, Search.

### D3 - Booking rejected

- Example: Student requests a protected resource for which the sample policy has no permission.
- Expected: Logic/KB denies; CSP is not executed; no assignment shown; explanation cites configured rule.

### D4 - Booking assigned

- Example: permitted role requests a room/slot where a valid candidate exists.
- Expected: Logic/KB allowed -> CSP assigns a legal slot/resource; Search only if route guidance is true.

### D5 - Urgent request

- Example: high severity, time-sensitive, high crowd-level request.
- Expected: Perceptron and MLP predictions are displayed, then Logic/KB independently validates. If allocation is requested and allowed, CSP can run. UI wording must not claim that the ANN authorized the request.

### D6 - Full service end-to-end

- Example: full-service request needs priority estimate, rule validation, a resource assignment, and route guidance to the assigned destination.
- Expected: ANN -> Logic/KB -> CSP -> Search -> Final Response, assuming all gates succeed and route data exists.

### D7 - CSP no solution

- Expected: allowed logic result persists, CSP shows NO_SOLUTION/no assignment, and no fabricated route is displayed to an unassigned resource.

### D8 - Route unavailable

- Expected: a valid logic/assignment result is preserved; route result explains no route exists.

## 4. Visual expectations

- One clear status title and concise natural-language summary.
- Priority label is visually separate from permission status.
- Use a module trace/timeline to show exact order.
- Use tables for assignment variables/candidates and route metrics.
- Show rule IDs, heuristics and search statistics in expandable technical details.
- Errors should show corrective action, not raw stack traces.
