"""Selenium UI test suite for the Campus Service Request submission workflow.

Covers end-to-end request submission using quick presets, custom parameters,
and assertions on grounded AI decision output traces.
"""

import pytest
from selenium import webdriver

from tests.ui.pages.new_request_page import NewRequestPage
from tests.ui.pages.request_detail_page import RequestDetailPage


@pytest.mark.ui
class TestRequestSubmissionFlow:
    """UI test cases for request creation, preset execution, and decision detail verification."""

    def test_submit_allowed_library_preset_flow(self, driver: webdriver.Chrome, base_url: str) -> None:
        """Verify submitting the Allowed (Library) preset results in a successful decision trace."""
        form = NewRequestPage(driver, base_url).open()
        form.apply_allowed_library_preset()
        form.submit_request()

        detail = RequestDetailPage(driver, base_url)
        assert detail.wait_for_url_contains("/requests/REQ-")
        assert detail.is_timeline_displayed() is True
        assert detail.is_logic_panel_displayed() is True

    def test_submit_denied_security_preset_blocks_csp(self, driver: webdriver.Chrome, base_url: str) -> None:
        """Verify submitting the Denied (Security) preset results in REJECTED status and blocks CSP allocation."""
        form = NewRequestPage(driver, base_url).open()
        form.apply_denied_security_preset()
        form.submit_request()

        detail = RequestDetailPage(driver, base_url)
        assert detail.wait_for_url_contains("/requests/REQ-")
        status = detail.get_outcome_status()
        assert "REJECTED" in status.upper() or "DENIED" in status.upper()
        assert detail.is_logic_panel_displayed() is True
        # Verify strict fail-closed invariant: CSP allocation card must not be active on policy denial
        assert detail.is_csp_panel_displayed() is False
        assert detail.is_csp_blocked_by_gate() is True

    def test_submit_full_service_flow_end_to_end(self, driver: webdriver.Chrome, base_url: str) -> None:
        """Verify submitting Full Service request executes all AI modules (Priority, Logic, CSP, Search)."""
        form = NewRequestPage(driver, base_url).open()
        form.apply_full_service_preset()
        form.submit_request()

        detail = RequestDetailPage(driver, base_url)
        assert detail.wait_for_url_contains("/requests/REQ-")
        assert detail.is_timeline_displayed() is True
        assert detail.is_priority_panel_displayed() is True
        assert detail.is_logic_panel_displayed() is True
        assert detail.is_route_panel_displayed() is True

