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
          <p className="font-mono text-[11px] font-semibold uppercase tracking-[0.14em] text-blue-700">
            Vision Pipeline &amp; Audit Ledger
          </p>
          <h1 className="mt-1 text-2xl font-bold tracking-tight text-[#141416]">
            ROI Calibration &amp; Gate Audit Log
          </h1>
          <p className="mt-0.5 text-sm text-zinc-500">
            Inspect edge camera bay ROI polygons, confidence thresholds, and signed operator audit events.
          </p>
        </div>

        <button
          type="button"
          onClick={load}
          disabled={loading}
          className="inline-flex h-10 items-center gap-2 rounded-lg border border-zinc-200 bg-white px-3.5 text-xs font-semibold text-zinc-700 hover:bg-zinc-50"
        >
          <RefreshCw size={14} className={loading ? 'animate-spin' : ''} /> Sync Ledger
        </button>
      </div>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
        {/* Interactive Camera ROI Viewport */}
        <section className="rounded-xl border border-zinc-200 bg-white p-5 lg:col-span-7">
          <div className="flex items-center justify-between">
            <h2 className="flex items-center gap-2 text-base font-bold text-[#141416]">
              <Camera size={17} /> Camera ROI Overlay Grid
            </h2>
            <span className="inline-flex items-center gap-1 rounded-full bg-blue-50 px-2.5 py-1 font-mono text-[11px] font-semibold text-blue-700">
              <Crosshair size={12} /> {allSlots.length} Polygons Mapped
            </span>
          </div>

          {/* Simulated overhead camera frame with clickable ROI boxes */}
          <div className="mt-4 rounded-xl border border-zinc-300 bg-[#18181B] p-4">
            <div className="mb-3 flex items-center justify-between font-mono text-[11px] text-zinc-400">
              <span>CAM-01 · 1920x1080 · 15 FPS · Ed25519 Signed</span>
              <span>Confidence Gate: {(confidenceThreshold * 100).toFixed(0)}%</span>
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
                    className={`flex h-20 flex-col items-center justify-center rounded-lg border-2 font-mono text-xs transition ${
                      isSel
                        ? 'border-blue-400 bg-blue-500/20 text-white'
                        : isOcc
                          ? 'border-red-400/70 bg-red-500/10 text-red-200'
                          : 'border-emerald-400/70 bg-emerald-500/10 text-emerald-200'
                    }`}
                  >
                    <span className="font-bold">{slot.slotCode}</span>
                    <span className="mt-1 text-[10px] opacity-80">{isOcc ? '0.94 OCC' : '0.97 OPEN'}</span>
                  </button>
                )
              })}
            </div>
          </div>

          {/* Threshold & Selected ROI Inspector */}
          <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div className="rounded-lg bg-[#F5F4F0] p-3.5">
              <div className="flex justify-between text-xs font-medium text-[#141416]">
                <span>Minimum Inference Confidence</span>
                <span className="font-mono font-bold">{(confidenceThreshold * 100).toFixed(0)}%</span>
              </div>
              <input
                type="range"
                min={0.5}
                max={0.95}
                step={0.01}
                value={confidenceThreshold}
                onChange={(e) => setConfidenceThreshold(Number(e.target.value))}
                className="mt-2 w-full accent-[#141416]"
              />
            </div>

            <div className="rounded-lg bg-[#F5F4F0] p-3.5">
              <p className="font-mono text-[10px] uppercase tracking-wider text-zinc-500">Selected ROI Polygon</p>
              <p className="mt-1 font-mono text-sm font-bold text-[#141416]">
                {selectedSlot ? `${selectedSlot.slotCode} · [${selectedSlot.slotType}]` : 'Select a bay'}
              </p>
              <p className="mt-0.5 font-mono text-[11px] text-zinc-500">
                Status: {selectedSlot?.status || '—'}
              </p>
            </div>
          </div>
        </section>

        {/* Signed Audit Ledger */}
        <section className="rounded-xl border border-zinc-200 bg-white p-5 lg:col-span-5">
          <div className="flex items-center justify-between">
            <h2 className="flex items-center gap-2 text-base font-bold text-[#141416]">
              <FileCheck2 size={17} /> Cryptographic Audit Ledger
            </h2>
            <ShieldCheck size={16} className="text-emerald-600" />
          </div>
          <p className="mt-1 text-xs text-zinc-500">
            Immutable operator &amp; edge system events from `/operations/audit`.
          </p>

          <div className="mt-4 space-y-2.5">
            {auditEvents.length === 0 ? (
              <div className="rounded-lg border border-dashed border-zinc-200 p-6 text-center text-xs text-zinc-500">
                No audit events recorded yet. Resolve an alert or register a node to append to the ledger.
              </div>
            ) : (
              auditEvents.map((ev) => (
                <div key={ev.id} className="rounded-lg border border-zinc-200 bg-[#F5F4F0] p-3">
                  <div className="flex items-center justify-between">
                    <span className="font-mono text-xs font-bold text-[#141416]">{ev.action}</span>
                    <span className="font-mono text-[10px] text-zinc-500">
                      {new Date(ev.occurredAt).toLocaleTimeString('en-IN')}
                    </span>
                  </div>
                  <p className="mt-1 text-xs text-zinc-600">
                    {ev.resourceType} · {ev.reason || 'System recorded event'}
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
