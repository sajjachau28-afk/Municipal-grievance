
from pathlib import Path
import json
import joblib
import pandas as pd
import sklearn

from sklearn.feature_extraction.text import TfidfVectorizer
from sklearn.pipeline import Pipeline, FeatureUnion
from sklearn.linear_model import LogisticRegression
from sklearn.metrics import (
    accuracy_score,
    precision_score,
    recall_score,
    f1_score,
    classification_report,
    confusion_matrix
)

ROOT = Path(__file__).resolve().parents[2]
REPORT_DIR = ROOT / "ml" / "reports" / "final_combined_model"
MODEL_DIR = ROOT / "ml" / "models"

REPORT_DIR.mkdir(parents=True, exist_ok=True)
MODEL_DIR.mkdir(parents=True, exist_ok=True)

TRAIN_PATH = ROOT / "ml" / "reports" / "model_train.csv"
VALIDATION_PATH = ROOT / "ml" / "reports" / "validation.csv"
TEST_PATH = ROOT / "ml" / "reports" / "final_test.csv"

CANDIDATE_PATH = MODEL_DIR / "grievance_classifier_combined_candidate.joblib"

# Load training and validation data for final model fitting.
train = pd.read_csv(TRAIN_PATH).fillna("")
validation = pd.read_csv(VALIDATION_PATH).fillna("")

# Load the holdout test set only for final evaluation.
test = pd.read_csv(TEST_PATH).fillna("")

fit_data = pd.concat([train, validation], ignore_index=True)

X_fit = fit_data["cleaned_text"].astype(str)
y_fit = fit_data["category"].astype(str)

X_test = test["cleaned_text"].astype(str)
y_test = test["category"].astype(str)

# Reproduce the combined TF-IDF configuration used in validation.
word_features = TfidfVectorizer(
    analyzer="word",
    ngram_range=(1, 2),
    min_df=2,
    max_features=100000,
    sublinear_tf=True,
    token_pattern=r"(?u)\b\w+\b"
)

character_features = TfidfVectorizer(
    analyzer="char",
    ngram_range=(2, 5),
    min_df=2,
    max_features=100000,
    sublinear_tf=True
)

combined_features = FeatureUnion([
    ("word", word_features),
    ("character", character_features)
])

pipeline = Pipeline([
    ("tfidf", combined_features),
    ("classifier", LogisticRegression(
        class_weight="balanced",
        max_iter=3000
    ))
])

print("Fitting combined TF-IDF + Logistic Regression...")
print("Training rows:", len(train))
print("Validation rows:", len(validation))
print("Total fitting rows:", len(fit_data))

pipeline.fit(X_fit, y_fit)

print("Evaluating on the existing holdout test set...")
predictions = pipeline.predict(X_test)

metrics = {
    "model": "Combined TF-IDF + Logistic Regression",
    "training_rows": len(fit_data),
    "test_rows": len(test),
    "accuracy": float(accuracy_score(y_test, predictions)),
    "macro_precision": float(
        precision_score(y_test, predictions, average="macro", zero_division=0)
    ),
    "macro_recall": float(
        recall_score(y_test, predictions, average="macro", zero_division=0)
    ),
    "macro_f1": float(
        f1_score(y_test, predictions, average="macro", zero_division=0)
    ),
    "sklearn_version": sklearn.__version__
}

# Save metrics.
with open(REPORT_DIR / "test_metrics.json", "w", encoding="utf-8") as f:
    json.dump(metrics, f, indent=4)

# Save classification report.
report = classification_report(
    y_test,
    predictions,
    output_dict=True,
    zero_division=0
)

pd.DataFrame(report).transpose().to_csv(
    REPORT_DIR / "classification_report.csv"
)

# Save confusion matrix.
labels = sorted(y_test.unique())
matrix = confusion_matrix(y_test, predictions, labels=labels)

pd.DataFrame(
    matrix,
    index=labels,
    columns=labels
).to_csv(REPORT_DIR / "confusion_matrix.csv")

# Save individual predictions for error analysis.
prediction_output = pd.DataFrame({
    "complaint_id": test["complaint_id"],
    "complaint_text": test["complaint_text"],
    "language": test["language"],
    "actual_category": y_test,
    "predicted_category": predictions,
    "correct": y_test.to_numpy() == predictions
})

prediction_output.to_csv(
    REPORT_DIR / "test_predictions.csv",
    index=False
)

# Save a separate candidate model bundle.
bundle = {
    "pipeline": pipeline,
    "labels": sorted(y_fit.unique()),
    "text_column": "cleaned_text",
    "label_column": "category",
    "model_name": "Combined TF-IDF + Logistic Regression",
    "sklearn_version": sklearn.__version__
}

joblib.dump(bundle, CANDIDATE_PATH)

print("\n========== FINAL CANDIDATE TEST RESULTS ==========")
for key, value in metrics.items():
    if isinstance(value, float):
        print(f"{key}: {value:.4f} ({value * 100:.2f}%)")
    else:
        print(f"{key}: {value}")

print("\nCandidate model saved to:", CANDIDATE_PATH)
print("Evaluation reports saved to:", REPORT_DIR)
