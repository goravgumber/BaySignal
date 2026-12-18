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

  // Register device modal
  const [showRegister, setShowRegister] = useState(false)
  const [facilityId, setFacilityId] = useState('')
  const [deviceCode, setDeviceCode] = useState('')
  const [zone, setZone] = useState('Zone A · Main Deck')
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
          <p className="font-mono text-[11px] font-semibold uppercase tracking-[0.14em] text-blue-700">
            Edge Fleet &amp; Camera Health
          </p>
          <h1 className="mt-1 text-2xl font-bold tracking-tight text-[#141416]">
            Edge Nodes &amp; Ingestion Telemetry
          </h1>
          <p className="mt-0.5 text-sm text-zinc-500">
            Raspberry Pi vision nodes and ANPR gate controllers publishing Ed25519-signed bay telemetry.
          </p>
        </div>

        <div className="flex items-center gap-2">
          {canWriteDevices && (
            <button
              type="button"
              onClick={openRegisterModal}
              className="inline-flex h-10 items-center gap-1.5 rounded-lg bg-[#141416] px-4 text-xs font-semibold text-white hover:bg-zinc-800"
            >
              <Plus size={14} /> Register Edge Node
            </button>
          )}
          <button
            type="button"
            onClick={loadDevices}
            aria-label="Refresh devices"
            disabled={loading}
            className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border border-zinc-200 bg-white text-zinc-700 hover:bg-zinc-50 disabled:opacity-60"
          >
            <RefreshCw size={15} className={loading ? 'animate-spin' : ''} />
          </button>
        </div>
      </div>

      {/* Fleet Summary */}
      <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
        <div className="rounded-xl border border-zinc-200 bg-white p-4">
          <p className="font-mono text-[11px] uppercase tracking-wider text-zinc-500">Registered Nodes</p>
          <p className="mt-1 text-2xl font-bold text-[#141416]">{stats.total}</p>
        </div>
        <div className="rounded-xl border border-zinc-200 bg-white p-4">
          <p className="font-mono text-[11px] uppercase tracking-wider text-zinc-500">Online Stream</p>
          <p className="mt-1 text-2xl font-bold text-emerald-600">{stats.online} / {stats.total}</p>
        </div>
        <div className="rounded-xl border border-zinc-200 bg-white p-4">
          <p className="font-mono text-[11px] uppercase tracking-wider text-zinc-500">Fleet Avg CPU</p>
          <p className="mt-1 font-mono text-2xl font-bold text-[#141416]">{stats.avgCpu}%</p>
        </div>
        <div className="rounded-xl border border-zinc-200 bg-white p-4">
          <p className="font-mono text-[11px] uppercase tracking-wider text-zinc-500">Thermal Avg</p>
          <p className="mt-1 font-mono text-2xl font-bold text-amber-600">{stats.avgTemp}°C</p>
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
            <div key={item} className="h-44 animate-pulse rounded-xl border border-zinc-200 bg-white" />
          ))}
        </div>
      ) : null}

      <div className="grid gap-4 lg:grid-cols-2">
        {devices.map((device) => (
          <article key={device.id} className="rounded-xl border border-zinc-200 bg-white p-5 transition hover:border-zinc-300">
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-start gap-3">
                <span className="flex h-10 w-10 items-center justify-center rounded-lg bg-[#141416] text-white">
                  <Router size={18} />
                </span>
                <div>
                  <h2 className="font-mono text-sm font-bold text-[#141416]">{device.deviceCode}</h2>
                  <p className="mt-0.5 text-xs text-zinc-500">{device.zone || 'Unassigned Zone'} · {device.ipAddress || 'DHCP Pending'}</p>
                </div>
              </div>
              <div className="flex items-center gap-2">
                <span className="inline-flex items-center gap-1 rounded-full border border-blue-200 bg-blue-50 px-2 py-0.5 font-mono text-[10px] font-semibold text-blue-700">
                  <KeyRound size={10} /> Ed25519
                </span>
                <span className={`rounded-full border px-2.5 py-0.5 font-mono text-[10px] font-semibold ${statusStyles[device.status] || statusStyles.MAINTENANCE}`}>
                  {device.status}
                </span>
              </div>
            </div>

            <div className="mt-4 grid grid-cols-3 gap-3 border-t border-zinc-100 pt-4">
              <div>
                <div className="flex items-center justify-between text-[11px] text-zinc-500">
                  <span className="inline-flex items-center gap-1"><Cpu size={11} /> CPU</span>
                  <span className="font-mono font-semibold text-[#141416]">{device.cpuPercent?.toFixed(1)}%</span>
                </div>
                <div className="mt-1.5 h-1.5 w-full overflow-hidden rounded-full bg-zinc-100">
                  <div className="h-full rounded-full bg-[#141416]" style={{ width: `${Math.min(100, device.cpuPercent || 0)}%` }} />
                </div>
              </div>

              <div>
                <div className="flex items-center justify-between text-[11px] text-zinc-500">
                  <span>RAM</span>
                  <span className="font-mono font-semibold text-[#141416]">{device.ramPercent?.toFixed(1)}%</span>
                </div>
                <div className="mt-1.5 h-1.5 w-full overflow-hidden rounded-full bg-zinc-100">
                  <div className="h-full rounded-full bg-blue-600" style={{ width: `${Math.min(100, device.ramPercent || 0)}%` }} />
                </div>
              </div>

              <div>
                <div className="flex items-center justify-between text-[11px] text-zinc-500">
                  <span className="inline-flex items-center gap-1"><Thermometer size={11} /> Temp</span>
                  <span className="font-mono font-semibold text-[#141416]">{device.temperature?.toFixed(1)}°C</span>
                </div>
                <div className="mt-1.5 h-1.5 w-full overflow-hidden rounded-full bg-zinc-100">
                  <div className="h-full rounded-full bg-amber-500" style={{ width: `${Math.min(100, device.temperature || 0)}%` }} />
                </div>
              </div>
            </div>

            <div className="mt-3 flex items-center justify-between text-[11px] text-zinc-500">
              <span>Ingestion: {device.ingestionEnabled ? 'Active' : 'Paused'}</span>
              <span>Last heartbeat: {device.lastPingAt ? new Date(device.lastPingAt).toLocaleString('en-IN') : 'N/A'}</span>
            </div>
          </article>
        ))}
      </div>

      {/* Register Modal */}
      {showRegister && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
          <div className="w-full max-w-md rounded-2xl border border-zinc-200 bg-white p-6 shadow-xl">
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-bold text-[#141416]">Register Edge Node</h2>
              <button type="button" onClick={() => setShowRegister(false)} className="rounded-lg p-1 text-zinc-400 hover:bg-zinc-100">
                <X size={18} />
              </button>
            </div>
            <form onSubmit={handleRegister} className="mt-4 space-y-3">
              <div>
                <label className="mb-1 block text-xs font-medium text-zinc-700">Device Code</label>
                <input required minLength={2} value={deviceCode} onChange={(e) => setDeviceCode(e.target.value)} placeholder="e.g., RPI-EDGE-03" className="h-10 w-full rounded-lg border border-zinc-200 px-3 font-mono text-sm uppercase" />
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium text-zinc-700">Assigned Zone</label>
                <input required value={zone} onChange={(e) => setZone(e.target.value)} className="h-10 w-full rounded-lg border border-zinc-200 px-3 text-sm" />
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button type="button" onClick={() => setShowRegister(false)} className="h-9 rounded-lg border border-zinc-200 px-4 text-xs font-medium text-zinc-600">Cancel</button>
                <button type="submit" disabled={submitting} className="h-9 rounded-lg bg-[#141416] px-4 text-xs font-semibold text-white disabled:opacity-50">
                  {submitting ? 'Registering...' : 'Register Node'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  )
}
