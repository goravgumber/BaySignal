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

  const [resolvingAlert, setResolvingAlert] = useState(null)
  const [resolutionReason, setResolutionReason] = useState('')
  const [submittingResolve, setSubmittingResolve] = useState(false)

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
          <h1 className="text-2xl font-bold text-ink">
            Alerts &amp; incident queue
          </h1>
          <p className="mt-1 text-sm text-ink-muted">
            Live edge camera anomalies, gate calibration drift, and operator-logged resolutions.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            aria-pressed={!showResolved}
            onClick={() => setShowResolved(false)}
            className={`h-10 rounded-lg border px-3.5 text-xs font-semibold ${
              !showResolved ? 'border-ink bg-ink text-ink-onDark' : 'border-stone-border bg-stone-surface text-ink hover:bg-stone-muted'
            }`}
          >
            Unresolved
          </button>
          <button
            type="button"
            aria-pressed={showResolved}
            onClick={() => setShowResolved(true)}
            className={`h-10 rounded-lg border px-3.5 text-xs font-semibold ${
              showResolved ? 'border-ink bg-ink text-ink-onDark' : 'border-stone-border bg-stone-surface text-ink hover:bg-stone-muted'
            }`}
          >
            Resolved
          </button>
          {canWriteAlerts && (
            <button
              type="button"
              onClick={openRaiseModal}
              className="inline-flex h-10 items-center gap-1.5 rounded-lg border border-stone-border bg-stone-surface px-3.5 text-xs font-semibold text-ink hover:bg-stone-muted"
            >
              <Plus size={14} /> Raise incident
            </button>
          )}
          <button
            type="button"
            onClick={loadAlerts}
            aria-label="Refresh alerts"
            disabled={loading}
            className="flex h-10 w-10 items-center justify-center rounded-lg border border-stone-border bg-stone-surface text-ink hover:bg-stone-muted disabled:opacity-60"
          >
            <RefreshCw size={15} className={loading ? 'animate-spin' : ''} />
          </button>
        </div>
      </div>

      {/* KPI Strip */}
      <div className="grid grid-cols-3 gap-3">
        <div className="rounded-xl border border-stone-border bg-stone-surface p-4">
          <p className="text-xs text-ink-muted">
            {showResolved ? 'Resolved queue' : 'Open incidents'}
          </p>
          <p className="mt-1 font-mono text-2xl font-bold text-ink">{counts.total}</p>
        </div>
        <div className="rounded-xl border border-stone-border bg-stone-surface p-4">
          <p className="text-xs text-ink-muted">Critical</p>
          <p className="mt-1 font-mono text-2xl font-bold text-red-700">{counts.critical}</p>
        </div>
        <div className="rounded-xl border border-stone-border bg-stone-surface p-4">
          <p className="text-xs text-ink-muted">Warnings</p>
          <p className="mt-1 font-mono text-2xl font-bold text-amber-700">{counts.warning}</p>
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
            <div key={item} className="h-24 animate-pulse rounded-xl border border-stone-border bg-stone-surface" />
          ))}
        </div>
      ) : null}

      {!loading && alerts.length === 0 ? (
        <div className="rounded-xl border border-dashed border-stone-border bg-stone-surface p-10 text-center">
          <ShieldAlert className="mx-auto text-ink-muted" size={26} />
          <p className="mt-3 font-semibold text-ink">No alerts in this queue</p>
          <p className="mt-1 text-sm text-ink-muted">All bays and edge nodes are operating cleanly.</p>
        </div>
      ) : null}

      <div className="space-y-3">
        {alerts.map((alert) => (
          <article key={alert.id} className="rounded-xl border border-stone-border bg-stone-surface p-5 transition-colors hover:border-zinc-300">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
              <div className="min-w-0 space-y-1.5">
                <div className="flex flex-wrap items-center gap-2">
                  <span className={`rounded-full border px-2.5 py-0.5 text-xs font-medium ${severityClass[alert.severity] || severityClass.INFO}`}>
                    {alert.severity[0] + alert.severity.slice(1).toLowerCase()}
                  </span>
                  <span className="inline-flex items-center gap-1 text-xs text-ink-muted">
                    <Clock3 size={12} /> {new Date(alert.createdAt).toLocaleString('en-IN')}
                  </span>
                </div>
                <h2 className="text-base font-bold text-ink">{alert.title}</h2>
                <p className="text-sm leading-relaxed text-ink-muted">{alert.description}</p>
              </div>

              {!alert.isResolved && canWriteAlerts ? (
                <button
                  type="button"
                  onClick={() => { setResolvingAlert(alert); setResolutionReason('') }}
                  className="inline-flex shrink-0 items-center gap-1.5 rounded-lg bg-ink px-3.5 py-2 text-xs font-semibold text-ink-onDark hover:opacity-90"
                >
                  <CheckCircle2 size={14} /> Resolve &amp; audit
                </button>
              ) : (
                <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-emerald-50 px-3 py-1 text-xs font-medium text-emerald-700">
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
          <div className="w-full max-w-md rounded-2xl border border-stone-border bg-stone-surface p-6 shadow-xl">
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-bold text-ink">Resolve &amp; log audit</h2>
              <button type="button" onClick={() => setResolvingAlert(null)} className="rounded-lg p-1 text-ink-muted hover:bg-stone-muted">
                <X size={18} />
              </button>
            </div>
            <p className="mt-1 text-xs text-ink-muted">{resolvingAlert.title}</p>
            <form onSubmit={handleResolveSubmit} className="mt-4 space-y-3">
              <div>
                <label className="mb-1 block text-xs font-medium text-ink">Resolution reason (min 10 chars)</label>
                <textarea
                  rows={3}
                  required
                  minLength={10}
                  value={resolutionReason}
                  onChange={(e) => setResolutionReason(e.target.value)}
                  placeholder="e.g., Verified bay via visual camera feed and cleared stale lock."
                  className="w-full rounded-lg border border-stone-border bg-stone-surface p-3 text-sm text-ink outline-none"
                />
              </div>
              <div className="flex justify-end gap-2">
                <button type="button" onClick={() => setResolvingAlert(null)} className="h-9 rounded-lg border border-stone-border px-4 text-xs font-medium text-ink-muted">Cancel</button>
                <button type="submit" disabled={submittingResolve || resolutionReason.trim().length < 10} className="h-9 rounded-lg bg-ink px-4 text-xs font-semibold text-ink-onDark disabled:opacity-50">
                  {submittingResolve ? 'Logging...' : 'Confirm resolution'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Raise Incident Modal */}
      {showRaise && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
          <div className="w-full max-w-md rounded-2xl border border-stone-border bg-stone-surface p-6 shadow-xl">
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-bold text-ink">Raise operational incident</h2>
              <button type="button" onClick={() => setShowRaise(false)} className="rounded-lg p-1 text-ink-muted hover:bg-stone-muted">
                <X size={18} />
              </button>
            </div>
            <form onSubmit={handleCreateAlert} className="mt-4 space-y-3">
              <div>
                <label className="mb-1 block text-xs font-medium text-ink">Severity</label>
                <select value={severity} onChange={(e) => setSeverity(e.target.value)} className="h-10 w-full rounded-lg border border-stone-border bg-stone-surface px-3 text-sm text-ink">
                  <option value="INFO">Info</option>
                  <option value="WARNING">Warning</option>
                  <option value="CRITICAL">Critical</option>
                </select>
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium text-ink">Incident title</label>
                <input required minLength={3} value={title} onChange={(e) => setTitle(e.target.value)} placeholder="e.g., Gate Loop Sensor Timeout" className="h-10 w-full rounded-lg border border-stone-border bg-stone-surface px-3 text-sm text-ink" />
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium text-ink">Description</label>
                <textarea rows={3} required minLength={5} value={description} onChange={(e) => setDescription(e.target.value)} placeholder="Describe the bay or edge device anomaly..." className="w-full rounded-lg border border-stone-border bg-stone-surface p-3 text-sm text-ink" />
              </div>
              <div className="flex justify-end gap-2">
                <button type="button" onClick={() => setShowRaise(false)} className="h-9 rounded-lg border border-stone-border px-4 text-xs font-medium text-ink-muted">Cancel</button>
                <button type="submit" disabled={submittingCreate} className="h-9 rounded-lg bg-ink px-4 text-xs font-semibold text-ink-onDark disabled:opacity-50">
                  {submittingCreate ? 'Submitting...' : 'Create alert'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  )
}
