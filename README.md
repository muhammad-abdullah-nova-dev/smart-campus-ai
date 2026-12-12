<div align="center">

<img src="assets/master_ai_diagram.png" alt="Smart Campus AI Architecture" width="860"/>

# Smart Campus AI — Decision Support & Automation System

**AL2002 Artificial Intelligence Lab · Fall 2026 Capstone**

[![CI](https://github.com/muhammad-abdullah-nova-dev/smart-campus-ai/actions/workflows/ui_tests.yml/badge.svg)](https://github.com/muhammad-abdullah-nova-dev/smart-campus-ai/actions/workflows/ui_tests.yml)
![Python](https://img.shields.io/badge/Python-3.11-3776AB?logo=python&logoColor=white)
![Next.js](https://img.shields.io/badge/Next.js-15-000000?logo=next.js&logoColor=white)
![FastAPI](https://img.shields.io/badge/FastAPI-0.100+-009688?logo=fastapi&logoColor=white)
![Tests](https://img.shields.io/badge/Tests-66%20passing-22c55e)
![Docstrings](https://img.shields.io/badge/Docstrings-100%25-22c55e)
![License](https://img.shields.io/badge/License-MIT-blue)

A full-stack, explainable AI platform that routes campus service requests through a **fail-closed pipeline of four genuine AI engines** — Neural Networks, First-Order Logic, Constraint Satisfaction, and Heuristic Search — and returns a fully auditable decision with rule traces, allocation results, and an optimal navigation path.

[Live Demo](#3-quickstart--running-locally) · [Architecture](#1-system-architecture--ai-invariants) · [API Docs](http://127.0.0.1:8000/docs) · [Test Suite](#5-automated-testing--quality-verification)

</div>

---

## Table of Contents

- [What It Does](#what-it-does)
- [The Four AI Engines](#the-four-ai-engines)
- [Architecture & Invariants](#1-system-architecture--ai-invariants)
- [Tech Stack & Directory Structure](#2-technology-stack--directory-structure)
- [Quickstart](#3-quickstart--running-locally)
- [Web Interface](#4-web-interface-views)
- [API Reference](#api-reference)
- [Testing](#5-automated-testing--quality-verification)
- [By the Numbers](#by-the-numbers)
- [Provenance Notice](#6-provenance--educational-demo-notice)

---

## What It Does

A student or instructor submits a **structured campus service request** — book a room, check course eligibility, navigate to a building, or raise an urgent service ticket. The system:

1. **Validates and normalizes** the request (type, role, fields, campus node existence)
2. **Routes it** to exactly the right AI pipeline based on request type
3. **Triages urgency** with a neural network (triage only — never authorization)
4. **Checks eligibility and permission** with a First-Order Logic rule engine (fail-closed)
5. **Allocates a resource** with a CSP solver if booking is required and allowed
6. **Finds the optimal route** to the destination with A* / BFS / UCS
7. **Returns one explainable response** — modules executed, rules matched, path found, reason for any denial

---

## The Four AI Engines

<table>
<thead>
<tr>
<th>Engine</th>
<th>Method</th>
<th>What it decides</th>
</tr>
</thead>
<tbody>
<tr>
<td>🧠 <strong>ANN Priority</strong></td>
<td>Perceptron baseline (binary urgent/not) + MLP <code>(4,3)</code> hidden layers, 4-class (Urgent / High / Normal / Low). Trained on 1,200 synthetic samples with deterministic seed.</td>
<td>Operational urgency triage <strong>only</strong> — never authorization or eligibility</td>
</tr>
<tr>
<td>🔐 <strong>Logic / KB</strong></td>
<td>First-Order Logic rule engine — 28 configurable policy rules, user facts, course prerequisite facts, fail-closed default (missing rule = DENIED)</td>
<td>Role authorization, course eligibility, resource access — the <strong>gate before CSP</strong></td>
</tr>
<tr>
<td>📅 <strong>CSP Scheduler</strong></td>
<td>Backtracking search with MRV + Degree tie-break + LCV + Forward Checking. Solves single-booking allocation and the G1–G6 6-variable timetable demo.</td>
<td>Room/slot assignment subject to domain, conflict, and precedence constraints</td>
</tr>
<tr>
<td>🗺️ <strong>Navigation</strong></td>
<td>BFS (unweighted min-hop), UCS (weighted least-cost), A* with admissible scaled Euclidean heuristic (<code>scale = min(w/‖edge‖) ≈ 0.333</code>, proven <code>h ≤ h*</code>)</td>
<td>Optimal campus pathfinding across 13 landmarks and 19 road links</td>
</tr>
</tbody>
</table>

---

## 1. System Architecture & AI Invariants

```
[ Incoming Request Payload ]
            │
            ▼
┌────────────────────────────────────────┐
│  Request Preprocessor & Normalizer     │  validates JSON, normalizes enums,
│                                        │  enforces per-type required fields
└────────────────────────────────────────┘
            │
            ▼
┌────────────────────────────────────────┐
│  Request Router (Dispatch Controller)  │  maps request_type → pipeline
└────────────────────────────────────────┘
      │           │            │               │               │
      ▼           ▼            ▼               ▼               ▼
 Navigation   Eligibility   Booking/      Urgent          Full Service
   Only        Check       Scheduling     Service         (all 4 engines)
      │           │            │               │               │
      │           ▼            ▼               ▼               ▼
      │      ┌─────────┐  ┌─────────┐    ┌─────────┐    ┌─────────┐
      │      │Logic/KB │  │Logic/KB │    │ANN Triage│   │ANN Triage│
      │      └────┬────┘  └────┬────┘    └────┬─────┘   └────┬─────┘
      │           │        ALLOWED?            ▼              ▼
      │           │      ┌──────┴──┐      ┌─────────┐   ┌─────────┐
      │           │      │   CSP   │      │Logic/KB │   │Logic/KB │
      │           │      │Scheduler│      └────┬────┘   └────┬────┘
      │           │      └────┬────┘       ALLOWED?      ALLOWED?
      ▼           ▼           ▼               ▼               ▼
  ┌──────────────────────────────────────────────────────────────┐
  │  Campus Graph Pathfinding  ( BFS · UCS · A* )                │
  └──────────────────────────────────────────────────────────────┘
            │
            ▼
┌────────────────────────────────────────┐
│  Response Aggregator                   │  merges all results → one
│                                        │  explainable FinalResponse
└────────────────────────────────────────┘
```

### Core Invariants

| # | Invariant | Enforced by |
|---|---|---|
| 1 | **ANN never authorizes** — the neural net classifies urgency only; it cannot grant permissions or bypass rules | `RequestRouter` never feeds ANN label to the logic gate |
| 2 | **Fail-closed gate before CSP** — CSP runs only when `Logic = ALLOWED` **and** `requires_allocation = true` | `orchestrator.py` allocation gate condition |
| 3 | **Admissible A\*** — `h(n) = scale × Euclidean(n, goal)`, `scale = min(w/‖edge‖)` ⟹ `h ≤ h*` | `graph.compute_heuristic_scale_factor()` |
| 4 | **Module/result consistency** — a result field is non-null iff its module appears in `modules_executed` | `ResponseAggregator.build()` |
| 5 | **Determinism** — fixed seeds (42), sorted neighbor expansion, deterministic LCV/MRV ordering | All modules |

---

## 2. Technology Stack & Directory Structure

| Layer | Technology |
|---|---|
| Core AI Engine | Python 3.11 · scikit-learn · NumPy · pandas |
| Backend API | FastAPI · Uvicorn (port 8000) |
| Primary UI | Next.js 15 App Router · React 19 · TypeScript 5 · Three.js (3D WebGL) |
| Dev / Debug UI | Streamlit (port 8501) |
| Testing | pytest · Selenium WebDriver · Page Object Model |
| CI/CD | GitHub Actions (Ubuntu · Chrome headless) |
| Reports | Auto-generated DOCX/PDF · JUnit XML · Excel exports |

```
smart-campus-ai/
├── src/smart_campus/           # Core Python AI Engine
│   ├── domain/                 # Enums, dataclass models, errors
│   ├── config/                 # JSON configuration loaders + validation
│   ├── preprocessing/          # Request validator + 7-feature ANN encoder
│   ├── priority/               # Perceptron + MLP + synthetic data generator
│   ├── logic/                  # First-Order Logic engine + FactStore
│   ├── csp/                    # CSP solver (MRV · Degree · LCV · FC)
│   ├── navigation/             # CampusGraph · BFS · UCS · A*
│   ├── response/               # Response aggregator + status derivation
│   └── routing/                # Request router / pipeline orchestrator
├── frontend/                   # Next.js 15 App Router web interface
│   ├── src/app/                # 7 routes (overview, new request, detail, history, map, modules, settings)
│   ├── src/components/         # 3D WebGL components, pipeline diagram, command palette
│   └── src/lib/                # API client, TypeScript types, campus 3D builders
├── config/                     # Editable JSON (graphs, policies, resources, CSP problem)
├── contracts/                  # JSON Schema contracts for request + response
├── data/                       # Synthetic priority training dataset (1,200 rows)
├── tests/                      # 66 automated tests
│   ├── test_*.py               # Unit + integration suite
│   └── ui/                     # Selenium POM UI test suite
├── docs/                       # 20+ specification and design documents
├── scripts/                    # Screenshot capture, report generation, packaging
├── api.py                      # FastAPI adapter (port 8000)
├── app.py                      # Streamlit dev UI
└── .github/workflows/          # GitHub Actions CI/CD pipeline
```

---

## 3. Quickstart & Running Locally

### Prerequisites
- Python 3.11+
- Node.js 20+
- Git

### Step 1 — Clone & install Python deps
```bash
git clone https://github.com/muhammad-abdullah-nova-dev/smart-campus-ai.git
cd smart-campus-ai
python -m pip install -r requirements.txt
```

### Step 2 — Start the FastAPI backend (port 8000)
```bash
python -m uvicorn api:app --host 127.0.0.1 --port 8000
```
Verify: `http://127.0.0.1:8000/api/health` → `{"status": "healthy", ...}`

Interactive API docs: `http://127.0.0.1:8000/docs`

### Step 3 — Start the Next.js frontend (port 3001)
```bash
cd frontend
npm install
npm run build
npm run start -- -p 3001
```
Open: **http://localhost:3001**

> Development mode (hot reload): `npm run dev -- -p 3001`

### Step 4 (Optional) — Streamlit dev UI
```bash
streamlit run app.py
```

---

## 4. Web Interface Views

| Route | View | Description |
|---|---|---|
| `/` | **Overview** | Metric strip, 5 workflow launcher cards, animated pipeline diagram, session history |
| `/requests/new` | **New Request Studio** | Stepper form, 4 scenario presets, dynamic conditional fields |
| `/requests/[id]` | **Explainable Detail** | Full AI trace — priority card, logic rule/fact trace, CSP timetable, route card, raw JSON |
| `/history` | **Request History** | Session audit log with text, type, and status filters |
| `/campus-map` | **Campus Map** | Interactive SVG + 3D WebGL digital twin, A\*/BFS/UCS route planner |
| `/modules` | **AI Modules** | Perceptron & MLP metrics, 28 logic rules, live CSP solver demo, heuristic admissibility |
| `/settings` | **Settings** | Active configs, dataset provenance, educational disclosures |

---

## API Reference

| Endpoint | Method | Description |
|---|---|---|
| `/api/health` | GET | System health, graph stats, model states, policy counts |
| `/api/graph?mode=` | GET | Campus graph nodes + edges for map rendering |
| `/api/route` | POST | Direct pathfinding (BFS / UCS / A*) |
| `/api/requests` | POST | Submit a request through the full AI pipeline |
| `/api/requests` | GET | Session request history |
| `/api/requests/{id}` | GET | Full execution trace for a specific request |
| `/api/modules` | GET | AI subsystem introspection data |
| `/api/csp/demo` | POST | Run G1–G6 satisfiable or unsatisfiable CSP fixture |
| `/api/settings` | GET | Config file paths + dataset metadata |

### Example — Full Service Request
```bash
curl -X POST http://127.0.0.1:8000/api/requests \
  -H "Content-Type: application/json" \
  -d '{
    "request_type": "Full_Service_Request",
    "role": "Instructor",
    "requested_action": "book",
    "resource_type": "study_room",
    "requires_allocation": true,
    "route_guidance_required": true,
    "origin": "Main_Gate",
    "severity": "high",
    "time_sensitivity": true
  }'
```

### Example — Navigation Only
```bash
curl -X POST http://127.0.0.1:8000/api/requests \
  -H "Content-Type: application/json" \
  -d '{
    "request_type": "Navigation_Only",
    "role": "Student",
    "origin": "Main_Gate",
    "destination": "AI_Lab"
  }'
```

---

## 5. Automated Testing & Quality Verification

### Unit + Integration Suite (66 tests)
```bash
python -m pytest tests -v --ignore=tests/ui
```

### UI Test Suite (Selenium — headed, visible browser)
```bash
# set HEADED=1 to watch Chrome execute every flow
$env:HEADED = "1"
python -m pytest tests/ui -v -s

# adjust speed (seconds between actions)
$env:PACE = "0.8"   # comfortable watching speed
$env:PACE = "1.5"   # slow and deliberate
```

### Docstring Audit (100% enforcement)
```bash
python scripts/verify_docstrings.py
# → 67/67 files compliant (100.0%)
```

### What the tests cover

| File | Coverage |
|---|---|
| `test_preprocessing.py` | Validation, enum parsing, required fields, bool coercion |
| `test_priority.py` | Perceptron + MLP convergence, ANN cannot authorize |
| `test_logic.py` | Rule evaluation, fail-closed, prereq/program eligibility |
| `test_csp.py` | MRV/LCV/FC correctness, booking allocation, G1–G6, unsatisfiable |
| `test_navigation.py` | BFS optimality, UCS/A* cost equality, admissibility proof |
| `test_orchestrator.py` | Pipeline dispatch, allocation gate, exact module order |
| `test_response.py` | Aggregation invariants, status derivation, schema conformance |
| `tests/unit/` | Fine-grained unit cases per module |
| `tests/ui/` | Selenium flows — overview, submission, campus map, modules, history |

### CI/CD Pipeline (GitHub Actions)
Every push to `main`, `develop`, `fixes/**`, or `feature/**` automatically:
1. Installs Python 3.11 + Node 20 + Chrome stable
2. Runs all 66 unit tests
3. Builds the Next.js production bundle
4. Boots FastAPI + Next.js servers
5. Runs the full Selenium UI suite (headless)
6. Uploads JUnit XML reports + failure screenshots as artifacts

---

## By the Numbers

| Metric | Value |
|---|---|
| Automated tests | 66 passing |
| Request pipeline types | 5 |
| AI modules | 4 |
| Campus landmarks | 13 |
| Road connections | 19 |
| First-order logic rules | 28 |
| ANN training samples | 1,200 (synthetic, seed 42) |
| ANN hidden layers | (4, 3) — MLP operational model |
| A* heuristic scale factor | ≈ 0.333 (admissible) |
| Docstring coverage | 100% (67/67 files) |
| CSP heuristics | MRV · Degree · LCV · Forward Checking |
| Frontend routes | 7 |
| API endpoints | 9 |

---

## 6. Provenance & Educational Demo Notice

> **Classroom Demo Notice**: The priority training dataset (`data/priority_training.csv`) and all default policy rules (`config/policies.json`) are **synthetic educational demonstration configurations** constructed for this capstone project. They do not represent official university administrative policies or real-world campus data.
>
> All four AI algorithms — Perceptron, MLP, First-Order Logic, CSP, and Heuristic Search — are genuine, fully-implemented classical AI algorithms that execute deterministically against the provided configurations.

---

## Bugs Fixed in This Session

| Bug | Impact | Fix |
|---|---|---|
| Booking pipeline discarded route result | `route` was always `null` despite `SearchService` running | Direct assignment in orchestrator; dead helper functions removed |
| `CLASSROOM_A.campus_node = "Administration"` | Phantom `NO_ROUTE` for all classroom bookings | Corrected to `Admin_Block` in `config/resources.json` |
| `bool("false") == True` on flag fields | String payloads triggered unwanted CSP bookings | Strict `_parse_bool` added to preprocessor |

---

<div align="center">

Made with ❤️ · AL2002 AI Lab · Fall 2026

**[⭐ Star this repo](https://github.com/muhammad-abdullah-nova-dev/smart-campus-ai)** if you found it useful

</div>
