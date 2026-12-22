"""Ticket CRUD with search and filters."""

from __future__ import annotations

import datetime
from typing import List, Optional

from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy import case, func
from sqlalchemy.orm import Session

from ..models import Agent, Message, Ticket
from ..schemas import DashboardOut, TicketDetail, TicketIn, TicketOut, TicketUpdate
from .deps import get_db

router = APIRouter()


def _ticket_to_out(t: Ticket) -> TicketOut:
    return TicketOut(
        id=t.id,
        subject=t.subject,
        customer_name=t.customer_name,
        customer_email=t.customer_email,
        status=t.status,
        priority=t.priority,
        tags=t.tags,
        agent_id=t.agent_id,
        agent_name=t.agent.name if t.agent else None,
        created_at=t.created_at,
        updated_at=t.updated_at,
        message_count=len(t.messages) if t.messages else 0,
    )


@router.get("/tickets", response_model=List[TicketOut])
def list_tickets(
    q: Optional[str] = Query(None),
    status: Optional[str] = Query(None),
    priority: Optional[str] = Query(None),
    agent_id: Optional[int] = Query(None),
    customer_email: Optional[str] = Query(None),
    sort: str = "created_at",
    db: Session = Depends(get_db),
):
    qs = db.query(Ticket)
    if q:
        qs = qs.filter(
            Ticket.subject.ilike(f"%{q}%")
            | Ticket.customer_name.ilike(f"%{q}%")
            | Ticket.customer_email.ilike(f"%{q}%")
            | Ticket.tags.ilike(f"%{q}%")
        )
    if status:
        qs = qs.filter(Ticket.status == status)
    if priority:
        qs = qs.filter(Ticket.priority == priority)
    if agent_id is not None:
        qs = qs.filter(Ticket.agent_id == agent_id)
    if customer_email:
        qs = qs.filter(Ticket.customer_email.ilike(f"%{customer_email}%"))

    if sort == "priority":
        # func.field() is MySQL-only; rank priorities portably instead.
        priority_rank = case(
            (Ticket.priority == "urgent", 0),
            (Ticket.priority == "high", 1),
            (Ticket.priority == "medium", 2),
            (Ticket.priority == "low", 3),
            else_=4,
        )
        qs = qs.order_by(priority_rank, Ticket.created_at.desc(), Ticket.id.desc())
    elif sort == "updated_at":
        qs = qs.order_by(Ticket.updated_at.desc())
    else:
        qs = qs.order_by(Ticket.created_at.desc())

    return [_ticket_to_out(t) for t in qs]


@router.get("/tickets/{ticket_id}", response_model=TicketDetail)
def get_ticket(ticket_id: int, db: Session = Depends(get_db)):
    t = db.get(Ticket, ticket_id)
    if not t:
        raise HTTPException(404, "Ticket not found")
    detail = TicketDetail(
        id=t.id,
        subject=t.subject,
        customer_name=t.customer_name,
        customer_email=t.customer_email,
        status=t.status,
        priority=t.priority,
        tags=t.tags,
        agent_id=t.agent_id,
        agent_name=t.agent.name if t.agent else None,
        created_at=t.created_at,
        updated_at=t.updated_at,
        message_count=len(t.messages),
        messages=[
            {
                "id": m.id,
                "ticket_id": m.ticket_id,
                "role": m.role,
                "body": m.body,
                "agent_id": m.agent_id,
                "agent_name": m.agent.name if m.agent else None,
                "created_at": m.created_at,
            }
            for m in t.messages
        ],
    )
    return detail


@router.post("/tickets", response_model=TicketOut, status_code=201)
def create_ticket(body: TicketIn, db: Session = Depends(get_db)):
    t = Ticket(**body.model_dump())
    db.add(t)
    db.commit()
    db.refresh(t)
    return _ticket_to_out(t)


@router.put("/tickets/{ticket_id}", response_model=TicketOut)
def update_ticket(ticket_id: int, body: TicketUpdate, db: Session = Depends(get_db)):
    t = db.get(Ticket, ticket_id)
    if not t:
        raise HTTPException(404, "Ticket not found")
    updates = body.model_dump(exclude_unset=True)
    # Validate a non-null agent_id before mutating, mirroring messages.py;
    # null is allowed and unassigns the ticket.
    if "agent_id" in updates and updates["agent_id"] is not None:
        if not db.get(Agent, updates["agent_id"]):
            raise HTTPException(404, "Agent not found")
    for key, val in updates.items():
        setattr(t, key, val)
    db.commit()
    db.refresh(t)
    return _ticket_to_out(t)


@router.delete("/tickets/{ticket_id}", status_code=204)
def delete_ticket(ticket_id: int, db: Session = Depends(get_db)):
    t = db.get(Ticket, ticket_id)
    if not t:
        raise HTTPException(404, "Ticket not found")
    db.delete(t)
    db.commit()


@router.get("/dashboard", response_model=DashboardOut)
def dashboard(db: Session = Depends(get_db)):
    """Aggregate ticket stats for the dashboard."""
    total = db.query(func.count(Ticket.id)).scalar()
    open_count = db.query(func.count(Ticket.id)).filter(Ticket.status == "open").scalar()
    in_progress = db.query(func.count(Ticket.id)).filter(Ticket.status == "in_progress").scalar()
    today = db.query(func.count(Ticket.id)).filter(
        Ticket.status == "resolved",
        func.date(Ticket.updated_at) == func.date("now"),
    ).scalar()

    # avg response time for first agent response per ticket (in minutes)
    avg_response = db.query(
        func.avg(
            func.julianday(
                db.query(func.min(Message.created_at))
                .filter(Message.ticket_id == Ticket.id, Message.role == "agent")
                .scalar_subquery()
            ) - func.julianday(
                db.query(func.min(Message.created_at))
                .filter(Message.ticket_id == Ticket.id, Message.role == "customer")
                .scalar_subquery()
            )
        ) * 1440
    ).scalar()

    by_priority = {}
    for p in ("low", "medium", "high", "urgent"):
        cnt = db.query(func.count(Ticket.id)).filter(Ticket.priority == p).scalar()
        by_priority[p] = cnt

    by_status = {}
    for s in ("open", "in_progress", "waiting", "resolved", "closed"):
        cnt = db.query(func.count(Ticket.id)).filter(Ticket.status == s).scalar()
        by_status[s] = cnt

    return DashboardOut(
        total_tickets=total or 0,
        open_tickets=open_count or 0,
        in_progress=in_progress or 0,
        resolved_today=today or 0,
        avg_response_minutes=round(avg_response, 1) if avg_response else None,
        by_priority=by_priority,
        by_status=by_status,
    )