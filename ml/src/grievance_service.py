
from pathlib import Path
import sys

PROJECT_ROOT = Path(__file__).resolve().parents[2]
sys.path.insert(0, str(PROJECT_ROOT))

from ml.src.predict import predict_complaint
from ml.src.routing import determine_priority, allocate_department


def process_complaint(text: str):
    if not isinstance(text, str) or not text.strip():
        raise ValueError("Complaint text cannot be empty.")

    prediction = predict_complaint(text)

    category = prediction["predicted_category"]
    review_required = prediction["review_required"]

    # Avoid automatic department assignment for low-confidence predictions.
    department = (
        "Manual Review Required"
        if review_required
        else allocate_department(category)
    )

    return {
        "complaint_text": text,
        "predicted_category": category,
        "model_score": prediction["model_score"],
        "review_required": review_required,
        "priority": determine_priority(text),
        "department": department,
        "status": "Submitted"
    }
