from contextlib import asynccontextmanager
from app.models.status_history import ComplaintStatusHistory
from app.routers.department import router as department_router
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from app.routers.complaints import router as complaints_router
from app.config import APP_NAME
from app.database import Base, engine
from app.routers.admin import router as admin_router
# Import models before create_all so SQLAlchemy registers their tables.
from app.models.user import User
from app.models.complaint import Complaint

from app.models.otp import OTP
from app.routers.auth import router as auth_router

@asynccontextmanager
async def lifespan(app: FastAPI):
    Base.metadata.create_all(bind=engine)
    yield


app = FastAPI(
    title=APP_NAME,
    description="Backend for the Regional-Language Municipal Grievance Classification System",
    version="1.0.0",
    lifespan=lifespan
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:5173"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"]
)

app.include_router(auth_router)
app.include_router(complaints_router)
app.include_router(department_router)
app.include_router(admin_router)

@app.get("/")
def root():
    return {
        "success": True,
        "message": "Municipal Grievance API is running"
    }


@app.get("/api/health")
def health():
    return {
        "status": "healthy",
        "service": "municipal-grievance-backend"
    }