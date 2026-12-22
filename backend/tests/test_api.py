"""Comprehensive API tests for HelpDesk backend."""

import os
import tempfile

import pytest
from fastapi.testclient import TestClient

from app.database import Database
from app.main import create_app
from app.seed import seed


@pytest.fixture()
def client():
    """Create a temporary DB and seeded test client."""
    fd, db_path = tempfile.mkstemp(suffix=".db")
    os.close(fd)
    db = Database(url=f"sqlite:///{db_path}")
    app = create_app(db_url=f"sqlite:///{db_path}")
    # seed runs via lifespan in create_app, but for TestClient we need to trigger it
    with TestClient(app) as c:
        yield c
    app.state.db.engine.dispose()  # close the app's pooled connections before unlinking on Windows
    os.unlink(db_path)


# ─── Health ─────────────────────────────────────────────────────────────────

class TestHealth:
    def test_health(self, client):
        r = client.get("/api/health")
        assert r.status_code == 200
        assert r.json()["status"] == "ok"


# ─── Knowledge-base ────────────────────────────────────────────────────────

class TestKB:
    def test_list_categories(self, client):
        r = client.get("/api/kb/categories")
        assert r.status_code == 200
        data = r.json()
        assert len(data) >= 4
        slugs = [c["slug"] for c in data]
        assert "getting-started" in slugs

    def test_get_category(self, client):
        r = client.get("/api/kb/categories/getting-started")
        assert r.status_code == 200
        assert r.json()["name"] == "Getting Started"

    def test_get_category_404(self, client):
        r = client.get("/api/kb/categories/no-such-cat")
        assert r.status_code == 404

    def test_list_articles(self, client):
        r = client.get("/api/kb/articles")
        assert r.status_code == 200
        assert len(r.json()) >= 8

    def test_list_articles_filter_by_category(self, client):
        cats = client.get("/api/kb/categories").json()
        billing_id = next(c["id"] for c in cats if c["slug"] == "billing")
        r = client.get("/api/kb/articles", params={"category_id": billing_id})
        assert r.status_code == 200
        for a in r.json():
            assert a["category_id"] == billing_id

    def test_search_articles(self, client):
        r = client.get("/api/kb/articles", params={"q": "billing"})
        assert r.status_code == 200
        assert len(r.json()) >= 1

    def test_get_article_by_slug(self, client):
        r = client.get("/api/kb/articles/update-payment-method")
        assert r.status_code == 200
        assert "card" in r.json()["body"].lower()

    def test_article_404(self, client):
        r = client.get("/api/kb/articles/no-such-article")
        assert r.status_code == 404

    def test_create_article(self, client):
        cats = client.get("/api/kb/categories").json()
        r = client.post("/api/kb/articles", json={
            "category_id": cats[0]["id"],
            "slug": "test-article",
            "title": "Test Article",
            "body": "Some test content.",
            "tags": "test",
        })
        assert r.status_code == 201
        assert r.json()["slug"] == "test-article"

    def test_create_article_duplicate_slug(self, client):
        r = client.post("/api/kb/articles", json={
            "category_id": 1,
            "slug": "update-payment-method",
            "title": "Dup",
            "body": "Dup",
        })
        assert r.status_code == 409

    def test_update_article(self, client):
        r = client.put("/api/kb/articles/create-your-first-project", json={"title": "Updated Title"})
        assert r.status_code == 200
        assert r.json()["title"] == "Updated Title"

    def test_delete_article(self, client):
        r = client.delete("/api/kb/articles/export-your-data")
        assert r.status_code == 204
        r2 = client.get("/api/kb/articles/export-your-data")
        assert r2.status_code == 404


# ─── Agents ─────────────────────────────────────────────────────────────────

class TestAgents:
    def test_list_agents(self, client):
        r = client.get("/api/agents")
        assert r.status_code == 200
        assert len(r.json()) >= 3

    def test_create_agent(self, client):
        r = client.post("/api/agents", json={"name": "New Agent", "email": "new@helpdesk.demo"})
        assert r.status_code == 201
        assert r.json()["name"] == "New Agent"

    def test_create_agent_duplicate_email(self, client):
        r = client.post("/api/agents", json={"name": "Dup", "email": "riya@helpdesk.demo"})
        assert r.status_code == 409

    def test_get_agent_404(self, client):
        r = client.get("/api/agents/9999")
        assert r.status_code == 404

    def test_delete_agent(self, client):
        r = client.post("/api/agents", json={"name": "Temp", "email": "temp@helpdesk.demo"})
        aid = r.json()["id"]
        r2 = client.delete(f"/api/agents/{aid}")
        assert r2.status_code == 204

    def test_delete_agent_with_tickets_and_messages(self, client):
        # Seed agent 1 is assigned tickets and has written agent messages.
        tickets_before = client.get("/api/tickets", params={"agent_id": 1}).json()
        messages_before = client.get("/api/messages", params={"ticket_id": 1}).json()
        assert tickets_before, "seed should assign tickets to agent 1"
        assert any(m["agent_id"] == 1 for m in messages_before), "seed should have agent 1 messages"

        r = client.delete("/api/agents/1")
        assert r.status_code == 204
        assert client.get("/api/agents/1").status_code == 404

        # Tickets are kept and unassigned.
        for t in tickets_before:
            kept = client.get(f"/api/tickets/{t['id']}")
            assert kept.status_code == 200
            assert kept.json()["agent_id"] is None
        assert client.get("/api/tickets", params={"agent_id": 1}).json() == []

        # Messages are kept, with the deleted agent detached.
        kept_messages = client.get("/api/messages", params={"ticket_id": 1}).json()
        assert len(kept_messages) == len(messages_before)
        assert all(m["agent_id"] != 1 for m in kept_messages)


# ─── Tickets ────────────────────────────────────────────────────────────────

class TestTickets:
    def test_list_tickets(self, client):
        r = client.get("/api/tickets")
        assert r.status_code == 200
        assert len(r.json()) >= 5

    def test_search_tickets(self, client):
        r = client.get("/api/tickets", params={"q": "password"})
        assert r.status_code == 200
        assert len(r.json()) >= 1

    def test_filter_by_status(self, client):
        r = client.get("/api/tickets", params={"status": "open"})
        assert r.status_code == 200
        for t in r.json():
            assert t["status"] == "open"

    def test_filter_by_priority(self, client):
        r = client.get("/api/tickets", params={"priority": "urgent"})
        assert r.status_code == 200
        for t in r.json():
            assert t["priority"] == "urgent"

    def test_sort_by_priority(self, client):
        r = client.get("/api/tickets", params={"sort": "priority"})
        assert r.status_code == 200
        rank = {"urgent": 0, "high": 1, "medium": 2, "low": 3}
        priorities = [t["priority"] for t in r.json()]
        assert priorities == sorted(priorities, key=rank.__getitem__)
        assert priorities[0] == "urgent"

    def test_sort_by_priority_newest_first_within_priority(self, client):
        base = {"customer_name": "Sort User", "customer_email": "sort@example.com"}
        first = client.post("/api/tickets", json={**base, "subject": "older", "priority": "high"}).json()
        second = client.post("/api/tickets", json={**base, "subject": "newer", "priority": "high"}).json()
        r = client.get("/api/tickets", params={"sort": "priority", "q": "sort@example.com"})
        assert r.status_code == 200
        assert [t["id"] for t in r.json()] == [second["id"], first["id"]]

    def test_get_ticket_detail(self, client):
        r = client.get("/api/tickets/1")
        assert r.status_code == 200
        detail = r.json()
        assert "messages" in detail
        assert len(detail["messages"]) >= 1

    def test_ticket_404(self, client):
        r = client.get("/api/tickets/9999")
        assert r.status_code == 404

    def test_create_ticket(self, client):
        r = client.post("/api/tickets", json={
            "subject": "Help needed",
            "customer_name": "Test User",
            "customer_email": "test@example.com",
            "priority": "high",
            "tags": "test",
        })
        assert r.status_code == 201
        assert r.json()["subject"] == "Help needed"
        assert r.json()["priority"] == "high"

    def test_create_ticket_invalid_priority(self, client):
        r = client.post("/api/tickets", json={
            "subject": "Bad",
            "customer_name": "X",
            "customer_email": "x@x.com",
            "priority": "critical",
        })
        assert r.status_code == 422

    def test_update_ticket_status(self, client):
        r = client.put("/api/tickets/1", json={"status": "resolved"})
        assert r.status_code == 200
        assert r.json()["status"] == "resolved"

    def test_update_ticket_invalid_status(self, client):
        r = client.put("/api/tickets/1", json={"status": "deleted"})
        assert r.status_code == 422

    def test_delete_ticket(self, client):
        r = client.post("/api/tickets", json={
            "subject": "To delete",
            "customer_name": "Gone",
            "customer_email": "gone@x.com",
        })
        tid = r.json()["id"]
        r2 = client.delete(f"/api/tickets/{tid}")
        assert r2.status_code == 204
        r3 = client.get(f"/api/tickets/{tid}")
        assert r3.status_code == 404

    def test_assign_agent(self, client):
        agents = client.get("/api/agents").json()
        aid = agents[1]["id"]
        r = client.put("/api/tickets/2", json={"agent_id": aid})
        assert r.status_code == 200
        assert r.json()["agent_id"] == aid

    def test_assign_unknown_agent_404(self, client):
        r = client.put("/api/tickets/1", json={"agent_id": 9999})
        assert r.status_code == 404
        assert r.json()["detail"] == "Agent not found"
        # The ticket is unchanged.
        assert client.get("/api/tickets/1").json()["agent_id"] == 1

    def test_unassign_agent_with_null(self, client):
        r = client.put("/api/tickets/1", json={"agent_id": None})
        assert r.status_code == 200
        assert r.json()["agent_id"] is None
        assert r.json()["agent_name"] is None


# ─── Messages ───────────────────────────────────────────────────────────────

class TestMessages:
    def test_list_messages(self, client):
        r = client.get("/api/messages", params={"ticket_id": 1})
        assert r.status_code == 200
        assert len(r.json()) >= 1

    def test_add_customer_message(self, client):
        r = client.post("/api/messages", params={"ticket_id": 2}, json={
            "role": "customer",
            "body": "Following up on this issue.",
        })
        assert r.status_code == 201
        assert r.json()["role"] == "customer"

    def test_add_agent_message(self, client):
        agents = client.get("/api/agents").json()
        aid = agents[0]["id"]
        r = client.post("/api/messages", params={"ticket_id": 1}, json={
            "role": "agent",
            "body": "Here is the fix.",
            "agent_id": aid,
        })
        assert r.status_code == 201
        assert r.json()["agent_name"] is not None

    def test_message_reopens_resolved_ticket(self, client):
        # Resolve ticket 5 first
        client.put("/api/tickets/5", json={"status": "resolved"})
        r = client.post("/api/messages", params={"ticket_id": 5}, json={
            "role": "customer",
            "body": "Actually, it's still happening.",
        })
        assert r.status_code == 201
        # Check the ticket is now open
        t = client.get("/api/tickets/5").json()
        assert t["status"] == "open"

    def test_message_invalid_role(self, client):
        r = client.post("/api/messages", params={"ticket_id": 1}, json={
            "role": "admin",
            "body": "Should fail.",
        })
        assert r.status_code == 422

    def test_message_on_missing_ticket(self, client):
        r = client.post("/api/messages", params={"ticket_id": 9999}, json={
            "role": "customer",
            "body": "Hello?",
        })
        assert r.status_code == 404


# ─── AI Suggestions ─────────────────────────────────────────────────────────

class TestAI:
    def test_suggest_for_login_ticket(self, client):
        # Ticket 1 is about password reset (login issue)
        r = client.get("/api/ai/suggest/1")
        assert r.status_code == 200
        data = r.json()
        assert data["ticket_id"] == 1
        assert len(data["sources"]) >= 1
        assert "article_id" in data["sources"][0]

    def test_suggest_for_missing_ticket(self, client):
        r = client.get("/api/ai/suggest/9999")
        assert r.status_code == 404


# ─── Dashboard ──────────────────────────────────────────────────────────────

class TestDashboard:
    def test_dashboard(self, client):
        r = client.get("/api/dashboard")
        assert r.status_code == 200
        data = r.json()
        assert data["total_tickets"] >= 5
        assert "by_priority" in data
        assert "by_status" in data
        assert data["by_status"]["open"] >= 1

    def test_dashboard_after_resolve(self, client):
        client.put("/api/tickets/5", json={"status": "resolved"})
        r = client.get("/api/dashboard")
        data = r.json()
        assert data["by_status"]["resolved"] >= 1