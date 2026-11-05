# Smart Campus AI Decision Support and Automation System

This is an implementation-ready specification pack for the Fall 2026 AI Lab capstone. It is based on the supplied assignment PDF and master architecture diagram. It is **not the implementation itself**; use `MASTER_AGENT_PROMPT.md` with your coding agent to build the application.

## Start here

1. Read `docs/00_SOURCE_OF_TRUTH_AND_DECISIONS.md` to separate assignment requirements from implementation choices.
2. Read `docs/01_SRS.md` and `docs/02_SYSTEM_ARCHITECTURE.md` for scope and module boundaries.
3. Read the module specifications in `docs/04_ANN_PRIORITY_SPEC.md` through `docs/08_RESPONSE_AND_ERRORS.md`.
4. Review the sample data and contracts in `contracts/` and `config/`.
5. Give `MASTER_AGENT_PROMPT.md` to your agent while making the entire pack available in its workspace.

## Pack contents

- `MASTER_AGENT_PROMPT.md`: the full build directive for an AI coding agent.
- `docs/`: software requirements, routing, architecture, module contracts, tests, demos, report, and submission guidance.
- `contracts/`: JSON Schema definitions for normalized requests and final responses.
- `config/`: editable example campus graphs, policy rules, and a scheduling problem.
- `data/`: requirements for the reproducible synthetic ANN training dataset.
- `report/`: report template source and final-report checklist.
- `assets/master_ai_diagram.png`: the supplied master architecture diagram.
- `reference/assignment_brief.pdf`: the supplied assignment brief for direct source inspection.

## Recommended implementation stack (a documented choice, not an assignment mandate)

- Python 3.11+
- Streamlit for a simple local structured-request interface
- scikit-learn and NumPy for the Perceptron and MLP classifiers
- pytest for automated tests
- JSON for small editable policy, graph, and scheduling configuration files

The documents require classical search and CSP behavior to be implemented explicitly and tested. A graph library may be used for drawing or loading data, but do not delegate BFS, UCS, A*, or CSP variable-selection/forward-checking logic to a black box.

## Important data note

The priority training examples and policy defaults described here are educational demo data because the assignment does not supply a labeled priority dataset or complete role-permission policy. Label them as synthetic/configurable in the UI and report. Never claim synthetic model performance proves real-campus readiness.

## How to use the agent prompt

Open this entire folder as the coding agent's workspace so it can read `docs/`, `contracts/`, `config/`, `data/`, `assets/`, and `reference/`. Then paste the contents of `MASTER_AGENT_PROMPT.md` into the agent or ask it to execute that prompt. Tell it to **implement in this workspace**, run the tests, and continue through report and ZIP generation. Do not send only the prompt without the supporting docs and configuration files.

The included Word/PDF report files are templates; the agent must replace their placeholders with actual results, genuine screenshots, and observed test output once the app is built.
