import { useCallback, useEffect, useState } from 'react'
import { Activity, BarChart3, Layers, RefreshCw } from 'lucide-react'
import { api } from '../services/api'

export default function AnalyticsPage() {
  const [loading, setLoading] = useState(true)
  const [facility, setFacility] = useState(null)
  const [occupancy, setOccupancy] = useState(null)
  const [health, setHealth] = useState(null)

  const load = useCallback(async () => {
    setLoading(true)
    try {
      const facRes = await api.get('/parking/facilities')
      const list = facRes.data.data || []
      if (list.length > 0) {
        setFacility(list[0])
        const [occRes, dashRes] = await Promise.all([
          api.get(`/analytics/occupancy/${list[0].id}`),
          api.get(`/analytics/dashboard/${list[0].id}`)
        ])
        setOccupancy(occRes.data.data)
        setHealth(dashRes.data.data)
      }
    } catch {
      // handled gracefully
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    load()
  }, [load])

  const summary = occupancy?.summary || { total: 0, occupied: 0, reserved: 0, available: 0, occupancyPct: 0 }
  const zones = occupancy?.zones || []
  const curve = occupancy?.hourlyCurve || []

  return (
    <div className="space-y-5">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="font-mono text-[11px] font-semibold uppercase tracking-[0.14em] text-blue-700">
            Utilization &amp; Telemetry
          </p>
          <h1 className="mt-1 text-2xl font-bold tracking-tight text-[#141416]">
            Occupancy Analytics
          </h1>
          <p className="mt-0.5 text-sm text-zinc-500">
            {facility ? `${facility.name} · ${facility.city}` : 'Real-time zone saturation and hourly demand curve.'}
          </p>
        </div>

        <button
          type="button"
          onClick={load}
          disabled={loading}
          className="inline-flex h-10 items-center gap-2 rounded-lg border border-zinc-200 bg-white px-3.5 text-xs font-semibold text-zinc-700 hover:bg-zinc-50"
        >
          <RefreshCw size={14} className={loading ? 'animate-spin' : ''} /> Refresh Metrics
        </button>
      </div>

      {/* KPI Strip */}
      <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
        <div className="rounded-xl border border-zinc-200 bg-white p-4">
          <p className="font-mono text-[11px] uppercase tracking-wider text-zinc-500">Live Saturation</p>
          <p className="mt-1 text-2xl font-bold text-[#141416]">{summary.occupancyPct}%</p>
        </div>
        <div className="rounded-xl border border-zinc-200 bg-white p-4">
          <p className="font-mono text-[11px] uppercase tracking-wider text-zinc-500">Available Bays</p>
          <p className="mt-1 text-2xl font-bold text-emerald-600">{summary.available} / {summary.total}</p>
        </div>
        <div className="rounded-xl border border-zinc-200 bg-white p-4">
          <p className="font-mono text-[11px] uppercase tracking-wider text-zinc-500">Online Edge Nodes</p>
          <p className="mt-1 text-2xl font-bold text-blue-600">{health?.onlineDevices ?? 0} / {health?.totalDevices ?? 0}</p>
        </div>
        <div className="rounded-xl border border-zinc-200 bg-white p-4">
          <p className="font-mono text-[11px] uppercase tracking-wider text-zinc-500">Open Alerts</p>
          <p className="mt-1 text-2xl font-bold text-amber-600">{health?.unresolvedAlerts ?? 0}</p>
        </div>
      </div>

      {/* Hourly Curve */}
      <section className="rounded-xl border border-zinc-200 bg-white p-5">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="flex items-center gap-2 text-base font-bold text-[#141416]">
              <BarChart3 size={17} /> Hourly Demand Profile
            </h2>
            <p className="text-xs text-zinc-500">Projected facility occupancy curve anchored to live bay state.</p>
          </div>
          <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2.5 py-1 font-mono text-[11px] font-semibold text-emerald-700">
            <Activity size={12} /> Live Anchored
          </span>
        </div>

        <div className="mt-6 grid h-52 grid-cols-9 items-end gap-2 sm:gap-4">
          {curve.map((pt) => (
            <div key={pt.hour} className="flex h-full flex-col items-center justify-end gap-2">
              <span className="font-mono text-[11px] font-semibold text-zinc-700">{pt.occupancyPct}%</span>
              <div className="flex w-full flex-1 items-end rounded-lg bg-[#F5F4F0] p-1">
                <div
                  className="w-full rounded-md bg-[#141416] transition-all duration-500"
                  style={{ height: `${Math.max(8, pt.occupancyPct)}%` }}
                />
              </div>
              <span className="font-mono text-[10px] text-zinc-500">{pt.hour}</span>
            </div>
          ))}
        </div>
      </section>

      {/* Zone Matrix */}
      <section className="rounded-xl border border-zinc-200 bg-white p-5">
        <h2 className="flex items-center gap-2 text-base font-bold text-[#141416]">
          <Layers size={17} /> Zone Utilization Matrix
        </h2>
        <div className="mt-4 overflow-x-auto">
          <table className="w-full min-w-[600px] text-sm">
            <thead className="border-b border-zinc-200 font-mono text-[11px] uppercase tracking-wider text-zinc-500">
              <tr>
                <th className="py-2.5 text-left">Zone</th>
                <th className="py-2.5 text-left">Tariff</th>
                <th className="py-2.5 text-left">Available</th>
                <th className="py-2.5 text-left">Occupied</th>
                <th className="py-2.5 text-left">Reserved</th>
                <th className="py-2.5 text-left">Utilization</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-zinc-100">
              {zones.map((z) => (
                <tr key={z.id}>
                  <td className="py-3 font-semibold text-[#141416]">{z.name}</td>
                  <td className="py-3 font-mono text-xs text-zinc-700">₹{z.ratePerHour}/hr</td>
                  <td className="py-3 font-mono text-xs font-semibold text-emerald-700">{z.available}</td>
                  <td className="py-3 font-mono text-xs font-semibold text-red-600">{z.occupied}</td>
                  <td className="py-3 font-mono text-xs font-semibold text-amber-600">{z.reserved}</td>
                  <td className="py-3">
                    <div className="flex items-center gap-2">
                      <div className="h-2 w-28 overflow-hidden rounded-full bg-zinc-100">
                        <div className="h-full rounded-full bg-[#141416]" style={{ width: `${z.utilizationPct}%` }} />
                      </div>
                      <span className="font-mono text-xs font-semibold text-[#141416]">{z.utilizationPct}%</span>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  )
}
