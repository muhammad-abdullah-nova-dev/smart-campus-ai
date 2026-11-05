# Assumptions, Disclosures, and System Limitations

This document formally records all design decisions, implementation assumptions, and operational limitations for the Smart Campus AI Decision Support and Automation System.

---

## 1. Educational and Demonstration Context
- **Synthetic Data**: The assignment does not provide real historical or labeled priority data from a university campus. All ANN priority model training data is generated deterministically using configured formulaic rules (`data/priority_dataset_spec.md`). Model performance numbers reflect convergence on this synthetic distribution, not real-world deployment readiness.
- **Configurable Demo Policies**: The role and resource policies in `config/policies.json` represent classroom illustrative rules rather than official university statutes. Roles, permissions, prerequisites, and resource availability are fully editable.
- **Simulated Identity**: The system accepts simulated user roles (`Student`, `Instructor`, `Staff`) and user IDs for scenario testing. This is not a production authentication or identity management system.

---

## 2. Artificial Neural Network (ANN) Priority Module
- **Triage Isolation (Hard Invariant)**: ANN predictions (`Urgent`, `High`, `Normal`, `Low`, and binary urgent/not-urgent) strictly estimate priority/triage. ANN never authorizes roles, grants permissions, validates prerequisites, allocates rooms, or overrides the Logic/KB engine.
- **Ordinal Feature Encoding**: To align with the master architecture diagram's exact seven scalar inputs (`role`, `request_type`, `severity`, `time_sensitivity`, `crowd_level`, `distance`, `eligibility_signal`), categorical features are encoded ordinally into the [0, 1] range. While convenient for fixed-dimension demonstration, in real-world ML categorical features would typically use one-hot or target embeddings to avoid imposing an artificial order.
- **Distance Scaling**: Distance values are normalized against a configured maximum (`configured_max_distance = 1000.0` meters) and clamped to [0, 1].

---

## 3. Logic and Knowledge Base (Rule Gate)
- **Fail-Closed Principle**: Missing permissions or missing required facts default to `DENIED` or `NEEDS_INFORMATION`. Unknown is never assumed true.
- **Allocation Gate**: For any request requiring an allocation (e.g. `Booking_or_Scheduling`, `Full_Service_Request`), if `LogicResult.status != ALLOWED`, downstream CSP scheduling is strictly blocked.
- **Eligibility Signal Non-Authoritative**: The request input `eligibility_signal` is solely an input feature for ANN priority scoring. The Logic/KB module independently computes eligibility from configured prerequisites and student facts.

---

## 4. Constraint Satisfaction Problem (CSP) Scheduler
- **Exact Algorithm Sequence**: CSP uses genuine backtracking with Minimum Remaining Values (MRV) variable selection, degree heuristic tie-breaking, Least Constraining Value (LCV) domain ordering, and Forward Checking domain pruning with restoration upon backtracking.
- **Illustrative Variables and Domains**: The six-variable graph coloring / scheduling scenario (`G1`–`G6`) with conflict, examiner-clash, supervisor-clash, and `G4 < G3` precedence constraints transcribes the assignment diagram with a demo domain of slots `S1`–`S4`.
- **No Solution Handling**: If a problem is unsatisfiable, CSP returns `status="NO_SOLUTION"` and search statistics. No invalid assignment or fake slot is ever fabricated.

---

## 5. Search and Navigation
- **Graph Caption Ambiguity**: The assignment figures contain ambiguous captions where one diagram is captioned unweighted despite showing edge weights, and another is captioned weighted without costs. We provide separate editable transcriptions:
  - `config/campus_graph_unweighted.json`: unweighted topology evaluated with Breadth-First Search (BFS) for minimum hop count.
  - `config/campus_graph_weighted.json`: edge-cost topology evaluated with Uniform Cost Search (UCS) or A* search.
- **Admissible Heuristic**: Diagram coordinates are pixel/schematic positions, not GPS coordinates. Raw Euclidean distance could overestimate edge costs. Our A* heuristic scales Euclidean distance by the minimum edge-cost to geometric-length ratio across all valid edges, guaranteeing admissibility ($h(n) \le h^*(n)$). If the heuristic is disabled or invalid, the engine safely falls back to UCS.

---

## 6. Pipeline Orchestration & Response Integrity
- **Pipeline Specialization**: The system executes only the modules required for the specific `request_type`. For example, `Navigation_Only` executes Search directly without invoking ANN, Logic/KB, or CSP.
- **Response Invariants**: Response payloads only populate fields for modules that actually executed. If CSP is skipped due to a logic denial, `assignment` is `null` and `routing_decisions` records the reason.
