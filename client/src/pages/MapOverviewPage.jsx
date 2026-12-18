import { useCallback, useEffect, useMemo, useState } from 'react'
import { AlertCircle, Bookmark, CarFront, Check, CircleHelp, Clock3, Grid2X2, Loader2, Radio, RefreshCw, Search, Table2, Wrench, X } from 'lucide-react'
import { api } from '../services/api'
import useSocket from '../hooks/useSocket'
import ToastContainer from '../components/ui/ToastContainer'
import SimulationPanel from '../components/SimulationPanel'
import { useAuth } from '../store/auth'

const statusMeta = {
  AVAILABLE: { label: 'Available', className: 'border-emerald-500/30 bg-emerald-500/10 text-emerald-300', Icon: Check },
  OCCUPIED: { label: 'Occupied', className: 'border-rose-500/30 bg-rose-500/10 text-rose-300', Icon: CarFront },
  RESERVED: { label: 'Reserved', className: 'border-amber-500/30 bg-amber-500/10 text-amber-300', Icon: Bookmark },
  DISABLED: { label: 'Out of service', className: 'border-slate-700 bg-slate-800/70 text-slate-400', Icon: Wrench },
  UNKNOWN: { label: 'Unverified', className: 'border-slate-700 bg-slate-800/70 text-slate-400', Icon: CircleHelp },
  CONFLICTING: { label: 'Needs review', className: 'border-rose-500/40 bg-rose-500/15 text-rose-200', Icon: AlertCircle }
}

function slotMeta(status) {
  return statusMeta[status] || { label: 'Unverified', className: 'border-slate-700 bg-slate-800/70 text-slate-400', Icon: CircleHelp }
}

function ReservationDialog({ slot, onClose, onCreated, addToast }) {
  const [driverName, setDriverName] = useState('')
  const [driverPhone, setDriverPhone] = useState('')
  const [vehicleNumber, setVehicleNumber] = useState('')
  const [durationHours, setDurationHours] = useState(2)
  const [submitting, setSubmitting] = useState(false)
  const [reservation, setReservation] = useState(null)

  async function submit(event) {
    event.preventDefault()
    setSubmitting(true)
    try {
      const response = await api.post('/reservations', {
        slotId: slot.id,
        vehicleNumber: vehicleNumber.trim().toUpperCase(),
        driverName: driverName.trim(),
        driverPhone: driverPhone.trim(),
        durationHours,
        startTime: new Date().toISOString()
      })
      setReservation(response.data.data)
      onCreated(slot.id)
      addToast({ type: 'success', title: 'Reservation created', message: response.data.data.reservationCode })
    } catch (error) {
      addToast({ type: 'error', title: 'Reservation was not created', message: error?.response?.data?.error || 'Check your connection and try again.' })
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <div className="fixed inset-0 z-[80] flex items-end justify-center bg-black/70 p-0 backdrop-blur-sm sm:items-center sm:p-4" role="presentation" onMouseDown={(event) => { if (event.target === event.currentTarget) onClose() }}>
      <section role="dialog" aria-modal="true" aria-labelledby="reservation-title" className="max-h-[92vh] w-full max-w-lg overflow-y-auto rounded-t-2xl border border-[#283244] bg-[#111620] p-5 text-slate-100 shadow-2xl sm:rounded-2xl sm:p-6">
        <div className="flex items-start justify-between gap-4">
          <div>
            <p className="font-mono text-xs uppercase tracking-wider text-sky-400">{slot.zone?.name} · {slot.slotCode}</p>
            <h2 id="reservation-title" className="mt-1 text-xl font-semibold text-white">{reservation ? 'Reservation created' : 'Reserve this bay'}</h2>
          </div>
          <button type="button" aria-label="Close dialog" onClick={onClose} className="flex h-10 w-10 items-center justify-center rounded-lg text-slate-400 hover:bg-[#1a2230] hover:text-white"><X size={19} /></button>
        </div>
        {reservation ? (
          <div className="mt-5 space-y-4">
            <div className="rounded-xl border border-emerald-500/30 bg-emerald-500/10 p-4">
              <p className="text-sm font-semibold text-emerald-300">Booking record saved</p>
              <p className="mt-1 font-mono text-lg text-white">{reservation.reservationCode}</p>
              <p className="mt-2 text-xs text-emerald-200/80">Reservation holds the bay window cleanly without overlapping concurrent bookings.</p>
            </div>
            <button type="button" onClick={onClose} className="min-h-11 w-full rounded-lg bg-sky-500 px-4 font-semibold text-slate-950 hover:bg-sky-400">Done</button>
          </div>
        ) : (
          <form onSubmit={submit} className="mt-5 space-y-4">
            <p className="rounded-lg border border-[#1e2636] bg-[#0b0e14] px-3 py-2 font-mono text-xs text-slate-300">Rate: ₹{slot.zone?.ratePerHour ?? '—'} / hour</p>
            <label className="block text-xs font-medium uppercase tracking-wider text-slate-400">Driver name<input value={driverName} onChange={(event) => setDriverName(event.target.value)} required maxLength={80} autoComplete="name" className="mt-1.5 min-h-11 w-full rounded-lg border border-[#283244] bg-[#0b0e14] px-3 text-sm text-slate-100 outline-none focus:border-sky-500" /></label>
            <label className="block text-xs font-medium uppercase tracking-wider text-slate-400">Phone number<input type="tel" value={driverPhone} onChange={(event) => setDriverPhone(event.target.value)} required minLength={8} maxLength={20} autoComplete="tel" className="mt-1.5 min-h-11 w-full rounded-lg border border-[#283244] bg-[#0b0e14] px-3 text-sm text-slate-100 outline-none focus:border-sky-500" /></label>
            <label className="block text-xs font-medium uppercase tracking-wider text-slate-400">Vehicle registration<input value={vehicleNumber} onChange={(event) => setVehicleNumber(event.target.value.toUpperCase())} required minLength={6} maxLength={20} autoComplete="off" placeholder="RJ 14 AB 1234" className="mt-1.5 min-h-11 w-full rounded-lg border border-[#283244] bg-[#0b0e14] px-3 font-mono text-sm uppercase text-slate-100 outline-none focus:border-sky-500" /></label>
            <label className="block text-xs font-medium uppercase tracking-wider text-slate-400">Duration<select value={durationHours} onChange={(event) => setDurationHours(Number(event.target.value))} className="mt-1.5 min-h-11 w-full rounded-lg border border-[#283244] bg-[#0b0e14] px-3 text-sm text-slate-100 outline-none focus:border-sky-500">{[1, 2, 3, 4, 6, 8, 12].map((hours) => <option key={hours} value={hours}>{hours} hour{hours > 1 ? 's' : ''}</option>)}</select></label>
            <button type="submit" disabled={submitting} className="flex min-h-11 w-full items-center justify-center gap-2 rounded-lg bg-sky-500 px-4 font-semibold text-slate-950 hover:bg-sky-400 disabled:cursor-wait disabled:opacity-70">{submitting ? <><Loader2 size={18} className="animate-spin" /> Creating reservation…</> : 'Confirm reservation'}</button>
          </form>
        )}
      </section>
    </div>
  )
}

export default function MapOverviewPage() {
  const { user } = useAuth()
  const [facilities, setFacilities] = useState([])
  const [facilityId, setFacilityId] = useState('')
  const [slots, setSlots] = useState([])
  const [summary, setSummary] = useState(null)
  const [loading, setLoading] = useState(true)
  const [loadError, setLoadError] = useState('')
  const [zoneFilter, setZoneFilter] = useState('ALL')
  const [statusFilter, setStatusFilter] = useState('ALL')
  const [query, setQuery] = useState('')
  const [view, setView] = useState('grid')
  const [selectedSlot, setSelectedSlot] = useState(null)
  const [bookingSlot, setBookingSlot] = useState(null)
  const [lastUpdatedAt, setLastUpdatedAt] = useState(null)
  const [simulationRunning, setSimulationRunning] = useState(false)
  const [toasts, setToasts] = useState([])
  const { isConnected, lastEvent } = useSocket(facilityId)
  const canSimulate = user?.permissions?.includes('simulation_write')

  const addToast = useCallback((toast) => setToasts((prev) => [...prev, { ...toast, id: crypto.randomUUID() }]), [])
  const removeToast = useCallback((id) => setToasts((prev) => prev.filter((item) => item.id !== id)), [])

  const refreshFacility = useCallback(async (id) => {
    const [slotsResponse, summaryResponse] = await Promise.all([
      api.get(`/parking/facilities/${id}/slots`),
      api.get(`/parking/summary/${id}`)
    ])
    setSlots(slotsResponse.data.data || [])
    setSummary(summaryResponse.data.data || null)
    setLastUpdatedAt(new Date())
  }, [])

  const loadFacilities = useCallback(async () => {
    setLoading(true)
    setLoadError('')
    try {
      const response = await api.get('/parking/facilities')
      const list = response.data.data || []
      setFacilities(list)
      const id = list.some((item) => item.id === facilityId) ? facilityId : list[0]?.id || ''
      setFacilityId(id)
      if (id && id === facilityId) await refreshFacility(id)
      else if (id) setLoading(true)
      else { setSlots([]); setSummary(null); setLastUpdatedAt(null) }
    } catch (error) {
      setLoadError(error?.response?.data?.error || 'Parking information could not be loaded.')
    } finally {
      setLoading(false)
    }
  }, [facilityId, refreshFacility])

  useEffect(() => { loadFacilities() }, [])

  useEffect(() => {
    if (!facilityId) return
    let cancelled = false
    setLoading(true)
    refreshFacility(facilityId).catch((error) => {
      if (!cancelled) setLoadError(error?.response?.data?.error || 'Parking information could not be loaded.')
    }).finally(() => { if (!cancelled) setLoading(false) })
    return () => { cancelled = true }
  }, [facilityId, refreshFacility])

  useEffect(() => {
    if (!facilityId) return undefined
    const interval = setInterval(() => {
      refreshFacility(facilityId).catch(() => {})
    }, 15000)
    return () => clearInterval(interval)
  }, [facilityId, refreshFacility])

  useEffect(() => {
    if (lastEvent?.type !== 'slot:updated' || !lastEvent.payload) return
    const update = lastEvent.payload
    setSlots((current) => current.map((slot) => {
      if (slot.id !== update.slotId) return slot
      const displayStatus = slot.reservationHold ? (update.status === 'AVAILABLE' ? 'RESERVED' : 'CONFLICTING') : update.status === 'RESERVED' ? 'UNKNOWN' : update.status
      return { ...slot, status: update.status, displayStatus }
    }))
    setLastUpdatedAt(new Date(lastEvent.at))
    if (facilityId) api.get(`/parking/summary/${facilityId}`).then((response) => setSummary(response.data.data || null)).catch(() => {})
  }, [lastEvent, facilityId])

  useEffect(() => {
    if (!canSimulate) return undefined
    let cancelled = false
    api.get('/simulation/status').then((response) => {
      if (!cancelled) setSimulationRunning(Boolean(response.data.data?.isRunning))
    }).catch(() => {})
    const interval = setInterval(() => {
      api.get('/simulation/status').then((response) => {
        if (!cancelled) setSimulationRunning(Boolean(response.data.data?.isRunning))
      }).catch(() => {})
    }, 5000)
    return () => { cancelled = true; clearInterval(interval) }
  }, [canSimulate])

  const zones = useMemo(() => [...new Map(slots.map((slot) => [slot.zone?.code || slot.zone?.name, slot.zone])).entries()].filter(([key]) => key).map(([key, zone]) => ({ key, name: zone?.name || key })), [slots])
  const filtered = useMemo(() => slots.filter((slot) => {
    const zone = slot.zone?.code || slot.zone?.name
    const zoneMatch = zoneFilter === 'ALL' || zone === zoneFilter || slot.zone?.name === zoneFilter
    const statusMatch = statusFilter === 'ALL' || (slot.displayStatus || slot.status) === statusFilter
    const queryMatch = `${slot.slotCode} ${slot.zone?.name || ''}`.toLowerCase().includes(query.trim().toLowerCase())
    return zoneMatch && statusMatch && queryMatch
  }), [slots, zoneFilter, statusFilter, query])

  const count = (status) => slots.filter((slot) => slot.status === status).length
  const activeFacility = facilities.find((facility) => facility.id === facilityId)
  const totalCount = summary?.total ?? slots.length
  const occupiedCount = summary?.occupied ?? count('OCCUPIED')
  const occupancyPct = totalCount > 0 ? Math.round((occupiedCount / totalCount) * 100) : 0

  return (
    <div className="space-y-5 text-slate-100">
      <ToastContainer toasts={toasts} onRemove={removeToast} />

      {/* Control Header */}
      <div className="flex flex-col gap-3 xl:flex-row xl:items-end xl:justify-between">
        <div className="min-w-0">
          <p className="font-mono text-xs font-semibold uppercase tracking-wider text-sky-400">Spatial Bay Control</p>
          <h1 className="mt-1 text-2xl font-semibold tracking-tight text-white">Live Facility Occupancy</h1>
          <p className="mt-1 text-sm text-slate-400">Edge-reported bay states, drive-lane layout, and reservation locks.</p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {facilities.length > 1 ? <label className="sr-only" htmlFor="facility-select">Select facility</label> : null}
          {facilities.length > 1 ? (
            <select id="facility-select" value={facilityId} onChange={(event) => setFacilityId(event.target.value)} className="min-h-10 min-w-52 rounded-lg border border-[#283244] bg-[#111620] px-3 text-sm text-slate-200">{facilities.map((facility) => <option key={facility.id} value={facility.id}>{facility.name}</option>)}</select>
          ) : (
            <span className="rounded-lg border border-[#1e2636] bg-[#111620] px-3 py-2 font-mono text-xs text-slate-200">{activeFacility?.name || (loading ? 'Loading facility…' : 'No facility configured')}</span>
          )}
          <span className={`inline-flex min-h-10 items-center gap-2 rounded-lg border px-3 font-mono text-xs ${isConnected ? 'border-emerald-500/30 bg-emerald-500/10 text-emerald-300' : 'border-[#283244] bg-[#111620] text-slate-400'}`}>
            <Radio size={14} className={isConnected ? 'animate-pulse text-emerald-400' : 'text-slate-500'} />
            {isConnected ? 'Edge Stream: Live' : 'Edge Stream: Offline'}
          </span>
          <button type="button" onClick={loadFacilities} disabled={loading} aria-label="Refresh parking data" className="flex h-10 w-10 items-center justify-center rounded-lg border border-[#283244] bg-[#111620] text-slate-300 hover:border-slate-500 disabled:opacity-60">
            <RefreshCw size={16} className={loading ? 'animate-spin' : ''} />
          </button>
        </div>
      </div>

      {simulationRunning ? (
        <div className="flex flex-wrap items-center gap-2 rounded-lg border border-violet-500/30 bg-violet-500/10 px-4 py-2.5 font-mono text-xs text-violet-200">
          <span className="rounded bg-violet-500/20 px-2 py-0.5 font-semibold text-violet-300">SIMULATION ACTIVE</span>
          <span>Edge telemetry is simulated for testing; bay updates reflect synthetic ROI frames.</span>
        </div>
      ) : null}

      {/* Telemetry KPI Strip + Occupancy Bar */}
      {summary ? (
        <section aria-label="Bay state summary" className="rounded-xl border border-[#1e2636] bg-[#111620] p-4">
          <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 xl:grid-cols-6">
            {[
              ['Total Bays', totalCount, 'text-white'],
              ['Available', summary.available ?? count('AVAILABLE'), 'text-emerald-400'],
              ['Occupied', occupiedCount, 'text-rose-400'],
              ['Reserved', summary.reserved ?? count('RESERVED'), 'text-amber-400'],
              ['Out of Service', summary.disabled ?? count('DISABLED'), 'text-slate-400'],
              ['Occupancy Rate', `${occupancyPct}%`, 'text-sky-400']
            ].map(([label, value, tone]) => (
              <div key={label} className="border-l-2 border-[#1e2636] pl-3">
                <p className="font-mono text-[10px] uppercase tracking-wider text-slate-500">{label}</p>
                <p className={`mt-1 font-mono text-2xl font-semibold tabular-nums ${tone}`}>{value}</p>
              </div>
            ))}
          </div>
          <div className="mt-4 h-1.5 w-full overflow-hidden rounded-full bg-[#1e2636]">
            <div className="h-full bg-gradient-to-r from-sky-400 to-rose-400 transition-all duration-500" style={{ width: `${occupancyPct}%` }} />
          </div>
        </section>
      ) : null}

      {canSimulate ? (
        <details className="rounded-xl border border-[#1e2636] bg-[#111620] px-4 py-3">
          <summary className="cursor-pointer font-mono text-xs text-slate-300 hover:text-sky-300">Edge Simulator Controls</summary>
          <div className="mt-3"><SimulationPanel facilityId={facilityId} /></div>
        </details>
      ) : null}

      {/* Filter & View Bar */}
      <section className="rounded-xl border border-[#1e2636] bg-[#111620] p-4">
        <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
          <div className="flex flex-wrap gap-2" aria-label="Filter by zone">
            {[{ key: 'ALL', name: 'All zones' }, ...zones].map((zone) => (
              <button key={zone.key} type="button" aria-pressed={zoneFilter === zone.key} onClick={() => setZoneFilter(zone.key)} className={`min-h-9 rounded-lg border px-3 font-mono text-xs transition ${zoneFilter === zone.key ? 'border-sky-500/50 bg-sky-500/15 text-sky-300' : 'border-[#283244] bg-[#0b0e14] text-slate-400 hover:text-slate-200'}`}>{zone.name}</button>
            ))}
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <label className="flex min-h-9 min-w-52 flex-1 items-center gap-2 rounded-lg border border-[#283244] bg-[#0b0e14] px-3 lg:flex-none">
              <Search size={14} className="text-slate-500" />
              <span className="sr-only">Search bays</span>
              <input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Find bay (e.g. A-01)" className="w-full bg-transparent text-xs text-slate-200 outline-none placeholder:text-slate-500" />
            </label>
            <select aria-label="Filter by status" value={statusFilter} onChange={(event) => setStatusFilter(event.target.value)} className="min-h-9 rounded-lg border border-[#283244] bg-[#0b0e14] px-3 text-xs text-slate-300">
              <option value="ALL">All states</option>
              {Object.entries(statusMeta).map(([key, meta]) => <option key={key} value={key}>{meta.label}</option>)}
            </select>
            <div className="flex rounded-lg border border-[#283244] bg-[#0b0e14] p-0.5" aria-label="Bay view">
              <button type="button" aria-label="Grid view" aria-pressed={view === 'grid'} onClick={() => setView('grid')} className={`flex h-8 w-8 items-center justify-center rounded-md ${view === 'grid' ? 'bg-sky-500/15 text-sky-300' : 'text-slate-500'}`}><Grid2X2 size={15} /></button>
              <button type="button" aria-label="Table view" aria-pressed={view === 'table'} onClick={() => setView('table')} className={`flex h-8 w-8 items-center justify-center rounded-md ${view === 'table' ? 'bg-sky-500/15 text-sky-300' : 'text-slate-500'}`}><Table2 size={15} /></button>
            </div>
          </div>
        </div>
        <div className="mt-3 flex flex-wrap gap-x-4 gap-y-2 border-t border-[#1e2636] pt-3 font-mono text-[11px] text-slate-400">
          {Object.entries(statusMeta).map(([key, meta]) => <span key={key} className="inline-flex items-center gap-1.5"><meta.Icon size={13} aria-hidden="true" />{meta.label}</span>)}
          <span className="ml-auto inline-flex items-center gap-1.5 text-slate-500"><Clock3 size={13} />{lastUpdatedAt ? `Synced ${lastUpdatedAt.toLocaleTimeString()}` : 'Sync pending'}</span>
        </div>
      </section>

      {loadError ? (
        <div role="alert" className="flex items-start justify-between gap-3 rounded-xl border border-rose-500/30 bg-rose-500/10 p-4 text-sm text-rose-200">
          <div className="flex gap-2"><AlertCircle size={18} className="mt-0.5 shrink-0" /><div><p className="font-semibold">Parking data could not be loaded</p><p className="mt-1 text-xs">{loadError}</p></div></div>
          <button type="button" onClick={loadFacilities} className="min-h-9 shrink-0 rounded-lg border border-rose-400/40 px-3 text-xs font-medium">Retry</button>
        </div>
      ) : null}

      {loading && slots.length === 0 ? <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5 xl:grid-cols-6">{Array.from({ length: 12 }, (_, index) => <div key={index} className="h-32 animate-pulse rounded-xl border border-[#1e2636] bg-[#111620]" />)}</div> : null}
      {!loading && !loadError && facilities.length === 0 ? <div className="rounded-xl border border-dashed border-[#283244] bg-[#111620] px-6 py-14 text-center"><Building2Icon /><h2 className="mt-3 font-semibold text-slate-200">No facility configured</h2><p className="mt-1 text-xs text-slate-400">Ask your administrator to configure a facility for this account.</p></div> : null}

      {/* Spatial Parking Lot Lanes + Inspector */}
      {!loadError && slots.length > 0 ? (
        <div className={selectedSlot && view === 'grid' ? 'grid gap-4 xl:grid-cols-[minmax(0,1fr)_320px]' : ''}>
          <section className="space-y-4" aria-label="Parking bays">
            {view === 'grid' ? (
              <div className="space-y-4">
                {zones.filter((zone) => zoneFilter === 'ALL' || zone.key === zoneFilter || zone.name === zoneFilter).map((zone) => {
                  const zoneSlots = filtered.filter((slot) => (slot.zone?.code || slot.zone?.name) === zone.key || slot.zone?.name === zone.name)
                  if (!zoneSlots.length) return null
                  const mid = Math.ceil(zoneSlots.length / 2)
                  const topRow = zoneSlots.slice(0, mid)
                  const bottomRow = zoneSlots.slice(mid)

                  return (
                    <section key={zone.key} className="rounded-xl border border-[#1e2636] bg-[#0e131b] p-4">
                      <div className="mb-3 flex items-center justify-between gap-3">
                        <div className="flex items-center gap-2">
                          <span className="h-2 w-2 rounded-full bg-sky-400" />
                          <h2 className="font-mono text-sm font-semibold text-slate-100">{zone.name}</h2>
                        </div>
                        <span className="font-mono text-[11px] text-slate-500">{zoneSlots.length} bays</span>
                      </div>

                      {/* Top Bay Row */}
                      <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5">
                        {topRow.map((slot) => <BayCard key={slot.id} slot={slot} selected={selectedSlot?.id === slot.id} onClick={() => setSelectedSlot(slot)} />)}
                      </div>

                      {/* Asphalt Drive Lane */}
                      {bottomRow.length > 0 ? (
                        <div className="my-3 flex items-center justify-between rounded-md border border-dashed border-[#263042] bg-[#090c11] px-4 py-2 font-mono text-[10px] tracking-widest text-slate-500">
                          <span>ENTRY →</span>
                          <span>DRIVE LANE</span>
                          <span>→ EXIT</span>
                        </div>
                      ) : null}

                      {/* Bottom Bay Row */}
                      {bottomRow.length > 0 ? (
                        <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5">
                          {bottomRow.map((slot) => <BayCard key={slot.id} slot={slot} selected={selectedSlot?.id === slot.id} onClick={() => setSelectedSlot(slot)} />)}
                        </div>
                      ) : null}
                    </section>
                  )
                })}
                {filtered.length === 0 ? <div className="rounded-xl border border-[#1e2636] bg-[#111620] p-10 text-center text-xs text-slate-400">No bays match these filters.</div> : null}
              </div>
            ) : (
              <div className="overflow-x-auto rounded-xl border border-[#1e2636] bg-[#111620]">
                <table className="w-full min-w-[560px] text-left text-xs">
                  <thead className="border-b border-[#1e2636] bg-[#0b0e14] font-mono uppercase tracking-wider text-slate-400">
                    <tr><th scope="col" className="px-4 py-3">Bay</th><th scope="col" className="px-4 py-3">Zone</th><th scope="col" className="px-4 py-3">State</th><th scope="col" className="px-4 py-3">Action</th></tr>
                  </thead>
                  <tbody className="divide-y divide-[#1e2636]">
                    {filtered.map((slot) => {
                      const meta = slotMeta(slot.displayStatus || slot.status)
                      return (
                        <tr key={slot.id} className="hover:bg-[#151c28]">
                          <td className="px-4 py-3 font-mono font-semibold text-slate-100">{slot.slotCode}</td>
                          <td className="px-4 py-3 text-slate-300">{slot.zone?.name}</td>
                          <td className="px-4 py-3"><span className={`rounded-full border px-2.5 py-0.5 font-mono text-[11px] ${meta.className}`}>{meta.label}</span></td>
                          <td className="px-4 py-3"><button type="button" onClick={() => setSelectedSlot(slot)} className="font-mono text-xs text-sky-400 hover:underline">Inspect</button></td>
                        </tr>
                      )
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </section>

          {selectedSlot && view === 'grid' ? <BayDetails slot={selectedSlot} onClose={() => setSelectedSlot(null)} onReserve={() => selectedSlot.status === 'AVAILABLE' && setBookingSlot(selectedSlot)} /> : null}
        </div>
      ) : null}

      {selectedSlot && view === 'table' ? (
        <div className="fixed inset-0 z-40 flex justify-end bg-black/60 backdrop-blur-sm" onMouseDown={(event) => { if (event.target === event.currentTarget) setSelectedSlot(null) }}>
          <BayDetails slot={selectedSlot} onClose={() => setSelectedSlot(null)} onReserve={() => selectedSlot.status === 'AVAILABLE' && setBookingSlot(selectedSlot)} drawer />
        </div>
      ) : null}
      {bookingSlot ? <ReservationDialog slot={bookingSlot} onClose={() => setBookingSlot(null)} onCreated={(slotId) => { setSlots((current) => current.map((slot) => slot.id === slotId ? { ...slot, reservationHold: true, displayStatus: slot.status === 'AVAILABLE' ? 'RESERVED' : 'CONFLICTING' } : slot)); refreshFacility(facilityId).catch(() => {}) }} addToast={addToast} /> : null}
    </div>
  )
}

function Building2Icon() {
  return <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-xl border border-[#283244] bg-[#0b0e14] text-slate-400"><Grid2X2 size={22} /></div>
}

function BayCard({ slot, selected, onClick }) {
  const state = slot.displayStatus || slot.status
  const meta = slotMeta(state)
  const { Icon } = meta
  const available = state === 'AVAILABLE'
  const occupied = state === 'OCCUPIED'

  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={`${slot.slotCode}, ${meta.label}`}
      aria-pressed={selected}
      className={`group rounded-xl border-2 p-3 text-left transition focus:outline-none focus:ring-2 focus:ring-sky-500/40 ${
        selected
          ? 'border-sky-400 bg-sky-500/10'
          : available
            ? 'border-dashed border-emerald-500/35 bg-[#0b0e14] hover:border-emerald-400/60'
            : occupied
              ? 'border-rose-500/35 bg-rose-500/5 hover:border-rose-400/60'
              : 'border-[#252e3f] bg-[#111620] hover:border-slate-500'
      }`}
    >
      <div className="flex items-center justify-between gap-2">
        <span className="font-mono text-xs font-semibold text-white">{slot.slotCode}</span>
        <span className={`rounded border px-1.5 py-0.5 font-mono text-[10px] ${meta.className}`}>{meta.label}</span>
      </div>
      <div className={`mx-auto my-3 flex h-12 w-11 items-center justify-center rounded-lg border ${
        available ? 'border-emerald-500/30 bg-emerald-500/10 text-emerald-400' : occupied ? 'border-rose-500/30 bg-rose-500/15 text-rose-400' : 'border-[#283244] bg-[#161c28] text-slate-400'
      }`}>
        {occupied ? <CarFront size={26} strokeWidth={1.8} aria-hidden="true" /> : <Icon size={18} aria-hidden="true" />}
      </div>
      <p className="text-center font-mono text-[11px] text-slate-400">
        {available ? 'Open stall' : occupied ? 'Vehicle present' : state === 'RESERVED' ? 'Reserved' : 'Unverified'}
      </p>
    </button>
  )
}

function BayDetails({ slot, onClose, onReserve, drawer = false }) {
  const displayStatus = slot.displayStatus || slot.status
  const meta = slotMeta(displayStatus)
  return (
    <aside className={`${drawer ? 'h-full w-full max-w-md overflow-y-auto p-5 shadow-2xl' : 'rounded-xl border border-[#1e2636] p-4 xl:sticky xl:top-20 xl:h-fit'} bg-[#111620] text-slate-100`} aria-label={`Details for bay ${slot.slotCode}`}>
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="font-mono text-xs uppercase tracking-wider text-sky-400">{slot.zone?.name}</p>
          <h2 className="mt-1 font-mono text-lg font-semibold text-white">Bay {slot.slotCode}</h2>
        </div>
        <button type="button" aria-label="Close bay details" onClick={onClose} className="flex h-9 w-9 items-center justify-center rounded-lg text-slate-400 hover:bg-[#1a2230] hover:text-white"><X size={17} /></button>
      </div>
      <div className={`mt-4 inline-flex items-center gap-2 rounded-full border px-3 py-1 font-mono text-xs ${meta.className}`}><meta.Icon size={14} />{meta.label}</div>
      <div className="mt-4 rounded-lg border border-[#1e2636] bg-[#0b0e14] p-3">
        <p className="font-mono text-[11px] uppercase tracking-wider text-slate-400">Telemetry State</p>
        <p className="mt-1 text-xs leading-relaxed text-slate-300">
          {displayStatus === 'OCCUPIED' ? 'Bay marked occupied by latest facility record.' : displayStatus === 'AVAILABLE' ? 'Bay is open and available for reservation.' : displayStatus === 'RESERVED' ? 'Active reservation hold on this bay.' : 'Operator verification required.'}
        </p>
        <p className="mt-2 font-mono text-[11px] text-slate-500">Updated {slot.updatedAt ? new Date(slot.updatedAt).toLocaleString() : 'time unavailable'}</p>
      </div>
      {slot.zone?.ratePerHour ? <p className="mt-3 font-mono text-xs text-slate-300">Rate: ₹{slot.zone.ratePerHour}/hour</p> : null}
      {displayStatus === 'AVAILABLE' ? <button type="button" onClick={onReserve} className="mt-4 min-h-11 w-full rounded-lg bg-sky-500 px-4 text-sm font-semibold text-slate-950 hover:bg-sky-400">Reserve this bay</button> : null}
    </aside>
  )
}
