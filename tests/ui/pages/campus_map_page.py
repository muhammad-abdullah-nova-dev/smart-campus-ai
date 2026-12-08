"""Page Object Model for the Campus Graph & Navigation Engine view (/campus-map).

Provides locators and interactions for weighted/unweighted topology switching,
origin/destination endpoint selection, algorithm execution (A*, BFS, UCS),
and path inspection on the interactive SVG canvas.
"""

import time
from typing import Tuple
from selenium.webdriver.common.by import By

from tests.ui.pages.base_page import BasePage


class CampusMapPage(BasePage):
    """Page Object representing the interactive Campus Map pathfinding view."""

    # Campus map already has natural rendering delays — use the lighter graph pace
    _use_graph_pace: bool = True

    # Locators
    PAGE_HEADING: Tuple[By, str] = (By.TAG_NAME, "h1")
    WEIGHTED_MODE_BTN: Tuple[By, str] = (By.XPATH, "//button[contains(., 'Weighted Graph')]")
    UNWEIGHTED_MODE_BTN: Tuple[By, str] = (By.XPATH, "//button[contains(., 'Unweighted Graph')]")
    MODE_2D_BTN: Tuple[By, str] = (By.XPATH, "//button[contains(., '2D Tactical Schematic')]")

    ORIGIN_SELECT: Tuple[By, str] = (By.XPATH, "//label[contains(., 'Origin')]/following-sibling::select")
    DESTINATION_SELECT: Tuple[By, str] = (By.XPATH, "//label[contains(., 'Destination')]/following-sibling::select")
    ALGORITHM_SELECT: Tuple[By, str] = (By.XPATH, "//label[contains(., 'Search Algorithm')]/following-sibling::select")
    FIND_ROUTE_BTN: Tuple[By, str] = (By.CSS_SELECTOR, "button[type='submit']")
    CLEAR_ROUTE_BTN: Tuple[By, str] = (By.CSS_SELECTOR, "button[title='Clear route']")

    ROUTE_METRICS_HEADER: Tuple[By, str] = (By.XPATH, "//span[contains(., 'Route Metrics')]")
    HOPS_VALUE: Tuple[By, str] = (By.XPATH, "//div[span[contains(text(), 'Hops:')]]/strong")
    TOTAL_COST_VALUE: Tuple[By, str] = (By.XPATH, "//div[span[contains(text(), 'Total Cost:')]]/strong")
    PATH_STRING: Tuple[By, str] = (By.XPATH, "//div[div[contains(text(), 'Computed Path:')]]/div[contains(@class, 'font-mono')]")
    SVG_CANVAS: Tuple[By, str] = (By.CSS_SELECTOR, "svg.campus-canvas")

    # The floating dock is a scroll container — target it to scroll the submit button into view
    DOCK_CONTAINER: Tuple[By, str] = (By.XPATH, "//h2[contains(., 'Find Route')]/ancestor::div[@style and contains(@style,'overflowY')]")

    def open(self) -> "CampusMapPage":
        """Navigate to the campus map page and immediately switch to 2D mode to avoid WebGL thread blocking."""
        self.navigate("/campus-map")
        # Wait for the page heading to confirm load
        self.find_visible(self.PAGE_HEADING, timeout=15)
        # Switch to 2D SVG mode — this stops the WebGL engine and keeps the main thread free
        self.click(self.MODE_2D_BTN)
        time.sleep(0.5)
        return self

    def set_weighted_mode(self) -> None:
        """Switch graph representation to weighted edge distances."""
        self.click(self.WEIGHTED_MODE_BTN)

    def set_unweighted_mode(self) -> None:
        """Switch graph representation to unweighted minimum-hop topology."""
        self.click(self.UNWEIGHTED_MODE_BTN)

    def set_endpoints(self, origin: str, destination: str) -> None:
        """Select origin and destination campus buildings."""
        self.select_by_value(self.ORIGIN_SELECT, origin)
        self.select_by_value(self.DESTINATION_SELECT, destination)

    def set_algorithm(self, algorithm: str) -> None:
        """Select search algorithm (A*, UCS, or BFS) from dropdown."""
        self.select_by_value(self.ALGORITHM_SELECT, algorithm)

    def _scroll_dock_to_submit(self) -> None:
        """Scroll inside the floating dock container so the submit button is fully visible."""
        try:
            dock = self.find(self.DOCK_CONTAINER, timeout=5)
            self.driver.execute_script("arguments[0].scrollTop = arguments[0].scrollHeight;", dock)
            time.sleep(0.3)
        except Exception:
            pass  # If the dock can't be found, proceed — the base click handles the fallback

    def calculate_route(self) -> None:
        """Scroll the dock, click Find Route, and await pathfinding resolution."""
        self._scroll_dock_to_submit()
        self.click(self.FIND_ROUTE_BTN)
        self.find_visible(self.ROUTE_METRICS_HEADER, timeout=12)

    def is_route_computed(self) -> bool:
        """Verify whether route metrics panel is displayed with results."""
        return self.is_displayed(self.ROUTE_METRICS_HEADER)

    def get_route_hops(self) -> str:
        """Return computed hop count string."""
        return self.get_text(self.HOPS_VALUE)

    def get_route_cost(self) -> str:
        """Return computed cumulative cost string."""
        return self.get_text(self.TOTAL_COST_VALUE)

    def get_path_sequence(self) -> str:
        """Return the sequence of visited node IDs in computed path."""
        return self.get_text(self.PATH_STRING)

    def is_svg_canvas_displayed(self) -> bool:
        """Verify that the interactive SVG canvas is visible after switching to 2D mode."""
        try:
            el = self.find(self.SVG_CANVAS, timeout=8)
            return el is not None
        except Exception:
            return False

