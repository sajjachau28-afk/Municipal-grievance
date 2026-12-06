
from datetime import datetime
from typing import Literal

from pydantic import BaseModel, Field, ConfigDict


class ComplaintCreate(BaseModel):
    complaint_text: str = Field(min_length=5, max_length=5000)

    language: Literal["English", "Hindi", "Hinglish"]

    address: str = Field(min_length=3, max_length=500)

    latitude: float = Field(ge=-90, le=90)
    longitude: float = Field(ge=-180, le=180)


class ComplaintCitizenResponse(BaseModel):
    complaint_id: str
    complaint_text: str
    language: str
    address: str
    latitude: float
    longitude: float
    status: str
    created_at: datetime

    model_config = ConfigDict(from_attributes=True)


class ComplaintAdminResponse(ComplaintCitizenResponse):
    predicted_category: str | None = None
    model_score: float | None = None
    review_required: bool
    priority: str | None = None
    department: str | None = None
    rejection_reason: str | None = None
    resolution_remarks: str | None = None

    model_config = ConfigDict(from_attributes=True)
