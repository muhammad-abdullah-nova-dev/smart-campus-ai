"""Binary Perceptron baseline priority classification model.

Implements training, evaluation, and inference using sklearn.linear_model.Perceptron
to classify requests as urgent or not_urgent.
"""

from typing import Any, Dict, Optional, Tuple
import numpy as np
from sklearn.linear_model import Perceptron
from sklearn.metrics import accuracy_score, precision_recall_fscore_support
from smart_campus.domain.models import PriorityResult


class PerceptronPriorityModel:
    """Binary Perceptron baseline model predicting urgent versus not_urgent triage."""

    def __init__(self, random_state: int = 42, max_iter: int = 1000) -> None:
        """Initialize the Perceptron model with explicit deterministic configuration."""
        self.random_state = random_state
        self.max_iter = max_iter
        self.model = Perceptron(
            random_state=random_state,
            max_iter=max_iter,
            tol=1e-3,
        )
        self.is_trained = False
        self.metrics: Dict[str, Any] = {}

    def fit_and_evaluate(
        self,
        X_train: np.ndarray,
        y_train: np.ndarray,
        X_test: np.ndarray,
        y_test: np.ndarray,
    ) -> Dict[str, Any]:
        """Train the Perceptron on training data and compute metrics on held-out test data."""
        self.model.fit(X_train, y_train)
        self.is_trained = True

        y_pred = self.model.predict(X_test)
        acc = float(accuracy_score(y_test, y_pred))
        precision, recall, f1, _ = precision_recall_fscore_support(
            y_test, y_pred, average="binary", zero_division=0
        )

        self.metrics = {
            "model_name": "Perceptron (binary baseline)",
            "accuracy": round(acc, 4),
            "precision": round(float(precision), 4),
            "recall": round(float(recall), 4),
            "f1_score": round(float(f1), 4),
            "train_samples": int(len(X_train)),
            "test_samples": int(len(X_test)),
            "classes": ["not_urgent", "urgent"],
        }
        return self.metrics

    def predict(self, feature_vector: np.ndarray) -> PriorityResult:
        """Predict binary priority for a 7-element feature vector."""
        if not self.is_trained:
            raise RuntimeError("Perceptron model must be trained before inference.")

        vector_2d = feature_vector.reshape(1, -1)
        pred_label_int = int(self.model.predict(vector_2d)[0])
        is_urgent = bool(pred_label_int == 1)
        label_str = "urgent" if is_urgent else "not_urgent"

        explanation = (
            f"Perceptron binary baseline predicted '{label_str}'. "
            "This is an automated priority estimate for queue triage; "
            "it does not grant authorization or confirm eligibility."
        )

        return PriorityResult(
            model="Perceptron (binary baseline)",
            label=label_str,
            binary_urgent=is_urgent,
            probabilities=None,
            explanation=explanation,
        )
