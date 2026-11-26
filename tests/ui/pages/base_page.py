"""Base Page class for Page Object Model (POM) pattern in Selenium WebDriver.

Encapsulates explicit waits, robust element finding, text entry, clicks,
and viewport screenshot capture for maintainable UI test automation.
"""

from pathlib import Path
import time
from typing import Any, List, Optional, Tuple

from selenium import webdriver
from selenium.common.exceptions import TimeoutException, NoSuchElementException
from selenium.webdriver.common.by import By
from selenium.webdriver.remote.webelement import WebElement
from selenium.webdriver.support import expected_conditions as EC
from selenium.webdriver.support.ui import Select, WebDriverWait

DEFAULT_TIMEOUT = 10
SCREENSHOT_DIR = Path(__file__).resolve().parent.parent.parent.parent / "report" / "screenshots" / "test_failures"


class BasePage:
    """Foundational Page Object class with explicit waits and safe browser interactions."""

    def __init__(self, driver: webdriver.Chrome, base_url: str = "http://localhost:3001") -> None:
        """Initialize BasePage with webdriver instance and target application base URL."""
        self.driver = driver
        self.base_url = base_url.rstrip("/")

    def navigate(self, path: str = "") -> None:
        """Navigate browser to the specified path appended to base URL."""
        target_url = f"{self.base_url}/{path.lstrip('/')}"
        self.driver.get(target_url)

    def find(self, locator: Tuple[By, str], timeout: int = DEFAULT_TIMEOUT) -> WebElement:
        """Wait explicitly until element is present in DOM and return it."""
        by, query = locator
        return WebDriverWait(self.driver, timeout).until(
            EC.presence_of_element_located((by, query)),
            message=f"Element not present within {timeout}s: {locator}",
        )

    def find_visible(self, locator: Tuple[By, str], timeout: int = DEFAULT_TIMEOUT) -> WebElement:
        """Wait explicitly until element is visible on screen and return it."""
        by, query = locator
        return WebDriverWait(self.driver, timeout).until(
            EC.visibility_of_element_located((by, query)),
            message=f"Element not visible within {timeout}s: {locator}",
        )

    def find_all(self, locator: Tuple[By, str], timeout: int = DEFAULT_TIMEOUT) -> List[WebElement]:
        """Wait until at least one matching element is present and return all matching elements."""
        by, query = locator
        try:
            return WebDriverWait(self.driver, timeout).until(
                EC.presence_of_all_elements_located((by, query)),
                message=f"No elements found within {timeout}s: {locator}",
            )
        except TimeoutException:
            return []

    def click(self, locator: Tuple[By, str], timeout: int = DEFAULT_TIMEOUT) -> None:
        """Wait until element is clickable and perform mouse click."""
        by, query = locator
        element = WebDriverWait(self.driver, timeout).until(
            EC.element_to_be_clickable((by, query)),
            message=f"Element not clickable within {timeout}s: {locator}",
        )
        element.click()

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

    def get_text(self, locator: Tuple[By, str], timeout: int = DEFAULT_TIMEOUT) -> str:
        """Wait for element presence and return stripped visible text."""
        element = self.find(locator, timeout)
        return element.text.strip()

    def is_displayed(self, locator: Tuple[By, str], timeout: int = 4) -> bool:
        """Check whether element is visible within a short timeout without throwing."""
        try:
            by, query = locator
            return WebDriverWait(self.driver, timeout).until(
                EC.visibility_of_element_located((by, query))
            ).is_displayed()
        except TimeoutException:
            return False

    def select_by_value(
        self, locator: Tuple[By, str], value: str, timeout: int = DEFAULT_TIMEOUT
    ) -> None:
        """Select an option from HTML <select> dropdown by its value attribute, waiting for options to mount."""
        select_element = self.find_visible(locator, timeout)

        def option_is_present(driver: Any) -> Any:
            """Return the matching <option> element once populated in the select dropdown."""
            opts = select_element.find_elements(By.CSS_SELECTOR, f"option[value='{value}']")
            return opts[0] if opts else False

        WebDriverWait(self.driver, timeout).until(
            option_is_present,
            message=f"Option value='{value}' not populated within {timeout}s in {locator}",
        )

        select = Select(select_element)
        select.select_by_value(value)

    def select_by_visible_text(
        self, locator: Tuple[By, str], text: str, timeout: int = DEFAULT_TIMEOUT
    ) -> None:
        """Select an option from HTML <select> dropdown by its visible text label."""
        element = self.find_visible(locator, timeout)
        select = Select(element)
        select.select_by_visible_text(text)

    def wait_for_url_contains(self, segment: str, timeout: int = DEFAULT_TIMEOUT) -> bool:
        """Wait until current browser URL contains the expected substring."""
        return WebDriverWait(self.driver, timeout).until(
            EC.url_contains(segment),
            message=f"URL did not contain '{segment}' within {timeout}s (Current: {self.driver.current_url})",
        )

    def take_screenshot(self, name: str) -> Path:
        """Capture viewport screenshot for debugging or failure reporting."""
        SCREENSHOT_DIR.mkdir(parents=True, exist_ok=True)
        timestamp = time.strftime("%Y%m%d_%H%M%S")
        filepath = SCREENSHOT_DIR / f"{name}_{timestamp}.png"
        self.driver.save_screenshot(str(filepath))
        return filepath

