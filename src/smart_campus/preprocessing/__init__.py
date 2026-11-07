"""Preprocessing and feature encoding package for the Smart Campus AI System."""

from smart_campus.preprocessing.encoder import (
    DEFAULT_CONFIGURED_MAX_DISTANCE,
    DEFAULT_NEUTRAL_DISTANCE,
    FEATURE_NAMES,
    encode_request,
    encode_scalar_features,
    get_feature_names,
)
from smart_campus.preprocessing.validator import RequestPreprocessor

__all__ = [
    "RequestPreprocessor",
    "encode_request",
    "encode_scalar_features",
    "get_feature_names",
    "FEATURE_NAMES",
    "DEFAULT_CONFIGURED_MAX_DISTANCE",
    "DEFAULT_NEUTRAL_DISTANCE",
]
