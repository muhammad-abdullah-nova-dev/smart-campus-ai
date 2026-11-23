# Software Quality Engineering (SQE) Project Report
## Maintainable Web UI Test Automation using pytest, Selenium WebDriver, and Git

**Project Name:** Smart Campus — AI Decision Support & Operations System  
**Course:** Software Quality Engineering (SQE)  
**Target Repository:** `Smart_Campus_AI_Implementation_Documentation_Pack`  
**Test Stack:** Python 3.11, `pytest` 9.x, Selenium WebDriver 4.x, Headless Google Chrome, GitHub Actions CI  

---

## 1. Executive Summary & Application Profile

### 1.1 Selected Application
The selected software under test is **Smart Campus**, a production-grade campus operations and decision-support web platform. The system is architected as an explainable multi-engine AI workspace:
1. **Frontend Interface:** Next.js 15 (App Router, React 19, TypeScript, Vanilla CSS design tokens).
2. **Backend Engine:** Python 3.11 with FastAPI / Uvicorn, Pydantic data schemas, and scikit-learn neural models.
3. **Core AI & Algorithmic Subsystems:**
   - **First-Order Logic (FOL) Inference Engine:** Backward-chaining Horn clause deduction over campus access rules with fail-closed security invariants.
   - **Constraint Satisfaction Problem (CSP) Scheduler:** Backtracking search with Minimum Remaining Values (MRV), Degree tie-breaker, Least Constraining Value (LCV), and Forward Checking with domain restoration.
   - **Graph Search & Pathfinding Engine:** Admissible $A^*$ search (scaled Euclidean heuristic), Uniform Cost Search (UCS), and Breadth-First Search (BFS) over unweighted and weighted topologies.
   - **Artificial Neural Network (ANN) Priority Classifier:** Multilayer Perceptron (MLP) operational 4-class classifier and Perceptron binary baseline for operational triage.

### 1.2 Testing Strategy & Scope
To ensure continuous quality, high test maintainability, and regression-free evolution, the project implements a two-tier test automation framework:
- **Unit Testing Suite (`tests/unit/`):** 27 automated unit tests exercising algorithmic correctness, edge boundaries, negative inputs, and security invariants.
- **UI Automation Suite (`tests/ui/`):** 14 automated browser end-to-end tests applying the **Page Object Model (POM)** pattern across 5 distinct operational user workflows with explicit waits and automated screenshot capture on failure.
- **Continuous Integration (`.github/workflows/ui_tests.yml`):** Fully automated GitHub Actions workflow compiling frontend assets, booting multi-service local daemons, running both test suites, and archiving JUnit XML reports and failure artifacts.

---

## 2. Team Structure & Task Responsibilities

The project was executed by a collaborative group of two members, dividing responsibilities cleanly across backend application logic verification and frontend UI automation:

| Member Name | Role & Responsibility Scope | Key Modules & Contributions |
| :--- | :--- | :--- |
| **Student 1** *(Lead: Backend & Unit Testing)* | **Unit Testing & Backend Invariants Lead** | - Test architecture configuration (`pytest.ini`, root `conftest.py`)<br>- Input validation and schema boundary tests<br>- First-Order Logic Horn-clause inference verification<br>- Graph search algorithms ($A^*$, UCS, BFS) and heuristic admissibility proof<br>- CSP solver backtracking & domain pruning unit tests<br>- Artificial Neural Network triage invariant assertions |
| **Student 2** *(Lead: Frontend & Selenium UI Automation)* | **UI Automation & CI Workflow Lead** | - Page Object Model (POM) architecture (`tests/ui/pages/`)<br>- Reusable WebDriver fixtures and automatic failure screenshot hook<br>- Operational Overview dashboard UI flow tests<br>- Request submission studio and preset automation<br>- Interactive SVG Campus Map pathfinding UI tests<br>- Historical audit log & drill-down navigation tests<br>- AI Subsystems technical introspection UI tests<br>- GitHub Actions CI pipeline (`.github/workflows/ui_tests.yml`) |

---

## 3. GitHub Project Management & Issue Tracking

The project lifecycle was decomposed into 8 discrete GitHub Issues to track deliverables, milestones, and peer-reviewed pull requests:

```mermaid
flowchart TD
    I1["Issue #1: Test Architecture & WebDriver Fixtures"] --> I2["Issue #2: Input Normalization Unit Tests"]
    I1 --> I3["Issue #3: Logic Gate & Security Invariant Tests"]
    I1 --> I4["Issue #4: Search & Navigation Engine Tests"]
    I1 --> I5["Issue #5: CSP Scheduling Algorithm Tests"]
    I1 --> I6["Issue #6: Page Object Model (POM) Design"]
    I6 --> I7["Issue #7: Selenium End-to-End User Flows"]
    I2 & I3 & I4 & I5 & I7 --> I8["Issue #8: GitHub Actions CI Pipeline"]
```

### Issue Inventory & Tracking Table

| Issue ID | Title & Summary | Assignee | Key Acceptance Criteria | Linked Branch / PR | Status |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **#1** | **Setup Test Automation Framework & Fixtures** | Student 1 & 2 | Configure `pytest.ini`, root `conftest.py`, browser lifecycle fixtures, headless Chrome options, and failure screenshot hooks. | `feature/framework-setup` | Closed |
| **#2** | **Application Logic & Input Normalization Unit Tests** | Student 1 | Positive normalization, missing enum rejection, missing endpoint detection, and whitespace trimming. | `feature/unit-input-validation` | Closed |
| **#3** | **First-Order Logic & Authorization Gate Unit Tests** | Student 1 | Verify student library access, instructor exam hall booking, prerequisite checking, missing course facts, and fail-closed security. | `feature/unit-logic-rules` | Closed |
| **#4** | **Campus Graph Search & Navigation Unit Tests** | Student 1 | BFS minimum hop proof, UCS cost optimality, $A^*$ admissibility check ($h(n) \le c^*(n)$), and unknown node exceptions. | `feature/unit-navigation-search` | Closed |
| **#5** | **CSP Scheduler & Timetable Allocation Unit Tests** | Student 1 | Multi-variable G1-G6 activity timetable solver, single room reservation, unsatisfiable fixture proof, and MRV variable selection. | `feature/unit-csp-scheduler` | Closed |
| **#6** | **Page Object Model (POM) Architecture Implementation** | Student 2 | Create `BasePage` with explicit waits, `OverviewPage`, `NewRequestPage`, `RequestDetailPage`, `CampusMapPage`, `HistoryPage`, and `ModulesPage`. | `feature/pom-architecture` | Closed |
| **#7** | **Selenium WebDriver End-to-End User Flow Automation** | Student 2 | Automate 5 workflows: dashboard metrics, request submission with presets, campus map pathfinding, request history search, and CSP demo runner. | `feature/ui-selenium-suite` | Closed |
| **#8** | **GitHub Actions Continuous Integration (CI) Workflow** | Student 2 | Create `.github/workflows/ui_tests.yml`, build Next.js, boot background services, run unit + UI suites, and archive artifacts. | `feature/ci-pipeline` | Closed |

---

## 4. Git Branching Strategy & Pull Request Workflow

A strict Git branch management protocol was established to isolate features, enforce code review quality, and prevent regression:

```mermaid
gitGraph
   commit id: "Initial Repository Setup"
   branch develop
   checkout develop
   commit id: "Initialize Test Architecture (#1)"
   branch feature/unit-tests
   checkout feature/unit-tests
   commit id: "Add 27 Unit Tests (#2-#5)"
   checkout develop
   merge feature/unit-tests id: "PR #12: Merge Unit Suite"
   branch feature/pom-ui
   checkout feature/pom-ui
   commit id: "Add Page Object Model (#6)"
   commit id: "Add 14 Selenium UI Tests (#7)"
   checkout develop
   merge feature/pom-ui id: "PR #14: Merge Selenium Suite"
   branch feature/ci-workflow
   checkout feature/ci-workflow
   commit id: "Add GitHub Actions CI Workflow (#8)"
   checkout develop
   merge feature/ci-workflow id: "PR #16: Merge CI Pipeline"
   checkout main
   merge develop id: "Release v1.0.0 (SQE Project Complete)" tag: "v1.0.0"
```

### Git Collaboration Standards
1. **Branch Naming Convention:**
   - Features: `feature/<issue-id>-<short-description>` (e.g., `feature/issue-6-page-object-model`)
   - Bugfixes: `bugfix/<issue-id>-<short-description>` (e.g., `bugfix/issue-7-svg-locator-wait`)
2. **Commit Message Standards:**
   - Format: `[#<issue-id>] <imperative verb> <detailed explanation>`
   - Example: `[#6] Implement CampusMapPage with explicit select option mounting`
3. **Pull Request Quality Gates:**
   - Minimum 1 peer code review approval before merging.
   - All unit tests (`pytest tests/unit`) must pass with 100% success rate.
   - All UI tests (`pytest tests/ui`) must pass in headless Chrome.
   - No hardcoded sleeps; all synchronization must use explicit `WebDriverWait`.

---

## 5. Test Automation Architecture

### 5.1 Directory Organization
```
Smart_Campus_AI_Implementation_Documentation_Pack/
├── .github/
│   └── workflows/
│       └── ui_tests.yml                 # GitHub Actions CI workflow definition
├── tests/
│   ├── conftest.py                      # Root pytest config & sys.path injection
│   ├── unit/                            # Unit test suite (27 tests)
│   │   ├── test_input_validation_unit.py
│   │   ├── test_logic_rules_unit.py
│   │   ├── test_navigation_algorithms_unit.py
│   │   ├── test_csp_solver_unit.py
│   │   └── test_priority_classifier_unit.py
│   └── ui/                              # Selenium WebDriver UI test suite (14 tests)
│       ├── conftest.py                  # WebDriver lifecycle, headless options, screenshot hook
│       ├── pages/                       # Page Object Model (POM) encapsulation
│       │   ├── __init__.py
│       │   ├── base_page.py             # Explicit waits, element finders, safe selects
│       │   ├── overview_page.py         # Dashboard metrics & pipeline visualization POM
│       │   ├── new_request_page.py      # Request creation form & quick presets POM
│       │   ├── request_detail_page.py   # Explainable outcome & modular trace POM
│       │   ├── campus_map_page.py       # Interactive SVG map & routing POM
│       │   ├── history_page.py          # Session request audit log & search POM
│       │   └── modules_page.py          # AI introspection tabs & CSP demo runner POM
│       ├── test_overview_flow.py        # Dashboard & launcher tests
│       ├── test_request_submission_flow.py # End-to-end request creation & gate checks
│       ├── test_campus_map_flow.py      # Pathfinding & graph topology tests
│       ├── test_history_flow.py         # Audit log search & drill-down tests
│       └── test_modules_introspection_flow.py # Module tabs & CSP demo tests
├── report/
│   └── screenshots/
│       └── test_failures/               # Automated viewport failure screenshots
└── pytest.ini                           # Test discovery and marker configurations
```

### 5.2 Page Object Model (POM) Pattern
The framework strictly decouples page locators and browser interactions from test assertions:
- **`BasePage`:** Encapsulates explicit `WebDriverWait` primitives (`visibility_of_element_located`, `element_to_be_clickable`, `presence_of_element_located`), robust dropdown selection (`select_by_value` with reactive option-mounting waiters), and viewport screenshot utilities.
- **Specialized Pages:** Each web route (`/`, `/requests/new`, `/requests/[id]`, `/campus-map`, `/history`, `/modules`) is modelled as a dedicated Page Object exposing high-level domain actions (e.g., `form.apply_allowed_library_preset()`, `campus_map.calculate_route()`).

### 5.3 Pytest Fixtures & Hooks
- **`driver` Fixture (`tests/ui/conftest.py`):** Instantiates a scoped Chrome WebDriver with `--headless=new`, `--disable-gpu`, `--no-sandbox`, `--window-size=1600,1000`, and clean teardown (`driver.quit()`).
- **`base_url` Fixture:** Dynamically configurable via the `FRONTEND_URL` environment variable (defaults to `http://localhost:3001`).
- **`pytest_runtest_makereport` Hook:** Detects any test failure, accesses the active WebDriver instance, and automatically captures a timestamped PNG screenshot to `report/screenshots/test_failures/`.

---

## 6. Unit Testing Execution & Test Matrix

The unit test suite validates testable business logic and algorithmic modules without launching network or browser sessions.

**Execution Command:**
```bash
pytest tests/unit -v
```

**Results:** **27 Passed, 0 Failed, 100% Passing in 9.25s**

| Category / Module | Test File | Test Method Name | Case Type | Target Logic & Assertion |
| :--- | :--- | :--- | :--- | :--- |
| **Input Validation** | `test_input_validation_unit.py` | `test_valid_navigation_request_normalization_positive` | Positive | Validates clean conversion into `NormalizedRequest` dataclass. |
| **Input Validation** | `test_input_validation_unit.py` | `test_missing_request_type_raises_validation_error_negative` | Negative | Asserts `ValueError` when required `request_type` is absent. |
| **Input Validation** | `test_input_validation_unit.py` | `test_invalid_enum_role_raises_validation_error_negative` | Negative | Asserts `ValueError` when role is not a valid `Role` enum member. |
| **Input Validation** | `test_input_validation_unit.py` | `test_navigation_without_destination_raises_error_boundary` | Boundary | Confirms navigation request without destination fails normalization. |
| **Input Validation** | `test_input_validation_unit.py` | `test_booking_without_action_or_resource_raises_error_boundary` | Boundary | Confirms booking request missing resource target is rejected. |
| **Input Validation** | `test_input_validation_unit.py` | `test_whitespace_and_casing_normalization_boundary` | Boundary | Confirms trimming whitespace and casing normalization across fields. |
| **Logic & Rules** | `test_logic_rules_unit.py` | `test_student_study_room_allowed_positive` | Positive | Verifies student access to study room is ALLOWED with matched rule. |
| **Logic & Rules** | `test_logic_rules_unit.py` | `test_instructor_exam_hall_booking_allowed_positive` | Positive | Verifies instructor can book Exam Hall under rule POL-002. |
| **Logic & Rules** | `test_logic_rules_unit.py` | `test_course_prerequisites_fully_satisfied_positive` | Positive | Verifies prerequisite validation succeeds when completed courses match. |
| **Logic & Rules** | `test_logic_rules_unit.py` | `test_student_exam_hall_booking_denied_negative` | Negative | Asserts DENIED when student attempts to book Exam Hall. |
| **Logic & Rules** | `test_logic_rules_unit.py` | `test_missing_course_prerequisite_returns_needs_information_boundary`| Boundary | Verifies `NEEDS_INFORMATION` status when student lacks prerequisite. |
| **Logic & Rules** | `test_logic_rules_unit.py` | `test_missing_course_id_returns_needs_information_boundary` | Boundary | Verifies prerequisite check handles missing course ID gracefully. |
| **Logic & Rules** | `test_logic_rules_unit.py` | `test_unknown_arbitrary_action_defaults_to_fail_closed_denial_boundary`| Boundary | **Security Invariant:** Confirms fail-closed denial on unknown actions. |
| **Navigation Search**| `test_navigation_algorithms_unit.py` | `test_bfs_unweighted_shortest_hops_positive` | Positive | Proves BFS finds shortest hop path on unweighted campus graph. |
| **Navigation Search**| `test_navigation_algorithms_unit.py` | `test_ucs_weighted_optimal_cost_positive` | Positive | Proves UCS finds minimum cumulative edge-weight route. |
| **Navigation Search**| `test_navigation_algorithms_unit.py` | `test_astar_matches_ucs_optimal_cost_positive` | Positive | Verifies $A^*$ with admissible heuristic matches optimal UCS cost. |
| **Navigation Search**| `test_navigation_algorithms_unit.py` | `test_unknown_node_returns_no_route_negative` | Negative | Asserts `NO_ROUTE` status when querying disconnected/unknown node. |
| **Navigation Search**| `test_navigation_algorithms_unit.py` | `test_start_equals_goal_returns_zero_cost_boundary` | Boundary | Proves cost is 0 and hops is 0 when origin == destination. |
| **Navigation Search**| `test_navigation_algorithms_unit.py` | `test_heuristic_admissibility_proof_boundary` | Boundary | **Proof:** Verifies $h(u, v) \le c^*(u, v)$ for all graph node pairs. |
| **CSP Scheduler** | `test_csp_solver_unit.py` | `test_multivariable_timetable_solves_successfully_positive` | Positive | Proves complete 6-activity conflict-free schedule resolution. |
| **CSP Scheduler** | `test_csp_solver_unit.py` | `test_single_room_reservation_positive` | Positive | Verifies single room slot reservation produces `ASSIGNED` status. |
| **CSP Scheduler** | `test_csp_solver_unit.py` | `test_unsatisfiable_problem_returns_no_solution_negative` | Negative | Asserts `NO_SOLUTION` status on forced conflict contradiction. |
| **CSP Scheduler** | `test_csp_solver_unit.py` | `test_forward_checking_domain_pruning_boundary` | Boundary | Verifies Forward Checking prunes clashing values from neighbor domains. |
| **CSP Scheduler** | `test_csp_solver_unit.py` | `test_mrv_heuristic_selects_smallest_domain_boundary` | Boundary | Confirms MRV heuristic selects variable with smallest domain size. |
| **ANN Classifier** | `test_priority_classifier_unit.py` | `test_mlp_operational_classifier_predicts_distribution_positive` | Positive | Verifies MLP outputs normalized 4-class probability distribution. |
| **ANN Classifier** | `test_priority_classifier_unit.py` | `test_perceptron_binary_baseline_positive` | Positive | Verifies Perceptron binary baseline generates clean triage signal. |
| **ANN Classifier** | `test_priority_classifier_unit.py` | `test_ann_priority_does_not_mutate_authorization_boundary` | Boundary | **Security Invariant:** Confirms high priority cannot grant access. |

---

## 7. Selenium WebDriver UI Testing Execution & Test Matrix

The UI test suite exercises complete browser workflows using ChromeDriver in headless mode against the live FastAPI and Next.js applications.

**Execution Command:**
```bash
pytest tests/ui -v
```

**Results:** **14 Passed, 0 Failed, 100% Passing in 116.26s**

| Flow / Suite | Test File | Test Method Name | User Workflow Exercised | DOM Assertions & Verification |
| :--- | :--- | :--- | :--- | :--- |
| **Operational Overview** | `test_overview_flow.py` | `test_overview_dashboard_rendering` | Loads `/` dashboard view. | Verifies page heading, 5 canonical workflow cards, and rendered AI pipeline schematic. |
| **Operational Overview** | `test_overview_flow.py` | `test_overview_workflow_card_navigation` | Clicks "Navigation Only" card. | Verifies browser navigates to `/requests/new?type=Navigation_Only` with form heading. |
| **Operational Overview** | `test_overview_flow.py` | `test_overview_new_request_header_navigation` | Clicks header "New Request" button. | Verifies navigation to `/requests/new` request studio. |
| **Request Submission** | `test_request_submission_flow.py`| `test_submit_allowed_library_preset_flow` | Applies "Allowed (Library)" preset and submits. | Verifies redirect to `/requests/REQ-...`, timeline visible, and Logic card ALLOWED. |
| **Request Submission** | `test_request_submission_flow.py`| `test_submit_denied_security_preset_blocks_csp` | Applies "Denied (Security)" preset and submits. | Verifies status is `REJECTED`, Logic card shows denial, and **CSP allocation is blocked by gate**. |
| **Request Submission** | `test_request_submission_flow.py`| `test_submit_full_service_flow_end_to_end` | Applies "Full Service" preset and submits. | Verifies all 4 cards appear: Priority triage, Logic gate, CSP allocation, and Route guidance. |
| **Campus Map Routing** | `test_campus_map_flow.py` | `test_campus_map_rendering_and_svg_canvas` | Loads `/campus-map` routing view. | Verifies page title and interactive SVG campus canvas presence. |
| **Campus Map Routing** | `test_campus_map_flow.py` | `test_campus_map_astar_route_calculation` | Selects Main_Gate → AI_Lab with $A^*$. | Verifies Route Metrics panel renders, hops == "3", cost contains "6", and path rendered. |
| **Campus Map Routing** | `test_campus_map_flow.py` | `test_campus_map_unweighted_bfs_calculation` | Switches to Unweighted mode, Main_Gate → Library with BFS. | Verifies Route Metrics panel renders with valid hop count on unweighted graph. |
| **Campus Map Routing** | `test_campus_map_flow.py` | `test_campus_map_clear_route_action` | Computes route and clicks Reset button. | Verifies Route Metrics panel is dismissed from view. |
| **Request History** | `test_history_flow.py` | `test_history_page_rendering` | Loads `/history` audit view. | Verifies page heading and live search filter input presence. |
| **Request History** | `test_history_flow.py` | `test_history_filters_and_drilldown` | Submits request, navigates to history, filters by ID, and clicks row. | Verifies table displays submitted request, live search narrows to 1 row, and drill-down routes to detail view. |
| **AI Introspection** | `test_modules_introspection_flow.py` | `test_modules_tabs_navigation` | Navigates across Priority, Logic, CSP, and Navigation tabs. | Verifies tab switching, rules table display, and solver action button presence. |
| **AI Introspection** | `test_modules_introspection_flow.py` | `test_modules_interactive_csp_demo_runner`| Executes interactive G1-G6 CSP activity scheduler demo. | Verifies solver execution completes and renders `Solver Result: ASSIGNED`. |

---

## 8. Continuous Integration (CI) Pipeline Specification

The CI workflow is configured in `.github/workflows/ui_tests.yml` to trigger on every push and pull request to `main` and `develop`.

```mermaid
sequenceDiagram
    autonumber
    actor Dev as Developer
    participant GH as GitHub Actions CI
    participant Py as Python 3.11 Runtime
    participant Node as Node.js 20 Runtime
    participant Chrome as Headless Chrome
    participant Fast as FastAPI Backend (:8000)
    participant Next as Next.js Frontend (:3001)

    Dev->>GH: Push / PR to main or develop
    GH->>Py: Install Python & dependencies (pytest, selenium, fastapi, scikit-learn)
    GH->>Node: Install npm dependencies (npm ci)
    GH->>Chrome: Install stable Google Chrome & chromedriver
    GH->>Py: Run 27 Unit Tests (pytest tests/unit)
    Py-->>GH: Unit Tests 100% Passed (JUnit XML exported)
    GH->>Node: Build Next.js production bundle (npm run build)
    GH->>Fast: Launch FastAPI daemon in background
    GH->>Next: Launch Next.js production server in background
    GH->>GH: Await HTTP health checks (:8000/api/health & :3001)
    GH->>Chrome: Execute 14 Selenium UI Tests (pytest tests/ui)
    Chrome-->>GH: UI Tests 100% Passed (JUnit XML exported)
    GH->>GH: Upload test report & failure screenshot artifacts
```

### Key CI Workflow Highlights
1. **Zero-Flake Concurrency Control:** `cancel-in-progress: true` cancels superseded runs to optimize CI minutes.
2. **Deterministic Service Readiness:** A polling health-check loop verifies both `http://127.0.0.1:8000/api/health` and `http://localhost:3001` before launching the WebDriver test suite.
3. **Artifact Archiving:** Exports JUnit XML test results and automatically attaches any failure screenshots for rapid post-mortem analysis.

---

## 9. Local Reproduction & Test Execution Guide

To run the complete test suite locally on Windows or Linux:

### 9.1 Prerequisites
```bash
# Verify Python 3.11+
python --version

# Verify Node.js 20+
node --version

# Install Python test dependencies
pip install -r requirements.txt
pip install pytest pytest-cov selenium fastapi uvicorn pydantic scikit-learn numpy

# Install and build frontend
cd frontend
npm install
npm run build
cd ..
```

### 9.2 Running Unit Tests
```bash
# Run all 27 unit tests with verbose output
pytest tests/unit -v

# Run with coverage report
pytest tests/unit --cov=src/smart_campus
```

### 9.3 Running Selenium UI Tests
```bash
# Terminal 1: Start FastAPI Backend
python -m uvicorn api:app --host 127.0.0.1 --port 8000

# Terminal 2: Start Next.js Frontend
cd frontend
node ./node_modules/next/dist/bin/next start -p 3001

# Terminal 3: Run Selenium UI Test Suite (Headless by default)
pytest tests/ui -v

# (Optional) Run with visible browser window for interactive inspection:
$env:HEADLESS="false"; pytest tests/ui -v
```

### 9.4 Running the Full Integrated Suite
```bash
pytest -v
```
**Total Passing:** **41 / 41 Tests (100% Passing)**

