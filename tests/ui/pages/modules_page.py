"""Page Object Model for the AI Subsystems & Algorithmic Introspection view (/modules).

Provides locators and interactions for inspecting neural network priority models,
First-Order Logic rule inventories, CSP heuristics, and executing interactive CSP solvers.

CI notes
────────
React re-renders the tab bar after /api/modules data arrives, causing
StaleElementReferenceException on tab clicks. BasePage.click() now retries
up to 3 times on stale references. ModulesPage.open() also waits for the
API data to settle before returning.
"""

import time
from typing import Tuple
from selenium.webdriver.common.by import By
from selenium.webdriver.support.ui import WebDriverWait

from tests.ui.pages.base_page import BasePage


class ModulesPage(BasePage):
    """Page Object representing the AI Subsystems Introspection view."""

    # Locators
    PAGE_HEADING: Tuple[By, str] = (By.TAG_NAME, "h1")
    TAB_PRIORITY_BTN: Tuple[By, str] = (By.XPATH, "//button[contains(., 'Priority Models')]")
    TAB_LOGIC_BTN: Tuple[By, str] = (By.XPATH, "//button[contains(., 'Knowledge Base')]")
    TAB_CSP_BTN: Tuple[By, str] = (By.XPATH, "//button[contains(., 'CSP Scheduler')]")
    TAB_SEARCH_BTN: Tuple[By, str] = (By.XPATH, "//button[contains(., 'Campus Navigation')]")

    RUN_SOLVER_BTN: Tuple[By, str] = (By.XPATH, "//button[contains(., 'Run Solver')]")
    CSP_RESULT_CONTAINER: Tuple[By, str] = (By.XPATH, "//*[contains(., 'Solver Result:')]")
    RULES_TABLE: Tuple[By, str] = (By.CSS_SELECTOR, "table.data-table")

    def open(self) -> "ModulesPage":
        """Navigate to the AI modules introspection route and wait for API data to settle."""
        self.navigate("/modules")
        # Wait for the heading to confirm the page rendered
        self.find_visible(self.PAGE_HEADING, timeout=15)
        # Wait for the first tab button to be stable — API fetch re-renders the tab bar on load
        self._wait_for_tabs_stable(timeout=10)
        return self

    def _wait_for_tabs_stable(self, timeout: int = 10) -> None:
        """Poll via JS until the Priority Models tab button is present in the DOM."""
        js = "return Array.from(document.querySelectorAll('button')).some(b => b.innerText.includes('Priority Models'));"
        try:
            WebDriverWait(self.driver, timeout).until(
                lambda d: d.execute_script(js),
                message="Module tab buttons did not stabilize within timeout",
            )
            # Small extra pause to let any in-flight React state updates complete
            time.sleep(0.5)
        except Exception:
            pass

    def switch_to_priority_tab(self) -> None:
        """Switch to the Priority Models (ANN) introspection tab."""
        self.click(self.TAB_PRIORITY_BTN)

    def switch_to_logic_tab(self) -> None:
        """Switch to the First-Order Logic Knowledge Base tab."""
        self.click(self.TAB_LOGIC_BTN)

    def switch_to_csp_tab(self) -> None:
        """Switch to the Constraint Satisfaction Problem (CSP) tab."""
        self.click(self.TAB_CSP_BTN)

    def switch_to_search_tab(self) -> None:
        """Switch to the Campus Navigation (Search) tab."""
        self.click(self.TAB_SEARCH_BTN)

    def execute_csp_solver(self) -> None:
        """Trigger the interactive multi-variable CSP solver demo."""
        self.click(self.RUN_SOLVER_BTN)

    def is_csp_result_displayed(self) -> bool:
        """Verify whether solver execution output is rendered."""
        return self.is_displayed(self.CSP_RESULT_CONTAINER, timeout=8)

    def is_rules_table_displayed(self) -> bool:
        """Verify whether the declarative logic rules table is visible."""
        return self.is_displayed(self.RULES_TABLE)
