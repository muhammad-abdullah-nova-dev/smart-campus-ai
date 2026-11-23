# Smart Campus — Premium UI Design System

**Purpose:** visual direction, component rules, motion system, page layouts, accessibility and front-end quality bar for the Next.js interface. This document is a binding UI specification for the implementation agent. It does not replace the system's AI, routing, logic, CSP, navigation or response contracts.

## 1. Product direction

### Product feeling
Build **Smart Campus** as a refined campus operations and decision-support workspace: calm, intelligent, precise, trustworthy, editorial, fast and purpose-built. It should feel like software designed by an excellent product team for real university operations—not a generic “AI dashboard” template, landing-page kit, hackathon mockup or collection of glowing cards.

The visual idea is **editorial clarity + operational precision**. Use a quietly distinctive interface, disciplined typography, careful information hierarchy, dense-but-breathable data presentation and a few exceptional interactions. The interface must communicate that the system is explainable: every approval, denial, assignment and route is grounded in actual module output.

### The design must avoid
- Purple/pink AI gradients, glowing blobs, ubiquitous glassmorphism, blurred floating orbs, neon outlines and fake holograms.
- A landing-page hero taking over the operational application.
- Giant rounded cards around every item, excessive pill shapes, exaggerated shadows or ornamental charts.
- Emoji as interface icons, random illustrations, stock photos, made-up testimonials or decorative AI sparkles.
- Constant motion, bouncing elements, endlessly pulsing indicators, scroll hijacking, animated custom cursors or animations that slow down form use.
- Fake request counts, fabricated model accuracy, simulated “live” system events, invented route estimates or UI-only approval results.

## 2. Brand and visual language

### Wordmark and voice
- Product wordmark: **Smart Campus**.
- Supporting descriptor: `AI Decision Support` or `Campus Operations`, used where space permits.
- Tone: direct, calm, concise and evidence-led. Prefer “Eligible under rule KB-04” to “AI magic completed.” Prefer “CSP found no valid assignment” to “Oops, something went wrong.”
- Use sentence case. Avoid excessive all-caps, marketing slogans and exclamation marks.

### Core palette
Use CSS variables/tokens; do not hard-code unrelated shades inside components. These values are starting points and may be adjusted slightly for contrast, but the family and restrained character must remain consistent.

| Token | Value | Purpose |
|---|---|---|
| `--canvas` | `#F5F6F8` | Overall light workspace background |
| `--surface` | `#FFFFFF` | Primary panels and forms |
| `--surface-muted` | `#EEF1F4` | Quiet secondary sections |
| `--ink` | `#18212B` | Primary text |
| `--ink-soft` | `#455364` | Supporting text |
| `--ink-muted` | `#6D7886` | Helper text and metadata |
| `--border` | `#DCE2E8` | Fine dividers and outlines |
| `--sidebar` | `#132538` | Deep blue-slate navigation rail |
| `--sidebar-hover` | `#20394F` | Sidebar hover surface |
| `--sidebar-text` | `#EAF0F5` | Sidebar labels |
| `--primary` | `#315EEB` | Main actions and selected interactive state |
| `--primary-hover` | `#244BC7` | Main action hover |
| `--primary-soft` | `#E9EEFF` | Selected/filter/info background |
| `--success` | `#187653` | Allowed, success, healthy |
| `--success-soft` | `#E5F5ED` | Success surface |
| `--warning` | `#95620C` | Needs information, caution |
| `--warning-soft` | `#FFF4D8` | Warning surface |
| `--danger` | `#B83E47` | Denied, failed, error |
| `--danger-soft` | `#FCEAEC` | Error surface |
| `--violet-muted` | `#6252A5` | Optional ANN/priority family; use sparingly |
| `--map-edge` | `#B6C2CE` | Campus graph edges |
| `--map-route` | `#315EEB` | Computed route path |
| `--twin-sky-day` | `#E8F0FE` | 3D Digital twin daylight ambient sky |
| `--twin-sky-night` | `#080E18` | 3D Digital twin cybernetic night sky |
| `--twin-building` | `#1E293B` | 3D Architectural building base tone |
| `--twin-building-glow` | `#38BDF8` | 3D Selected building highlight & edge glow |
| `--twin-path-glow` | `#00F0FF` | 3D Active route bezier tube emission |
| `--twin-particle` | `#60A5FA` | 3D Navigation waypoint particle trail |
| `--neural-synapse` | `#A855F7` | 3D Neural network synaptic pulse |
| `--logic-laser` | `#10B981` | 3D FOL verified proof laser beam |

The interface is primarily light. Use the dark sidebar and dark route/map visualization as deliberate contrast, not a full-app dark mode by default. Do not communicate status by color alone; pair each status with words and, where useful, an icon.

### Typography
- Prefer `Geist` or `Inter` for interface text and a restrained monospace such as `Geist Mono` for IDs, algorithm values, timestamps and traces. Avoid loading remote font assets at runtime; use the installed font package or robust system fallbacks.
- Display titles should be compact and editorial, not huge marketing typography. Target page title 28–34 px desktop, section title 16–20 px, body 14–16 px, metadata 12–13 px.
- Use tabular numerals for numerical columns, costs, counts and timing values.
- Use monospace only for request IDs, rule IDs, model labels, graph node IDs and technical traces.
- Keep body line height around 1.45–1.6. Avoid low-contrast light-grey text.

### Shape, spacing and depth
- Use a 4 px base spacing rhythm (4, 8, 12, 16, 20, 24, 32, 40, 48, 64).
- Common control height: 40–44 px. Dense table row: 44–52 px. Sidebar width: 248–264 px expanded, 72 px collapsed. Top bar: 64–72 px.
- Card radius: 12–16 px; inputs and buttons: 9–11 px; small status labels: 6–8 px. Avoid rounding every container to 24 px.
- Use one-pixel borders and very subtle shadows. Shadow should distinguish a floating menu or drawer, not make every panel appear to hover.
- Make whitespace intentional. Use consistent alignment, clear section grouping and a 12-column content grid on wide screens.

## 3. Application shell

### Primary layout
1. **Left navigation rail:** deep blue-slate background; restrained Smart Campus mark; clear navigation; icon + label; active item marked by a slim cobalt indicator and slightly lighter background; bottom area for backend health and `Demo configuration` label.
2. **Top utility bar:** breadcrumb/page context at left; global search or command palette affordance; backend status text/icon; optional keyboard hint; `New request` primary action where relevant. Keep it compact.
3. **Main workspace:** light canvas, max-width-aware content, page-specific header, 24–32 px outer padding at desktop, 16 px on tablet/mobile.
4. **Contextual right drawer/panel:** used for detailed request inspection or technical output only when it improves the selected workflow; never squeeze the base page into three permanently narrow columns.

### Navigation
Implement real navigable routes with active state and keyboard support:
- **Overview** — `/`
- **New request** — `/requests/new`
- **Request history** — `/history`
- **Campus map** — `/campus-map`
- **AI modules** — `/modules`
- **Settings & data** — `/settings`

Request detail should be available at `/requests/[requestId]`. If a page's data is unavailable from the backend, show a useful empty/disabled state explaining what is unavailable; do not fill the page with fictitious data. The overview should still be useful when history is empty or the API is offline.

### Responsive behavior
- Desktop (≥1280 px): expanded sidebar, 12-column dashboard composition.
- Laptop/tablet (768–1279 px): collapsible sidebar, 8-column or 2-column content; tables scroll horizontally where necessary.
- Mobile (<768 px): compact header, sidebar becomes an accessible off-canvas drawer, forms become single-column, action buttons stretch when useful, tables become labeled stacked rows or horizontal scroll regions, campus graph gets an appropriately sized scroll/zoom container.
- Never solve responsive overflow by shrinking text until unreadable.

## 4. Page-by-page experience

### 4.1 Overview — operational clarity, not a marketing dashboard
The first screen must make the next useful action obvious and make the system's health legible.

**Header:** `Overview` with short explanatory subtitle such as “Review requests, decisions, assignments and routes.” Place `New request` as the primary action.

**Top strip:** show compact metric blocks only for values returned by the backend, for example total requests in retained history, allowed/denied/needs-information outcomes, or actual model evaluation values. If no persisted history exists, replace request KPIs with meaningful system facts like loaded graph node/edge counts or configured resource counts. Label metrics and provide `—`/empty states rather than inventing values.

**Main grid:**
- A clear **Start a request** panel with five request-type choices. Each choice has a concise description of what the system will do and what it will skip.
- A **Pipeline at a glance** section showing the five canonical request-type flows. It must depict the real configured routing policy and the strict Logic/KB-before-CSP gate. Treat it as an explanatory map, not a false real-time monitor.
- A **Recent requests** table/list backed by actual stored results. Include request ID, type, final status, modules executed and relative/absolute time if persisted. Clicking opens the request detail.
- A compact **System health** panel for actual backend health, model load/training state, graph/config validity and scheduler availability when such signals are exposed.

**Visual composition:** use a slightly asymmetric grid with one larger principal section and smaller utilities; do not render six identical metric cards in a row. Keep the page useful without scrolling excessively at 1440×900.

### 4.2 New request — the flagship interaction
This is the core workflow. Make it feel carefully designed and extremely clear.

- Use a stepper or grouped single-page form with an explicit progress indicator; do not break the flow into arbitrary steps solely for animation.
- Request type comes first and uses five distinct selectable rows/cards with title, brief use case and a simple route-flow preview.
- Form groups: **Requester**, **Request details**, **Allocation**, **Navigation**. Only expose relevant fields for the selected request type. Avoid requiring source/destination for pure eligibility checks.
- Required fields, optional fields, defaults and range validation must match the backend request contract.
- Display contextual help near `eligibility_signal`: it is an ANN feature only, not authoritative evidence of eligibility or authorization.
- Distinguish **Priority estimate** from **Eligibility / authorization** in labels, layout, result colors and copy.
- When `allocation_required` is selected, explain that the knowledge base must allow the request before the CSP scheduler can attempt an assignment.
- For route guidance, ask for source/destination only when needed; if the destination will come from an assignment, explain that it will be resolved after scheduling.
- Provide a review step/summary only if it reduces mistakes. Preserve entered values when returning between form groups.
- The submit button has clear disabled, submitting, success and failure states. Prevent accidental double submission and use a request idempotency strategy if the backend supports it.
- On submit, call the real API. Navigate to the actual response detail or render it in a rich result view. Do not calculate an alternative UI-only decision.

### 4.3 Request detail — explain the outcome
This screen is the strongest expression of explainable AI.

**Summary header:** readable outcome title, request ID, request type, final status and timestamp when available. A success/denial must be unmistakable but not alarmist.

**Result sections:**
1. User-facing summary and concise explanation.
2. **Execution timeline:** exact `modules_executed` order from the response. Show skipped modules separately with the backend-provided reason. If the backend only provides executed modules, show no invented skip reasons; add backend support if needed.
3. **Priority estimate:** binary Perceptron result and multiclass MLP result/model metadata only when they actually ran. Make it explicit that priority is triage, not permission.
4. **Logic / KB decision:** status, rule IDs, facts used, missing facts, stable reason code and explanation.
5. **CSP assignment:** actual assigned resource/slot, constraints summary, variables, candidate/assignment statistics, backtracks and pruned values only when returned. If `NO_SOLUTION`, show no assignment card and no invented destination.
6. **Navigation:** actual algorithm selected (BFS/A*/UCS), source/destination, returned path, cost/hops, expanded nodes/order, or an explicit no-route state.
7. **Technical details:** collapsible JSON/result payload, validation errors and warnings for debugging/reporting.

Provide copy request ID, copy result JSON and start similar request actions when practical. All buttons must function. Sensitive/raw stack traces must not be exposed in the friendly summary.

### 4.4 Request history
- Use a real API-backed list if the backend persists results. Add query, type/status filters, sort and pagination only if they operate correctly.
- Show empty state with a single clear `Create your first request` action.
- If only session memory exists, label it `This session` and explain it clears on reload. Do not imply persistent history.
- Provide a dense, high-legibility table with status text, type, date, request ID and compact module chips. Row hover and focus states are subtle.

### 4.5 Campus map — Interactive 3D Digital Twin & 2D Schematic Dual-Engine
- **Dual-Engine Viewport:** Support both a high-fidelity **3D Digital Twin** (WebGL / Three.js / React Three Fiber) and an accessible **2D Schematic SVG Canvas** toggle. Automated Selenium test suites continue testing against the 2D SVG canvas (`svg.campus-canvas`), while human operators can toggle into the full immersive 3D digital twin.
- **3D Procedural Campus Architecture:**
  - Procedural architectural building blocks representing the 13 campus nodes (`Main_Gate`, `Admin_Block`, `Library`, `Science_Block`, `AI_Lab`, `Hostel`, `Sports_Complex`, `Exam_Hall`, `Cafeteria`, `Student_Services`, `Seminar_Room`, `Parking`, `Bus_Stop`).
  - Dark slate low-poly architecture (`--twin-building`) with neon perimeter edges and illuminated window patterns.
  - Interactive Raycasting: hovering over any 3D building highlights its geometry with `--twin-building-glow`, displays a floating glassmorphic tooltip with building details and coordinates, and clicking focuses the camera on the building.
- **Dynamic 3D Camera Controls & View Presets:**
  - Smooth OrbitControls with constrained azimuth and polar angles to prevent disorienting upside-down navigation.
  - View Presets toolbar: **Cinematic Isometric** (default $45^\circ$ angle), **Top-Down Orthographic** (tactical 2.5D overview), and **First-Person Fly-Through** (smooth camera interpolation following computed route paths).
- **3D Pathfinding & Route Tube Extrusion:**
  - Inactive campus graph edges are rendered as subtle glowing fiber-optic conduits along the ground plane.
  - When a route is calculated by the backend ($A^*$, BFS, or UCS), extrude a glowing 3D Catmull-Rom spline tube (`--twin-path-glow`) connecting the traversed waypoint buildings.
  - Animate high-speed particle photons traveling continuously along the active route tube from origin to destination.
- **Lighting & Atmosphere Modes:**
  - **Twilight / Cybernetic Night Mode (Default for 3D):** Volumetric ground fog, directional cyan rim lighting, dark reflective ground plane with grid markings.
  - **Daylight Mode:** Crisp architectural shadows, bright sky ambient lighting, soft clean materials.
- **2D/3D Synchronization:** Endpoint selection in the route planner (`Origin` / `Destination` selects or clicks on 3D buildings) immediately updates both the 3D viewport and the 2D SVG canvas.

### 4.6 AI modules
Present the required AI methods as inspectable modules rather than marketing claims.

- **Priority models:** Perceptron binary baseline and MLP multiclass operational model; show real model names, trained/loaded state, metrics and synthetic-data disclaimer based on backend-provided values.
- **Logic / Knowledge Base:** rule inventory, configurable policy source, sample/demo badge and a concise explanation of what unknown facts mean.
- **CSP scheduler:** real solver capability and heuristic names actually implemented—MRV, degree tie-break, LCV, forward checking and backtracking—plus observed run statistics when available.
- **Search:** BFS, A*, UCS and the policy deciding among them; clearly explain A*'s heuristic requirement and UCS fallback.
- A module detail panel may show real configuration and sample run results. It must not claim an inactive model is trained or list metrics copied from documentation as measured results.

### 4.7 Settings & data
- Show active graph file/mode, policy/config source, resource inventory count, scheduling scenario and ANN data provenance if the backend exposes them.
- Offer safe read-only inspection by default. If editing is implemented, validate on the server and make save/reset actions explicit with confirmation.
- Show `Classroom demo — policies, resource inventory and priority data are synthetic/configurable, not official campus data.` persistently in an appropriate information area.
- Include backend URL/connection status only where safe; never expose secrets or environment values.

### 4.8 Spatial 3D AI Decision Visualizations (Showcase Mode)
To elevate the educational and demonstration impact into an exceptional product experience, the interface includes interactive 3D spatial representations of the underlying AI algorithms:

1. **3D Neural Network Architecture Visualizer (ANN Priority):**
   - Render the operational MLP architecture (7 input features $\rightarrow$ 4 hidden neurons $\rightarrow$ 3 hidden neurons $\rightarrow$ 4 priority classes) as floating translucent nodes in 3D space.
   - When a priority classification executes, trigger animated light pulses traveling across the synapic weight connections, lighting up the active activation paths and glowing on the predicted class node (`P1_Urgent`, `P2_High`, `P3_Medium`, `P4_Low`).
2. **3D First-Order Logic Symbolic Gate (FOL Authorization):**
   - Visualize the security gate as an interactive cryptographic / holographic barrier.
   - Matched rules (`POL-001`, `POL-002`, etc.) materialize as glowing laser beams intersecting with grounded user facts.
   - If the request is `ALLOWED`, the barrier turns vibrant emerald (`--success`) and unlocks with a clean geometric particle expansion.
   - If `DENIED`, the fail-closed barrier flashes crimson (`--danger`), projecting a translucent holographic reason code shield.
3. **3D CSP Timetable Hypercube & Conflict Raycaster:**
   - Model the multi-variable activity scheduling problem (G1-G6) across resources and time slots as an interactive 3D coordinate cube (Variables $\times$ Slots $\times$ Rooms).
   - Display active constraints as red tension cords between conflicting variables.
   - When the user runs the CSP solver demo, visualize the Forward Checking domain reduction in real time: pruned slots dissolve into particles, and backtracking shows the variable assignment rewind before settling into the conflict-free solution.
4. **3D Search Frontier & Heuristic Admissibility Wavefront:**
   - Visualize graph traversal in 3D: visited nodes illuminate, expanding wavefront rings represent the frontier exploration, and $A^*$ reveals the Euclidean straight-line distance vector to the goal node compared against the actual cumulative edge weight.

## 5. Reusable component catalog

Create a small coherent design system; reuse components instead of styling each page independently.

- `AppShell`, `SidebarNav`, `TopBar`, `Breadcrumbs`, `MobileNavDrawer`
- `PageHeader`, `SectionHeading`, `SurfacePanel`, `MetricBlock`
- `PrimaryButton`, `SecondaryButton`, `IconButton`, `ButtonSpinner`
- `StatusBadge`, `PriorityBadge`, `ModuleBadge`, `DemoDataNotice`
- `RequestTypeSelector`, `RequestFormSection`, `FieldHint`, `FieldError`, `ReviewSummary`
- `PipelineDiagram`, `ExecutionTimeline`, `SkippedModuleRow`
- `PriorityResultPanel`, `LogicDecisionPanel`, `AssignmentPanel`, `RouteResultPanel`
- `CampusGraph`, `GraphLegend`, `RouteMetrics`
- `RequestTable`, `EmptyState`, `ErrorState`, `LoadingSkeleton`, `ConfirmDialog`, `ToastRegion`
- `JsonInspector` or formatted technical-details panel with copy-to-clipboard support

Use Lucide icons, consistent stroke size, meaningful accessible labels and tooltips for icon-only controls. Avoid making new icon shapes for one-off decorations.

## 6. Motion and interaction system

Use **Motion for React** (`motion` package, imports from `motion/react`) for stateful transitions and layout changes; use CSS transitions for simple hover/focus states. Use the package/API version compatible with the project's installed Next.js and React. Keep motion purposeful and restrained.

### Motion tokens
- Hover color/background: 120–160 ms.
- Button press: 90–130 ms, no jarring scale beyond about 0.98.
- Tooltip/popover: 120–180 ms.
- Panel/accordion: 160–220 ms.
- Page content entrance: 180–260 ms, opacity + 6–10 px vertical movement maximum.
- Stagger between sibling elements: 25–50 ms; avoid slow cascades.
- Drawer: 200–280 ms with a restrained ease-out/spring.
- Route path draw: 350–650 ms once per new route, only after the actual route arrives from the backend.

### Allowed signature interactions
- Sidebar active indicator moves smoothly between links (shared layout animation where appropriate).
- Page title/content softly enters once on navigation; avoid replaying full-page animation on every small state change.
- Request-type selection uses a compact border/background transition and a clear selected state.
- Results arrive with a subtle section reveal; the execution timeline follows the actual returned order.
- Campus route line draws along real graph edges; nodes highlight in route order; reduced-motion users see a static highlighted path.
- Metrics may count up only when the actual value is returned and the motion is short and nonessential; do not animate every number endlessly.
- Tables use restrained row-hover, stable focus and short state transitions.
- `AnimatePresence` may be used for toasts, drawers, dialogs and changing result states; do not animate large lists of hundreds of nodes/rows.

### Hard animation rules
- No animations that imply backend work has happened before it has. If there is no streaming/progress API, show an honest loading state and only animate the actual completed trace once the response is received.
- Animate `transform` and `opacity` where possible. Avoid repeated layout-thrashing, expensive blur/filter animations or huge box-shadow animations.
- Respect `prefers-reduced-motion`; reduce movement and disable route-draw/stagger effects where required.
- Stop animations when components unmount and avoid infinite animation except a tiny connection indicator when the backend is demonstrably checking/connecting.
- Avoid animation-related hydration mismatches. Use client components only where interaction needs them.

## 7. Front-end architecture and implementation constraints

- Use **Next.js App Router + TypeScript**. Prefer Server Components for read-only shell/data where practical and Client Components only for interactive forms, maps, drawers and Motion-based interactions.
- Use Tailwind CSS with a consistent token layer. Use shadcn/ui or similarly accessible primitives selectively if already configured; do not blindly install a second competing component system.
- Use Motion for React for purposeful motion, Lucide React for icons, Recharts for analytics, and **Three.js / React Three Fiber** (`three`, `@react-three/fiber`, `@react-three/drei`) for the Interactive 3D Campus Digital Twin and Spatial AI Subsystem Visualizers. Always implement 3D viewports with dynamic client imports (`next/dynamic` with `ssr: false`) and provide a persistent 2D SVG canvas fallback to guarantee 100% test automation pass rates and zero hydration errors.
- Keep backend algorithms in Python. The TypeScript frontend must never become a second implementation of ANN priority, Logic/KB, CSP, BFS, UCS or A*.
- Prefer a same-origin Next.js Route Handler/BFF that proxies to the Python backend. Use a server-only `BACKEND_API_URL` environment variable; do not expose internal host addresses or secrets via `NEXT_PUBLIC_*` variables.
- Create typed API functions, request/result types and explicit loading/error handling. Keep transport logic separate from page components.
- If the existing system uses Streamlit, treat it as the current reference UI but do not keep Streamlit as the primary final interface. Extract or reuse its domain/application services and expose them with a thin FastAPI adapter. Do not rewrite the AI algorithms to make the API convenient.
- Keep the backend useful independently of the front end. Add API schemas, tests and CORS/proxy configuration as necessary, with safe development defaults.

## 8. Data honesty and state design

For every page, implement all of the following states deliberately:

- **Initial/loading:** skeletons or a clear in-context spinner, not a blank screen.
- **Populated:** actual backend response.
- **Empty:** clear explanation and a meaningful next action.
- **Error/offline:** visible backend connectivity or request failure, retry affordance when appropriate, no false success.
- **Partial:** preserve useful facts from successful modules if another module fails. For example, a valid CSP assignment remains visible if Search fails.
- **Denied/needs information/no solution/no route:** domain outcomes, not generic red error pages.
- **Stale:** when cached data may be old, indicate it rather than silently representing it as live.

Keep these status distinctions:
- Final request status: system-level overall outcome.
- Priority estimate: ANN classification only.
- Logic status: `ALLOWED`, `DENIED`, `NEEDS_INFORMATION` or supported equivalent.
- CSP status: assignment found or `NO_SOLUTION`.
- Search status: route found or no route.

Never map ANN priority `Urgent` to authorized, never show a CSP result if CSP did not run, and never draw a route to an assignment that does not exist.

## 9. Accessibility and quality

- Aim for WCAG 2.2 AA contrast and keyboard interaction. All actions are reachable without a mouse; visible focus rings must be present.
- Every input has a visible label and linked helper/error text. Keep form errors near their fields and announce submission/result errors accessibly.
- Dialogs/drawers must manage focus and close with Escape. Icon-only buttons require accessible names. Status messages should include words, not color alone.
- Respect reduced motion, use semantic landmarks/headings, and make tables/maps understandable through text alternatives.
- Prevent layout shifts from charts, fonts, skeletons and SVG maps; provide explicit dimensions/aspect ratios.
- No horizontal overflow at target breakpoints except intentionally scrollable data tables/map canvas.
- Add unit/component tests for form validation, status mapping, module traces and API failures. Add browser E2E coverage for one success route, a Logic denial that proves no CSP assignment is displayed, navigation routing and offline/error behavior.
- Run formatter, linter, TypeScript check, backend tests and production build. Fix warnings/errors introduced by the UI work.

## 10. Definition of done

The UI is done only when:

1. All routes render and navigate correctly, including direct refresh of a request detail URL.
2. The new request flow submits a real request to the existing Python system and displays its actual response.
3. Every module panel is driven by real response/configuration data, with honest empty/loading/error states.
4. Request history reflects actual persistence or is plainly labelled session-only.
5. The campus graph comes from configuration and the highlighted route comes from the real Search module.
6. The UI never duplicates decision algorithms or overrides backend authorization.
7. Responsive behavior, keyboard accessibility, reduced-motion behavior and error handling are tested.
8. The complete system runs from documented commands and environment variables.
9. Screenshots are captured from the running implementation at desktop and mobile sizes; no mock screenshot substitutes for a real run.
10. The README explains architecture, frontend/backend startup, configuration, tests, environment variables and known limitations.

## 11. Official technical references

Use current compatible versions and check the project’s installed package versions before changing dependencies.

- Next.js App Router: https://nextjs.org/docs/app
- Next.js installation: https://nextjs.org/docs/app/getting-started/installation
- Motion for React: https://motion.dev/docs/react
- Motion component API: https://motion.dev/docs/react-motion-component
- Tailwind CSS: https://tailwindcss.com/docs
