# Master Implementation Prompt: Insane-Level 3D Digital Twin & AI Command Center UI

> **How to use this prompt:**  
> Copy and paste the entire prompt below into your implementation agent (e.g., Antigravity, Cursor, Claude Code, or Codex). It contains full architectural instructions, dependency setup, component specifications, 3D WebGL requirements, and backward-compatibility guardrails.

***

```markdown
# MISSION: Transform Smart Campus into an Insane-Level 3D Digital Twin & AI Command Center

## 1. Executive Objective
Elevate the current Next.js 15 + TypeScript web interface of **Smart Campus** from a clean operational dashboard into an **industry-defining, jaw-dropping "AI Command Center & 3D Campus Digital Twin"**. The presentation must stun academic evaluators and teachers with state-of-the-art WebGL 3D graphics, procedural architectural models, glowing particle pathfinding, and spatial 3D AI subsystem visualizations—while preserving 100% of the underlying FastAPI Python backend and automated test suite.

---

## 2. Core Architectural Principles & Invariants
1. **Never Break Existing Contracts:**
   - Keep all FastAPI backend endpoints (`http://127.0.0.1:8000`) and Next.js proxy route handlers (`/api/proxy/[...path]`) exactly as they are.
   - All AI decision logic (FOL rules, CSP backtracking, A*/UCS search, ANN priority) stays strictly on the Python backend. The frontend renders real telemetry.
2. **Dual-Engine Map (Crucial for CI/Test Compatibility):**
   - On `/campus-map`, provide a sleek toggle: `[3D Digital Twin (WebGL)]` vs `[2D Tactical Schematic (SVG)]`.
   - The 2D SVG canvas (`svg.campus-canvas`) must remain accessible in the DOM so that the automated Selenium WebDriver test suite (`pytest tests/ui -v`) continues to pass with 100% success rate.
3. **SSR Safety for Three.js:**
   - All WebGL/Canvas components MUST be dynamically imported with `next/dynamic` and `{ ssr: false }` to avoid Next.js server-side hydration mismatches.

---

## 3. Dependencies to Install
Run inside the `frontend/` directory:
```bash
cd frontend
npm install three @types/three @react-three/fiber @react-three/drei canvas-confetti @types/canvas-confetti
```

---

## 4. Key 3D Features to Implement

### 4.1 Feature A: Interactive 3D Campus Digital Twin (`frontend/src/components/CampusGraph3D.tsx`)
Create a high-performance React Three Fiber / Three.js 3D canvas rendering the campus graph:
1. **3D Procedural Architecture:**
   - Procedural low-poly architectural building blocks for all 13 campus nodes:
     - `Main_Gate`: Twin entrance towers with glowing arch.
     - `Admin_Block`: Multi-tier administrative tower.
     - `Library`: Modern glass-facade building with glowing interior shelves.
     - `Science_Block`: High-tech laboratory block with rooftop communications dish.
     - `AI_Lab`: Cybernetic research pavilion with pulsing holographic core.
     - `Hostel`: Multi-wing residential complex.
     - `Sports_Complex`: Domed stadium / arena structure.
     - `Exam_Hall`, `Cafeteria`, `Student_Services`, `Seminar_Room`, `Parking`, `Bus_Stop`.
   - Buildings use dark slate material (`#1E293B`) with luminous neon wireframe edges (`#38BDF8`).
2. **Interactive Raycasting & Hover HUD:**
   - Hovering over any building highlights its perimeter in brilliant cyan (`#00F0FF`).
   - Displays a floating glassmorphic 3D HTML tooltip (`@react-three/drei` `Html`) showing building name, ID, and connection status.
   - Clicking a building selects it as `Origin` or `Destination` in the route planner.
3. **3D Route Extrusion & Photon Particle Flow:**
   - Ground edges are rendered as subtle glowing dark fiber-optic lines.
   - When a route is calculated by the backend ($A^*$, BFS, or UCS), extrude a glowing Catmull-Rom 3D bezier spline tube (`#00F0FF`) elevated slightly above the ground plane.
   - Animate glowing photon particle spheres traveling continuously along the active route tube from start to finish.
4. **Lighting & Atmosphere Controls:**
   - **Cyberpunk / Twilight Night (Default):** Volumetric dark blue ground fog, directional cyan rim lighting, reflective dark ground grid (`gridHelper`).
   - **Daylight Mode:** Crisp architectural directional sunlight with soft ambient occlusion.
5. **Camera View Presets Toolbar:**
   - **Cinematic Isometric (Default):** Camera positioned at $(15, 18, 20)$ looking at center.
   - **Top-Down Tactical:** Orthographic/quasi-2.5D view from directly above.
   - **Route Fly-Through:** Smooth camera interpolation traveling along the computed route spline from building to building.

---

### 4.2 Feature B: 3D Spatial AI Subsystem Visualizations (`frontend/src/components/`)
Embed interactive 3D visualizers in the AI Subsystems view (`/modules`) and Request Detail view (`/requests/[id]`):

1. **3D Neural Network Synapse Architecture (`NeuralNetwork3D.tsx`):**
   - Visualize the MLP neural network: 7 input neurons $\rightarrow$ 4 hidden neurons $\rightarrow$ 3 hidden neurons $\rightarrow$ 4 output priority classes floating in a 3D coordinate frame.
   - When priority triage runs, animate electrical signals (pulsing light orbs) firing along the 3D weight connections, culminating in a glowing beacon at the predicted class (`P1_Urgent`, `P2_High`, `P3_Medium`, `P4_Low`).
2. **3D Symbolic Logic Security Gate (`LogicGate3D.tsx`):**
   - Render the First-Order Logic evaluation as a holographic security vault barrier.
   - Grounded user facts and matched Horn-clause rules (`POL-001`, `POL-002`) shoot green laser beams into the vault lock.
   - If `ALLOWED`: The holographic gate unlocks and opens in 3D with a geometric particle burst.
   - If `DENIED`: A crimson energy shield flashes, reflecting a 3D holographic denial badge.
3. **3D CSP Timetable Hypercube (`CSPHypercube3D.tsx`):**
   - Represent activities (G1-G6) and time slots (S1-S4) as a 3D spatial matrix.
   - Render conflict constraints as red tension cords connecting mutually exclusive activities.
   - Interactive Forward Checking demo: When "Run Solver" is clicked, non-viable slots dissolve into glowing dust, and the conflict cords disappear as conflict-free assignments lock into place.

---

### 4.3 Feature C: Executive Command Center Polish & Micro-Interactions
1. **Glassmorphic Cyber-HUD Overlays:**
   - High-tech translucent floating cards (`backdrop-filter: blur(12px); background: rgba(19, 37, 56, 0.75); border: 1px solid rgba(56, 189, 248, 0.2)`).
   - Real-time WebGL render stats HUD (FPS counter, building count, route latency ms).
2. **Global Command Palette (`Ctrl+K` / `Cmd+K`):**
   - Instant spotlight modal to jump to any page, execute demo presets, or trigger pathfinding queries from anywhere in the app with keyboard navigation.
3. **Synthesized Auditory Feedback (Web Audio API - Toggleable):**
   - Subtle, futuristic tactile sound effects (sci-fi clicks on button presses, high-tech confirmation hums on route calculation, warning blip on access denial).
   - Prominent Mute/Unmute toggle in top utility bar (defaults to off/polite mode).
4. **Confetti & Success Celebrations:**
   - Trigger crisp `canvas-confetti` when a complex full-service request successfully passes all 4 AI engines.

---

## 5. Implementation Roadmap for the Agent

1. **Install dependencies:** `npm install three @types/three @react-three/fiber @react-three/drei canvas-confetti @types/canvas-confetti` in `frontend/`.
2. **Build `CampusGraph3D.tsx`:** Complete with procedural 3D buildings, ambient lighting, OrbitControls, and animated glowing route curves.
3. **Integrate into `frontend/src/app/campus-map/page.tsx`:** Add a 2D/3D toggle button. Render `CampusGraph3D` when in 3D mode, and `CampusGraph` (SVG) when in 2D mode.
4. **Build `NeuralNetwork3D.tsx`, `LogicGate3D.tsx`, and `CSPHypercube3D.tsx`:** Place them into `/modules` tabs and `/requests/[requestId]` modular result panels.
5. **Implement Command Palette (`CommandPalette.tsx`):** Add `Ctrl+K` listener in `AppShell.tsx`.
6. **Verify and Build:** Run `npm run build` in `frontend/` and execute `pytest tests/ui -v` to ensure 100% test pass rate.
```
