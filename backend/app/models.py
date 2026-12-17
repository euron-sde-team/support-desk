"""SQLAlchemy ORM models for the support desk.

Tables
------
kb_categories   – article categories (Getting Started, Billing, …)
kb_articles     – help-centre articles with body markdown
tickets         – customer support tickets
messages        – conversation messages within a ticket (customer or agent)
agents          – support agents (users)
"""

from __future__ import annotations

import datetime
import enum

from sqlalchemy import (
    CheckConstraint,
    Column,
    DateTime,
    ForeignKey,
    Integer,
    String,
    Text,
    func,
)
from sqlalchemy.orm import DeclarativeBase, relationship


def _utcnow() -> datetime.datetime:
    return datetime.datetime.now(datetime.timezone.utc)


class Base(DeclarativeBase):
    pass


# ─── Enums (stored as strings in SQLite) ────────────────────────────────────

class TicketStatus(str, enum.Enum):
    open = "open"
    in_progress = "in_progress"
    waiting = "waiting"
    resolved = "resolved"
    closed = "closed"


class TicketPriority(str, enum.Enum):
    low = "low"
    medium = "medium"
    high = "high"
    urgent = "urgent"


class MessageRole(str, enum.Enum):
    customer = "customer"
    agent = "agent"
    system = "system"


# ─── Knowledge-base ─────────────────────────────────────────────────────────

class KbCategory(Base):
    __tablename__ = "kb_categories"

    id = Column(Integer, primary_key=True, index=True)
    slug = Column(String(80), unique=True, nullable=False, index=True)
    name = Column(String(120), nullable=False)
    position = Column(Integer, default=0)

    articles = relationship("KbArticle", back_populates="category", order_by="KbArticle.position")

    def __repr__(self) -> str:
        return f"<KbCategory {self.slug}>"


class KbArticle(Base):
    __tablename__ = "kb_articles"

    id = Column(Integer, primary_key=True, index=True)
    category_id = Column(Integer, ForeignKey("kb_categories.id"), nullable=False)
    slug = Column(String(120), unique=True, nullable=False, index=True)
    title = Column(String(200), nullable=False)
    body = Column(Text, nullable=False)
    tags = Column(Text, default="")  # comma-separated
    position = Column(Integer, default=0)
    created_at = Column(DateTime(timezone=True), server_default=func.now())
    updated_at = Column(DateTime(timezone=True), server_default=func.now(), onupdate=func.now())

    category = relationship("KbCategory", back_populates="articles")

    def __repr__(self) -> str:
        return f"<KbArticle {self.slug}>"


# ─── Agents ─────────────────────────────────────────────────────────────────

class Agent(Base):
    __tablename__ = "agents"

    id = Column(Integer, primary_key=True, index=True)
    name = Column(String(120), nullable=False)
    email = Column(String(200), unique=True, nullable=False)
    role = Column(String(40), default="agent")  # admin, agent
    created_at = Column(DateTime(timezone=True), server_default=func.now())

    tickets = relationship("Ticket", back_populates="agent")

    def __repr__(self) -> str:
        return f"<Agent {self.name}>"


# ─── Tickets & Messages ─────────────────────────────────────────────────────

class Ticket(Base):
    __tablename__ = "tickets"

    id = Column(Integer, primary_key=True, index=True)
    subject = Column(String(300), nullable=False)
    customer_name = Column(String(150), nullable=False)
    customer_email = Column(String(200), nullable=False)
    status = Column(String(30), default=TicketStatus.open.value, nullable=False)
    priority = Column(String(20), default=TicketPriority.medium.value, nullable=False)
    tags = Column(Text, default="")  # comma-separated
    agent_id = Column(Integer, ForeignKey("agents.id"), nullable=True)
    created_at = Column(DateTime(timezone=True), server_default=func.now())
    updated_at = Column(DateTime(timezone=True), server_default=func.now(), onupdate=func.now())

    agent = relationship("Agent", back_populates="tickets")
    messages = relationship("Message", back_populates="ticket", order_by="Message.created_at", cascade="all, delete-orphan")

    __table_args__ = (
        CheckConstraint(
            "status IN ('open','in_progress','waiting','resolved','closed')",
            name="ck_ticket_status",
        ),
        CheckConstraint(
            "priority IN ('low','medium','high','urgent')",
            name="ck_ticket_priority",
        ),
    )

    def __repr__(self) -> str:
        return f"<Ticket #{self.id} {self.status}>"


class Message(Base):
    __tablename__ = "messages"

    id = Column(Integer, primary_key=True, index=True)
    ticket_id = Column(Integer, ForeignKey("tickets.id"), nullable=False)
    role = Column(String(20), nullable=False)
    body = Column(Text, nullable=False)
    agent_id = Column(Integer, ForeignKey("agents.id"), nullable=True)
    created_at = Column(DateTime(timezone=True), server_default=func.now())

    ticket = relationship("Ticket", back_populates="messages")
    agent = relationship("Agent")

    __table_args__ = (
        CheckConstraint(
            "role IN ('customer','agent','system')",
            name="ck_message_role",
        ),
    )

    def __repr__(self) -> str:
        return f"<Message #{self.id} {self.role}>"