"""Selenium UI test suite for the Campus Map and Search Navigation engine.

Covers interactive graph visualization, endpoint selection, A* pathfinding,
unweighted BFS switching, and route reset actions.
"""

import pytest
from selenium import webdriver

from tests.ui.pages.campus_map_page import CampusMapPage


@pytest.mark.ui
class TestCampusMapFlow:
    """UI test cases for the interactive campus graph navigation view."""

    def test_campus_map_rendering_and_svg_canvas(self, driver: webdriver.Chrome, base_url: str) -> None:
        """Verify that the campus map view renders with page title and interactive SVG topology."""
        campus_map = CampusMapPage(driver, base_url).open()
        assert "Campus Graph & Navigation Engine" in campus_map.get_text(campus_map.PAGE_HEADING)
        assert campus_map.is_svg_canvas_displayed() is True

    def test_campus_map_astar_route_calculation(self, driver: webdriver.Chrome, base_url: str) -> None:
        """Verify calculating an optimal route from Main_Gate to AI_Lab using A* search."""
        campus_map = CampusMapPage(driver, base_url).open()
        campus_map.set_weighted_mode()
        campus_map.set_endpoints("Main_Gate", "AI_Lab")
        campus_map.set_algorithm("A*")
        campus_map.calculate_route()

        assert campus_map.is_route_computed() is True
        assert campus_map.get_route_hops() == "3"
        assert "6" in campus_map.get_route_cost()
        path = campus_map.get_path_sequence()
        assert "Main_Gate" in path and "AI_Lab" in path

    def test_campus_map_unweighted_bfs_calculation(self, driver: webdriver.Chrome, base_url: str) -> None:
        """Verify calculating a minimum-hop route using Breadth-First Search on unweighted topology."""
        campus_map = CampusMapPage(driver, base_url).open()
        campus_map.set_unweighted_mode()
        campus_map.set_endpoints("Main_Gate", "Library")
        campus_map.calculate_route()

        assert campus_map.is_route_computed() is True
        hops = int(campus_map.get_route_hops())
        assert hops >= 1
        assert "Main_Gate" in campus_map.get_path_sequence()

    def test_campus_map_clear_route_action(self, driver: webdriver.Chrome, base_url: str) -> None:
        """Verify that clicking the reset/clear button hides the route metrics panel."""
        campus_map = CampusMapPage(driver, base_url).open()
        campus_map.set_endpoints("Main_Gate", "AI_Lab")
        campus_map.calculate_route()
        assert campus_map.is_route_computed() is True

        campus_map.click(campus_map.CLEAR_ROUTE_BTN)
        assert campus_map.is_displayed(campus_map.ROUTE_METRICS_HEADER, timeout=2) is False

