# 07 - Search & Navigation Specification

## 1. Required algorithm policy

- **BFS** for the unweighted graph; it returns a path with the minimum number of edges.
- **A\*** for weighted graphs when a suitable admissible heuristic is available.
- **Uniform Cost Search (UCS)** for weighted graphs when no suitable heuristic is available, and as a comparison option.

If the user chooses an algorithm incompatible with the configured graph, either choose the required algorithm automatically and explain why, or reject the choice in a clear field-level message. Do not silently treat weighted cost as irrelevant.

## 2. Graph representation

- Node ID is a canonical string, such as `Main_Gate` or `AI_Lab`.
- Each node may include display name and optional `(x, y)` coordinates.
- Edges in the weighted graph have non-negative positive costs; all graph edges are bidirectional unless config explicitly says otherwise.
- The unweighted graph stores the same conceptual locations and topology but uses edge existence/hop count rather than cost.
- Validate duplicate nodes, unknown endpoints, negative weights, and self-loop handling while loading config.

## 3. Algorithm contracts

`bfs(graph, start, goal) -> SearchResult`
- Queue-based, uses a visited/discovered set, records parent pointers, reconstructs path.
- Optimizes hops, not travel cost.

`ucs(graph, start, goal) -> SearchResult`
- Priority queue ordered by accumulated path cost.
- Reinsert/update node entries as better costs are found; ignore stale queue entries.
- Supports non-negative weights only.

`astar(graph, start, goal, heuristic) -> SearchResult`
- Priority is `g(n) + h(n)`.
- Only use a heuristic that is non-negative, zero at the goal, and admissible for the graph.
- If node coordinates are used to construct a heuristic from a graph whose weights may not equal geometric distance, scale Euclidean distance by the minimum edge-cost/geometric-length ratio across usable edges. This avoids assuming raw coordinate distance is a lower bound. If a safe heuristic cannot be created, use UCS.

Every algorithm must return path, total cost or hops, visited/expanded order, expanded count, algorithm label, and a clear `NO_ROUTE` result when unreachable.

## 4. Graph data and ambiguity

The original handout appears to mix graph captions and visible edge-weight labels. `config/campus_graph_weighted.json` and `config/campus_graph_unweighted.json` therefore act as separate editable interpretations. Before final submission, inspect them against the supplied source drawing and show the selected graph type in the UI/report. Do not state that the source graph transcription is infallible.

The visible campus labels include: `Main_Gate`, `Parking`, `Bus_Stop`, `Medical_Center`, `Hostel`, `Admin_Block`, `Student_Services`, `Exam_Hall`, `Seminar_Room`, `Library`, `Science_Block`, `AI_Lab`, and `Cafeteria`.

## 5. Route guidance in the pipeline

- `Navigation_Only`: route directly from origin to destination; ANN, Logic/KB, and CSP are skipped.
- Booking/full-service: perform Search only after any required assignment exists and the route request has a known origin and assigned/requested destination.
- If no assigned destination is available, use the explicit request destination if valid; otherwise explain that route guidance was skipped for missing destination.
- If CSP fails but an explicit destination exists, only compute a route if the request policy explicitly allows routing independently of assignment. Otherwise explain the dependency and stop Search.

## 6. Optional algorithm demonstrations

The master diagram mentions additional algorithms (e.g., DFS, depth-limited search, iterative deepening, greedy/bidirectional/RBFS) as potential demos/comparisons. They are bonus work only. Implement them after BFS/UCS/A*, request routing, and tests are complete. Required behavior takes priority over expanding the list of algorithms.
