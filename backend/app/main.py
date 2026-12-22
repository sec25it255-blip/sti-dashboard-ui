from contextlib import asynccontextmanager

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from sqlalchemy import text

from app.api.v1 import (
    activities,
    admin,
    allocations,
    analytics,
    auth,
    events,
    files,
    matching,
    notifications,
    skills,
    students,
    verification,
)
from app.core.config import get_settings
from app.database.seed import seed_database
from app.database.session import (
    AUTH_TABLE_NAMES,
    Base,
    SessionLocal,
    auth_engine,
    engine,
    is_separate_auth_db,
)

settings = get_settings()


@asynccontextmanager
async def lifespan(app: FastAPI):
    # Ensure database schemas exist.
    # If AUTH_DATABASE_URL is configured separately, create ONLY auth/identity tables there
    # (users, roles, permissions, user_roles, students, faculty, departments, batches, semesters).
    Base.metadata.create_all(bind=engine)
    if is_separate_auth_db():
        auth_tables = [t for name, t in Base.metadata.tables.items() if name in AUTH_TABLE_NAMES]
        Base.metadata.create_all(bind=auth_engine, tables=auth_tables)
    # Lightweight additive column check for existing dev SQLite DBs
    for ddl in (
        "ALTER TABLE events ADD COLUMN poster_url VARCHAR(500)",
        "ALTER TABLE student_activities ADD COLUMN event_level VARCHAR(50) DEFAULT 'College Level'",
    ):
        try:
            with engine.begin() as conn:
                conn.execute(text(ddl))
        except Exception:
            pass
    # Always initialize essential system reference data (roles, categories, skill catalog, AI weights).
    # Zero demo users/students/events/activities are seeded.
    db = SessionLocal()
    try:
        seed_database(db)
    finally:
        db.close()
    yield


app = FastAPI(
    title=settings.APP_NAME,
    description="Modular AI-powered Student Talent Intelligence & Event Allocation System (3 Roles: Student, Faculty, Admin).",
    version="1.0.0",
    lifespan=lifespan,
    docs_url="/docs",
    redoc_url="/redoc",
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.ALLOWED_ORIGINS,
    allow_origin_regex=r"https://.*\.onrender\.com",
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

prefix = settings.API_V1_PREFIX
app.include_router(auth.router, prefix=prefix)
app.include_router(students.router, prefix=prefix)
app.include_router(skills.router, prefix=prefix)
app.include_router(activities.router, prefix=prefix)
app.include_router(verification.router, prefix=prefix)
app.include_router(events.router, prefix=prefix)
app.include_router(matching.router, prefix=prefix)
app.include_router(allocations.router, prefix=prefix)
app.include_router(notifications.router, prefix=prefix)
app.include_router(analytics.router, prefix=prefix)
app.include_router(admin.router, prefix=prefix)
app.include_router(files.router, prefix=prefix)


@app.get("/")
def root():
    return {
        "name": settings.APP_NAME,
        "short_name": settings.APP_SHORT_NAME,
        "tagline": "Right Student. Right Opportunity. Better Outcomes.",
        "roles": ["STUDENT", "FACULTY", "ADMIN"],
        "api_prefix": prefix,
        "docs": "/docs",
    }


@app.get("/health")
def health():
    return {"status": "healthy"}
