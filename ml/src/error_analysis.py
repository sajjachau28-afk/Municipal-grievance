
from pathlib import Path
import pandas as pd

ROOT = Path(__file__).resolve().parents[2]

train = pd.read_csv(ROOT / "ml/reports/model_train.csv").fillna("")
validation = pd.read_csv(ROOT / "ml/reports/validation.csv").fillna("")
test_predictions = pd.read_csv(
    ROOT / "ml/reports/final_combined_model/test_predictions.csv"
).fillna("")

expected = "Roads & Potholes"
predicted = "Public Health & Hygiene"

print("\n=== HINGLISH ROAD COMPLAINTS IN TRAINING DATA ===")

road_hinglish = train[
    (train["category"] == expected) &
    (train["language"] == "Hinglish")
]

print("Count:", len(road_hinglish))
print(road_hinglish[["complaint_text", "cleaned_text"]].head(15).to_string(index=False))

print("\n=== VALIDATION ERRORS FOR ROAD COMPLAINTS ===")

val_errors = pd.read_csv(
    ROOT / "ml/reports/model_comparison/combined_logistic_regression_predictions.csv"
).fillna("")

val_errors = val_errors[
    (val_errors["actual_category"] == expected) &
    (val_errors["predicted_category"] != expected)
]

print("Count:", len(val_errors))
print(val_errors.to_string(index=False))

print("\n=== FINAL HOLDOUT ERRORS FOR ROAD COMPLAINTS ===")

test_errors = test_predictions[
    (test_predictions["actual_category"] == expected) &
    (test_predictions["predicted_category"] != expected)
]

print("Count:", len(test_errors))
print(test_errors.to_string(index=False))

print("\n=== ALL TRAINING EXAMPLES PREDICTED AS PUBLIC HEALTH ===")

print(
    train[train["category"] == predicted][
        ["complaint_text", "cleaned_text"]
    ].head(10).to_string(index=False)
)
