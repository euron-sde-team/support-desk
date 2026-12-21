<p align="center">
  <img src="docs/assets/banner.svg" alt="HelpDesk: AI-assisted customer support ticketing" width="100%">
</p>

<h1 align="center">HelpDesk</h1>

<p align="center">
  <img alt="Open source" src="https://img.shields.io/badge/open_source-%E2%9D%A4-0891b2?style=flat">
  <a href="LICENSE"><img alt="License: MIT" src="https://img.shields.io/badge/license-MIT-0e7490?style=flat"></a>
  <img alt="React 19 + Vite" src="https://img.shields.io/badge/React_19_%2B_Vite-61DAFB?style=flat&logo=react&logoColor=black">
  <img alt="TypeScript" src="https://img.shields.io/badge/TypeScript-3178C6?style=flat&logo=typescript&logoColor=white">
  <img alt="Python 3.12 + FastAPI" src="https://img.shields.io/badge/Python_3.12_%2B_FastAPI-009688?style=flat&logo=fastapi&logoColor=white">
  <img alt="Tests" src="https://img.shields.io/badge/tests-40_passing-34d399?style=flat">
  <br>
  <a href="https://github.com/euron-sde-team/support-desk/stargazers"><img alt="Star this repo" src="https://img.shields.io/github/stars/euron-sde-team/support-desk?style=social&label=Star%20this%20repo"></a>
  <a href="https://github.com/euron-sde-team/support-desk/issues"><img alt="Open issues" src="https://img.shields.io/github/issues/euron-sde-team/support-desk?style=flat&color=0891b2"></a>
  <a href="https://github.com/euron-sde-team/support-desk/pulls"><img alt="PRs welcome" src="https://img.shields.io/badge/PRs-welcome-34d399?style=flat"></a>
  <a href="https://euron.one/code-agent"><img alt="Built with Euron Code" src="https://img.shields.io/badge/built_with-Euron_Code-6d28d9?style=flat"></a>
</p>

<p align="center">
  <b><a href="#-what-it-does">What it does</a></b> ·
  <b><a href="#%EF%B8%8F-screenshots">Screenshots</a></b> ·
  <b><a href="#-quick-start">Quick start</a></b> ·
  <b><a href="#-api">API</a></b> ·
  <b><a href="#-ai-suggestion-engine">AI suggestion engine</a></b> ·
  <b><a href="#%EF%B8%8F-database-contract">Database contract</a></b> ·
  <b><a href="#-tests">Tests</a></b> ·
  <b><a href="#-architecture">Architecture</a></b>
</p>

**HelpDesk** is a full-stack customer support ticketing platform with an
AI-assisted helpdesk: ticket queues with threaded conversations, agent
assignment, a knowledge base, and KB-grounded AI response suggestions.

**Stack:** React 19 + Vite + TypeScript + Tailwind CSS 4 (frontend) · Python 3.12 + FastAPI + SQLAlchemy 2 + SQLite (backend)

## ✨ What it does

Agents see a live dashboard of ticket counts by status and priority. Tickets
have threaded conversations (customer, agent, system messages), priority/status
management, and agent assignment. A built-in knowledge base with categories and
articles powers **AI response suggestions** — the engine scans the conversation
for topic keywords, matches them against KB article tags, and suggests the most
relevant article with its body as context for the agent's reply.

## 🖼️ Screenshots

<table>
  <tr>
    <td width="50%"><img src="docs/assets/screenshots/01-dashboard.png" alt="Agent dashboard with ticket counts and the ticket queue"><br><sub><b>Dashboard & ticket queue.</b> Agents see live ticket counts by status and priority above a searchable list of open tickets.</sub></td>
    <td width="50%"><img src="docs/assets/screenshots/02-ticket-detail.png" alt="Ticket detail view with threaded conversation"><br><sub><b>Ticket detail.</b> A ticket's threaded conversation (customer, agent, system messages) with priority/status controls, agent assignment and AI-suggested replies.</sub></td>
  </tr>
  <tr>
    <td width="50%"><img src="docs/assets/screenshots/03-knowledge-base.png" alt="Knowledge base with categories and help-centre articles"><br><sub><b>Knowledge base.</b> Built-in help centre with categories and tagged articles that ground the AI suggestion engine.</sub></td>
    <td width="50%"><img src="docs/assets/screenshots/04-new-ticket.png" alt="New ticket creation form"><br><sub><b>New ticket.</b> The creation form captures the subject, customer info, priority and tags for a brand-new ticket.</sub></td>
  </tr>
</table>

## ⚡ Quick start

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
The database is seeded on start with KB categories, tagged articles, agents and
demo tickets with message threads.

## 🔌 API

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

## 🤖 AI suggestion engine

The `/api/ai/suggest/{ticket_id}` endpoint uses a **keyword-match RAG approach**:

1. Reads all customer messages in the ticket.
2. Extracts topic keywords (login, billing, email, SSO, export, etc.) and maps them to KB article tags.
3. Scores every KB article by tag overlap.
4. Returns the top article with its body as the suggested response context, plus the top 3 source articles.

Swap the internals for a real embedding + LLM call when an API key is configured.

## 🗄️ Database contract

| Table | Purpose |
|-------|---------|
| `kb_categories` | Article categories — slug, name, position |
| `kb_articles` | Help-centre articles — title, body markdown, tags, cascade with category |
| `agents` | Support agents — name, email, role |
| `tickets` | Customer tickets — subject, customer info, status, priority, tags, assigned agent |
| `messages` | Threaded conversation — role (customer/agent/system), body, agent_id, cascade with ticket |

Deleting a ticket cascades to its messages; status, priority and message-role
values are pinned by SQLite `CheckConstraint`s as well as router validation.

## 🧪 Tests

```bash
cd backend && .venv/bin/python -m pytest tests -q
```

40 tests covering KB CRUD, ticket lifecycle, message threading, AI suggestions,
dashboard aggregates, edge cases (duplicate slugs, invalid status/priority,
404s, auto-reopen on customer reply). Each test builds its own app via
`create_app()` against a fresh temp SQLite file, so the suite is fully isolated
and needs no network.

## 🏗️ Architecture

HelpDesk is a React 19 single-page frontend (Vite dev server on :5173) talking
over a proxied `/api` to a FastAPI backend on :8002 backed by SQLAlchemy 2 and a
single SQLite file. The backend uses an application-factory pattern — a
`create_app()` factory with a `Database` on app state and a shared `get_db`
dependency for per-request sessions — with a lifespan hook that creates the
tables and seeds the knowledge base, agents and demo tickets on every start,
and `CheckConstraint`s pinning status/priority/role values. The keyword-match AI
suggestion engine (`routers/ai.py`) scores KB articles against a ticket's
customer messages and returns grounded draft replies with sources behind the
same endpoint shape a real RAG pipeline would use. The frontend is a single
React component with view-state navigation (tickets, detail, KB, new ticket)
over a typed fetch client.

Full architecture document → [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md)

### Design decisions

- **Offline AI suggestion engine** — the backend reads customer messages and returns grounded draft replies from a local knowledge base. No external API, no LLM call; the "AI" is a retrieval engine over KB articles with TF-IDF scoring. Sources are returned behind every suggestion.
- **Application-factory pattern** — `create_app(database=...)` takes a `Database` object and stores it on app state. Routers open a session per handler directly from `request.app.state.db`. Each test builds an isolated app against its own temp SQLite file.
- **Single React component** — view-state navigation (tickets, detail, KB, new ticket) over a typed fetch client. No React Router, no state management library; the URL mirrors the current view via `window.location.hash`.
- **Demo data seeding** — the lifespan hook creates tables and seeds demo tickets, KB articles and customers only when the database is empty. Delete the SQLite file to reset.

<h3 align="center">Built with Euron Code</h3>

<p align="center">This repository was built with <b><a href="https://euron.one/code-agent">Euron Code</a></b>, the terminal coding agent for Euron students — from the people who build these platforms. If you like how this repository is built, come and see what we build with it.</p>

<p align="center">
  <a href="https://euron.one"><img src="https://img.shields.io/badge/Euron-learn_with_industry_experts-6d28d9?style=flat" alt="Euron"></a>
  <a href="https://www.instagram.com/euron_official"><img src="https://img.shields.io/badge/Instagram-E4405F?style=flat-square&logo=instagram&logoColor=white" alt="Instagram"></a>
  <a href="https://www.linkedin.com/company/euronone/posts/"><img src="https://img.shields.io/badge/LinkedIn-0A66C2?style=flat-square&logo=linkedin&logoColor=white" alt="LinkedIn"></a>
  <a href="https://x.com/euron712"><img src="https://img.shields.io/badge/X-000000?style=flat-square&logo=x&logoColor=white" alt="X"></a>
  <a href="https://www.youtube.com/@Euron-official"><img src="https://img.shields.io/badge/YouTube-FF0000?style=flat-square&logo=youtube&logoColor=white" alt="YouTube"></a>
</p>

---

## 📚 Table of contents

- [What it does](#-what-it-does)
- [Screenshots](#%EF%B8%8F-screenshots)
- [Quick start](#-quick-start)
- [API](#-api)
- [AI suggestion engine](#-ai-suggestion-engine)
- [Database contract](#%EF%B8%8F-database-contract)
- [Tests](#-tests)
- [Architecture](#-architecture)
- [Architecture (full document)](docs/ARCHITECTURE.md)
- [Contributing](#-contributing)
- [License](#-license)

## 🤝 Contributing

Issues and pull requests are welcome. Please run
`cd backend && .venv/bin/python -m pytest tests -q` before opening a PR — the
suite must stay green.

## 📄 License

[MIT](LICENSE) © ENGAGESPHERE TECHNOLOGY PRIVATE LIMITED