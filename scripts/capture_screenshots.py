"""Automated screenshot capture utility for the Smart Campus AI application.

Launches a headless browser session via Selenium to exercise the running
Streamlit application across all demo scenarios, capturing genuine UI screenshots.
"""

from pathlib import Path
import time
from typing import Optional
from selenium import webdriver
from selenium.webdriver.chrome.options import Options
from selenium.webdriver.common.by import By
from selenium.webdriver.support import expected_conditions as EC
from selenium.webdriver.support.ui import WebDriverWait

PROJECT_ROOT = Path(__file__).resolve().parent.parent
SCREENSHOT_DIR = PROJECT_ROOT / "report" / "screenshots"


def setup_driver() -> webdriver.Chrome:
    """Configure and return a headless Chrome webdriver with desktop viewport."""
    options = Options()
    options.add_argument("--headless=new")
    options.add_argument("--window-size=1440,1100")
    options.add_argument("--disable-gpu")
    options.add_argument("--no-sandbox")
    options.add_argument("--disable-dev-shm-usage")
    driver = webdriver.Chrome(options=options)
    return driver


def wait_for_app_ready(driver: webdriver.Chrome, timeout: int = 30) -> None:
    """Wait until all Streamlit background spinners and scripts have finished executing."""
    time.sleep(2)
    end_time = time.time() + timeout
    while time.time() < end_time:
        status_widgets = driver.find_elements(By.CSS_SELECTOR, "[data-testid='stStatusWidget']")
        active = [w for w in status_widgets if "running" in w.text.lower()]
        if not active:
            break
        time.sleep(1)
    time.sleep(1.5)


def capture_element_or_screen(
    driver: webdriver.Chrome,
    output_path: Path,
    css_selector: Optional[str] = None,
) -> None:
    """Save a PNG screenshot of a specific CSS element or the entire viewport."""
    output_path.parent.mkdir(parents=True, exist_ok=True)
    if css_selector:
        try:
            elem = driver.find_element(By.CSS_SELECTOR, css_selector)
            elem.screenshot(str(output_path))
            return
        except Exception:
            pass
    driver.save_screenshot(str(output_path))


def select_radio_mode(driver: webdriver.Chrome, mode_label: str) -> None:
    """Select a navigation radio option in the Streamlit sidebar."""
    wait_for_app_ready(driver)
    radios = driver.find_elements(By.CSS_SELECTOR, "[data-testid='stRadio'] label")
    for r in radios:
        if mode_label.lower() in r.text.lower():
            driver.execute_script("arguments[0].scrollIntoView(true);", r)
            r.click()
            wait_for_app_ready(driver)
            return


def select_preset_scenario(driver: webdriver.Chrome, preset_prefix: str) -> None:
    """Choose a pre-configured scenario from the sidebar selectbox."""
    wait_for_app_ready(driver)
    selects = driver.find_elements(By.CSS_SELECTOR, "[data-testid='stSidebar'] [data-testid='stSelectbox']")
    if selects:
        select_elem = selects[0]
        driver.execute_script("arguments[0].scrollIntoView(true);", select_elem)
        select_elem.click()
        time.sleep(1)
        options = driver.find_elements(By.CSS_SELECTOR, "li[role='option']")
        for opt in options:
            if preset_prefix in opt.text:
                opt.click()
                wait_for_app_ready(driver)
                return


def click_button_by_text(driver: webdriver.Chrome, text_fragment: str) -> bool:
    """Click a button whose visible label contains the given text fragment."""
    wait_for_app_ready(driver)
    buttons = driver.find_elements(By.TAG_NAME, "button")
    for b in buttons:
        if text_fragment.lower() in b.text.lower():
            driver.execute_script("arguments[0].scrollIntoView(true);", b)
            time.sleep(0.5)
            b.click()
            wait_for_app_ready(driver)
            return True
    return False


def run_capture_sequence() -> None:
    """Execute the full browser interaction flow and save all required screenshots."""
    print("Launching headless Chrome for screenshot capture...")
    driver = setup_driver()
    driver.set_window_size(1440, 1100)

    try:
        url = "http://localhost:8501"
        driver.get(url)
        wait_for_app_ready(driver, timeout=30)
        print("Connected to Streamlit app at", url)

        # 1. Main Form Overview
        print("Capturing 01_main_form...")
        driver.execute_script("window.scrollTo(0, 0);")
        time.sleep(1)
        capture_element_or_screen(driver, SCREENSHOT_DIR / "screenshot_01_main_form.png")

        # 2. D1: Navigation Only
        print("Capturing 02_navigation_only...")
        select_preset_scenario(driver, "D1")
        click_button_by_text(driver, "Process Service Request")
        driver.execute_script("window.scrollTo(0, 500);")
        time.sleep(1)
        capture_element_or_screen(driver, SCREENSHOT_DIR / "screenshot_02_navigation_only.png")

        # 3. D2: Eligibility Check Allowed
        print("Capturing 03_eligibility_allowed...")
        select_preset_scenario(driver, "D2")
        click_button_by_text(driver, "Process Service Request")
        driver.execute_script("window.scrollTo(0, 500);")
        time.sleep(1)
        capture_element_or_screen(driver, SCREENSHOT_DIR / "screenshot_03_eligibility_allowed.png")

        # 4. D3: Booking Rejected (Student -> Exam Hall)
        print("Capturing 04_booking_denied...")
        select_preset_scenario(driver, "D3")
        click_button_by_text(driver, "Process Service Request")
        driver.execute_script("window.scrollTo(0, 500);")
        time.sleep(1)
        capture_element_or_screen(driver, SCREENSHOT_DIR / "screenshot_04_booking_denied.png")

        # 5. D4: Booking Assigned (Student -> Study Room)
        print("Capturing 05_booking_assigned...")
        select_preset_scenario(driver, "D4")
        click_button_by_text(driver, "Process Service Request")
        driver.execute_script("window.scrollTo(0, 500);")
        time.sleep(1)
        capture_element_or_screen(driver, SCREENSHOT_DIR / "screenshot_05_booking_assigned.png")

        # 6. D5: Urgent Priority Triage
        print("Capturing 06_urgent_priority...")
        select_preset_scenario(driver, "D5")
        click_button_by_text(driver, "Process Service Request")
        driver.execute_script("window.scrollTo(0, 500);")
        time.sleep(1)
        capture_element_or_screen(driver, SCREENSHOT_DIR / "screenshot_06_urgent_priority.png")

        # 7. D6: Full Service Request (End-to-End)
        print("Capturing 07_full_service...")
        select_preset_scenario(driver, "D6")
        click_button_by_text(driver, "Process Service Request")
        driver.execute_script("window.scrollTo(0, 500);")
        time.sleep(1)
        capture_element_or_screen(driver, SCREENSHOT_DIR / "screenshot_07_full_service.png")

        # 8. Multi-Variable CSP Demo (G1-G6)
        print("Capturing 08_multivariable_csp...")
        select_radio_mode(driver, "Multi-Variable CSP Demo")
        click_button_by_text(driver, "Solve Satisfiable Campus Schedule")
        time.sleep(2)
        capture_element_or_screen(driver, SCREENSHOT_DIR / "screenshot_08_multivariable_csp.png")

        # 9. Search Algorithm Comparison (BFS vs UCS vs A*)
        print("Capturing 09_algorithm_comparison...")
        select_radio_mode(driver, "Search Algorithm Comparison")
        click_button_by_text(driver, "Compare Algorithms")
        time.sleep(2)
        capture_element_or_screen(driver, SCREENSHOT_DIR / "screenshot_09_algorithm_comparison.png")

        # 10. ANN Model Metrics & Evaluation
        print("Capturing 10_ann_metrics...")
        select_radio_mode(driver, "ANN Model Metrics")
        time.sleep(2)
        capture_element_or_screen(driver, SCREENSHOT_DIR / "screenshot_10_ann_metrics.png")

        print("All screenshots successfully captured in", SCREENSHOT_DIR)

    finally:
        driver.quit()


if __name__ == "__main__":
    run_capture_sequence()
