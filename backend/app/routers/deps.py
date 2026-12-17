"""Shared dependencies for routers."""

from __future__ import annotations

from fastapi import Request
from sqlalchemy.orm import Session

from ..database import Database


def get_db(request: Request) -> Session:
    db: Database = request.app.state.db
    with db.session() as session:
        yield session