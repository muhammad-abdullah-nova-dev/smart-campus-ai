"""Classical search algorithms for campus pathfinding.

Implements Breadth-First Search (BFS) for unweighted shortest hops,
Uniform Cost Search (UCS) for weighted least-cost navigation,
and A* search using admissible heuristic lower bounds.
"""

from collections import deque
import heapq
from typing import Callable, Dict, List, Optional
from smart_campus.domain.enums import RouteStatus
from smart_campus.domain.models import RouteResult
from smart_campus.navigation.graph import CampusGraph


def _reconstruct_path(parent_map: Dict[str, Optional[str]], goal: str) -> List[str]:
    """Reconstruct an ordered node path from start to goal using parent pointers."""
    path = []
    curr: Optional[str] = goal
    while curr is not None:
        path.append(curr)
        curr = parent_map.get(curr)
    path.reverse()
    return path


def bfs(graph: CampusGraph, start: str, goal: str) -> RouteResult:
    """Find a minimum-hop path between start and goal nodes using Breadth-First Search."""
    if start not in graph.nodes:
        return RouteResult(
            status=RouteStatus.NO_ROUTE,
            algorithm="BFS",
            graph_type="unweighted",
            path=[],
            total_cost=None,
            hop_count=None,
            expanded_nodes=[],
            expanded_count=0,
            explanation=f"Start node '{start}' does not exist in graph.",
        )
    if goal not in graph.nodes:
        return RouteResult(
            status=RouteStatus.NO_ROUTE,
            algorithm="BFS",
            graph_type="unweighted",
            path=[],
            total_cost=None,
            hop_count=None,
            expanded_nodes=[],
            expanded_count=0,
            explanation=f"Destination node '{goal}' does not exist in graph.",
        )

    if start == goal:
        return RouteResult(
            status=RouteStatus.FOUND,
            algorithm="BFS",
            graph_type="unweighted",
            path=[start],
            total_cost=0.0,
            hop_count=0,
            expanded_nodes=[start],
            expanded_count=1,
            explanation="Start and destination are identical.",
        )

    queue: deque = deque([start])
    visited = {start}
    parent: Dict[str, Optional[str]] = {start: None}
    expanded_nodes: List[str] = []

    while queue:
        current = queue.popleft()
        expanded_nodes.append(current)

        if current == goal:
            path = _reconstruct_path(parent, goal)
            hop_count = len(path) - 1
            return RouteResult(
                status=RouteStatus.FOUND,
                algorithm="BFS",
                graph_type="unweighted",
                path=path,
                total_cost=float(hop_count),
                hop_count=hop_count,
                expanded_nodes=expanded_nodes,
                expanded_count=len(expanded_nodes),
                explanation=f"BFS found optimal {hop_count}-hop route expanding {len(expanded_nodes)} nodes.",
            )

        # Explore deterministic sorted neighbors
        for neighbor in sorted(graph.get_neighbors(current).keys()):
            if neighbor not in visited:
                visited.add(neighbor)
                parent[neighbor] = current
                queue.append(neighbor)

    return RouteResult(
        status=RouteStatus.NO_ROUTE,
        algorithm="BFS",
        graph_type="unweighted",
        path=[],
        total_cost=None,
        hop_count=None,
        expanded_nodes=expanded_nodes,
        expanded_count=len(expanded_nodes),
        explanation=f"No route found from '{start}' to '{goal}' in unweighted campus graph.",
    )


def ucs(graph: CampusGraph, start: str, goal: str) -> RouteResult:
    """Find a minimum-cost path between start and goal nodes using Uniform Cost Search."""
    if start not in graph.nodes:
        return RouteResult(
            status=RouteStatus.NO_ROUTE,
            algorithm="UCS",
            graph_type="weighted",
            path=[],
            total_cost=None,
            hop_count=None,
            expanded_nodes=[],
            expanded_count=0,
            explanation=f"Start node '{start}' does not exist in graph.",
        )
    if goal not in graph.nodes:
        return RouteResult(
            status=RouteStatus.NO_ROUTE,
            algorithm="UCS",
            graph_type="weighted",
            path=[],
            total_cost=None,
            hop_count=None,
            expanded_nodes=[],
            expanded_count=0,
            explanation=f"Destination node '{goal}' does not exist in graph.",
        )

    if start == goal:
        return RouteResult(
            status=RouteStatus.FOUND,
            algorithm="UCS",
            graph_type="weighted",
            path=[start],
            total_cost=0.0,
            hop_count=0,
            expanded_nodes=[start],
            expanded_count=1,
            explanation="Start and destination are identical.",
        )

    # Priority queue stores tuples: (accumulated_cost, counter, current_node)
    counter = 0
    pq: List[tuple] = [(0.0, counter, start)]
    best_g: Dict[str, float] = {start: 0.0}
    parent: Dict[str, Optional[str]] = {start: None}
    visited = set()
    expanded_nodes: List[str] = []

    while pq:
        cost, _, current = heapq.heappop(pq)

        if current in visited:
            continue
        visited.add(current)
        expanded_nodes.append(current)

        if current == goal:
            path = _reconstruct_path(parent, goal)
            hop_count = len(path) - 1
            return RouteResult(
                status=RouteStatus.FOUND,
                algorithm="UCS",
                graph_type="weighted",
                path=path,
                total_cost=round(cost, 2),
                hop_count=hop_count,
                expanded_nodes=expanded_nodes,
                expanded_count=len(expanded_nodes),
                explanation=f"UCS found optimal weighted route with cost {round(cost, 2)} ({hop_count} hops).",
            )

        for neighbor, weight in sorted(graph.get_neighbors(current).items()):
            new_cost = cost + weight
            if neighbor not in best_g or new_cost < best_g[neighbor]:
                best_g[neighbor] = new_cost
                parent[neighbor] = current
                counter += 1
                heapq.heappush(pq, (new_cost, counter, neighbor))

    return RouteResult(
        status=RouteStatus.NO_ROUTE,
        algorithm="UCS",
        graph_type="weighted",
        path=[],
        total_cost=None,
        hop_count=None,
        expanded_nodes=expanded_nodes,
        expanded_count=len(expanded_nodes),
        explanation=f"No route found from '{start}' to '{goal}' in weighted campus graph.",
    )


def astar(
    graph: CampusGraph,
    start: str,
    goal: str,
    heuristic: Optional[Callable[[str, str], float]] = None,
) -> RouteResult:
    """Find an optimal weighted path between start and goal using A* search with an admissible heuristic."""
    if start not in graph.nodes:
        return RouteResult(
            status=RouteStatus.NO_ROUTE,
            algorithm="A*",
            graph_type="weighted",
            path=[],
            total_cost=None,
            hop_count=None,
            expanded_nodes=[],
            expanded_count=0,
            explanation=f"Start node '{start}' does not exist in graph.",
        )
    if goal not in graph.nodes:
        return RouteResult(
            status=RouteStatus.NO_ROUTE,
            algorithm="A*",
            graph_type="weighted",
            path=[],
            total_cost=None,
            hop_count=None,
            expanded_nodes=[],
            expanded_count=0,
            explanation=f"Destination node '{goal}' does not exist in graph.",
        )

    if start == goal:
        return RouteResult(
            status=RouteStatus.FOUND,
            algorithm="A*",
            graph_type="weighted",
            path=[start],
            total_cost=0.0,
            hop_count=0,
            expanded_nodes=[start],
            expanded_count=1,
            explanation="Start and destination are identical.",
        )

    h_func = heuristic if heuristic is not None else graph.heuristic

    counter = 0
    initial_h = h_func(start, goal)
    # Priority queue stores tuples: (f_score, counter, g_score, current_node)
    pq: List[tuple] = [(initial_h, counter, 0.0, start)]
    best_g: Dict[str, float] = {start: 0.0}
    parent: Dict[str, Optional[str]] = {start: None}
    closed_set = set()
    expanded_nodes: List[str] = []

    while pq:
        f_val, _, g_val, current = heapq.heappop(pq)

        if current in closed_set:
            continue
        closed_set.add(current)
        expanded_nodes.append(current)

        if current == goal:
            path = _reconstruct_path(parent, goal)
            hop_count = len(path) - 1
            return RouteResult(
                status=RouteStatus.FOUND,
                algorithm="A*",
                graph_type="weighted",
                path=path,
                total_cost=round(g_val, 2),
                hop_count=hop_count,
                expanded_nodes=expanded_nodes,
                expanded_count=len(expanded_nodes),
                explanation=(
                    f"A* found optimal weighted route with cost {round(g_val, 2)} ({hop_count} hops) "
                    f"expanding {len(expanded_nodes)} nodes using scaled Euclidean heuristic."
                ),
            )

        for neighbor, weight in sorted(graph.get_neighbors(current).items()):
            if neighbor in closed_set:
                continue

            tentative_g = g_val + weight
            if neighbor not in best_g or tentative_g < best_g[neighbor]:
                best_g[neighbor] = tentative_g
                parent[neighbor] = current
                h_val = h_func(neighbor, goal)
                f_score = tentative_g + h_val
                counter += 1
                heapq.heappush(pq, (f_score, counter, tentative_g, neighbor))

    return RouteResult(
        status=RouteStatus.NO_ROUTE,
        algorithm="A*",
        graph_type="weighted",
        path=[],
        total_cost=None,
        hop_count=None,
        expanded_nodes=expanded_nodes,
        expanded_count=len(expanded_nodes),
        explanation=f"No route found from '{start}' to '{goal}' using A* search.",
    )
