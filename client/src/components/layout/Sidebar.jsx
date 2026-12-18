import { NavLink, useNavigate } from 'react-router-dom'
import { Map, Calendar, Bell, Settings, LogOut, Radio } from 'lucide-react'
import { useAuth } from '../../store/auth'

const navItems = [
  { to: '/dashboard/map', label: 'Bay Control', icon: Map, permission: 'operations_read' },
  { to: '/dashboard/reservations', label: 'Reservations', icon: Calendar, permission: 'reservations_read', allowDriver: true },
  { to: '/dashboard/alerts', label: 'Alerts', icon: Bell, permission: 'alerts_read' },
  { to: '/dashboard/admin', label: 'Edge Nodes', icon: Settings, permission: 'devices_read' }
]

export default function Sidebar({ mobileOpen, onClose }) {
  const navigate = useNavigate()
  const { user, logout } = useAuth()
  const visibleItems = navItems.filter((item) => user?.permissions?.includes(item.permission) || (item.allowDriver && user?.role === 'DRIVER'))
  const initials = (user?.name || 'User').split(' ').slice(0, 2).map((part) => part[0]?.toUpperCase()).join('')

  function handleLogout() {
    logout()
    navigate('/login')
  }

  return (
    <>
      {mobileOpen ? <button type="button" aria-label="Close navigation" className="fixed inset-0 z-40 bg-black/60 md:hidden" onClick={onClose} /> : null}
      <aside className={`fixed inset-y-0 left-0 z-50 flex w-64 flex-col border-r border-[#1e2636] bg-[#0e131b] p-4 transition-transform md:translate-x-0 ${mobileOpen ? 'translate-x-0' : '-translate-x-full md:translate-x-0'}`}>
        <div className="mb-6 flex items-center gap-3 px-2 py-2">
          <span className="flex h-9 w-9 items-center justify-center rounded-lg border border-sky-500/30 bg-sky-500/10 text-sky-400">
            <Radio size={18} aria-hidden="true" />
          </span>
          <div>
            <p className="font-mono text-sm font-semibold tracking-tight text-slate-100">BaySignal</p>
            <p className="font-mono text-[11px] text-slate-400">Edge Parking Ops</p>
          </div>
        </div>

        <p className="mb-2 px-3 font-mono text-[10px] font-semibold uppercase tracking-wider text-slate-500">Control Plane</p>
        <nav aria-label="Main navigation" className="flex-1 space-y-1 overflow-y-auto">
          {visibleItems.map((item) => {
            const Icon = item.icon
            return (
              <NavLink
                key={item.to}
                to={item.to}
                onClick={onClose}
                className={({ isActive }) =>
                  `flex min-h-11 items-center gap-3 rounded-lg border px-3 text-sm transition ${
                    isActive
                      ? 'border-sky-500/30 bg-sky-500/10 font-medium text-sky-300'
                      : 'border-transparent text-slate-400 hover:bg-[#141b26] hover:text-slate-200'
                  }`
                }
              >
                <Icon size={17} aria-hidden="true" />
                <span>{item.label}</span>
              </NavLink>
            )
          })}
        </nav>

        <div className="mt-4 border-t border-[#1e2636] pt-4">
          <div className="flex items-center gap-3 rounded-lg px-2 py-2">
            <span className="flex h-9 w-9 items-center justify-center rounded-full border border-[#283244] bg-[#141b26] font-mono text-xs font-semibold text-sky-300">{initials || 'U'}</span>
            <div className="min-w-0">
              <p className="truncate text-sm font-medium text-slate-200">{user?.name || 'Operator'}</p>
              <p className="font-mono text-[11px] capitalize text-slate-500">{(user?.role || 'user').toLowerCase()}</p>
            </div>
          </div>
          <button type="button" onClick={handleLogout} className="mt-2 flex min-h-10 w-full items-center justify-center gap-2 rounded-lg border border-[#1e2636] bg-[#111620] px-3 text-xs font-medium text-slate-300 transition hover:border-slate-600 hover:text-white">
            <LogOut size={15} aria-hidden="true" /> Sign out
          </button>
        </div>
      </aside>
    </>
  )
}
