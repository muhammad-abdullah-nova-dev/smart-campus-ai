"""Base Page class for Page Object Model (POM) pattern in Selenium WebDriver.

Encapsulates explicit waits, robust element finding, text entry, clicks,
and viewport screenshot capture for maintainable UI test automation.

Speed control
─────────────
The PACE environment variable (float, seconds) governs the pause injected
between every visible action so a human observer can follow along:

  PACE=0        headless / CI — no extra delays   (default when unset)
  PACE=0.4      fast demo — just visible
  PACE=0.8      comfortable watching speed        (default when HEADED=1)
  PACE=1.5      slow and deliberate

Campus-map tests are already slow due to WebGL / SVG rendering so they use
PACE_GRAPH (defaults to half of PACE) to avoid unnecessary extra waiting.
"""

import os
from pathlib import Path
import time
from typing import Any, List, Optional, Tuple

from selenium import webdriver
from selenium.common.exceptions import (
    ElementClickInterceptedException,
    StaleElementReferenceException,
    TimeoutException,
    NoSuchElementException,
)
from selenium.webdriver.common.by import By
from selenium.webdriver.remote.webelement import WebElement
from selenium.webdriver.support import expected_conditions as EC
from selenium.webdriver.support.ui import Select, WebDriverWait

DEFAULT_TIMEOUT = 10
SCREENSHOT_DIR = (
    Path(__file__).resolve().parent.parent.parent.parent
    / "report"
    / "screenshots"
    / "test_failures"
)

# ---------------------------------------------------------------------------
# Pace helpers — read once at import time so every page object shares them
# ---------------------------------------------------------------------------
def _read_pace() -> float:
    """Read PACE env-var (seconds). Default to 0.8 when HEADED=1, else 0."""
    raw = os.environ.get("PACE", "").strip()
    if raw:
        try:
            return float(raw)
        except ValueError:
            pass
    # If running headed and no explicit PACE, use a comfortable watching speed
    if os.environ.get("HEADED", "").lower() in ("1", "true", "yes"):
        return 0.8
    return 0.0


def _read_graph_pace(default_pace: float) -> float:
    """Read PACE_GRAPH env-var. Defaults to half the standard pace."""
    raw = os.environ.get("PACE_GRAPH", "").strip()
    if raw:
        try:
            return float(raw)
        except ValueError:
            pass
    return max(0.0, default_pace * 0.5)


PACE: float = _read_pace()
PACE_GRAPH: float = _read_graph_pace(PACE)


class BasePage:
    """Foundational Page Object class with explicit waits and safe browser interactions."""

    # Sub-classes that want the lighter graph pace set this to True
    _use_graph_pace: bool = False

    def __init__(
        self,
        driver: webdriver.Chrome,
        base_url: str = "http://localhost:3001",
    ) -> None:
        """Initialize BasePage with webdriver instance and target application base URL."""
        self.driver = driver
        self.base_url = base_url.rstrip("/")

    # ------------------------------------------------------------------
    # Pace control
    # ------------------------------------------------------------------
    def _pause(self, extra: float = 0.0) -> None:
        """Sleep for the configured pace plus any extra seconds."""
        pace = PACE_GRAPH if self._use_graph_pace else PACE
        total = pace + extra
        if total > 0:
            time.sleep(total)

    # ------------------------------------------------------------------
    # Navigation
    # ------------------------------------------------------------------
    def navigate(self, path: str = "") -> None:
        """Navigate browser to the specified path appended to base URL."""
        target_url = f"{self.base_url}/{path.lstrip('/')}"
        self.driver.get(target_url)
        self._pause(0.3)   # small extra after every page load

    # ------------------------------------------------------------------
    # Element finders
    # ------------------------------------------------------------------
    def find(
        self,
        locator: Tuple[By, str],
        timeout: int = DEFAULT_TIMEOUT,
    ) -> WebElement:
        """Wait explicitly until element is present in DOM and return it."""
        by, query = locator
        return WebDriverWait(self.driver, timeout).until(
            EC.presence_of_element_located((by, query)),
            message=f"Element not present within {timeout}s: {locator}",
        )

    def find_visible(
        self,
        locator: Tuple[By, str],
        timeout: int = DEFAULT_TIMEOUT,
    ) -> WebElement:
        """Wait explicitly until element is visible on screen and return it."""
        by, query = locator
        return WebDriverWait(self.driver, timeout).until(
            EC.visibility_of_element_located((by, query)),
            message=f"Element not visible within {timeout}s: {locator}",
        )

    def find_all(
        self,
        locator: Tuple[By, str],
        timeout: int = DEFAULT_TIMEOUT,
    ) -> List[WebElement]:
        """Wait until at least one matching element is present and return all matching elements."""
        by, query = locator
        try:
            return WebDriverWait(self.driver, timeout).until(
                EC.presence_of_all_elements_located((by, query)),
                message=f"No elements found within {timeout}s: {locator}",
            )
        except TimeoutException:
            return []

    # ------------------------------------------------------------------
    # Interactions
    # ------------------------------------------------------------------
    def click(
        self,
        locator: Tuple[By, str],
        timeout: int = DEFAULT_TIMEOUT,
    ) -> None:
        """Wait until element is clickable, scroll it clear of sticky overlays, and click robustly.

        Retries up to 3 times on StaleElementReferenceException (React re-renders
        replace DOM nodes between find and click on slower CI runners).
        """
        by, query = locator
        for attempt in range(3):
            try:
                element = WebDriverWait(self.driver, timeout).until(
                    EC.element_to_be_clickable((by, query)),
                    message=f"Element not clickable within {timeout}s: {locator}",
                )
                # Scroll element clear of fixed overlays (e.g. sticky top-bar)
                try:
                    self.driver.execute_script(
                        "arguments[0].scrollIntoView({block: 'center'});", element
                    )
                except Exception:
                    pass
                try:
                    element.click()
                    self._pause()
                    return
                except ElementClickInterceptedException:
                    self.driver.execute_script("arguments[0].click();", element)
                    self._pause()
                    return
            except StaleElementReferenceException:
                if attempt == 2:
                    raise
                time.sleep(0.5)  # brief wait for React re-render to settle

    def type(
        self,
        locator: Tuple[By, str],
        text: str,
        clear: bool = True,
        timeout: int = DEFAULT_TIMEOUT,
    ) -> None:
        """Wait for element to be visible, optionally clear existing content, and type text."""
        element = self.find_visible(locator, timeout)
        if clear:
            element.clear()
        element.send_keys(text)
        self._pause()

    def get_text(
        self,
        locator: Tuple[By, str],
        timeout: int = DEFAULT_TIMEOUT,
    ) -> str:
        """Wait for element presence and return stripped visible text."""
        element = self.find(locator, timeout)
        return element.text.strip()

    def is_displayed(
        self,
        locator: Tuple[By, str],
        timeout: int = 4,
    ) -> bool:
        """Check whether element is visible within a short timeout without throwing."""
        try:
            by, query = locator
            return WebDriverWait(self.driver, timeout).until(
                EC.visibility_of_element_located((by, query))
            ).is_displayed()
        except TimeoutException:
            return False

    def select_by_value(
        self,
        locator: Tuple[By, str],
        value: str,
        timeout: int = DEFAULT_TIMEOUT,
    ) -> None:
        """Select an option from HTML <select> dropdown by its value attribute."""
        select_element = self.find_visible(locator, timeout)

        def option_is_present(driver: Any) -> Any:
            """Return the matching <option> element once populated in the select dropdown."""
            opts = select_element.find_elements(
                By.CSS_SELECTOR, f"option[value='{value}']"
            )
            return opts[0] if opts else False

        WebDriverWait(self.driver, timeout).until(
            option_is_present,
            message=f"Option value='{value}' not populated within {timeout}s in {locator}",
        )
        Select(select_element).select_by_value(value)
        self._pause()

    def select_by_visible_text(
        self,
        locator: Tuple[By, str],
        text: str,
        timeout: int = DEFAULT_TIMEOUT,
    ) -> None:
        """Select an option from HTML <select> dropdown by its visible text label."""
        element = self.find_visible(locator, timeout)
        Select(element).select_by_visible_text(text)
        self._pause()

    def wait_for_url_contains(
        self,
        segment: str,
        timeout: int = DEFAULT_TIMEOUT,
    ) -> bool:
        """Wait until current browser URL contains the expected substring."""
        return WebDriverWait(self.driver, timeout).until(
            EC.url_contains(segment),
            message=(
                f"URL did not contain '{segment}' within {timeout}s "
                f"(Current: {self.driver.current_url})"
            ),
        )

    def take_screenshot(self, name: str) -> Path:
        """Capture viewport screenshot for debugging or failure reporting."""
        SCREENSHOT_DIR.mkdir(parents=True, exist_ok=True)
        timestamp = time.strftime("%Y%m%d_%H%M%S")
        filepath = SCREENSHOT_DIR / f"{name}_{timestamp}.png"
        self.driver.save_screenshot(str(filepath))
        return filepath
