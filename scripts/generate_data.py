"""Script to generate the deterministic synthetic ANN priority training dataset.

Executes priority dataset generation and outputs data/priority_training.csv
alongside its metadata specification in data/priority_training_metadata.json.
"""

from pathlib import Path
import sys

# Ensure src/ is on Python search path
PROJECT_ROOT = Path(__file__).resolve().parent.parent
SRC_DIR = PROJECT_ROOT / "src"
if str(SRC_DIR) not in sys.path:
    sys.path.insert(0, str(SRC_DIR))

from smart_campus.priority.data_generator import save_synthetic_dataset


def main() -> None:
    """Generate and save the reproducible synthetic priority dataset."""
    data_dir = PROJECT_ROOT / "data"

    print(f"Generating synthetic priority training dataset in {data_dir}...")
    csv_path, meta_path = save_synthetic_dataset(data_dir, num_samples=1200, random_seed=42)
    print(f"Dataset successfully created at: {csv_path}")
    print(f"Metadata written to: {meta_path}")


if __name__ == "__main__":
    main()
