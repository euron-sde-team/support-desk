import { type Dashboard } from "../lib/api"

const STAT_STYLES = [
  { iconBg: "from-indigo-500/15 to-indigo-500/5", iconText: "text-indigo-600", value: "text-slate-900" },
  { iconBg: "from-blue-500/15 to-blue-500/5", iconText: "text-blue-600", value: "text-blue-600" },
  { iconBg: "from-amber-500/15 to-amber-500/5", iconText: "text-amber-600", value: "text-amber-600" },
  { iconBg: "from-emerald-500/15 to-emerald-500/5", iconText: "text-emerald-600", value: "text-emerald-600" },
]

const ICONS = [
  <path key="t" d="M4 4h16v12H8l-4 4z" strokeLinejoin="round" />,
  <path key="o" d="M12 8v4l2.5 2.5M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0z" strokeLinecap="round" strokeLinejoin="round" />,
  <path key="p" d="M13 2 4.5 13.5H11L9.5 22 19 10h-6.5z" strokeLinejoin="round" />,
  <path key="c" d="M20 6 9 17l-5-5" strokeLinecap="round" strokeLinejoin="round" />,
]

export default function DashboardWidget({ data }: { data: Dashboard }) {
  const stats = [
    { label: "Total Tickets", value: data.total_tickets },
    { label: "Open", value: data.open_tickets },
    { label: "In Progress", value: data.in_progress },
    { label: "Resolved Today", value: data.resolved_today },
  ]

  return (
    <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-8">
      {stats.map((s, i) => {
        const st = STAT_STYLES[i]
        return (
          <div
            key={s.label}
            className="relative bg-white rounded-2xl border border-slate-200/80 p-5 shadow-[0_2px_10px_-6px_rgba(15,23,42,0.08)] hover:-translate-y-0.5 hover:shadow-[0_14px_30px_-16px_rgba(79,70,229,0.3)] transition-all duration-200 overflow-hidden"
          >
            <div className={`absolute inset-x-0 top-0 h-0.5 bg-gradient-to-r from-transparent via-brand-300/60 to-transparent`} />
            <div className={`w-9 h-9 rounded-xl bg-gradient-to-br ${st.iconBg} ${st.iconText} flex items-center justify-center mb-3`}>
              <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8">{ICONS[i]}</svg>
            </div>
            <div className={`text-2xl font-extrabold tracking-tight ${st.value}`}>{s.value}</div>
            <div className="text-xs font-medium text-slate-400 mt-0.5">{s.label}</div>
          </div>
        )
      })}

      {/* Priority breakdown */}
      <div className="col-span-2 md:col-span-4 bg-white rounded-2xl border border-slate-200/80 p-5 shadow-[0_2px_10px_-6px_rgba(15,23,42,0.08)]">
        <div className="text-[11px] uppercase font-bold tracking-wider text-slate-400 mb-3">By Priority</div>
        <div className="flex gap-2.5 flex-wrap">
          {Object.entries(data.by_priority).map(([k, v]) => (
            <div key={k} className="flex items-center gap-2 bg-slate-50 border border-slate-100 rounded-xl px-3.5 py-2">
              <span className={`w-2 h-2 rounded-full ${
                k === "urgent" ? "bg-red-500" : k === "high" ? "bg-orange-500" : k === "medium" ? "bg-amber-400" : "bg-slate-300"
              }`} />
              <span className="text-sm font-bold text-slate-800">{v}</span>
              <span className="text-xs font-medium text-slate-400 capitalize">{k}</span>
            </div>
          ))}
        </div>
      </div>

      {/* Status breakdown */}
      <div className="col-span-2 md:col-span-4 bg-white rounded-2xl border border-slate-200/80 p-5 shadow-[0_2px_10px_-6px_rgba(15,23,42,0.08)]">
        <div className="text-[11px] uppercase font-bold tracking-wider text-slate-400 mb-3">By Status</div>
        <div className="flex gap-2.5 flex-wrap">
          {Object.entries(data.by_status).map(([k, v]) => (
            <div key={k} className="flex items-center gap-2 bg-slate-50 border border-slate-100 rounded-xl px-3.5 py-2">
              <span className={`w-2 h-2 rounded-full ${
                k === "open" ? "bg-blue-500" : k === "in_progress" ? "bg-amber-500" : k === "waiting" ? "bg-purple-500" : k === "resolved" ? "bg-emerald-500" : "bg-slate-400"
              }`} />
              <span className="text-sm font-bold text-slate-800">{v}</span>
              <span className="text-xs font-medium text-slate-400">{k.replace("_", " ")}</span>
            </div>
          ))}
        </div>
      </div>

      {data.avg_response_minutes !== null && (
        <div className="col-span-2 md:col-span-4 rounded-2xl p-5 bg-gradient-to-r from-brand-600 via-brand-500 to-indigo-500 text-white shadow-lg shadow-brand-500/30 relative overflow-hidden">
          <div className="absolute -right-6 -top-8 w-36 h-36 rounded-full bg-white/10 blur-xl" />
          <div className="text-[11px] uppercase font-bold tracking-wider text-white/70 mb-1">Avg First Response Time</div>
          <div className="text-2xl font-extrabold tracking-tight">{data.avg_response_minutes} minutes</div>
        </div>
      )}
    </div>
  )
}