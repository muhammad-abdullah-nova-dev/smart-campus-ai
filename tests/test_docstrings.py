"""Unit test enforcing 100% docstring compliance across the codebase.

Uses scripts/verify_docstrings.py to statically verify that every single function,
method, helper, and test function has a docstring at its start.
"""

from pathlib import Path
from scripts.verify_docstrings import audit_repository


def test_every_function_has_a_docstring(project_root: Path) -> None:
    """Assert that zero functions across src, tests, scripts, and app.py lack docstrings."""
    targets = [
        project_root / "src",
        project_root / "tests",
        project_root / "scripts",
        project_root / "app.py",
    ]

    total_files, violations, reports = audit_repository(targets)

    assert total_files > 0, "Audit found zero Python files to inspect!"
    if violations > 0:
        error_msg = f"Docstring audit failed with {violations} violation(s):\n" + "\n".join(reports)
        assert violations == 0, error_msg
