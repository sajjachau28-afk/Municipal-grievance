
from datetime import datetime

from sqlalchemy import String, Boolean, DateTime
from sqlalchemy.orm import Mapped, mapped_column
from sqlalchemy.sql import func

from app.database import Base


class User(Base):
    __tablename__ = "users"

    id: Mapped[int] = mapped_column(primary_key=True, index=True)
    name: Mapped[str] = mapped_column(String(100), nullable=False)

    email: Mapped[str | None] = mapped_column(
        String(255), unique=True, nullable=True, index=True
    )
    mobile: Mapped[str | None] = mapped_column(
        String(15), unique=True, nullable=True, index=True
    )

    # OTP-only authentication.
    password_hash: Mapped[str | None] = mapped_column(
        String(255), nullable=True
    )

    role: Mapped[str] = mapped_column(
        String(20), default="citizen", nullable=False
    )

    # Used for department-level access control.
    # Citizens and admins can have this set to None.
    department: Mapped[str | None] = mapped_column(
        String(150), nullable=True, index=True
    )

    is_active: Mapped[bool] = mapped_column(Boolean, default=True)
    is_verified: Mapped[bool] = mapped_column(Boolean, default=False)

    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), server_default=func.now()
    )
