import { type Dashboard } from "../lib/api"

export default function DashboardWidget({ data }: { data: Dashboard }) {
  return (
    <div className="grid grid-cols-2 md:grid-cols-4 gap-3 mb-6">
      <div className="bg-white border border-gray-200 rounded-lg p-4">
        <div className="text-2xl font-bold text-gray-900">{data.total_tickets}</div>
        <div className="text-xs text-gray-500">Total Tickets</div>
      </div>
      <div className="bg-white border border-gray-200 rounded-lg p-4">
        <div className="text-2xl font-bold text-blue-600">{data.open_tickets}</div>
        <div className="text-xs text-gray-500">Open</div>
      </div>
      <div className="bg-white border border-gray-200 rounded-lg p-4">
        <div className="text-2xl font-bold text-amber-600">{data.in_progress}</div>
        <div className="text-xs text-gray-500">In Progress</div>
      </div>
      <div className="bg-white border border-gray-200 rounded-lg p-4">
        <div className="text-2xl font-bold text-green-600">{data.resolved_today}</div>
        <div className="text-xs text-gray-500">Resolved Today</div>
      </div>

      {/* Priority breakdown */}
      <div className="col-span-2 md:col-span-4 bg-white border border-gray-200 rounded-lg p-4">
        <div className="text-xs uppercase font-semibold text-gray-500 mb-2">By Priority</div>
        <div className="flex gap-3">
          {Object.entries(data.by_priority).map(([k, v]) => (
            <div key={k} className="flex items-center gap-1">
              <span className={`w-2 h-2 rounded-full ${
                k === "urgent" ? "bg-red-500" : k === "high" ? "bg-orange-500" : k === "medium" ? "bg-yellow-400" : "bg-gray-300"
              }`} />
              <span className="text-sm font-medium">{v}</span>
              <span className="text-xs text-gray-400">{k}</span>
            </div>
          ))}
        </div>
      </div>

      {/* Status breakdown */}
      <div className="col-span-2 md:col-span-4 bg-white border border-gray-200 rounded-lg p-4">
        <div className="text-xs uppercase font-semibold text-gray-500 mb-2">By Status</div>
        <div className="flex gap-3 flex-wrap">
          {Object.entries(data.by_status).map(([k, v]) => (
            <div key={k} className="flex items-center gap-1">
              <span className={`w-2 h-2 rounded-full ${
                k === "open" ? "bg-blue-500" : k === "in_progress" ? "bg-amber-500" : k === "waiting" ? "bg-purple-500" : k === "resolved" ? "bg-green-500" : "bg-gray-400"
              }`} />
              <span className="text-sm font-medium">{v}</span>
              <span className="text-xs text-gray-400">{k.replace("_", " ")}</span>
            </div>
          ))}
        </div>
      </div>

      {data.avg_response_minutes !== null && (
        <div className="col-span-2 md:col-span-4 bg-white border border-gray-200 rounded-lg p-4">
          <div className="text-xs uppercase font-semibold text-gray-500 mb-1">Avg First Response Time</div>
          <div className="text-xl font-bold text-brand-600">{data.avg_response_minutes} minutes</div>
        </div>
      )}
    </div>
  )
}