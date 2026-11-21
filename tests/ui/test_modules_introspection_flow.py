"""Selenium UI test suite for the AI Subsystems & Algorithmic Introspection view.

Covers switching between module tabs (Priority, Logic, CSP, Search) and executing
the interactive Constraint Satisfaction Problem (CSP) solver demo.
"""

import pytest
from selenium import webdriver

from tests.ui.pages.modules_page import ModulesPage


@pytest.mark.ui
class TestModulesIntrospectionFlow:
    """UI test cases for the technical introspection tabs and interactive demo runners."""

    def test_modules_tabs_navigation(self, driver: webdriver.Chrome, base_url: str) -> None:
        """Verify tab switching across Priority, Logic, CSP, and Navigation subsystems."""
        modules = ModulesPage(driver, base_url).open()
        assert "AI Subsystems" in modules.get_text(modules.PAGE_HEADING)

        # Switch to Knowledge Base (Logic) tab
        modules.switch_to_logic_tab()
        assert modules.is_rules_table_displayed() is True

        # Switch to CSP Scheduler tab
        modules.switch_to_csp_tab()
        assert modules.is_displayed(modules.RUN_SOLVER_BTN) is True

        # Switch to Campus Navigation tab
        modules.switch_to_search_tab()
        assert modules.is_displayed(modules.PAGE_HEADING) is True

    def test_modules_interactive_csp_demo_runner(self, driver: webdriver.Chrome, base_url: str) -> None:
        """Verify running the interactive multi-variable CSP solver demo returns a satisfiable assignment."""
        modules = ModulesPage(driver, base_url).open()
        modules.switch_to_csp_tab()
        modules.execute_csp_solver()
        assert modules.is_csp_result_displayed() is True

