
import sys
sys.path.insert(0, "backend")

from app.database import SessionLocal
from app.models.user import User

db = SessionLocal()

try:
    email = "waste.department@test.com"

    existing = db.query(User).filter(User.email == email).first()

    if existing:
        print("Test department account already exists.")
    else:
        user = User(
            name="Waste Department Officer",
            email=email,
            mobile=None,
            role="department",
            department="Waste Management Department",
            is_active=True,
            is_verified=True
        )

        db.add(user)
        db.commit()

        print("Department test account created successfully.")

finally:
    db.close()
