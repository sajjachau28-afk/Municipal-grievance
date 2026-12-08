# Municipal Grievance Classification – ML Module

## 1. Overview

The ML module classifies municipal complaints written in English, Hindi (Devanagari) and Hinglish (Romanized Hindi) into one of eight predefined categories.

It uses a TF-IDF-based text classification pipeline with Logistic Regression. The predicted category is then used by the grievance service to allocate the complaint to a corresponding department.

Priority assignment is handled separately through rule-based logic.

## 2. Technology Stack

- Python
- Pandas
- Scikit-learn
- TF-IDF Vectorization
- Logistic Regression
- Joblib

## 3. Complaint Categories

The classifier predicts one of the following categories:

1. Waste & Sanitation
2. Roads & Potholes
3. Water Supply
4. Drainage & Sewage
5. Streetlights
6. Parks & Public Spaces
7. Public Health & Hygiene
8. Municipal Certificates

## 4. Model Architecture

The selected model uses a combined TF-IDF feature extraction approach:

- Word-level TF-IDF: captures word and word-pair patterns.
- Character-level TF-IDF: captures character sequences and spelling variations.
- Feature Union: combines word and character features.
- Logistic Regression: predicts the complaint category.

The preprocessing pipeline performs Unicode normalization, text cleaning, URL and mention removal, PII masking, whitespace normalization and lowercase conversion for Latin text. Devanagari characters are preserved.

The same preprocessing function is used during training and prediction.

## 5. Dataset and Training

The processed dataset contains 2,400 complaint records across eight categories and three language groups.

The dataset contains:
- 800 English complaints
- 800 Hindi complaints
- 800 Hinglish complaints
- 300 complaints per category

The data was divided into training, validation and final-test splits using group-aware separation to reduce overlap between similar and translated complaints.

The original split sizes were:
- Training: 1,563 records
- Validation: 366 records
- Final test: 471 records

Twenty targeted synthetic Hinglish road-related examples were subsequently added to the training data. The augmented training set contains 1,583 records.

The selected augmented model was evaluated on the existing validation set. The final-test set was not used to evaluate this augmented candidate.

## 6. Model Evaluation

### Augmented model – validation results

| Metric | Result |
| Accuracy | 92.62% |
| Macro Precision | 93.03% |
| Macro Recall | 92.94% |
| Macro F1-score | 92.76% |

### Language-wise validation performance

| Language | Macro F1-score |
| English | 89.04% |
| Hindi | 94.95% |
| Hinglish | 94.72% |

The augmented model was selected after comparing its validation performance with the original combined model and testing targeted Hinglish road complaints.

**Evaluation note:** The original combined model achieved 92.57% accuracy on the final-test set. This result belongs to the original model, not the augmented model. The augmented model's final-test performance has not yet been measured.

## 7. Department Allocation

The predicted category is mapped to a project-defined department:

| Category | Department |
| Waste & Sanitation | Waste Management Department |
| Roads & Potholes | Roads and Infrastructure Department |
| Water Supply | Water Supply Department |
| Drainage & Sewage | Drainage and Sewerage Department |
| Streetlights | Electrical Department |
| Parks & Public Spaces | Parks and Public Spaces Department |
| Public Health & Hygiene | Public Health Department |
| Municipal Certificates | Municipal Administration Department |

These are application-level mappings and should be aligned with the actual departments used by the municipality.

## 8. Priority Assignment and Manual Review

Priority is assigned separately from category prediction using rule-based phrase matching.

The supported priority levels are:
High
Normal

The current routing module includes predefined urgent expressions in:
English
Hindi
Hinglish

Examples of urgency indicators include emergency situations, accidents, injuries, flooding, overflowing drains, electrical hazards and contaminated drinking water.

The priority logic is implemented in ml/src/routing.py.

# Manual review

The prediction service uses a provisional review threshold of 0.40.

When the model score is below this threshold:
review_required is returned as true.

The department is set to Manual Review Required.
The complaint should be reviewed by an authorised person before automatic department routing.

A high-priority complaint must not be delayed merely because manual review is required. The backend should ensure prompt human triage of urgent complaints.

Important: The model score is not a calibrated probability of correctness. The 0.40 threshold is provisional and has not been independently validated.

## 9. Project Structure

ml/
├── models/
│   ├── grievance_classifier.joblib
│   └── grievance_classifier_before_augmentation.joblib
│
├── notebooks/
│   ├── 01_dataset_inspection.ipynb
│   └── 03_model_training.ipynb
│
├── reports/
│   ├── augmented_candidate/
│   ├── final_combined_model/
│   ├── model_comparison/
│   ├── model_train.csv
│   ├── model_train_augmented.csv
│   ├── validation.csv
│   ├── final_test.csv
│   └── full_dataset_label_audit.xlsx
│
├── src/
│   ├── augment_hinglish_roads.py
│   ├── compare_models.py
│   ├── error_analysis.py
│   ├── finalize_combined_model.py
│   ├── grievance_service.py
│   ├── predict.py
│   ├── routing.py
│   └── train_augmented_candidate.py
│
├── requirements.txt
└── README.md

nlp/
└── preprocess.py

## 10. Setup Instructions

Run commands from the project root directory.

Activate the virtual environment:

.venv\Scripts\Activate.ps1

Install the ML dependencies:

python -m pip install -r ml/requirements.txt

Ensure that the active model exists at:

ml/models/grievance_classifier.joblib


## 11. Prediction Usage

The prediction function is available in:

ml/src/predict.py

Example:

from ml.src.predict import predict_complaint

result = predict_complaint(
    "Road par bahut saare potholes hain"
)

print(result)

The prediction returns:

- `predicted_category`
- `model_score`
- `review_required`

The model score is the classifier's raw probability output and is not a calibrated probability of correctness.

## 12. Grievance Service Usage

The integrated service is available in:

ml/src/grievance_service.py

Example:

from ml.src.grievance_service import process_complaint

result = process_complaint(
    "There is no water supply in our area"
)

print(result)

The service returns:

- Original complaint text
- Predicted category
- Model score
- Review-required flag
- Priority
- Allocated department
- Initial complaint status

The initial status is `Submitted`.

## 13. Important Limitations

- The classifier predicts one category per complaint.

- Complaints containing multiple unrelated issues may require manual review or future multi-label classification.

- The dataset contains synthetic and translated examples, so results should not be interpreted as proof of performance on all real municipal complaints.

- English validation performance is lower than Hindi and Hinglish validation performance.

- Priority assignment relies on predefined phrase matching and may not identify every urgent expression.

- The review threshold is provisional and has not been independently calibrated.

- The model score is not a calibrated probability.

- The augmented model has not yet been evaluated on the final-test split.

- Department names and mappings are application-level definitions that may need adjustment for the actual municipality.


## 14. Future Improvements

- Expand and validate real-world multilingual complaint data.
- Improve urgent-complaint detection across English, Hindi and Hinglish.
- Evaluate the augmented model on a properly controlled test set.
- Improve handling of complaints containing multiple issues.
- Calibrate prediction confidence and validate the manual-review threshold.
- Monitor classification errors after integration.
- Improve classification performance on English complaints.
- Validate department mappings with municipal requirements.