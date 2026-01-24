import { useMemo } from 'react'
import {
  TrendingUp,
  TrendingDown,
  DollarSign,
  AlertTriangle,
  AlertCircle,
  Info,
  CheckCircle,
  Clock,
  FileText,
  Users,
  Calendar,
  ArrowRight,
  RefreshCw,
} from 'lucide-react'
import {
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  BarChart,
  Bar,
  PieChart,
  Pie,
  Cell,
  LineChart,
  Line,
  Legend,
} from 'recharts'
import { useDashboardStore } from '@/stores/dashboardStore'
import { formatCurrency, formatPercent, formatDate, getRelativeTime, cn } from '@/lib/utils'

const COLORS = ['#3b82f6', '#10b981', '#f59e0b', '#ef4444', '#8b5cf6', '#ec4899', '#06b6d4', '#84cc16']

export function CommandCenter() {
  const {
    portfolioMetrics,
    riskMetrics,
    alerts,
    cashFlowForecast,
    clients,
    invoices,
    borrowingBase,
    transactions,
  } = useDashboardStore()

  // Calculate key metrics
  const metrics = useMemo(() => [
    {
      label: 'Total Portfolio Value',
      value: formatCurrency(portfolioMetrics.totalReceivables),
      change: 5.2,
      trend: 'up' as const,
      icon: DollarSign,
      color: 'primary',
    },
    {
      label: 'Net Fundable Amount',
      value: formatCurrency(portfolioMetrics.netFundableAmount),
      change: 3.8,
      trend: 'up' as const,
      icon: DollarSign,
      color: 'success',
    },
    {
      label: 'Advances Outstanding',
      value: formatCurrency(portfolioMetrics.advancesOutstanding),
      change: 2.1,
      trend: 'up' as const,
      icon: DollarSign,
      color: 'primary',
    },
    {
      label: 'Available Headroom',
      value: formatCurrency(portfolioMetrics.availableHeadroom),
      change: -1.5,
      trend: 'down' as const,
      icon: DollarSign,
      color: 'warning',
    },
    {
      label: 'Portfolio Yield',
      value: formatPercent(portfolioMetrics.portfolioYield),
      change: 0.3,
      trend: 'up' as const,
      icon: TrendingUp,
      color: 'success',
    },
    {
      label: 'Weighted DSO',
      value: `${portfolioMetrics.weightedDSO} days`,
      change: -2,
      trend: 'down' as const,
      icon: Clock,
      color: 'success',
    },
    {
      label: 'Portfolio Dilution',
      value: formatPercent(portfolioMetrics.portfolioDilution),
      change: 0.5,
      trend: 'up' as const,
      icon: TrendingDown,
      color: 'warning',
    },
    {
      label: 'Reserve Coverage',
      value: `${portfolioMetrics.reserveCoverageRatio.toFixed(2)}x`,
      change: 0.1,
      trend: 'up' as const,
      icon: CheckCircle,
      color: 'success',
    },
  ], [portfolioMetrics])

  // Delinquency data for chart
  const delinquencyData = useMemo(() => [
    { name: 'Current', value: 100 - portfolioMetrics.delinquencyRate30 - portfolioMetrics.delinquencyRate60 - portfolioMetrics.delinquencyRate90Plus, color: '#10b981' },
    { name: '30-60 Days', value: portfolioMetrics.delinquencyRate30, color: '#f59e0b' },
    { name: '61-90 Days', value: portfolioMetrics.delinquencyRate60, color: '#f97316' },
    { name: '90+ Days', value: portfolioMetrics.delinquencyRate90Plus, color: '#ef4444' },
  ], [portfolioMetrics])

  // Cash flow forecast for chart (next 30 days)
  const cashFlowData = useMemo(() =>
    cashFlowForecast.slice(0, 30).map((cf) => ({
      date: formatDate(cf.date, 'short'),
      collections: cf.expectedCollections / 1000000,
      advances: cf.scheduledAdvances / 1000000,
      net: cf.netCashFlow / 1000000,
      cumulative: cf.cumulativePosition / 1000000,
    })),
    [cashFlowForecast]
  )

  // Industry exposure for pie chart
  const industryData = useMemo(() =>
    riskMetrics.industryExposure.slice(0, 6).map((ie) => ({
      name: ie.industry.split(' ')[0],
      value: ie.pctOfPortfolio,
    })),
    [riskMetrics]
  )

  // Pending approvals
  const pendingApprovals = useMemo(() => {
    const pendingInvoices = invoices.filter((inv) => inv.status === 'pending')
    return pendingInvoices.slice(0, 5)
  }, [invoices])

  // Client reviews due
  const clientReviewsDue = useMemo(() => {
    const now = new Date()
    const thirtyDays = new Date(now.getTime() + 30 * 24 * 60 * 60 * 1000)
    return clients
      .filter((c) => new Date(c.nextReviewDate) <= thirtyDays)
      .sort((a, b) => new Date(a.nextReviewDate).getTime() - new Date(b.nextReviewDate).getTime())
      .slice(0, 5)
  }, [clients])

  // Alert counts by type
  const alertCounts = useMemo(() => ({
    critical: alerts.filter((a) => a.type === 'critical' && !a.isResolved).length,
    warning: alerts.filter((a) => a.type === 'warning' && !a.isResolved).length,
    info: alerts.filter((a) => a.type === 'info' && !a.isResolved).length,
  }), [alerts])

  // Unresolved alerts
  const unresolvedAlerts = useMemo(() =>
    alerts.filter((a) => !a.isResolved).slice(0, 10),
    [alerts]
  )

  return (
    <div className="min-h-screen">
      {/* Header */}
      <div className="bg-white border-b border-border px-8 py-6">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold text-foreground">Executive Command Center</h1>
            <p className="text-muted-foreground mt-1">
              Real-time portfolio intelligence and executive insights
            </p>
          </div>
          <div className="flex items-center gap-4">
            <span className="text-sm text-muted-foreground">
              Last updated: {getRelativeTime(new Date())}
            </span>
            <button className="btn btn-outline flex items-center gap-2">
              <RefreshCw className="w-4 h-4" />
              Refresh
            </button>
          </div>
        </div>
      </div>

      {/* Content */}
      <div className="p-8 space-y-8">
        {/* Alert Summary Bar */}
        {(alertCounts.critical > 0 || alertCounts.warning > 0) && (
          <div className="flex items-center gap-4">
            {alertCounts.critical > 0 && (
              <div className="flex items-center gap-2 px-4 py-2 bg-danger/10 border border-danger/30 rounded-lg text-danger">
                <AlertTriangle className="w-5 h-5" />
                <span className="font-semibold">{alertCounts.critical} Critical Alert{alertCounts.critical !== 1 ? 's' : ''}</span>
              </div>
            )}
            {alertCounts.warning > 0 && (
              <div className="flex items-center gap-2 px-4 py-2 bg-warning/10 border border-warning/30 rounded-lg text-warning">
                <AlertCircle className="w-5 h-5" />
                <span className="font-semibold">{alertCounts.warning} Warning{alertCounts.warning !== 1 ? 's' : ''}</span>
              </div>
            )}
            {alertCounts.info > 0 && (
              <div className="flex items-center gap-2 px-4 py-2 bg-primary/10 border border-primary/30 rounded-lg text-primary">
                <Info className="w-5 h-5" />
                <span className="font-semibold">{alertCounts.info} Info</span>
              </div>
            )}
          </div>
        )}

        {/* KPI Cards */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
          {metrics.map((metric) => (
            <div key={metric.label} className="card p-6">
              <div className="flex items-start justify-between">
                <div>
                  <p className="text-sm text-muted-foreground">{metric.label}</p>
                  <p className="text-2xl font-bold mt-1">{metric.value}</p>
                </div>
                <div className={cn(
                  'w-10 h-10 rounded-lg flex items-center justify-center',
                  metric.color === 'primary' && 'bg-primary/10 text-primary',
                  metric.color === 'success' && 'bg-success/10 text-success',
                  metric.color === 'warning' && 'bg-warning/10 text-warning',
                  metric.color === 'danger' && 'bg-danger/10 text-danger',
                )}>
                  <metric.icon className="w-5 h-5" />
                </div>
              </div>
              <div className={cn(
                'flex items-center gap-1 mt-3 text-sm',
                metric.trend === 'up' && metric.label.includes('Dilution') ? 'text-danger' :
                metric.trend === 'up' ? 'text-success' :
                metric.trend === 'down' && metric.label.includes('DSO') ? 'text-success' :
                'text-danger'
              )}>
                {metric.trend === 'up' ? (
                  <TrendingUp className="w-4 h-4" />
                ) : (
                  <TrendingDown className="w-4 h-4" />
                )}
                <span>{Math.abs(metric.change)}% vs last month</span>
              </div>
            </div>
          ))}
        </div>

        {/* Main Charts Row */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Cash Flow Forecast */}
          <div className="card p-6 lg:col-span-2">
            <div className="flex items-center justify-between mb-6">
              <h2 className="text-lg font-semibold">Cash Flow Forecast (30 Days)</h2>
              <div className="flex items-center gap-4 text-sm">
                <div className="flex items-center gap-2">
                  <div className="w-3 h-3 rounded-full bg-success" />
                  <span>Collections</span>
                </div>
                <div className="flex items-center gap-2">
                  <div className="w-3 h-3 rounded-full bg-primary" />
                  <span>Advances</span>
                </div>
                <div className="flex items-center gap-2">
                  <div className="w-3 h-3 rounded-full bg-accent" />
                  <span>Cumulative</span>
                </div>
              </div>
            </div>
            <div className="h-80">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={cashFlowData}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" />
                  <XAxis dataKey="date" tick={{ fontSize: 12 }} />
                  <YAxis tick={{ fontSize: 12 }} tickFormatter={(v) => `$${v}M`} />
                  <Tooltip
                    formatter={(value: number) => [`$${value.toFixed(2)}M`, '']}
                    contentStyle={{ backgroundColor: '#fff', border: '1px solid #e5e7eb', borderRadius: '8px' }}
                  />
                  <Area
                    type="monotone"
                    dataKey="collections"
                    stackId="1"
                    stroke="#10b981"
                    fill="#10b981"
                    fillOpacity={0.3}
                    name="Collections"
                  />
                  <Area
                    type="monotone"
                    dataKey="advances"
                    stackId="2"
                    stroke="#3b82f6"
                    fill="#3b82f6"
                    fillOpacity={0.3}
                    name="Advances"
                  />
                  <Line
                    type="monotone"
                    dataKey="cumulative"
                    stroke="#8b5cf6"
                    strokeWidth={2}
                    dot={false}
                    name="Cumulative"
                  />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </div>

          {/* Delinquency Breakdown */}
          <div className="card p-6">
            <h2 className="text-lg font-semibold mb-6">Delinquency Breakdown</h2>
            <div className="h-64">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={delinquencyData}
                    cx="50%"
                    cy="50%"
                    innerRadius={60}
                    outerRadius={80}
                    paddingAngle={2}
                    dataKey="value"
                  >
                    {delinquencyData.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={entry.color} />
                    ))}
                  </Pie>
                  <Tooltip formatter={(value: number) => [`${value.toFixed(1)}%`, '']} />
                </PieChart>
              </ResponsiveContainer>
            </div>
            <div className="space-y-2 mt-4">
              {delinquencyData.map((item) => (
                <div key={item.name} className="flex items-center justify-between text-sm">
                  <div className="flex items-center gap-2">
                    <div className="w-3 h-3 rounded-full" style={{ backgroundColor: item.color }} />
                    <span>{item.name}</span>
                  </div>
                  <span className="font-medium">{item.value.toFixed(1)}%</span>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Secondary Charts Row */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Industry Concentration */}
          <div className="card p-6">
            <h2 className="text-lg font-semibold mb-6">Industry Concentration</h2>
            <div className="h-64">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={industryData} layout="vertical">
                  <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" />
                  <XAxis type="number" tick={{ fontSize: 12 }} tickFormatter={(v) => `${v}%`} />
                  <YAxis type="category" dataKey="name" tick={{ fontSize: 12 }} width={100} />
                  <Tooltip formatter={(value: number) => [`${value.toFixed(1)}%`, 'Exposure']} />
                  <Bar dataKey="value" radius={[0, 4, 4, 0]}>
                    {industryData.map((_, index) => (
                      <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>

          {/* Concentration Risk Summary */}
          <div className="card p-6">
            <h2 className="text-lg font-semibold mb-6">Concentration Risk Summary</h2>
            <div className="space-y-4">
              <div>
                <div className="flex items-center justify-between mb-2">
                  <span className="text-sm text-muted-foreground">Top Client Concentration</span>
                  <span className={cn(
                    'text-sm font-medium',
                    riskMetrics.concentrationRisk.topClientPct > 15 ? 'text-danger' :
                    riskMetrics.concentrationRisk.topClientPct > 10 ? 'text-warning' : 'text-success'
                  )}>
                    {riskMetrics.concentrationRisk.topClientPct.toFixed(1)}%
                  </span>
                </div>
                <div className="progress">
                  <div
                    className={cn(
                      'progress-bar',
                      riskMetrics.concentrationRisk.topClientPct > 15 ? 'bg-danger' :
                      riskMetrics.concentrationRisk.topClientPct > 10 ? 'bg-warning' : 'bg-success'
                    )}
                    style={{ width: `${Math.min(riskMetrics.concentrationRisk.topClientPct, 100)}%` }}
                  />
                </div>
              </div>
              <div>
                <div className="flex items-center justify-between mb-2">
                  <span className="text-sm text-muted-foreground">Top 5 Clients</span>
                  <span className={cn(
                    'text-sm font-medium',
                    riskMetrics.concentrationRisk.top5ClientsPct > 50 ? 'text-danger' :
                    riskMetrics.concentrationRisk.top5ClientsPct > 40 ? 'text-warning' : 'text-success'
                  )}>
                    {riskMetrics.concentrationRisk.top5ClientsPct.toFixed(1)}%
                  </span>
                </div>
                <div className="progress">
                  <div
                    className={cn(
                      'progress-bar',
                      riskMetrics.concentrationRisk.top5ClientsPct > 50 ? 'bg-danger' :
                      riskMetrics.concentrationRisk.top5ClientsPct > 40 ? 'bg-warning' : 'bg-success'
                    )}
                    style={{ width: `${Math.min(riskMetrics.concentrationRisk.top5ClientsPct, 100)}%` }}
                  />
                </div>
              </div>
              <div>
                <div className="flex items-center justify-between mb-2">
                  <span className="text-sm text-muted-foreground">Top Debtor Concentration</span>
                  <span className={cn(
                    'text-sm font-medium',
                    riskMetrics.concentrationRisk.topDebtorPct > 10 ? 'text-danger' :
                    riskMetrics.concentrationRisk.topDebtorPct > 7 ? 'text-warning' : 'text-success'
                  )}>
                    {riskMetrics.concentrationRisk.topDebtorPct.toFixed(1)}%
                  </span>
                </div>
                <div className="progress">
                  <div
                    className={cn(
                      'progress-bar',
                      riskMetrics.concentrationRisk.topDebtorPct > 10 ? 'bg-danger' :
                      riskMetrics.concentrationRisk.topDebtorPct > 7 ? 'bg-warning' : 'bg-success'
                    )}
                    style={{ width: `${Math.min(riskMetrics.concentrationRisk.topDebtorPct * 5, 100)}%` }}
                  />
                </div>
              </div>
              <div>
                <div className="flex items-center justify-between mb-2">
                  <span className="text-sm text-muted-foreground">Top Industry Concentration</span>
                  <span className={cn(
                    'text-sm font-medium',
                    riskMetrics.concentrationRisk.topIndustryPct > 35 ? 'text-danger' :
                    riskMetrics.concentrationRisk.topIndustryPct > 25 ? 'text-warning' : 'text-success'
                  )}>
                    {riskMetrics.concentrationRisk.topIndustryPct.toFixed(1)}%
                  </span>
                </div>
                <div className="progress">
                  <div
                    className={cn(
                      'progress-bar',
                      riskMetrics.concentrationRisk.topIndustryPct > 35 ? 'bg-danger' :
                      riskMetrics.concentrationRisk.topIndustryPct > 25 ? 'bg-warning' : 'bg-success'
                    )}
                    style={{ width: `${Math.min(riskMetrics.concentrationRisk.topIndustryPct * 2, 100)}%` }}
                  />
                </div>
              </div>
              <div className="pt-4 border-t">
                <div className="flex items-center justify-between">
                  <span className="font-medium">Portfolio Risk Score</span>
                  <span className={cn(
                    'text-xl font-bold',
                    riskMetrics.portfolioRiskScore >= 70 ? 'text-success' :
                    riskMetrics.portfolioRiskScore >= 50 ? 'text-warning' : 'text-danger'
                  )}>
                    {riskMetrics.portfolioRiskScore}/100
                  </span>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Alerts and Quick Actions Row */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Real-Time Alerts */}
          <div className="card p-6 lg:col-span-2">
            <div className="flex items-center justify-between mb-6">
              <h2 className="text-lg font-semibold">Real-Time Alert Center</h2>
              <button className="text-sm text-primary hover:underline flex items-center gap-1">
                View All <ArrowRight className="w-4 h-4" />
              </button>
            </div>
            <div className="space-y-3 max-h-96 overflow-y-auto">
              {unresolvedAlerts.map((alert) => (
                <div
                  key={alert.id}
                  className={cn(
                    'flex items-start gap-4 p-4 rounded-lg border',
                    alert.type === 'critical' && 'bg-danger/5 border-danger/30',
                    alert.type === 'warning' && 'bg-warning/5 border-warning/30',
                    alert.type === 'info' && 'bg-primary/5 border-primary/30',
                  )}
                >
                  <div className={cn(
                    'w-8 h-8 rounded-full flex items-center justify-center flex-shrink-0',
                    alert.type === 'critical' && 'bg-danger/20 text-danger',
                    alert.type === 'warning' && 'bg-warning/20 text-warning',
                    alert.type === 'info' && 'bg-primary/20 text-primary',
                  )}>
                    {alert.type === 'critical' ? <AlertTriangle className="w-4 h-4" /> :
                     alert.type === 'warning' ? <AlertCircle className="w-4 h-4" /> :
                     <Info className="w-4 h-4" />}
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center justify-between">
                      <h3 className="font-medium text-sm">{alert.title}</h3>
                      <span className="text-xs text-muted-foreground">{getRelativeTime(alert.timestamp)}</span>
                    </div>
                    <p className="text-sm text-muted-foreground mt-1 line-clamp-2">{alert.message}</p>
                    <div className="flex items-center gap-2 mt-2">
                      <span className={cn(
                        'badge text-xs',
                        alert.type === 'critical' ? 'badge-danger' :
                        alert.type === 'warning' ? 'badge-warning' : 'badge-default'
                      )}>
                        {alert.category}
                      </span>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Quick Action Widgets */}
          <div className="space-y-6">
            {/* Pending Approvals */}
            <div className="card p-6">
              <div className="flex items-center justify-between mb-4">
                <h3 className="font-semibold flex items-center gap-2">
                  <FileText className="w-5 h-5 text-primary" />
                  Pending Approvals
                </h3>
                <span className="badge badge-warning">{pendingApprovals.length}</span>
              </div>
              <div className="space-y-3">
                {pendingApprovals.slice(0, 3).map((inv) => (
                  <div key={inv.id} className="flex items-center justify-between text-sm">
                    <span className="truncate">{inv.invoiceNumber}</span>
                    <span className="font-medium">{formatCurrency(inv.amount)}</span>
                  </div>
                ))}
                {pendingApprovals.length > 3 && (
                  <button className="text-sm text-primary hover:underline w-full text-left">
                    +{pendingApprovals.length - 3} more pending
                  </button>
                )}
              </div>
            </div>

            {/* Client Reviews Due */}
            <div className="card p-6">
              <div className="flex items-center justify-between mb-4">
                <h3 className="font-semibold flex items-center gap-2">
                  <Calendar className="w-5 h-5 text-warning" />
                  Reviews Due (30 Days)
                </h3>
                <span className="badge badge-warning">{clientReviewsDue.length}</span>
              </div>
              <div className="space-y-3">
                {clientReviewsDue.slice(0, 3).map((client) => (
                  <div key={client.id} className="flex items-center justify-between text-sm">
                    <span className="truncate">{client.legalName}</span>
                    <span className="text-muted-foreground">{formatDate(client.nextReviewDate, 'short')}</span>
                  </div>
                ))}
                {clientReviewsDue.length > 3 && (
                  <button className="text-sm text-primary hover:underline w-full text-left">
                    +{clientReviewsDue.length - 3} more reviews
                  </button>
                )}
              </div>
            </div>

            {/* Portfolio Summary */}
            <div className="card p-6">
              <h3 className="font-semibold flex items-center gap-2 mb-4">
                <Users className="w-5 h-5 text-success" />
                Portfolio Summary
              </h3>
              <div className="space-y-3">
                <div className="flex items-center justify-between text-sm">
                  <span className="text-muted-foreground">Active Clients</span>
                  <span className="font-medium">{portfolioMetrics.activeClients}</span>
                </div>
                <div className="flex items-center justify-between text-sm">
                  <span className="text-muted-foreground">Active Debtors</span>
                  <span className="font-medium">{portfolioMetrics.activeDebtors}</span>
                </div>
                <div className="flex items-center justify-between text-sm">
                  <span className="text-muted-foreground">Open Invoices</span>
                  <span className="font-medium">{portfolioMetrics.openInvoices.toLocaleString()}</span>
                </div>
                <div className="flex items-center justify-between text-sm">
                  <span className="text-muted-foreground">Watchlist Clients</span>
                  <span className="font-medium text-warning">{riskMetrics.watchlistClientCount}</span>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Borrowing Base Summary */}
        <div className="card p-6">
          <h2 className="text-lg font-semibold mb-6">Borrowing Base Summary</h2>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-6">
            <div>
              <p className="text-sm text-muted-foreground">Gross Receivables</p>
              <p className="text-xl font-bold mt-1">{formatCurrency(borrowingBase.grossReceivables)}</p>
            </div>
            <div>
              <p className="text-sm text-muted-foreground">Total Ineligibles</p>
              <p className="text-xl font-bold mt-1 text-danger">({formatCurrency(borrowingBase.ineligibles.total)})</p>
            </div>
            <div>
              <p className="text-sm text-muted-foreground">Net Eligible</p>
              <p className="text-xl font-bold mt-1">{formatCurrency(borrowingBase.netEligibleReceivables)}</p>
            </div>
            <div>
              <p className="text-sm text-muted-foreground">Current Advances</p>
              <p className="text-xl font-bold mt-1">{formatCurrency(borrowingBase.currentAdvances)}</p>
            </div>
            <div>
              <p className="text-sm text-muted-foreground">Available to Fund</p>
              <p className="text-xl font-bold mt-1 text-success">{formatCurrency(borrowingBase.availableToFund)}</p>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
