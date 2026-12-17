"""Database engine and session factory.

The app uses SQLite by default (file ``support.db`` in the backend folder).
Set ``DATABASE_URL`` to point at another database.
"""

from __future__ import annotations

import os
from contextlib import contextmanager

from sqlalchemy import create_engine, event
from sqlalchemy.orm import Session, sessionmaker

from .models import Base

DEFAULT_DB_PATH = os.path.join(os.path.dirname(__file__), "..", "support.db")


def create_engine_for(url: str):
    """Create an engine for *url*, enabling SQLite foreign keys."""
    engine = create_engine(url, echo=False, future=True)
    if url.startswith("sqlite"):

        @event.listens_for(engine, "connect")
        def _fk_on(dbapi_conn, _record):
            cur = dbapi_conn.cursor()
            cur.execute("PRAGMA foreign_keys=ON")
            cur.close()

    return engine


class Database:
    """Holds the engine + session factory; used by the FastAPI app."""

    def __init__(self, url: str | None = None):
        self.url = url or f"sqlite:///{DEFAULT_DB_PATH}"
        self.engine = create_engine_for(self.url)
        self.SessionFactory = sessionmaker(bind=self.engine, expire_on_commit=False)

    def create_all(self) -> None:
        Base.metadata.create_all(self.engine)

    def drop_all(self) -> None:
        Base.metadata.drop_all(self.engine)

    @contextmanager
    def session(self):
        session: Session = self.SessionFactory()
        try:
            yield session
            session.commit()
        except Exception:
            session.rollback()
            raise
        finally:
            session.close()