# 13 - Requirement Traceability Matrix

| Assignment requirement | Primary implementation area | Mandatory test/evidence |
|---|---|---|
| Structured request, validation, normalization | preprocessing / request contract | valid + malformed request tests; screenshot |
| Request Router decides module path | routing/orchestrator | exact module-order tests for all 5 types |
| Perceptron binary baseline | priority module | binary class test; report snippet/screenshot |
| MLP four-class priority | priority module | class/probability output test; generated metrics |
| ANN never authorizes | routing + Logic/KB boundary | test that ANN prediction cannot override DENIED |
| FOL/rule-based eligibility and authorization | Logic/KB | allowed/denied/unknown cases with rule traces |
| Logic gate before CSP | orchestrator | spy/mock test proves CSP not called after denial |
| CSP allocation under constraints | CSP scheduler | satisfiable + unsatisfiable tests; schedule screenshot |
| MRV / degree / LCV / forward checking | CSP heuristics | instrumented stats or trace showing each used |
| BFS for unweighted routes | navigation | known shortest-hop path test |
| A* weighted route with suitable heuristic | navigation | compare cost with UCS on test graphs |
| UCS fallback | navigation | weighted no-heuristic test |
| Route guidance conditional behavior | router + Search | route true/false integration tests |
| Unified final response | response aggregation | response schema and invariants tests |
| Student/Instructor/optional Staff | config + form | UI role selection and policy tests |
| Good error handling | all module boundaries | malformed/unknown-node/no-solution/no-route cases |
| Docstring/comment block at function start | all source/tests | review/lint script or manual audit |
| Readable names/formatting | whole repository | formatter/linter and code review |
| PDF project report with code/screenshots/run sequence | report generation | report PDF exists and is visually checked |
| ZIP source submission | packaging script | archive listing and clean extraction smoke test |
