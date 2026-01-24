import { useMemo } from 'react'
import {
  Settings2,
  Clock,
  Users,
  FileText,
  CheckCircle,
  AlertCircle,
  TrendingUp,
  Activity,
} from 'lucide-react'
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  LineChart,
  Line,
} from 'recharts'
import { useDashboardStore } from '@/stores/dashboardStore'
import { formatCurrency, cn } from '@/lib/utils'

export function Operations() {
  const { invoices, clients, transactions } = useDashboardStore()

  // Processing metrics
  const processingMetrics = useMemo(() => {
    const pendingInvoices = invoices.filter(inv => inv.status === 'pending')
    const verificationPending = invoices.filter(inv => inv.verificationStatus === 'pending')
    const fundedToday = invoices.filter(inv => {
      const today = new Date().toISOString().split('T')[0]
      return inv.status === 'funded' && inv.createdAt.startsWith(today)
    })

    return {
      pendingApproval: pendingInvoices.length,
      pendingVerification: verificationPending.length,
      fundedToday: fundedToday.length,
      avgProcessingTime: 2.4, // simulated
    }
  }, [invoices])

  // Simulated daily volume data
  const dailyVolume = useMemo(() => {
    const days = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun']
    return days.map(day => ({
      day,
      invoices: Math.floor(Math.random() * 200 + 100),
      funded: Math.floor(Math.random() * 180 + 80),
    }))
  }, [])

  // Processing time trend
  const processingTrend = useMemo(() => {
    return Array.from({ length: 7 }, (_, i) => ({
      day: `Day ${i + 1}`,
      avgTime: 1.5 + Math.random() * 2,
      verificationTime: 0.5 + Math.random() * 1,
    }))
  }, [])

  // Team productivity (simulated)
  const teamProductivity = [
    { name: 'Invoice Processing', capacity: 85, target: 100 },
    { name: 'Verification', capacity: 72, target: 100 },
    { name: 'Collections', capacity: 90, target: 100 },
    { name: 'Client Support', capacity: 68, target: 100 },
  ]

  return (
    <div className="min-h-screen">
      {/* Header */}
      <div className="bg-white border-b border-border px-8 py-6">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold text-foreground">Operations Management</h1>
            <p className="text-muted-foreground mt-1">
              Workflow management, team productivity, and operational metrics
            </p>
          </div>
        </div>
      </div>

      <div className="p-8 space-y-8">
        {/* KPI Cards */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
          <div className="card p-6">
            <div className="flex items-center justify-between">
              <p className="text-sm text-muted-foreground">Pending Approval</p>
              <Clock className="w-5 h-5 text-warning" />
            </div>
            <p className="text-3xl font-bold mt-2">{processingMetrics.pendingApproval}</p>
            <p className="text-sm text-muted-foreground mt-1">invoices in queue</p>
          </div>
          <div className="card p-6">
            <div className="flex items-center justify-between">
              <p className="text-sm text-muted-foreground">Verification Pending</p>
              <FileText className="w-5 h-5 text-primary" />
            </div>
            <p className="text-3xl font-bold mt-2">{processingMetrics.pendingVerification}</p>
            <p className="text-sm text-muted-foreground mt-1">awaiting confirmation</p>
          </div>
          <div className="card p-6">
            <div className="flex items-center justify-between">
              <p className="text-sm text-muted-foreground">Avg Processing Time</p>
              <Activity className="w-5 h-5 text-success" />
            </div>
            <p className="text-3xl font-bold mt-2">{processingMetrics.avgProcessingTime}h</p>
            <p className="text-sm text-success mt-1">-0.3h vs target</p>
          </div>
          <div className="card p-6">
            <div className="flex items-center justify-between">
              <p className="text-sm text-muted-foreground">Funded Today</p>
              <CheckCircle className="w-5 h-5 text-success" />
            </div>
            <p className="text-3xl font-bold mt-2">{processingMetrics.fundedToday}</p>
            <p className="text-sm text-muted-foreground mt-1">invoices funded</p>
          </div>
        </div>

        {/* Charts Row */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Daily Volume */}
          <div className="card p-6">
            <h2 className="text-lg font-semibold mb-6">Weekly Processing Volume</h2>
            <div className="h-64">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={dailyVolume}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" />
                  <XAxis dataKey="day" tick={{ fontSize: 12 }} />
                  <YAxis tick={{ fontSize: 12 }} />
                  <Tooltip />
                  <Bar dataKey="invoices" name="Received" fill="#3b82f6" radius={[4, 4, 0, 0]} />
                  <Bar dataKey="funded" name="Funded" fill="#10b981" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>

          {/* Processing Time Trend */}
          <div className="card p-6">
            <h2 className="text-lg font-semibold mb-6">Processing Time Trend (Hours)</h2>
            <div className="h-64">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={processingTrend}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" />
                  <XAxis dataKey="day" tick={{ fontSize: 12 }} />
                  <YAxis tick={{ fontSize: 12 }} />
                  <Tooltip formatter={(value: number) => [`${value.toFixed(1)}h`, '']} />
                  <Line type="monotone" dataKey="avgTime" name="Total Processing" stroke="#3b82f6" strokeWidth={2} />
                  <Line type="monotone" dataKey="verificationTime" name="Verification" stroke="#10b981" strokeWidth={2} />
                </LineChart>
              </ResponsiveContainer>
            </div>
          </div>
        </div>

        {/* Team Productivity */}
        <div className="card p-6">
          <h2 className="text-lg font-semibold mb-6">Team Capacity Utilization</h2>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
            {teamProductivity.map(team => (
              <div key={team.name} className="p-4 rounded-lg bg-muted/30">
                <div className="flex items-center justify-between mb-2">
                  <span className="font-medium">{team.name}</span>
                  <span className={cn(
                    'text-sm font-bold',
                    team.capacity >= 90 ? 'text-danger' :
                    team.capacity >= 70 ? 'text-warning' : 'text-success'
                  )}>
                    {team.capacity}%
                  </span>
                </div>
                <div className="progress h-3">
                  <div
                    className={cn(
                      'progress-bar',
                      team.capacity >= 90 ? 'bg-danger' :
                      team.capacity >= 70 ? 'bg-warning' : 'bg-success'
                    )}
                    style={{ width: `${team.capacity}%` }}
                  />
                </div>
                <p className="text-xs text-muted-foreground mt-2">Target: {team.target}%</p>
              </div>
            ))}
          </div>
        </div>

        {/* Workflow Queues */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="card p-6">
            <h3 className="font-semibold flex items-center gap-2 mb-4">
              <Clock className="w-5 h-5 text-warning" />
              Approval Queue
            </h3>
            <div className="space-y-3">
              {invoices.filter(inv => inv.status === 'pending').slice(0, 5).map(inv => (
                <div key={inv.id} className="flex items-center justify-between text-sm p-2 rounded bg-muted/30">
                  <span>{inv.invoiceNumber}</span>
                  <span className="font-medium">{formatCurrency(inv.amount)}</span>
                </div>
              ))}
              <button className="w-full text-sm text-primary hover:underline">
                View all pending ({invoices.filter(inv => inv.status === 'pending').length})
              </button>
            </div>
          </div>

          <div className="card p-6">
            <h3 className="font-semibold flex items-center gap-2 mb-4">
              <FileText className="w-5 h-5 text-primary" />
              Verification Queue
            </h3>
            <div className="space-y-3">
              {invoices.filter(inv => inv.verificationStatus === 'pending').slice(0, 5).map(inv => (
                <div key={inv.id} className="flex items-center justify-between text-sm p-2 rounded bg-muted/30">
                  <span>{inv.invoiceNumber}</span>
                  <span className="badge badge-warning text-xs">Pending</span>
                </div>
              ))}
              <button className="w-full text-sm text-primary hover:underline">
                View all ({invoices.filter(inv => inv.verificationStatus === 'pending').length})
              </button>
            </div>
          </div>

          <div className="card p-6">
            <h3 className="font-semibold flex items-center gap-2 mb-4">
              <AlertCircle className="w-5 h-5 text-danger" />
              Exceptions
            </h3>
            <div className="space-y-3">
              {invoices.filter(inv => inv.status === 'disputed').slice(0, 5).map(inv => (
                <div key={inv.id} className="flex items-center justify-between text-sm p-2 rounded bg-danger/5">
                  <span>{inv.invoiceNumber}</span>
                  <span className="badge badge-danger text-xs">Disputed</span>
                </div>
              ))}
              <button className="w-full text-sm text-primary hover:underline">
                View all exceptions ({invoices.filter(inv => inv.status === 'disputed').length})
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
