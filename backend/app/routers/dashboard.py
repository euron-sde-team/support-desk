"""Dashboard aggregate statistics."""

from __future__ import annotations

from fastapi import APIRouter, Depends
from sqlalchemy import func
from sqlalchemy.orm import Session

from ..models import Message, Ticket
from ..schemas import DashboardOut
from .deps import get_db

router = APIRouter()


@router.get("/dashboard", response_model=DashboardOut)
def dashboard(db: Session = Depends(get_db)):
    total = db.query(func.count(Ticket.id)).scalar() or 0
    open_count = db.query(func.count(Ticket.id)).filter(Ticket.status == "open").scalar() or 0
    in_progress = db.query(func.count(Ticket.id)).filter(Ticket.status == "in_progress").scalar() or 0
    resolved_today = (
        db.query(func.count(Ticket.id))
        .filter(Ticket.status == "resolved", func.date(Ticket.updated_at) >= func.date("now", "start of day"))
        .scalar()
        or 0
    )

    # Avg response time (minutes): first agent msg - first customer msg, per ticket
    subq_agent = (
        db.query(Message.ticket_id, func.min(Message.created_at).label("first_agent"))
        .filter(Message.role == "agent")
        .group_by(Message.ticket_id)
        .subquery()
    )
    subq_customer = (
        db.query(Message.ticket_id, func.min(Message.created_at).label("first_customer"))
        .filter(Message.role == "customer")
        .group_by(Message.ticket_id)
        .subquery()
    )
    avg = (
        db.query(
            func.avg(
                func.julianday(subq_agent.c.first_agent) - func.julianday(subq_customer.c.first_customer)
            )
            * 1440
        )
        .select_from(subq_agent)
        .join(subq_customer, subq_agent.c.ticket_id == subq_customer.c.ticket_id)
    ).scalar()

    by_priority = {}
    for p in ("low", "medium", "high", "urgent"):
        by_priority[p] = db.query(func.count(Ticket.id)).filter(Ticket.priority == p).scalar() or 0

    by_status = {}
    for s in ("open", "in_progress", "waiting", "resolved", "closed"):
        by_status[s] = db.query(func.count(Ticket.id)).filter(Ticket.status == s).scalar() or 0

    return DashboardOut(
        total_tickets=total,
        open_tickets=open_count,
        in_progress=in_progress,
        resolved_today=resolved_today,
        avg_response_minutes=round(avg, 1) if avg else None,
        by_priority=by_priority,
        by_status=by_status,
    )