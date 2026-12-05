from pathlib import Path
import sys
import joblib

PROJECT_ROOT = Path(__file__).resolve().parents[2]
sys.path.insert(0, str(PROJECT_ROOT))

from nlp.preprocess import clean_text

MODEL_PATH = PROJECT_ROOT / "ml" / "models" / "grievance_classifier.joblib"

_bundle = None


def load_model():
    global _bundle

    if _bundle is None:
        if not MODEL_PATH.exists():
            raise FileNotFoundError(f"Model not found: {MODEL_PATH}")

        _bundle = joblib.load(MODEL_PATH)

    return _bundle


def predict_complaint(text: str, review_threshold: float = 0.40):
    if not isinstance(text, str) or not text.strip():
        raise ValueError("Complaint text cannot be empty.")

    cleaned_text = clean_text(text)

    if not cleaned_text:
        raise ValueError("Complaint text is empty after preprocessing.")

    bundle = load_model()
    pipeline = bundle["pipeline"]

    probabilities = pipeline.predict_proba([cleaned_text])[0]
    classes = pipeline.named_steps["classifier"].classes_

    best_index = probabilities.argmax()
    category = str(classes[best_index])
    score = float(probabilities[best_index])

    return {
        "predicted_category": category,
        "model_score": round(score, 4),
        "review_required": score < review_threshold
    }


if __name__ == "__main__":
    examples = [
        "There is no water supply in our area",
        "Road par bahut saare potholes hain",
        "नाली का पानी घर में वापस आ रहा है"
    ]

    for complaint in examples:
        print("\nComplaint:", complaint)
        print(predict_complaint(complaint))