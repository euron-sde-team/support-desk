# Architecture

HelpDesk is a customer-support desk: a React 19 single-page frontend served by the Vite dev server, talking over a proxied `/api` to a FastAPI backend backed by SQLAlchemy 2 and a single SQLite file. The backend uses an application-factory pattern (`create_app`) so the same app serves `uvicorn app.main:app` in development and tests that get a fresh temp SQLite file per test. The domain covers ticket queues with threaded conversations, a knowledge base, agent assignment, dashboard aggregates — plus a keyword-match "AI suggestion" engine that drafts agent replies from KB articles.

## System overview

```mermaid
flowchart LR
    subgraph Frontend["React 19 + Vite (:5173)"]
        App["App.tsx (view shell: tickets · detail · kb · new)"]
        Views["TicketCard · TicketDetail · KbViewer · DashboardWidget"]
        Api["lib/api.ts (typed fetch client)"]
    end

    Proxy["Vite dev proxy /api"]

    subgraph Backend["FastAPI (:8002)"]
        Main["main.py create_app() + lifespan"]
        Routers["routers: tickets · messages · kb · agents · ai · dashboard"]
        Deps["deps.get_db (session per request)"]
        Models["models.py (SQLAlchemy 2 ORM)"]
        Seed["seed.py (KB + agents + demo tickets)"]
    end

    DB[("SQLite support.db")]

    App --> Views --> Api
    Api -->|"fetch /api/*"| Proxy -->|http://localhost:8002| Main
    Main --> Routers --> Deps --> Models
    Main -->|"lifespan: create_all + seed"| Seed
    Models --> DB
```

The browser never calls port 8002 directly: `vite.config.ts` proxies every `/api` request to `http://localhost:8002`, so the frontend uses relative paths and CORS is only a fallback.

## Backend module map

| File | Responsibility |
|------|----------------|
| `backend/app/main.py` | `create_app(db_url=None)` factory. Builds a `Database`, wires CORS (from `CORS_ORIGINS`, default `http://localhost:5173`), stores the database on `app.state.db`, includes six routers under `/api` and registers `/api/health`. The module-level `lifespan` hook runs `db.create_all()` and `seed(db)`; the module-level `app = create_app()` at the bottom is what `uvicorn app.main:app` runs. |
| `backend/app/database.py` | `create_engine_for(url)` builds an engine and, for SQLite, attaches a `connect` listener running `PRAGMA foreign_keys=ON`. The `Database` class holds engine + `sessionmaker(expire_on_commit=False)` with `create_all()`, `drop_all()` and a `session()` context manager (commit on success, rollback on error). Default file: `backend/support.db`, overridable via the `DATABASE_URL` argument. |
| `backend/app/models.py` | `KbCategory`, `KbArticle`, `Agent`, `Ticket`, `Message` — classic `Column`/`relationship` style. Status/priority/role enums exist as `str` enums but are stored as plain strings with `CheckConstraint`s (`ck_ticket_status`, `ck_ticket_priority`, `ck_message_role`). `Ticket.messages` uses `order_by=Message.created_at` and `cascade="all, delete-orphan"`, so deleting a ticket removes its thread. |
| `backend/app/schemas.py` | Pydantic models (`TicketIn/Out/Update`, `TicketDetail`, `MessageIn/Out`, `KbCategoryOut`, `KbArticleOut`, `AgentOut`, `AiSuggestionOut`, `DashboardOut`) used as `response_model` on every route. |
| `backend/app/seed.py` | Demo data: 4 KB categories, tagged KB articles, agents, and demo tickets with message threads. |
| `backend/run.py` | Convenience entrypoint: `uvicorn.run("app.main:create_app", factory=True, host=127.0.0.1, port=8002, reload=True)` — runs the factory with reload, not the module-level app. |
| `backend/app/routers/deps.py` | `get_db(request)` — the shared FastAPI dependency. Reads the `Database` from `request.app.state.db` and yields a session from its context manager, so routers receive a per-request session and never touch engines. |
| `backend/app/routers/tickets.py` | `GET /api/tickets` with free-text `q` (subject/customer/tags), `status`, `priority`, `agent_id`, `customer_email` filters and sorting (`created_at`, `priority` via a portable `CASE` rank, `updated_at`); ticket detail (with messages); create; `PUT` update (status/assignment, unknown `agent_id` rejected with 404, `null` unassigns); delete; and an inline `GET /api/tickets/dashboard` helper. |
| `backend/app/routers/messages.py` | `GET /api/messages?ticket_id=…` (thread in chronological order) and `POST /api/messages?ticket_id=…` to append customer/agent/system messages. |
| `backend/app/routers/kb.py` | Knowledge base: categories (list, by slug), articles (list with category/tag filters, get by slug, create, update by slug, delete). |
| `backend/app/routers/agents.py` | Agents: list, get, create (duplicate email rejected), delete. |
| `backend/app/routers/ai.py` | `GET /api/ai/suggest/{ticket_id}` — a heuristic keyword-match engine that simulates RAG: concatenates the ticket's customer messages, maps phrases to KB tags via `_TOPIC_MAP`, scores every `KbArticle` by tag overlap, and returns the top article's excerpt plus up to 3 source citations. Deliberately dependency-free — swap the internals for embeddings + an LLM when an API key exists. |
| `backend/app/routers/dashboard.py` | `GET /api/dashboard` — totals, open/in-progress counts, resolved-today count, average first-response time in minutes (Julian-day difference between first agent and first customer message per ticket), and `by_status` / `by_priority` breakdowns. |

## Frontend module map

| File | Responsibility |
|------|----------------|
| `src/main.tsx` | Mounts `App` into `#root` with Tailwind CSS 4 from `index.css`. |
| `src/App.tsx` | The view shell — no client router. A `View` union (`tickets`, `detail`, `kb`, `new`) selects what renders; the header shows Tickets / Knowledge Base / + New Ticket tabs and live open/in-progress counts. Holds all list state (search, status/priority filters, sort) and reloads tickets, agents, categories and dashboard together via `Promise.all` whenever a filter changes. |
| `src/lib/api.ts` | Typed fetch client: a generic helper adds JSON headers, throws `Error("<status>: <body>")` on non-2xx and unwraps 204 responses; exported functions (`listTickets`, `getTicket`, `createTicket`, `listAgents`, `listCategories`, `getDashboard`, …) with interfaces mirroring the Pydantic schemas. All paths are relative `/api/...` so the Vite proxy handles routing. |
| `src/components/TicketCard.tsx` | Queue card: subject, customer, status/priority badges, message count. |
| `src/components/TicketDetail.tsx` | Thread view: message history, status/agent controls, reply box and the AI-suggestion panel. |
| `src/components/KbViewer.tsx` | Knowledge-base browser: category list and article content. |
| `src/components/DashboardWidget.tsx` | Stat cards from `GET /api/dashboard`. |

## Database contract

Five tables; foreign keys enforced with `PRAGMA foreign_keys=ON`:

| Table | Key columns | Relationships / constraints |
|-------|-------------|------------------------------|
| `kb_categories` | `id`, `slug` (unique, indexed), `name`, `position` | has many `kb_articles`, ordered by `KbArticle.position` |
| `kb_articles` | `id`, `category_id` FK, `slug` (unique, indexed), `title`, `body`, `tags` (comma-separated text), `position`, timestamps | belongs to `kb_categories` |
| `agents` | `id`, `name`, `email` (unique), `role` (`admin`/`agent`), `created_at` | has many `tickets` |
| `tickets` | `id`, `subject`, `customer_name`, `customer_email`, `status` (open/in_progress/waiting/resolved/closed), `priority` (low/medium/high/urgent), `tags`, `agent_id` FK (nullable), timestamps | `CheckConstraint`s on status and priority; belongs to an agent (nullable); has many `messages` with `cascade="all, delete-orphan"` |
| `messages` | `id`, `ticket_id` FK, `role` (customer/agent/system), `body`, `agent_id` FK (nullable), `created_at` | `CheckConstraint` on role; ordered by `created_at` within the thread |

Deleting a ticket cascades to its messages. Status/priority/role values are constrained both by the DB `CheckConstraint`s and by router validation.

## Key design decisions

- **App factory + module-level app.** `create_app(db_url)` takes the database URL so tests can build isolated apps (`create_app(f"sqlite:///<tmp>")`); the module-level `app = create_app()` exists only for `uvicorn app.main:app` / `run.py`.
- **`Database` injected via `request.app.state.db`.** One engine + session factory per app; the `get_db` dependency opens a committed-per-request session, so routers stay pure query logic.
- **Seed in the lifespan hook.** Every app start runs `create_all()` + `seed(db)`, giving every test and fresh install a deterministic demo dataset (tests use temp files, so production data is unaffected).
- **View-state navigation without a router.** Four views in component state; the ticket queue, detail, KB and new-ticket form are all states of `App`, keeping the dependency footprint at zero.
- **Typed API client with plain fetch.** Frontend interfaces mirror the Pydantic schemas one-to-one; no code generation, no extra runtime.
- **Heuristic "AI" behind a clean endpoint.** The suggestion engine is a keyword→tag→article scoring function (`routers/ai.py`) with the same request/response shape a real RAG pipeline would have, so it can be swapped for embeddings + an LLM without touching the frontend.
- **SQLite-friendly constraints.** Enums are stored as strings with `CheckConstraint`s rather than DB-native enum types, and a portable `CASE` expression ranks priorities for sorting in pure SQL (the MySQL-only `FIELD()` function does not exist on SQLite).

## Testing strategy

`backend/tests/test_api.py` contains **45 pytest tests** covering every router. The `client` fixture creates a temp SQLite file and builds `create_app(db_url=...)`; entering the `TestClient` context triggers the lifespan hook, which creates the tables and seeds the demo dataset, then the file is deleted afterwards — so tests are fully isolated and run against a known dataset. Coverage: health; KB categories/articles (list, filter by category, tag search, slug get/create/update/delete, duplicate-slug rejection); agents (list/create/duplicate-email/get-404/delete, including deleting an agent with tickets and messages); tickets (list, search, status/priority filters, priority sort newest-first, detail, 404, create, invalid priority, status updates incl. invalid status, delete, agent assignment incl. unknown-agent 404 and unassign via null); messages (list thread, customer and agent posts, adding a message reopens a resolved ticket, invalid role, message on missing ticket); the AI suggestion endpoint (login-topic ticket returns a KB-grounded suggestion, missing ticket 404); and the dashboard (aggregates before and after resolving a ticket).

Run it with:

```bash
cd backend && .venv/bin/python -m pytest tests -q
```