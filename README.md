<p align="center">
  <img src="docs/assets/banner.svg" alt="HelpDesk: AI-assisted customer support ticketing" width="100%">
</p>

<h1 align="center">HelpDesk</h1>

<p align="center">
  <a href="https://github.com/euron-sde-team/support-desk/stargazers"><img alt="Star this repo" src="https://img.shields.io/github/stars/euron-sde-team/support-desk?style=social&label=Star%20this%20repo"></a>
  <a href="https://github.com/euron-sde-team/support-desk/issues"><img alt="Open issues" src="https://img.shields.io/github/issues/euron-sde-team/support-desk?style=flat&color=0ea5e9"></a>
  <a href="https://github.com/euron-sde-team/support-desk/pulls"><img alt="PRs welcome" src="https://img.shields.io/badge/PRs-welcome-34d399?style=flat"></a>
  <a href="https://euron.one/code-agent"><img alt="Built with Euron Code" src="https://img.shields.io/badge/built_with-Euron_Code-6d28d9?style=flat"></a>
</p>

---

## What it does

HelpDesk is a full-stack customer support ticketing platform with an AI-assisted helpdesk. Agents see a live dashboard of ticket counts by status and priority. Tickets have threaded conversations (customer, agent, system messages), priority/status management, and agent assignment. A built-in knowledge base with categories and articles powers **AI response suggestions** — the engine scans the conversation for topic keywords, matches them against KB article tags, and suggests the most relevant article with its body as context for the agent's reply.

**Stack:** React 19 + Vite + TypeScript + Tailwind CSS 4 (frontend) · FastAPI + SQLAlchemy 2 + SQLite (backend)

## Screenshots

| Dashboard & Tickets | Ticket Detail |
|---|---|
| ![Dashboard](docs/assets/screenshots/01-dashboard.png) | ![Detail](docs/assets/screenshots/02-ticket-detail.png) |

| Knowledge Base | New Ticket |
|---|---|
| ![KB](docs/assets/screenshots/03-knowledge-base.png) | ![New](docs/assets/screenshots/04-new-ticket.png) |

## Quick start

```bash
# Backend
cd backend
python3 -m venv .venv
.venv/bin/pip install -r requirements.txt
.venv/bin/python -m uvicorn app.main:app --port 8002

# Frontend (separate terminal)
npm install
npm run dev
```

Open http://localhost:5173 — the Vite dev server proxies `/api` to the backend.

## API

| Method | Path | Description |
|--------|------|-------------|
| GET | `/api/health` | Health check |
| GET | `/api/agents` | List agents |
| POST | `/api/agents` | Create agent |
| DELETE | `/api/agents/{id}` | Delete agent |
| GET | `/api/tickets` | List tickets (q, status, priority, agent_id, sort) |
| GET | `/api/tickets/{id}` | Ticket detail with messages |
| POST | `/api/tickets` | Create ticket |
| PUT | `/api/tickets/{id}` | Update status, priority, assignment |
| DELETE | `/api/tickets/{id}` | Delete ticket |
| GET | `/api/messages?ticket_id={id}` | List messages for a ticket |
| POST | `/api/messages?ticket_id={id}` | Add message (re-opens resolved tickets) |
| GET | `/api/kb/categories` | List KB categories |
| GET | `/api/kb/articles` | List articles (filter by category, search) |
| GET | `/api/kb/articles/{slug}` | Article detail |
| POST | `/api/kb/articles` | Create article |
| PUT | `/api/kb/articles/{slug}` | Update article |
| DELETE | `/api/kb/articles/{slug}` | Delete article |
| GET | `/api/ai/suggest/{ticket_id}` | AI response suggestion from KB |
| GET | `/api/dashboard` | Aggregate stats |

## AI suggestion engine

The `/api/ai/suggest/{ticket_id}` endpoint uses a **keyword-match RAG approach**:

1. Reads all customer messages in the ticket.
2. Extracts topic keywords (login, billing, email, SSO, export, etc.) and maps them to KB article tags.
3. Scores every KB article by tag overlap.
4. Returns the top article with its body as the suggested response context, plus the top 3 source articles.

Swap the internals for a real embedding + LLM call when an API key is configured.

## Database contract

| Table | Purpose |
|-------|---------|
| `kb_categories` | Article categories — slug, name, position |
| `kb_articles` | Help-centre articles — title, body markdown, tags, cascade with category |
| `agents` | Support agents — name, email, role |
| `tickets` | Customer tickets — subject, customer info, status, priority, tags, assigned agent |
| `messages` | Threaded conversation — role (customer/agent/system), body, agent_id, cascade with ticket |

## Tests

```bash
cd backend && .venv/bin/python -m pytest tests -q
```

40 tests covering KB CRUD, ticket lifecycle, message threading, AI suggestions, dashboard aggregates, edge cases (duplicate slugs, invalid status/priority, 404s, auto-reopen on customer reply).

## License

MIT — see [LICENSE](LICENSE).

---

<h3 align="center">Built with Euron Code</h3>
<p align="center">This repository was built with <b><a href="https://euron.one/code-agent">Euron Code</a></b>, the terminal coding agent for Euron students — from the people who build these platforms. If you like how this repository is built, come and see what we build with it.</p>