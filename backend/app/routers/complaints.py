
from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from app.database import get_db
from app.models.user import User
from app.models.complaint import Complaint
from app.schemas.complaint import (
    ComplaintCreate,
    ComplaintCitizenResponse
)
from app.core.dependencies import get_current_citizen
from app.services.ml_service import classify_complaint

router = APIRouter(prefix="/api/complaints", tags=["Complaints"])


@router.post("/", response_model=ComplaintCitizenResponse, status_code=201)
def submit_complaint(
    data: ComplaintCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_citizen)
):
    try:
        # Run the existing ML classification and routing service.
        result = classify_complaint(data.complaint_text)

        complaint = Complaint(
            citizen_id=current_user.id,
            complaint_text=data.complaint_text.strip(),
            language=data.language,
            address=data.address.strip(),
            latitude=data.latitude,
            longitude=data.longitude,

            # Internal fields: never included in citizen response.
            predicted_category=result.get("predicted_category"),
            model_score=result.get("model_score"),
            review_required=result.get("review_required", False),
            priority=result.get("priority"),
            department=result.get("department"),
            status="Submitted"
        )

        db.add(complaint)
        db.commit()
        db.refresh(complaint)

        return complaint

    except Exception:
        db.rollback()
        raise HTTPException(
            status_code=500,
            detail="Complaint could not be submitted. Please try again."
        )


@router.get("/my", response_model=list[ComplaintCitizenResponse])
def get_my_complaints(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_citizen)
):
    complaints = (
        db.query(Complaint)
        .filter(Complaint.citizen_id == current_user.id)
        .order_by(Complaint.created_at.desc())
        .all()
    )

    return complaints


@router.get(
    "/my/{complaint_id}",
    response_model=ComplaintCitizenResponse
)
def get_my_complaint(
    complaint_id: str,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_citizen)
):
    complaint = (
        db.query(Complaint)
        .filter(
            Complaint.complaint_id == complaint_id,
            Complaint.citizen_id == current_user.id
        )
        .first()
    )

    if not complaint:
        raise HTTPException(
            status_code=404,
            detail="Complaint not found."
        )

    return complaint
