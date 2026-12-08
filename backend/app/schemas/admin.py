
from typing import Literal
from pydantic import BaseModel, EmailStr, Field


class ManualClassificationRequest(BaseModel):
    category: Literal[
        "Waste & Sanitation",
        "Roads & Potholes",
        "Water Supply",
        "Drainage & Sewage",
        "Streetlights",
        "Parks & Public Spaces",
        "Public Health & Hygiene",
        "Municipal Certificates"
    ]


class StaffAccountCreate(BaseModel):
    name: str = Field(min_length=2, max_length=100)
    email: EmailStr
    role: Literal["admin", "department"]
    department: str | None = None


class StaffAccountStatusUpdate(BaseModel):
    is_active: bool


class StaffAccountResponse(BaseModel):
    id: int
    name: str
    email: str | None
    role: str
    department: str | None
    is_active: bool
    is_verified: bool

    class Config:
        from_attributes = True
