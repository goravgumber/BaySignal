import { useCallback, useEffect, useMemo, useState } from 'react'
import {
  CalendarClock,
  Car,
  CheckCircle2,
  Loader2,
  Plus,
  QrCode,
  RefreshCw,
  Search,
  Ticket,
  X,
  XCircle
} from 'lucide-react'
import { api } from '../services/api'
import { useAuth } from '../store/auth'
import ToastContainer from '../components/ui/ToastContainer'

const statusTabs = ['ALL', 'UPCOMING', 'ACTIVE', 'COMPLETED', 'CANCELLED']

function fmtDate(value) {
  return new Date(value).toLocaleString('en-IN', {
    day: '2-digit',
    month: 'short',
    hour: '2-digit',
    minute: '2-digit'
  })
}

function statusTone(status) {
  if (status === 'UPCOMING') return 'border-blue-200 bg-blue-50 text-blue-700'
  if (status === 'ACTIVE') return 'border-emerald-200 bg-emerald-50 text-emerald-700'
  if (status === 'COMPLETED') return 'border-stone-border bg-stone-muted text-ink-muted'
  if (status === 'CANCELLED') return 'border-red-200 bg-red-50 text-red-700'
  return 'border-stone-border bg-stone-base text-ink-muted'
}

export default function ReservationsPage() {
  const { user } = useAuth()
  const [status, setStatus] = useState('ALL')
  const [query, setQuery] = useState('')
  const [page, setPage] = useState(1)
  const [limit] = useState(10)
  const [loading, setLoading] = useState(true)
  const [reservations, setReservations] = useState([])
  const [total, setTotal] = useState(0)
  const [selectedId, setSelectedId] = useState(null)
  const [toasts, setToasts] = useState([])
  const [actionLoadingId, setActionLoadingId] = useState('')

  const [showCreate, setShowCreate] = useState(false)
  const [availableSlots, setAvailableSlots] = useState([])
  const [slotId, setSlotId] = useState('')
  const [driverName, setDriverName] = useState(user?.name || '')
  const [driverPhone, setDriverPhone] = useState('+91 98290 00000')
  const [vehicleNumber, setVehicleNumber] = useState('RJ14AB1234')
  const [durationHours, setDurationHours] = useState(2)
  const [paymentMethod, setPaymentMethod] = useState('UPI')
  const [creating, setCreating] = useState(false)

  const canManage = user?.permissions?.includes('reservation_checkin')

  const addToast = useCallback((toast) => {
    setToasts((prev) => [...prev, { ...toast, id: crypto.randomUUID() }])
  }, [])

  const removeToast = useCallback((id) => {
    setToasts((prev) => prev.filter((t) => t.id !== id))
  }, [])

  const fetchReservations = useCallback(async () => {
    setLoading(true)
    try {
      const params = new URLSearchParams()
      if (status !== 'ALL') params.set('status', status)
      params.set('page', String(page))
      params.set('limit', String(limit))

      const response = await api.get(`/reservations?${params.toString()}`)
      const payload = response.data.data
      const rows = payload.data || []
      setReservations(rows)
      setTotal(payload.total || 0)
      if (!selectedId && rows.length > 0) {
        setSelectedId(rows[0].id)
      }
    } catch (error) {
      addToast({ type: 'error', title: 'Failed to load reservations', message: error?.response?.data?.error || 'Try again.' })
    } finally {
      setLoading(false)
    }
  }, [status, page, limit, addToast, selectedId])

  useEffect(() => {
    fetchReservations()
  }, [fetchReservations])

  const openCreateModal = async () => {
    setShowCreate(true)
    try {
      const facRes = await api.get('/parking/facilities')
      const facilities = facRes.data.data || []
      if (facilities.length > 0) {
        const zonesRes = await api.get(`/parking/facilities/${facilities[0].id}/zones`)
        const zones = zonesRes.data.data || []
        const open = zones.flatMap((z) =>
          (z.slots || [])
            .filter((s) => s.status === 'AVAILABLE')
            .map((s) => ({ ...s, zoneName: z.name, ratePerHour: z.ratePerHour }))
        )
        setAvailableSlots(open)
        if (open.length > 0) setSlotId(open[0].id)
      }
    } catch {
      // ignore modal preload error
    }
  }

  const handleCreate = async (e) => {
    e.preventDefault()
    if (!slotId) return
    setCreating(true)
    try {
      await api.post('/reservations', {
        slotId,
        vehicleNumber: vehicleNumber.trim().toUpperCase(),
        driverName: driverName.trim(),
        driverPhone: driverPhone.trim(),
        durationHours: Number(durationHours),
        paymentMethod,
        startTime: new Date(Date.now() + 5 * 60 * 1000).toISOString()
      })
      addToast({ type: 'success', title: 'Reservation created', message: 'Digital pass issued and bay reserved.' })
      setShowCreate(false)
      fetchReservations()
    } catch (error) {
      addToast({ type: 'error', title: 'Could not create reservation', message: error?.response?.data?.error || 'Check inputs.' })
    } finally {
      setCreating(false)
    }
  }

  const totalPages = Math.max(1, Math.ceil(total / limit))

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase()
    if (!q) return reservations
    return reservations.filter(
      (r) =>
        r.reservationCode?.toLowerCase().includes(q) ||
        r.driverName?.toLowerCase().includes(q) ||
        r.vehicleNumber?.toLowerCase().includes(q) ||
        r.slot?.slotCode?.toLowerCase().includes(q)
    )
  }, [reservations, query])

  const stats = useMemo(() => {
    return {
      total: reservations.length,
      upcoming: reservations.filter((r) => r.status === 'UPCOMING').length,
      active: reservations.filter((r) => r.status === 'ACTIVE').length,
      revenue: reservations.filter((r) => r.status !== 'CANCELLED').reduce((s, r) => s + (r.totalAmount || 0), 0)
    }
  }, [reservations])

  const selected = useMemo(
    () => reservations.find((item) => item.id === selectedId) || null,
    [reservations, selectedId]
  )

  async function runAction(reservation, action) {
    setActionLoadingId(`${reservation.id}-${action}`)
    try {
      if (action === 'cancel') await api.put(`/reservations/${reservation.id}/cancel`)
      if (action === 'checkin') await api.post(`/reservations/${reservation.id}/checkin`)
      if (action === 'checkout') await api.post(`/reservations/${reservation.id}/checkout`)
      addToast({ type: 'success', title: `Reservation ${action} successful` })
      fetchReservations()
    } catch (error) {
      addToast({ type: 'error', title: `Could not ${action} reservation`, message: error?.response?.data?.error || 'Operation failed.' })
    } finally {
      setActionLoadingId('')
    }
  }

  return (
    <div className="space-y-5">
      <ToastContainer toasts={toasts} onRemove={removeToast} />

      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold text-ink">
            Reservations &amp; digital pass
          </h1>
          <p className="mt-1 text-sm text-ink-muted">
            Manage bay locks, ANPR gate passes, check-ins, and driver billing.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={openCreateModal}
            className="inline-flex h-10 items-center gap-2 rounded-lg bg-ink px-4 text-xs font-semibold text-ink-onDark hover:opacity-90"
          >
            <Plus size={14} /> New reservation
          </button>
          <button
            type="button"
            onClick={fetchReservations}
            aria-label="Refresh reservations"
            className="inline-flex h-10 w-10 items-center justify-center rounded-lg border border-stone-border bg-stone-surface text-ink hover:bg-stone-muted"
          >
            <RefreshCw size={15} className={loading ? 'animate-spin' : ''} />
          </button>
        </div>
      </div>

      {/* KPI Strip */}
      <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
        <div className="rounded-xl border border-stone-border bg-stone-surface p-4">
          <p className="text-xs text-ink-muted">Total visible</p>
          <p className="mt-1 font-mono text-2xl font-bold text-ink">{stats.total}</p>
        </div>
        <div className="rounded-xl border border-stone-border bg-stone-surface p-4">
          <p className="text-xs text-ink-muted">Upcoming locks</p>
          <p className="mt-1 font-mono text-2xl font-bold text-blue-700">{stats.upcoming}</p>
        </div>
        <div className="rounded-xl border border-stone-border bg-stone-surface p-4">
          <p className="text-xs text-ink-muted">Active sessions</p>
          <p className="mt-1 font-mono text-2xl font-bold text-emerald-700">{stats.active}</p>
        </div>
        <div className="rounded-xl border border-stone-border bg-stone-surface p-4">
          <p className="text-xs text-ink-muted">Active billing</p>
          <p className="mt-1 font-mono text-2xl font-bold text-ink">₹{stats.revenue}</p>
        </div>
      </div>

      {/* Filter & Search Bar */}
      <div className="flex flex-col gap-3 rounded-xl border border-stone-border bg-stone-surface p-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-wrap gap-1.5">
          {statusTabs.map((tab) => (
            <button
              key={tab}
              type="button"
              onClick={() => {
                setStatus(tab)
                setPage(1)
              }}
              className={`rounded-lg px-3 py-1.5 text-xs font-medium transition-colors ${
                status === tab
                  ? 'bg-ink text-ink-onDark'
                  : 'border border-stone-border bg-stone-base text-ink-muted hover:bg-stone-muted'
              }`}
            >
              {tab[0] + tab.slice(1).toLowerCase()}
            </button>
          ))}
        </div>

        <div className="relative w-full sm:w-64">
          <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-ink-muted" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Filter code, driver, plate..."
            className="h-9 w-full rounded-lg border border-stone-border bg-stone-base pl-8 pr-3 text-xs text-ink outline-none focus:bg-stone-surface"
          />
        </div>
      </div>

      {/* Main Split */}
      <div className="grid grid-cols-1 gap-4 xl:grid-cols-12">
        <div className="rounded-xl border border-stone-border bg-stone-surface p-4 xl:col-span-8">
          <div className="overflow-x-auto">
            {loading ? (
              <div className="flex min-h-[260px] items-center justify-center gap-2 text-sm text-ink-muted">
                <Loader2 className="animate-spin" size={16} /> Loading reservations...
              </div>
            ) : filtered.length === 0 ? (
              <div className="flex min-h-[240px] flex-col items-center justify-center text-center">
                <Ticket size={24} className="text-ink-muted" />
                <p className="mt-2 text-sm font-semibold text-ink">No matching reservations</p>
                <p className="mt-1 text-xs text-ink-muted">Create a new reservation or adjust filters.</p>
              </div>
            ) : (
              <table className="w-full min-w-[720px] text-sm">
                <thead className="border-b border-stone-border text-xs font-medium text-ink-muted">
                  <tr>
                    <th className="py-2.5 text-left">Code</th>
                    <th className="py-2.5 text-left">Driver</th>
                    <th className="py-2.5 text-left">Plate</th>
                    <th className="py-2.5 text-left">Bay</th>
                    <th className="py-2.5 text-left">Window</th>
                    <th className="py-2.5 text-left">Amount</th>
                    <th className="py-2.5 text-left">Status</th>
                    <th className="py-2.5 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-stone-border">
                  {filtered.map((reservation) => {
                    const loadingForRow = actionLoadingId.startsWith(reservation.id)
                    const isSelected = reservation.id === selectedId
                    return (
                      <tr
                        key={reservation.id}
                        onClick={() => setSelectedId(reservation.id)}
                        className={`cursor-pointer transition-colors ${
                          isSelected ? 'bg-blue-50/70' : 'hover:bg-stone-base'
                        }`}
                      >
                        <td className="py-3 font-mono text-xs font-semibold text-blue-700">{reservation.reservationCode}</td>
                        <td className="py-3 font-medium text-ink">{reservation.driverName}</td>
                        <td className="py-3 font-mono text-xs text-ink-muted">{reservation.vehicleNumber}</td>
                        <td className="py-3 font-mono text-xs font-semibold text-ink">{reservation.slot?.slotCode}</td>
                        <td className="py-3 text-xs text-ink-muted">{fmtDate(reservation.startTime)}</td>
                        <td className="py-3 font-mono text-xs font-semibold text-emerald-700">₹{reservation.totalAmount.toFixed(0)}</td>
                        <td className="py-3">
                          <span className={`rounded-full border px-2.5 py-0.5 text-xs font-medium ${statusTone(reservation.status)}`}>
                            {reservation.status[0] + reservation.status.slice(1).toLowerCase()}
                          </span>
                        </td>
                        <td className="py-3 text-right">
                          <div className="inline-flex flex-wrap justify-end gap-1.5">
                            {reservation.status === 'UPCOMING' && (
                              <button
                                type="button"
                                onClick={(e) => { e.stopPropagation(); runAction(reservation, 'cancel') }}
                                disabled={loadingForRow}
                                className="rounded-md border border-red-200 bg-red-50 px-2 py-1 text-xs font-medium text-red-700 hover:bg-red-100"
                              >
                                Cancel
                              </button>
                            )}
                            {canManage && reservation.status === 'UPCOMING' && (
                              <button
                                type="button"
                                onClick={(e) => { e.stopPropagation(); runAction(reservation, 'checkin') }}
                                disabled={loadingForRow}
                                className="rounded-md border border-emerald-200 bg-emerald-50 px-2 py-1 text-xs font-medium text-emerald-700 hover:bg-emerald-100"
                              >
                                Check-in
                              </button>
                            )}
                            {canManage && reservation.status === 'ACTIVE' && (
                              <button
                                type="button"
                                onClick={(e) => { e.stopPropagation(); runAction(reservation, 'checkout') }}
                                disabled={loadingForRow}
                                className="rounded-md border border-amber-200 bg-amber-50 px-2 py-1 text-xs font-medium text-amber-800 hover:bg-amber-100"
                              >
                                Check-out
                              </button>
                            )}
                          </div>
                        </td>
                      </tr>
                    )
                  })}
                </tbody>
              </table>
            )}
          </div>

          <div className="mt-4 flex items-center justify-between border-t border-stone-border pt-3 text-xs text-ink-muted">
            <span>Page {page} of {totalPages} ({total} total)</span>
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => setPage((p) => Math.max(1, p - 1))}
                disabled={page === 1}
                className="rounded-md border border-stone-border px-3 py-1 text-ink hover:bg-stone-base disabled:opacity-40"
              >
                Prev
              </button>
              <button
                type="button"
                onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                disabled={page >= totalPages}
                className="rounded-md border border-stone-border px-3 py-1 text-ink hover:bg-stone-base disabled:opacity-40"
              >
                Next
              </button>
            </div>
          </div>
        </div>

        {/* Digital Pass Inspector */}
        <aside className="rounded-xl border border-stone-border bg-stone-surface p-5 xl:col-span-4">
          {selected ? (
            <div className="space-y-4">
              <div className="flex items-start justify-between">
                <div>
                  <h2 className="font-mono text-xl font-bold text-ink">{selected.reservationCode}</h2>
                  <p className="mt-0.5 text-xs text-ink-muted">Digital gate pass</p>
                </div>
                <span className={`rounded-full border px-2.5 py-0.5 text-xs font-medium ${statusTone(selected.status)}`}>
                  {selected.status[0] + selected.status.slice(1).toLowerCase()}
                </span>
              </div>

              <div className="flex items-center gap-4 rounded-xl border border-dashed border-stone-border bg-stone-base p-4">
                <div className="flex h-16 w-16 shrink-0 items-center justify-center rounded-lg border border-stone-border bg-stone-surface text-ink">
                  <QrCode size={36} />
                </div>
                <div className="min-w-0">
                  <p className="text-xs font-semibold text-ink">ANPR and QR gate token</p>
                  <p className="mt-0.5 truncate font-mono text-xs text-ink-muted">{selected.vehicleNumber} (Bay {selected.slot?.slotCode})</p>
                  <p className="mt-1 text-xs text-emerald-700">Method: {selected.paymentMethod || 'UPI'}</p>
                </div>
              </div>

              <dl className="grid grid-cols-2 gap-3 text-xs">
                <div className="rounded-lg bg-stone-base p-3">
                  <dt className="text-ink-muted">Driver</dt>
                  <dd className="mt-1 flex items-center gap-1 font-semibold text-ink"><CalendarClock size={13} /> {selected.driverName}</dd>
                </div>
                <div className="rounded-lg bg-stone-base p-3">
                  <dt className="text-ink-muted">Vehicle</dt>
                  <dd className="mt-1 flex items-center gap-1 font-mono font-semibold text-ink"><Car size={13} /> {selected.vehicleNumber}</dd>
                </div>
                <div className="rounded-lg bg-stone-base p-3">
                  <dt className="text-ink-muted">Start</dt>
                  <dd className="mt-1 font-medium text-ink">{fmtDate(selected.startTime)}</dd>
                </div>
                <div className="rounded-lg bg-stone-base p-3">
                  <dt className="text-ink-muted">End</dt>
                  <dd className="mt-1 font-medium text-ink">{fmtDate(selected.endTime)}</dd>
                </div>
              </dl>

              <div className="flex items-center justify-between border-t border-stone-border pt-3 text-xs">
                <span className="text-ink-muted">Total tariff ({selected.durationHours}h)</span>
                <span className="font-mono text-base font-bold text-emerald-700">₹{selected.totalAmount.toFixed(2)}</span>
              </div>

              <div className="flex items-center gap-2 text-xs text-ink-muted">
                {selected.status === 'ACTIVE' && <CheckCircle2 size={14} className="text-emerald-700" />}
                {selected.status === 'CANCELLED' && <XCircle size={14} className="text-red-700" />}
                <span>Zone: {selected.slot?.zone?.name || 'Main Deck'}</span>
              </div>
            </div>
          ) : (
            <div className="flex min-h-[260px] flex-col items-center justify-center text-center">
              <QrCode size={28} className="text-ink-muted" />
              <p className="mt-2 text-sm font-medium text-ink">Select a reservation</p>
              <p className="mt-1 text-xs text-ink-muted">Click any row to inspect its digital gate pass.</p>
            </div>
          )}
        </aside>
      </div>

      {/* Create Reservation Modal */}
      {showCreate && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
          <div className="w-full max-w-md rounded-2xl border border-stone-border bg-stone-surface p-6 shadow-xl">
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-bold text-ink">New bay reservation</h2>
              <button type="button" onClick={() => setShowCreate(false)} className="rounded-lg p-1 text-ink-muted hover:bg-stone-muted">
                <X size={18} />
              </button>
            </div>
            <form onSubmit={handleCreate} className="mt-4 space-y-3 text-sm">
              <div>
                <label className="mb-1 block text-xs font-medium text-ink-muted">Available bay</label>
                <select
                  value={slotId}
                  onChange={(e) => setSlotId(e.target.value)}
                  className="h-10 w-full rounded-lg border border-stone-border bg-stone-base px-3 text-sm text-ink"
                  required
                >
                  {availableSlots.length === 0 ? (
                    <option value="">No open bays available</option>
                  ) : (
                    availableSlots.map((s) => (
                      <option key={s.id} value={s.id}>
                        {s.slotCode} — {s.zoneName} (₹{s.ratePerHour}/hr)
                      </option>
                    ))
                  )}
                </select>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="mb-1 block text-xs font-medium text-ink-muted">Driver name</label>
                  <input
                    value={driverName}
                    onChange={(e) => setDriverName(e.target.value)}
                    required
                    className="h-10 w-full rounded-lg border border-stone-border bg-stone-surface px-3 text-sm text-ink"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-medium text-ink-muted">Vehicle plate</label>
                  <input
                    value={vehicleNumber}
                    onChange={(e) => setVehicleNumber(e.target.value)}
                    required
                    className="h-10 w-full rounded-lg border border-stone-border bg-stone-surface px-3 font-mono text-sm text-ink"
                  />
                </div>
              </div>
              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label className="mb-1 block text-xs font-medium text-ink-muted">Phone</label>
                  <input
                    value={driverPhone}
                    onChange={(e) => setDriverPhone(e.target.value)}
                    required
                    className="h-10 w-full rounded-lg border border-stone-border bg-stone-surface px-3 text-sm text-ink"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-medium text-ink-muted">Hours</label>
                  <input
                    type="number"
                    min={1}
                    max={24}
                    value={durationHours}
                    onChange={(e) => setDurationHours(e.target.value)}
                    required
                    className="h-10 w-full rounded-lg border border-stone-border bg-stone-surface px-3 text-sm text-ink"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-medium text-ink-muted">Payment</label>
                  <select
                    value={paymentMethod}
                    onChange={(e) => setPaymentMethod(e.target.value)}
                    className="h-10 w-full rounded-lg border border-stone-border bg-stone-surface px-2 text-sm text-ink"
                  >
                    <option value="UPI">UPI</option>
                    <option value="FASTAG">FASTag</option>
                    <option value="CARD">Card</option>
                  </select>
                </div>
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowCreate(false)}
                  className="h-10 rounded-lg border border-stone-border px-4 text-xs font-medium text-ink-muted"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={creating || !slotId}
                  className="h-10 rounded-lg bg-ink px-4 text-xs font-semibold text-ink-onDark hover:opacity-90 disabled:opacity-50"
                >
                  {creating ? 'Booking...' : 'Confirm & issue pass'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  )
}
