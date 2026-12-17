"""Pydantic request/response schemas."""

from __future__ import annotations

import datetime
from typing import List, Optional

from pydantic import BaseModel, field_validator


# ─── Knowledge base ─────────────────────────────────────────────────────────

class KbCategoryOut(BaseModel):
    id: int
    slug: str
    name: str
    position: int

    model_config = {"from_attributes": True}


class KbArticleOut(BaseModel):
    id: int
    category_id: int
    slug: str
    title: str
    body: str
    tags: str
    position: int
    created_at: datetime.datetime
    updated_at: datetime.datetime

    model_config = {"from_attributes": True}


class KbArticleIn(BaseModel):
    category_id: int
    slug: str
    title: str
    body: str
    tags: str = ""
    position: int = 0


class KbArticleUpdate(BaseModel):
    title: Optional[str] = None
    body: Optional[str] = None
    tags: Optional[str] = None
    position: Optional[int] = None


# ─── Agents ─────────────────────────────────────────────────────────────────

class AgentOut(BaseModel):
    id: int
    name: str
    email: str
    role: str
    created_at: datetime.datetime

    model_config = {"from_attributes": True}


class AgentIn(BaseModel):
    name: str
    email: str
    role: str = "agent"


# ─── Tickets ────────────────────────────────────────────────────────────────

class TicketOut(BaseModel):
    id: int
    subject: str
    customer_name: str
    customer_email: str
    status: str
    priority: str
    tags: str
    agent_id: Optional[int]
    agent_name: Optional[str] = None
    created_at: datetime.datetime
    updated_at: datetime.datetime
    message_count: int = 0

    model_config = {"from_attributes": True}


class TicketDetail(TicketOut):
    messages: List["MessageOut"] = []


class TicketIn(BaseModel):
    subject: str
    customer_name: str
    customer_email: str
    priority: str = "medium"
    tags: str = ""

    @field_validator("priority")
    @classmethod
    def check_priority(cls, v: str) -> str:
        if v not in ("low", "medium", "high", "urgent"):
            raise ValueError("priority must be low, medium, high or urgent")
        return v


class TicketUpdate(BaseModel):
    subject: Optional[str] = None
    status: Optional[str] = None
    priority: Optional[str] = None
    tags: Optional[str] = None
    agent_id: Optional[int] = None

    @field_validator("status")
    @classmethod
    def check_status(cls, v: Optional[str]) -> Optional[str]:
        if v is not None and v not in ("open", "in_progress", "waiting", "resolved", "closed"):
            raise ValueError("invalid status")
        return v

    @field_validator("priority")
    @classmethod
    def check_priority(cls, v: Optional[str]) -> Optional[str]:
        if v is not None and v not in ("low", "medium", "high", "urgent"):
            raise ValueError("invalid priority")
        return v


# ─── Messages ───────────────────────────────────────────────────────────────

class MessageOut(BaseModel):
    id: int
    ticket_id: int
    role: str
    body: str
    agent_id: Optional[int]
    agent_name: Optional[str] = None
    created_at: datetime.datetime

    model_config = {"from_attributes": True}


class MessageIn(BaseModel):
    role: str
    body: str
    agent_id: Optional[int] = None

    @field_validator("role")
    @classmethod
    def check_role(cls, v: str) -> str:
        if v not in ("customer", "agent", "system"):
            raise ValueError("role must be customer, agent or system")
        return v


# ─── AI suggestion ──────────────────────────────────────────────────────────

class AiSuggestionOut(BaseModel):
    ticket_id: int
    suggestion: str
    sources: List[dict]  # [{article_id, title, slug}]


class DashboardOut(BaseModel):
    total_tickets: int
    open_tickets: int
    in_progress: int
    resolved_today: int
    avg_response_minutes: Optional[float] = None
    by_priority: dict
    by_status: dict


TicketDetail.model_rebuild()