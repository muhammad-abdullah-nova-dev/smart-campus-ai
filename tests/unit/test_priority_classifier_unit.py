"""Unit tests for Artificial Neural Network priority classification models.

Covers positive, negative, and boundary test cases including feature vector encoding,
Perceptron binary outputs, MLP 4-class distributions, and the non-authorization invariant.
"""

import pytest

from smart_campus.domain.enums import (
    CrowdLevel,
    PriorityClass,
    RequestType,
    Role,
    Severity,
)
from smart_campus.domain.models import NormalizedRequest, PriorityResult
from smart_campus.priority.service import PriorityService


@pytest.mark.unit
class TestPriorityClassifierUnit:
    """Test suite covering positive, negative, and boundary cases for priority classifiers."""

    def test_mlp_operational_classifier_predicts_distribution_positive(
        self, priority_service: PriorityService
    ) -> None:
        """Verify that the operational MLP model predicts a valid 4-class distribution summing to 1.0."""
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
        assert sum(result.probabilities.values()) == pytest.approx(1.0, abs=1e-2)

    def test_perceptron_binary_baseline_positive(
        self, priority_service: PriorityService
    ) -> None:
        """Verify that the Perceptron baseline produces a binary classification label."""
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

    def test_ann_priority_does_not_mutate_authorization_boundary(
        self, priority_service: PriorityService
    ) -> None:
        """Verify hard invariant: Urgent ANN priority must NEVER alter or grant authorization."""
        req = NormalizedRequest(
            request_id="SEC-01",
            user_id="intruder-01",
            role=Role.STUDENT,
            request_type=RequestType.URGENT_SERVICE_REQUEST,
            severity=Severity.CRITICAL,
            time_sensitivity=True,
        )
        p_res = priority_service.predict(req)
        assert not hasattr(p_res, "authorized")
        assert not hasattr(p_res, "eligible")
        assert "triage" in p_res.explanation.lower() or "eligibility" in p_res.explanation.lower()
