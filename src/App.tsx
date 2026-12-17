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
      <header className="bg-white border-b border-gray-200 sticky top-0 z-10">
        <div className="max-w-6xl mx-auto px-4 py-3 flex items-center gap-4">
          <div className="flex items-center gap-2">
            <svg width="28" height="28" viewBox="0 0 32 32">
              <rect width="32" height="32" rx="7" fill="#0ea5e9"/>
              <path d="M8 22c0-1 .3-1.9.8-2.7L10 17v-3a6 6 0 0 1 12 0v3l1.2 2.3c.5.8.8 1.7.8 2.7a1 1 0 0 1-1 1h-3.5a3.5 3.5 0 0 1-7 0H9a1 1 0 0 1-1-1z" fill="none" stroke="#fff" stroke-width="2" stroke-linejoin="round"/>
            </svg>
            <span className="font-bold text-brand-600">HelpDesk</span>
          </div>
          <nav className="flex gap-1 ml-4">
            {(["tickets", "kb"] as const).map((v) => (
              <button
                key={v}
                onClick={() => { setView(v); if (v === "tickets") setSelectedTicket(null) }}
                className={`px-3 py-1.5 rounded-lg text-sm font-medium ${
                  view === v || (view === "detail" && v === "tickets")
                    ? "bg-brand-50 text-brand-700"
                    : "text-gray-600 hover:bg-gray-50"
                }`}
              >
                {v === "tickets" ? "Tickets" : "Knowledge Base"}
              </button>
            ))}
            <button
              onClick={() => setView("new")}
              className={`px-3 py-1.5 rounded-lg text-sm font-medium ${
                view === "new" ? "bg-brand-50 text-brand-700" : "text-gray-600 hover:bg-gray-50"
              }`}
            >
              + New Ticket
            </button>
          </nav>
          {dashboard && (
            <div className="ml-auto text-xs text-gray-500">
              {dashboard.open_tickets} open · {dashboard.in_progress} in progress
            </div>
          )}
        </div>
      </header>

      <main className="max-w-6xl mx-auto px-4 py-6">
        {error && <div className="bg-red-50 text-red-600 text-sm px-4 py-2 rounded-lg mb-4">{error}</div>}

        {/* Dashboard */}
        {dashboard && (view === "tickets" || view === "detail") && <DashboardWidget data={dashboard} />}

        {/* Ticket list */}
        {view === "tickets" && !selectedTicket && (
          <>
            {/* Filters */}
            <div className="flex flex-wrap gap-2 mb-4">
              <input
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search tickets..."
                className="border rounded-lg px-3 py-2 text-sm flex-1 min-w-[200px] focus:outline-none focus:ring-2 focus:ring-brand-400"
              />
              <select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)} className="border rounded-lg px-3 py-2 text-sm">
                {STATUS_FILTERS.map((s) => <option key={s} value={s}>{s || "All statuses"}</option>)}
              </select>
              <select value={priorityFilter} onChange={(e) => setPriorityFilter(e.target.value)} className="border rounded-lg px-3 py-2 text-sm">
                {PRIORITY_FILTERS.map((p) => <option key={p} value={p}>{p || "All priorities"}</option>)}
              </select>
              <select value={sortBy} onChange={(e) => setSortBy(e.target.value)} className="border rounded-lg px-3 py-2 text-sm">
                <option value="created_at">Newest first</option>
                <option value="priority">By priority</option>
                <option value="updated_at">Last updated</option>
              </select>
            </div>

            {loading && <p className="text-sm text-gray-400">Loading...</p>}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {tickets.map((t) => (
                <TicketCard key={t.id} ticket={t} onClick={() => openTicket(t.id)} />
              ))}
            </div>
            {!loading && tickets.length === 0 && (
              <p className="text-sm text-gray-400 mt-4">No tickets found.</p>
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
            <h2 className="text-lg font-bold mb-4">New Ticket</h2>
            <div className="bg-white border border-gray-200 rounded-lg p-6 space-y-3">
              <div>
                <label className="text-xs font-semibold text-gray-500">Subject</label>
                <input value={newSubject} onChange={(e) => setNewSubject(e.target.value)} className="w-full mt-1 border rounded-lg px-3 py-2 text-sm" />
              </div>
              <div>
                <label className="text-xs font-semibold text-gray-500">Customer name</label>
                <input value={newCustomer} onChange={(e) => setNewCustomer(e.target.value)} className="w-full mt-1 border rounded-lg px-3 py-2 text-sm" />
              </div>
              <div>
                <label className="text-xs font-semibold text-gray-500">Customer email</label>
                <input value={newEmail} onChange={(e) => setNewEmail(e.target.value)} type="email" className="w-full mt-1 border rounded-lg px-3 py-2 text-sm" />
              </div>
              <div>
                <label className="text-xs font-semibold text-gray-500">Priority</label>
                <select value={newPriority} onChange={(e) => setNewPriority(e.target.value)} className="w-full mt-1 border rounded-lg px-3 py-2 text-sm">
                  <option value="low">Low</option>
                  <option value="medium">Medium</option>
                  <option value="high">High</option>
                  <option value="urgent">Urgent</option>
                </select>
              </div>
              <button
                onClick={handleCreate}
                disabled={creating || !newSubject.trim() || !newCustomer.trim() || !newEmail.trim()}
                className="w-full py-2.5 bg-brand-500 text-white font-semibold rounded-lg hover:bg-brand-600 disabled:opacity-40"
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