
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

TRAIN_PATH = ROOT / "ml" / "reports" / "model_train_augmented.csv"
VALIDATION_PATH = ROOT / "ml" / "reports" / "validation.csv"

REPORT_DIR = ROOT / "ml" / "reports" / "augmented_candidate"
MODEL_PATH = ROOT / "ml" / "models" / "grievance_classifier_augmented_candidate.joblib"

REPORT_DIR.mkdir(parents=True, exist_ok=True)

# Load augmented training data and existing validation data.
train = pd.read_csv(TRAIN_PATH).fillna("")
validation = pd.read_csv(VALIDATION_PATH).fillna("")

X_train = train["cleaned_text"].astype(str)
y_train = train["category"].astype(str)

X_val = validation["cleaned_text"].astype(str)
y_val = validation["category"].astype(str)

# Same combined TF-IDF configuration as the existing model.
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

print("Training augmented combined model...")
print("Training rows:", len(train))
print("Validation rows:", len(validation))

pipeline.fit(X_train, y_train)

# Evaluate only on validation data.
predictions = pipeline.predict(X_val)

metrics = {
    "model": "Combined TF-IDF + Logistic Regression (augmented)",
    "training_rows": len(train),
    "validation_rows": len(validation),
    "accuracy": float(accuracy_score(y_val, predictions)),
    "macro_precision": float(
        precision_score(y_val, predictions, average="macro", zero_division=0)
    ),
    "macro_recall": float(
        recall_score(y_val, predictions, average="macro", zero_division=0)
    ),
    "macro_f1": float(
        f1_score(y_val, predictions, average="macro", zero_division=0)
    ),
    "sklearn_version": sklearn.__version__
}

with open(REPORT_DIR / "validation_metrics.json", "w", encoding="utf-8") as f:
    json.dump(metrics, f, indent=4)

# Classification report.
report = classification_report(
    y_val,
    predictions,
    output_dict=True,
    zero_division=0
)

pd.DataFrame(report).transpose().to_csv(
    REPORT_DIR / "classification_report.csv"
)

# Confusion matrix.
labels = sorted(y_val.unique())
matrix = confusion_matrix(y_val, predictions, labels=labels)

pd.DataFrame(
    matrix,
    index=labels,
    columns=labels
).to_csv(REPORT_DIR / "confusion_matrix.csv")

# Save validation predictions for error analysis.
pd.DataFrame({
    "complaint_id": validation["complaint_id"],
    "complaint_text": validation["complaint_text"],
    "language": validation["language"],
    "actual_category": y_val,
    "predicted_category": predictions,
    "correct": y_val.to_numpy() == predictions
}).to_csv(
    REPORT_DIR / "validation_predictions.csv",
    index=False
)

# Language-wise evaluation.
language_results = []

for language in sorted(validation["language"].astype(str).unique()):
    mask = validation["language"].astype(str) == language

    language_results.append({
        "language": language,
        "samples": int(mask.sum()),
        "accuracy": float(accuracy_score(y_val[mask], predictions[mask])),
        "macro_f1": float(
            f1_score(y_val[mask], predictions[mask],
                     average="macro", zero_division=0)
        )
    })

pd.DataFrame(language_results).to_csv(
    REPORT_DIR / "language_wise_metrics.csv",
    index=False
)

# Save candidate separately; do not replace the active model.
bundle = {
    "pipeline": pipeline,
    "labels": sorted(y_train.unique()),
    "text_column": "cleaned_text",
    "label_column": "category",
    "model_name": "Combined TF-IDF + Logistic Regression (augmented)",
    "sklearn_version": sklearn.__version__
}

joblib.dump(bundle, MODEL_PATH)

print("\n========== AUGMENTED MODEL VALIDATION RESULTS ==========")

for key, value in metrics.items():
    if isinstance(value, float):
        print(f"{key}: {value:.4f} ({value * 100:.2f}%)")
    else:
        print(f"{key}: {value}")

print("\nLanguage-wise results:")
print(pd.DataFrame(language_results).to_string(index=False))

print("\nCandidate saved to:", MODEL_PATH)
print("Reports saved to:", REPORT_DIR)
print("\nFinal-test data was NOT loaded or used.")
