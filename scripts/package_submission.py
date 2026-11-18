"""Packaging and submission verification script for the Smart Campus AI project.

Bundles all application source code, tests, configs, data, contracts,
documentation, screenshots, and reports into a clean archive:
Smart_Campus_AI_Project_Submission.zip.

Performs an automated extraction smoke test into a temporary directory,
running pytest against the extracted package to verify completeness.
"""

from pathlib import Path
import shutil
import subprocess
import sys
import tempfile
import zipfile

PROJECT_ROOT = Path(__file__).resolve().parent.parent
ZIP_NAME = "Smart_Campus_AI_Project_Submission.zip"
ZIP_PATH = PROJECT_ROOT / ZIP_NAME

INCLUDED_DIRECTORIES = [
    "src",
    "tests",
    "config",
    "data",
    "contracts",
    "report",
    "scripts",
    "assets",
    "reference",
    "docs",
    "frontend",
]

INCLUDED_FILES = [
    "app.py",
    "api.py",
    "requirements.txt",
    "README.md",
    ".gitignore",
    "IMPLEMENTATION_CHECKLIST.md",
]

EXCLUDE_PATTERNS = [
    "__pycache__",
    ".pytest_cache",
    ".venv",
    "venv",
    ".git",
    ".gemini",
    "node_modules",
    ".next",
    "*.pyc",
    "*.pyo",
    "*.pyd",
    ZIP_NAME,
]


def should_exclude(path: Path) -> bool:
    """Determine whether a file or directory path should be excluded from the archive."""
    parts = path.parts
    for part in parts:
        if part in (
            "__pycache__",
            ".pytest_cache",
            ".venv",
            "venv",
            ".git",
            ".gemini",
            "node_modules",
            ".next",
        ):
            return True
    if path.name.endswith((".pyc", ".pyo", ".pyd", ".tsbuildinfo")):
        return True
    if path.name == ZIP_NAME or path.name.endswith(".zip"):
        return True
    return False


def build_submission_zip() -> Path:
    """Build the clean submission zip archive containing all required files and directories."""
    print(f"Building submission archive at: {ZIP_PATH}")
    if ZIP_PATH.exists():
        ZIP_PATH.unlink()

    file_count = 0
    with zipfile.ZipFile(ZIP_PATH, "w", zipfile.ZIP_DEFLATED) as zf:
        for file_name in INCLUDED_FILES:
            file_path = PROJECT_ROOT / file_name
            if file_path.is_file():
                zf.write(file_path, arcname=file_name)
                file_count += 1
                print(f"  + Added file: {file_name}")

        for dir_name in INCLUDED_DIRECTORIES:
            dir_path = PROJECT_ROOT / dir_name
            if not dir_path.is_dir():
                continue
            for item in dir_path.rglob("*"):
                if item.is_file() and not should_exclude(item):
                    arcname = item.relative_to(PROJECT_ROOT).as_posix()
                    zf.write(item, arcname=arcname)
                    file_count += 1

    size_mb = ZIP_PATH.stat().st_size / (1024 * 1024)
    print(f"Archive built successfully: {file_count} files ({size_mb:.2f} MB)")
    return ZIP_PATH


def verify_extracted_archive(zip_path: Path) -> bool:
    """Extract archive into a temporary directory and execute pytest test suite to verify self-contained execution."""
    print("\n--- Verifying Archive Integrity with Extraction Smoke Test ---")
    with tempfile.TemporaryDirectory() as tmp_dir:
        tmp_path = Path(tmp_dir)
        print(f"Extracting to temporary sandbox: {tmp_path}")
        with zipfile.ZipFile(zip_path, "r") as zf:
            zf.extractall(tmp_path)

        # Check required files
        for req in INCLUDED_FILES:
            target = tmp_path / req
            if not target.is_file():
                print(f"ERROR: Missing expected file in archive: {req}")
                return False

        # Check key directories
        for req_dir in ["src/smart_campus", "tests", "config", "data", "report", "frontend/src"]:
            target_dir = tmp_path / req_dir
            if not target_dir.is_dir():
                print(f"ERROR: Missing expected directory in archive: {req_dir}")
                return False

        print("All structural files and directories verified in extracted sandbox.")

        # Run pytest in the extracted directory
        print("Executing pytest suite within extracted sandbox...")
        cmd = [sys.executable, "-m", "pytest", "tests", "-v"]
        res = subprocess.run(cmd, cwd=str(tmp_path), capture_output=True, text=True)
        print(res.stdout)
        if res.returncode != 0:
            print("ERROR: Tests failed in extracted sandbox!")
            print(res.stderr)
            return False

        print("Smoke test PASSED: All tests succeed against extracted archive!")
        return True


def print_handoff_guidance() -> None:
    """Display instructions for renaming the submission archive to match student ID requirements."""
    print("\n=================================================================")
    print("SUBMISSION ARCHIVE READY")
    print(f"Location: {ZIP_PATH.resolve()}")
    print("Default Name: Smart_Campus_AI_Project_Submission.zip")
    print("\nTo rename according to course/team submission requirements:")
    print("  e.g., [StudentID1]_[StudentID2]_[StudentID3]_Smart_Campus_AI.zip")
    print("Simply rename the file once student IDs are confirmed.")
    print("=================================================================\n")


def main() -> None:
    """Execute archive construction and validation smoke tests."""
    zip_path = build_submission_zip()
    success = verify_extracted_archive(zip_path)
    if not success:
        sys.exit(1)
    print_handoff_guidance()


if __name__ == "__main__":
    main()
