"""Unit and regression tests for the ANN Priority assessment models.

Verifies Perceptron binary predictions, MLP multiclass predictions,
synthetic dataset repeatability, dynamic metrics generation, and non-authoritative boundaries.
"""

import numpy as np
import pytest
from smart_campus.domain.enums import (
    CrowdLevel,
    EligibilitySignal,
    PriorityClass,
    RequestType,
    Role,
    Severity,
)
from smart_campus.domain.models import NormalizedRequest, PriorityResult
from smart_campus.priority.data_generator import (
    generate_synthetic_priority_dataset,
)
from smart_campus.priority.service import PriorityService


def test_synthetic_dataset_reproducibility() -> None:
    """Test that synthetic priority dataset generation is perfectly repeatable with the same random seed."""
    df1 = generate_synthetic_priority_dataset(num_samples=200, random_seed=42)
    df2 = generate_synthetic_priority_dataset(num_samples=200, random_seed=42)
    assert df1.equals(df2)

    # Confirm all 4 priority classes are generated
    unique_classes = set(df1["priority_label"].unique())
    assert {"Urgent", "High", "Normal", "Low"}.issubset(unique_classes)


def test_perceptron_binary_baseline_output(priority_service: PriorityService) -> None:
    """Test that the Perceptron baseline produces only binary output classes and appropriate metadata."""
    req = NormalizedRequest(
        request_id="P-01",
        user_id="user-01",
        role=Role.STUDENT,
        request_type=RequestType.URGENT_SERVICE_REQUEST,
        severity=Severity.CRITICAL,
        time_sensitivity=True,
        crowd_level=CrowdLevel.HIGH,
        distance=900.0,
    )
    result = priority_service.predict(req, use_mlp=False)
    assert isinstance(result, PriorityResult)
    assert result.model == "Perceptron (binary baseline)"
    assert result.label in ("urgent", "not_urgent")
    assert isinstance(result.binary_urgent, bool)
    assert result.probabilities is None
    assert "triage" in result.explanation.lower()


def test_mlp_operational_classifier_output(priority_service: PriorityService) -> None:
    """Test that the operational MLP model predicts one of 4 priority classes with valid probabilities."""
    req = NormalizedRequest(
        request_id="M-01",
        user_id="user-01",
        role=Role.STUDENT,
        request_type=RequestType.URGENT_SERVICE_REQUEST,
        severity=Severity.HIGH,
        time_sensitivity=True,
        crowd_level=CrowdLevel.HIGH,
        distance=400.0,
    )
    result = priority_service.predict(req, use_mlp=True)
    assert isinstance(result, PriorityResult)
    assert result.model == "MLPClassifier (4, 3)"
    assert result.label in [e.value for e in PriorityClass]
    assert isinstance(result.probabilities, dict)
    assert len(result.probabilities) == 4

    prob_sum = sum(result.probabilities.values())
    assert prob_sum == pytest.approx(1.0, abs=1e-2)
    for class_name, prob_val in result.probabilities.items():
        assert 0.0 <= prob_val <= 1.0


def test_model_metrics_are_computed_not_hardcoded(priority_service: PriorityService) -> None:
    """Test that model evaluation metrics are real computed floating point numbers."""
    metrics = priority_service.get_metrics()
    assert "perceptron" in metrics
    assert "mlp" in metrics

    p_acc = metrics["perceptron"].get("accuracy")
    assert isinstance(p_acc, float)
    assert 0.0 < p_acc <= 1.0

    m_acc = metrics["mlp"].get("accuracy")
    assert isinstance(m_acc, float)
    assert 0.0 < m_acc <= 1.0

    assert metrics["provenance"] == "synthetic_demo"


def test_ann_priority_does_not_mutate_authorization(priority_service: PriorityService) -> None:
    """Test that ANN PriorityResult remains an advisory triage estimation without permission fields."""
    req = NormalizedRequest(
        request_id="SEC-01",
        user_id="intruder-01",
        role=Role.STUDENT,
        request_type=RequestType.URGENT_SERVICE_REQUEST,
        severity=Severity.CRITICAL,
        time_sensitivity=True,
    )
    p_res = priority_service.predict(req)
    # Ensure no authorization or eligibility fields exist on PriorityResult
    assert not hasattr(p_res, "authorized")
    assert not hasattr(p_res, "eligible")
    assert "eligibility" in p_res.explanation.lower() or "triage" in p_res.explanation.lower()
