import uuid

from sqlalchemy import (
    String, Text, Float, DateTime,
    ForeignKey, Boolean
)
from sqlalchemy.orm import Mapped, mapped_column
from sqlalchemy.sql import func

from app.database import Base


class Complaint(Base):
    __tablename__ = "complaints"

    id: Mapped[int] = mapped_column(primary_key=True, index=True)

    complaint_id: Mapped[str] = mapped_column(
        String(40),
        unique=True,
        index=True,
        default=lambda: f"MGC-{uuid.uuid4().hex[:12].upper()}"
    )

    citizen_id: Mapped[int] = mapped_column(
        ForeignKey("users.id"),
        nullable=False,
        index=True
    )

    complaint_text: Mapped[str] = mapped_column(
        Text, nullable=False
    )

    language: Mapped[str] = mapped_column(
        String(20), nullable=False
    )

    address: Mapped[str] = mapped_column(
        String(500), nullable=False
    )

    latitude: Mapped[float] = mapped_column(
        Float, nullable=False
    )

    longitude: Mapped[float] = mapped_column(
        Float, nullable=False
    )

    # Internal ML fields — never expose in citizen responses.
    predicted_category: Mapped[str | None] = mapped_column(
        String(100), nullable=True
    )

    model_score: Mapped[float | None] = mapped_column(
        Float, nullable=True
    )

    review_required: Mapped[bool] = mapped_column(
        Boolean, default=False
    )

    priority: Mapped[str | None] = mapped_column(
        String(20), nullable=True
    )

    department: Mapped[str | None] = mapped_column(
        String(150), nullable=True
    )

    status: Mapped[str] = mapped_column(
        String(30), default="Submitted", nullable=False
    )

    rejection_reason: Mapped[str | None] = mapped_column(
        Text, nullable=True
    )

    resolution_remarks: Mapped[str | None] = mapped_column(
        Text, nullable=True
    )

    created_at: Mapped[DateTime] = mapped_column(
        DateTime(timezone=True),
        server_default=func.now()
    )

    updated_at: Mapped[DateTime] = mapped_column(
        DateTime(timezone=True),
        server_default=func.now(),
        onupdate=func.now()
    )