from app.core.dependencies import get_current_user
from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from jose import jwt, JWTError

from fastapi.security import HTTPBearer, HTTPAuthorizationCredentials

from app.database import get_db
from app.config import SECRET_KEY, ALGORITHM
from app.models.user import User
from app.models.otp import OTP
from app.schemas.auth import (
    RegisterRequest, SendOTPRequest, VerifyOTPRequest,
    TokenResponse, UserResponse
)
from app.services.otp_service import (
    generate_and_save_otp, verify_saved_otp
)
from app.core.security import create_access_token

router = APIRouter(prefix="/api/auth", tags=["Authentication"])
bearer = HTTPBearer()


def get_contact(data):
    if data.email:
        return data.email.lower().strip()
    return data.mobile


def find_user(db: Session, data):
    if data.email:
        return db.query(User).filter(
            User.email == data.email.lower().strip()
        ).first()
    return db.query(User).filter(User.mobile == data.mobile).first()


@router.post("/register")
def register(data: RegisterRequest, db: Session = Depends(get_db)):
    if find_user(db, data):
        raise HTTPException(
            status_code=409,
            detail="An account with this contact already exists."
        )

    user = User(
        name=data.name.strip(),
        email=data.email.lower().strip() if data.email else None,
        mobile=data.mobile,
        role="citizen",
        is_active=True,
        is_verified=False
    )

    db.add(user)
    db.commit()
    db.refresh(user)

    return {
        "success": True,
        "message": "Registration successful. Request an OTP to verify your contact."
    }


@router.post("/send-otp")
def send_otp(data: SendOTPRequest, db: Session = Depends(get_db)):
    user = find_user(db, data)

    if not user:
        raise HTTPException(
            status_code=404,
            detail="Account not found. Please register first."
        )

    contact = get_contact(data)

    try:
        generate_and_save_otp(db, user.id, contact)
    except ValueError as exc:
        raise HTTPException(status_code=429, detail=str(exc))

    return {
        "success": True,
        "message": "Development OTP generated. Check the backend terminal.",
        "expires_in_seconds": 300
    }

@router.post("/verify-otp")
def verify_otp(data: VerifyOTPRequest, db: Session = Depends(get_db)):
    user = find_user(db, data)

    if not user:
        raise HTTPException(status_code=404, detail="Account not found.")

    # Allow OTP verification even when a staff account is inactive.
    # Verification and permission to log in are separate steps.
    contact = get_contact(data)

    if not verify_saved_otp(db, user.id, contact, data.otp):
        raise HTTPException(
            status_code=400,
            detail="Invalid, expired or exhausted OTP attempts."
        )

    user.is_verified = True
    db.commit()

    if not user.is_active:
        return {
            "success": True,
            "verified": True,
            "active": False,
            "message": "Email verified. Your account is awaiting admin activation."
        }

    token = create_access_token(user.id, user.role)

    return {
        "access_token": token,
        "token_type": "bearer",
        "verified": True,
        "active": True
    }

@router.get("/me", response_model=UserResponse)
def get_me(current_user: User = Depends(get_current_user)):
    return current_user