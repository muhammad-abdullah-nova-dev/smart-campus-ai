"""Multiclass MLP operational priority classifier.

Implements the 4-class neural network architecture with hidden layer sizes (4, 3)
matching the master architecture specification, producing class probabilities and performance metrics.
"""

from typing import Any, Dict, List, Optional
import warnings
import numpy as np
from sklearn.exceptions import ConvergenceWarning
from sklearn.metrics import accuracy_score, classification_report, precision_recall_fscore_support
from sklearn.neural_network import MLPClassifier
from smart_campus.domain.enums import PriorityClass
from smart_campus.domain.models import PriorityResult

CANONICAL_CLASSES: List[str] = [
    PriorityClass.URGENT.value,
    PriorityClass.HIGH.value,
    PriorityClass.NORMAL.value,
    PriorityClass.LOW.value,
]


class MLPPriorityModel:
    """Multiclass neural network operational model with (4, 3) hidden layers."""

    def __init__(self, random_state: int = 42, max_iter: int = 1000) -> None:
        """Initialize the MLP classifier with exact (4, 3) hidden layers and fixed random seed."""
        self.random_state = random_state
        self.max_iter = max_iter
        self.model = MLPClassifier(
            hidden_layer_sizes=(4, 3),
            activation="relu",
            solver="adam",
            max_iter=max_iter,
            random_state=random_state,
        )
        self.is_trained = False
        self.metrics: Dict[str, Any] = {}
        self.classes_: List[str] = list(CANONICAL_CLASSES)

    def fit_and_evaluate(
        self,
        X_train: np.ndarray,
        y_train: np.ndarray,
        X_test: np.ndarray,
        y_test: np.ndarray,
    ) -> Dict[str, Any]:
        """Fit the MLP model on training data and compute evaluation metrics on held-out test data."""
        converged = True
        with warnings.catch_warnings(record=True) as caught_warnings:
            warnings.simplefilter("always", ConvergenceWarning)
            self.model.fit(X_train, y_train)
            for w in caught_warnings:
                if issubclass(w.category, ConvergenceWarning):
                    converged = False

        self.is_trained = True
        self.classes_ = [str(c) for c in self.model.classes_]

        y_pred = self.model.predict(X_test)
        acc = float(accuracy_score(y_test, y_pred))

        # Macro precision, recall, F1
        prec, rec, f1, _ = precision_recall_fscore_support(
            y_test, y_pred, average="weighted", zero_division=0
        )

        # Per-class metrics
        class_report = classification_report(
            y_test, y_pred, output_dict=True, zero_division=0
        )

        self.metrics = {
            "model_name": "MLPClassifier (4, 3)",
            "hidden_layers": [4, 3],
            "accuracy": round(acc, 4),
            "weighted_precision": round(float(prec), 4),
            "weighted_recall": round(float(rec), 4),
            "weighted_f1": round(float(f1), 4),
            "train_samples": int(len(X_train)),
            "test_samples": int(len(X_test)),
            "classes": self.classes_,
            "per_class_report": class_report,
            "iterations_run": int(self.model.n_iter_),
            "converged": converged,
        }
        return self.metrics

    def predict(self, feature_vector: np.ndarray) -> PriorityResult:
        """Predict multiclass priority label and class probabilities for a 7-element vector."""
        if not self.is_trained:
            raise RuntimeError("MLP model must be trained before inference.")

        vector_2d = feature_vector.reshape(1, -1)
        pred_label = str(self.model.predict(vector_2d)[0])
        probabilities_raw = self.model.predict_proba(vector_2d)[0]

        # Map class names to probabilities
        prob_dict: Dict[str, float] = {}
        for idx, class_name in enumerate(self.model.classes_):
            prob_dict[str(class_name)] = round(float(probabilities_raw[idx]), 4)

        is_urgent = bool(pred_label == PriorityClass.URGENT.value)

        explanation = (
            f"The MLP operational model estimates this request as {pred_label} priority. "
            "This is a triage estimate; eligibility and permission are checked separately by Logic / KB."
        )

        return PriorityResult(
            model="MLPClassifier (4, 3)",
            label=pred_label,
            binary_urgent=is_urgent,
            probabilities=prob_dict,
            explanation=explanation,
        )
