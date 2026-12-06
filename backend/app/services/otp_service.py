
import hashlib
import hmac
import secrets
from datetime import datetime, timedelta, timezone

from sqlalchemy.orm import Session

from app.models.otp import OTP

OTP_EXPIRY_MINUTES = 5
MAX_ATTEMPTS = 5
RESEND_WAIT_SECONDS = 60


def hash_otp(otp: str) -> str:
    return hashlib.sha256(otp.encode()).hexdigest()


def generate_and_save_otp(
    db: Session, user_id: int, contact: str
) -> None:
    now = datetime.now(timezone.utc)

    latest = (
        db.query(OTP)
        .filter(OTP.user_id == user_id, OTP.is_used.is_(False))
        .order_by(OTP.created_at.desc())
        .first()
    )

    if latest and latest.created_at:
        created = latest.created_at
        if created.tzinfo is None:
            created = created.replace(tzinfo=timezone.utc)

        elapsed = (now - created).total_seconds()
        if elapsed < RESEND_WAIT_SECONDS:
            raise ValueError("Please wait before requesting another OTP.")

    db.query(OTP).filter(
        OTP.user_id == user_id, OTP.is_used.is_(False)
    ).update({"is_used": True})

    code = f"{secrets.randbelow(1000000):06d}"

    record = OTP(
        user_id=user_id,
        contact=contact,
        otp_hash=hash_otp(code),
        expires_at=now + timedelta(minutes=OTP_EXPIRY_MINUTES)
    )

    db.add(record)
    db.commit()

    # DEVELOPMENT ONLY: OTP is printed in the backend terminal.
    print(f"\n[DEVELOPMENT OTP] Contact: {contact} | OTP: {code}\n")


def verify_saved_otp(
    db: Session, user_id: int, contact: str, code: str
) -> bool:
    now = datetime.now(timezone.utc)

    record = (
        db.query(OTP)
        .filter(
            OTP.user_id == user_id,
            OTP.contact == contact,
            OTP.is_used.is_(False)
        )
        .order_by(OTP.created_at.desc())
        .first()
    )

    if not record:
        return False

    expires = record.expires_at
    if expires.tzinfo is None:
        expires = expires.replace(tzinfo=timezone.utc)

    if now > expires or record.attempts >= MAX_ATTEMPTS:
        record.is_used = True
        db.commit()
        return False

    record.attempts += 1

    if not hmac.compare_digest(record.otp_hash, hash_otp(code)):
        if record.attempts >= MAX_ATTEMPTS:
            record.is_used = True
        db.commit()
        return False

    record.is_used = True
    db.commit()
    return True
