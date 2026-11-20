"""Page Object Model for the Operational Overview dashboard (/ route).

Provides locators and interactions for operational metrics, workflow launcher cards,
the interactive AI pipeline diagram, and session request history table.
"""

from typing import Dict, List, Tuple
from selenium.webdriver.common.by import By

from tests.ui.pages.base_page import BasePage


class OverviewPage(BasePage):
    """Page Object representing the Smart Campus Operational Overview view."""

    # Locators
    PAGE_HEADING: Tuple[By, str] = (By.TAG_NAME, "h1")
    METRIC_PANELS: Tuple[By, str] = (By.CSS_SELECTOR, ".surface-panel")
    WORKFLOW_CARDS: Tuple[By, str] = (By.CSS_SELECTOR, "a.type-card")
    PIPELINE_DIAGRAM: Tuple[By, str] = (By.XPATH, "//h3[contains(., 'Configured AI Pipeline Architecture')]")
    NEW_REQUEST_NAV_LINK: Tuple[By, str] = (By.CSS_SELECTOR, "a[href='/requests/new']")
    HISTORY_NAV_LINK: Tuple[By, str] = (By.CSS_SELECTOR, "a[href='/history']")
    CAMPUS_MAP_NAV_LINK: Tuple[By, str] = (By.CSS_SELECTOR, "a[href='/campus-map']")
    MODULES_NAV_LINK: Tuple[By, str] = (By.CSS_SELECTOR, "a[href='/modules']")
    RECENT_REQUESTS_TABLE: Tuple[By, str] = (By.CSS_SELECTOR, "table.data-table")

    def open(self) -> "OverviewPage":
        """Navigate directly to the Overview dashboard route."""
        self.navigate("/")
        return self

    def get_heading_text(self) -> str:
        """Return the main page title text."""
        return self.get_text(self.PAGE_HEADING)

    def is_pipeline_rendered(self) -> bool:
        """Verify whether the interactive SVG AI pipeline schematic is visible on screen."""
        return self.is_displayed(self.PIPELINE_DIAGRAM)

    def get_workflow_cards_count(self) -> int:
        """Return the count of available canonical workflow cards."""
        return len(self.find_all(self.WORKFLOW_CARDS))

    def click_workflow_card(self, workflow_type: str) -> None:
        """Click on a specific workflow card by its request_type parameter."""
        locator = (By.CSS_SELECTOR, f"a[href*='{workflow_type}']")
        self.click(locator)

    def navigate_to_new_request(self) -> None:
        """Click on the New Request button in the navigation header."""
        self.click(self.NEW_REQUEST_NAV_LINK)

