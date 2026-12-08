import os
from pathlib import Path
from dotenv import load_dotenv

PROJECT_ROOT = Path(__file__).resolve().parents[2]
load_dotenv(PROJECT_ROOT / ".env")

BACKEND_DIR = Path(__file__).resolve().parents[1]

DATABASE_URL = os.getenv(
    "DATABASE_URL",
    f"sqlite:///{(BACKEND_DIR / 'municipal_grievance.db').as_posix()}"
)

SECRET_KEY = os.getenv("SECRET_KEY", "")
ALGORITHM = "HS256"
ACCESS_TOKEN_EXPIRE_MINUTES = 60

APP_NAME = "Municipal Grievance API"
DEBUG = os.getenv("DEBUG", "false").lower() == "true"

if not SECRET_KEY and not DEBUG:
    raise RuntimeError("SECRET_KEY must be configured in the environment.")