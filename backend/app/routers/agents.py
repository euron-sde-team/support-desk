"""Agent CRUD."""

from __future__ import annotations

from typing import List

from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from ..models import Agent, Message, Ticket
from ..schemas import AgentIn, AgentOut
from .deps import get_db

router = APIRouter()


@router.get("/agents", response_model=List[AgentOut])
def list_agents(db: Session = Depends(get_db)):
    return db.query(Agent).order_by(Agent.name).all()


@router.get("/agents/{agent_id}", response_model=AgentOut)
def get_agent(agent_id: int, db: Session = Depends(get_db)):
    a = db.get(Agent, agent_id)
    if not a:
        raise HTTPException(404, "Agent not found")
    return a


@router.post("/agents", response_model=AgentOut, status_code=201)
def create_agent(body: AgentIn, db: Session = Depends(get_db)):
    if db.query(Agent).filter(Agent.email == body.email).first():
        raise HTTPException(409, "Email already registered")
    a = Agent(**body.model_dump())
    db.add(a)
    db.commit()
    db.refresh(a)
    return a


@router.delete("/agents/{agent_id}", status_code=204)
def delete_agent(agent_id: int, db: Session = Depends(get_db)):
    a = db.get(Agent, agent_id)
    if not a:
        raise HTTPException(404, "Agent not found")
    # Detach the agent instead of blocking the delete on the FKs:
    # messages are kept (agent_id cleared) and tickets become unassigned.
    db.query(Message).filter(Message.agent_id == agent_id).update(
        {Message.agent_id: None}, synchronize_session=False
    )
    db.query(Ticket).filter(Ticket.agent_id == agent_id).update(
        {Ticket.agent_id: None}, synchronize_session=False
    )
    db.delete(a)
    db.commit()