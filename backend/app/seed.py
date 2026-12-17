"""Seed data: knowledge-base categories + articles, agents, demo tickets.

All content is original; no company names.
"""

from __future__ import annotations

from .models import Agent, KbArticle, KbCategory, Message, Ticket

KB_CATEGORIES = [
    {"slug": "getting-started", "name": "Getting Started", "position": 0},
    {"slug": "billing", "name": "Billing & Payments", "position": 1},
    {"slug": "troubleshooting", "name": "Troubleshooting", "position": 2},
    {"slug": "account", "name": "Account Management", "position": 3},
]

KB_ARTICLES = [
    {
        "category": "getting-started",
        "slug": "create-your-first-project",
        "title": "How to create your first project",
        "body": (
            "Creating a project takes under two minutes.\n\n"
            "1. Open the dashboard and click **New project**.\n"
            "2. Give the project a name and pick a workspace.\n"
            "3. Invite teammates from the members tab — they get access immediately.\n\n"
            "You can archive a project at any time from Settings → Danger zone. "
            "Archived projects keep all data but stop appearing in the default list."
        ),
        "tags": "project,onboarding,setup",
        "position": 0,
    },
    {
        "category": "getting-started",
        "slug": "invite-team-members",
        "title": "Inviting teammates and setting roles",
        "body": (
            "Each workspace supports three roles:\n\n"
            "- **Admin** — full access, can change billing and delete data.\n"
            "- **Agent** — can answer tickets and edit the knowledge base.\n"
            "- **Viewer** — read-only access to reports and conversations.\n\n"
            "To invite someone, go to Settings → Members → Invite. They receive an email "
            "with a join link that expires after 7 days. Pending invites can be revoked "
            "at any time."
        ),
        "tags": "roles,permissions,team",
        "position": 1,
    },
    {
        "category": "billing",
        "slug": "update-payment-method",
        "title": "Updating your payment method",
        "body": (
            "To change the card on file:\n\n"
            "1. Go to Settings → Billing → Payment methods.\n"
            "2. Click **Add payment method** and enter the new card details.\n"
            "3. Set it as the default — the next invoice will use it.\n\n"
            "Old cards stay on file until you remove them. Invoices are re-issued "
            "automatically when a payment method fails, and we retry three times "
            "over five days before pausing the workspace."
        ),
        "tags": "billing,card,payment,invoice",
        "position": 0,
    },
    {
        "category": "billing",
        "slug": "understand-your-invoice",
        "title": "Understanding your invoice and usage charges",
        "body": (
            "Invoices have three parts:\n\n"
            "- **Subscription** — your plan's base price, billed monthly or yearly.\n"
            "- **Usage** — overage beyond the plan's included ticket volume.\n"
            "- **Taxes** — calculated from the billing address on the account.\n\n"
            "Usage is metered daily and shown live on Settings → Billing → Usage. "
            "You can set a spending cap that pauses new ticket intake instead of "
            "charging overage."
        ),
        "tags": "invoice,usage,pricing,billing",
        "position": 1,
    },
    {
        "category": "troubleshooting",
        "slug": "email-notifications-missing",
        "title": "Email notifications not arriving",
        "body": (
            "If emails stop arriving, check these in order:\n\n"
            "1. **Spam folder** — our sender uses a shared domain; add it to contacts.\n"
            "2. **Notification settings** — per-agent settings live under Profile → Notifications. "
            "A single disabled rule silences the whole ticket thread.\n"
            "3. **Workspace digest mode** — admins can switch a workspace to a daily digest, "
            "which batches notifications.\n"
            "4. **Bounce logs** — Settings → Billing shows hard bounces; a bounced address is "
            "auto-suppressed for 30 days."
        ),
        "tags": "email,notifications,delivery",
        "position": 0,
    },
    {
        "category": "troubleshooting",
        "slug": "sso-login-loop",
        "title": "Stuck in an SSO login loop",
        "body": (
            "An SSO loop usually means the identity provider's clock or the callback URL is "
            "misconfigured.\n\n"
            "Fix checklist:\n\n"
            "- Confirm the callback URL in the app's SSO settings matches the identity "
            "provider exactly (protocol, host, path).\n"
            "- Make sure both sides use UTC and drift is under five minutes.\n"
            "- Clear cookies for the app domain — a stale session cookie can restart the loop.\n"
            "- If the loop persists, an admin can sign in via magic link from the login page "
            "and re-save the SSO configuration."
        ),
        "tags": "sso,login,authentication,loop",
        "position": 1,
    },
    {
        "category": "account",
        "slug": "delete-account",
        "title": "How to delete your account and data",
        "body": (
            "Account deletion is a two-step process for safety:\n\n"
            "1. An admin requests deletion from Settings → Danger zone.\n"
            "2. The workspace enters a 30-day grace period during which any admin can cancel.\n\n"
            "After the grace period all ticket data, attachments and the knowledge base are "
            "permanently removed. Billing records are kept for the legally required retention "
            "window, then deleted. Export your data first from Settings → Export."
        ),
        "tags": "delete,account,data,gdpr",
        "position": 0,
    },
    {
        "category": "account",
        "slug": "export-your-data",
        "title": "Exporting tickets, conversations and reports",
        "body": (
            "Exports run from Settings → Export and cover:\n\n"
            "- **Tickets + conversations** — JSON or CSV, filtered by date range or tag.\n"
            "- **Knowledge base** — markdown files bundled per category.\n"
            "- **Reports** — PDF or CSV summaries of any dashboard view.\n\n"
            "Large exports (over 50k tickets) are processed in the background; you get an "
            "email with a download link that stays valid for 72 hours."
        ),
        "tags": "export,data,backup,reports",
        "position": 1,
    },
]

AGENTS = [
    {"name": "Riya Sharma", "email": "riya@helpdesk.demo", "role": "admin"},
    {"name": "Dev Patel", "email": "dev@helpdesk.demo", "role": "agent"},
    {"name": "Meera Iyer", "email": "meera@helpdesk.demo", "role": "agent"},
]

# Demo tickets: (subject, customer, email, status, priority, tags, agent_index, messages)
DEMO_TICKETS = [
    {
        "subject": "Cannot log in after password reset",
        "customer_name": "Arjun Mehta",
        "customer_email": "arjun@example.com",
        "status": "in_progress",
        "priority": "high",
        "tags": "login,authentication",
        "agent_index": 0,
        "messages": [
            ("customer", "I reset my password but now I can't log in at all. It says invalid credentials every time."),
            ("agent", "Sorry to hear that. Let's check the reset flow together. Did you complete the full reset from the email link, or did you change the password from settings?"),
            ("customer", "I used the email link. It took me to a page to set a new password, I did that and got a success message."),
            ("agent", "That should work. Two quick checks: try a private window to rule out a stale session cookie, and confirm you're using the email the reset link was sent to. If it still fails I can force a fresh reset from our side."),
        ],
    },
    {
        "subject": "Invoice shows wrong plan name",
        "customer_name": "Kavya Nair",
        "customer_email": "kavya@example.com",
        "status": "open",
        "priority": "medium",
        "tags": "billing,invoice",
        "agent_index": None,
        "messages": [
            ("customer", "Our last invoice says 'Starter' but we upgraded to 'Growth' two months ago. Can you re-issue it?"),
        ],
    },
    {
        "subject": "Email notifications stopped for one teammate",
        "customer_name": "Rohan Gupta",
        "customer_email": "rohan@example.com",
        "status": "waiting",
        "priority": "medium",
        "tags": "email,notifications",
        "agent_index": 1,
        "messages": [
            ("customer", "One of our agents stopped receiving ticket assignment emails yesterday. Everyone else is fine."),
            ("agent", "Thanks for reporting. This is usually a per-agent notification setting or a suppressed address. Could you check Profile → Notifications for that agent, and confirm the address under Settings → Billing hasn't bounced?"),
            ("customer", "Checking now, will confirm."),
        ],
    },
    {
        "subject": "SSO login loop for the whole team",
        "customer_name": "Priya Singh",
        "customer_email": "priya@example.com",
        "status": "urgent" if False else "open",
        "priority": "urgent",
        "tags": "sso,login",
        "agent_index": 0,
        "messages": [
            ("customer", "None of our 40 team members can log in via SSO since this morning — endless redirect loop. We're on the Enterprise plan and this is blocking everyone."),
            ("agent", "Understood, treating this as urgent. Most SSO loops come from a callback URL mismatch or clock drift on the identity provider side. Could your IT admin confirm the callback URL still matches what's in our SSO settings? Meanwhile any admin can use the magic-link sign-in on the login page."),
        ],
    },
    {
        "subject": "How do I export last quarter's tickets?",
        "customer_name": "Amit Verma",
        "customer_email": "amit@example.com",
        "status": "resolved",
        "priority": "low",
        "tags": "export,data",
        "agent_index": 1,
        "messages": [
            ("customer", "I need a CSV of all tickets from Q1 for an audit. Where do I find the export?"),
            ("agent", "Settings → Export → Tickets + conversations. Pick the date range Jan 1 – Mar 31 and choose CSV. Large exports are emailed as a download link valid for 72 hours."),
            ("customer", "Found it, thanks! Export is running now."),
            ("system", "Ticket marked resolved."),
        ],
    },
]


def seed(db) -> None:
    """Populate the database with categories, articles, agents and demo tickets."""
    from .database import Database  # noqa: F401 (type only, avoids cycle)

    with db.session() as s:
        if s.query(KbCategory).count() > 0:
            return  # already seeded

        cats: dict[str, KbCategory] = {}
        for c in KB_CATEGORIES:
            cat = KbCategory(**c)
            s.add(cat)
            cats[cat.slug] = cat
        s.flush()

        for a in KB_ARTICLES:
            s.add(KbArticle(category_id=cats[a["category"]].id, **{k: v for k, v in a.items() if k != "category"}))
        s.flush()

        agents: list[Agent] = []
        for ag in AGENTS:
            agent = Agent(**ag)
            s.add(agent)
            agents.append(agent)
        s.flush()

        for t in DEMO_TICKETS:
            agent = agents[t["agent_index"]] if t["agent_index"] is not None else None
            ticket = Ticket(
                subject=t["subject"],
                customer_name=t["customer_name"],
                customer_email=t["customer_email"],
                status=t["status"],
                priority=t["priority"],
                tags=t["tags"],
                agent=agent,
            )
            s.add(ticket)
            s.flush()
            for role, body in t["messages"]:
                s.add(Message(ticket=ticket, role=role, body=body, agent_id=agent.id if role == "agent" and agent else None))