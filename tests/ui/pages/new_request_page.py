"""Page Object Model for the Submit Campus Service Request form (/requests/new).

Provides locators and interactions for rapid preset buttons, request-type selection,
role entitlement inputs, dynamic form sections, and submission execution.
"""

from typing import Optional, Tuple
from selenium.webdriver.common.by import By

from tests.ui.pages.base_page import BasePage


class NewRequestPage(BasePage):
    """Page Object representing the New Request Studio form view."""

    # Locators
    PAGE_HEADING: Tuple[By, str] = (By.TAG_NAME, "h1")
    PRESET_ALLOWED_BTN: Tuple[By, str] = (By.XPATH, "//button[contains(., 'Allowed (Library)')]")
    PRESET_DENIED_BTN: Tuple[By, str] = (By.XPATH, "//button[contains(., 'Denied (Security)')]")
    PRESET_BOOKING_BTN: Tuple[By, str] = (By.XPATH, "//button[contains(., 'Booking CSP')]")
    PRESET_FULL_SERVICE_BTN: Tuple[By, str] = (By.XPATH, "//button[contains(., 'Full Service')]")

    USER_ID_INPUT: Tuple[By, str] = (By.XPATH, "//label[contains(., 'User ID')]/following-sibling::input")
    ROLE_SELECT: Tuple[By, str] = (By.XPATH, "//label[contains(., 'Role')]/following-sibling::select")
    ACTION_SELECT: Tuple[By, str] = (By.XPATH, "//label[contains(., 'Requested Action')]/following-sibling::select")
    RESOURCE_SELECT: Tuple[By, str] = (By.XPATH, "//label[contains(., 'Resource Type')]/following-sibling::select")
    ORIGIN_SELECT: Tuple[By, str] = (By.XPATH, "//label[contains(., 'Origin')]/following-sibling::select")
    DESTINATION_SELECT: Tuple[By, str] = (By.XPATH, "//label[contains(., 'Destination')]/following-sibling::select")
    SEVERITY_SELECT: Tuple[By, str] = (By.XPATH, "//label[contains(., 'Severity')]/following-sibling::select")

    SUBMIT_BTN: Tuple[By, str] = (By.CSS_SELECTOR, "button[type='submit']")
    ERROR_ALERT: Tuple[By, str] = (By.XPATH, "//div[contains(@style, 'danger')]//span")

    def open(self, request_type: Optional[str] = None) -> "NewRequestPage":
        """Navigate to the new request form, optionally with pre-selected type query parameter."""
        path = f"/requests/new?type={request_type}" if request_type else "/requests/new"
        self.navigate(path)
        return self

    def apply_allowed_library_preset(self) -> None:
        """Click the 'Allowed (Library)' preset button."""
        self.click(self.PRESET_ALLOWED_BTN)

    def apply_denied_security_preset(self) -> None:
        """Click the 'Denied (Security)' preset button."""
        self.click(self.PRESET_DENIED_BTN)

    def apply_booking_csp_preset(self) -> None:
        """Click the 'Booking CSP' preset button."""
        self.click(self.PRESET_BOOKING_BTN)

    def apply_full_service_preset(self) -> None:
        """Click the 'Full Service' preset button."""
        self.click(self.PRESET_FULL_SERVICE_BTN)

    def select_request_type(self, request_type: str) -> None:
        """Select a request type by clicking on its radio card option."""
        locator = (By.CSS_SELECTOR, f"input[value='{request_type}']")
        self.click(locator)

    def set_user_and_role(self, user_id: str, role: str) -> None:
        """Set user ID and select role in the authorization section."""
        self.type(self.USER_ID_INPUT, user_id)
        self.select_by_value(self.ROLE_SELECT, role)

    def set_action_and_resource(self, action: str, resource: str) -> None:
        """Select requested action and target resource type."""
        self.select_by_value(self.ACTION_SELECT, action)
        self.select_by_value(self.RESOURCE_SELECT, resource)

    def set_navigation_endpoints(self, origin: str, destination: str) -> None:
        """Select origin and destination campus nodes."""
        self.select_by_value(self.ORIGIN_SELECT, origin)
        self.select_by_value(self.DESTINATION_SELECT, destination)

    def submit_request(self) -> None:
        """Submit the configured request form to launch the multi-engine evaluation."""
        self.click(self.SUBMIT_BTN)

    def get_error_message(self) -> Optional[str]:
        """Return the visible error alert message if an error occurred, else None."""
        if self.is_displayed(self.ERROR_ALERT, timeout=3):
            return self.get_text(self.ERROR_ALERT)
        return None

