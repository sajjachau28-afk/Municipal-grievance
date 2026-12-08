
from datetime import date, datetime, time
from typing import Optional

from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy import func
from sqlalchemy.orm import Session

from app.database import get_db
from app.models.user import User
from app.models.complaint import Complaint
from app.core.dependencies import get_current_user
from app.schemas.admin import (
    ManualClassificationRequest,
    StaffAccountCreate,
    StaffAccountStatusUpdate,
    StaffAccountResponse,
)


router = APIRouter(prefix="/api/admin", tags=["Admin"])


CATEGORY_DEPARTMENTS = {
    "Waste & Sanitation": "Waste Management Department",
    "Roads & Potholes": "Roads and Infrastructure Department",
    "Water Supply": "Water Supply Department",
    "Drainage & Sewage": "Drainage and Sewerage Department",
    "Streetlights": "Electrical / Streetlight Department",
    "Parks & Public Spaces": "Parks and Public Spaces Department",
    "Public Health & Hygiene": "Public Health Department",
    "Municipal Certificates": "Municipal Administration Department",
}


VALID_DEPARTMENTS = {
    "Waste Management Department",
    "Roads and Infrastructure Department",
    "Water Supply Department",
    "Drainage and Sewerage Department",
    "Electrical / Streetlight Department",
    "Parks and Public Spaces Department",
    "Public Health Department",
    "Municipal Administration Department",
}


def get_admin_user(
    current_user: User = Depends(get_current_user)
):
    if current_user.role != "admin":
        raise HTTPException(
            status_code=403,
            detail="Admin access required."
        )
    return current_user


# --------------------------------------------------
# DASHBOARD STATISTICS
# --------------------------------------------------

@router.get("/stats")
def get_admin_stats(
    db: Session = Depends(get_db),
    admin: User = Depends(get_admin_user)
):
    total = db.query(Complaint).count()

    pending = db.query(Complaint).filter(
        Complaint.status.in_(["Submitted", "Assigned"])
    ).count()

    in_progress = db.query(Complaint).filter(
        Complaint.status == "In Progress"
    ).count()

    resolved = db.query(Complaint).filter(
        Complaint.status == "Resolved"
    ).count()

    rejected = db.query(Complaint).filter(
        Complaint.status == "Rejected"
    ).count()

    manual_review = db.query(Complaint).filter(
        Complaint.review_required.is_(True)
    ).count()

    department_counts = (
        db.query(
            Complaint.department,
            func.count(Complaint.id)
        )
        .filter(Complaint.review_required.is_(False))
        .group_by(Complaint.department)
        .all()
    )

    return {
        "total": total,
        "pending": pending,
        "in_progress": in_progress,
        "resolved": resolved,
        "rejected": rejected,
        "manual_review": manual_review,
        "department_wise": {
            department: count
            for department, count in department_counts
        }
    }


# --------------------------------------------------
# COMPLAINT QUERY AND RESPONSE
# --------------------------------------------------

def admin_complaint_query(
    db: Session,
    search: Optional[str] = None,
    complaint_id: Optional[str] = None,
    category: Optional[str] = None,
    language: Optional[str] = None,
    priority: Optional[str] = None,
    status: Optional[str] = None,
    date_from: Optional[date] = None,
    date_to: Optional[date] = None
):
    query = db.query(Complaint)

    if complaint_id:
        query = query.filter(
            Complaint.complaint_id.ilike(f"%{complaint_id}%")
        )

    if search:
        term = f"%{search}%"
        query = query.filter(
            (Complaint.complaint_id.ilike(term)) |
            (Complaint.complaint_text.ilike(term)) |
            (Complaint.address.ilike(term))
        )

    if category:
        query = query.filter(
            Complaint.predicted_category == category
        )

    if language:
        query = query.filter(
            Complaint.language == language
        )

    if priority:
        query = query.filter(
            Complaint.priority == priority
        )

    if status:
        query = query.filter(
            Complaint.status == status
        )

    if date_from:
        query = query.filter(
            Complaint.created_at >= datetime.combine(
                date_from, time.min
            )
        )

    if date_to:
        query = query.filter(
            Complaint.created_at <= datetime.combine(
                date_to, time.max
            )
        )

    return query.order_by(Complaint.created_at.desc())


def admin_complaint_response(complaint: Complaint):
    return {
        "complaint_id": complaint.complaint_id,
        "complaint_text": complaint.complaint_text,
        "language": complaint.language,
        "address": complaint.address,
        "latitude": complaint.latitude,
        "longitude": complaint.longitude,
        "predicted_category": complaint.predicted_category,
        "model_score": complaint.model_score,
        "review_required": complaint.review_required,
        "priority": complaint.priority,
        "department": complaint.department,
        "status": complaint.status,
        "rejection_reason": complaint.rejection_reason,
        "resolution_remarks": complaint.resolution_remarks,
        "created_at": complaint.created_at
    }


# --------------------------------------------------
# COMPLAINT MANAGEMENT
# --------------------------------------------------

@router.get("/complaints")
def get_all_complaints(
    search: Optional[str] = Query(None),
    complaint_id: Optional[str] = Query(None),
    category: Optional[str] = Query(None),
    language: Optional[str] = Query(None),
    priority: Optional[str] = Query(None),
    status: Optional[str] = Query(None),
    date_from: Optional[date] = Query(None),
    date_to: Optional[date] = Query(None),
    db: Session = Depends(get_db),
    admin: User = Depends(get_admin_user)
):
    if date_from and date_to and date_from > date_to:
        raise HTTPException(
            status_code=400,
            detail="date_from cannot be after date_to."
        )

    complaints = admin_complaint_query(
        db,
        search,
        complaint_id,
        category,
        language,
        priority,
        status,
        date_from,
        date_to
    ).all()

    return [
        admin_complaint_response(complaint)
        for complaint in complaints
    ]


@router.get("/complaints/{complaint_id}")
def get_admin_complaint(
    complaint_id: str,
    db: Session = Depends(get_db),
    admin: User = Depends(get_admin_user)
):
    complaint = db.query(Complaint).filter(
        Complaint.complaint_id == complaint_id
    ).first()

    if not complaint:
        raise HTTPException(
            status_code=404,
            detail="Complaint not found."
        )

    return admin_complaint_response(complaint)


@router.get("/manual-review")
def get_manual_review_complaints(
    search: Optional[str] = Query(None),
    db: Session = Depends(get_db),
    admin: User = Depends(get_admin_user)
):
    query = db.query(Complaint).filter(
        Complaint.review_required.is_(True)
    )

    if search:
        term = f"%{search}%"
        query = query.filter(
            (Complaint.complaint_id.ilike(term)) |
            (Complaint.complaint_text.ilike(term)) |
            (Complaint.address.ilike(term))
        )

    complaints = query.order_by(
        Complaint.created_at.desc()
    ).all()

    return {
        "total": len(complaints),
        "complaints": [
            admin_complaint_response(complaint)
            for complaint in complaints
        ]
    }


@router.patch("/complaints/{complaint_id}/classify")
def manually_classify_complaint(
    complaint_id: str,
    data: ManualClassificationRequest,
    db: Session = Depends(get_db),
    admin: User = Depends(get_admin_user)
):
    complaint = db.query(Complaint).filter(
        Complaint.complaint_id == complaint_id
    ).first()

    if not complaint:
        raise HTTPException(
            status_code=404,
            detail="Complaint not found."
        )

    if not complaint.review_required:
        raise HTTPException(
            status_code=409,
            detail="This complaint does not require manual review."
        )

    department = CATEGORY_DEPARTMENTS[data.category]

    complaint.predicted_category = data.category
    complaint.department = department
    complaint.review_required = False

    try:
        db.commit()
        db.refresh(complaint)
    except Exception:
        db.rollback()
        raise HTTPException(
            status_code=500,
            detail="Unable to save manual classification."
        )

    return {
        "message": "Complaint classified and assigned successfully.",
        "complaint_id": complaint.complaint_id,
        "category": complaint.predicted_category,
        "department": complaint.department,
        "review_required": complaint.review_required
    }


# --------------------------------------------------
# ANALYTICS
# --------------------------------------------------

@router.get("/analytics")
def get_admin_analytics(
    db: Session = Depends(get_db),
    admin: User = Depends(get_admin_user)
):
    def get_distribution(column):
        results = (
            db.query(column, func.count(Complaint.id))
            .group_by(column)
            .all()
        )

        return {
            (value if value is not None else "Unassigned"): count
            for value, count in results
        }

    return {
        "category_distribution": get_distribution(
            Complaint.predicted_category
        ),
        "language_distribution": get_distribution(
            Complaint.language
        ),
        "priority_distribution": get_distribution(
            Complaint.priority
        ),
        "status_distribution": get_distribution(
            Complaint.status
        ),
        "department_distribution": get_distribution(
            Complaint.department
        )
    }


# --------------------------------------------------
# STAFF ACCOUNT MANAGEMENT
# --------------------------------------------------

@router.get(
    "/accounts",
    response_model=list[StaffAccountResponse]
)
def get_staff_accounts(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_admin_user),
):
    return (
        db.query(User)
        .filter(User.role.in_(["admin", "department"]))
        .order_by(User.created_at.desc())
        .all()
    )


@router.post(
    "/accounts",
    response_model=StaffAccountResponse
)
def create_staff_account(
    data: StaffAccountCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_admin_user),
):
    email = str(data.email).lower().strip()

    existing_user = db.query(User).filter(
        User.email == email
    ).first()

    if existing_user:
        raise HTTPException(
            status_code=409,
            detail="An account with this email already exists."
        )

    if data.role == "department":
        if (
            not data.department
            or data.department not in VALID_DEPARTMENTS
        ):
            raise HTTPException(
                status_code=400,
                detail="Select a valid department."
            )

    elif data.department:
        raise HTTPException(
            status_code=400,
            detail="Admin accounts must not be assigned to a department."
        )

    user = User(
        name=data.name.strip(),
        email=email,
        mobile=None,
        role=data.role,
        department=(
            data.department
            if data.role == "department"
            else None
        ),
        is_active=False,
        is_verified=False,
    )

    db.add(user)

    try:
        db.commit()
        db.refresh(user)
    except Exception:
        db.rollback()
        raise HTTPException(
            status_code=500,
            detail="Could not create the account."
        )

    return user


@router.patch(
    "/accounts/{user_id}/status",
    response_model=StaffAccountResponse
)
def update_staff_account_status(
    user_id: int,
    data: StaffAccountStatusUpdate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_admin_user),
):
    account = db.query(User).filter(
        User.id == user_id,
        User.role.in_(["admin", "department"])
    ).first()

    if not account:
        raise HTTPException(
            status_code=404,
            detail="Staff account not found."
        )

    if account.id == current_user.id and not data.is_active:
        raise HTTPException(
            status_code=400,
            detail="You cannot deactivate your own account."
        )

    if data.is_active and not account.is_verified:
        raise HTTPException(
            status_code=400,
            detail="The staff member must verify their email before activation."
        )

    account.is_active = data.is_active

    try:
        db.commit()
        db.refresh(account)
    except Exception:
        db.rollback()
        raise HTTPException(
            status_code=500,
            detail="Could not update the account status."
        )

    return account
