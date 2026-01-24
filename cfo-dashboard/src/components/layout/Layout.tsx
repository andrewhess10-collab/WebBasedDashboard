import { Outlet } from 'react-router-dom'
import { Sidebar } from './Sidebar'
import { useDashboardStore } from '@/stores/dashboardStore'
import { cn } from '@/lib/utils'

export function Layout() {
  const { sidebarCollapsed } = useDashboardStore()

  return (
    <div className="min-h-screen bg-background">
      <Sidebar />
      <main
        className={cn(
          'min-h-screen transition-all duration-300',
          sidebarCollapsed ? 'ml-20' : 'ml-64'
        )}
      >
        <Outlet />
      </main>
    </div>
  )
}
