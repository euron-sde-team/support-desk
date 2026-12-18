import { useEffect, useState, useCallback } from "react"
import {
  listTickets,
  getTicket,
  listAgents,
  listCategories,
  getDashboard,
  createTicket,
  type Ticket,
  type TicketDetail,
  type Agent,
  type KbCategory,
  type Dashboard,
} from "./lib/api"
import TicketCard from "./components/TicketCard"
import TicketDetailView from "./components/TicketDetail"
import KbViewer from "./components/KbViewer"
import DashboardWidget from "./components/DashboardWidget"

type View = "tickets" | "detail" | "kb" | "new"

const STATUS_FILTERS = ["", "open", "in_progress", "waiting", "resolved", "closed"]
const PRIORITY_FILTERS = ["", "low", "medium", "high", "urgent"]

export default function App() {
  const [view, setView] = useState<View>("tickets")
  const [tickets, setTickets] = useState<Ticket[]>([])
  const [selectedTicket, setSelectedTicket] = useState<TicketDetail | null>(null)
  const [agents, setAgents] = useState<Agent[]>([])
  const [categories, setCategories] = useState<KbCategory[]>([])
  const [dashboard, setDashboard] = useState<Dashboard | null>(null)
  const [search, setSearch] = useState("")
  const [statusFilter, setStatusFilter] = useState("")
  const [priorityFilter, setPriorityFilter] = useState("")
  const [sortBy, setSortBy] = useState("created_at")
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState("")

  // New ticket form
  const [newSubject, setNewSubject] = useState("")
  const [newCustomer, setNewCustomer] = useState("")
  const [newEmail, setNewEmail] = useState("")
  const [newPriority, setNewPriority] = useState("medium")
  const [creating, setCreating] = useState(false)

  const loadData = useCallback(async () => {
    setLoading(true)
    setError("")
    try {
      const [t, a, c, d] = await Promise.all([
        listTickets({ q: search || undefined, status: statusFilter || undefined, priority: priorityFilter || undefined, sort: sortBy }),
        listAgents(),
        listCategories(),
        getDashboard(),
      ])
      setTickets(t)
      setAgents(a)
      setCategories(c)
      setDashboard(d)
    } catch (e: any) {
      setError(e.message)
    } finally {
      setLoading(false)
    }
  }, [search, statusFilter, priorityFilter, sortBy])

  useEffect(() => { loadData() }, [loadData])

  const openTicket = async (id: number) => {
    try {
      const detail = await getTicket(id)
      setSelectedTicket(detail)
      setView("detail")
    } catch (e: any) {
      setError(e.message)
    }
  }

  const refreshTicket = async () => {
    if (selectedTicket) {
      const detail = await getTicket(selectedTicket.id)
      setSelectedTicket(detail)
    }
    loadData()
  }

  const handleCreate = async () => {
    if (!newSubject.trim() || !newCustomer.trim() || !newEmail.trim()) return
    setCreating(true)
    setError("")
    try {
      await createTicket({ subject: newSubject, customer_name: newCustomer, customer_email: newEmail, priority: newPriority })
      setNewSubject("")
      setNewCustomer("")
      setNewEmail("")
      setNewPriority("medium")
      setView("tickets")
      loadData()
    } catch (e: any) {
      setError(e.message)
    } finally {
      setCreating(false)
    }
  }

  return (
    <div className="min-h-screen">
      {/* Header */}
      <header className="bg-white/75 backdrop-blur-xl border-b border-slate-200/70 sticky top-0 z-20 shadow-[0_1px_0_rgba(15,23,42,0.02),0_8px_24px_-20px_rgba(79,70,229,0.35)]">
        <div className="max-w-6xl mx-auto px-4 py-3.5 flex items-center gap-4">
          <div className="flex items-center gap-2.5">
            <svg width="32" height="32" viewBox="0 0 32 32" className="drop-shadow-[0_4px_10px_rgba(99,102,241,0.35)]">
              <defs>
                <linearGradient id="lg-brand" x1="0" y1="0" x2="1" y2="1">
                  <stop offset="0%" stopColor="#6366f1"/>
                  <stop offset="100%" stopColor="#4338ca"/>
                </linearGradient>
              </defs>
              <rect width="32" height="32" rx="9" fill="url(#lg-brand)"/>
              <path d="M8 22c0-1 .3-1.9.8-2.7L10 17v-3a6 6 0 0 1 12 0v3l1.2 2.3c.5.8.8 1.7.8 2.7a1 1 0 0 1-1 1h-3.5a3.5 3.5 0 0 1-7 0H9a1 1 0 0 1-1-1z" fill="none" stroke="#fff" strokeWidth="2" strokeLinejoin="round"/>
            </svg>
            <span className="font-extrabold text-lg tracking-tight bg-gradient-to-r from-brand-600 to-brand-800 bg-clip-text text-transparent">HelpDesk</span>
          </div>
          <nav className="flex gap-1.5 ml-4">
            {(["tickets", "kb"] as const).map((v) => (
              <button
                key={v}
                onClick={() => { setView(v); if (v === "tickets") setSelectedTicket(null) }}
                className={`px-3.5 py-2 rounded-xl text-sm font-semibold transition-all duration-200 ${
                  view === v || (view === "detail" && v === "tickets")
                    ? "bg-brand-50 text-brand-700 ring-1 ring-brand-200 shadow-sm"
                    : "text-slate-500 hover:text-slate-800 hover:bg-white/70"
                }`}
              >
                {v === "tickets" ? "Tickets" : "Knowledge Base"}
              </button>
            ))}
            <button
              onClick={() => setView("new")}
              className={`px-3.5 py-2 rounded-xl text-sm font-semibold transition-all duration-200 ${
                view === "new"
                  ? "bg-gradient-to-r from-brand-500 to-brand-600 text-white shadow-md shadow-brand-500/25"
                  : "text-slate-500 hover:text-brand-700 hover:bg-white/70"
              }`}
            >
              + New Ticket
            </button>
          </nav>
          {dashboard && (
            <div className="ml-auto flex items-center gap-2">
              <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-blue-700 bg-blue-50 border border-blue-100 rounded-full px-3 py-1.5">
                <span className="w-1.5 h-1.5 rounded-full bg-blue-500 animate-pulse" />
                {dashboard.open_tickets} open
              </span>
              <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-amber-700 bg-amber-50 border border-amber-100 rounded-full px-3 py-1.5">
                <span className="w-1.5 h-1.5 rounded-full bg-amber-500" />
                {dashboard.in_progress} in progress
              </span>
            </div>
          )}
        </div>
      </header>

      <main className="max-w-6xl mx-auto px-4 py-8">
        {error && (
          <div className="bg-red-50 border border-red-200 text-red-700 text-sm font-medium px-4 py-3 rounded-xl mb-5 flex items-center gap-2">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><circle cx="12" cy="12" r="10"/><path d="M12 8v4m0 4h.01"/></svg>
            {error}
          </div>
        )}

        {/* Dashboard */}
        {dashboard && (view === "tickets" || view === "detail") && <DashboardWidget data={dashboard} />}

        {/* Ticket list */}
        {view === "tickets" && !selectedTicket && (
          <>
            {/* Filters */}
            <div className="bg-white/80 backdrop-blur-md border border-slate-200/80 rounded-2xl p-3 shadow-[0_8px_30px_-18px_rgba(79,70,229,0.25)] flex flex-wrap gap-2 mb-5">
              <div className="relative flex-1 min-w-[220px]">
                <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"><circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/></svg>
                <input
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Search tickets..."
                  className="w-full bg-slate-50/70 border border-slate-200 rounded-xl pl-9 pr-3 py-2.5 text-sm placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-brand-300/60 focus:border-brand-400 focus:bg-white transition-all"
                />
              </div>
              <select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)} className="bg-slate-50/70 border border-slate-200 rounded-xl px-3 py-2.5 text-sm text-slate-600 focus:outline-none focus:ring-2 focus:ring-brand-300/60 focus:border-brand-400 transition-all cursor-pointer">
                {STATUS_FILTERS.map((s) => <option key={s} value={s}>{s || "All statuses"}</option>)}
              </select>
              <select value={priorityFilter} onChange={(e) => setPriorityFilter(e.target.value)} className="bg-slate-50/70 border border-slate-200 rounded-xl px-3 py-2.5 text-sm text-slate-600 focus:outline-none focus:ring-2 focus:ring-brand-300/60 focus:border-brand-400 transition-all cursor-pointer">
                {PRIORITY_FILTERS.map((p) => <option key={p} value={p}>{p || "All priorities"}</option>)}
              </select>
              <select value={sortBy} onChange={(e) => setSortBy(e.target.value)} className="bg-slate-50/70 border border-slate-200 rounded-xl px-3 py-2.5 text-sm text-slate-600 focus:outline-none focus:ring-2 focus:ring-brand-300/60 focus:border-brand-400 transition-all cursor-pointer">
                <option value="created_at">Newest first</option>
                <option value="priority">By priority</option>
                <option value="updated_at">Last updated</option>
              </select>
            </div>

            {loading && <p className="text-sm text-slate-400 animate-pulse">Loading...</p>}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {tickets.map((t) => (
                <TicketCard key={t.id} ticket={t} onClick={() => openTicket(t.id)} />
              ))}
            </div>
            {!loading && tickets.length === 0 && (
              <div className="mt-6 border-2 border-dashed border-slate-200 rounded-2xl py-16 flex flex-col items-center text-center bg-white/50">
                <div className="w-14 h-14 rounded-2xl bg-brand-50 text-brand-500 flex items-center justify-center mb-3">
                  <svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8"><path d="M4 4h16v12H8l-4 4z"/></svg>
                </div>
                <p className="font-semibold text-slate-700">No tickets found</p>
                <p className="text-sm text-slate-400 mt-1">Try adjusting your search or filters.</p>
              </div>
            )}
          </>
        )}

        {/* Ticket detail */}
        {view === "detail" && selectedTicket && (
          <TicketDetailView
            ticket={selectedTicket}
            agents={agents}
            onBack={() => { setView("tickets"); setSelectedTicket(null) }}
            onRefresh={refreshTicket}
          />
        )}

        {/* KB viewer */}
        {view === "kb" && <KbViewer categories={categories} />}

        {/* New ticket form */}
        {view === "new" && (
          <div className="max-w-lg mx-auto">
            <div className="mb-5">
              <h2 className="text-xl font-extrabold tracking-tight text-slate-900">New Ticket</h2>
              <p className="text-sm text-slate-500 mt-0.5">Create a support ticket for a customer.</p>
            </div>
            <div className="bg-white border border-slate-200/80 rounded-2xl p-6 space-y-4 shadow-[0_16px_40px_-24px_rgba(79,70,229,0.35)]">
              <div>
                <label className="text-xs font-semibold text-slate-500 uppercase tracking-wide">Subject</label>
                <input value={newSubject} onChange={(e) => setNewSubject(e.target.value)} placeholder="Brief summary of the issue" className="w-full mt-1.5 bg-slate-50/70 border border-slate-200 rounded-xl px-3.5 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-brand-300/60 focus:border-brand-400 focus:bg-white transition-all" />
              </div>
              <div>
                <label className="text-xs font-semibold text-slate-500 uppercase tracking-wide">Customer name</label>
                <input value={newCustomer} onChange={(e) => setNewCustomer(e.target.value)} placeholder="Jane Doe" className="w-full mt-1.5 bg-slate-50/70 border border-slate-200 rounded-xl px-3.5 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-brand-300/60 focus:border-brand-400 focus:bg-white transition-all" />
              </div>
              <div>
                <label className="text-xs font-semibold text-slate-500 uppercase tracking-wide">Customer email</label>
                <input value={newEmail} onChange={(e) => setNewEmail(e.target.value)} type="email" placeholder="jane@example.com" className="w-full mt-1.5 bg-slate-50/70 border border-slate-200 rounded-xl px-3.5 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-brand-300/60 focus:border-brand-400 focus:bg-white transition-all" />
              </div>
              <div>
                <label className="text-xs font-semibold text-slate-500 uppercase tracking-wide">Priority</label>
                <select value={newPriority} onChange={(e) => setNewPriority(e.target.value)} className="w-full mt-1.5 bg-slate-50/70 border border-slate-200 rounded-xl px-3.5 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-brand-300/60 focus:border-brand-400 focus:bg-white transition-all cursor-pointer">
                  <option value="low">Low</option>
                  <option value="medium">Medium</option>
                  <option value="high">High</option>
                  <option value="urgent">Urgent</option>
                </select>
              </div>
              <button
                onClick={handleCreate}
                disabled={creating || !newSubject.trim() || !newCustomer.trim() || !newEmail.trim()}
                className="w-full py-3 bg-gradient-to-r from-brand-500 to-brand-600 text-white font-semibold rounded-xl shadow-lg shadow-brand-500/25 hover:shadow-brand-500/40 hover:-translate-y-0.5 active:translate-y-0 disabled:opacity-40 disabled:hover:translate-y-0 transition-all duration-200"
              >
                {creating ? "Creating..." : "Create ticket"}
              </button>
            </div>
          </div>
        )}
      </main>
    </div>
  )
}