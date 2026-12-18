import { useCallback, useEffect, useMemo, useState } from 'react'
import { AlertCircle, Cpu, KeyRound, Plus, RefreshCw, Router, Thermometer, X } from 'lucide-react'
import { api } from '../services/api'
import { useAuth } from '../store/auth'

const statusStyles = {
  ONLINE: 'border-emerald-200 bg-emerald-50 text-emerald-800',
  OFFLINE: 'border-red-200 bg-red-50 text-red-800',
  MAINTENANCE: 'border-amber-200 bg-amber-50 text-amber-800'
}

export default function AdminPage() {
  const { user } = useAuth()
  const [devices, setDevices] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  const [showRegister, setShowRegister] = useState(false)
  const [facilityId, setFacilityId] = useState('')
  const [deviceCode, setDeviceCode] = useState('')
  const [zone, setZone] = useState('Zone A - Main Deck')
  const [submitting, setSubmitting] = useState(false)

  const canWriteDevices = user?.permissions?.includes('devices_write')

  const loadDevices = useCallback(async () => {
    setLoading(true)
    setError('')
    try {
      const response = await api.get('/devices')
      setDevices(response.data.data || [])
    } catch (err) {
      setError(err?.response?.data?.error || 'Device records could not be loaded.')
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    loadDevices()
  }, [loadDevices])

  const stats = useMemo(() => {
    const online = devices.filter((d) => d.status === 'ONLINE').length
    const avgCpu = devices.length
      ? (devices.reduce((s, d) => s + (d.cpuPercent || 0), 0) / devices.length).toFixed(1)
      : '0.0'
    const avgTemp = devices.length
      ? (devices.reduce((s, d) => s + (d.temperature || 0), 0) / devices.length).toFixed(1)
      : '0.0'
    return { total: devices.length, online, avgCpu, avgTemp }
  }, [devices])

  const openRegisterModal = async () => {
    setShowRegister(true)
    try {
      const res = await api.get('/parking/facilities')
      const list = res.data.data || []
      if (list.length > 0) setFacilityId(list[0].id)
    } catch {
      // ignore
    }
  }

  const handleRegister = async (e) => {
    e.preventDefault()
    if (!facilityId) return
    setSubmitting(true)
    try {
      await api.post('/devices', {
        facilityId,
        deviceCode: deviceCode.trim().toUpperCase(),
        zone: zone.trim()
      })
      setShowRegister(false)
      setDeviceCode('')
      loadDevices()
    } catch (err) {
      setError(err?.response?.data?.error || 'Could not register edge node.')
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold text-ink">
            Edge nodes &amp; ingestion telemetry
          </h1>
          <p className="mt-1 text-sm text-ink-muted">
            Raspberry Pi vision nodes and ANPR gate controllers publishing Ed25519-signed bay telemetry.
          </p>
        </div>

        <div className="flex items-center gap-2">
          {canWriteDevices && (
            <button
              type="button"
              onClick={openRegisterModal}
              className="inline-flex h-10 items-center gap-1.5 rounded-lg bg-ink px-4 text-xs font-semibold text-ink-onDark hover:opacity-90"
            >
              <Plus size={14} /> Register edge node
            </button>
          )}
          <button
            type="button"
            onClick={loadDevices}
            aria-label="Refresh devices"
            disabled={loading}
            className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border border-stone-border bg-stone-surface text-ink hover:bg-stone-muted disabled:opacity-60"
          >
            <RefreshCw size={15} className={loading ? 'animate-spin' : ''} />
          </button>
        </div>
      </div>

      {/* Fleet Summary */}
      <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
        <div className="rounded-xl border border-stone-border bg-stone-surface p-4">
          <p className="text-xs text-ink-muted">Registered nodes</p>
          <p className="mt-1 font-mono text-2xl font-bold text-ink">{stats.total}</p>
        </div>
        <div className="rounded-xl border border-stone-border bg-stone-surface p-4">
          <p className="text-xs text-ink-muted">Online stream</p>
          <p className="mt-1 font-mono text-2xl font-bold text-emerald-700">{stats.online} / {stats.total}</p>
        </div>
        <div className="rounded-xl border border-stone-border bg-stone-surface p-4">
          <p className="text-xs text-ink-muted">Fleet average CPU</p>
          <p className="mt-1 font-mono text-2xl font-bold text-ink">{stats.avgCpu}%</p>
        </div>
        <div className="rounded-xl border border-stone-border bg-stone-surface p-4">
          <p className="text-xs text-ink-muted">Thermal average</p>
          <p className="mt-1 font-mono text-2xl font-bold text-amber-700">{stats.avgTemp}°C</p>
        </div>
      </div>

      {error ? (
        <div role="alert" className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-900">
          <div className="flex gap-2">
            <AlertCircle size={18} />
            <div>
              <p className="font-semibold">Device registry error</p>
              <p className="mt-1">{error}</p>
            </div>
          </div>
        </div>
      ) : null}

      {loading && devices.length === 0 ? (
        <div className="grid gap-3 md:grid-cols-2">
          {[0, 1, 2, 3].map((item) => (
            <div key={item} className="h-44 animate-pulse rounded-xl border border-stone-border bg-stone-surface" />
          ))}
        </div>
      ) : null}

      <div className="grid gap-4 lg:grid-cols-2">
        {devices.map((device) => (
          <article key={device.id} className="rounded-xl border border-stone-border bg-stone-surface p-5 transition-colors hover:border-zinc-300">
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-start gap-3">
                <span className="flex h-10 w-10 items-center justify-center rounded-lg bg-ink text-ink-onDark">
                  <Router size={18} />
                </span>
                <div>
                  <h2 className="font-mono text-sm font-bold text-ink">{device.deviceCode}</h2>
                  <p className="mt-0.5 text-xs text-ink-muted">{device.zone || 'Unassigned Zone'} ({device.ipAddress || 'DHCP Pending'})</p>
                </div>
              </div>
              <div className="flex items-center gap-2">
                <span className="inline-flex items-center gap-1 rounded-full border border-blue-200 bg-blue-50 px-2 py-0.5 text-xs font-medium text-blue-700">
                  <KeyRound size={10} /> Ed25519
                </span>
                <span className={`rounded-full border px-2.5 py-0.5 text-xs font-medium ${statusStyles[device.status] || statusStyles.MAINTENANCE}`}>
                  {device.status[0] + device.status.slice(1).toLowerCase()}
                </span>
              </div>
            </div>

            <div className="mt-4 grid grid-cols-3 gap-3 border-t border-stone-border pt-4">
              <div>
                <div className="flex items-center justify-between text-xs text-ink-muted">
                  <span className="inline-flex items-center gap-1"><Cpu size={11} /> CPU</span>
                  <span className="font-mono font-semibold text-ink">{device.cpuPercent?.toFixed(1)}%</span>
                </div>
                <div className="mt-1.5 h-1.5 w-full overflow-hidden rounded-full bg-stone-muted">
                  <div className="h-full rounded-full bg-ink" style={{ width: `${Math.min(100, device.cpuPercent || 0)}%` }} />
                </div>
              </div>

              <div>
                <div className="flex items-center justify-between text-xs text-ink-muted">
                  <span>RAM</span>
                  <span className="font-mono font-semibold text-ink">{device.ramPercent?.toFixed(1)}%</span>
                </div>
                <div className="mt-1.5 h-1.5 w-full overflow-hidden rounded-full bg-stone-muted">
                  <div className="h-full rounded-full bg-blue-700" style={{ width: `${Math.min(100, device.ramPercent || 0)}%` }} />
                </div>
              </div>

              <div>
                <div className="flex items-center justify-between text-xs text-ink-muted">
                  <span className="inline-flex items-center gap-1"><Thermometer size={11} /> Temp</span>
                  <span className="font-mono font-semibold text-ink">{device.temperature?.toFixed(1)}°C</span>
                </div>
                <div className="mt-1.5 h-1.5 w-full overflow-hidden rounded-full bg-stone-muted">
                  <div className="h-full rounded-full bg-amber-600" style={{ width: `${Math.min(100, device.temperature || 0)}%` }} />
                </div>
              </div>
            </div>

            <div className="mt-3 flex items-center justify-between text-xs text-ink-muted">
              <span>Ingestion: {device.ingestionEnabled ? 'Active' : 'Paused'}</span>
              <span>Last heartbeat: {device.lastPingAt ? new Date(device.lastPingAt).toLocaleString('en-IN') : 'N/A'}</span>
            </div>
          </article>
        ))}
      </div>

      {/* Register Modal */}
      {showRegister && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
          <div className="w-full max-w-md rounded-2xl border border-stone-border bg-stone-surface p-6 shadow-xl">
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-bold text-ink">Register edge node</h2>
              <button type="button" onClick={() => setShowRegister(false)} className="rounded-lg p-1 text-ink-muted hover:bg-stone-muted">
                <X size={18} />
              </button>
            </div>
            <form onSubmit={handleRegister} className="mt-4 space-y-3">
              <div>
                <label className="mb-1 block text-xs font-medium text-ink">Device code</label>
                <input required minLength={2} value={deviceCode} onChange={(e) => setDeviceCode(e.target.value)} placeholder="e.g., RPI-EDGE-03" className="h-10 w-full rounded-lg border border-stone-border bg-stone-surface px-3 font-mono text-sm text-ink" />
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium text-ink">Assigned zone</label>
                <input required value={zone} onChange={(e) => setZone(e.target.value)} className="h-10 w-full rounded-lg border border-stone-border bg-stone-surface px-3 text-sm text-ink" />
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button type="button" onClick={() => setShowRegister(false)} className="h-9 rounded-lg border border-stone-border px-4 text-xs font-medium text-ink-muted">Cancel</button>
                <button type="submit" disabled={submitting} className="h-9 rounded-lg bg-ink px-4 text-xs font-semibold text-ink-onDark disabled:opacity-50">
                  {submitting ? 'Registering...' : 'Register node'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  )
}
