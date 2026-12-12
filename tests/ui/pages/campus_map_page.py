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

    # JS snippets — all campus-map interactions use execute_script to avoid
    # urllib3 socket timeouts caused by Three.js blocking the renderer thread on CI
    _ROUTE_METRICS_JS = (
        "return document.body.innerText.includes('Route Metrics') || "
        "document.body.innerText.includes('Hops:') || "
        "document.body.innerText.includes('Computed Path');"
    )
    _ROUTE_GONE_JS = (
        "return !document.body.innerText.includes('Route Metrics') && "
        "!document.body.innerText.includes('Hops:') && "
        "!document.body.innerText.includes('Computed Path');"
    )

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
        """Switch graph representation to weighted edge distances via JS click."""
        self._js_click_button_containing("Weighted Graph")

    def set_unweighted_mode(self) -> None:
        """Switch graph representation to unweighted minimum-hop topology via JS click."""
        self._js_click_button_containing("Unweighted Graph")
        # After switching mode, React re-fetches the graph — wait for it to settle
        time.sleep(1.5)

    def _js_click_button_containing(self, text: str) -> None:
        """Find a button by text content and click it via JS — immune to renderer-thread blocking."""
        js = f"""
        var buttons = Array.from(document.querySelectorAll('button'));
        var btn = buttons.find(b => b.innerText.includes('{text}'));
        if (btn) {{ btn.click(); return true; }}
        return false;
        """
        for _ in range(5):
            try:
                result = self.driver.execute_script(js)
                if result:
                    return
            except Exception:
                pass
            time.sleep(0.5)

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
            js = """
            var h2s = Array.from(document.querySelectorAll('h2'));
            var h2 = h2s.find(el => el.innerText.includes('Find Route'));
            if (h2) {
                var dock = h2.closest('div[style*=\"overflowY\"]');
                if (dock) { dock.scrollTop = dock.scrollHeight; return true; }
            }
            return false;
            """
            self.driver.execute_script(js)
            time.sleep(0.3)
        except Exception:
            pass

    def _js_click_submit(self) -> None:
        """Click the Find Route submit button via JS — bypasses renderer-thread blocking."""
        js = """
        var btn = document.querySelector('button[type=\"submit\"]');
        if (btn) { btn.click(); return true; }
        return false;
        """
        for _ in range(5):
            try:
                result = self.driver.execute_script(js)
                if result:
                    return
            except Exception:
                pass
            time.sleep(0.5)

    def _js_click_clear(self) -> None:
        """Click the Clear route button via JS — bypasses renderer-thread blocking."""
        js = """
        var btn = document.querySelector('button[title=\"Clear route\"]');
        if (btn) { btn.click(); return true; }
        return false;
        """
        for _ in range(5):
            try:
                result = self.driver.execute_script(js)
                if result:
                    return
            except Exception:
                pass
            time.sleep(0.5)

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
        """Scroll the dock, submit the route form via JS, and wait for results via JS polling."""
        self._scroll_dock_to_submit()
        self._js_click_submit()
        self._wait_for_route_metrics_js(timeout=25)

    def clear_route(self) -> None:
        """Click the clear route button via JS and wait for Route Metrics to disappear."""
        self._js_click_clear()
        self._wait_for_route_gone_js(timeout=8)

    def _wait_for_route_gone_js(self, timeout: int = 8) -> None:
        """Poll via JS until Route Metrics text is no longer in the DOM."""
        try:
            WebDriverWait(self.driver, timeout).until(
                lambda d: d.execute_script(self._ROUTE_GONE_JS),
                message="Route Metrics panel did not disappear after clear",
            )
        except Exception:
            pass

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
