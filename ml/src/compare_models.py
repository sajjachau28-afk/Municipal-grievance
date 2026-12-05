
from pathlib import Path
import json
import sys

import pandas as pd
from sklearn.feature_extraction.text import TfidfVectorizer
from sklearn.pipeline import Pipeline, FeatureUnion
from sklearn.linear_model import LogisticRegression
from sklearn.svm import LinearSVC
from sklearn.metrics import (
    accuracy_score,
    precision_score,
    recall_score,
    f1_score,
    classification_report,
    confusion_matrix
)

ROOT = Path(__file__).resolve().parents[2]

TRAIN_PATH = ROOT / "ml" / "reports" / "model_train.csv"
VALIDATION_PATH = ROOT / "ml" / "reports" / "validation.csv"
REPORT_DIR = ROOT / "ml" / "reports" / "model_comparison"

REPORT_DIR.mkdir(parents=True, exist_ok=True)

TEXT_COL = "cleaned_text"
LABEL_COL = "category"
LANGUAGE_COL = "language"

# Load only training and validation data.
train = pd.read_csv(TRAIN_PATH).fillna("")
validation = pd.read_csv(VALIDATION_PATH).fillna("")

X_train = train[TEXT_COL].astype(str)
y_train = train[LABEL_COL].astype(str)

X_val = validation[TEXT_COL].astype(str)
y_val = validation[LABEL_COL].astype(str)

languages = validation[LANGUAGE_COL].astype(str)

# Feature extraction configurations.
def make_features(feature_type):
    word = TfidfVectorizer(
        analyzer="word",
        ngram_range=(1, 2),
        min_df=2,
        max_features=100000,
        sublinear_tf=True,
        token_pattern=r"(?u)\b\w+\b"
    )

    char = TfidfVectorizer(
        analyzer="char",
        ngram_range=(2, 5),
        min_df=2,
        max_features=100000,
        sublinear_tf=True
    )

    if feature_type == "word":
        return word

    if feature_type == "character":
        return char

    if feature_type == "combined":
        return FeatureUnion([
            ("word", word),
            ("character", char)
        ])

    raise ValueError(f"Unknown feature type: {feature_type}")


def make_classifier(model_type):
    if model_type == "Logistic Regression":
        return LogisticRegression(
            class_weight="balanced",
            max_iter=3000
        )

    if model_type == "Linear SVM":
        return LinearSVC(
            class_weight="balanced",
            max_iter=5000,
            random_state=42
        )

    raise ValueError(f"Unknown model: {model_type}")


feature_types = ["word", "character", "combined"]
model_types = ["Logistic Regression", "Linear SVM"]

summary = []
language_results = []

for feature_type in feature_types:
    for model_type in model_types:
        name = f"{feature_type}_{model_type.lower().replace(' ', '_')}"

        print(f"\nTraining: {name}")

        pipeline = Pipeline([
            ("tfidf", make_features(feature_type)),
            ("classifier", make_classifier(model_type))
        ])

        pipeline.fit(X_train, y_train)
        predictions = pipeline.predict(X_val)

        metrics = {
            "configuration": name,
            "features": feature_type,
            "classifier": model_type,
            "accuracy": accuracy_score(y_val, predictions),
            "macro_precision": precision_score(
                y_val, predictions, average="macro", zero_division=0
            ),
            "macro_recall": recall_score(
                y_val, predictions, average="macro", zero_division=0
            ),
            "macro_f1": f1_score(
                y_val, predictions, average="macro", zero_division=0
            )
        }

        summary.append(metrics)

        # Overall classification report.
        report = classification_report(
            y_val,
            predictions,
            output_dict=True,
            zero_division=0
        )

        pd.DataFrame(report).transpose().to_csv(
            REPORT_DIR / f"{name}_classification_report.csv"
        )

        # Confusion matrix.
        labels = sorted(y_val.unique())

        matrix = confusion_matrix(
            y_val,
            predictions,
            labels=labels
        )

        pd.DataFrame(
            matrix,
            index=labels,
            columns=labels
        ).to_csv(REPORT_DIR / f"{name}_confusion_matrix.csv")

        # Save validation predictions for error analysis.
        pd.DataFrame({
            "complaint_id": validation["complaint_id"],
            "actual_category": y_val,
            "predicted_category": predictions,
            "language": languages,
            "correct": y_val.to_numpy() == predictions
        }).to_csv(
            REPORT_DIR / f"{name}_predictions.csv",
            index=False
        )

        # Language-wise evaluation.
        for language in sorted(languages.unique()):
            mask = languages == language

            language_f1 = f1_score(
                y_val[mask],
                predictions[mask],
                average="macro",
                zero_division=0
            )

            language_results.append({
                "configuration": name,
                "language": language,
                "accuracy": accuracy_score(
                    y_val[mask], predictions[mask]
                ),
                "macro_f1": language_f1,
                "samples": int(mask.sum())
            })

        print(
            f"Accuracy: {metrics['accuracy']:.4f} | "
            f"Macro F1: {metrics['macro_f1']:.4f}"
        )

# Save comparison results.
summary_df = pd.DataFrame(summary).sort_values(
    "macro_f1", ascending=False
)

language_df = pd.DataFrame(language_results)

summary_df.to_csv(
    REPORT_DIR / "overall_comparison.csv",
    index=False
)

language_df.to_csv(
    REPORT_DIR / "language_wise_comparison.csv",
    index=False
)

with open(REPORT_DIR / "comparison_summary.json", "w",
          encoding="utf-8") as file:
    json.dump(
        summary_df.to_dict(orient="records"),
        file,
        indent=4
    )

print("\n========== OVERALL COMPARISON ==========")
print(summary_df.to_string(index=False))

print("\n========== LANGUAGE-WISE MACRO F1 ==========")
print(
    language_df.pivot(
        index="configuration",
        columns="language",
        values="macro_f1"
    ).round(4).to_string()
)

print("\nReports saved to:", REPORT_DIR)
print("\nFinal-test data was not loaded or used.")
