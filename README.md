# Smart Campus AI Decision Support & Automation System
**Fall 2026 AI Capstone Implementation & Submission Package**

An enterprise-grade, explainable campus decision-support and workflow automation platform integrating four classical and modern Artificial Intelligence methodologies into a unified, fail-closed operational pipeline:

1. **Machine Learning Priority Triage**: Artificial Neural Networks (Single-Layer Perceptron baseline and Multi-Layer Perceptron operational classifier).
2. **First-Order Symbolic Logic & Knowledge Base**: Fail-closed entitlement and campus security rule engine.
3. **Constraint Satisfaction Problem (CSP) Solver**: Multi-variable timetable scheduler implementing MRV, Degree tie-break, LCV, and Forward Checking.
4. **Campus Graph Pathfinding**: Navigation engine implementing Breadth-First Search (BFS), Uniform-Cost Search (UCS), and A* Search with scaled admissible Euclidean heuristics.

---

## 1. System Architecture & AI Invariants

The platform adheres to strict architectural boundaries ensuring safety, explainability, and determinism:

```
[ Incoming Request Payload ]
            │
            ▼
┌────────────────────────────────────────┐
│  Request Preprocessor & Normalizer     │ ── Validates JSON schema & sets defaults
└────────────────────────────────────────┘
            │
            ▼
┌────────────────────────────────────────┐
│  Request Router (Dispatch Controller)  │ ── Determines exact sub-pipeline
└────────────────────────────────────────┘
            │
   ┌────────┴────────────────────────┬─────────────────────────┬────────────────────────┐
   ▼                                 ▼                         ▼                        ▼
[Navigation_Only]           [Eligibility_Check]      [Booking_or_Scheduling]   [Urgent / Full Service]
   │                                 │                         │                        │
   │                                 ▼                         ▼                        ▼
   │                            ┌─────────┐               ┌─────────┐              ┌─────────┐
   │                            │ Logic/KB│               │ Logic/KB│              │ANN Prior│
   │                            └─────────┘               └─────────┘              └────┬────┘
   │                                                           │                        │ (Triage Only)
   │                                                    (Fail-Closed Gate)              ▼
   │                                                      [If ALLOWED]             ┌─────────┐
   │                                                           │                   │ Logic/KB│
   │                                                           ▼                   └────┬────┘
   │                                                      ┌─────────┐                   │ [If ALLOWED]
   │                                                      │CSP Alloc│                   ▼
   │                                                      └─────────┘              ┌─────────┐
   │                                                           │                   │CSP Alloc│
   │                                                           ▼                   └────┬────┘
   ▼                                                           ▼                        ▼
┌────────────────────────────────────────────────────────────────────────────────────────┐
│  Campus Graph Pathfinding (BFS unweighted / A* scaled Euclidean / UCS fallback)        │
└────────────────────────────────────────────────────────────────────────────────────────┘
            │
            ▼
┌────────────────────────────────────────┐
│  Response Synthesizer & Aggregator     │ ── Produces unified audit trace & response
└────────────────────────────────────────┘
```

### Core Invariants Enforced by Architecture
- **ANN Never Authorizes**: The neural network classifies operational urgency only. It cannot grant permissions, bypass rules, or alter access rights.
- **Fail-Closed Logic Gate Before CSP**: The CSP allocation engine is only invoked if the First-Order Logic engine returns `ALLOWED`. Missing permissions or rule failures result in `DENIED` with no resource allocated.
- **Strict Heuristic Search**: Unweighted campus routing uses Breadth-First Search (BFS). Weighted routing uses A* Search with an admissible scaled Euclidean distance heuristic ($h \le h^*$, scale factor $= 0.333$), backed by Uniform-Cost Search (UCS) fallback.
- **Genuine CSP Heuristics**: Constraint satisfaction uses Minimum Remaining Values (MRV), Degree tie-breaking, Least Constraining Value (LCV), and Forward Checking domain pruning.

---

## 2. Technology Stack & Directory Structure

- **Core AI Engine**: Python 3.11+, NumPy, scikit-learn, Pydantic, pytest.
- **Backend API Adapter**: FastAPI, Uvicorn (thin, decoupled HTTP boundary).
- **Primary Web Interface**: Next.js 15.1.7 App Router, React 19, TypeScript 5, Lucide React, Tailwind CSS / Vanilla tokens.
- **Secondary Developer UI**: Streamlit 1.30+ (optional interactive debugging).
- **Documentation & Reports**: Automated DOCX/PDF reporting, Selenium automated screenshot capture, AST docstring audit.

```
Smart_Campus_AI_Implementation_Documentation_Pack/
├── src/smart_campus/           # Core Python AI Engine
│   ├── domain/                 # Domain entities, Enums, and Pydantic schemas
│   ├── config/                 # Configuration loaders (policies, graph, problem)
│   ├── preprocessing/          # Request validation and normalization
│   ├── priority/               # Perceptron baseline & MLP operational classifier
│   ├── logic/                  # First-Order Logic engine, facts, and rules
│   ├── csp/                    # Constraint satisfaction engine (MRV, Degree, LCV, FC)
│   ├── navigation/             # Graph model, BFS, UCS, and A* pathfinding
│   ├── response/               # Response synthesizer & invariant validation
│   └── routing/                # Request router and pipeline orchestrator
├── frontend/                   # Premium Next.js App Router Web Interface
│   ├── src/app/                # App Router pages (/ , /requests/new, /history, etc.)
│   ├── src/components/         # Reusable design system UI components
│   └── src/lib/                # API client, types, and BFF proxy
├── config/                     # Editable JSON configuration (campus graph, policies)
├── contracts/                  # Formal JSON schemas for requests and responses
├── data/                       # Synthetic priority training dataset & metadata
├── report/                     # DOCX/PDF reports and high-resolution screenshots
├── scripts/                    # Packaging, test, report generation, and screenshot scripts
├── tests/                      # 39 automated unit, integration, and invariant tests
├── api.py                      # Thin FastAPI backend adapter (Port 8000)
├── app.py                      # Secondary Streamlit interface
├── IMPLEMENTATION_CHECKLIST.md # Traceability checklist
└── requirements.txt            # Python dependencies
```

---

## 3. Quickstart & Running Locally

### Step 1: Install Python Dependencies
```bash
python -m pip install -r requirements.txt
```

### Step 2: Launch the FastAPI Backend Adapter (Port 8000)
```bash
python -m uvicorn api:app --host 127.0.0.1 --port 8000
```
*Health check:* Verify backend is live at `http://127.0.0.1:8000/api/health`.

### Step 3: Launch the Next.js Premium Interface (Port 3001)
Open a second terminal:
```bash
cd frontend
npm install
npm run build
npm run start -p 3001
```
*(Or for development mode: `npm run dev -- -p 3001`)*

Open your browser to: **`http://localhost:3001`**

### Step 4 (Optional): Run the Secondary Streamlit Developer UI
```bash
streamlit run app.py
```

---

## 4. Web Interface Views (`docs/16_PREMIUM_UI_DESIGN_SYSTEM.md`)

The Next.js web application implements the binding visual and interaction standards specified in `docs/16_PREMIUM_UI_DESIGN_SYSTEM.md`:

| Route | View Name | Description |
|---|---|---|
| `/` | **Operational Overview** | Metric strip (session requests, graph density, active rules, model state), 5 workflow launcher cards, dynamic interactive pipeline diagram, recent requests table. |
| `/requests/new` | **New Request Studio** | Stepper-based request submission form with 4 instant scenario presets (Normal Booking, Emergency Dispatch, After-Hours Access Denied, Navigation Only), dynamic fields, and role selectors. |
| `/requests/[requestId]` | **Explainable Request Detail** | Complete multi-engine trace: Outcome badge, execution sequence pills, modular explainable cards (Priority triage estimate, Logic fail-closed decision, CSP timetable allocation, Search route), raw JSON inspector, and copy buttons. |
| `/history` | **Request History** | Dense session audit log with instant text filter, request-type filter, outcome status filter, and clear session-storage provenance notice. |
| `/campus-map` | **Interactive Campus Graph** | Interactive SVG graph rendering 13 campus landmarks and 19 road links, route planner supporting A* (scaled admissible Euclidean heuristic), BFS (min-hop), and UCS, with animated path highlighting. |
| `/modules` | **AI Subsystems Introspection** | Interactive technical deep-dive tabs for Priority (Perceptron & MLP training metrics), Logic (12 first-order rules and fail-closed logic), CSP (MRV/LCV heuristics with live multi-variable solver demo), and Navigation (heuristic scale factor 0.333 and admissibility proof). |
| `/settings` | **Settings & Provenance** | Active configuration viewer, synthetic dataset metadata, educational demo disclosures, and live backend adapter health check. |

---

## 5. Automated Testing & Quality Verification

### Run the Full Pytest Suite
```bash
pytest tests -v
```
**Results:** 39 tests pass in ~15s covering:
- Request normalization and schema validation (`test_preprocessing.py`)
- Perceptron & MLP model convergence and priority classification (`test_priority.py`)
- First-Order Logic rule evaluation and fail-closed security (`test_logic.py`)
- CSP constraint solver with MRV, Degree, LCV, and Forward Checking (`test_csp.py`)
- BFS, UCS, and A* pathfinding and admissible heuristic scaling (`test_navigation.py`)
- Strict architectural invariants and pipeline dispatch across all 5 types (`test_orchestrator.py`)
- Final response aggregation and schema compliance (`test_response.py`)

### Automated Docstring Audit
Enforces that 100% of functions across all source and test modules begin with a descriptive docstring:
```bash
python scripts/verify_docstrings.py
```
**Results:** `45/45 files compliant (100.0%)`.

### Automated Screenshot Capture
Captures genuine desktop (1440x960) and mobile (390x844) screenshots using headless Chrome:
```bash
python scripts/capture_nextjs_screenshots.py
```
Screenshots are saved to `report/screenshots/nextjs/`.

### Build & Package Submission Archive
Constructs `Smart_Campus_AI_Project_Submission.zip` and verifies extraction in an isolated sandbox:
```bash
python scripts/package_submission.py
```

---

## 6. Provenance & Educational Demo Notice

> **Classroom Demo Notice**: The priority training dataset (`data/priority_training.csv`) and default policy rules (`config/policies.json`) are synthetic educational demonstration configurations constructed specifically for this capstone project. They do not represent official university administrative policies or real-world campus data. All four AI algorithms (Perceptron, MLP, First-Order Logic, CSP, and Heuristic Search) are genuine, fully implemented classical AI algorithms that execute deterministically against the provided configurations.
