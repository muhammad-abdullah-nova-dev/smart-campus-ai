"""High-level search and navigation service orchestrating campus pathfinding.

Coordinates graph selection (unweighted vs weighted), algorithm dispatch
(BFS, UCS, A*), and comparative route evaluations.
"""

from typing import Any, Dict, Optional, Set
from smart_campus.domain.models import RouteResult
from smart_campus.navigation.algorithms import astar, bfs, ucs
from smart_campus.navigation.graph import CampusGraph


class SearchService:
    """Manages campus graph routing, algorithm selection, and comparative search."""

    def __init__(
        self,
        weighted_graph_data: Optional[Dict[str, Any]] = None,
        unweighted_graph_data: Optional[Dict[str, Any]] = None,
    ) -> None:
        """Initialize the SearchService with graph configurations."""
        self.weighted_graph: Optional[CampusGraph] = None
        self.unweighted_graph: Optional[CampusGraph] = None

        if weighted_graph_data:
            self.weighted_graph = CampusGraph.from_dict(weighted_graph_data)
        if unweighted_graph_data:
            self.unweighted_graph = CampusGraph.from_dict(unweighted_graph_data)

    def set_graphs(self, weighted: CampusGraph, unweighted: CampusGraph) -> None:
        """Set or update the active weighted and unweighted campus graph instances."""
        self.weighted_graph = weighted
        self.unweighted_graph = unweighted

    def get_campus_node_ids(self) -> Set[str]:
        """Return the union set of valid campus node IDs across all active graphs."""
        nodes: Set[str] = set()
        if self.weighted_graph:
            nodes.update(self.weighted_graph.nodes.keys())
        if self.unweighted_graph:
            nodes.update(self.unweighted_graph.nodes.keys())
        return nodes

    def find_route(
        self,
        origin: str,
        destination: str,
        use_weighted: bool = True,
        preferred_algorithm: Optional[str] = None,
    ) -> RouteResult:
        """Find an optimal route between origin and destination based on graph mode and algorithm policy."""
        # 1. Unweighted graph routing policy: BFS is required
        if not use_weighted:
            if not self.unweighted_graph:
                raise RuntimeError("Unweighted campus graph is not configured.")
            return bfs(self.unweighted_graph, origin, destination)

        # 2. Weighted graph routing policy
        if not self.weighted_graph:
            raise RuntimeError("Weighted campus graph is not configured.")

        # Explicit algorithm overrides
        if preferred_algorithm == "UCS":
            return ucs(self.weighted_graph, origin, destination)
        if preferred_algorithm == "BFS":
            # Running BFS on weighted graph topology (treat edges as unit hop)
            return bfs(self.weighted_graph, origin, destination)

        # Default policy: A* with admissible heuristic, falling back to UCS
        heuristic_enabled = self.weighted_graph.heuristic_config.get("enabled", True)
        if heuristic_enabled:
            try:
                return astar(self.weighted_graph, origin, destination)
            except Exception:
                # Safe fallback to UCS if heuristic encounters an unexpected issue
                res = ucs(self.weighted_graph, origin, destination)
                res.explanation = f"Fell back to UCS because A* heuristic was unavailable. {res.explanation}"
                return res
        else:
            res = ucs(self.weighted_graph, origin, destination)
            res.explanation = f"UCS used (heuristic disabled in config). {res.explanation}"
            return res

    def compare_algorithms(self, origin: str, destination: str) -> Dict[str, RouteResult]:
        """Execute BFS, UCS, and A* for the same endpoints to support algorithmic comparison."""
        results: Dict[str, RouteResult] = {}
        if self.unweighted_graph:
            results["BFS (unweighted)"] = bfs(self.unweighted_graph, origin, destination)
        if self.weighted_graph:
            results["UCS (weighted)"] = ucs(self.weighted_graph, origin, destination)
            results["A* (weighted)"] = astar(self.weighted_graph, origin, destination)
        return results
