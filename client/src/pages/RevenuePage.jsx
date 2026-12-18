import { useCallback, useEffect, useMemo, useState } from 'react'
import { IndianRupee, RefreshCw, Sliders, Wallet } from 'lucide-react'
import { api } from '../services/api'

export default function RevenuePage() {
  const [loading, setLoading] = useState(true)
  const [data, setData] = useState(null)

  // Interactive revenue simulator state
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
          <p className="font-mono text-[11px] font-semibold uppercase tracking-[0.14em] text-blue-700">
            Billing &amp; Yield Management
          </p>
          <h1 className="mt-1 text-2xl font-bold tracking-tight text-[#141416]">
            Revenue &amp; Tariff Yield
          </h1>
          <p className="mt-0.5 text-sm text-zinc-500">
            Real-time reservation ledger totals, payment channel mix, and tariff yield simulator.
          </p>
        </div>

        <button
          type="button"
          onClick={load}
          disabled={loading}
          className="inline-flex h-10 items-center gap-2 rounded-lg border border-zinc-200 bg-white px-3.5 text-xs font-semibold text-zinc-700 hover:bg-zinc-50"
        >
          <RefreshCw size={14} className={loading ? 'animate-spin' : ''} /> Refresh Ledger
        </button>
      </div>

      {/* KPI Strip */}
      <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
        <div className="rounded-xl border border-zinc-200 bg-white p-4">
          <p className="font-mono text-[11px] uppercase tracking-wider text-zinc-500">Booked Revenue</p>
          <p className="mt-1 font-mono text-2xl font-bold text-emerald-700">₹{data?.totalRevenue ?? 0}</p>
        </div>
        <div className="rounded-xl border border-zinc-200 bg-white p-4">
          <p className="font-mono text-[11px] uppercase tracking-wider text-zinc-500">Active Sessions</p>
          <p className="mt-1 font-mono text-2xl font-bold text-[#141416]">₹{data?.activeRevenue ?? 0}</p>
        </div>
        <div className="rounded-xl border border-zinc-200 bg-white p-4">
          <p className="font-mono text-[11px] uppercase tracking-wider text-zinc-500">Avg Ticket</p>
          <p className="mt-1 font-mono text-2xl font-bold text-blue-600">₹{data?.avgTicket ?? 0}</p>
        </div>
        <div className="rounded-xl border border-zinc-200 bg-white p-4">
          <p className="font-mono text-[11px] uppercase tracking-wider text-zinc-500">Avg Dwell</p>
          <p className="mt-1 font-mono text-2xl font-bold text-[#141416]">{data?.avgDurationHours ?? 0} hrs</p>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
        {/* Zone Revenue */}
        <section className="rounded-xl border border-zinc-200 bg-white p-5 lg:col-span-7">
          <h2 className="flex items-center gap-2 text-base font-bold text-[#141416]">
            <IndianRupee size={17} /> Revenue by Zone
          </h2>
          <div className="mt-4 space-y-4">
            {(data?.byZone || []).map((z) => {
              const pct = data?.totalRevenue ? Math.round((z.revenue / data.totalRevenue) * 100) : 0
              return (
                <div key={z.zoneId} className="rounded-lg bg-[#F5F4F0] p-4">
                  <div className="flex items-center justify-between text-sm">
                    <span className="font-semibold text-[#141416]">{z.name}</span>
                    <span className="font-mono font-bold text-emerald-700">₹{z.revenue}</span>
                  </div>
                  <div className="mt-2 h-2 w-full overflow-hidden rounded-full bg-zinc-200">
                    <div className="h-full rounded-full bg-[#141416]" style={{ width: `${Math.max(5, pct)}%` }} />
                  </div>
                  <div className="mt-2 flex justify-between font-mono text-[11px] text-zinc-500">
                    <span>{z.slotCount} bays · ₹{z.ratePerHour}/hr</span>
                    <span>{z.bookingCount} bookings ({pct}%)</span>
                  </div>
                </div>
              )
            })}
          </div>

          <h3 className="mt-6 flex items-center gap-2 text-sm font-bold text-[#141416]">
            <Wallet size={15} /> Payment Channels
          </h3>
          <div className="mt-3 grid grid-cols-3 gap-2">
            {methods.length === 0 ? (
              <p className="col-span-3 text-xs text-zinc-500">No settled transactions yet.</p>
            ) : (
              methods.map(([method, amount]) => (
                <div key={method} className="rounded-lg border border-zinc-200 p-3">
                  <p className="font-mono text-[10px] font-semibold uppercase text-zinc-500">{method}</p>
                  <p className="mt-1 font-mono text-base font-bold text-[#141416]">₹{amount}</p>
                </div>
              ))
            )}
          </div>
        </section>

        {/* Interactive Yield Simulator */}
        <section className="rounded-xl border border-zinc-200 bg-white p-5 lg:col-span-5">
          <h2 className="flex items-center gap-2 text-base font-bold text-[#141416]">
            <Sliders size={17} /> Monthly Tariff Simulator
          </h2>
          <p className="mt-1 text-xs text-zinc-500">
            Model monthly yield across {totalBays} bays by adjusting occupancy and blended rate.
          </p>

          <div className="mt-5 space-y-4">
            <div>
              <div className="flex justify-between text-xs font-medium">
                <span>Target Occupancy</span>
                <span className="font-mono font-bold text-[#141416]">{simOccupancy}%</span>
              </div>
              <input type="range" min={20} max={98} value={simOccupancy} onChange={(e) => setSimOccupancy(Number(e.target.value))} className="mt-1.5 w-full accent-[#141416]" />
            </div>

            <div>
              <div className="flex justify-between text-xs font-medium">
                <span>Blended Hourly Rate</span>
                <span className="font-mono font-bold text-[#141416]">₹{simAvgRate}/hr</span>
              </div>
              <input type="range" min={20} max={120} step={5} value={simAvgRate} onChange={(e) => setSimAvgRate(Number(e.target.value))} className="mt-1.5 w-full accent-[#141416]" />
            </div>

            <div>
              <div className="flex justify-between text-xs font-medium">
                <span>Active Operating Hours / Day</span>
                <span className="font-mono font-bold text-[#141416]">{simHoursPerDay} hrs</span>
              </div>
              <input type="range" min={6} max={24} value={simHoursPerDay} onChange={(e) => setSimHoursPerDay(Number(e.target.value))} className="mt-1.5 w-full accent-[#141416]" />
            </div>
          </div>

          <div className="mt-6 rounded-xl bg-[#141416] p-5 text-white">
            <p className="font-mono text-[11px] uppercase tracking-wider text-zinc-400">Projected 30-Day Gross</p>
            <p className="mt-1 font-mono text-3xl font-bold">₹{projectedMonthly.toLocaleString('en-IN')}</p>
            <p className="mt-1 text-xs text-zinc-400">Based on {totalBays} bays at {simOccupancy}% utilization</p>
          </div>
        </section>
      </div>
    </div>
  )
}
