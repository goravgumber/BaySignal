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
  if (status === 'COMPLETED') return 'border-zinc-200 bg-zinc-100 text-zinc-700'
  if (status === 'CANCELLED') return 'border-red-200 bg-red-50 text-red-700'
  return 'border-zinc-200 bg-zinc-50 text-zinc-700'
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

  // New reservation modal state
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

      {/* Header */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="font-mono text-[11px] font-semibold uppercase tracking-[0.14em] text-blue-700">
            Bookings &amp; Access Control
          </p>
          <h1 className="mt-1 text-2xl font-bold tracking-tight text-[#141416]">
            Reservations &amp; Digital Pass
          </h1>
          <p className="mt-0.5 text-sm text-zinc-500">
            Manage bay locks, ANPR gate passes, check-ins, and driver billing.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={openCreateModal}
            className="inline-flex h-10 items-center gap-2 rounded-lg bg-[#141416] px-4 text-xs font-semibold text-white hover:bg-zinc-800"
          >
            <Plus size={14} /> New Reservation
          </button>
          <button
            type="button"
            onClick={fetchReservations}
            aria-label="Refresh reservations"
            className="inline-flex h-10 w-10 items-center justify-center rounded-lg border border-zinc-200 bg-white text-zinc-700 hover:bg-zinc-50"
          >
            <RefreshCw size={15} className={loading ? 'animate-spin' : ''} />
          </button>
        </div>
      </div>

      {/* KPI Strip */}
      <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
        <div className="rounded-xl border border-zinc-200 bg-white p-4">
          <p className="font-mono text-[11px] uppercase tracking-wider text-zinc-500">Total Visible</p>
          <p className="mt-1 text-2xl font-bold text-[#141416]">{stats.total}</p>
        </div>
        <div className="rounded-xl border border-zinc-200 bg-white p-4">
          <p className="font-mono text-[11px] uppercase tracking-wider text-zinc-500">Upcoming Locks</p>
          <p className="mt-1 text-2xl font-bold text-blue-600">{stats.upcoming}</p>
        </div>
        <div className="rounded-xl border border-zinc-200 bg-white p-4">
          <p className="font-mono text-[11px] uppercase tracking-wider text-zinc-500">Active Sessions</p>
          <p className="mt-1 text-2xl font-bold text-emerald-600">{stats.active}</p>
        </div>
        <div className="rounded-xl border border-zinc-200 bg-white p-4">
          <p className="font-mono text-[11px] uppercase tracking-wider text-zinc-500">Active Billing</p>
          <p className="mt-1 font-mono text-2xl font-bold text-[#141416]">₹{stats.revenue}</p>
        </div>
      </div>

      {/* Filter & Search Bar */}
      <div className="flex flex-col gap-3 rounded-xl border border-zinc-200 bg-white p-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-wrap gap-1.5">
          {statusTabs.map((tab) => (
            <button
              key={tab}
              type="button"
              onClick={() => {
                setStatus(tab)
                setPage(1)
              }}
              className={`rounded-lg px-3 py-1.5 font-mono text-xs font-medium transition ${
                status === tab
                  ? 'bg-[#141416] text-white'
                  : 'border border-zinc-200 bg-zinc-50 text-zinc-600 hover:bg-zinc-100'
              }`}
            >
              {tab}
            </button>
          ))}
        </div>

        <div className="relative w-full sm:w-64">
          <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-zinc-400" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Filter code, driver, plate..."
            className="h-9 w-full rounded-lg border border-zinc-200 bg-[#F5F4F0] pl-8 pr-3 text-xs text-[#141416] outline-none focus:border-zinc-400 focus:bg-white"
          />
        </div>
      </div>

      {/* Main Split: Table + Digital Pass */}
      <div className="grid grid-cols-1 gap-4 xl:grid-cols-12">
        <div className="rounded-xl border border-zinc-200 bg-white p-4 xl:col-span-8">
          <div className="overflow-x-auto">
            {loading ? (
              <div className="flex min-h-[260px] items-center justify-center gap-2 text-sm text-zinc-500">
                <Loader2 className="animate-spin" size={16} /> Loading reservations...
              </div>
            ) : filtered.length === 0 ? (
              <div className="flex min-h-[240px] flex-col items-center justify-center text-center">
                <Ticket size={24} className="text-zinc-400" />
                <p className="mt-2 text-sm font-semibold text-[#141416]">No matching reservations</p>
                <p className="mt-1 text-xs text-zinc-500">Create a new reservation or adjust filters.</p>
              </div>
            ) : (
              <table className="w-full min-w-[720px] text-sm">
                <thead className="border-b border-zinc-200 font-mono text-[11px] uppercase tracking-wider text-zinc-500">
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
                <tbody className="divide-y divide-zinc-100">
                  {filtered.map((reservation) => {
                    const loadingForRow = actionLoadingId.startsWith(reservation.id)
                    const isSelected = reservation.id === selectedId
                    return (
                      <tr
                        key={reservation.id}
                        onClick={() => setSelectedId(reservation.id)}
                        className={`cursor-pointer transition ${
                          isSelected ? 'bg-blue-50/70' : 'hover:bg-zinc-50'
                        }`}
                      >
                        <td className="py-3 font-mono text-xs font-semibold text-blue-700">{reservation.reservationCode}</td>
                        <td className="py-3 font-medium text-[#141416]">{reservation.driverName}</td>
                        <td className="py-3 font-mono text-xs text-zinc-700">{reservation.vehicleNumber}</td>
                        <td className="py-3">
                          <span className="font-mono text-xs font-semibold text-[#141416]">{reservation.slot?.slotCode}</span>
                        </td>
                        <td className="py-3 text-xs text-zinc-500">{fmtDate(reservation.startTime)}</td>
                        <td className="py-3 font-mono text-xs font-semibold text-emerald-700">₹{reservation.totalAmount.toFixed(0)}</td>
                        <td className="py-3">
                          <span className={`rounded-full border px-2.5 py-0.5 font-mono text-[10px] font-semibold ${statusTone(reservation.status)}`}>
                            {reservation.status}
                          </span>
                        </td>
                        <td className="py-3 text-right">
                          <div className="inline-flex flex-wrap justify-end gap-1.5">
                            {reservation.status === 'UPCOMING' && (
                              <button
                                type="button"
                                onClick={(e) => { e.stopPropagation(); runAction(reservation, 'cancel') }}
                                disabled={loadingForRow}
                                className="rounded-md border border-red-200 bg-red-50 px-2 py-1 text-[11px] font-medium text-red-700 hover:bg-red-100"
                              >
                                Cancel
                              </button>
                            )}
                            {canManage && reservation.status === 'UPCOMING' && (
                              <button
                                type="button"
                                onClick={(e) => { e.stopPropagation(); runAction(reservation, 'checkin') }}
                                disabled={loadingForRow}
                                className="rounded-md border border-emerald-200 bg-emerald-50 px-2 py-1 text-[11px] font-medium text-emerald-700 hover:bg-emerald-100"
                              >
                                Check-in
                              </button>
                            )}
                            {canManage && reservation.status === 'ACTIVE' && (
                              <button
                                type="button"
                                onClick={(e) => { e.stopPropagation(); runAction(reservation, 'checkout') }}
                                disabled={loadingForRow}
                                className="rounded-md border border-amber-200 bg-amber-50 px-2 py-1 text-[11px] font-medium text-amber-800 hover:bg-amber-100"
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

          <div className="mt-4 flex items-center justify-between border-t border-zinc-100 pt-3 font-mono text-xs text-zinc-500">
            <span>Page {page} of {totalPages} · {total} total</span>
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => setPage((p) => Math.max(1, p - 1))}
                disabled={page === 1}
                className="rounded-md border border-zinc-200 px-3 py-1 text-zinc-700 hover:bg-zinc-50 disabled:opacity-40"
              >
                Prev
              </button>
              <button
                type="button"
                onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                disabled={page >= totalPages}
                className="rounded-md border border-zinc-200 px-3 py-1 text-zinc-700 hover:bg-zinc-50 disabled:opacity-40"
              >
                Next
              </button>
            </div>
          </div>
        </div>

        {/* Digital Pass Inspector */}
        <aside className="rounded-xl border border-zinc-200 bg-white p-5 xl:col-span-4">
          {selected ? (
            <div className="space-y-4">
              <div className="flex items-start justify-between">
                <div>
                  <p className="font-mono text-[10px] font-semibold uppercase tracking-widest text-blue-700">Digital Gate Pass</p>
                  <h2 className="mt-0.5 font-mono text-xl font-bold text-[#141416]">{selected.reservationCode}</h2>
                </div>
                <span className={`rounded-full border px-2.5 py-0.5 font-mono text-[10px] font-semibold ${statusTone(selected.status)}`}>
                  {selected.status}
                </span>
              </div>

              <div className="flex items-center gap-4 rounded-xl border border-dashed border-zinc-300 bg-[#F5F4F0] p-4">
                <div className="flex h-16 w-16 shrink-0 items-center justify-center rounded-lg border border-zinc-200 bg-white text-[#141416]">
                  <QrCode size={36} />
                </div>
                <div className="min-w-0">
                  <p className="text-xs font-semibold text-[#141416]">ANPR + QR Gate Token</p>
                  <p className="mt-0.5 truncate font-mono text-[11px] text-zinc-500">{selected.vehicleNumber} · Bay {selected.slot?.slotCode}</p>
                  <p className="mt-1 font-mono text-[11px] text-emerald-700">Method: {selected.paymentMethod || 'UPI'}</p>
                </div>
              </div>

              <dl className="grid grid-cols-2 gap-3 text-xs">
                <div className="rounded-lg bg-[#F5F4F0] p-3">
                  <dt className="text-zinc-500">Driver</dt>
                  <dd className="mt-1 flex items-center gap-1 font-semibold text-[#141416]"><CalendarClock size={13} /> {selected.driverName}</dd>
                </div>
                <div className="rounded-lg bg-[#F5F4F0] p-3">
                  <dt className="text-zinc-500">Vehicle</dt>
                  <dd className="mt-1 flex items-center gap-1 font-mono font-semibold text-[#141416]"><Car size={13} /> {selected.vehicleNumber}</dd>
                </div>
                <div className="rounded-lg bg-[#F5F4F0] p-3">
                  <dt className="text-zinc-500">Start</dt>
                  <dd className="mt-1 font-medium text-[#141416]">{fmtDate(selected.startTime)}</dd>
                </div>
                <div className="rounded-lg bg-[#F5F4F0] p-3">
                  <dt className="text-zinc-500">End</dt>
                  <dd className="mt-1 font-medium text-[#141416]">{fmtDate(selected.endTime)}</dd>
                </div>
              </dl>

              <div className="flex items-center justify-between border-t border-zinc-100 pt-3 text-xs">
                <span className="text-zinc-500">Total Tariff ({selected.durationHours}h)</span>
                <span className="font-mono text-base font-bold text-emerald-700">₹{selected.totalAmount.toFixed(2)}</span>
              </div>

              <div className="flex items-center gap-2 text-xs text-zinc-500">
                {selected.status === 'ACTIVE' && <CheckCircle2 size={14} className="text-emerald-600" />}
                {selected.status === 'CANCELLED' && <XCircle size={14} className="text-red-600" />}
                <span>Zone: {selected.slot?.zone?.name || 'Main Deck'}</span>
              </div>
            </div>
          ) : (
            <div className="flex min-h-[260px] flex-col items-center justify-center text-center">
              <QrCode size={28} className="text-zinc-300" />
              <p className="mt-2 text-sm font-medium text-zinc-700">Select a reservation</p>
              <p className="mt-1 text-xs text-zinc-500">Click any row to inspect its digital gate pass.</p>
            </div>
          )}
        </aside>
      </div>

      {/* Create Reservation Modal */}
      {showCreate && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
          <div className="w-full max-w-md rounded-2xl border border-zinc-200 bg-white p-6 shadow-xl">
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-bold text-[#141416]">New Bay Reservation</h2>
              <button type="button" onClick={() => setShowCreate(false)} className="rounded-lg p-1 text-zinc-400 hover:bg-zinc-100">
                <X size={18} />
              </button>
            </div>
            <form onSubmit={handleCreate} className="mt-4 space-y-3 text-sm">
              <div>
                <label className="mb-1 block text-xs font-medium text-zinc-600">Available Bay</label>
                <select
                  value={slotId}
                  onChange={(e) => setSlotId(e.target.value)}
                  className="h-10 w-full rounded-lg border border-zinc-200 bg-[#F5F4F0] px-3 text-sm text-[#141416]"
                  required
                >
                  {availableSlots.length === 0 ? (
                    <option value="">No open bays available</option>
                  ) : (
                    availableSlots.map((s) => (
                      <option key={s.id} value={s.id}>
                        {s.slotCode} · {s.zoneName} (₹{s.ratePerHour}/hr)
                      </option>
                    ))
                  )}
                </select>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="mb-1 block text-xs font-medium text-zinc-600">Driver Name</label>
                  <input
                    value={driverName}
                    onChange={(e) => setDriverName(e.target.value)}
                    required
                    className="h-10 w-full rounded-lg border border-zinc-200 px-3 text-sm"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-medium text-zinc-600">Vehicle Plate</label>
                  <input
                    value={vehicleNumber}
                    onChange={(e) => setVehicleNumber(e.target.value)}
                    required
                    className="h-10 w-full rounded-lg border border-zinc-200 px-3 font-mono text-sm uppercase"
                  />
                </div>
              </div>
              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label className="mb-1 block text-xs font-medium text-zinc-600">Phone</label>
                  <input
                    value={driverPhone}
                    onChange={(e) => setDriverPhone(e.target.value)}
                    required
                    className="h-10 w-full rounded-lg border border-zinc-200 px-3 text-sm"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-medium text-zinc-600">Hours</label>
                  <input
                    type="number"
                    min={1}
                    max={24}
                    value={durationHours}
                    onChange={(e) => setDurationHours(e.target.value)}
                    required
                    className="h-10 w-full rounded-lg border border-zinc-200 px-3 text-sm"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-medium text-zinc-600">Payment</label>
                  <select
                    value={paymentMethod}
                    onChange={(e) => setPaymentMethod(e.target.value)}
                    className="h-10 w-full rounded-lg border border-zinc-200 px-2 text-sm"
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
                  className="h-10 rounded-lg border border-zinc-200 px-4 text-xs font-medium text-zinc-600"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={creating || !slotId}
                  className="h-10 rounded-lg bg-[#141416] px-4 text-xs font-semibold text-white hover:bg-zinc-800 disabled:opacity-50"
                >
                  {creating ? 'Booking...' : 'Confirm & Issue Pass'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  )
}
