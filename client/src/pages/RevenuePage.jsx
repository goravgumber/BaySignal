import { useCallback, useEffect, useMemo, useState } from 'react'
import { IndianRupee, RefreshCw, Sliders, Wallet } from 'lucide-react'
import { api } from '../services/api'

export default function RevenuePage() {
  const [loading, setLoading] = useState(true)
  const [data, setData] = useState(null)

  const [simOccupancy, setSimOccupancy] = useState(72)
  const [simAvgRate, setSimAvgRate] = useState(40)
  const [simHoursPerDay, setSimHoursPerDay] = useState(14)

  const load = useCallback(async () => {
    setLoading(true)
    try {
      const facRes = await api.get('/parking/facilities')
      const list = facRes.data.data || []
      if (list.length > 0) {
        const revRes = await api.get(`/analytics/revenue/${list[0].id}`)
        setData(revRes.data.data)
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

  const totalBays = useMemo(
    () => (data?.byZone || []).reduce((sum, z) => sum + (z.slotCount || 0), 0) || 16,
    [data]
  )

  const projectedMonthly = useMemo(() => {
    const daily = totalBays * (simOccupancy / 100) * simHoursPerDay * simAvgRate
    return Math.round(daily * 30)
  }, [totalBays, simOccupancy, simHoursPerDay, simAvgRate])

  const methods = Object.entries(data?.byMethod || {})

  return (
    <div className="space-y-5">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold text-ink">
            Revenue &amp; tariff yield
          </h1>
          <p className="mt-1 text-sm text-ink-muted">
            Real-time reservation ledger totals, payment channel mix, and tariff yield simulator.
          </p>
        </div>

        <button
          type="button"
          onClick={load}
          disabled={loading}
          className="inline-flex h-10 items-center gap-2 rounded-lg border border-stone-border bg-stone-surface px-3.5 text-xs font-semibold text-ink hover:bg-stone-muted"
        >
          <RefreshCw size={14} className={loading ? 'animate-spin' : ''} /> Refresh ledger
        </button>
      </div>

      {/* KPI Strip */}
      <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
        <div className="rounded-xl border border-stone-border bg-stone-surface p-4">
          <p className="text-xs text-ink-muted">Booked revenue</p>
          <p className="mt-1 font-mono text-2xl font-bold text-emerald-700">₹{data?.totalRevenue ?? 0}</p>
        </div>
        <div className="rounded-xl border border-stone-border bg-stone-surface p-4">
          <p className="text-xs text-ink-muted">Active sessions</p>
          <p className="mt-1 font-mono text-2xl font-bold text-ink">₹{data?.activeRevenue ?? 0}</p>
        </div>
        <div className="rounded-xl border border-stone-border bg-stone-surface p-4">
          <p className="text-xs text-ink-muted">Average ticket</p>
          <p className="mt-1 font-mono text-2xl font-bold text-blue-700">₹{data?.avgTicket ?? 0}</p>
        </div>
        <div className="rounded-xl border border-stone-border bg-stone-surface p-4">
          <p className="text-xs text-ink-muted">Average dwell</p>
          <p className="mt-1 font-mono text-2xl font-bold text-ink">{data?.avgDurationHours ?? 0} hrs</p>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
        <section className="rounded-xl border border-stone-border bg-stone-surface p-5 lg:col-span-7">
          <h2 className="flex items-center gap-2 text-base font-bold text-ink">
            <IndianRupee size={17} /> Revenue by zone
          </h2>
          <div className="mt-4 space-y-4">
            {(data?.byZone || []).map((z) => {
              const pct = data?.totalRevenue ? Math.round((z.revenue / data.totalRevenue) * 100) : 0
              return (
                <div key={z.zoneId} className="rounded-lg bg-stone-base p-4">
                  <div className="flex items-center justify-between text-sm">
                    <span className="font-semibold text-ink">{z.name}</span>
                    <span className="font-mono font-bold text-emerald-700">₹{z.revenue}</span>
                  </div>
                  <div className="mt-2 h-2 w-full overflow-hidden rounded-full bg-stone-muted">
                    <div className="h-full rounded-full bg-ink" style={{ width: `${Math.max(5, pct)}%` }} />
                  </div>
                  <div className="mt-2 flex justify-between text-xs text-ink-muted">
                    <span>{z.slotCount} bays at ₹{z.ratePerHour}/hr</span>
                    <span>{z.bookingCount} bookings ({pct}%)</span>
                  </div>
                </div>
              )
            })}
          </div>

          <h3 className="mt-6 flex items-center gap-2 text-sm font-bold text-ink">
            <Wallet size={15} /> Payment channels
          </h3>
          <div className="mt-3 grid grid-cols-3 gap-2">
            {methods.length === 0 ? (
              <p className="col-span-3 text-xs text-ink-muted">No settled transactions yet.</p>
            ) : (
              methods.map(([method, amount]) => (
                <div key={method} className="rounded-lg border border-stone-border p-3">
                  <p className="text-xs font-medium text-ink-muted">{method}</p>
                  <p className="mt-1 font-mono text-base font-bold text-ink">₹{amount}</p>
                </div>
              ))
            )}
          </div>
        </section>

        <section className="rounded-xl border border-stone-border bg-stone-surface p-5 lg:col-span-5">
          <h2 className="flex items-center gap-2 text-base font-bold text-ink">
            <Sliders size={17} /> Monthly tariff simulator
          </h2>
          <p className="mt-1 text-xs text-ink-muted">
            Model monthly yield across {totalBays} bays by adjusting occupancy and blended rate.
          </p>

          <div className="mt-5 space-y-4">
            <div>
              <div className="flex justify-between text-xs font-medium text-ink">
                <span>Target occupancy</span>
                <span className="font-mono font-bold">{simOccupancy}%</span>
              </div>
              <input type="range" min={20} max={98} value={simOccupancy} onChange={(e) => setSimOccupancy(Number(e.target.value))} className="mt-1.5 w-full accent-ink" />
            </div>

            <div>
              <div className="flex justify-between text-xs font-medium text-ink">
                <span>Blended hourly rate</span>
                <span className="font-mono font-bold">₹{simAvgRate}/hr</span>
              </div>
              <input type="range" min={20} max={120} step={5} value={simAvgRate} onChange={(e) => setSimAvgRate(Number(e.target.value))} className="mt-1.5 w-full accent-ink" />
            </div>

            <div>
              <div className="flex justify-between text-xs font-medium text-ink">
                <span>Active operating hours / day</span>
                <span className="font-mono font-bold">{simHoursPerDay} hrs</span>
              </div>
              <input type="range" min={6} max={24} value={simHoursPerDay} onChange={(e) => setSimHoursPerDay(Number(e.target.value))} className="mt-1.5 w-full accent-ink" />
            </div>
          </div>

          <div className="mt-6 rounded-xl bg-ink p-5 text-ink-onDark">
            <p className="text-xs text-stone-muted">Projected 30-day gross</p>
            <p className="mt-1 font-mono text-3xl font-bold">₹{projectedMonthly.toLocaleString('en-IN')}</p>
            <p className="mt-1 text-xs text-stone-muted">Based on {totalBays} bays at {simOccupancy}% utilization</p>
          </div>
        </section>
      </div>
    </div>
  )
}
