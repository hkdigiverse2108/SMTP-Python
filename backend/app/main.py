from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from app.config import settings
from app.database import init_db
from contextlib import asynccontextmanager

@asynccontextmanager
async def lifespan(app: FastAPI):
    # Initialize DB connection on startup
    await init_db()
    yield
    # Cleanup actions on shutdown (if any)

from app.routers.auth import router as auth_router
from app.routers.schools import router as schools_router
from app.routers.users import router as users_router
from app.routers.students import router as students_router
from app.routers.exams import router as exams_router
from app.routers.questions import router as questions_router
from app.routers.attempts import router as attempts_router
from app.routers.payments import router as payments_router
from app.routers.results import router as results_router
from app.routers.videos import router as videos_router
from app.routers.content import router as content_router
from app.routers.dashboard import router as dashboard_router
from app.routers.subjects import router as subjects_router

app = FastAPI(
    title="Competitive Exam Platform API",
    version="1.0.0",
    lifespan=lifespan
)

# Include all routers
app.include_router(auth_router)
app.include_router(schools_router)
app.include_router(users_router)
app.include_router(students_router)
app.include_router(exams_router)
app.include_router(questions_router)
app.include_router(attempts_router)
app.include_router(payments_router)
app.include_router(results_router)
app.include_router(videos_router)
app.include_router(content_router)
app.include_router(dashboard_router)
app.include_router(subjects_router)

# CORS middleware configuration
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

@app.get("/")
async def root():
    return {
        "success": True,
        "message": "Competitive Exam Platform API is running"
    }
