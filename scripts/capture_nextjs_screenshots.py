"""Automated screenshot capture utility for the Smart Campus Next.js interface.

Exercises the running Next.js application at both desktop and mobile viewports,
capturing genuine high-resolution screenshots for all canonical views.
"""

from pathlib import Path
import time
from typing import Optional
from selenium import webdriver
from selenium.webdriver.chrome.options import Options

PROJECT_ROOT = Path(__file__).resolve().parent.parent
SCREENSHOT_DIR = PROJECT_ROOT / "report" / "screenshots" / "nextjs"


def setup_driver(width: int = 1440, height: int = 900) -> webdriver.Chrome:
    """Configure and return a headless Chrome webdriver with explicit viewport dimensions."""
    options = Options()
    options.add_argument("--headless=new")
    options.add_argument(f"--window-size={width},{height}")
    options.add_argument("--disable-gpu")
    options.add_argument("--no-sandbox")
    options.add_argument("--disable-dev-shm-usage")
    driver = webdriver.Chrome(options=options)
    return driver


def capture_all_views() -> None:
    """Capture genuine desktop and mobile screenshots for all Next.js application routes."""
    SCREENSHOT_DIR.mkdir(parents=True, exist_ok=True)
    base_url = "http://localhost:3001"

    routes = [
        ("overview", f"{base_url}/"),
        ("new_request", f"{base_url}/requests/new"),
        ("campus_map", f"{base_url}/campus-map"),
        ("history", f"{base_url}/history"),
        ("modules", f"{base_url}/modules"),
        ("settings", f"{base_url}/settings"),
        ("request_detail", f"{base_url}/requests/REQ-5741b4b8"),
    ]

    # 1. Desktop Viewport (1440 x 960)
    print("Capturing desktop views (1440x960)...")
    desktop_driver = setup_driver(1440, 960)
    try:
        for name, url in routes:
            desktop_driver.get(url)
            time.sleep(2)
            out_path = SCREENSHOT_DIR / f"{name}_desktop.png"
            desktop_driver.save_screenshot(str(out_path))
            print(f"  Captured: {out_path.name}")
    finally:
        desktop_driver.quit()

    # 2. Mobile Viewport (390 x 844)
    print("Capturing mobile views (390x844)...")
    mobile_driver = setup_driver(390, 844)
    try:
        for name, url in routes:
            mobile_driver.get(url)
            time.sleep(2)
            out_path = SCREENSHOT_DIR / f"{name}_mobile.png"
            mobile_driver.save_screenshot(str(out_path))
            print(f"  Captured: {out_path.name}")

        # Additional: Capture Mobile Drawer Opened
        mobile_driver.get(f"{base_url}/")
        time.sleep(1)
        try:
            menu_btn = mobile_driver.find_element("css selector", ".mobile-menu-btn")
            menu_btn.click()
            time.sleep(1)
            drawer_path = SCREENSHOT_DIR / "mobile_drawer_open.png"
            mobile_driver.save_screenshot(str(drawer_path))
            print(f"  Captured: {drawer_path.name}")
        except Exception as exc:
            print(f"  Note on mobile drawer: {exc}")
    finally:
        mobile_driver.quit()

    print(f"All Next.js screenshots captured successfully in {SCREENSHOT_DIR}")


if __name__ == "__main__":
    capture_all_views()
