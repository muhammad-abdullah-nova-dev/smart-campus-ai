"""Selenium UI test suite for the Operational Overview dashboard.

Covers dashboard metric display, SVG pipeline visualization, and navigation
into canonical service workflows.
"""

import pytest
from selenium import webdriver

from tests.ui.pages.overview_page import OverviewPage
from tests.ui.pages.new_request_page import NewRequestPage


@pytest.mark.ui
class TestOverviewFlow:
    """UI test cases for the operational overview landing page."""

    def test_overview_dashboard_rendering(self, driver: webdriver.Chrome, base_url: str) -> None:
        """Verify that the operational overview loads with expected heading, 5 workflow cards, and pipeline SVG."""
        overview = OverviewPage(driver, base_url).open()
        assert "Operational Overview" in overview.get_heading_text()
        assert overview.get_workflow_cards_count() == 5
        assert overview.is_pipeline_rendered() is True

    def test_overview_workflow_card_navigation(self, driver: webdriver.Chrome, base_url: str) -> None:
        """Verify that clicking a canonical workflow card navigates to the New Request form with the preset query."""
        overview = OverviewPage(driver, base_url).open()
        overview.click_workflow_card("Navigation_Only")

        new_req_page = NewRequestPage(driver, base_url)
        assert new_req_page.wait_for_url_contains("/requests/new?type=Navigation_Only")
        assert "Submit Campus Service Request" in new_req_page.get_text(new_req_page.PAGE_HEADING)

    def test_overview_new_request_header_navigation(self, driver: webdriver.Chrome, base_url: str) -> None:
        """Verify that clicking the top-bar New Request button routes to the request studio."""
        overview = OverviewPage(driver, base_url).open()
        overview.navigate_to_new_request()

        new_req_page = NewRequestPage(driver, base_url)
        assert new_req_page.wait_for_url_contains("/requests/new")

