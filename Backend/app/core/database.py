import os
from typing import Generator
from sqlalchemy import create_engine
from sqlalchemy.orm import DeclarativeBase, Session, sessionmaker
from sqlalchemy.pool import NullPool

from app.core.config import settings


class Base(DeclarativeBase):
    pass


_engine = None
_SessionLocal = None


def init_db_engine():
    global _engine, _SessionLocal
    if _engine is None:
        if not settings.sqlalchemy_database_url:
            raise RuntimeError(
                "DATABASE_URL is not configured. Copy Backend/.env.example to Backend/.env "
                "and set your Supabase PostgreSQL connection string."
            )
        is_serverless = bool(os.getenv("VERCEL"))
        if is_serverless:
            _engine = create_engine(
                settings.sqlalchemy_database_url,
                poolclass=NullPool,
            )
        else:
            _engine = create_engine(
                settings.sqlalchemy_database_url,
                pool_pre_ping=True,
                pool_size=5,
                max_overflow=10,
            )
        _SessionLocal = sessionmaker(bind=_engine, autocommit=False, autoflush=False)
    return _engine


def close_db_engine():
    global _engine, _SessionLocal
    if _engine is not None:
        _engine.dispose()
        _engine = None
        _SessionLocal = None


def get_db() -> Generator[Session, None, None]:
    if _SessionLocal is None:
        init_db_engine()
    db = _SessionLocal()
    try:
        yield db
    finally:
        db.close()
