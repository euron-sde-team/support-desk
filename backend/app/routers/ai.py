"""AI-assisted response suggestions grounded in knowledge-base articles.

This is a heuristic keyword-match engine that simulates RAG. Swap the
internals for a real embedding + LLM call when an API is configured.
"""

from __future__ import annotations

import re

from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from ..models import KbArticle, Message, Ticket
from ..schemas import AiSuggestionOut
from .deps import get_db

router = APIRouter()

# Common support terms mapped to KB article tags
_TOPIC_MAP: dict[str, list[str]] = {
    "login": ["login", "sso", "authentication"],
    "password": ["login", "authentication"],
    "log in": ["login", "authentication"],
    "sso": ["sso", "authentication"],
    "sign in": ["login", "authentication"],
    "reset": ["login"],
    "email": ["email", "notifications"],
    "notification": ["email", "notifications"],
    "invoice": ["billing", "invoice"],
    "billing": ["billing", "invoice"],
    "payment": ["billing", "payment"],
    "card": ["billing", "payment"],
    "charge": ["billing", "invoice"],
    "export": ["export"],
    "delete": ["delete", "data"],
    "backup": ["export"],
    "data": ["delete", "data", "export"],
    "sso loop": ["sso"],
    "redirect": ["sso"],
}


@router.get("/ai/suggest/{ticket_id}", response_model=AiSuggestionOut)
def suggest_response(ticket_id: int, db: Session = Depends(get_db)):
    t = db.get(Ticket, ticket_id)
    if not t:
        raise HTTPException(404, "Ticket not found")

    # Gather all customer messages
    customer_msgs = (
        db.query(Message)
        .filter(Message.ticket_id == ticket_id, Message.role == "customer")
        .order_by(Message.created_at)
        .all()
    )
    text = " ".join(m.body.lower() for m in customer_msgs)

    # Find relevant tags from the topic map
    relevant_tags: set[str] = set()
    for phrase, tags in _TOPIC_MAP.items():
        if re.search(re.escape(phrase.lower()), text):
            relevant_tags.update(tags)

    # Score KB articles by how many of their tags match
    articles = db.query(KbArticle).all()
    scored: list[tuple[KbArticle, int]] = []
    for a in articles:
        atags = {tg.lower().strip() for tg in a.tags.split(",") if tg.strip()}
        score = len(relevant_tags & atags)
        if score > 0:
            scored.append((a, score))

    if not scored:
        return AiSuggestionOut(
            ticket_id=ticket_id,
            suggestion="No relevant knowledge-base articles found. Consider responding manually.",
            sources=[],
        )

    scored.sort(key=lambda x: -x[1])
    top = scored[0][0]

    # Build suggestion
    suggestion = (
        f"Based on the customer's issue, I'd suggest referring to the article "
        f'**"{top.title}"** in the **{top.category.name}** category:\n\n'
        f"{top.body[:800]}..."
    )

    sources = [
        {"article_id": art.id, "title": art.title, "slug": art.slug}
        for art, _score in scored[:3]
    ]

    return AiSuggestionOut(
        ticket_id=ticket_id,
        suggestion=suggestion,
        sources=sources,
    )