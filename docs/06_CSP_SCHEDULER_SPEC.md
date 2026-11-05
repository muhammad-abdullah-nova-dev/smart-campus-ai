# 06 - CSP Scheduler Specification

## 1. Purpose

Allocate rooms, time slots, or resources only after Logic/KB has allowed the request. A CSP is modeled as variables, domains, and constraints. Use a real backtracking CSP solver, not a hard-coded “first free slot” result.

## 2. Model

- **Variables**: activities or pending requests needing assignments (e.g., `G1` ... `G6` for the supplied diagram's graph-coloring/scheduling example).
- **Domains**: legal assignment candidates. A candidate may contain `slot_id`, `room_id`, and `resource_id`.
- **Constraints**: unary validity (candidate exists, room capacity/type), binary conflict constraints (shared room/instructor/supervisor at the same slot), and directed precedence constraints (one activity must precede another).
- **Current reservations**: remove candidates already unavailable according to sample config.

For a single booking, model the request as one variable with a domain of candidate assignments filtered by existing reservations. For the CSP demonstration, solve the supplied multi-variable scenario to show variable ordering and constraint propagation.

## 3. Required algorithm

1. Select the next unassigned variable using **MRV** (smallest remaining domain).
2. Break MRV ties with **Degree heuristic** (most constraints to other unassigned variables).
3. Order candidate values with **LCV** (least-constraining value first).
4. Assign a candidate and run **forward checking** to remove inconsistent candidates from adjacent unassigned variables.
5. If any unassigned variable's domain becomes empty, backtrack and restore domains.
6. Continue until all variables are assigned or the problem is proven unsatisfiable.

Document deterministic tie-break rules (e.g., lexical variable ID and configured value order) so results are reproducible.

## 4. Constraint requirements

At minimum support:

- no two conflict-linked activities sharing the same slot;
- no resource/room double-booked in the same slot;
- optional shared-instructor/supervisor conflict;
- configured precedence such as `G4 < G3` when the supplied CSP example requires it;
- candidate domain restrictions and user-requested preferred slot where applicable.

Do not treat a preference as a hard constraint unless configuration explicitly says it is mandatory. Report when a preference could not be satisfied.

## 5. Output

- `status`: `ASSIGNED | NO_SOLUTION | NOT_RUN`
- `assignments`: each variable and chosen candidate
- `search_stats`: number of assignments tried, backtracks, domain prunes, and variables explored
- `heuristics_used`: MRV, degree tie-break, LCV, forward checking
- `constraint_summary`: constraint counts and/or stable names
- `explanation`: plain-language result or reason no solution exists

## 6. Supplied illustrative constraint graph

The source diagram contains variables `G1` through `G6`, several inequality/conflict relationships, an examiner-clash link, a supervisor-clash link, and a precedence arrow from `G4` to `G3`. The exact semantic mapping and the finite slot domain are not fully specified in the brief. In the provided editable example config, model these as configurable constraints, use a finite small domain such as slots `S1`-`S4`, and state that the selected slot domain is a demo assumption. Keep the example solvable, and also create a separate unsatisfiable fixture for tests.

## 7. Integration and errors

- CSP runs only after Logic/KB status is `ALLOWED`.
- If no candidates exist or the problem is unsatisfiable, do not fabricate an assignment.
- If CSP assigns a destination resource with a known campus node, make that node available to Search when `route_guidance_required=true` and origin is known.
- Route failure must not erase a valid assignment; report the two results separately.
