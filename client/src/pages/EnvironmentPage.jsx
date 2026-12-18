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
          <h1 className="text-2xl font-bold text-ink">
            CO2 &amp; environmental impact
          </h1>
          <p className="mt-1 text-sm text-ink-muted">
            Measured tailpipe emissions avoided by edge-guided bay routing and EV priority allocation.
          </p>
        </div>

        <button
          type="button"
          onClick={load}
          disabled={loading}
          className="inline-flex h-10 items-center gap-2 rounded-lg border border-stone-border bg-stone-surface px-3.5 text-xs font-semibold text-ink hover:bg-stone-muted"
        >
          <RefreshCw size={14} className={loading ? 'animate-spin' : ''} /> Recalculate
        </button>
      </div>

      <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
        <div className="rounded-xl border border-stone-border bg-stone-surface p-4">
          <p className="flex items-center gap-1.5 text-xs text-ink-muted">
            <Leaf size={13} className="text-emerald-700" /> CO2 avoided
          </p>
          <p className="mt-1 font-mono text-2xl font-bold text-emerald-700">{env?.co2SavedKg ?? 0} kg</p>
        </div>
        <div className="rounded-xl border border-stone-border bg-stone-surface p-4">
          <p className="flex items-center gap-1.5 text-xs text-ink-muted">
            <Fuel size={13} className="text-blue-700" /> Fuel saved
          </p>
          <p className="mt-1 font-mono text-2xl font-bold text-ink">{env?.fuelSavedLiters ?? 0} L</p>
        </div>
        <div className="rounded-xl border border-stone-border bg-stone-surface p-4">
          <p className="flex items-center gap-1.5 text-xs text-ink-muted">
            <Timer size={13} className="text-amber-700" /> Search time saved
          </p>
          <p className="mt-1 font-mono text-2xl font-bold text-ink">{env?.searchMinutesSaved ?? 0} min</p>
        </div>
        <div className="rounded-xl border border-stone-border bg-stone-surface p-4">
          <p className="flex items-center gap-1.5 text-xs text-ink-muted">
            <BatteryCharging size={13} className="text-emerald-700" /> EV priority bays
          </p>
          <p className="mt-1 font-mono text-2xl font-bold text-emerald-700">{env?.evBayCount ?? 0}</p>
        </div>
      </div>

      <section className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <div className="rounded-xl border border-stone-border bg-stone-surface p-5">
          <h2 className="text-base font-bold text-ink">How edge guidance cuts emissions</h2>
          <p className="mt-1 text-xs text-ink-muted">
            Urban drivers spend an average of 4.2 minutes cruising for an open stall. Pre-locked bays and live edge occupancy eliminate blind aisle loops.
          </p>
          <div className="mt-4 space-y-3 text-sm">
            <div className="flex items-center justify-between rounded-lg bg-stone-base p-3">
              <span className="text-ink-muted">Guided sessions tracked</span>
              <span className="font-mono font-bold text-ink">{env?.guidedSessions ?? 0}</span>
            </div>
            <div className="flex items-center justify-between rounded-lg bg-stone-base p-3">
              <span className="text-ink-muted">Average idle reduction per session</span>
              <span className="font-mono font-bold text-emerald-700">4.2 min</span>
            </div>
            <div className="flex items-center justify-between rounded-lg bg-stone-base p-3">
              <span className="text-ink-muted">CO2 factor per guided park</span>
              <span className="font-mono font-bold text-ink">0.38 kg</span>
            </div>
          </div>
        </div>

        <div className="rounded-xl border border-stone-border bg-stone-surface p-5">
          <h2 className="text-base font-bold text-ink">Annualized offset forecaster</h2>
          <p className="mt-1 text-xs text-ink-muted">
            Slide daily facility turnover to project annual CO2 and fuel savings.
          </p>
          <div className="mt-5">
            <div className="flex justify-between text-xs font-medium text-ink">
              <span>Daily guided vehicles</span>
              <span className="font-mono font-bold">{dailyTurnover} / day</span>
            </div>
            <input
              type="range"
              min={10}
              max={250}
              value={dailyTurnover}
              onChange={(e) => setDailyTurnover(Number(e.target.value))}
              className="mt-2 w-full accent-ink"
            />
          </div>
          <div className="mt-5 grid grid-cols-2 gap-3">
            <div className="rounded-xl bg-emerald-50 p-4">
              <p className="text-xs font-medium text-emerald-800">Annual CO2 saved</p>
              <p className="mt-1 font-mono text-2xl font-bold text-emerald-900">{annualCo2Kg.toLocaleString('en-IN')} kg</p>
            </div>
            <div className="rounded-xl bg-stone-base p-4">
              <p className="text-xs font-medium text-ink-muted">Annual fuel saved</p>
              <p className="mt-1 font-mono text-2xl font-bold text-ink">{annualFuelLiters.toLocaleString('en-IN')} L</p>
            </div>
          </div>
        </div>
      </section>
    </div>
  )
}
