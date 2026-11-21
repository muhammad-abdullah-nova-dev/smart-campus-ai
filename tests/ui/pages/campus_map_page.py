"""Page Object Model for the Campus Graph & Navigation Engine view (/campus-map).

Provides locators and interactions for weighted/unweighted topology switching,
origin/destination endpoint selection, algorithm execution (A*, BFS, UCS),
and path inspection on the interactive SVG canvas.
"""

from typing import Tuple
from selenium.webdriver.common.by import By

from tests.ui.pages.base_page import BasePage


class CampusMapPage(BasePage):
    """Page Object representing the interactive Campus Map pathfinding view."""

    # Locators
    PAGE_HEADING: Tuple[By, str] = (By.TAG_NAME, "h1")
    WEIGHTED_MODE_BTN: Tuple[By, str] = (By.XPATH, "//button[contains(., 'Weighted Graph')]")
    UNWEIGHTED_MODE_BTN: Tuple[By, str] = (By.XPATH, "//button[contains(., 'Unweighted Graph')]")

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

    def open(self) -> "CampusMapPage":
        """Navigate directly to the campus map routing view."""
        self.navigate("/campus-map")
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

    def calculate_route(self) -> None:
        """Click Find Route button and await pathfinding resolution."""
        self.click(self.FIND_ROUTE_BTN)
        self.find_visible(self.ROUTE_METRICS_HEADER, timeout=8)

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
        """Verify that the interactive SVG canvas is visible."""
        try:
            el = self.find(self.SVG_CANVAS, timeout=6)
            return el is not None
        except Exception:
            return False

