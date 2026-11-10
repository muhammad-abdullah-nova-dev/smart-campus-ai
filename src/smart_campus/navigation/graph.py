"""Campus graph representations for unweighted and weighted pathfinding.

Maintains topology, coordinates, adjacency lists, and computes the scaling factor
for admissible Euclidean distance heuristics used in A* search.
"""

import math
from dataclasses import dataclass, field
from typing import Any, Dict, List, Optional, Set, Tuple
from smart_campus.domain.errors import ConfigurationError


@dataclass
class CampusNode:
    """Represents a physical location or landmark on campus."""

    id: str
    name: str
    x: Optional[float] = None
    y: Optional[float] = None


@dataclass
class CampusEdge:
    """Represents a walkable connection or pathway between two campus locations."""

    source: str
    target: str
    weight: float = 1.0


class CampusGraph:
    """Graph structure supporting adjacency queries, validation, and heuristic scaling."""

    def __init__(
        self,
        graph_id: str,
        display_name: str,
        is_weighted: bool = False,
        directed: bool = False,
        heuristic_config: Optional[Dict[str, Any]] = None,
    ) -> None:
        """Initialize an empty campus graph."""
        self.graph_id = graph_id
        self.display_name = display_name
        self.is_weighted = is_weighted
        self.directed = directed
        self.heuristic_config = heuristic_config or {"enabled": True}

        self.nodes: Dict[str, CampusNode] = {}
        self.adjacency: Dict[str, Dict[str, float]] = {}
        self.scale_factor: float = 1.0

    @classmethod
    def from_dict(cls, data: Dict[str, Any]) -> "CampusGraph":
        """Instantiate and populate a CampusGraph from a parsed JSON dictionary."""
        graph_id = data.get("graph_id", "campus-graph")
        display_name = data.get("display_name", graph_id)
        is_weighted = data.get("graph_type", "unweighted").lower() == "weighted"
        directed = bool(data.get("directed", False))
        heuristic_cfg = data.get("heuristic", {"enabled": True})

        graph = cls(
            graph_id=graph_id,
            display_name=display_name,
            is_weighted=is_weighted,
            directed=directed,
            heuristic_config=heuristic_cfg,
        )

        for n in data.get("nodes", []):
            node_id = str(n["id"])
            graph.add_node(
                CampusNode(
                    id=node_id,
                    name=str(n.get("name", node_id)),
                    x=float(n["x"]) if "x" in n else None,
                    y=float(n["y"]) if "y" in n else None,
                )
            )

        for e in data.get("edges", []):
            src = str(e["source"])
            tgt = str(e["target"])
            w = float(e.get("weight", 1.0)) if is_weighted else 1.0
            graph.add_edge(src, tgt, weight=w)

        graph.compute_heuristic_scale_factor()
        return graph

    def add_node(self, node: CampusNode) -> None:
        """Add a campus node to the graph and initialize its adjacency table."""
        self.nodes[node.id] = node
        if node.id not in self.adjacency:
            self.adjacency[node.id] = {}

    def add_edge(self, source: str, target: str, weight: float = 1.0) -> None:
        """Add an edge between source and target nodes with specified non-negative weight."""
        if source not in self.nodes:
            raise ConfigurationError(f"Node '{source}' not registered in graph.")
        if target not in self.nodes:
            raise ConfigurationError(f"Node '{target}' not registered in graph.")
        if weight < 0:
            raise ConfigurationError(f"Negative weight {weight} not allowed on edge {source}-{target}.")

        self.adjacency[source][target] = weight
        if not self.directed:
            self.adjacency[target][source] = weight

    def get_neighbors(self, node_id: str) -> Dict[str, float]:
        """Return a mapping of neighbor node IDs to edge weights for a given node."""
        return self.adjacency.get(node_id, {})

    def compute_heuristic_scale_factor(self) -> float:
        """Compute minimum edge_weight / geometric_length ratio to guarantee A* admissibility."""
        min_ratio = float("inf")

        for u, neighbors in self.adjacency.items():
            node_u = self.nodes.get(u)
            if not node_u or node_u.x is None or node_u.y is None:
                continue

            for v, weight in neighbors.items():
                node_v = self.nodes.get(v)
                if not node_v or node_v.x is None or node_v.y is None:
                    continue

                dx = node_u.x - node_v.x
                dy = node_u.y - node_v.y
                geom_dist = math.sqrt(dx * dx + dy * dy)
                if geom_dist > 1e-6:
                    ratio = weight / geom_dist
                    if ratio < min_ratio:
                        min_ratio = ratio

        if min_ratio == float("inf") or min_ratio <= 0:
            self.scale_factor = 1.0
        else:
            self.scale_factor = min_ratio
        return self.scale_factor

    def heuristic(self, node_id: str, goal_id: str) -> float:
        """Compute an admissible scaled Euclidean distance heuristic from node_id to goal_id."""
        if not self.heuristic_config.get("enabled", True):
            return 0.0

        n1 = self.nodes.get(node_id)
        n2 = self.nodes.get(goal_id)

        if not n1 or not n2 or n1.x is None or n1.y is None or n2.x is None or n2.y is None:
            return 0.0

        dx = n1.x - n2.x
        dy = n1.y - n2.y
        geom_dist = math.sqrt(dx * dx + dy * dy)
        return float(self.scale_factor * geom_dist)
