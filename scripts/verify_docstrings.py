"""Automated docstring audit tool verifying that every function starts with a docstring.

Uses the Python abstract syntax tree (ast) to statically inspect all source,
test, and script functions, enforcing the assignment's comment block requirement.
"""

import ast
from pathlib import Path
import sys
from typing import List, Tuple


def check_file_docstrings(file_path: Path) -> List[Tuple[str, int, str]]:
    """Inspect a single Python file and return a list of (function_name, line_number, error_reason)."""
    missing: List[Tuple[str, int, str]] = []
    try:
        with open(file_path, "r", encoding="utf-8") as f:
            tree = ast.parse(f.read(), filename=str(file_path))
    except Exception as exc:
        return [("<file_parse_error>", 1, f"Failed to parse file: {exc}")]

    for node in ast.walk(tree):
        if isinstance(node, (ast.FunctionDef, ast.AsyncFunctionDef)):
            # Check if the first statement is an Expr with a Constant string
            docstring = ast.get_docstring(node)
            if not docstring or not docstring.strip():
                missing.append((node.name, node.lineno, "Missing docstring as first statement"))

    return missing


def audit_repository(directories: List[Path]) -> Tuple[int, int, List[str]]:
    """Scan all Python files across target directories and return total functions and violations."""
    total_files = 0
    total_violations = 0
    violation_reports: List[str] = []

    for d in directories:
        if d.is_file() and d.suffix == ".py":
            py_files = [d]
        elif d.is_dir():
            py_files = list(d.rglob("*.py"))
        else:
            continue

        for py_file in py_files:
            # Skip virtual environments or caches
            if any(part in (".venv", "venv", "__pycache__", ".pytest_cache") for part in py_file.parts):
                continue

            total_files += 1
            missing = check_file_docstrings(py_file)
            if missing:
                total_violations += len(missing)
                for fn_name, lineno, reason in missing:
                    violation_reports.append(f"{py_file}:{lineno} in {fn_name}() - {reason}")

    return total_files, total_violations, violation_reports


def main() -> None:
    """Run docstring audit across src/, tests/, scripts/, and app.py."""
    project_root = Path(__file__).resolve().parent.parent
    targets = [
        project_root / "src",
        project_root / "tests",
        project_root / "scripts",
        project_root / "app.py",
    ]

    total_files, violations, reports = audit_repository(targets)

    print(f"Docstring Verification Report:")
    print(f"Total Python files audited: {total_files}")
    print(f"Total functions missing docstrings: {violations}")

    if violations > 0:
        print("\nVIOLATIONS DETECTED:")
        for r in reports:
            print(f"  [X] {r}")
        sys.exit(1)
    else:
        print("\n[SUCCESS] 100% of functions have descriptive docstrings!")
        sys.exit(0)


if __name__ == "__main__":
    main()
