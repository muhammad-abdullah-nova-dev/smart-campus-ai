"""Page Object Model for the AI Subsystems & Algorithmic Introspection view (/modules).

Provides locators and interactions for inspecting neural network priority models,
First-Order Logic rule inventories, CSP heuristics, and executing interactive CSP solvers.
"""

from typing import Tuple
from selenium.webdriver.common.by import By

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
        """Navigate directly to the AI modules introspection route."""
        self.navigate("/modules")
        return self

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

