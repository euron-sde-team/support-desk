import { useState } from "react"
import { type TicketDetail, type Agent, createMessage, updateTicket, getSuggestion, type AiSuggestion } from "../lib/api"

const STATUS_LABELS: Record<string, string> = {
  open: "Open",
  in_progress: "In Progress",
  waiting: "Waiting",
  resolved: "Resolved",
  closed: "Closed",
}

const STATUS_COLORS: Record<string, string> = {
  open: "bg-blue-50 text-blue-700 ring-1 ring-blue-200/70",
  in_progress: "bg-amber-50 text-amber-700 ring-1 ring-amber-200/70",
  waiting: "bg-purple-50 text-purple-700 ring-1 ring-purple-200/70",
  resolved: "bg-emerald-50 text-emerald-700 ring-1 ring-emerald-200/70",
  closed: "bg-slate-100 text-slate-500 ring-1 ring-slate-200",
}

const PRIORITY_COLORS: Record<string, string> = {
  urgent: "bg-gradient-to-r from-red-500 to-rose-500 text-white",
  high: "bg-gradient-to-r from-orange-400 to-orange-500 text-white",
  medium: "bg-amber-100 text-amber-800 ring-1 ring-amber-200/70",
  low: "bg-slate-100 text-slate-500 ring-1 ring-slate-200",
}

const STATUS_OPTIONS = ["open", "in_progress", "waiting", "resolved", "closed"]

function initials(name: string) {
  return name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0]!.toUpperCase())
    .join("") || "?"
}

export default function TicketDetail({
  ticket,
  agents,
  onBack,
  onRefresh,
}: {
  ticket: TicketDetail
  agents: Agent[]
  onBack: () => void
  onRefresh: () => void
}) {
  const [reply, setReply] = useState("")
  const [replyRole, setReplyRole] = useState<"agent" | "customer">("agent")
  const [replyAgentId, setReplyAgentId] = useState<number | undefined>(ticket.agent_id || undefined)
  const [sending, setSending] = useState(false)
  const [suggestion, setSuggestion] = useState<AiSuggestion | null>(null)
  const [loadingSuggestion, setLoadingSuggestion] = useState(false)
  const [error, setError] = useState("")

  const handleSend = async () => {
    if (!reply.trim()) return
    setSending(true)
    setError("")
    try {
      await createMessage(ticket.id, {
        role: replyRole,
        body: reply.trim(),
        agent_id: replyRole === "agent" ? replyAgentId : undefined,
      })
      setReply("")
      onRefresh()
    } catch (e: any) {
      setError(e.message)
    } finally {
      setSending(false)
    }
  }

  const handleStatusChange = async (status: string) => {
    try {
      await updateTicket(ticket.id, { status })
      onRefresh()
    } catch (e: any) {
      setError(e.message)
    }
  }

  const handleSuggest = async () => {
    setLoadingSuggestion(true)
    setError("")
    try {
      const s = await getSuggestion(ticket.id)
      setSuggestion(s)
    } catch (e: any) {
      setError(e.message)
    } finally {
      setLoadingSuggestion(false)
    }
  }

  return (
    <div className="max-w-3xl mx-auto">
      {/* Header */}
      <div className="bg-white/80 backdrop-blur-md border border-slate-200/80 rounded-2xl p-4 mb-4 shadow-[0_8px_30px_-20px_rgba(79,70,229,0.4)] flex items-center gap-3">
        <button
          onClick={onBack}
          className="shrink-0 inline-flex items-center gap-1.5 text-sm font-semibold text-slate-500 hover:text-brand-700 bg-slate-50 hover:bg-brand-50 border border-slate-200 hover:border-brand-200 rounded-xl px-3 py-1.5 transition-all duration-200"
        >
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5"><path d="M19 12H5m7-7-7 7 7 7"/></svg>
          Back
        </button>
        <h2 className="text-base font-bold tracking-tight flex-1 truncate text-slate-900">{ticket.subject}</h2>
        <span className={`shrink-0 text-[10px] font-bold uppercase tracking-wide px-2.5 py-1 rounded-full ${STATUS_COLORS[ticket.status]}`}>
          {STATUS_LABELS[ticket.status]}
        </span>
        <select
          value={ticket.status}
          onChange={(e) => handleStatusChange(e.target.value)}
          className="shrink-0 text-sm bg-slate-50 border border-slate-200 rounded-xl px-2.5 py-1.5 focus:outline-none focus:ring-2 focus:ring-brand-300/60 focus:border-brand-400 transition-all cursor-pointer"
        >
          {STATUS_OPTIONS.map((s) => (
            <option key={s} value={s}>{STATUS_LABELS[s]}</option>
          ))}
        </select>
      </div>

      {/* Meta */}
      <div className="text-xs text-slate-400 mb-5 px-1 flex flex-wrap gap-x-4 gap-y-1.5">
        <span className="font-mono font-semibold text-slate-500">#{ticket.id}</span>
        <span>{ticket.customer_name} ({ticket.customer_email})</span>
        <span className={`inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wide ${PRIORITY_COLORS[ticket.priority] || "bg-slate-100"}`}>
          {ticket.priority} priority
        </span>
        {ticket.agent_name && <span>Agent: <span className="font-semibold text-slate-600">{ticket.agent_name}</span></span>}
      </div>

      {/* Messages */}
      <div className="space-y-3 mb-6">
        {ticket.messages.map((m) => {
          const isAgent = m.role === "agent"
          const isSystem = m.role === "system"
          const author = isAgent ? m.agent_name || "Agent" : ticket.customer_name
          return (
            <div key={m.id} className={`flex gap-3 ${isAgent ? "" : "flex-row-reverse"}`}>
              {!isSystem && (
                <span className={`shrink-0 w-8 h-8 rounded-full text-[10px] font-bold flex items-center justify-center ring-1 ${
                  isAgent
                    ? "bg-gradient-to-br from-brand-500 to-brand-700 text-white ring-brand-300/50 shadow-md shadow-brand-500/25"
                    : "bg-gradient-to-br from-slate-100 to-slate-200 text-slate-600 ring-slate-300/60"
                }`}>
                  {initials(author)}
                </span>
              )}
              {isSystem ? (
                <div className="flex-1 text-center">
                  <p className="inline-block text-[11px] text-slate-400 italic bg-slate-100/80 border border-slate-200/70 rounded-full px-3 py-1">
                    ⚙️ {m.body}
                  </p>
                </div>
              ) : (
                <div
                  className={`max-w-[85%] rounded-2xl p-4 text-sm shadow-[0_2px_10px_-6px_rgba(15,23,42,0.1)] ${
                    isAgent
                      ? "bg-gradient-to-br from-brand-50 to-indigo-50/70 border border-brand-100 rounded-tl-md"
                      : "bg-white border border-slate-200/80 rounded-tr-md"
                  }`}
                >
                  <div className="flex items-center gap-2 text-[10px] uppercase font-bold tracking-wider text-slate-400 mb-1.5">
                    <span className={isAgent ? "text-brand-600" : ""}>{author}</span>
                    <span className="ml-auto font-medium normal-case tracking-normal">{new Date(m.created_at).toLocaleString()}</span>
                  </div>
                  <p className="whitespace-pre-wrap text-slate-700 leading-relaxed">{m.body}</p>
                </div>
              )}
            </div>
          )
        })}
      </div>

      {/* AI suggestion */}
      <div className="mb-5">
        {suggestion ? (
          <div className="ai-gradient-card p-5 text-sm">
            <div className="flex items-center gap-2 font-bold text-slate-900 mb-2">
              <span className="w-7 h-7 rounded-lg bg-gradient-to-br from-amber-400 to-amber-500 text-white flex items-center justify-center shadow-md shadow-amber-500/30">
                <svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor"><path d="M12 2l1.9 5.7L19.5 9l-5.6 1.3L12 16l-1.9-5.7L4.5 9l5.6-1.3z"/><path d="M19 14l.9 2.6 2.6.9-2.6.9L19 21l-.9-2.6-2.6-.9 2.6-.9z" opacity="0.7"/></svg>
              </span>
              AI Suggestion
            </div>
            <p className="whitespace-pre-wrap text-slate-600 leading-relaxed">{suggestion.suggestion}</p>
            {suggestion.sources.length > 0 && (
              <div className="mt-3 flex flex-wrap gap-1.5">
                {suggestion.sources.map((s, i) => (
                  <span key={i} className="text-[10px] font-medium text-slate-500 bg-white/70 border border-slate-200 rounded-full px-2.5 py-1">📄 {s.title}</span>
                ))}
              </div>
            )}
            <button
              onClick={() => setSuggestion(null)}
              className="mt-3 text-xs font-semibold text-brand-600 hover:text-brand-700"
            >
              Dismiss
            </button>
          </div>
        ) : (
          <button
            onClick={handleSuggest}
            disabled={loadingSuggestion}
            className="group w-full inline-flex items-center justify-center gap-2 text-sm font-semibold text-brand-700 bg-gradient-to-r from-brand-50 via-indigo-50 to-violet-50 border border-brand-200/70 rounded-2xl py-3 hover:shadow-[0_10px_28px_-14px_rgba(99,102,241,0.5)] hover:border-brand-300 disabled:opacity-50 transition-all duration-200"
          >
            <svg width="15" height="15" viewBox="0 0 24 24" fill="currentColor" className="text-amber-500 group-hover:scale-110 transition-transform"><path d="M12 2l1.9 5.7L19.5 9l-5.6 1.3L12 16l-1.9-5.7L4.5 9l5.6-1.3z"/><path d="M19 14l.9 2.6 2.6.9-2.6.9L19 21l-.9-2.6-2.6-.9 2.6-.9z" opacity="0.7"/></svg>
            {loadingSuggestion ? "Generating suggestion..." : "Get AI response suggestion"}
          </button>
        )}
      </div>

      {/* Reply */}
      <div className="bg-white border border-slate-200/80 rounded-2xl p-5 shadow-[0_8px_30px_-20px_rgba(79,70,229,0.4)]">
        <div className="flex items-center gap-3 mb-3">
          <select value={replyRole} onChange={(e) => setReplyRole(e.target.value as "agent" | "customer")} className="text-xs font-medium bg-slate-50 border border-slate-200 rounded-xl px-2.5 py-1.5 focus:outline-none focus:ring-2 focus:ring-brand-300/60 transition-all cursor-pointer">
            <option value="agent">Reply as Agent</option>
            <option value="customer">Reply as Customer</option>
          </select>
          {replyRole === "agent" && (
            <select value={replyAgentId || ""} onChange={(e) => setReplyAgentId(Number(e.target.value) || undefined)} className="text-xs font-medium bg-slate-50 border border-slate-200 rounded-xl px-2.5 py-1.5 focus:outline-none focus:ring-2 focus:ring-brand-300/60 transition-all cursor-pointer">
              <option value="">Select agent</option>
              {agents.map((a) => (
                <option key={a.id} value={a.id}>{a.name}</option>
              ))}
            </select>
          )}
        </div>
        <textarea
          value={reply}
          onChange={(e) => setReply(e.target.value)}
          placeholder="Type your reply..."
          rows={3}
          className="w-full bg-slate-50/70 border border-slate-200 rounded-xl p-3.5 text-sm resize-none focus:outline-none focus:ring-2 focus:ring-brand-300/60 focus:border-brand-400 focus:bg-white transition-all"
        />
        {error && <p className="text-xs text-red-500 mt-1.5 font-medium">{error}</p>}
        <button
          onClick={handleSend}
          disabled={sending || !reply.trim()}
          className="mt-3 px-5 py-2.5 bg-gradient-to-r from-brand-500 to-brand-600 text-white text-sm font-semibold rounded-xl shadow-lg shadow-brand-500/25 hover:shadow-brand-500/40 hover:-translate-y-0.5 active:translate-y-0 disabled:opacity-40 disabled:hover:translate-y-0 transition-all duration-200"
        >
          {sending ? "Sending..." : "Send reply"}
        </button>
      </div>
    </div>
  )
}