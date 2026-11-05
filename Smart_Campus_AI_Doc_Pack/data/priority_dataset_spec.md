# Synthetic ANN Priority Dataset Specification

The assignment requires a Perceptron binary baseline and a four-class MLP but does not supply labeled training rows. Until real approved labels are supplied, generate a fixed-seed synthetic dataset. Make the data generator reproducible and keep the underlying synthetic label rule readable.

## Required columns

- `role_code`
- `request_type_code`
- `severity_score`
- `time_sensitivity_score`
- `crowd_level_score`
- `distance_score`
- `eligibility_signal_score`
- `priority_label` (`Urgent`, `High`, `Normal`, `Low`)
- `urgent_binary` (0 or 1)
- `provenance` (`synthetic_demo`)

The first seven columns must align to the input feature order in `docs/04_ANN_PRIORITY_SPEC.md`. The same encoder should be used at runtime. If generator records are stored in an alternate raw categorical form, encode them through the same shared function rather than independently duplicating mapping logic.

## Requirements

- Fixed random seed.
- Explicit score coefficients and thresholds.
- Enough examples per output class for a stratified train/test split.
- No personally identifying information.
- Display synthetic-data provenance in app and report.
- Evaluation metrics must be calculated against a held-out split, not copied into source code as fixed constants.
