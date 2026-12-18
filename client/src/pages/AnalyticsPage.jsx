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
          <h1 className="text-2xl font-bold text-ink">
            Occupancy analytics
          </h1>
          <p className="mt-1 text-sm text-ink-muted">
            {facility ? `${facility.name} (${facility.city})` : 'Real-time zone saturation and hourly demand curve.'}
          </p>
        </div>

        <button
          type="button"
          onClick={load}
          disabled={loading}
          className="inline-flex h-10 items-center gap-2 rounded-lg border border-stone-border bg-stone-surface px-3.5 text-xs font-semibold text-ink hover:bg-stone-muted"
        >
          <RefreshCw size={14} className={loading ? 'animate-spin' : ''} /> Refresh metrics
        </button>
      </div>

      {/* KPI Strip */}
      <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
        <div className="rounded-xl border border-stone-border bg-stone-surface p-4">
          <p className="text-xs text-ink-muted">Live saturation</p>
          <p className="mt-1 font-mono text-2xl font-bold text-ink">{summary.occupancyPct}%</p>
        </div>
        <div className="rounded-xl border border-stone-border bg-stone-surface p-4">
          <p className="text-xs text-ink-muted">Available bays</p>
          <p className="mt-1 font-mono text-2xl font-bold text-emerald-700">{summary.available} / {summary.total}</p>
        </div>
        <div className="rounded-xl border border-stone-border bg-stone-surface p-4">
          <p className="text-xs text-ink-muted">Online edge nodes</p>
          <p className="mt-1 font-mono text-2xl font-bold text-blue-700">{health?.onlineDevices ?? 0} / {health?.totalDevices ?? 0}</p>
        </div>
        <div className="rounded-xl border border-stone-border bg-stone-surface p-4">
          <p className="text-xs text-ink-muted">Open alerts</p>
          <p className="mt-1 font-mono text-2xl font-bold text-amber-700">{health?.unresolvedAlerts ?? 0}</p>
        </div>
      </div>

      {/* Hourly Curve */}
      <section className="rounded-xl border border-stone-border bg-stone-surface p-5">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="flex items-center gap-2 text-base font-bold text-ink">
              <BarChart3 size={17} /> Hourly demand profile
            </h2>
            <p className="text-xs text-ink-muted">Projected facility occupancy curve anchored to live bay state.</p>
          </div>
          <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2.5 py-1 text-xs font-medium text-emerald-700">
            <Activity size={12} /> Live anchored
          </span>
        </div>

        <div className="mt-6 grid h-52 grid-cols-9 items-end gap-2 sm:gap-4">
          {curve.map((pt) => (
            <div key={pt.hour} className="flex h-full flex-col items-center justify-end gap-2">
              <span className="font-mono text-xs font-semibold text-ink">{pt.occupancyPct}%</span>
              <div className="flex w-full flex-1 items-end rounded-lg bg-stone-base p-1">
                <div
                  className="w-full rounded-md bg-ink transition-transform duration-300"
                  style={{ height: `${Math.max(8, pt.occupancyPct)}%` }}
                />
              </div>
              <span className="font-mono text-xs text-ink-muted">{pt.hour}</span>
            </div>
          ))}
        </div>
      </section>

      {/* Zone Matrix */}
      <section className="rounded-xl border border-stone-border bg-stone-surface p-5">
        <h2 className="flex items-center gap-2 text-base font-bold text-ink">
          <Layers size={17} /> Zone utilization matrix
        </h2>
        <div className="mt-4 overflow-x-auto">
          <table className="w-full min-w-[600px] text-sm">
            <thead className="border-b border-stone-border text-xs font-medium text-ink-muted">
              <tr>
                <th className="py-2.5 text-left">Zone</th>
                <th className="py-2.5 text-left">Tariff</th>
                <th className="py-2.5 text-left">Available</th>
                <th className="py-2.5 text-left">Occupied</th>
                <th className="py-2.5 text-left">Reserved</th>
                <th className="py-2.5 text-left">Utilization</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-stone-border">
              {zones.map((z) => (
                <tr key={z.id}>
                  <td className="py-3 font-semibold text-ink">{z.name}</td>
                  <td className="py-3 font-mono text-xs text-ink-muted">₹{z.ratePerHour}/hr</td>
                  <td className="py-3 font-mono text-xs font-semibold text-emerald-700">{z.available}</td>
                  <td className="py-3 font-mono text-xs font-semibold text-red-700">{z.occupied}</td>
                  <td className="py-3 font-mono text-xs font-semibold text-amber-700">{z.reserved}</td>
                  <td className="py-3">
                    <div className="flex items-center gap-2">
                      <div className="h-2 w-28 overflow-hidden rounded-full bg-stone-muted">
                        <div className="h-full rounded-full bg-ink" style={{ width: `${z.utilizationPct}%` }} />
                      </div>
                      <span className="font-mono text-xs font-semibold text-ink">{z.utilizationPct}%</span>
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
