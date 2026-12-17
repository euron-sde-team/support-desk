import { type Ticket } from "../lib/api"

const STATUS_COLORS: Record<string, string> = {
  open: "bg-blue-100 text-blue-700",
  in_progress: "bg-amber-100 text-amber-700",
  waiting: "bg-purple-100 text-purple-700",
  resolved: "bg-green-100 text-green-700",
  closed: "bg-gray-100 text-gray-600",
}

const PRIORITY_COLORS: Record<string, string> = {
  urgent: "bg-red-500 text-white",
  high: "bg-orange-500 text-white",
  medium: "bg-yellow-400 text-gray-800",
  low: "bg-gray-200 text-gray-600",
}

const STATUS_LABELS: Record<string, string> = {
  open: "Open",
  in_progress: "In Progress",
  waiting: "Waiting",
  resolved: "Resolved",
  closed: "Closed",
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
      className="w-full text-left bg-white rounded-lg border border-gray-200 p-4 hover:border-brand-400 hover:shadow-sm transition-all"
    >
      <div className="flex items-start justify-between gap-2">
        <h3 className="font-medium text-sm text-gray-900 leading-snug">{ticket.subject}</h3>
        <span className={`shrink-0 text-[10px] font-semibold px-2 py-0.5 rounded-full ${PRIORITY_COLORS[ticket.priority] || "bg-gray-100"}`}>
          {ticket.priority}
        </span>
      </div>
      <div className="mt-2 flex items-center gap-2 text-xs text-gray-500">
        <span>{ticket.customer_name}</span>
        <span>·</span>
        <span>{ticket.customer_email}</span>
      </div>
      <div className="mt-2 flex items-center gap-2">
        <span className={`text-[10px] font-semibold px-2 py-0.5 rounded-full ${STATUS_COLORS[ticket.status] || "bg-gray-100"}`}>
          {STATUS_LABELS[ticket.status] || ticket.status}
        </span>
        {ticket.agent_name && (
          <span className="text-[10px] text-gray-400">→ {ticket.agent_name}</span>
        )}
        {ticket.tags && (
          <span className="text-[10px] text-gray-400 ml-auto">{ticket.tags.split(",").join(" · ")}</span>
        )}
      </div>
    </button>
  )
}