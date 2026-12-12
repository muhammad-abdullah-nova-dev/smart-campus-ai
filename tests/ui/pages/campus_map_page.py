"""Page Object Model for the Campus Graph & Navigation Engine view (/campus-map).

Provides locators and interactions for weighted/unweighted topology switching,
origin/destination endpoint selection, algorithm execution (A*, BFS, UCS),
and path inspection on the interactive SVG canvas.

CI notes
────────
ChromeDriver runs with --disable-webgl so Three.js never initializes.
Route-metrics detection uses JS polling (document.querySelector) instead
of Selenium find_visible to avoid urllib3 socket timeouts on slow runners.
"""

import time
from typing import Tuple
from selenium.webdriver.common.by import By
from selenium.webdriver.support.ui import WebDriverWait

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

    # Floating dock scroll container
    DOCK_CONTAINER: Tuple[By, str] = (By.XPATH, "//h2[contains(., 'Find Route')]/ancestor::div[@style and contains(@style,'overflowY')]")

    # JS snippet used for polling — avoids ChromeDriver socket timeout on slow CI runners
    _ROUTE_METRICS_JS = "return document.body.innerText.includes('Route Metrics');"

    def open(self) -> "CampusMapPage":
        """Navigate to campus map, wait for page via JS, switch to 2D SVG mode."""
        self.navigate("/campus-map")
        # JS poll for heading — avoids find_visible blocking during Three.js WebGL init on CI
        self._wait_for_heading_js(timeout=30)
        # Give React + Three.js a moment to settle before clicking 2D
        time.sleep(2.0)
        self.click(self.MODE_2D_BTN)
        # Wait until the SVG canvas appears confirming 2D mode is active
        self._wait_for_2d_canvas(timeout=15)
        return self

    def _wait_for_heading_js(self, timeout: int = 30) -> None:
        """Poll via JS until the campus map h1 heading is present and non-empty."""
        js = "return document.querySelector('h1') !== null && document.querySelector('h1').innerText.length > 0;"
        try:
            WebDriverWait(self.driver, timeout).until(
                lambda d: d.execute_script(js),
                message="Campus map h1 heading did not appear within timeout",
            )
        except Exception:
            pass  # proceed — subsequent interactions will fail with clearer messages

    def _wait_for_2d_canvas(self, timeout: int = 10) -> None:
        """Poll via JS until the SVG canvas element is present in the DOM."""
        js = "return document.querySelector('svg.campus-canvas') !== null;"
        try:
            WebDriverWait(self.driver, timeout).until(
                lambda d: d.execute_script(js),
                message="SVG canvas did not appear after switching to 2D mode",
            )
        except Exception:
            pass  # SVG canvas optional — proceed even if selector mismatch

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
        """Scroll inside the floating dock container so the submit button is visible."""
        try:
            dock = self.find(self.DOCK_CONTAINER, timeout=5)
            self.driver.execute_script(
                "arguments[0].scrollTop = arguments[0].scrollHeight;", dock
            )
            time.sleep(0.3)
        except Exception:
            pass

    def _wait_for_route_metrics_js(self, timeout: int = 20) -> bool:
        """Poll document.body.innerText via JS to detect Route Metrics without blocking the socket."""
        try:
            WebDriverWait(self.driver, timeout).until(
                lambda d: d.execute_script(self._ROUTE_METRICS_JS),
                message="Route Metrics panel did not appear within timeout",
            )
            return True
        except Exception:
            return False

    def calculate_route(self) -> None:
        """Scroll the dock, submit the route form, and wait for results via JS polling."""
        self._scroll_dock_to_submit()
        self.click(self.FIND_ROUTE_BTN)
        self._wait_for_route_metrics_js(timeout=20)

    def is_route_computed(self) -> bool:
        """Check whether Route Metrics text is present using JS (CI-safe)."""
        try:
            return bool(self.driver.execute_script(self._ROUTE_METRICS_JS))
        except Exception:
            return False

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
        """Verify that the SVG canvas is present in the DOM (CI-safe JS check)."""
        try:
            js = "return document.querySelector('svg.campus-canvas') !== null;"
            return bool(self.driver.execute_script(js))
        except Exception:
            return False
