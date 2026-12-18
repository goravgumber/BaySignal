import { useCallback, useEffect, useMemo, useState } from 'react'
import { AlertCircle, CheckCircle2, Clock3, Plus, RefreshCw, ShieldAlert, X } from 'lucide-react'
import { api } from '../services/api'
import { useAuth } from '../store/auth'

const severityClass = {
  CRITICAL: 'border-red-200 bg-red-50 text-red-800',
  WARNING: 'border-amber-200 bg-amber-50 text-amber-800',
  INFO: 'border-blue-200 bg-blue-50 text-blue-800'
}

export default function AlertsPage() {
  const { user } = useAuth()
  const [alerts, setAlerts] = useState([])
  const [showResolved, setShowResolved] = useState(false)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  // Resolve modal state
  const [resolvingAlert, setResolvingAlert] = useState(null)
  const [resolutionReason, setResolutionReason] = useState('')
  const [submittingResolve, setSubmittingResolve] = useState(false)

  // Raise incident modal state
  const [showRaise, setShowRaise] = useState(false)
  const [facilityId, setFacilityId] = useState('')
  const [severity, setSeverity] = useState('WARNING')
  const [title, setTitle] = useState('')
  const [description, setDescription] = useState('')
  const [submittingCreate, setSubmittingCreate] = useState(false)

  const canWriteAlerts = user?.permissions?.includes('alerts_write')

  const loadAlerts = useCallback(async () => {
    setLoading(true)
    setError('')
    try {
      const response = await api.get(`/alerts?resolved=${showResolved ? 'true' : 'false'}`)
      setAlerts(response.data.data || [])
    } catch (err) {
      setError(err?.response?.data?.error || 'Operational alerts could not be loaded.')
    } finally {
      setLoading(false)
    }
  }, [showResolved])

  useEffect(() => {
    loadAlerts()
  }, [loadAlerts])

  const counts = useMemo(() => ({
    total: alerts.length,
    critical: alerts.filter((a) => a.severity === 'CRITICAL').length,
    warning: alerts.filter((a) => a.severity === 'WARNING').length
  }), [alerts])

  const openRaiseModal = async () => {
    setShowRaise(true)
    try {
      const res = await api.get('/parking/facilities')
      const list = res.data.data || []
      if (list.length > 0) setFacilityId(list[0].id)
    } catch {
      // ignore
    }
  }

  const handleCreateAlert = async (e) => {
    e.preventDefault()
    if (!facilityId) return
    setSubmittingCreate(true)
    try {
      await api.post('/alerts', { facilityId, severity, title, description })
      setShowRaise(false)
      setTitle('')
      setDescription('')
      setShowResolved(false)
      loadAlerts()
    } catch (err) {
      setError(err?.response?.data?.error || 'Could not create alert.')
    } finally {
      setSubmittingCreate(false)
    }
  }

  const handleResolveSubmit = async (e) => {
    e.preventDefault()
    if (!resolvingAlert) return
    setSubmittingResolve(true)
    try {
      await api.put(`/alerts/${resolvingAlert.id}/resolve`, { reason: resolutionReason.trim() })
      setResolvingAlert(null)
      setResolutionReason('')
      loadAlerts()
    } catch (err) {
      setError(err?.response?.data?.error || 'Could not resolve alert (reason must be at least 10 characters).')
    } finally {
      setSubmittingResolve(false)
    }
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="font-mono text-[11px] font-semibold uppercase tracking-[0.14em] text-blue-700">
            Operations &amp; Discrepancy Triage
          </p>
          <h1 className="mt-1 text-2xl font-bold tracking-tight text-[#141416]">
            Alerts &amp; Incident Queue
          </h1>
          <p className="mt-0.5 text-sm text-zinc-500">
            Live edge camera anomalies, gate calibration drift, and operator-logged resolutions.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            aria-pressed={!showResolved}
            onClick={() => setShowResolved(false)}
            className={`h-10 rounded-lg border px-3.5 text-xs font-semibold ${
              !showResolved ? 'border-[#141416] bg-[#141416] text-white' : 'border-zinc-200 bg-white text-zinc-700 hover:bg-zinc-50'
            }`}
          >
            Unresolved
          </button>
          <button
            type="button"
            aria-pressed={showResolved}
            onClick={() => setShowResolved(true)}
            className={`h-10 rounded-lg border px-3.5 text-xs font-semibold ${
              showResolved ? 'border-[#141416] bg-[#141416] text-white' : 'border-zinc-200 bg-white text-zinc-700 hover:bg-zinc-50'
            }`}
          >
            Resolved
          </button>
          {canWriteAlerts && (
            <button
              type="button"
              onClick={openRaiseModal}
              className="inline-flex h-10 items-center gap-1.5 rounded-lg border border-zinc-200 bg-white px-3.5 text-xs font-semibold text-[#141416] hover:bg-zinc-50"
            >
              <Plus size={14} /> Raise Incident
            </button>
          )}
          <button
            type="button"
            onClick={loadAlerts}
            aria-label="Refresh alerts"
            disabled={loading}
            className="flex h-10 w-10 items-center justify-center rounded-lg border border-zinc-200 bg-white text-zinc-700 hover:bg-zinc-50 disabled:opacity-60"
          >
            <RefreshCw size={15} className={loading ? 'animate-spin' : ''} />
          </button>
        </div>
      </div>

      {/* KPI Strip */}
      <div className="grid grid-cols-3 gap-3">
        <div className="rounded-xl border border-zinc-200 bg-white p-4">
          <p className="font-mono text-[11px] uppercase tracking-wider text-zinc-500">
            {showResolved ? 'Resolved Queue' : 'Open Incidents'}
          </p>
          <p className="mt-1 text-2xl font-bold text-[#141416]">{counts.total}</p>
        </div>
        <div className="rounded-xl border border-zinc-200 bg-white p-4">
          <p className="font-mono text-[11px] uppercase tracking-wider text-zinc-500">Critical</p>
          <p className="mt-1 text-2xl font-bold text-red-600">{counts.critical}</p>
        </div>
        <div className="rounded-xl border border-zinc-200 bg-white p-4">
          <p className="font-mono text-[11px] uppercase tracking-wider text-zinc-500">Warnings</p>
          <p className="mt-1 text-2xl font-bold text-amber-600">{counts.warning}</p>
        </div>
      </div>

      {error ? (
        <div role="alert" className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-900">
          <div className="flex items-start gap-2">
            <AlertCircle size={18} className="mt-0.5 shrink-0" />
            <div>
              <p className="font-semibold">Alert operation error</p>
              <p className="mt-1">{error}</p>
            </div>
          </div>
        </div>
      ) : null}

      {loading && alerts.length === 0 ? (
        <div className="space-y-3">
          {[0, 1, 2].map((item) => (
            <div key={item} className="h-24 animate-pulse rounded-xl border border-zinc-200 bg-white" />
          ))}
        </div>
      ) : null}

      {!loading && alerts.length === 0 ? (
        <div className="rounded-xl border border-dashed border-zinc-300 bg-white p-10 text-center">
          <ShieldAlert className="mx-auto text-zinc-400" size={26} />
          <p className="mt-3 font-semibold text-[#141416]">No alerts in this queue</p>
          <p className="mt-1 text-sm text-zinc-500">All bays and edge nodes are operating cleanly.</p>
        </div>
      ) : null}

      <div className="space-y-3">
        {alerts.map((alert) => (
          <article key={alert.id} className="rounded-xl border border-zinc-200 bg-white p-5 transition hover:border-zinc-300">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
              <div className="min-w-0 space-y-1.5">
                <div className="flex flex-wrap items-center gap-2">
                  <span className={`rounded-full border px-2.5 py-0.5 font-mono text-[11px] font-semibold ${severityClass[alert.severity] || severityClass.INFO}`}>
                    {alert.severity}
                  </span>
                  <span className="inline-flex items-center gap-1 font-mono text-xs text-zinc-500">
                    <Clock3 size={12} /> {new Date(alert.createdAt).toLocaleString('en-IN')}
                  </span>
                </div>
                <h2 className="text-base font-bold text-[#141416]">{alert.title}</h2>
                <p className="text-sm leading-relaxed text-zinc-600">{alert.description}</p>
              </div>

              {!alert.isResolved && canWriteAlerts ? (
                <button
                  type="button"
                  onClick={() => { setResolvingAlert(alert); setResolutionReason('') }}
                  className="inline-flex shrink-0 items-center gap-1.5 rounded-lg bg-[#141416] px-3.5 py-2 text-xs font-semibold text-white hover:bg-zinc-800"
                >
                  <CheckCircle2 size={14} /> Resolve &amp; Audit
                </button>
              ) : (
                <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-emerald-50 px-3 py-1 font-mono text-[11px] font-semibold text-emerald-700">
                  <CheckCircle2 size={12} /> Resolved
                </span>
              )}
            </div>
          </article>
        ))}
      </div>

      {/* Resolve Modal */}
      {resolvingAlert && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
          <div className="w-full max-w-md rounded-2xl border border-zinc-200 bg-white p-6 shadow-xl">
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-bold text-[#141416]">Resolve &amp; Log Audit</h2>
              <button type="button" onClick={() => setResolvingAlert(null)} className="rounded-lg p-1 text-zinc-400 hover:bg-zinc-100">
                <X size={18} />
              </button>
            </div>
            <p className="mt-1 text-xs text-zinc-500">{resolvingAlert.title}</p>
            <form onSubmit={handleResolveSubmit} className="mt-4 space-y-3">
              <div>
                <label className="mb-1 block text-xs font-medium text-zinc-700">Resolution Reason (min 10 chars)</label>
                <textarea
                  rows={3}
                  required
                  minLength={10}
                  value={resolutionReason}
                  onChange={(e) => setResolutionReason(e.target.value)}
                  placeholder="e.g., Verified bay via visual camera feed and cleared stale lock."
                  className="w-full rounded-lg border border-zinc-200 p-3 text-sm outline-none focus:border-zinc-400"
                />
              </div>
              <div className="flex justify-end gap-2">
                <button type="button" onClick={() => setResolvingAlert(null)} className="h-9 rounded-lg border border-zinc-200 px-4 text-xs font-medium text-zinc-600">Cancel</button>
                <button type="submit" disabled={submittingResolve || resolutionReason.trim().length < 10} className="h-9 rounded-lg bg-[#141416] px-4 text-xs font-semibold text-white disabled:opacity-50">
                  {submittingResolve ? 'Logging...' : 'Confirm Resolution'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Raise Incident Modal */}
      {showRaise && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
          <div className="w-full max-w-md rounded-2xl border border-zinc-200 bg-white p-6 shadow-xl">
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-bold text-[#141416]">Raise Operational Incident</h2>
              <button type="button" onClick={() => setShowRaise(false)} className="rounded-lg p-1 text-zinc-400 hover:bg-zinc-100">
                <X size={18} />
              </button>
            </div>
            <form onSubmit={handleCreateAlert} className="mt-4 space-y-3">
              <div>
                <label className="mb-1 block text-xs font-medium text-zinc-700">Severity</label>
                <select value={severity} onChange={(e) => setSeverity(e.target.value)} className="h-10 w-full rounded-lg border border-zinc-200 px-3 text-sm">
                  <option value="INFO">INFO</option>
                  <option value="WARNING">WARNING</option>
                  <option value="CRITICAL">CRITICAL</option>
                </select>
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium text-zinc-700">Incident Title</label>
                <input required minLength={3} value={title} onChange={(e) => setTitle(e.target.value)} placeholder="e.g., Gate Loop Sensor Timeout" className="h-10 w-full rounded-lg border border-zinc-200 px-3 text-sm" />
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium text-zinc-700">Description</label>
                <textarea rows={3} required minLength={5} value={description} onChange={(e) => setDescription(e.target.value)} placeholder="Describe the bay or edge device anomaly..." className="w-full rounded-lg border border-zinc-200 p-3 text-sm" />
              </div>
              <div className="flex justify-end gap-2">
                <button type="button" onClick={() => setShowRaise(false)} className="h-9 rounded-lg border border-zinc-200 px-4 text-xs font-medium text-zinc-600">Cancel</button>
                <button type="submit" disabled={submittingCreate} className="h-9 rounded-lg bg-[#141416] px-4 text-xs font-semibold text-white disabled:opacity-50">
                  {submittingCreate ? 'Submitting...' : 'Create Alert'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  )
}
