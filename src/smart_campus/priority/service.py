"""Priority estimation service orchestrating dataset management and neural network models.

Coordinates dataset loading/generation, model training, evaluation metrics generation,
and inference for both Perceptron baseline and MLP operational models.
"""

from pathlib import Path
from typing import Any, Dict, Optional, Tuple
import numpy as np
import pandas as pd
from sklearn.model_selection import train_test_split
from smart_campus.domain.models import NormalizedRequest, PriorityResult
from smart_campus.preprocessing.encoder import encode_request
from smart_campus.priority.data_generator import (
    generate_synthetic_priority_dataset,
    save_synthetic_dataset,
)
from smart_campus.priority.mlp_model import MLPPriorityModel
from smart_campus.priority.perceptron_model import PerceptronPriorityModel


class PriorityService:
    """High-level priority service providing model training, evaluation, and inference."""

    def __init__(
        self,
        data_dir: Optional[Path] = None,
        auto_train: bool = True,
        random_seed: int = 42,
    ) -> None:
        """Initialize PriorityService with data directory and training configuration."""
        if data_dir is None:
            self.data_dir = Path(__file__).resolve().parent.parent.parent.parent / "data"
            if not self.data_dir.exists():
                self.data_dir = Path("data").resolve()
        else:
            self.data_dir = Path(data_dir).resolve()

        self.random_seed = random_seed
        self.perceptron = PerceptronPriorityModel(random_state=random_seed)
        self.mlp = MLPPriorityModel(random_state=random_seed)
        self.is_initialized = False

        if auto_train:
            self.train_models()

    def train_models(self) -> Dict[str, Any]:
        """Load or generate training data and fit both Perceptron and MLP models."""
        csv_path = self.data_dir / "priority_training.csv"
        if not csv_path.is_file():
            # Generate deterministic synthetic dataset
            save_synthetic_dataset(self.data_dir, num_samples=1200, random_seed=self.random_seed)

        df = pd.read_csv(csv_path)

        feature_cols = [
            "role_code",
            "request_type_code",
            "severity_score",
            "time_sensitivity_score",
            "crowd_level_score",
            "distance_score",
            "eligibility_signal_score",
        ]

        X = df[feature_cols].to_numpy(dtype=np.float64)
        y_multiclass = np.asarray(df["priority_label"].tolist(), dtype=str)
        y_binary = df["urgent_binary"].to_numpy(dtype=np.int64)

        # Stratified train/test split (80% train, 20% test)
        (
            X_train,
            X_test,
            y_multi_train,
            y_multi_test,
            y_bin_train,
            y_bin_test,
        ) = train_test_split(
            X,
            y_multiclass,
            y_binary,
            test_size=0.20,
            random_state=self.random_seed,
            stratify=y_multiclass,
        )

        perceptron_metrics = self.perceptron.fit_and_evaluate(
            X_train, y_bin_train, X_test, y_bin_test
        )
        mlp_metrics = self.mlp.fit_and_evaluate(
            X_train, y_multi_train, X_test, y_multi_test
        )

        self.is_initialized = True
        return {
            "perceptron": perceptron_metrics,
            "mlp": mlp_metrics,
            "data_provenance": "synthetic_demo",
            "total_dataset_rows": len(df),
        }

    def predict(
        self,
        request: NormalizedRequest,
        use_mlp: bool = True,
    ) -> PriorityResult:
        """Predict priority for a normalized request using either operational MLP or baseline Perceptron."""
        if not self.is_initialized:
            self.train_models()

        feature_vector = encode_request(request)
        if use_mlp:
            return self.mlp.predict(feature_vector)
        return self.perceptron.predict(feature_vector)

    def predict_both(
        self,
        request: NormalizedRequest,
    ) -> Tuple[PriorityResult, PriorityResult]:
        """Predict priority using both models simultaneously for comparative display."""
        if not self.is_initialized:
            self.train_models()

        feature_vector = encode_request(request)
        perceptron_res = self.perceptron.predict(feature_vector)
        mlp_res = self.mlp.predict(feature_vector)
        return perceptron_res, mlp_res

    def get_metrics(self) -> Dict[str, Any]:
        """Retrieve computed evaluation metrics for all trained priority models."""
        return {
            "perceptron": self.perceptron.metrics,
            "mlp": self.mlp.metrics,
            "provenance": "synthetic_demo",
        }
