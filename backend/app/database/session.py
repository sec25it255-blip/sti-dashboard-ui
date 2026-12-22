from typing import Generator
from sqlalchemy import create_engine, event
from sqlalchemy.orm import DeclarativeBase, sessionmaker, Session

from app.core.config import get_settings

settings = get_settings()

# Tables strictly belonging to the Auth / Identity Neon database.
# Everything else (activities, skills, events, matching, allocations, evaluations,
# notifications, audit logs, files, AI config) lives in the primary app database.
AUTH_TABLE_NAMES = {
    "roles",
    "permissions",
    "users",
    "user_roles",
    "departments",
    "academic_batches",
    "semesters",
    "students",
    "faculty",
}


def normalize_db_url(raw_url: str) -> str:
    """Force psycopg2 driver for PostgreSQL URLs (SQLAlchemy 2.1+ defaults to psycopg v3)."""
    if raw_url.startswith("postgres://"):
        return raw_url.replace("postgres://", "postgresql+psycopg2://", 1)
    if raw_url.startswith("postgresql://"):
        return raw_url.replace("postgresql://", "postgresql+psycopg2://", 1)
    return raw_url


def _make_engine(url: str):
    normalized = normalize_db_url(url)
    connect_args = {"check_same_thread": False} if normalized.startswith("sqlite") else {}
    eng = create_engine(normalized, connect_args=connect_args, pool_pre_ping=True, future=True)
    if normalized.startswith("sqlite"):
        @event.listens_for(eng, "connect")
        def _set_sqlite_pragma(dbapi_connection, _connection_record):
            cursor = dbapi_connection.cursor()
            cursor.execute("PRAGMA foreign_keys=ON")
            cursor.close()
    return eng


# Primary application database engine
db_url = normalize_db_url(settings.DATABASE_URL)
engine = _make_engine(settings.DATABASE_URL)
SessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine, future=True)

# Dedicated Auth / Identity database engine (falls back to primary engine if AUTH_DATABASE_URL is unset)
_has_separate_auth_db = bool(settings.AUTH_DATABASE_URL and settings.AUTH_DATABASE_URL.strip())
auth_engine = _make_engine(settings.AUTH_DATABASE_URL.strip()) if _has_separate_auth_db else engine
AuthSessionLocal = (
    sessionmaker(autocommit=False, autoflush=False, bind=auth_engine, future=True)
    if _has_separate_auth_db
    else SessionLocal
)


class Base(DeclarativeBase):
    pass


def get_db() -> Generator[Session, None, None]:
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()


def get_auth_db() -> Generator[Session, None, None]:
    db = AuthSessionLocal()
    try:
        yield db
    finally:
        db.close()


def is_separate_auth_db() -> bool:
    return _has_separate_auth_db
