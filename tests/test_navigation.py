"""Unit tests for the Search and Navigation module.

Tests Breadth-First Search (BFS) for shortest hops, Uniform Cost Search (UCS)
for minimum cost, A* optimality with admissible heuristic lower bounds, and fallback behavior.
"""

import pytest
from smart_campus.domain.enums import RouteStatus
from smart_campus.domain.models import RouteResult
from smart_campus.navigation.algorithms import astar, bfs, ucs
from smart_campus.navigation.graph import CampusGraph, CampusNode
from smart_campus.navigation.service import SearchService


@pytest.fixture
def toy_hop_vs_cost_graph() -> CampusGraph:
    """Fixture providing a graph where shortest hops has higher cost than longer hops."""
    # Topology:
    # A -> D (cost 10, hops 1)
    # A -> B -> C -> D (costs 1, 1, 1; total cost 3, hops 3)
    graph = CampusGraph(
        graph_id="toy-graph",
        display_name="Toy Graph",
        is_weighted=True,
        directed=False,
    )
    graph.add_node(CampusNode(id="A", name="Node A", x=0, y=0))
    graph.add_node(CampusNode(id="B", name="Node B", x=1, y=0))
    graph.add_node(CampusNode(id="C", name="Node C", x=2, y=0))
    graph.add_node(CampusNode(id="D", name="Node D", x=3, y=0))

    graph.add_edge("A", "D", weight=10.0)
    graph.add_edge("A", "B", weight=1.0)
    graph.add_edge("B", "C", weight=1.0)
    graph.add_edge("C", "D", weight=1.0)
    graph.compute_heuristic_scale_factor()
    return graph


def test_bfs_finds_minimum_hops(toy_hop_vs_cost_graph: CampusGraph) -> None:
    """Test that BFS finds the 1-hop path A -> D regardless of edge weights."""
    res = bfs(toy_hop_vs_cost_graph, start="A", goal="D")
    assert isinstance(res, RouteResult)
    assert res.status == RouteStatus.FOUND
    assert res.path == ["A", "D"]
    assert res.hop_count == 1


def test_ucs_finds_minimum_cost_path(toy_hop_vs_cost_graph: CampusGraph) -> None:
    """Test that UCS finds the 3-hop path A -> B -> C -> D with minimum total cost 3.0."""
    res = ucs(toy_hop_vs_cost_graph, start="A", goal="D")
    assert res.status == RouteStatus.FOUND
    assert res.path == ["A", "B", "C", "D"]
    assert res.total_cost == 3.0
    assert res.hop_count == 3


def test_astar_matches_ucs_optimal_cost(toy_hop_vs_cost_graph: CampusGraph) -> None:
    """Test that A* matches the optimal path cost found by UCS using an admissible heuristic."""
    res_ucs = ucs(toy_hop_vs_cost_graph, start="A", goal="D")
    res_astar = astar(toy_hop_vs_cost_graph, start="A", goal="D")

    assert res_astar.status == RouteStatus.FOUND
    assert res_astar.total_cost == res_ucs.total_cost
    assert res_astar.path == res_ucs.path


def test_campus_graph_main_gate_to_ai_lab(search_service: SearchService) -> None:
    """Test routing on the transcribed campus graph from Main_Gate to AI_Lab."""
    # BFS on unweighted graph
    res_bfs = search_service.find_route("Main_Gate", "AI_Lab", use_weighted=False)
    assert res_bfs.status == RouteStatus.FOUND
    assert res_bfs.path[0] == "Main_Gate"
    assert res_bfs.path[-1] == "AI_Lab"
    assert res_bfs.hop_count > 0

    # A* on weighted graph
    res_astar = search_service.find_route("Main_Gate", "AI_Lab", use_weighted=True)
    assert res_astar.status == RouteStatus.FOUND
    assert res_astar.total_cost > 0
    assert res_astar.path[0] == "Main_Gate"
    assert res_astar.path[-1] == "AI_Lab"


def test_start_equals_goal_returns_zero_cost(search_service: SearchService) -> None:
    """Test that navigation when start equals goal returns path of length 1 and 0 cost."""
    res = search_service.find_route("Library", "Library", use_weighted=True)
    assert res.status == RouteStatus.FOUND
    assert res.path == ["Library"]
    assert res.total_cost == 0.0
    assert res.hop_count == 0


def test_unknown_node_returns_no_route(search_service: SearchService) -> None:
    """Test that querying an unknown node produces a structured NO_ROUTE outcome."""
    res = search_service.find_route("Main_Gate", "UNKNOWN_GALAXY", use_weighted=True)
    assert res.status == RouteStatus.NO_ROUTE
    assert res.path == []
    assert "not exist" in res.explanation.lower()
