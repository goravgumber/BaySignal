import { NavLink, useNavigate } from 'react-router-dom'
import {
  BarChart3,
  Bell,
  Calendar,
  Crosshair,
  IndianRupee,
  Leaf,
  LogOut,
  Map,
  Radio,
  Settings
} from 'lucide-react'
import { useAuth } from '../../store/auth'

const operationsNav = [
  { to: '/dashboard/map', label: 'Bay Control', icon: Map, permission: 'operations_read' },
  { to: '/dashboard/reservations', label: 'Reservations', icon: Calendar, permission: 'reservations_read', allowDriver: true },
  { to: '/dashboard/alerts', label: 'Alerts', icon: Bell, permission: 'alerts_read' },
  { to: '/dashboard/admin', label: 'Edge Nodes', icon: Settings, permission: 'devices_read' }
]

const intelligenceNav = [
  { to: '/dashboard/analytics', label: 'Analytics', icon: BarChart3, permission: 'analytics_read' },
  { to: '/dashboard/revenue', label: 'Revenue & Tariff', icon: IndianRupee, permission: 'finance_read' },
  { to: '/dashboard/environment', label: 'CO2 Impact', icon: Leaf, permission: 'analytics_read' },
  { to: '/dashboard/ai', label: 'ROI & Gate Log', icon: Crosshair, permission: 'analytics_read' }
]

function filterByPermission(items, user) {
  return items.filter((item) => {
    if (user?.role === 'DRIVER' && item.allowDriver) return true
    if (user?.permissions?.includes(item.permission)) return true
    return false
  })
}

export default function Sidebar() {
  const { user, logout } = useAuth()
  const navigate = useNavigate()

  const opsVisible = filterByPermission(operationsNav, user)
  const intelVisible = filterByPermission(intelligenceNav, user)

  const handleLogout = async () => {
    await logout()
    navigate('/login', { replace: true })
  }

  const initials = (user?.name || 'BS')
    .split(' ')
    .map((p) => p[0])
    .join('')
    .slice(0, 2)
    .toUpperCase()

  return (
    <aside className="hidden w-64 shrink-0 flex-col border-r border-zinc-200 bg-white lg:flex">
      <div className="flex items-center gap-3 border-b border-zinc-200 px-5 py-4">
        <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-[#141416] text-white">
          <Radio size={18} />
        </div>
        <div>
          <p className="text-sm font-bold tracking-tight text-[#141416]">BaySignal</p>
          <p className="font-mono text-[10px] uppercase tracking-wider text-zinc-500">Edge Parking Ops</p>
        </div>
      </div>

      <nav className="flex-1 space-y-5 overflow-y-auto px-3 py-5">
        <div>
          <p className="mb-2 px-3 font-mono text-[10px] font-semibold uppercase tracking-[0.12em] text-zinc-400">
            Operations
          </p>
          <div className="space-y-1">
            {opsVisible.map((item) => {
              const Icon = item.icon
              return (
                <NavLink
                  key={item.to}
                  to={item.to}
                  className={({ isActive }) =>
                    `flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition-colors ${
                      isActive
                        ? 'bg-[#141416] text-white'
                        : 'text-zinc-600 hover:bg-zinc-100 hover:text-[#141416]'
                    }`
                  }
                >
                  <Icon size={16} />
                  <span>{item.label}</span>
                </NavLink>
              )
            })}
          </div>
        </div>

        {intelVisible.length > 0 && (
          <div>
            <p className="mb-2 px-3 font-mono text-[10px] font-semibold uppercase tracking-[0.12em] text-zinc-400">
              Intelligence &amp; Hardware
            </p>
            <div className="space-y-1">
              {intelVisible.map((item) => {
                const Icon = item.icon
                return (
                  <NavLink
                    key={item.to}
                    to={item.to}
                    className={({ isActive }) =>
                      `flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition-colors ${
                        isActive
                          ? 'bg-[#141416] text-white'
                          : 'text-zinc-600 hover:bg-zinc-100 hover:text-[#141416]'
                      }`
                    }
                  >
                    <Icon size={16} />
                    <span>{item.label}</span>
                  </NavLink>
                )
              })}
            </div>
          </div>
        )}
      </nav>

      <div className="border-t border-zinc-200 p-4">
        <div className="flex items-center gap-3">
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-zinc-100 font-mono text-xs font-semibold text-[#141416]">
            {initials}
          </div>
          <div className="min-w-0 flex-1">
            <p className="truncate text-xs font-semibold text-[#141416]">{user?.name || 'Operator'}</p>
            <p className="truncate font-mono text-[10px] text-zinc-500">{user?.roleLabel || user?.role || 'Session'}</p>
          </div>
        </div>
        <button
          type="button"
          onClick={handleLogout}
          className="mt-3 flex w-full items-center justify-center gap-2 rounded-lg border border-zinc-200 bg-zinc-50 px-3 py-2 text-xs font-medium text-zinc-700 transition hover:bg-zinc-100"
        >
          <LogOut size={13} />
          <span>Sign out</span>
        </button>
      </div>
    </aside>
  )
}
