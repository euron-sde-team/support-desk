import { useState } from "react"
import { type TicketDetail, type Agent, createMessage, updateTicket, getSuggestion, type AiSuggestion } from "../lib/api"

const STATUS_LABELS: Record<string, string> = {
  open: "Open",
  in_progress: "In Progress",
  waiting: "Waiting",
  resolved: "Resolved",
  closed: "Closed",
}

const STATUS_OPTIONS = ["open", "in_progress", "waiting", "resolved", "closed"]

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
      <div className="flex items-center gap-3 mb-4">
        <button onClick={onBack} className="text-sm text-brand-500 hover:underline">← Back</button>
        <h2 className="text-lg font-bold flex-1 truncate">{ticket.subject}</h2>
        <select
          value={ticket.status}
          onChange={(e) => handleStatusChange(e.target.value)}
          className="text-sm border rounded-lg px-2 py-1"
        >
          {STATUS_OPTIONS.map((s) => (
            <option key={s} value={s}>{STATUS_LABELS[s]}</option>
          ))}
        </select>
      </div>

      {/* Meta */}
      <div className="text-xs text-gray-500 mb-4 flex gap-3">
        <span>#{ticket.id}</span>
        <span>{ticket.customer_name} ({ticket.customer_email})</span>
        <span>Priority: {ticket.priority}</span>
        {ticket.agent_name && <span>Agent: {ticket.agent_name}</span>}
      </div>

      {/* Messages */}
      <div className="space-y-3 mb-6">
        {ticket.messages.map((m) => (
          <div
            key={m.id}
            className={`rounded-lg p-3 text-sm ${
              m.role === "agent"
                ? "bg-brand-50 border border-brand-100"
                : m.role === "system"
                ? "bg-gray-50 text-gray-500 italic"
                : "bg-white border border-gray-200"
            }`}
          >
            <div className="flex items-center gap-2 text-[10px] uppercase font-semibold text-gray-500 mb-1">
              <span>{m.role === "agent" ? `🛡️ ${m.agent_name || "Agent"}` : m.role === "system" ? "⚙️ System" : `👤 ${ticket.customer_name}`}</span>
              <span className="ml-auto">{new Date(m.created_at).toLocaleString()}</span>
            </div>
            <p className="whitespace-pre-wrap">{m.body}</p>
          </div>
        ))}
      </div>

      {/* AI suggestion */}
      <div className="mb-4">
        {suggestion ? (
          <div className="bg-amber-50 border border-amber-200 rounded-lg p-4 text-sm">
            <div className="font-semibold text-amber-800 mb-2">💡 AI Suggestion</div>
            <p className="whitespace-pre-wrap text-gray-700">{suggestion.suggestion}</p>
            {suggestion.sources.length > 0 && (
              <div className="mt-2 text-[10px] text-gray-500">
                Sources: {suggestion.sources.map((s) => s.title).join(", ")}
              </div>
            )}
            <button
              onClick={() => setSuggestion(null)}
              className="mt-2 text-xs text-amber-600 underline"
            >
              Dismiss
            </button>
          </div>
        ) : (
          <button
            onClick={handleSuggest}
            disabled={loadingSuggestion}
            className="text-sm text-brand-500 hover:underline disabled:opacity-40"
          >
            {loadingSuggestion ? "Loading..." : "💡 Get AI response suggestion"}
          </button>
        )}
      </div>

      {/* Reply */}
      <div className="bg-white border border-gray-200 rounded-lg p-4">
        <div className="flex items-center gap-3 mb-2">
          <select value={replyRole} onChange={(e) => setReplyRole(e.target.value as "agent" | "customer")} className="text-xs border rounded px-2 py-1">
            <option value="agent">Reply as Agent</option>
            <option value="customer">Reply as Customer</option>
          </select>
          {replyRole === "agent" && (
            <select value={replyAgentId || ""} onChange={(e) => setReplyAgentId(Number(e.target.value) || undefined)} className="text-xs border rounded px-2 py-1">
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
          className="w-full border rounded-lg p-3 text-sm resize-none focus:outline-none focus:ring-2 focus:ring-brand-400"
        />
        {error && <p className="text-xs text-red-500 mt-1">{error}</p>}
        <button
          onClick={handleSend}
          disabled={sending || !reply.trim()}
          className="mt-2 px-4 py-2 bg-brand-500 text-white text-sm font-semibold rounded-lg hover:bg-brand-600 disabled:opacity-40"
        >
          {sending ? "Sending..." : "Send reply"}
        </button>
      </div>
    </div>
  )
}