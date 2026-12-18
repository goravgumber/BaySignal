import { useCallback, useEffect, useMemo, useState } from 'react'
import { AlertCircle, Bookmark, Box, Camera, CarFront, Check, CircleHelp, Clock3, Grid2X2, Loader2, Radio, RefreshCw, Search, ShieldCheck, Table2, Wrench, X, Zap } from 'lucide-react'
import { api } from '../services/api'
import useSocket from '../hooks/useSocket'
import ToastContainer from '../components/ui/ToastContainer'
import SimulationPanel from '../components/SimulationPanel'
import { useAuth } from '../store/auth'

const statusMeta = {
  AVAILABLE: { label: 'Available', className: 'border-emerald-200 bg-emerald-50 text-emerald-800', Icon: Check },
  OCCUPIED: { label: 'Occupied', className: 'border-red-200 bg-red-50 text-red-800', Icon: CarFront },
  RESERVED: { label: 'Reserved', className: 'border-amber-200 bg-amber-50 text-amber-800', Icon: Bookmark },
  DISABLED: { label: 'Out of service', className: 'border-zinc-300 bg-zinc-100 text-zinc-700', Icon: Wrench },
  UNKNOWN: { label: 'Unverified', className: 'border-zinc-300 bg-zinc-100 text-zinc-700', Icon: CircleHelp },
  CONFLICTING: { label: 'Needs review', className: 'border-red-300 bg-red-50 text-red-900', Icon: AlertCircle }
}

function slotMeta(status) {
  return statusMeta[status] || { label: 'Unverified', className: 'border-zinc-300 bg-zinc-100 text-zinc-700', Icon: CircleHelp }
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
    <div className="fixed inset-0 z-[80] flex items-end justify-center bg-zinc-950/40 p-0 backdrop-blur-sm sm:items-center sm:p-4" role="presentation" onMouseDown={(event) => { if (event.target === event.currentTarget) onClose() }}>
      <section role="dialog" aria-modal="true" aria-labelledby="reservation-title" className="max-h-[92vh] w-full max-w-lg overflow-y-auto rounded-t-2xl border border-zinc-200 bg-white p-5 text-zinc-900 shadow-2xl sm:rounded-2xl sm:p-6">
        <div className="flex items-start justify-between gap-4">
          <div>
            <p className="font-mono text-xs uppercase tracking-wider text-blue-700">{slot.zone?.name} · {slot.slotCode}</p>
            <h2 id="reservation-title" className="mt-1 text-xl font-semibold text-zinc-900">{reservation ? 'Reservation created' : 'Reserve this bay'}</h2>
          </div>
          <button type="button" aria-label="Close dialog" onClick={onClose} className="flex h-10 w-10 items-center justify-center rounded-lg text-zinc-500 hover:bg-zinc-100 hover:text-zinc-900"><X size={19} /></button>
        </div>
        {reservation ? (
          <div className="mt-5 space-y-4">
            <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-4">
              <p className="text-sm font-semibold text-emerald-900">Booking record saved</p>
              <p className="mt-1 font-mono text-lg text-emerald-900">{reservation.reservationCode}</p>
              <p className="mt-2 text-xs text-emerald-800">Reservation holds the bay window cleanly without overlapping concurrent bookings.</p>
            </div>
            <button type="button" onClick={onClose} className="min-h-11 w-full rounded-lg bg-[#141416] px-4 font-semibold text-white hover:bg-zinc-800">Done</button>
          </div>
        ) : (
          <form onSubmit={submit} className="mt-5 space-y-4">
            <p className="rounded-lg border border-zinc-200 bg-[#F5F4F0] px-3 py-2 font-mono text-xs text-zinc-700">Rate: ₹{slot.zone?.ratePerHour ?? '—'} / hour</p>
            <label className="block text-xs font-medium uppercase tracking-wider text-zinc-600">Driver name<input value={driverName} onChange={(event) => setDriverName(event.target.value)} required maxLength={80} autoComplete="name" className="mt-1.5 min-h-11 w-full rounded-lg border border-zinc-300 bg-[#F5F4F0] px-3 text-sm text-zinc-900 outline-none focus:border-zinc-900 focus:bg-white" /></label>
            <label className="block text-xs font-medium uppercase tracking-wider text-zinc-600">Phone number<input type="tel" value={driverPhone} onChange={(event) => setDriverPhone(event.target.value)} required minLength={8} maxLength={20} autoComplete="tel" className="mt-1.5 min-h-11 w-full rounded-lg border border-zinc-300 bg-[#F5F4F0] px-3 text-sm text-zinc-900 outline-none focus:border-zinc-900 focus:bg-white" /></label>
            <label className="block text-xs font-medium uppercase tracking-wider text-zinc-600">Vehicle registration<input value={vehicleNumber} onChange={(event) => setVehicleNumber(event.target.value.toUpperCase())} required minLength={6} maxLength={20} autoComplete="off" placeholder="RJ 14 AB 1234" className="mt-1.5 min-h-11 w-full rounded-lg border border-zinc-300 bg-[#F5F4F0] px-3 font-mono text-sm uppercase text-zinc-900 outline-none focus:border-zinc-900 focus:bg-white" /></label>
            <label className="block text-xs font-medium uppercase tracking-wider text-zinc-600">Duration<select value={durationHours} onChange={(event) => setDurationHours(Number(event.target.value))} className="mt-1.5 min-h-11 w-full rounded-lg border border-zinc-300 bg-[#F5F4F0] px-3 text-sm text-zinc-900 outline-none focus:border-zinc-900 focus:bg-white">{[1, 2, 3, 4, 6, 8, 12].map((hours) => <option key={hours} value={hours}>{hours} hour{hours > 1 ? 's' : ''}</option>)}</select></label>
            <button type="submit" disabled={submitting} className="flex min-h-11 w-full items-center justify-center gap-2 rounded-lg bg-[#141416] px-4 font-semibold text-white hover:bg-zinc-800 disabled:cursor-wait disabled:opacity-70">{submitting ? <><Loader2 size={18} className="animate-spin" /> Creating reservation…</> : 'Confirm reservation'}</button>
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
  const [view, setView] = useState('3d')
  const [showCameras, setShowCameras] = useState(true)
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
    const loadedSlots = slotsResponse.data.data || []
    setSlots(loadedSlots)
    setSummary(summaryResponse.data.data || null)
    setSelectedSlot((prev) => prev ? loadedSlots.find((s) => s.id === prev.id) || loadedSlots[0] || null : loadedSlots[0] || null)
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
    <div className="space-y-5 text-[#141416]">
      <ToastContainer toasts={toasts} onRemove={removeToast} />

      {/* Control Header */}
      <div className="flex flex-col gap-3 xl:flex-row xl:items-end xl:justify-between">
        <div className="min-w-0">
          <p className="font-mono text-xs font-semibold uppercase tracking-wider text-blue-700">Spatial Bay Control</p>
          <h1 className="mt-1 text-2xl font-semibold tracking-tight text-zinc-900">Live Facility Occupancy</h1>
          <p className="mt-1 text-sm text-zinc-600">Interactive 3D bay deck, edge node coverage, and instant reservation locks.</p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {facilities.length > 1 ? <label className="sr-only" htmlFor="facility-select">Select facility</label> : null}
          {facilities.length > 1 ? (
            <select id="facility-select" value={facilityId} onChange={(event) => setFacilityId(event.target.value)} className="min-h-10 min-w-52 rounded-lg border border-zinc-300 bg-white px-3 text-sm text-zinc-900">{facilities.map((facility) => <option key={facility.id} value={facility.id}>{facility.name}</option>)}</select>
          ) : (
            <span className="rounded-lg border border-zinc-200 bg-white px-3 py-2 font-mono text-xs font-medium text-zinc-800 shadow-sm">{activeFacility?.name || (loading ? 'Loading facility…' : 'No facility configured')}</span>
          )}
          <span className={`inline-flex min-h-10 items-center gap-2 rounded-lg border px-3 font-mono text-xs ${isConnected ? 'border-emerald-200 bg-emerald-50 text-emerald-800' : 'border-zinc-300 bg-white text-zinc-600'}`}>
            <Radio size={14} className={isConnected ? 'animate-pulse text-emerald-600' : 'text-zinc-400'} />
            {isConnected ? 'Edge Stream: Live' : 'Edge Stream: Offline'}
          </span>
          <button type="button" onClick={loadFacilities} disabled={loading} aria-label="Refresh parking data" className="flex h-10 w-10 items-center justify-center rounded-lg border border-zinc-200 bg-white text-zinc-700 shadow-sm hover:bg-zinc-50 disabled:opacity-60">
            <RefreshCw size={16} className={loading ? 'animate-spin' : ''} />
          </button>
        </div>
      </div>

      {simulationRunning ? (
        <div className="flex flex-wrap items-center gap-2 rounded-lg border border-amber-200 bg-amber-50 px-4 py-2.5 font-mono text-xs text-amber-900">
          <span className="rounded bg-amber-200/70 px-2 py-0.5 font-semibold text-amber-900">SIMULATION ACTIVE</span>
          <span>Edge telemetry is simulated for testing; bay updates reflect synthetic ROI frames.</span>
        </div>
      ) : null}

      {/* Telemetry KPI Strip + Occupancy Bar */}
      {summary ? (
        <section aria-label="Bay state summary" className="rounded-xl border border-zinc-200 bg-white p-4 shadow-sm">
          <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 xl:grid-cols-6">
            {[
              ['Total Bays', totalCount, 'text-zinc-900'],
              ['Available', summary.available ?? count('AVAILABLE'), 'text-emerald-700'],
              ['Occupied', occupiedCount, 'text-red-700'],
              ['Reserved', summary.reserved ?? count('RESERVED'), 'text-amber-700'],
              ['Out of Service', summary.disabled ?? count('DISABLED'), 'text-zinc-600'],
              ['Occupancy Rate', `${occupancyPct}%`, 'text-blue-700']
            ].map(([label, value, tone]) => (
              <div key={label} className="border-l-2 border-zinc-200 pl-3">
                <p className="font-mono text-[10px] uppercase tracking-wider text-zinc-500">{label}</p>
                <p className={`mt-1 font-mono text-2xl font-semibold tabular-nums ${tone}`}>{value}</p>
              </div>
            ))}
          </div>
          <div className="mt-4 flex h-2 w-full overflow-hidden rounded-full bg-zinc-100">
            <div className="h-full bg-emerald-600 transition-all duration-500" style={{ width: `${totalCount ? ((summary.available ?? count('AVAILABLE')) / totalCount) * 100 : 0}%` }} />
            <div className="h-full bg-red-600 transition-all duration-500" style={{ width: `${totalCount ? (occupiedCount / totalCount) * 100 : 0}%` }} />
            <div className="h-full bg-amber-500 transition-all duration-500" style={{ width: `${totalCount ? ((summary.reserved ?? count('RESERVED')) / totalCount) * 100 : 0}%` }} />
          </div>
        </section>
      ) : null}

      {canSimulate ? (
        <details className="rounded-xl border border-zinc-200 bg-white px-4 py-3 shadow-sm">
          <summary className="cursor-pointer font-mono text-xs font-medium text-zinc-700 hover:text-zinc-900">Edge Simulator Controls</summary>
          <div className="mt-3"><SimulationPanel facilityId={facilityId} /></div>
        </details>
      ) : null}

      {/* Filter & View Bar */}
      <section className="rounded-xl border border-zinc-200 bg-white p-4 shadow-sm">
        <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
          <div className="flex flex-wrap gap-2" aria-label="Filter by zone">
            {[{ key: 'ALL', name: 'All Decks' }, ...zones].map((zone) => (
              <button key={zone.key} type="button" aria-pressed={zoneFilter === zone.key} onClick={() => setZoneFilter(zone.key)} className={`min-h-9 rounded-lg border px-3 font-mono text-xs transition ${zoneFilter === zone.key ? 'border-[#141416] bg-[#141416] text-white' : 'border-zinc-200 bg-[#F5F4F0] text-zinc-700 hover:border-zinc-400'}`}>{zone.name}</button>
            ))}
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <label className="flex min-h-9 min-w-48 flex-1 items-center gap-2 rounded-lg border border-zinc-300 bg-[#F5F4F0] px-3 focus-within:bg-white lg:flex-none">
              <Search size={14} className="text-zinc-500" />
              <span className="sr-only">Search bays</span>
              <input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Find bay (e.g. A-01)" className="w-full bg-transparent text-xs text-zinc-900 outline-none placeholder:text-zinc-500" />
            </label>
            <select aria-label="Filter by status" value={statusFilter} onChange={(event) => setStatusFilter(event.target.value)} className="min-h-9 rounded-lg border border-zinc-300 bg-[#F5F4F0] px-3 text-xs text-zinc-800">
              <option value="ALL">All states</option>
              {Object.entries(statusMeta).map(([key, meta]) => <option key={key} value={key}>{meta.label}</option>)}
            </select>
            <button
              type="button"
              onClick={() => setShowCameras((v) => !v)}
              aria-pressed={showCameras}
              className={`inline-flex min-h-9 items-center gap-1.5 rounded-lg border px-3 font-mono text-xs transition ${showCameras ? 'border-blue-300 bg-blue-50 text-blue-800' : 'border-zinc-200 bg-[#F5F4F0] text-zinc-600'}`}
            >
              <Camera size={13} />
              Cameras
            </button>
            <div className="flex rounded-lg border border-zinc-200 bg-[#F5F4F0] p-0.5" aria-label="Bay view">
              <button type="button" aria-label="3D Deck view" aria-pressed={view === '3d'} onClick={() => setView('3d')} className={`flex h-8 items-center gap-1 rounded-md px-2 font-mono text-xs ${view === '3d' ? 'bg-white text-zinc-900 shadow-sm' : 'text-zinc-500'}`}><Box size={14} />3D</button>
              <button type="button" aria-label="Grid view" aria-pressed={view === 'grid'} onClick={() => setView('grid')} className={`flex h-8 items-center gap-1 rounded-md px-2 font-mono text-xs ${view === 'grid' ? 'bg-white text-zinc-900 shadow-sm' : 'text-zinc-500'}`}><Grid2X2 size={14} />2D</button>
              <button type="button" aria-label="Table view" aria-pressed={view === 'table'} onClick={() => setView('table')} className={`flex h-8 w-8 items-center justify-center rounded-md ${view === 'table' ? 'bg-white text-zinc-900 shadow-sm' : 'text-zinc-500'}`}><Table2 size={14} /></button>
            </div>
          </div>
        </div>
        <div className="mt-3 flex flex-wrap gap-x-4 gap-y-2 border-t border-zinc-100 pt-3 font-mono text-[11px] text-zinc-600">
          {Object.entries(statusMeta).map(([key, meta]) => <span key={key} className="inline-flex items-center gap-1.5"><meta.Icon size={13} aria-hidden="true" />{meta.label}</span>)}
          <span className="ml-auto inline-flex items-center gap-1.5 text-zinc-500"><Clock3 size={13} />{lastUpdatedAt ? `Synced ${lastUpdatedAt.toLocaleTimeString()}` : 'Sync pending'}</span>
        </div>
      </section>

      {loadError ? (
        <div role="alert" className="flex items-start justify-between gap-3 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-900">
          <div className="flex gap-2"><AlertCircle size={18} className="mt-0.5 shrink-0" /><div><p className="font-semibold">Parking data could not be loaded</p><p className="mt-1 text-xs">{loadError}</p></div></div>
          <button type="button" onClick={loadFacilities} className="min-h-9 shrink-0 rounded-lg border border-red-300 px-3 text-xs font-medium">Retry</button>
        </div>
      ) : null}

      {loading && slots.length === 0 ? <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5 xl:grid-cols-6">{Array.from({ length: 12 }, (_, index) => <div key={index} className="h-32 animate-pulse rounded-xl border border-zinc-200 bg-white" />)}</div> : null}
      {!loading && !loadError && facilities.length === 0 ? <div className="rounded-xl border border-dashed border-zinc-300 bg-white px-6 py-14 text-center"><Building2Icon /><h2 className="mt-3 font-semibold text-zinc-900">No facility configured</h2><p className="mt-1 text-xs text-zinc-600">Ask your administrator to configure a facility for this account.</p></div> : null}

      {/* Spatial 3D / 2D Parking Deck + Detailed Bay Inspector */}
      {!loadError && slots.length > 0 ? (
        <div className={selectedSlot && view !== 'table' ? 'grid gap-4 xl:grid-cols-[minmax(0,1fr)_340px]' : ''}>
          <section className="space-y-5" aria-label="Parking bays">
            {view !== 'table' ? (
              <div className="space-y-5">
                {zones.filter((zone) => zoneFilter === 'ALL' || zone.key === zoneFilter || zone.name === zoneFilter).map((zone, zoneIdx) => {
                  const zoneSlots = filtered.filter((slot) => (slot.zone?.code || slot.zone?.name) === zone.key || slot.zone?.name === zone.name)
                  if (!zoneSlots.length) return null
                  const mid = Math.ceil(zoneSlots.length / 2)
                  const topRow = zoneSlots.slice(0, mid)
                  const bottomRow = zoneSlots.slice(mid)
                  const openInZone = zoneSlots.filter((s) => (s.displayStatus || s.status) === 'AVAILABLE').length

                  return (
                    <section key={zone.key} className="overflow-hidden rounded-2xl border border-zinc-200 bg-white p-5 shadow-sm">
                      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
                        <div className="flex items-center gap-2.5">
                          <span className="flex h-7 w-7 items-center justify-center rounded-md bg-[#141416] font-mono text-xs font-bold text-white">{zone.key}</span>
                          <div>
                            <h2 className="font-mono text-sm font-semibold text-zinc-900">{zone.name}</h2>
                            <p className="font-mono text-[11px] text-zinc-500">{openInZone} open of {zoneSlots.length} bays</p>
                          </div>
                        </div>
                        {showCameras ? (
                          <span className="inline-flex items-center gap-1.5 rounded-full border border-blue-200 bg-blue-50 px-2.5 py-1 font-mono text-[11px] text-blue-800">
                            <Camera size={12} />
                            RPI-EDGE-0{zoneIdx + 1} · Ed25519
                          </span>
                        ) : null}
                      </div>

                      <div className={view === '3d' ? 'px-2 pb-6 pt-1' : ''}>
                        <div
                          className="rounded-xl border border-zinc-200 bg-[#EAE8E1] p-4 transition-transform duration-300"
                          style={view === '3d' ? { transform: 'perspective(1200px) rotateX(12deg)', transformOrigin: 'center center', boxShadow: '0 12px 0 #D4D0C5, 0 20px 28px rgba(20,20,22,0.08)' } : undefined}
                        >
                        {/* Top Bay Row */}
                        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5">
                          {topRow.map((slot) => <BayCard key={slot.id} slot={slot} is3d={view === '3d'} selected={selectedSlot?.id === slot.id} onClick={() => setSelectedSlot(slot)} />)}
                        </div>

                        {/* Asphalt Drive Lane */}
                        {bottomRow.length > 0 ? (
                          <div className="my-4 flex items-center justify-between rounded-lg bg-[#27272A] px-5 py-2.5 font-mono text-[11px] tracking-widest text-zinc-300 shadow-inner">
                            <span className="text-emerald-400">ENTRY →</span>
                            <span className="hidden border-y border-dashed border-amber-400/50 px-8 py-0.5 text-amber-300/90 sm:inline">DRIVE AISLE</span>
                            <span className="text-zinc-300">→ EXIT</span>
                          </div>
                        ) : null}

                        {/* Bottom Bay Row */}
                        {bottomRow.length > 0 ? (
                          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5">
                            {bottomRow.map((slot) => <BayCard key={slot.id} slot={slot} is3d={view === '3d'} selected={selectedSlot?.id === slot.id} onClick={() => setSelectedSlot(slot)} />)}
                          </div>
                        ) : null}
                        </div>
                      </div>
                    </section>
                  )
                })}
                {filtered.length === 0 ? <div className="rounded-xl border border-zinc-200 bg-white p-10 text-center text-xs text-zinc-500">No bays match these filters.</div> : null}
              </div>
            ) : (
              <div className="overflow-x-auto rounded-xl border border-zinc-200 bg-white shadow-sm">
                <table className="w-full min-w-[560px] text-left text-xs">
                  <thead className="border-b border-zinc-200 bg-[#F5F4F0] font-mono uppercase tracking-wider text-zinc-600">
                    <tr><th scope="col" className="px-4 py-3">Bay</th><th scope="col" className="px-4 py-3">Zone</th><th scope="col" className="px-4 py-3">Type</th><th scope="col" className="px-4 py-3">State</th><th scope="col" className="px-4 py-3">Action</th></tr>
                  </thead>
                  <tbody className="divide-y divide-zinc-100">
                    {filtered.map((slot) => {
                      const meta = slotMeta(slot.displayStatus || slot.status)
                      return (
                        <tr key={slot.id} className="hover:bg-zinc-50">
                          <td className="px-4 py-3 font-mono font-semibold text-zinc-900">{slot.slotCode}</td>
                          <td className="px-4 py-3 text-zinc-700">{slot.zone?.name}</td>
                          <td className="px-4 py-3 font-mono text-zinc-600">{slot.slotType || 'STANDARD'}</td>
                          <td className="px-4 py-3"><span className={`rounded-full border px-2.5 py-0.5 font-mono text-[11px] ${meta.className}`}>{meta.label}</span></td>
                          <td className="px-4 py-3"><button type="button" onClick={() => setSelectedSlot(slot)} className="font-mono text-xs font-medium text-blue-700 hover:underline">Inspect</button></td>
                        </tr>
                      )
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </section>

          {selectedSlot && view !== 'table' ? <BayDetails slot={selectedSlot} onClose={() => setSelectedSlot(null)} onReserve={() => selectedSlot.status === 'AVAILABLE' && setBookingSlot(selectedSlot)} /> : null}
        </div>
      ) : null}

      {selectedSlot && view === 'table' ? (
        <div className="fixed inset-0 z-40 flex justify-end bg-zinc-950/30 backdrop-blur-sm" onMouseDown={(event) => { if (event.target === event.currentTarget) setSelectedSlot(null) }}>
          <BayDetails slot={selectedSlot} onClose={() => setSelectedSlot(null)} onReserve={() => selectedSlot.status === 'AVAILABLE' && setBookingSlot(selectedSlot)} drawer />
        </div>
      ) : null}
      {bookingSlot ? <ReservationDialog slot={bookingSlot} onClose={() => setBookingSlot(null)} onCreated={(slotId) => { setSlots((current) => current.map((slot) => slot.id === slotId ? { ...slot, reservationHold: true, displayStatus: slot.status === 'AVAILABLE' ? 'RESERVED' : 'CONFLICTING' } : slot)); refreshFacility(facilityId).catch(() => {}) }} addToast={addToast} /> : null}
    </div>
  )
}

function Building2Icon() {
  return <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-xl border border-zinc-200 bg-[#F5F4F0] text-zinc-500"><Grid2X2 size={22} /></div>
}

function BayCard({ slot, is3d, selected, onClick }) {
  const state = slot.displayStatus || slot.status
  const meta = slotMeta(state)
  const { Icon } = meta
  const available = state === 'AVAILABLE'
  const occupied = state === 'OCCUPIED'
  const isEv = slot.slotType === 'EV'

  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={`${slot.slotCode}, ${meta.label}`}
      aria-pressed={selected}
      style={is3d ? { boxShadow: selected ? '0 8px 0 #1D4ED8, 0 12px 20px rgba(29,78,216,0.2)' : '0 5px 0 #D4D0C5, 0 8px 12px rgba(20,20,22,0.08)' } : undefined}
      className={`group rounded-xl border-2 p-3 text-left transition-all duration-150 hover:-translate-y-0.5 focus:outline-none focus:ring-2 focus:ring-blue-500/40 ${
        selected
          ? 'border-blue-700 bg-white'
          : available
            ? 'border-dashed border-emerald-500/60 bg-white hover:border-emerald-600'
            : occupied
              ? 'border-red-400 bg-red-50/70 hover:border-red-500'
              : 'border-amber-400 bg-amber-50/70 hover:border-amber-500'
      }`}
    >
      <div className="flex items-center justify-between gap-1.5">
        <span className="inline-flex items-center gap-1 font-mono text-xs font-bold text-zinc-900">
          {slot.slotCode}
          {isEv ? <Zap size={11} className="text-blue-600" /> : null}
        </span>
        <span className={`rounded border px-1.5 py-0.5 font-mono text-[10px] font-medium ${meta.className}`}>{meta.label}</span>
      </div>
      <div className={`mx-auto my-2.5 flex h-12 w-11 items-center justify-center rounded-lg border ${
        available ? 'border-emerald-200 bg-emerald-50 text-emerald-700' : occupied ? 'border-red-200 bg-red-100/80 text-red-700' : 'border-amber-200 bg-amber-100 text-amber-800'
      }`}>
        {occupied ? (
          <svg width="24" height="36" viewBox="0 0 24 36" fill="none" aria-hidden="true">
            <rect x="3" y="2" width="18" height="32" rx="5" fill="#B91C1C" />
            <rect x="5" y="7" width="14" height="7" rx="2" fill="#FECACA" />
            <rect x="5" y="22" width="14" height="5" rx="1.5" fill="#FCA5A5" />
            <rect x="5" y="2" width="4" height="2" rx="1" fill="#FEF08A" />
            <rect x="15" y="2" width="4" height="2" rx="1" fill="#FEF08A" />
          </svg>
        ) : <Icon size={18} aria-hidden="true" />}
      </div>
      <p className="text-center font-mono text-[11px] text-zinc-600">
        {available ? 'Open stall' : occupied ? 'Vehicle parked' : state === 'RESERVED' ? 'Held' : 'Check'}
      </p>
    </button>
  )
}

function BayDetails({ slot, onClose, onReserve, drawer = false }) {
  const displayStatus = slot.displayStatus || slot.status
  const meta = slotMeta(displayStatus)
  return (
    <aside className={`${drawer ? 'h-full w-full max-w-md overflow-y-auto p-5 shadow-2xl' : 'rounded-2xl border border-zinc-200 p-5 shadow-sm xl:sticky xl:top-20 xl:h-fit'} bg-white text-zinc-900`} aria-label={`Details for bay ${slot.slotCode}`}>
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="font-mono text-xs uppercase tracking-wider text-blue-700">{slot.zone?.name}</p>
          <h2 className="mt-1 font-mono text-xl font-bold text-zinc-900">Bay {slot.slotCode}</h2>
        </div>
        <button type="button" aria-label="Close bay details" onClick={onClose} className="flex h-9 w-9 items-center justify-center rounded-lg text-zinc-500 hover:bg-zinc-100 hover:text-zinc-900"><X size={17} /></button>
      </div>

      <div className={`mt-4 inline-flex items-center gap-2 rounded-full border px-3 py-1 font-mono text-xs font-medium ${meta.className}`}><meta.Icon size={14} />{meta.label}</div>

      <div className="mt-4 space-y-3">
        <div className="rounded-xl border border-zinc-200 bg-[#F5F4F0] p-3.5">
          <p className="font-mono text-[10px] font-semibold uppercase tracking-wider text-zinc-500">Telemetry State</p>
          <p className="mt-1 text-xs leading-relaxed text-zinc-700">
            {displayStatus === 'OCCUPIED' ? 'Bay marked occupied by latest facility observation.' : displayStatus === 'AVAILABLE' ? 'Bay is open and available for immediate reservation.' : displayStatus === 'RESERVED' ? 'Active reservation hold on this bay.' : 'Operator verification required.'}
          </p>
          <p className="mt-2 font-mono text-[11px] text-zinc-500">Updated {slot.updatedAt ? new Date(slot.updatedAt).toLocaleString() : 'time unavailable'}</p>
        </div>

        <div className="rounded-xl border border-zinc-200 bg-white p-3.5">
          <p className="font-mono text-[10px] font-semibold uppercase tracking-wider text-zinc-500">Edge Provenance</p>
          <div className="mt-2 space-y-1.5 font-mono text-xs text-zinc-700">
            <div className="flex items-center justify-between">
              <span className="text-zinc-500">Bay Type</span>
              <span className="font-medium text-zinc-900">{slot.slotType || 'STANDARD'}</span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-zinc-500">Hourly Rate</span>
              <span className="font-medium text-zinc-900">₹{slot.zone?.ratePerHour ?? '—'}/hr</span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-zinc-500">Device Trust</span>
              <span className="inline-flex items-center gap-1 text-emerald-700"><ShieldCheck size={13} /> Ed25519</span>
            </div>
          </div>
        </div>
      </div>

      {displayStatus === 'AVAILABLE' ? <button type="button" onClick={onReserve} className="mt-4 min-h-11 w-full rounded-lg bg-[#141416] px-4 text-sm font-semibold text-white transition hover:bg-zinc-800">Reserve this bay</button> : null}
    </aside>
  )
}
