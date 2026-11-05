# 04 - ANN Priority Module Specification

## 1. Role and hard boundary

The ANN module estimates request urgency/priority. It must never grant eligibility, authorize a user, bypass rules, allocate a resource, or alter a Logic/KB result. The binary Perceptron is a baseline; the MLP is the operational multiclass classifier.

## 2. Model inputs

The source diagram shows seven inputs in this fixed order:

1. `role`
2. `request_type`
3. `severity`
4. `time_sensitivity`
5. `crowd_level`
6. `distance`
7. `eligibility_signal`

To match the diagram's seven scalar inputs, use one consistent, named encoding function for both training and inference. Recommended demo encoding:

| Feature | Encoding |
|---|---|
| role | Student=0.0, Instructor=0.5, Staff=1.0 |
| request_type | Navigation_Only=0.00, Eligibility_Check=0.25, Booking_or_Scheduling=0.50, Urgent_Service_Request=0.75, Full_Service_Request=1.00 |
| severity | low=0.00, medium=0.33, high=0.67, critical=1.00 |
| time_sensitivity | false=0.0, true=1.0 |
| crowd_level | low=0.0, moderate=0.5, high=1.0 |
| distance | clamp(distance / configured_max_distance, 0, 1), with `configured_max_distance` documented in config |
| eligibility_signal | ineligible=0.0, unknown=0.5, eligible=1.0 |

These scalar ordinal mappings are implementation choices needed to fit the diagram's seven-input drawing. They create artificial ordering for categorical fields, so the report must disclose the limitation. Use the same encoder on training and live requests. Eligibility signal is merely a prediction feature and is not trusted policy evidence.

## 3. Perceptron baseline

- Use `sklearn.linear_model.Perceptron` or an equivalently transparent implementation.
- Binary target: `urgent = 1` or `not_urgent = 0` based on the documented synthetic training-label rule.
- Output fields: predicted class, numeric label, model label `Perceptron (binary baseline)`, and prediction time if measured.
- Do not claim it is the production decision model.

## 4. MLP operational classifier

- Use `sklearn.neural_network.MLPClassifier`.
- Architecture should match the supplied concept diagram: hidden layer sizes `(4, 3)` and four output classes.
- Output classes: `Urgent`, `High`, `Normal`, `Low`.
- Recommended deterministic settings: fixed `random_state`; explicit max iteration; report convergence warnings; stratified train/test split when the generated dataset has sufficient members per class.
- Return predicted class, class probabilities where available, and evaluation metrics calculated on held-out synthetic data. Never hardcode metrics in the UI/report.

## 5. Training data policy

The assignment does not provide labeled priority examples. Build a deterministic synthetic dataset with a documented rule/score to generate labels or allow an educator to supply a CSV. Label the source `synthetic_demo`, describe the generation rule, and keep the random seed fixed. Never describe synthetic labels as historical campus data. Store the generator and schema alongside the CSV.

Suggested educational score (editable config):

```text
score = 0.10*role + 0.10*request_type + 0.25*severity
      + 0.20*time_sensitivity + 0.15*crowd_level
      + 0.15*distance + 0.05*eligibility_signal
```

Clip or normalize the score to [0, 1]. Example class thresholds can be `Urgent >= 0.75`, `High >= 0.55`, `Normal >= 0.30`, otherwise `Low`; the binary baseline is urgent when the same label rule yields `Urgent`. Put score coefficients and thresholds in configuration or one documented module, never duplicate them across files. Ensure the generated dataset has enough examples for all classes and test labels are not all one class.

## 6. Preprocessing and training evaluation

- Validate the feature vector has exactly seven finite values in the specified order.
- Use one shared encoder for training samples and runtime requests.
- Split data with a fixed seed and stratify if feasible.
- Report accuracy and per-class precision/recall/F1 or a classification report; do not optimize for a made-up target such as 99% accuracy.
- Unit tests should verify output classes, deterministic feature encoding, model state availability, and that prediction does not modify authorization fields.
- Avoid data leakage: train preprocessing only on the training split if any fitted scaling is introduced.

## 7. User-facing explanation

Show a sentence such as: “The MLP estimates this request as High priority. This is a triage estimate; eligibility and permission are checked separately by Logic / KB.” Include the model name and note that the model was trained on synthetic demo examples until real labels are available.
