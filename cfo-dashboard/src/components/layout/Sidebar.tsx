import { NavLink } from 'react-router-dom'
import {
  LayoutDashboard,
  Briefcase,
  Users,
  FileText,
  Calculator,
  ShieldAlert,
  DollarSign,
  ClipboardCheck,
  Settings2,
  BarChart3,
  MessageSquare,
  ChevronLeft,
  ChevronRight,
  Bell,
  Search,
  Moon,
  Sun,
} from 'lucide-react'
import { useDashboardStore } from '@/stores/dashboardStore'
import { cn } from '@/lib/utils'

const navigationItems = [
  { name: 'Command Center', path: '/', icon: LayoutDashboard },
  { name: 'Portfolio', path: '/portfolio', icon: Briefcase },
  { name: 'Clients', path: '/clients', icon: Users },
  { name: 'Debtors', path: '/debtors', icon: Users },
  { name: 'Invoices', path: '/invoices', icon: FileText },
  { name: 'Borrowing Base', path: '/borrowing-base', icon: Calculator },
  { name: 'Risk Management', path: '/risk', icon: ShieldAlert },
  { name: 'Financial', path: '/financial', icon: DollarSign },
  { name: 'Compliance', path: '/compliance', icon: ClipboardCheck },
  { name: 'Operations', path: '/operations', icon: Settings2 },
  { name: 'Analytics', path: '/analytics', icon: BarChart3 },
  { name: 'AI Assistant', path: '/assistant', icon: MessageSquare },
]

export function Sidebar() {
  const {
    sidebarCollapsed,
    setSidebarCollapsed,
    darkMode,
    toggleDarkMode,
    alerts,
  } = useDashboardStore()

  const unreadAlertCount = alerts.filter((a) => !a.isRead && !a.isResolved).length
  const criticalAlertCount = alerts.filter((a) => a.type === 'critical' && !a.isResolved).length

  return (
    <aside
      className={cn(
        'fixed left-0 top-0 h-full bg-slate-900 text-white shadow-xl z-50 transition-all duration-300',
        sidebarCollapsed ? 'w-20' : 'w-64'
      )}
    >
      {/* Header */}
      <div className="flex items-center justify-between p-4 border-b border-slate-700">
        {!sidebarCollapsed && (
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 bg-primary rounded-lg flex items-center justify-center">
              <DollarSign className="w-6 h-6" />
            </div>
            <div>
              <h1 className="font-bold text-lg">CFO Dashboard</h1>
              <p className="text-xs text-slate-400">Factoring Analytics</p>
            </div>
          </div>
        )}
        {sidebarCollapsed && (
          <div className="w-10 h-10 bg-primary rounded-lg flex items-center justify-center mx-auto">
            <DollarSign className="w-6 h-6" />
          </div>
        )}
      </div>

      {/* Quick Actions */}
      <div className={cn(
        'flex items-center gap-2 p-4 border-b border-slate-700',
        sidebarCollapsed ? 'flex-col' : 'flex-row'
      )}>
        <button
          className="relative p-2 rounded-lg hover:bg-slate-800 transition-colors"
          title="Alerts"
        >
          <Bell className="w-5 h-5" />
          {unreadAlertCount > 0 && (
            <span className={cn(
              'absolute -top-1 -right-1 w-5 h-5 rounded-full text-xs flex items-center justify-center font-bold',
              criticalAlertCount > 0 ? 'bg-danger' : 'bg-warning'
            )}>
              {unreadAlertCount > 9 ? '9+' : unreadAlertCount}
            </span>
          )}
        </button>
        <button
          className="p-2 rounded-lg hover:bg-slate-800 transition-colors"
          title="Search"
        >
          <Search className="w-5 h-5" />
        </button>
        <button
          className="p-2 rounded-lg hover:bg-slate-800 transition-colors"
          onClick={toggleDarkMode}
          title={darkMode ? 'Light Mode' : 'Dark Mode'}
        >
          {darkMode ? <Sun className="w-5 h-5" /> : <Moon className="w-5 h-5" />}
        </button>
      </div>

      {/* Navigation */}
      <nav className="py-4 overflow-y-auto h-[calc(100%-200px)]">
        {!sidebarCollapsed && (
          <div className="px-4 py-2 text-xs font-semibold text-slate-500 uppercase tracking-wider">
            Navigation
          </div>
        )}
        <ul className="space-y-1">
          {navigationItems.map((item) => (
            <li key={item.path}>
              <NavLink
                to={item.path}
                className={({ isActive }) =>
                  cn(
                    'flex items-center gap-3 px-4 py-3 text-slate-300 hover:bg-slate-800 hover:text-white transition-colors',
                    isActive && 'bg-primary text-white',
                    sidebarCollapsed && 'justify-center px-2'
                  )
                }
                title={sidebarCollapsed ? item.name : undefined}
              >
                <item.icon className="w-5 h-5 flex-shrink-0" />
                {!sidebarCollapsed && <span>{item.name}</span>}
              </NavLink>
            </li>
          ))}
        </ul>
      </nav>

      {/* Collapse Toggle */}
      <div className="absolute bottom-4 left-0 right-0 px-4">
        <button
          onClick={() => setSidebarCollapsed(!sidebarCollapsed)}
          className="w-full flex items-center justify-center gap-2 p-2 rounded-lg bg-slate-800 hover:bg-slate-700 transition-colors"
        >
          {sidebarCollapsed ? (
            <ChevronRight className="w-5 h-5" />
          ) : (
            <>
              <ChevronLeft className="w-5 h-5" />
              <span>Collapse</span>
            </>
          )}
        </button>
      </div>
    </aside>
  )
}
