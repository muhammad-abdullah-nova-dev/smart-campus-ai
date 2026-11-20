"""Page Object Model for the Explainable Request Detail trace view (/requests/[requestId]).

Provides locators and interactions for outcome status, sequential execution timeline,
and modular explainable AI cards (Priority, Logic, CSP, and Navigation).
"""

from typing import List, Tuple
from selenium.webdriver.common.by import By

from tests.ui.pages.base_page import BasePage


class RequestDetailPage(BasePage):
    """Page Object representing the Explainable Request Detail inspection view."""

    # Locators
    STATUS_BADGE: Tuple[By, str] = (By.CSS_SELECTOR, ".status-badge")
    OUTCOME_SUMMARY: Tuple[By, str] = (By.TAG_NAME, "h1")
    TIMELINE_CONTAINER: Tuple[By, str] = (By.XPATH, "//h2[contains(., 'Execution Sequence')]")
    LOGIC_DECISION_HEADER: Tuple[By, str] = (By.XPATH, "//h2[contains(., 'First-Order Logic')]")
    CSP_DECISION_HEADER: Tuple[By, str] = (By.XPATH, "//h2[contains(., 'CSP Timetable')]")
    CSP_ASSIGNED_PANEL: Tuple[By, str] = (By.XPATH, "//*[contains(text(), 'Assigned Resource Allocation')]")
    CSP_BLOCKED_NOTICE: Tuple[By, str] = (By.XPATH, "//*[contains(text(), 'CSP Scheduler did not run') or contains(text(), 'denied by the Logic')]")
    ROUTE_DECISION_HEADER: Tuple[By, str] = (By.XPATH, "//h2[contains(., 'Campus Route') or contains(., 'Campus Navigation')]")
    PRIORITY_DECISION_HEADER: Tuple[By, str] = (By.XPATH, "//h2[contains(., 'Priority Triage')]")
    START_SIMILAR_BTN: Tuple[By, str] = (By.XPATH, "//a[contains(., 'Start Similar Request')]")

    def open(self, request_id: str) -> "RequestDetailPage":
        """Navigate directly to the detail view for a specific request ID."""
        self.navigate(f"/requests/{request_id}")
        return self

    def get_outcome_status(self) -> str:
        """Return the visible terminal status badge text (e.g., SUCCESS, REJECTED)."""
        return self.get_text(self.STATUS_BADGE)

    def get_summary_text(self) -> str:
        """Return the aggregated outcome summary narrative."""
        return self.get_text(self.OUTCOME_SUMMARY)

    def is_timeline_displayed(self) -> bool:
        """Verify whether the sequential execution timeline is rendered."""
        return self.is_displayed(self.TIMELINE_CONTAINER)

    def is_logic_panel_displayed(self) -> bool:
        """Verify whether the First-Order Logic decision card is present."""
        return self.is_displayed(self.LOGIC_DECISION_HEADER)

    def is_csp_panel_displayed(self) -> bool:
        """Verify whether the CSP timetable allocation card has an active assignment."""
        return self.is_displayed(self.CSP_ASSIGNED_PANEL, timeout=3)

    def is_csp_blocked_by_gate(self) -> bool:
        """Verify whether CSP scheduling was explicitly blocked by the Logic authorization gate."""
        return self.is_displayed(self.CSP_BLOCKED_NOTICE, timeout=3)

    def is_route_panel_displayed(self) -> bool:
        """Verify whether the campus navigation route card is present."""
        return self.is_displayed(self.ROUTE_DECISION_HEADER)

    def is_priority_panel_displayed(self) -> bool:
        """Verify whether the ANN priority triage card is present."""
        return self.is_displayed(self.PRIORITY_DECISION_HEADER)

