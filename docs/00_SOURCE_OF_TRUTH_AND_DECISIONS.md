# 00 - Source of Truth and Design Decisions

## 1. Supplied source materials

- `reference/assignment_brief.pdf`: **Smart Campus AI Decision Support and Automation System**, AL2002 Artificial Intelligence Lab, Fall 2026.
- `assets/master_ai_diagram.png`: supplied architecture/flow diagram.

The assignment's objectives are to build one unified campus request platform, integrate classical AI (search, logic, CSP) with ANN, route structured requests into the appropriate pipeline, and return an explainable final response.

## 2. Requirements explicitly stated by the assignment

1. Input is a structured user request. Preprocessing validates required fields, normalizes values, constructs a standard request object, and prepares ANN features when needed.
2. A Request Router controls the pipeline based on `request_type`; it does not solve requests itself.
3. ANN is for priority/urgency prediction only. It is **not** an authorization or eligibility engine.
4. Include a binary Perceptron baseline and a multiclass MLP operational priority model.
5. Logic / Knowledge Base performs rule-based checks for eligibility, authorization, entitlement/access, and whether a fact can be entailed. A failed gate stops before CSP and produces an explanation.
6. CSP assigns slots, rooms, or resources subject to domains and constraints. It runs only when allocation/scheduling is required and only after logical validation.
7. Navigation uses BFS for unweighted graphs, A* for weighted graphs when a suitable heuristic is available, and UCS as fallback for weighted graphs without a suitable heuristic.
8. Final Response aggregates only relevant results: priority when ANN ran, eligibility/authorization status, assignment when CSP ran, route when Search ran, and an explanation.
9. Canonical request types: `Navigation_Only`, `Eligibility_Check`, `Booking_or_Scheduling`, `Urgent_Service_Request`, `Full_Service_Request`.
10. User roles listed: Student, Instructor, and optional Staff.
11. Expected modules/rubric: Input & Preprocessing (10), ANN (20), Logic/KB (20), CSP (15), Search/Navigation (15), Final Response & Integration (10), Documentation & Code Quality (10).
12. Submission guidance calls for source code ZIP, a PDF report with overview/AI concepts/code snippets/screenshots, screenshots for all tasks, module completion details, and run sequence. Each function must start with a block comment/brief description; Python docstrings are the chosen equivalent.
13. Error handling, understandable variable names, proper indentation, and clear code are required.

## 3. Choices made to make implementation deterministic

These are implementation recommendations, **not facts stated in the assignment**:

- Use Python 3.11+, Streamlit, scikit-learn, NumPy, and pytest.
- Provide a local browser UI that accepts structured fields and shows module-by-module results.
- Use dataclasses/enums and typed module result objects rather than an unstructured dictionary internally.
- Implement BFS, UCS, A*, backtracking CSP, MRV, degree tie-break, LCV, and forward checking in the project code so their behavior is inspectable.
- Keep campus topology, policy rules, resource inventory, time-slot domains, and synthetic ANN label-generation rules in editable configuration/data files.
- Use a deterministic synthetic training set when no actual labels are supplied; state prominently that it is synthetic.
- Keep algorithm comparison methods (DFS, depth-limited search, iterative deepening, greedy best-first, bidirectional search, RBFS) optional. They must never displace the required BFS/UCS/A* behavior.
- Include a report template; the coding agent must create the final report from actual implemented features, actual test results, and genuine screenshots.

## 4. Ambiguities that must remain visible

- The assignment contains graph labels/headings that appear inconsistent across the two campus graph figures: one graph is captioned “unweighted” while visible edge costs are present, and the following “weighted” caption precedes a drawing without visible costs. Therefore, sample weighted and unweighted graph files are separated and called *editable interpretations of the supplied figure*. The coding agent must not pretend this ambiguity does not exist.
- The prompt shows the seven ANN inputs as Role, RequestType, Severity, TimeSensitivity, CrowdLevel, Distance, Eligibility, but does not provide numeric encodings, dataset rows, thresholds, model metrics, or training/test split. This pack specifies reproducible demo encodings and requires all such choices to be disclosed.
- The assignment does not provide a complete policy table for which role can book which resource/course, actual campus opening times, live occupancy data, official schedules, or a labeled priority dataset. Demo policies must be clearly configurable and must not be described as official university policy.
- The assignment does not mandate a programming language or UI technology. The stack in this pack is an implementation choice.

## 5. Priority if sources conflict

1. Explicit instructions in the assignment PDF.
2. The supplied master diagram, where compatible with the PDF.
3. Module-specific specs in this pack, which operationalize the source without claiming unspecified details are official.
4. Implementation decisions documented by the agent in `docs/ASSUMPTIONS_AND_LIMITATIONS.md` (or the equivalent project file).

If an implementation choice seems to contradict an explicit assignment instruction, do not silently choose the convenient option. Surface it in the README/report and follow the assignment.
