"""Unit tests for campus graph pathfinding algorithms (BFS, UCS, A*).

Covers positive, negative, and boundary test cases including minimum-hop correctness,
cost-optimality, start-equals-goal edge cases, and heuristic admissibility.
"""

import pytest

from smart_campus.domain.enums import RouteStatus
from smart_campus.domain.models import RouteResult
from smart_campus.navigation.algorithms import astar, bfs, ucs
from smart_campus.navigation.service import SearchService


@pytest.mark.unit
class TestNavigationAlgorithmsUnit:
    """Test suite covering positive, negative, and boundary cases for graph search algorithms."""

    def test_bfs_unweighted_shortest_hops_positive(self, search_service: SearchService) -> None:
        """Verify that BFS finds the minimum-hop path on the unweighted campus graph."""
        result = search_service.find_route("Main_Gate", "AI_Lab", use_weighted=False)
        assert result.status == RouteStatus.FOUND
        assert result.hop_count == 3
        assert result.path[0] == "Main_Gate"
        assert result.path[-1] == "AI_Lab"

    def test_ucs_weighted_optimal_cost_positive(self, search_service: SearchService) -> None:
        """Verify that UCS finds the path with minimal cumulative edge cost."""
        result = ucs(search_service.weighted_graph, start="Main_Gate", goal="AI_Lab")
        assert result.status == RouteStatus.FOUND
        assert result.total_cost == 6.0
        assert result.path == ["Main_Gate", "Parking", "Science_Block", "AI_Lab"]

    def test_astar_matches_ucs_optimal_cost_positive(self, search_service: SearchService) -> None:
        """Verify that A* with scaled Euclidean heuristic produces the identical optimal cost as UCS."""
        res_ucs = ucs(search_service.weighted_graph, start="Main_Gate", goal="AI_Lab")
        res_astar = astar(search_service.weighted_graph, start="Main_Gate", goal="AI_Lab")
        assert res_astar.status == RouteStatus.FOUND
        assert res_astar.total_cost == res_ucs.total_cost
        assert res_astar.total_cost == 6.0

    def test_unknown_node_returns_no_route_negative(self, search_service: SearchService) -> None:
        """Verify that requesting an unknown node safely returns NO_ROUTE without an unhandled exception."""
        result = search_service.find_route("Main_Gate", "NonExistentBuilding", use_weighted=True)
        assert result.status == RouteStatus.NO_ROUTE
        assert result.path == []
        assert result.total_cost is None

    def test_start_equals_goal_returns_zero_cost_boundary(self, search_service: SearchService) -> None:
        """Verify boundary condition: when origin equals destination, cost is 0.0 and hops is 0."""
        result = search_service.find_route("Main_Gate", "Main_Gate", use_weighted=True)
        assert result.status == RouteStatus.FOUND
        assert result.total_cost == 0.0
        assert result.hop_count == 0
        assert result.path == ["Main_Gate"]

    def test_heuristic_admissibility_proof_boundary(self, search_service: SearchService) -> None:
        """Verify that scaled Euclidean distance never overestimates true shortest path cost (h(n) <= h*(n))."""
        graph = search_service.weighted_graph
        goal = "AI_Lab"
        for node_id in graph.nodes:
            h_val = graph.heuristic(node_id, goal)
            ucs_res = ucs(graph, start=node_id, goal=goal)
            if ucs_res.status == RouteStatus.FOUND and ucs_res.total_cost is not None:
                assert h_val <= ucs_res.total_cost + 1e-6
