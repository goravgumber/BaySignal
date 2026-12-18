import { useCallback, useEffect, useState } from 'react'
import { BatteryCharging, Fuel, Leaf, RefreshCw, Timer } from 'lucide-react'
import { api } from '../services/api'

export default function EnvironmentPage() {
  const [loading, setLoading] = useState(true)
  const [env, setEnv] = useState(null)
  const [dailyTurnover, setDailyTurnover] = useState(48)

  const load = useCallback(async () => {
    setLoading(true)
    try {
      const facRes = await api.get('/parking/facilities')
      const list = facRes.data.data || []
      if (list.length > 0) {
        const res = await api.get(`/analytics/environmental/${list[0].id}`)
        setEnv(res.data.data)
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

  const annualCo2Kg = Math.round(dailyTurnover * 365 * 0.38)
  const annualFuelLiters = Math.round(dailyTurnover * 365 * 0.16)

  return (
    <div className="space-y-5">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="font-mono text-[11px] font-semibold uppercase tracking-[0.14em] text-emerald-700">
            Sustainability &amp; Cruising Reduction
          </p>
          <h1 className="mt-1 text-2xl font-bold tracking-tight text-[#141416]">
            CO2 &amp; Environmental Impact
          </h1>
          <p className="mt-0.5 text-sm text-zinc-500">
            Measured tailpipe emissions avoided by edge-guided bay routing and EV priority allocation.
          </p>
        </div>

        <button
          type="button"
          onClick={load}
          disabled={loading}
          className="inline-flex h-10 items-center gap-2 rounded-lg border border-zinc-200 bg-white px-3.5 text-xs font-semibold text-zinc-700 hover:bg-zinc-50"
        >
          <RefreshCw size={14} className={loading ? 'animate-spin' : ''} /> Recalculate
        </button>
      </div>

      <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
        <div className="rounded-xl border border-zinc-200 bg-white p-4">
          <p className="flex items-center gap-1.5 font-mono text-[11px] uppercase tracking-wider text-zinc-500">
            <Leaf size={13} className="text-emerald-600" /> CO2 Avoided
          </p>
          <p className="mt-1 font-mono text-2xl font-bold text-emerald-700">{env?.co2SavedKg ?? 0} kg</p>
        </div>
        <div className="rounded-xl border border-zinc-200 bg-white p-4">
          <p className="flex items-center gap-1.5 font-mono text-[11px] uppercase tracking-wider text-zinc-500">
            <Fuel size={13} className="text-blue-600" /> Fuel Saved
          </p>
          <p className="mt-1 font-mono text-2xl font-bold text-[#141416]">{env?.fuelSavedLiters ?? 0} L</p>
        </div>
        <div className="rounded-xl border border-zinc-200 bg-white p-4">
          <p className="flex items-center gap-1.5 font-mono text-[11px] uppercase tracking-wider text-zinc-500">
            <Timer size={13} className="text-amber-600" /> Search Time Saved
          </p>
          <p className="mt-1 font-mono text-2xl font-bold text-[#141416]">{env?.searchMinutesSaved ?? 0} min</p>
        </div>
        <div className="rounded-xl border border-zinc-200 bg-white p-4">
          <p className="flex items-center gap-1.5 font-mono text-[11px] uppercase tracking-wider text-zinc-500">
            <BatteryCharging size={13} className="text-emerald-600" /> EV Priority Bays
          </p>
          <p className="mt-1 font-mono text-2xl font-bold text-emerald-700">{env?.evBayCount ?? 0}</p>
        </div>
      </div>

      <section className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <div className="rounded-xl border border-zinc-200 bg-white p-5">
          <h2 className="text-base font-bold text-[#141416]">How Edge Guidance Cuts Emissions</h2>
          <p className="mt-1 text-xs text-zinc-500">
            Urban drivers spend an average of 4.2 minutes cruising for an open stall. Pre-locked bays and live edge occupancy eliminate blind aisle loops.
          </p>
          <div className="mt-4 space-y-3 text-sm">
            <div className="flex items-center justify-between rounded-lg bg-[#F5F4F0] p-3">
              <span className="text-zinc-600">Guided Sessions Tracked</span>
              <span className="font-mono font-bold text-[#141416]">{env?.guidedSessions ?? 0}</span>
            </div>
            <div className="flex items-center justify-between rounded-lg bg-[#F5F4F0] p-3">
              <span className="text-zinc-600">Avg Idle Reduction / Session</span>
              <span className="font-mono font-bold text-emerald-700">4.2 min</span>
            </div>
            <div className="flex items-center justify-between rounded-lg bg-[#F5F4F0] p-3">
              <span className="text-zinc-600">CO2 Factor per Guided Park</span>
              <span className="font-mono font-bold text-[#141416]">0.38 kg</span>
            </div>
          </div>
        </div>

        <div className="rounded-xl border border-zinc-200 bg-white p-5">
          <h2 className="text-base font-bold text-[#141416]">Annualized Offset Forecaster</h2>
          <p className="mt-1 text-xs text-zinc-500">
            Slide daily facility turnover to project annual CO2 and fuel savings.
          </p>
          <div className="mt-5">
            <div className="flex justify-between text-xs font-medium">
              <span>Daily Guided Vehicles</span>
              <span className="font-mono font-bold text-[#141416]">{dailyTurnover} / day</span>
            </div>
            <input
              type="range"
              min={10}
              max={250}
              value={dailyTurnover}
              onChange={(e) => setDailyTurnover(Number(e.target.value))}
              className="mt-2 w-full accent-emerald-700"
            />
          </div>
          <div className="mt-5 grid grid-cols-2 gap-3">
            <div className="rounded-xl bg-emerald-50 p-4">
              <p className="font-mono text-[10px] uppercase tracking-wider text-emerald-800">Annual CO2 Saved</p>
              <p className="mt-1 font-mono text-2xl font-bold text-emerald-900">{annualCo2Kg.toLocaleString('en-IN')} kg</p>
            </div>
            <div className="rounded-xl bg-[#F5F4F0] p-4">
              <p className="font-mono text-[10px] uppercase tracking-wider text-zinc-600">Annual Fuel Saved</p>
              <p className="mt-1 font-mono text-2xl font-bold text-[#141416]">{annualFuelLiters.toLocaleString('en-IN')} L</p>
            </div>
          </div>
        </div>
      </section>
    </div>
  )
}
