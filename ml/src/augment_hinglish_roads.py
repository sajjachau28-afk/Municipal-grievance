
from pathlib import Path
import sys
import pandas as pd

ROOT = Path(__file__).resolve().parents[2]
sys.path.insert(0, str(ROOT))

from nlp.preprocess import clean_text

SOURCE = ROOT / "ml/reports/model_train.csv"
OUTPUT = ROOT / "ml/reports/model_train_augmented.csv"

new_complaints = [
    "Road par bahut saare potholes hain.",
    "Sadak par bade bade gaddhe hain, please repair karwa dijiye.",
    "Hamare area ki road poori tarah toot gayi hai.",
    "Gaddhon ki wajah se bike chalana bahut mushkil ho gaya hai.",
    "Road ki surface uneven hai aur gaadi ko bahut jhatke lagte hain.",
    "Sadak par jagah jagah gaddhe ban gaye hain.",
    "Potholes ki wajah se traffic slow ho raha hai.",
    "Hamari colony ki road ki halat bahut kharab hai.",
    "Road par itne gaddhe hain ki paidal chalna bhi mushkil hai.",
    "Road repair ka kaam adhura chhod diya gaya hai.",
    "Sadak kharab hone ki wajah se accidents ka risk badh gaya hai.",
    "Barish ke baad road par bade gaddhe ho gaye hain.",
    "Main road par potholes ki wajah se vehicles ko dikkat ho rahi hai.",
    "Road ka tar nikal gaya hai aur jagah jagah pathar dikh rahe hain.",
    "Gaddhon se bachne ke liye gaadiyan wrong side se ja rahi hain.",
    "Hamare yahan road abhi tak properly repair nahi hui hai.",
    "Sadak par khadde hone ki wajah se daily commute mein problem hoti hai.",
    "Road khodne ke baad use wapas theek nahi kiya gaya.",
    "Potholes bahut deep hain aur two-wheelers ke liye dangerous hain.",
    "Please hamare area ki damaged road ko jaldi repair karwayein.",
]

df = pd.read_csv(SOURCE).fillna("")

# Generate IDs that do not collide with existing records.
existing_ids = set(df["complaint_id"].astype(str))
numeric_ids = [
    int(x.split("_")[-1])
    for x in existing_ids
    if x.startswith("COMP_") and x.split("_")[-1].isdigit()
]
next_complaint_id = max(numeric_ids, default=0) + 1

# Use new group IDs, separate from all existing groups.
next_group_id = int(pd.to_numeric(df["group_id"], errors="coerce").max()) + 1

rows = []

for i, complaint in enumerate(new_complaints):
    rows.append({
        "complaint_id": f"COMP_{next_complaint_id + i:04d}",
        "complaint_text": complaint,
        "category": "Roads & Potholes",
        "language": "Hinglish",
        "source_type": "synthetic_generated",
        "source_reference": "manual_targeted_augmentation_v1",
        "cleaned_text": clean_text(complaint),
        "group_id": next_group_id + i,
        "strata": "Roads & Potholes__Hinglish",
    })

augmented = pd.concat([df, pd.DataFrame(rows)], ignore_index=True)
augmented.to_csv(OUTPUT, index=False, encoding="utf-8-sig")

print("Original training rows:", len(df))
print("Added rows:", len(rows))
print("Augmented training rows:", len(augmented))
print("New Hinglish Roads & Potholes rows:")
print(
    augmented[
        (augmented["category"] == "Roads & Potholes")
        & (augmented["language"] == "Hinglish")
    ].shape[0]
)
print("\nSaved to:", OUTPUT)
