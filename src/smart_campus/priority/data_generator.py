"""Synthetic dataset generator for ANN Priority models.

Produces reproducible training rows adhering to data/priority_dataset_spec.md
with explicit feature weighting, documented class thresholds, and synthetic provenance.
"""

import json
from pathlib import Path
import random
from typing import Any, Dict, List, Tuple
import numpy as np
import pandas as pd
from smart_campus.domain.enums import (
    CrowdLevel,
    EligibilitySignal,
    PriorityClass,
    RequestType,
    Role,
    Severity,
)
from smart_campus.preprocessing.encoder import (
    CROWD_LEVEL_MAPPING,
    ELIGIBILITY_SIGNAL_MAPPING,
    REQUEST_TYPE_MAPPING,
    ROLE_MAPPING,
    SEVERITY_MAPPING,
)

# Documented educational priority scoring weights
WEIGHTS = {
    "role": 0.10,
    "request_type": 0.10,
    "severity": 0.25,
    "time_sensitivity": 0.20,
    "crowd_level": 0.15,
    "distance": 0.15,
    "eligibility_signal": 0.05,
}

# Priority class score thresholds
THRESHOLDS = {
    "Urgent": 0.75,
    "High": 0.55,
    "Normal": 0.30,
    "Low": 0.00,
}


def compute_priority_score(
    role_val: float,
    request_type_val: float,
    severity_val: float,
    time_sensitivity_val: float,
    crowd_level_val: float,
    distance_val: float,
    eligibility_signal_val: float,
) -> float:
    """Compute the scalar priority score in [0.0, 1.0] using explicit weights."""
    raw_score = (
        WEIGHTS["role"] * role_val
        + WEIGHTS["request_type"] * request_type_val
        + WEIGHTS["severity"] * severity_val
        + WEIGHTS["time_sensitivity"] * time_sensitivity_val
        + WEIGHTS["crowd_level"] * crowd_level_val
        + WEIGHTS["distance"] * distance_val
        + WEIGHTS["eligibility_signal"] * eligibility_signal_val
    )
    return float(np.clip(raw_score, 0.0, 1.0))


def assign_priority_label(score: float) -> Tuple[str, int]:
    """Map a continuous priority score to a 4-class label and binary urgent indicator."""
    if score >= THRESHOLDS["Urgent"]:
        return PriorityClass.URGENT.value, 1
    if score >= THRESHOLDS["High"]:
        return PriorityClass.HIGH.value, 0
    if score >= THRESHOLDS["Normal"]:
        return PriorityClass.NORMAL.value, 0
    return PriorityClass.LOW.value, 0


def generate_synthetic_priority_dataset(
    num_samples: int = 1200,
    random_seed: int = 42,
) -> pd.DataFrame:
    """Generate a reproducible synthetic dataset for training Perceptron and MLP models."""
    rnd = random.Random(random_seed)

    roles = list(Role)
    request_types = list(RequestType)
    severities = list(Severity)
    crowd_levels = list(CrowdLevel)
    eligibility_signals = list(EligibilitySignal)

    rows: List[Dict[str, Any]] = []

    for _ in range(num_samples):
        role = rnd.choice(roles)
        req_type = rnd.choice(request_types)
        severity = rnd.choice(severities)
        time_sensitivity = rnd.choice([True, False])
        crowd_level = rnd.choice(crowd_levels)
        distance_norm = float(rnd.uniform(0.0, 1.0))
        elig_signal = rnd.choice(eligibility_signals)

        # Numerical encodings via canonical mappings
        f_role = ROLE_MAPPING[role]
        f_req = REQUEST_TYPE_MAPPING[req_type]
        f_sev = SEVERITY_MAPPING[severity]
        f_time = 1.0 if time_sensitivity else 0.0
        f_crowd = CROWD_LEVEL_MAPPING[crowd_level]
        f_dist = distance_norm
        f_elig = ELIGIBILITY_SIGNAL_MAPPING[elig_signal]

        score = compute_priority_score(
            role_val=f_role,
            request_type_val=f_req,
            severity_val=f_sev,
            time_sensitivity_val=f_time,
            crowd_level_val=f_crowd,
            distance_val=f_dist,
            eligibility_signal_val=f_elig,
        )

        label, binary_urgent = assign_priority_label(score)

        rows.append(
            {
                "role_code": f_role,
                "request_type_code": f_req,
                "severity_score": f_sev,
                "time_sensitivity_score": f_time,
                "crowd_level_score": f_crowd,
                "distance_score": f_dist,
                "eligibility_signal_score": f_elig,
                "priority_label": label,
                "urgent_binary": binary_urgent,
                "provenance": "synthetic_demo",
            }
        )

    df = pd.DataFrame(rows)
    return df


def save_synthetic_dataset(
    output_dir: Path,
    num_samples: int = 1200,
    random_seed: int = 42,
) -> Tuple[Path, Path]:
    """Generate and write priority_training.csv and metadata JSON file to output_dir."""
    output_dir.mkdir(parents=True, exist_ok=True)
    csv_path = output_dir / "priority_training.csv"
    meta_path = output_dir / "priority_training_metadata.json"

    df = generate_synthetic_priority_dataset(num_samples=num_samples, random_seed=random_seed)
    df.to_csv(csv_path, index=False)

    class_counts = df["priority_label"].value_counts().to_dict()
    urgent_counts = df["urgent_binary"].value_counts().to_dict()

    metadata = {
        "dataset_name": "smart_campus_priority_synthetic_v1",
        "provenance": "synthetic_demo",
        "description": "Reproducible synthetic dataset for educational ANN priority demonstration.",
        "random_seed": random_seed,
        "total_samples": len(df),
        "weights": WEIGHTS,
        "thresholds": THRESHOLDS,
        "class_distribution": class_counts,
        "binary_distribution": urgent_counts,
        "disclaimer": "This synthetic dataset is for classroom demonstration only and does not reflect real campus incident data.",
    }

    with open(meta_path, "w", encoding="utf-8") as f:
        json.dump(metadata, f, indent=2)

    return csv_path, meta_path
