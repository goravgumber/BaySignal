import { useCallback, useEffect, useState } from 'react'
import { Camera, Crosshair, FileCheck2, RefreshCw, ShieldCheck } from 'lucide-react'
import { api } from '../services/api'

export default function RoiCalibrationPage() {
  const [loading, setLoading] = useState(true)
  const [zones, setZones] = useState([])
  const [selectedSlot, setSelectedSlot] = useState(null)
  const [confidenceThreshold, setConfidenceThreshold] = useState(0.78)
  const [auditEvents, setAuditEvents] = useState([])

  const load = useCallback(async () => {
    setLoading(true)
    try {
      const facRes = await api.get('/parking/facilities')
      const list = facRes.data.data || []
      if (list.length > 0) {
        const [zoneRes, auditRes] = await Promise.all([
          api.get(`/parking/facilities/${list[0].id}/zones`),
          api.get('/operations/audit?limit=12').catch(() => ({ data: { data: [] } }))
        ])
        const zList = zoneRes.data.data || []
        setZones(zList)
        setAuditEvents(auditRes.data.data || [])
        const firstSlot = zList.flatMap((z) => z.slots || [])[0]
        if (firstSlot && !selectedSlot) setSelectedSlot(firstSlot)
      }
    } catch {
      // ignore
    } finally {
      setLoading(false)
    }
  }, [selectedSlot])

  useEffect(() => {
    load()
  }, [load])

  const allSlots = zones.flatMap((z) => z.slots || [])

  return (
    <div className="space-y-5">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold text-ink">
            ROI calibration &amp; gate audit
          </h1>
          <p className="mt-1 text-sm text-ink-muted">
            Inspect edge camera bay ROI polygons, confidence thresholds, and signed operator audit events.
          </p>
        </div>

        <button
          type="button"
          onClick={load}
          disabled={loading}
          className="inline-flex h-10 items-center gap-2 rounded-lg border border-stone-border bg-stone-surface px-3.5 text-xs font-semibold text-ink hover:bg-stone-muted"
        >
          <RefreshCw size={14} className={loading ? 'animate-spin' : ''} /> Sync ledger
        </button>
      </div>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
        <section className="rounded-xl border border-stone-border bg-stone-surface p-5 lg:col-span-7">
          <div className="flex items-center justify-between">
            <h2 className="flex items-center gap-2 text-base font-bold text-ink">
              <Camera size={17} /> Camera ROI overlay grid
            </h2>
            <span className="inline-flex items-center gap-1 rounded-full bg-blue-50 px-2.5 py-1 text-xs font-medium text-blue-700">
              <Crosshair size={12} /> {allSlots.length} polygons mapped
            </span>
          </div>

          <div className="mt-4 rounded-xl border border-stone-border bg-stone-dark p-4">
            <div className="mb-3 flex flex-wrap items-center justify-between gap-2 text-xs text-stone-muted">
              <span>CAM-01 (1920x1080, 15 FPS, Ed25519)</span>
              <span className="font-mono">Confidence gate: {(confidenceThreshold * 100).toFixed(0)}%</span>
            </div>

            <div className="grid grid-cols-4 gap-2 sm:grid-cols-5">
              {allSlots.slice(0, 10).map((slot) => {
                const isSel = selectedSlot?.id === slot.id
                const isOcc = slot.status === 'OCCUPIED'
                return (
                  <button
                    key={slot.id}
                    type="button"
                    onClick={() => setSelectedSlot(slot)}
                    className={`flex h-20 flex-col items-center justify-center rounded-lg border-2 font-mono text-xs transition-colors ${
                      isSel
                        ? 'border-blue-400 bg-blue-500/20 text-ink-onDark'
                        : isOcc
                          ? 'border-red-400/70 bg-red-500/10 text-red-200'
                          : 'border-emerald-400/70 bg-emerald-500/10 text-emerald-200'
                    }`}
                  >
                    <span className="font-bold">{slot.slotCode}</span>
                    <span className="mt-1 text-xs opacity-80">{isOcc ? '0.94 OCC' : '0.97 OPEN'}</span>
                  </button>
                )
              })}
            </div>
          </div>

          <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div className="rounded-lg bg-stone-base p-3.5">
              <div className="flex justify-between text-xs font-medium text-ink">
                <span>Minimum inference confidence</span>
                <span className="font-mono font-bold">{(confidenceThreshold * 100).toFixed(0)}%</span>
              </div>
              <input
                type="range"
                min={0.5}
                max={0.95}
                step={0.01}
                value={confidenceThreshold}
                onChange={(e) => setConfidenceThreshold(Number(e.target.value))}
                className="mt-2 w-full accent-ink"
              />
            </div>

            <div className="rounded-lg bg-stone-base p-3.5">
              <p className="text-xs text-ink-muted">Selected ROI polygon</p>
              <p className="mt-1 font-mono text-sm font-bold text-ink">
                {selectedSlot ? `${selectedSlot.slotCode} (${selectedSlot.slotType})` : 'Select a bay'}
              </p>
              <p className="mt-0.5 text-xs text-ink-muted">
                Status: {selectedSlot?.status || 'None'}
              </p>
            </div>
          </div>
        </section>

        <section className="rounded-xl border border-stone-border bg-stone-surface p-5 lg:col-span-5">
          <div className="flex items-center justify-between">
            <h2 className="flex items-center gap-2 text-base font-bold text-ink">
              <FileCheck2 size={17} /> Cryptographic audit ledger
            </h2>
            <ShieldCheck size={16} className="text-emerald-700" />
          </div>
          <p className="mt-1 text-xs text-ink-muted">
            Immutable operator and edge system events from `/operations/audit`.
          </p>

          <div className="mt-4 space-y-2.5">
            {auditEvents.length === 0 ? (
              <div className="rounded-lg border border-dashed border-stone-border p-6 text-center text-xs text-ink-muted">
                No audit events recorded yet. Resolve an alert or register a node to append to the ledger.
              </div>
            ) : (
              auditEvents.map((ev) => (
                <div key={ev.id} className="rounded-lg border border-stone-border bg-stone-base p-3">
                  <div className="flex items-center justify-between">
                    <span className="font-mono text-xs font-bold text-ink">{ev.action}</span>
                    <span className="font-mono text-xs text-ink-muted">
                      {new Date(ev.occurredAt).toLocaleTimeString('en-IN')}
                    </span>
                  </div>
                  <p className="mt-1 text-xs text-ink-muted">
                    {ev.resourceType}: {ev.reason || 'System recorded event'}
                  </p>
                </div>
              ))
            )}
          </div>
        </section>
      </div>
    </div>
  )
}
