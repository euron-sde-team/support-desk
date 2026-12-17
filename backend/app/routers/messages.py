"""Message endpoints — add messages to a ticket."""

from __future__ import annotations

from typing import List

from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy.orm import Session

from ..models import Agent, Message, Ticket
from ..schemas import MessageIn, MessageOut
from .deps import get_db

router = APIRouter()


@router.get("/messages", response_model=List[MessageOut])
def list_messages(
    ticket_id: int = Query(...),
    db: Session = Depends(get_db),
):
    return (
        db.query(Message)
        .filter(Message.ticket_id == ticket_id)
        .order_by(Message.created_at)
        .all()
    )


@router.post("/messages", response_model=MessageOut, status_code=201)
def create_message(
    ticket_id: int = Query(...),
    body: MessageIn = None,
    db: Session = Depends(get_db),
):
    if body is None:
        raise HTTPException(422, "Request body required")
    t = db.get(Ticket, ticket_id)
    if not t:
        raise HTTPException(404, "Ticket not found")
    if body.agent_id:
        if not db.get(Agent, body.agent_id):
            raise HTTPException(404, "Agent not found")
    m = Message(ticket_id=ticket_id, **body.model_dump())
    db.add(m)
    # If a customer writes in, re-open a closed/resolved ticket
    if body.role == "customer" and t.status in ("resolved", "closed"):
        t.status = "open"
    db.commit()
    db.refresh(m)
    return MessageOut(
        id=m.id,
        ticket_id=m.ticket_id,
        role=m.role,
        body=m.body,
        agent_id=m.agent_id,
        agent_name=m.agent.name if m.agent else None,
        created_at=m.created_at,
    )