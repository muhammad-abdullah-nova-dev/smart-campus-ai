"""Selenium UI test suite for the Request History audit view.

Covers session request retrieval, live keyword filtering, dropdown filtering,
and drilling down into individual decision traces.
"""

import pytest
from selenium import webdriver

from tests.ui.pages.history_page import HistoryPage
from tests.ui.pages.new_request_page import NewRequestPage
from tests.ui.pages.request_detail_page import RequestDetailPage


@pytest.mark.ui
class TestHistoryFlow:
    """UI test cases for the historical request audit log and table interactions."""

    def test_history_page_rendering(self, driver: webdriver.Chrome, base_url: str) -> None:
        """Verify that the request history page loads with title and filter controls."""
        history = HistoryPage(driver, base_url).open()
        assert "Request History" in history.get_text(history.PAGE_HEADING)
        assert history.is_displayed(history.SEARCH_INPUT) is True

    def test_history_filters_and_drilldown(self, driver: webdriver.Chrome, base_url: str) -> None:
        """Verify that submitted requests appear in history and clicking a row opens its detail view."""
        # 1. Ensure at least one request exists by submitting a quick preset
        form = NewRequestPage(driver, base_url).open()
        form.apply_allowed_library_preset()
        form.submit_request()

        detail = RequestDetailPage(driver, base_url)
        assert detail.wait_for_url_contains("/requests/REQ-")
        created_id = driver.current_url.split("/")[-1]

        # 2. Navigate to history and verify the request is listed
        history = HistoryPage(driver, base_url).open()
        assert history.get_table_row_count() >= 1

        # 3. Filter by search keyword
        history.filter_by_search_keyword(created_id)
        assert history.get_table_row_count() >= 1
        assert history.get_first_request_id() == created_id

        # 4. Click the row to verify drill-down navigation
        history.click_first_request()
        assert detail.wait_for_url_contains(f"/requests/{created_id}")

