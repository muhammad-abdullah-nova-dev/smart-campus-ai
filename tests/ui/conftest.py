"""Pytest fixtures and configuration for Selenium UI automation tests.

Manages Chrome WebDriver lifecycles, headless execution settings, application server
availability, and automated failure screenshot capture.
"""

import os
from pathlib import Path
import socket
import subprocess
import sys
import time
import urllib.request
from typing import Generator

import pytest
from selenium import webdriver
from selenium.webdriver.chrome.options import Options

PROJECT_ROOT = Path(__file__).resolve().parent.parent.parent
FAILURE_DIR = PROJECT_ROOT / "report" / "screenshots" / "test_failures"
FAILURE_DIR.mkdir(parents=True, exist_ok=True)


def is_port_open(host: str, port: int) -> bool:
    """Check if a network port is accepting TCP connections."""
    with socket.socket(socket.AF_INET, socket.SOCK_STREAM) as s:
        s.settimeout(1.0)
        return s.connect_ex((host, port)) == 0


def wait_for_http(url: str, timeout: int = 15) -> bool:
    """Poll an HTTP URL until it returns status 200 or timeout expires."""
    start_time = time.time()
    while time.time() - start_time < timeout:
        try:
            with urllib.request.urlopen(url, timeout=2) as resp:
                if resp.status == 200:
                    return True
        except Exception:
            time.sleep(0.5)
    return False


@pytest.fixture(scope="session")
def base_url() -> str:
    """Provide the base URL for the Next.js web application."""
    return os.environ.get("BASE_URL", "http://localhost:3001")


@pytest.fixture(scope="session")
def api_url() -> str:
    """Provide the base URL for the FastAPI backend adapter."""
    return os.environ.get("API_URL", "http://127.0.0.1:8000")


@pytest.fixture(scope="session")
def app_servers(base_url: str, api_url: str) -> Generator[None, None, None]:
    """Ensure both FastAPI backend and Next.js frontend are active for UI testing."""
    processes = []

    # 1. Start FastAPI backend on 8000 if not open
    if not is_port_open("127.0.0.1", 8000):
        backend_proc = subprocess.Popen(
            [sys.executable, "-m", "uvicorn", "api:app", "--host", "127.0.0.1", "--port", "8000"],
            cwd=str(PROJECT_ROOT),
            stdout=subprocess.DEVNULL,
            stderr=subprocess.DEVNULL,
        )
        processes.append(backend_proc)
        assert wait_for_http(f"{api_url}/api/health", timeout=15), "FastAPI server failed to start on :8000"

    # 2. Start Next.js on 3001 if not open
    if not is_port_open("localhost", 3001):
        frontend_dir = PROJECT_ROOT / "frontend"
        frontend_proc = subprocess.Popen(
            ["node", "./node_modules/next/dist/bin/next", "start", "-p", "3001"],
            cwd=str(frontend_dir),
            stdout=subprocess.DEVNULL,
            stderr=subprocess.DEVNULL,
        )
        processes.append(frontend_proc)
        assert wait_for_http(f"{base_url}/", timeout=20), "Next.js frontend failed to start on :3001"

    yield

    # Teardown processes started by fixture
    for p in processes:
        p.terminate()
        try:
            p.wait(timeout=3)
        except Exception:
            p.kill()


@pytest.fixture(scope="function")
def driver(app_servers: None) -> Generator[webdriver.Chrome, None, None]:
    """Initialize and yield a headless Chrome WebDriver instance with automatic cleanup."""
    options = Options()
    if os.environ.get("HEADED", "").lower() in ("1", "true", "yes"):
        pass  # visible browser window for live demonstration
    else:
        options.add_argument("--headless=new")
    options.add_argument("--window-size=1440,960")
    options.add_argument("--disable-gpu")
    options.add_argument("--no-sandbox")
    options.add_argument("--disable-dev-shm-usage")
    options.add_argument("--disable-extensions")
    options.add_argument("--disable-webgl")          # prevent Three.js WebGL from freezing ChromeDriver
    options.add_argument("--disable-webgl2")
    options.add_argument("--disable-accelerated-2d-canvas")

    driver_instance = webdriver.Chrome(options=options)
    driver_instance.implicitly_wait(0)  # Use explicit waits exclusively in POM
    driver_instance.set_script_timeout(30)  # Allow up to 30s for JS execution (3D canvas safety)

    yield driver_instance

    driver_instance.quit()


@pytest.hookimpl(tryfirst=True, hookwrapper=True)
def pytest_runtest_makereport(item: pytest.Item, call: pytest.CallInfo) -> Generator:
    """Pytest hook to capture a browser screenshot automatically on test failure."""
    outcome = yield
    report = outcome.get_result()

    if report.when == "call" and report.failed:
        driver_fixture = item.funcargs.get("driver")
        if driver_fixture:
            test_name = item.nodeid.replace("::", "_").replace("/", "_").replace(".py", "")
            timestamp = time.strftime("%Y%m%d_%H%M%S")
            screenshot_path = FAILURE_DIR / f"FAILURE_{test_name}_{timestamp}.png"
            try:
                driver_fixture.save_screenshot(str(screenshot_path))
                print(f"\n[FAILURE SCREENSHOT SAVED]: {screenshot_path}")
            except Exception as e:
                print(f"\n[FAILED TO SAVE SCREENSHOT]: {e}")

