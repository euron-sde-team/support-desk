import { type Ticket } from "../lib/api"

const STATUS_COLORS: Record<string, string> = {
  open: "bg-blue-50 text-blue-700 ring-1 ring-blue-200/70",
  in_progress: "bg-amber-50 text-amber-700 ring-1 ring-amber-200/70",
  waiting: "bg-purple-50 text-purple-700 ring-1 ring-purple-200/70",
  resolved: "bg-emerald-50 text-emerald-700 ring-1 ring-emerald-200/70",
  closed: "bg-slate-100 text-slate-500 ring-1 ring-slate-200",
}

const PRIORITY_COLORS: Record<string, string> = {
  urgent: "bg-gradient-to-r from-red-500 to-rose-500 text-white shadow-sm shadow-rose-500/30",
  high: "bg-gradient-to-r from-orange-400 to-orange-500 text-white shadow-sm shadow-orange-500/30",
  medium: "bg-amber-100 text-amber-800 ring-1 ring-amber-200/70",
  low: "bg-slate-100 text-slate-500 ring-1 ring-slate-200",
}

const PRIORITY_DOT: Record<string, string> = {
  urgent: "bg-white",
  high: "bg-white/90",
  medium: "bg-amber-500",
  low: "bg-slate-400",
}

const STATUS_LABELS: Record<string, string> = {
  open: "Open",
  in_progress: "In Progress",
  waiting: "Waiting",
  resolved: "Resolved",
  closed: "Closed",
}

function initials(name: string) {
  return name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0]!.toUpperCase())
    .join("")
}

export default function TicketCard({
  ticket,
  onClick,
}: {
  ticket: Ticket
  onClick: () => void
}) {
  return (
    <button
      onClick={onClick}
      className="group w-full text-left bg-white rounded-2xl border border-slate-200/80 p-5 shadow-[0_2px_10px_-6px_rgba(15,23,42,0.08)] hover:-translate-y-0.5 hover:border-brand-300 hover:shadow-[0_14px_32px_-14px_rgba(79,70,229,0.35)] transition-all duration-200"
    >
      <div className="flex items-start justify-between gap-3">
        <div className="flex items-start gap-3 min-w-0">
          <span className="shrink-0 w-9 h-9 rounded-full bg-gradient-to-br from-brand-100 to-brand-200 text-brand-700 text-[11px] font-bold flex items-center justify-center ring-1 ring-brand-200/60">
            {initials(ticket.customer_name)}
          </span>
          <div className="min-w-0">
            <h3 className="font-semibold text-sm text-slate-900 leading-snug group-hover:text-brand-700 transition-colors">{ticket.subject}</h3>
            <div className="mt-1 flex items-center gap-1.5 text-xs text-slate-400">
              <span className="truncate">{ticket.customer_name}</span>
              <span>·</span>
              <span className="truncate">{ticket.customer_email}</span>
            </div>
          </div>
        </div>
        <span className={`shrink-0 inline-flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-wide px-2.5 py-1 rounded-full ${PRIORITY_COLORS[ticket.priority] || "bg-slate-100"}`}>
          <span className={`w-1.5 h-1.5 rounded-full ${PRIORITY_DOT[ticket.priority] || "bg-slate-400"}`} />
          {ticket.priority}
        </span>
      </div>
      <div className="mt-3.5 pt-3 border-t border-slate-100 flex items-center gap-2">
        <span className={`text-[10px] font-bold uppercase tracking-wide px-2.5 py-1 rounded-full ${STATUS_COLORS[ticket.status] || "bg-slate-100"}`}>
          {STATUS_LABELS[ticket.status] || ticket.status}
        </span>
        {ticket.agent_name && (
          <span className="text-[11px] text-slate-400 inline-flex items-center gap-1">
            <svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5"><path d="M5 12h14m-6-6 6 6-6 6"/></svg>
            {ticket.agent_name}
          </span>
        )}
        {ticket.tags && (
          <span className="text-[10px] text-slate-400 ml-auto truncate max-w-[45%]">{ticket.tags.split(",").join(" · ")}</span>
        )}
      </div>
    </button>
  )
}