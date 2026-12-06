
from datetime import datetime
from typing import Literal

from pydantic import BaseModel, ConfigDict, Field


class DepartmentComplaintResponse(BaseModel):
    complaint_id: str
    complaint_text: str
    language: str
    address: str
    latitude: float
    longitude: float
    predicted_category: str | None
    model_score: float | None
    priority: str | None
    department: str | None
    status: str
    rejection_reason: str | None
    resolution_remarks: str | None
    created_at: datetime

    model_config = ConfigDict(from_attributes=True)


class ComplaintStatusUpdate(BaseModel):
    status: Literal["Assigned", "In Progress", "Resolved", "Rejected"]
    remarks: str | None = Field(default=None, max_length=2000)


class StatusHistoryResponse(BaseModel):
    previous_status: str | None
    new_status: str
    remarks: str | None
    created_at: datetime

    model_config = ConfigDict(from_attributes=True)


class DepartmentDashboardStats(BaseModel):
    total: int
    pending: int
    in_progress: int
    resolved: int
    rejected: int
