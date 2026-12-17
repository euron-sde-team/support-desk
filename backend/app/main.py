"""FastAPI application factory for HelpDesk."""

from __future__ import annotations

import os
from contextlib import asynccontextmanager

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from .database import Database
from .routers import tickets, messages, kb, agents, ai, dashboard


@asynccontextmanager
async def lifespan(app: FastAPI):
    db = app.state.db
    db.create_all()
    from .seed import seed  # noqa: F811 — reimport safe at runtime
    seed(db)
    yield


def create_app(db_url: str | None = None) -> FastAPI:
    db = Database(url=db_url)

    app = FastAPI(title="HelpDesk API", lifespan=lifespan)
    app.state.db = db

    origins = os.environ.get("CORS_ORIGINS", "http://localhost:5173").split(",")
    app.add_middleware(
        CORSMiddleware,
        allow_origins=[o.strip() for o in origins],
        allow_credentials=True,
        allow_methods=["*"],
        allow_headers=["*"],
    )

    app.include_router(agents.router, prefix="/api", tags=["agents"])
    app.include_router(tickets.router, prefix="/api", tags=["tickets"])
    app.include_router(messages.router, prefix="/api", tags=["messages"])
    app.include_router(kb.router, prefix="/api", tags=["knowledge-base"])
    app.include_router(ai.router, prefix="/api", tags=["ai"])
    app.include_router(dashboard.router, prefix="/api", tags=["dashboard"])

    @app.get("/api/health")
    async def health():
        return {"status": "ok"}

    return app


# Module-level instance for `uvicorn app.main:app`
app = create_app()