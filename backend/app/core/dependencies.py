
from fastapi import Depends, HTTPException
from fastapi.security import HTTPBearer, HTTPAuthorizationCredentials
from jose import jwt, JWTError
from sqlalchemy.orm import Session

from app.database import get_db
from app.config import SECRET_KEY, ALGORITHM
from app.models.user import User

bearer = HTTPBearer()


def get_current_user(
    credentials: HTTPAuthorizationCredentials = Depends(bearer),
    db: Session = Depends(get_db)
):
    try:
        payload = jwt.decode(
            credentials.credentials,
            SECRET_KEY,
            algorithms=[ALGORITHM]
        )
        user_id = int(payload.get("sub"))
    except (JWTError, TypeError, ValueError):
        raise HTTPException(
            status_code=401,
            detail="Invalid or expired token."
        )

    user = db.query(User).filter(
        User.id == user_id,
        User.is_active.is_(True)
    ).first()

    if not user or not user.is_verified:
        raise HTTPException(
            status_code=401,
            detail="Account is not verified."
        )

    return user


def get_current_citizen(
    current_user: User = Depends(get_current_user)
):
    if current_user.role != "citizen":
        raise HTTPException(
            status_code=403,
            detail="Citizen access required."
        )

    return current_user
