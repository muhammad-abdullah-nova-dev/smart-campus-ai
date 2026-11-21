"""Page Object Model for the Request History audit view (/history).

Provides locators and interactions for dynamic keyword search, request-type
and outcome status filtering, table row counts, and navigating into execution traces.
"""

from typing import List, Tuple
from selenium.webdriver.common.by import By

from tests.ui.pages.base_page import BasePage


class HistoryPage(BasePage):
    """Page Object representing the Request History session audit log view."""

    # Locators
    PAGE_HEADING: Tuple[By, str] = (By.TAG_NAME, "h1")
    SEARCH_INPUT: Tuple[By, str] = (By.CSS_SELECTOR, "input[placeholder*='Filter by request ID']")
    TYPE_SELECT: Tuple[By, str] = (By.XPATH, "//span[contains(., 'Type:')]/following-sibling::select")
    STATUS_SELECT: Tuple[By, str] = (By.XPATH, "//span[contains(., 'Status:')]/following-sibling::select")
    REFRESH_BTN: Tuple[By, str] = (By.XPATH, "//button[contains(., 'Refresh')]")
    TABLE_ROWS: Tuple[By, str] = (By.CSS_SELECTOR, "table.data-table tbody tr")
    FIRST_ROW_LINK: Tuple[By, str] = (By.CSS_SELECTOR, "table.data-table tbody tr td.font-mono a")

    def open(self) -> "HistoryPage":
        """Navigate directly to the Request History audit view."""
        self.navigate("/history")
        return self

    def filter_by_search_keyword(self, keyword: str) -> None:
        """Type a search term to filter table rows dynamically."""
        self.type(self.SEARCH_INPUT, keyword)

    def filter_by_type(self, request_type: str) -> None:
        """Select a request type filter from the dropdown."""
        self.select_by_value(self.TYPE_SELECT, request_type)

    def filter_by_status(self, status: str) -> None:
        """Select an outcome status filter from the dropdown."""
        self.select_by_value(self.STATUS_SELECT, status)

    def get_table_row_count(self) -> int:
        """Return the number of matching request rows currently rendered in the table."""
        return len(self.find_all(self.TABLE_ROWS))

    def get_first_request_id(self) -> str:
        """Return the request ID string of the first entry in the table."""
        return self.get_text(self.FIRST_ROW_LINK)

    def click_first_request(self) -> None:
        """Click the link of the first request to open its detail trace view."""
        self.click(self.FIRST_ROW_LINK)

