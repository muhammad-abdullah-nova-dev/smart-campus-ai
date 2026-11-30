# Smart Campus AI — Complete Step-by-Step Testing & Verification Workflow

This document provides a comprehensive, end-to-end testing guide to verify that the **Smart Campus AI Decision Support & Automation System** and every single one of its constituent subsystems are functioning 100% correctly.

All UI scenarios in **Part 4** are strictly aligned with the **exact fields, dropdown options, and 1-click presets present in the Next.js user interface**.

---

## Table of Contents
1. [Part 1: Automated Test Suites (80 Total Tests)](#part-1-automated-test-suites-80-total-tests)
2. [Part 2: Starting the Development Servers](#part-2-starting-the-development-servers)
3. [Part 3: Subsystem API Verification (CURL / REST Payloads)](#part-3-subsystem-api-verification-curl--rest-payloads)
4. [Part 4: Interactive Web UI Demonstration Scenarios (D1 – D11)](#part-4-interactive-web-ui-demonstration-scenarios-d1--d11)
   - [UI Form Field Reference Guide](#ui-form-field-reference-guide-requestsnew)
   - [D1: Navigation-Only Pathfinding](#scenario-d1-navigation-only-pathfinding)
   - [D2: Eligibility Check (Preset: "Allowed (Library)")](#scenario-d2-eligibility-check-preset-allowed-library)
   - [D3: Security Denied (Preset: "Denied (Security)")](#scenario-d3-security-denied-preset-denied-security)
   - [D4: Timetable Allocation (Preset: "Booking CSP")](#scenario-d4-timetable-allocation-preset-booking-csp)
   - [D5: Urgent Priority Triage](#scenario-d5-urgent-service-request-triage)
   - [D6: Full Service Comprehensive Pipeline (Preset: "Full Service")](#scenario-d6-full-service-comprehensive-pipeline-preset-full-service)
   - [D7: CSP Resource Exhaustion (Unsatisfiable Timetable)](#scenario-d7-csp-resource-exhaustion-unsatisfiable-timetable-on-modules)
   - [D8: Dual-Engine Campus Map & Path Comparison](#scenario-d8-dual-engine-campus-map--path-comparison)
   - [D9: 3D Panoramic Campus Digital Twin (Sunlit Day & Flight)](#scenario-d9-3d-panoramic-campus-digital-twin-sunlit-day--flight)
   - [D10: 3D Neural Network Spatial Visualizer](#scenario-d10-3d-neural-network-spatial-visualizer-on-modules)
   - [D11: 3D CSP Timetable Hypercube & Forward Checking](#scenario-d11-3d-csp-timetable-hypercube--forward-checking-on-modules)
5. [Part 5: Verification Checklist Summary](#part-5-verification-checklist-summary)

---

## Part 1: Automated Test Suites (80 Total Tests)

Run these automated test commands from the project root directory in PowerShell or Bash.

### 1. Core AI Algorithms, Unit & Regression Suite (66 Tests)
Verifies:
- **FOL Logic Engine & Facts**: Forward chaining, security gates, fail-closed rule semantics.
- **CSP Backtracking Scheduler**: MRV, Degree Heuristic, LCV, Forward Checking domain pruning.
- **Search & Navigation Algorithms**: BFS, UCS, A* admissibility proofs, campus graph topology.
- **ANN Priority Estimators**: Perceptron baseline & Multiclass MLP (4, 3) hidden layers.
- **Request Preprocessing & Schema Validation**: Pydantic input models, normalization, JSON Schemas.
- **AST Docstring Compliance**: 100% docstring coverage across all modules and tests.

```powershell
pytest --ignore=tests/ui -v
```
**Expected Output**:
```
============================= 66 passed in ~8-10s =============================
```

### 2. End-to-End Headless Selenium WebDriver UI Suite (14 Tests)
Verifies live Next.js user workflows against the running backend (Overview dashboard, Request submission studio, 3D Campus map, History log, and Modules introspection).

```powershell
pytest tests/ui -v
```
**Expected Output**:
```
tests/ui/test_campus_map_flow.py::TestCampusMapFlow::test_campus_map_rendering_and_svg_canvas PASSED
tests/ui/test_campus_map_flow.py::TestCampusMapFlow::test_campus_map_astar_route_calculation PASSED
tests/ui/test_campus_map_flow.py::TestCampusMapFlow::test_campus_map_unweighted_bfs_calculation PASSED
tests/ui/test_campus_map_flow.py::TestCampusMapFlow::test_campus_map_clear_route_action PASSED
tests/ui/test_history_flow.py::TestHistoryFlow::test_history_page_rendering PASSED
tests/ui/test_history_flow.py::TestHistoryFlow::test_history_filters_and_drilldown PASSED
tests/ui/test_modules_introspection_flow.py::TestModulesIntrospectionFlow::test_modules_tabs_navigation PASSED
tests/ui/test_modules_introspection_flow.py::TestModulesIntrospectionFlow::test_modules_interactive_csp_demo_runner PASSED
tests/ui/test_overview_flow.py::TestOverviewFlow::test_overview_dashboard_rendering PASSED
tests/ui/test_overview_flow.py::TestOverviewFlow::test_overview_workflow_card_navigation PASSED
tests/ui/test_overview_flow.py::TestOverviewFlow::test_overview_new_request_header_navigation PASSED
tests/ui/test_request_submission_flow.py::TestRequestSubmissionFlow::test_submit_allowed_library_preset_flow PASSED
tests/ui/test_request_submission_flow.py::TestRequestSubmissionFlow::test_submit_denied_security_preset_blocks_csp PASSED
tests/ui/test_request_submission_flow.py::TestRequestSubmissionFlow::test_submit_full_service_flow_end_to_end PASSED
============================= 14 passed =============================
```

---

## Part 2: Starting the Development Servers

To perform interactive manual testing, start both servers in two separate terminal windows.

### Terminal 1: FastAPI Backend
```powershell
python -m uvicorn api:app --host 127.0.0.1 --port 8000 --reload
```
- **Health Check**: `http://127.0.0.1:8000/api/health`
- **Swagger Documentation**: `http://127.0.0.1:8000/docs`

### Terminal 2: Next.js Frontend
```powershell
cd frontend
npm run start
# or npm run dev
```
- **Web App**: `http://localhost:3000`

---

## Part 3: Subsystem API Verification (CURL / REST Payloads)

Each AI subsystem can be verified directly via its REST endpoints.

---

### Test Case API-1: Health & System Diagnostics
Verifies service initialization, model training status, and graph dimensions.

* **Method**: `GET`
* **URL**: `http://127.0.0.1:8000/api/health`
* **Command**:
  ```bash
  curl -s http://127.0.0.1:8000/api/health
  ```
* **Expected Output**:
  ```json
  {
    "status": "healthy",
    "system": "Smart Campus AI Decision Support & Automation",
    "version": "1.0.0",
    "graph": {
      "unweighted_nodes": 13,
      "weighted_nodes": 13,
      "weighted_edges": 19,
      "scale_factor": 0.3333333333333333
    },
    "models": {
      "perceptron": true,
      "mlp": true,
      "synthetic_data": true
    }
  }
  ```

---

### Test Case API-2: Search & Navigation Subsystem (A* Pathfinding)
Calculates optimal weighted shortest path from `Main_Gate` to `AI_Lab`.

* **Method**: `POST`
* **URL**: `http://127.0.0.1:8000/api/route`
* **Input Payload**:
  ```json
  {
    "origin": "Main_Gate",
    "destination": "AI_Lab",
    "mode": "weighted",
    "algorithm": "A*"
  }
  ```
* **Command**:
  ```bash
  curl -X POST http://127.0.0.1:8000/api/route -H "Content-Type: application/json" -d "{\"origin\":\"Main_Gate\",\"destination\":\"AI_Lab\",\"mode\":\"weighted\",\"algorithm\":\"A*\"}"
  ```
* **Expected Response Key Fields**:
  - `status`: `"SUCCESS"`
  - `algorithm_used`: `"A*"`
  - `total_cost`: `6.0`
  - `hops`: `3`
  - `path`: `["Main_Gate", "Parking", "Science_Block", "AI_Lab"]`

---

### Test Case API-3: Priority Subsystem (MLP & Perceptron Triage)
Estimates automated queue triage priority without deciding authorization.

* **Method**: `POST`
* **URL**: `http://127.0.0.1:8000/api/priority/estimate`
* **Input Payload**:
  ```json
  {
    "role": "student",
    "request_type": "full_service",
    "severity": 5,
    "time_sensitivity": 5,
    "crowd_level": 4,
    "distance": 8.0,
    "eligibility_signal": 1
  }
  ```
* **Command**:
  ```bash
  curl -X POST http://127.0.0.1:8000/api/priority/estimate -H "Content-Type: application/json" -d "{\"role\":\"student\",\"request_type\":\"full_service\",\"severity\":5,\"time_sensitivity\":5,\"crowd_level\":4,\"distance\":8.0,\"eligibility_signal\":1}"
  ```
* **Expected Response Key Fields**:
  - `mlp.label`: `"urgent"`
  - `mlp.binary_urgent`: `true`
  - `perceptron.label`: `"urgent"`
  - `perceptron.binary_urgent`: `true`
  - `mlp.probabilities.urgent`: `> 0.80`

---

### Test Case API-4: FOL Knowledge Base (Eligibility & Policy Gate)

#### Scenario A: Allowed (Instructor Exam Hall Booking)
* **Method**: `POST`
* **URL**: `http://127.0.0.1:8000/api/logic/evaluate`
* **Input Payload**:
  ```json
  {
    "user_id": "inst_01",
    "role": "instructor",
    "action": "book_exam_hall",
    "resource_type": "exam_hall"
  }
  ```
* **Expected Response**:
  - `status`: `"ALLOW"`
  - `satisfied_rule`: `"R_INSTRUCTOR_EXAM_HALL"`

#### Scenario B: Denied (Student Exam Hall Booking — Strict Security Boundary)
* **Method**: `POST`
* **URL**: `http://127.0.0.1:8000/api/logic/evaluate`
* **Input Payload**:
  ```json
  {
    "user_id": "std_01",
    "role": "student",
    "action": "book_exam_hall",
    "resource_type": "exam_hall"
  }
  ```
* **Expected Response**:
  - `status`: `"DENY"`
  - `explanation`: Contains reference to unauthorized student booking attempt.

---

### Test Case API-5: Constraint Satisfaction Problem (CSP Scheduler)
Solves multi-variable campus activity timetable constraints (G1 to G6).

* **Method**: `POST`
* **URL**: `http://127.0.0.1:8000/api/csp/solve-timetable`
* **Input Payload**: `{}`
* **Expected Response Key Fields**:
  - `status`: `"SUCCESS"`
  - `assignments`: An object mapping all activities (`G1_Orientation`, `G2_LabSafety`, `G3_MathReview`, `G4_CS101Lecture`, `G5_RoboticsWorkshop`, `G6_PeerStudy`) to valid `Room_Time` slots with 0 clashes.

---

## Part 4: Interactive Web UI Demonstration Scenarios (D1 – D11)

### UI Form Field Reference Guide (`/requests/new`)
Here are the exact fields available on the **Submit Campus Service Request** page:

| Section | Field Label | HTML Input Type | Available Options / Values |
| :--- | :--- | :--- | :--- |
| **Presets Bar** | Quick Presets | Buttons | `Allowed (Library)`, `Denied (Security)`, `Booking CSP`, `Full Service` |
| **1. Request Type** | Request Type | Radio Cards | `Navigation Only`, `Eligibility Check`, `Booking / Scheduling`, `Urgent Service Request`, `Full Service Request` |
| **2. Requester Profile** | **User ID** | Text input | e.g. `U-1001` (Student), `U-1002` (Instructor), `U-1003` (Staff) |
| | **Role** | Dropdown | `Student`, `Instructor`, `Staff` |
| **3. Request Details** *(hidden on Nav Only)* | **Requested Action** | Dropdown | `borrow`, `access`, `reserve`, `admin_access`, `enroll` |
| | **Resource Type** | Dropdown | `equipment`, `library`, `seminar_hall`, `classroom`, `lab`, `server_room` |
| | **Requested Time Slot** *(Booking & Full Service)* | Dropdown | `Slot S1 (09:00 - 10:00)`, `Slot S2 (10:00 - 11:00)`, `Slot S3 (11:00 - 12:00)`, `Slot S4 (12:00 - 13:00)` |
| | **CSP Timetable Allocation** *(Booking & Full Service)* | Checkbox | `Require CSP timetable assignment` (Checked / Unchecked) |
| **4. Campus Navigation** *(Nav, Urgent, Full Service)* | **Origin Campus Node** | Dropdown | `Main Gate`, `Parking`, `Bus Stop`, `Medical Center`, `Hostel`, `Admin Block`, `Student Services`, `Exam Hall`, `Seminar Room`, `Library`, `Science Block`, `AI Lab`, `Cafeteria` |
| | **Destination Campus Node** | Dropdown | Same 13 campus nodes as Origin |
| **5. Priority Triage Signals** | **Severity** | Dropdown | `Low`, `Medium`, `High`, `Critical` |
| | **Crowd Level** | Dropdown | `Low`, `Moderate`, `High` |
| | **Eligibility Signal (ANN)** | Dropdown | `Unknown`, `Eligible`, `Ineligible` |

---

### Scenario D1: Navigation-Only Pathfinding
Tests direct search execution skipping non-navigation modules.

* **Navigate To**: `http://localhost:3000/requests/new`
* **Form Inputs**:
  - **1. Request Type**: Select radio card `Navigation Only`
  - **2. Requester Profile**:
    - **User ID**: `U-1001`
    - **Role**: `Student`
  - *(Section 3 is automatically hidden for Navigation Only)*
  - **4. Campus Navigation**:
    - **Origin Campus Node**: `Main Gate (Main_Gate)`
    - **Destination Campus Node**: `AI Lab (AI_Lab)`
  - **5. Priority Triage Signals**:
    - **Severity**: `Low`
    - **Crowd Level**: `Moderate`
    - **Eligibility Signal (ANN)**: `Unknown`
* **Action**: Click **Execute Request** (bottom-right button)
* **Expected Output on Request Detail Page (`/requests/[id]`)**:
  - **Status Badge**: 🟢 `Success` (`REQ-... • Navigation_Only`)
  - **Decision Summary**: `Route found (3 hops, cost: 6.0).`
  - **Execution Sequence & Trace**:
    - `Step 1: RequestPreprocessor`
    - `Step 2: RequestRouter`
    - `Step 3: SearchService`
    - `Step 4: ResponseAggregator`
  - **Campus Route Guidance Panel**:
    - **Status**: 🟢 `FOUND`
    - **Algorithm**: `A*` (or selected algorithm)
    - **Computed Path Box**: `Main_Gate → Parking → Science_Block → AI_Lab` (3 hops, cost 6.0)
    - **Expanded Nodes Counter**: Visible with node count

---

### Scenario D2: Eligibility Check (Preset: "Allowed (Library)")
Tests symbolic First-Order Logic rule resolution for authorized library access.

* **Navigate To**: `http://localhost:3000/requests/new`
* **Action**: Click the preset button **Allowed (Library)** at the top right of the form.
  *(This automatically configures the fields below)*
* **Form Inputs Verified**:
  - **1. Request Type**: `Eligibility Check`
  - **2. Requester Profile**:
    - **User ID**: `U-1001`
    - **Role**: `Student`
  - **3. Request Details**:
    - **Requested Action**: `access`
    - **Resource Type**: `library`
  - **5. Priority Triage Signals**:
    - **Severity**: `Low` or `Medium`
    - **Crowd Level**: `Moderate`
    - **Eligibility Signal (ANN)**: `Eligible` (or `Unknown`)
* **Action**: Click **Execute Request**
* **Expected Output on Detail Page**:
  - **Status Badge**: 🟢 `Success` (`REQ-... • Eligibility_Check`)
  - **Decision Summary**: `Eligibility verified. Students are authorized to access the campus library.`
  - **Execution Sequence & Trace**: `RequestPreprocessor → RequestRouter → KnowledgeBase → ResponseAggregator`
  - **Logic & Knowledge Base Policy Verification Panel**:
    - **Status**: 🟢 `ALLOWED`
    - **Matched Rules**: `L-041`
    - **Facts Used**: `Role(Student)`, `User(U-1001)`, `ActiveUser(true)`, `Action(access)`, `ResourceType(library)`
    - **Reason Code**: `PERMISSION_GRANTED`
    - **Explanation**: `Students are authorized to access the campus library.`

---

### Scenario D3: Security Denied (Preset: "Denied (Security)")
Tests the **critical security invariant**: student attempting unauthorized server room admin access is blocked by Logic Gate.

* **Navigate To**: `http://localhost:3000/requests/new`
* **Action**: Click the preset button **Denied (Security)** at the top right.
* **Form Inputs Verified**:
  - **1. Request Type**: `Eligibility Check`
  - **2. Requester Profile**:
    - **User ID**: `U-1001`
    - **Role**: `Student`
  - **3. Request Details**:
    - **Requested Action**: `admin_access`
    - **Resource Type**: `server_room`
  - **5. Priority Triage Signals**:
    - Change **Severity** to `Critical`
    - Change **Crowd Level** to `High`
* **Action**: Click **Execute Request**
* **Expected Output on Detail Page**:
  - **Status Badge**: 🔴 `Rejected` (`REQ-... • Eligibility_Check`)
  - **Critical Invariant Verified**: Even though priority triage model ranks severity as high/urgent, **Logic Gate returns DENIED**.
  - **Security Gate Explanation**: Policy rule `L-090` explicitly denies access: `"Students are strictly prohibited from administrative server room access."`
  - **CSP Scheduler & Navigation**: Safely bypassed / not run.

---

### Scenario D4: Timetable Allocation (Preset: "Booking CSP")
Tests CSP scheduler constraint satisfaction when Logic Gate permits instructor reservation.

* **Navigate To**: `http://localhost:3000/requests/new`
* **Action**: Click the preset button **Booking CSP** at the top right.
* **Form Inputs Verified**:
  - **1. Request Type**: `Booking / Scheduling`
  - **2. Requester Profile**:
    - **User ID**: `U-1002`
    - **Role**: `Instructor`
  - **3. Request Details**:
    - **Requested Action**: `reserve`
    - **Resource Type**: `seminar_hall`
    - **Requested Time Slot**: `Morning Slot 1 (09:00 - 10:30)`
    - **Require CSP timetable assignment**: Checked `[x]`
* **Action**: Click **Execute Request**
* **Expected Output on Detail Page**:
  - **Status Badge**: 🟢 `Success` (`REQ-... • Booking_or_Scheduling`)
  - **Decision Summary**: Cites successful policy approval and CSP allocation.
  - **Logic Gate**: 🟢 `ALLOWED` (Rule `L-060`: `"Instructors are authorized to reserve the seminar hall."`).
  - **CSP Scheduler Timetable Assignment Panel**:
    - **Status**: 🟢 `ASSIGNED`
    - **Heuristics Used**: `Minimum Remaining Values (MRV) • Least Constraining Value (LCV) • Forward Checking`
    - **Assigned Resource Allocation**: `BOOKING → Seminar Hall A @ S1`
    - **Search Telemetry**: Backtracks, elapsed time displayed.

---

### Scenario D5: Urgent Service Request Triage
Tests urgent service pipeline engaging priority classification, logic checks, allocation, and navigation.

* **Navigate To**: `http://localhost:3000/requests/new`
* **Form Inputs**:
  - **1. Request Type**: Select `Urgent Service Request`
  - **2. Requester Profile**:
    - **User ID**: `U-1003`
    - **Role**: `Staff`
  - **3. Request Details**:
    - **Requested Action**: `reserve`
    - **Resource Type**: `classroom`
    - **Requested Time Slot**: `Slot S1 (09:00 - 10:00)`
    - **Require CSP timetable assignment**: Checked `[x]`
  - **4. Campus Navigation**:
    - **Origin Campus Node**: `Main Gate (Main_Gate)`
    - **Destination Campus Node**: `Admin Block (Admin_Block)`
  - **5. Priority Triage Signals**:
    - **Severity**: `Critical`
    - **Crowd Level**: `High`
    - **Eligibility Signal (ANN)**: `Eligible`
* **Action**: Click **Execute Request**
* **Expected Output on Detail Page**:
  - **Status Badge**: 🟢 `Success` (`REQ-... • Urgent_Service_Request`)
  - **Decision Summary**: `Triage priority: Urgent. Eligibility verified. Successfully allocated Classroom A (CLASSROOM_A) at slot S1 located at campus node 'Administration'. Route found (1 hops, cost: 4.0).`
  - **Execution Sequence & Trace**: `RequestPreprocessor → RequestRouter → PriorityService → KnowledgeBase → CSPScheduler → SearchService → ResponseAggregator`
  - **Panels Verified**:
    1. **Priority Estimation**: `Urgent` (ANN Triage)
    2. **Logic & Eligibility Gate**: 🟢 `ALLOWED` (Rule `L-072`: `"Staff are authorized to reserve classrooms for university operations."`)
    3. **CSP Timetable Assignment**: 🟢 `ASSIGNED` (`BOOKING → Classroom A @ S1`)
    4. **Campus Route Guidance**: 🟢 `FOUND` (`Main_Gate → Admin_Block`, 1 hop, cost 4.0)
  - **Priority Badge**: 🔴 `URGENT`
  - **Neural Network Output**: Multiclass MLP shows highest probability mass on `urgent`.
  - **Execution Sequence**: Priority Triage → Logic Authorization → CSP Allocation → Search Pathfinding.

---

### Scenario D6: Full Service Comprehensive Pipeline (Preset: "Full Service")
Tests end-to-end execution across all four core intelligent AI subsystems in sequential order.

* **Navigate To**: `http://localhost:3000/requests/new`
* **Action**: Click the preset button **Full Service** at the top right.
* **Form Inputs Verified**:
  - **1. Request Type**: `Full Service Request`
  - **2. Requester Profile**:
    - **User ID**: `U-1002`
    - **Role**: `Instructor`
  - **3. Request Details**:
    - **Requested Action**: `reserve`
    - **Resource Type**: `seminar_hall`
    - **Requested Time Slot**: `Morning Slot 1 (09:00 - 10:30)`
    - **Require CSP timetable assignment**: Checked `[x]`
  - **4. Campus Navigation**:
    - **Origin Campus Node**: `Main Gate (Main_Gate)`
    - **Destination Campus Node**: `Seminar Room (Seminar_Room)`
  - **5. Priority Triage Signals**:
    - **Severity**: `High`
    - **Crowd Level**: `Moderate`
    - **Eligibility Signal (ANN)**: `Unknown`
* **Action**: Click **Execute Request**
* **Expected Output on Detail Page**:
  - **Status Badge**: 🟢 `Success` (`REQ-... • Full_Service_Request`)
  - **Decision Summary**: `Triage priority: High. Eligibility verified. Successfully allocated Seminar Hall A (SEMINAR_HALL_A) at slot S1 located at campus node 'Seminar_Room'. Route found (3 hops, cost: 7.0).`
  - **All 4 AI Subsystems Executed**:
    1. **Priority Estimation Panel**: `High` (4-class operational MLP)
    2. **Logic & Eligibility Panel**: 🟢 `ALLOWED` (Rule `L-060`)
    3. **CSP Timetable Assignment Panel**: 🟢 `ASSIGNED` (`BOOKING → Seminar Hall A @ S1`)
    4. **Campus Route Guidance Panel**: 🟢 `FOUND` (`Main_Gate → Admin_Block → Exam_Hall → Seminar_Room`, Cost: `7.0`, Hops: `3`)

---

### Scenario D7: CSP Resource Exhaustion (Unsatisfiable Timetable on `/modules`)
Tests graceful handling when constraints cannot be satisfied.

* **Navigate To**: `http://localhost:3000/modules`
* **Tab**: Click the **CSP Timetable** tab.
* **Inputs on CSP Tab**:
  - **Problem Fixture**: Select `Unsatisfiable Problem (Demonstrate Constraint Failure)`
* **Action**: Click **Execute Backtracking CSP Solver**
* **Expected Output**:
  - **Status Badge**: 🔴 `NO_SOLUTION`
  - **Explanation**: Explicitly explains that backtracking explored candidate branches and forward checking pruned all available domain slots.
  - **Safety Guarantee**: Does not crash and returns a clean structured response.

---

### Scenario D8: Dual-Engine Campus Map & Path Comparison
Tests both 2D SVG Schematic and 3D WebGL Digital Twin navigation engines on `/campus-map`.

* **Navigate To**: `http://localhost:3000/campus-map`
* **Controls on Map Viewport**:
  - **Graph Mode Switcher**: Click `Weighted Graph` vs `Unweighted Graph`
  - **Search Algorithm**: Dropdown selects `A* (Scaled Euclidean Heuristic)`, `Uniform Cost Search (Dijkstra)`, or `Breadth-First Search (Min-Hop)`
  - **Origin**: Select `Main Gate`
  - **Destination**: Select `AI Lab`
* **Action**: Click **Find Route**
* **Expected Output**:
  - In **Weighted Mode with A\***: Path is `Main_Gate → Parking → Science_Block → AI_Lab` (Cost: `6`, Hops: `3`).
  - In **Unweighted Mode with BFS**: Minimum hop path is computed.
  - Clicking the **Clear Route** button resets the active route metrics.

---

### Scenario D9: 3D Panoramic Campus Digital Twin (Sunlit Day & Flight)
Tests WebGL 3D architectural rendering, PBR materials, daytime lighting, and animated fly-through camera.

* **Navigate To**: `http://localhost:3000/campus-map`
* **Actions & Interactions**:
  1. In the top-right toolbar of the map viewport, ensure **3D Digital Twin (WebGL)** is selected.
  2. Verify the realistic **Daylight Environment**:
     - Natural blue Rayleigh sky dome with sun glare halo.
     - Textured campus lawn grass with lawnmower stripes.
     - 13 distinct 3D architectural building compounds (Helipad on Admin Block, Rotunda on Library, Stadium Arena, Solar panels on Science Block).
     - Asphalt roads with sidewalks, curbs, and painted markings.
     - Moving procedural clouds in the sky and green perimeter hills.
  3. Click the **Day / Night** toggle button:
     - Switches between sunlit daytime lighting and cyberpunk twilight.
  4. Select **Origin**: `Main_Gate` and **Destination**: `AI_Lab`, then click **Find Route**:
     - An elevated 3D Catmull-Rom spline tube appears connecting the buildings.
     - An animated glowing orb traverses along the path in real time.
  5. In the Camera Presets toolbar, click **Route Fly**:
     - The camera transitions into smooth elevated aerial fly-through mode, tracking the photon along the computed path.

---

### Scenario D10: 3D Neural Network Spatial Visualizer on `/modules`
Tests interactive 3D neural network layer visualization.

* **Navigate To**: `http://localhost:3000/modules`
* **Tab**: Click **Priority Models** tab.
* **Features to Verify**:
  - 3D spatial network showing 7 input features, hidden layer 1 (4 neurons), hidden layer 2 (3 neurons), and 4 output priority classes.
  - Real-time model accuracy, precision, recall, and F1 scores computed from the trained synthetic corpus.
  - Interactive simulator sliders: move **Severity** or **Crowd Level** to see probability mass shift across the classes.

---

### Scenario D11: 3D CSP Timetable Hypercube & Forward Checking on `/modules`
Tests interactive CSP hypercube constraint solver.

* **Navigate To**: `http://localhost:3000/modules`
* **Tab**: Click **CSP Timetable** tab.
* **Inputs**:
  - Keep fixture on `Satisfiable Timetable (G1 - G6 Multi-Room Timetable)`
* **Action**: Click **Execute Backtracking CSP Solver**
* **Expected Output**:
  - Solver status: `SUCCESS`.
  - Displays backtracking statistics (nodes expanded, domain prunings, assignments made).
  - Schedule table renders conflict-free slot assignments for all 6 student groups across available rooms.

---

## Part 5: Verification Checklist Summary

| Subsystem / Scenario | Where to Test | Expected Success Result |
| :--- | :--- | :--- |
| **All Unit & Contract Tests** | Terminal: `pytest --ignore=tests/ui -v` | 66 passed in ~8s |
| **Headless Selenium UI Suite** | Terminal: `pytest tests/ui -v` | 14 passed in Chrome |
| **FastAPI Backend Health** | `http://127.0.0.1:8000/api/health` | HTTP 200, status: healthy |
| **Next.js Production Build** | `cd frontend && npm run build` | 10/10 static/dynamic pages compiled cleanly |
| **D1: Navigation Only** | UI: `/requests/new` | Only Search runs (cost: 6.0, hops: 3) |
| **D2: Allowed Library** | UI: Preset "Allowed (Library)" | Logic Gate returns ALLOW; rule R_STUDENT_LIBRARY_ACCESS |
| **D3: Security Denied** | UI: Preset "Denied (Security)" | Logic Gate returns DENIED; CSP is blocked |
| **D4: Booking CSP** | UI: Preset "Booking CSP" | CSP assigns conflict-free slot |
| **D5: Urgent Service** | UI: Urgent Request with Critical severity | Urgent priority predicted; priority does not bypass policy |
| **D6: Full Service** | UI: Preset "Full Service" | All 4 modules execute in sequence; route map rendered |
| **D7: CSP No Solution** | UI: `/modules` (CSP Tab, Unsatisfiable) | NO_SOLUTION returned gracefully |
| **D8: Route Planning** | UI: `/campus-map` | A* & BFS calculate valid paths on weighted/unweighted graphs |
| **D9: 3D Digital Twin** | UI: `/campus-map` (3D Mode) | Realistic sunlit sky, PBR terrain/roads, 3D route tube & fly-through |
| **D10: 3D Neural Net** | UI: `/modules` (Priority Tab) | 3D synapse mesh with live triage probability simulation |
| **D11: 3D CSP Hypercube** | UI: `/modules` (CSP Tab) | Backtracking heuristic trace and timetable grid |

---
*Created as part of the Smart Campus AI Decision Support & Automation Project Documentation Pack.*
