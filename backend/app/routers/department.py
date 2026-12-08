
from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy.orm import Session

from app.database import get_db
from app.models.user import User
from app.models.complaint import Complaint
from app.models.status_history import ComplaintStatusHistory
from app.core.dependencies import get_current_user
from app.schemas.department import (
    DepartmentComplaintResponse,
    ComplaintStatusUpdate,
    StatusHistoryResponse,
    DepartmentDashboardStats
)

router = APIRouter(
    prefix="/api/department",
    tags=["Department Dashboard"]
)


def get_department_user(
    current_user: User = Depends(get_current_user)
):
    if current_user.role != "department":
        raise HTTPException(
            status_code=403,
            detail="Department access required."
        )

    if not current_user.department:
        raise HTTPException(
            status_code=403,
            detail="No department is assigned to this account."
        )

    return current_user


def department_complaint_query(
    db: Session,
    department_user: User
):
    # Manual-review complaints are deliberately excluded.
    # Admin must classify and assign them first.
    return db.query(Complaint).filter(
        Complaint.department == department_user.department,
        Complaint.review_required.is_(False)
    )


@router.get("/stats", response_model=DepartmentDashboardStats)
def get_department_stats(
    db: Session = Depends(get_db),
    department_user: User = Depends(get_department_user)
):
    query = department_complaint_query(db, department_user)

    return {
        "total": query.count(),
        "pending": query.filter(
            Complaint.status.in_(["Submitted", "Assigned"])
        ).count(),
        "in_progress": query.filter(
            Complaint.status == "In Progress"
        ).count(),
        "resolved": query.filter(
            Complaint.status == "Resolved"
        ).count(),
        "rejected": query.filter(
            Complaint.status == "Rejected"
        ).count()
    }


@router.get("/complaints", response_model=list[DepartmentComplaintResponse])
def get_department_complaints(
    status: str | None = Query(default=None),
    search: str | None = Query(default=None, max_length=100),
    db: Session = Depends(get_db),
    department_user: User = Depends(get_department_user)
):
    query = department_complaint_query(db, department_user)

    if status:
        query = query.filter(Complaint.status == status)

    if search:
        term = f"%{search.strip()}%"
        query = query.filter(
            (Complaint.complaint_id.ilike(term)) |
            (Complaint.complaint_text.ilike(term)) |
            (Complaint.address.ilike(term))
        )

    return query.order_by(Complaint.created_at.desc()).all()


@router.get(
    "/complaints/{complaint_id}",
    response_model=DepartmentComplaintResponse
)
def get_department_complaint(
    complaint_id: str,
    db: Session = Depends(get_db),
    department_user: User = Depends(get_department_user)
):
    complaint = department_complaint_query(
        db, department_user
    ).filter(
        Complaint.complaint_id == complaint_id
    ).first()

    if not complaint:
        raise HTTPException(
            status_code=404,
            detail="Complaint not found in your department."
        )

    return complaint


@router.patch(
    "/complaints/{complaint_id}/status",
    response_model=DepartmentComplaintResponse
)
def update_complaint_status(
    complaint_id: str,
    data: ComplaintStatusUpdate,
    db: Session = Depends(get_db),
    department_user: User = Depends(get_department_user)
):
    complaint = department_complaint_query(
        db, department_user
    ).filter(
        Complaint.complaint_id == complaint_id
    ).first()

    if not complaint:
        raise HTTPException(
            status_code=404,
            detail="Complaint not found in your department."
        )

    if complaint.status in ["Resolved", "Rejected"]:
        raise HTTPException(
            status_code=400,
            detail="This complaint is already closed."
        )

    if data.status == "Rejected" and not (
        data.remarks and data.remarks.strip()
    ):
        raise HTTPException(
            status_code=400,
            detail="A rejection reason is required."
        )

    if data.status == "Resolved" and not (
        data.remarks and data.remarks.strip()
    ):
        raise HTTPException(
            status_code=400,
            detail="Resolution remarks are required."
        )

    previous_status = complaint.status
    complaint.status = data.status

    if data.status == "Rejected":
        complaint.rejection_reason = data.remarks.strip()

    elif data.status == "Resolved":
        complaint.resolution_remarks = data.remarks.strip()

    history = ComplaintStatusHistory(
        complaint_id=complaint.id,
        changed_by=department_user.id,
        previous_status=previous_status,
        new_status=data.status,
        remarks=data.remarks.strip() if data.remarks else None
    )

    try:
        db.add(history)
        db.commit()
        db.refresh(complaint)
    except Exception:
        db.rollback()
        raise HTTPException(
            status_code=500,
            detail="Could not update complaint status."
        )

    # Notifications will be connected to backend status changes
    # after an email/SMS provider is configured.
    return complaint


@router.get(
    "/complaints/{complaint_id}/history",
    response_model=list[StatusHistoryResponse]
)
def get_department_complaint_history(
    complaint_id: str,
    db: Session = Depends(get_db),
    department_user: User = Depends(get_department_user)
):
    complaint = department_complaint_query(
        db, department_user
    ).filter(
        Complaint.complaint_id == complaint_id
    ).first()

    if not complaint:
        raise HTTPException(
            status_code=404,
            detail="Complaint not found in your department."
        )

    return (
        db.query(ComplaintStatusHistory)
        .filter(ComplaintStatusHistory.complaint_id == complaint.id)
        .order_by(ComplaintStatusHistory.created_at.asc())
        .all()
    )
