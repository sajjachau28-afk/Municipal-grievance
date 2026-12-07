
import sys
sys.path.insert(0, "backend")

from app.database import SessionLocal
from app.models.user import User

db = SessionLocal()

try:
    email = "admin@test.com"

    existing = db.query(User).filter(User.email == email).first()

    if existing:
        print("Test admin account already exists.")
    else:
        admin = User(
            name="Test Admin",
            email=email,
            mobile=None,
            role="admin",
            department=None,
            is_active=True,
            is_verified=True
        )

        db.add(admin)
        db.commit()
        print("Test admin account created successfully.")

finally:
    db.close()
