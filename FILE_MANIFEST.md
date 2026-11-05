# File Manifest

## Start and implementation prompt
- `README.md` - start-here guide, scope, recommended stack, data caveats.
- `MASTER_AGENT_PROMPT.md` - full copy-ready agent directive to implement, test, document, and package the core AI system.
- `MASTER_NEXTJS_UI_IMPLEMENTATION_PROMPT.md` - copy-ready directive to audit the implemented system, build a premium Next.js UI, add/extend a thin API layer, connect it to the existing engine, test and package the integrated application.
- `FILE_MANIFEST.md` - this inventory.

## Requirements and design
- `docs/00_SOURCE_OF_TRUTH_AND_DECISIONS.md` - assignment-derived requirements vs. engineering choices and unresolved ambiguities.
- `docs/01_SRS.md` - purpose, users, functional/non-functional requirements, scope, and acceptance criteria.
- `docs/02_SYSTEM_ARCHITECTURE.md` - module responsibilities, routing matrix, interfaces, dependencies, and recommended project layout.
- `docs/03_REQUEST_CONTRACTS_AND_ROUTING.md` - canonical fields, validation, route rules, and failure behavior.
- `docs/04_ANN_PRIORITY_SPEC.md` - seven ANN features/encodings, Perceptron, MLP, synthetic data, training/evaluation rules.
- `docs/05_LOGIC_KB_SPEC.md` - facts, rules, allow/deny/unknown outcomes, explanations, and CSP gate invariant.
- `docs/06_CSP_SCHEDULER_SPEC.md` - CSP variables/domains/constraints, MRV, degree, LCV, forward checking, and output.
- `docs/07_SEARCH_NAVIGATION_SPEC.md` - BFS/UCS/A*, heuristic rules, campus graph caveat, and routing integration.
- `docs/08_RESPONSE_AND_ERRORS.md` - response fields, status model, aggregation invariants, and errors.
- `docs/09_CAMPUS_DATA_AND_SEED_POLICY.md` - map nodes, resources, policy/data provenance, and sample assumptions.
- `docs/10_TEST_PLAN.md` - unit, integration, negative, and acceptance tests.
- `docs/11_UI_AND_DEMO_SCENARIOS.md` - UI expectations and eight demo paths.
- `docs/12_IMPLEMENTATION_PLAN.md` - phased build plan with exit gates.
- `docs/13_TRACEABILITY_MATRIX.md` - assignment requirements mapped to implementation and evidence.
- `docs/14_REPORT_AND_SUBMISSION.md` - report, screenshots, ZIP, and submission checklist.
- `docs/15_ASSUMPTIONS_RISKS_OPEN_ITEMS.md` - assumptions, risks, mitigations, and unresolved questions.
- `docs/16_PREMIUM_UI_DESIGN_SYSTEM.md` - binding premium visual direction, UI routes, states, motion, accessibility and definition of done.
- `docs/UI_API_CONTRACT_TEMPLATE.md` - endpoint and error-contract template the agent must update to match actual code.

## Machine-readable contracts
- `contracts/request.schema.json` - normalized request JSON Schema.
- `contracts/response.schema.json` - final response JSON Schema.

## Example configuration/data
- `config/campus_graph_weighted.json` - active illustrative weighted campus graph.
- `config/campus_graph_unweighted.json` - active illustrative unweighted graph.
- `config/policies.json` and `config/policies.example.json` - editable classroom demo rules and sample users.
- `config/resources.json` and `config/resources.example.json` - sample resources, slots, and reservations.
- `config/scheduling_problem.json` and `config/scheduling_problem.example.json` - six-variable CSP sample with conflict/precedence constraints and unsatisfiable fixture.
- `data/priority_dataset_spec.md` - required synthetic ANN dataset fields, provenance, and reproducibility rules.

## Report templates
- `report/Project_Report_Template.md` - report structure and writing prompts.
- `report/Project_Report_Template.docx` - editable Microsoft Word template.
- `report/Project_Report_Template.pdf` - PDF copy of the blank template; replace placeholders after implementation.

## Supplied references
- `assets/master_ai_diagram.png` - provided master architecture diagram.
- `reference/assignment_brief.pdf` - original supplied assignment instructions.
