import { useMemo, useState } from 'react'
import {
  ShieldAlert,
  AlertTriangle,
  AlertCircle,
  TrendingUp,
  TrendingDown,
  Users,
  Building2,
  Map,
  Activity,
  Eye,
  CheckCircle,
  XCircle,
} from 'lucide-react'
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
  LineChart,
  Line,
  Legend,
  RadarChart,
  PolarGrid,
  PolarAngleAxis,
  PolarRadiusAxis,
  Radar,
  ScatterChart,
  Scatter,
  ZAxis,
} from 'recharts'
import { useDashboardStore } from '@/stores/dashboardStore'
import { formatCurrency, formatPercent, formatDate, getRelativeTime, cn, getRiskBgColor, getRiskLabel } from '@/lib/utils'

const COLORS = ['#10b981', '#3b82f6', '#f59e0b', '#ef4444', '#8b5cf6', '#ec4899']

export function RiskManagement() {
  const { riskMetrics, clients, debtors, alerts, portfolioMetrics } = useDashboardStore()
  const [activeTab, setActiveTab] = useState<'overview' | 'clients' | 'debtors' | 'fraud' | 'concentration'>('overview')

  // Risk distribution
  const riskDistribution = useMemo(() => {
    const distribution = { low: 0, moderate: 0, elevated: 0, high: 0 }
    clients.forEach(c => {
      if (c.riskRating >= 80) distribution.low++
      else if (c.riskRating >= 60) distribution.moderate++
      else if (c.riskRating >= 40) distribution.elevated++
      else distribution.high++
    })
    return [
      { name: 'Low Risk (80+)', value: distribution.low, color: '#10b981' },
      { name: 'Moderate (60-79)', value: distribution.moderate, color: '#3b82f6' },
      { name: 'Elevated (40-59)', value: distribution.elevated, color: '#f59e0b' },
      { name: 'High Risk (<40)', value: distribution.high, color: '#ef4444' },
    ]
  }, [clients])

  // Fraud alerts
  const fraudAlerts = useMemo(() =>
    alerts.filter(a => a.category === 'fraud' && !a.isResolved),
    [alerts]
  )

  // Concentration alerts
  const concentrationAlerts = useMemo(() =>
    alerts.filter(a => a.category === 'concentration' && !a.isResolved),
    [alerts]
  )

  // High risk clients
  const highRiskClients = useMemo(() =>
    clients.filter(c => c.riskRating < 50).sort((a, b) => a.riskRating - b.riskRating),
    [clients]
  )

  // Watchlist clients
  const watchlistClients = useMemo(() =>
    clients.filter(c => c.status === 'watchlist'),
    [clients]
  )

  // Risk radar data
  const radarData = useMemo(() => [
    { subject: 'Concentration', value: 100 - (riskMetrics.concentrationRisk.topClientPct * 4), fullMark: 100 },
    { subject: 'Dilution', value: Math.max(0, 100 - portfolioMetrics.portfolioDilution * 10), fullMark: 100 },
    { subject: 'Delinquency', value: Math.max(0, 100 - (portfolioMetrics.delinquencyRate30 + portfolioMetrics.delinquencyRate60 + portfolioMetrics.delinquencyRate90Plus) * 5), fullMark: 100 },
    { subject: 'DSO', value: Math.max(0, 100 - (portfolioMetrics.weightedDSO - 30) * 2), fullMark: 100 },
    { subject: 'Client Quality', value: riskMetrics.portfolioRiskScore, fullMark: 100 },
    { subject: 'Coverage', value: Math.min(100, portfolioMetrics.reserveCoverageRatio * 40), fullMark: 100 },
  ], [riskMetrics, portfolioMetrics])

  // Client risk scatter data
  const clientScatterData = useMemo(() =>
    clients.map(c => ({
      name: c.legalName,
      x: c.concentrationPct,
      y: c.riskRating,
      z: c.currentOutstanding / 1000000,
    })),
    [clients]
  )

  const tabs = [
    { id: 'overview', label: 'Risk Overview', icon: ShieldAlert },
    { id: 'clients', label: 'Client Risk', icon: Users },
    { id: 'debtors', label: 'Debtor Risk', icon: Building2 },
    { id: 'fraud', label: 'Fraud Detection', icon: AlertTriangle },
    { id: 'concentration', label: 'Concentration', icon: Activity },
  ]

  return (
    <div className="min-h-screen">
      {/* Header */}
      <div className="bg-white border-b border-border px-8 py-6">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold text-foreground">Risk Management & Fraud Detection</h1>
            <p className="text-muted-foreground mt-1">
              Comprehensive risk monitoring and early warning system
            </p>
          </div>
          <div className="flex items-center gap-4">
            {fraudAlerts.length > 0 && (
              <div className="flex items-center gap-2 px-4 py-2 bg-danger/10 border border-danger/30 rounded-lg text-danger">
                <AlertTriangle className="w-5 h-5" />
                <span className="font-semibold">{fraudAlerts.length} Fraud Alert{fraudAlerts.length !== 1 ? 's' : ''}</span>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Tabs */}
      <div className="bg-white border-b border-border px-8">
        <div className="flex gap-1">
          {tabs.map(tab => (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id as typeof activeTab)}
              className={cn(
                'flex items-center gap-2 px-4 py-3 text-sm font-medium border-b-2 transition-colors',
                activeTab === tab.id
                  ? 'border-primary text-primary'
                  : 'border-transparent text-muted-foreground hover:text-foreground'
              )}
            >
              <tab.icon className="w-4 h-4" />
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      <div className="p-8 space-y-8">
        {activeTab === 'overview' && (
          <>
            {/* Risk Score Cards */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
              <div className="card p-6">
                <div className="flex items-center justify-between">
                  <p className="text-sm text-muted-foreground">Portfolio Risk Score</p>
                  <ShieldAlert className={cn('w-5 h-5', getRiskBgColor(riskMetrics.portfolioRiskScore).replace('bg-', 'text-'))} />
                </div>
                <p className={cn('text-3xl font-bold mt-2', getRiskBgColor(riskMetrics.portfolioRiskScore).replace('bg-', 'text-'))}>
                  {riskMetrics.portfolioRiskScore}/100
                </p>
                <p className="text-xs text-muted-foreground mt-1">{getRiskLabel(riskMetrics.portfolioRiskScore)}</p>
              </div>
              <div className="card p-6">
                <div className="flex items-center justify-between">
                  <p className="text-sm text-muted-foreground">High Risk Clients</p>
                  <AlertTriangle className="w-5 h-5 text-danger" />
                </div>
                <p className="text-3xl font-bold mt-2 text-danger">{riskMetrics.highRiskClientCount}</p>
                <p className="text-xs text-muted-foreground mt-1">Require immediate attention</p>
              </div>
              <div className="card p-6">
                <div className="flex items-center justify-between">
                  <p className="text-sm text-muted-foreground">Watchlist Clients</p>
                  <Eye className="w-5 h-5 text-warning" />
                </div>
                <p className="text-3xl font-bold mt-2 text-warning">{riskMetrics.watchlistClientCount}</p>
                <p className="text-xs text-muted-foreground mt-1">Under enhanced monitoring</p>
              </div>
              <div className="card p-6">
                <div className="flex items-center justify-between">
                  <p className="text-sm text-muted-foreground">Active Fraud Alerts</p>
                  <AlertCircle className="w-5 h-5 text-danger" />
                </div>
                <p className="text-3xl font-bold mt-2 text-danger">{riskMetrics.fraudAlertsCount}</p>
                <p className="text-xs text-muted-foreground mt-1">Pending investigation</p>
              </div>
            </div>

            {/* Charts Row */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              {/* Risk Radar */}
              <div className="card p-6">
                <h2 className="text-lg font-semibold mb-6">Portfolio Risk Profile</h2>
                <div className="h-80">
                  <ResponsiveContainer width="100%" height="100%">
                    <RadarChart data={radarData}>
                      <PolarGrid stroke="#e5e7eb" />
                      <PolarAngleAxis dataKey="subject" tick={{ fontSize: 12 }} />
                      <PolarRadiusAxis angle={30} domain={[0, 100]} tick={{ fontSize: 10 }} />
                      <Radar name="Risk Score" dataKey="value" stroke="#3b82f6" fill="#3b82f6" fillOpacity={0.3} />
                    </RadarChart>
                  </ResponsiveContainer>
                </div>
              </div>

              {/* Risk Distribution */}
              <div className="card p-6">
                <h2 className="text-lg font-semibold mb-6">Client Risk Distribution</h2>
                <div className="h-64">
                  <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                      <Pie
                        data={riskDistribution}
                        cx="50%"
                        cy="50%"
                        innerRadius={60}
                        outerRadius={80}
                        paddingAngle={2}
                        dataKey="value"
                      >
                        {riskDistribution.map((entry, index) => (
                          <Cell key={`cell-${index}`} fill={entry.color} />
                        ))}
                      </Pie>
                      <Tooltip />
                    </PieChart>
                  </ResponsiveContainer>
                </div>
                <div className="space-y-2 mt-4">
                  {riskDistribution.map(item => (
                    <div key={item.name} className="flex items-center justify-between text-sm">
                      <div className="flex items-center gap-2">
                        <div className="w-3 h-3 rounded-full" style={{ backgroundColor: item.color }} />
                        <span>{item.name}</span>
                      </div>
                      <span className="font-medium">{item.value} clients</span>
                    </div>
                  ))}
                </div>
              </div>
            </div>

            {/* Early Warning Indicators */}
            <div className="card p-6">
              <h2 className="text-lg font-semibold mb-6">Early Warning Indicators</h2>
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                <div className={cn(
                  'p-4 rounded-lg border',
                  portfolioMetrics.portfolioDilution > 5 ? 'bg-danger/5 border-danger/30' :
                  portfolioMetrics.portfolioDilution > 3 ? 'bg-warning/5 border-warning/30' : 'bg-success/5 border-success/30'
                )}>
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-sm font-medium">Dilution Rate</span>
                    {portfolioMetrics.portfolioDilution > 5 ? <XCircle className="w-5 h-5 text-danger" /> :
                     portfolioMetrics.portfolioDilution > 3 ? <AlertCircle className="w-5 h-5 text-warning" /> :
                     <CheckCircle className="w-5 h-5 text-success" />}
                  </div>
                  <p className="text-2xl font-bold">{formatPercent(portfolioMetrics.portfolioDilution)}</p>
                  <p className="text-xs text-muted-foreground">Target: &lt;3%</p>
                </div>
                <div className={cn(
                  'p-4 rounded-lg border',
                  portfolioMetrics.weightedDSO > 50 ? 'bg-danger/5 border-danger/30' :
                  portfolioMetrics.weightedDSO > 42 ? 'bg-warning/5 border-warning/30' : 'bg-success/5 border-success/30'
                )}>
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-sm font-medium">Weighted DSO</span>
                    {portfolioMetrics.weightedDSO > 50 ? <XCircle className="w-5 h-5 text-danger" /> :
                     portfolioMetrics.weightedDSO > 42 ? <AlertCircle className="w-5 h-5 text-warning" /> :
                     <CheckCircle className="w-5 h-5 text-success" />}
                  </div>
                  <p className="text-2xl font-bold">{portfolioMetrics.weightedDSO} days</p>
                  <p className="text-xs text-muted-foreground">Target: &lt;42 days</p>
                </div>
                <div className={cn(
                  'p-4 rounded-lg border',
                  portfolioMetrics.delinquencyRate90Plus > 3 ? 'bg-danger/5 border-danger/30' :
                  portfolioMetrics.delinquencyRate90Plus > 1.5 ? 'bg-warning/5 border-warning/30' : 'bg-success/5 border-success/30'
                )}>
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-sm font-medium">90+ Day Delinquency</span>
                    {portfolioMetrics.delinquencyRate90Plus > 3 ? <XCircle className="w-5 h-5 text-danger" /> :
                     portfolioMetrics.delinquencyRate90Plus > 1.5 ? <AlertCircle className="w-5 h-5 text-warning" /> :
                     <CheckCircle className="w-5 h-5 text-success" />}
                  </div>
                  <p className="text-2xl font-bold">{formatPercent(portfolioMetrics.delinquencyRate90Plus)}</p>
                  <p className="text-xs text-muted-foreground">Target: &lt;1.5%</p>
                </div>
                <div className={cn(
                  'p-4 rounded-lg border',
                  riskMetrics.concentrationRisk.topClientPct > 15 ? 'bg-danger/5 border-danger/30' :
                  riskMetrics.concentrationRisk.topClientPct > 10 ? 'bg-warning/5 border-warning/30' : 'bg-success/5 border-success/30'
                )}>
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-sm font-medium">Top Client Concentration</span>
                    {riskMetrics.concentrationRisk.topClientPct > 15 ? <XCircle className="w-5 h-5 text-danger" /> :
                     riskMetrics.concentrationRisk.topClientPct > 10 ? <AlertCircle className="w-5 h-5 text-warning" /> :
                     <CheckCircle className="w-5 h-5 text-success" />}
                  </div>
                  <p className="text-2xl font-bold">{formatPercent(riskMetrics.concentrationRisk.topClientPct)}</p>
                  <p className="text-xs text-muted-foreground">Limit: 15%</p>
                </div>
                <div className={cn(
                  'p-4 rounded-lg border',
                  riskMetrics.concentrationRisk.topDebtorPct > 10 ? 'bg-danger/5 border-danger/30' :
                  riskMetrics.concentrationRisk.topDebtorPct > 7 ? 'bg-warning/5 border-warning/30' : 'bg-success/5 border-success/30'
                )}>
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-sm font-medium">Top Debtor Concentration</span>
                    {riskMetrics.concentrationRisk.topDebtorPct > 10 ? <XCircle className="w-5 h-5 text-danger" /> :
                     riskMetrics.concentrationRisk.topDebtorPct > 7 ? <AlertCircle className="w-5 h-5 text-warning" /> :
                     <CheckCircle className="w-5 h-5 text-success" />}
                  </div>
                  <p className="text-2xl font-bold">{formatPercent(riskMetrics.concentrationRisk.topDebtorPct)}</p>
                  <p className="text-xs text-muted-foreground">Limit: 10%</p>
                </div>
                <div className={cn(
                  'p-4 rounded-lg border',
                  portfolioMetrics.reserveCoverageRatio < 1.5 ? 'bg-danger/5 border-danger/30' :
                  portfolioMetrics.reserveCoverageRatio < 2 ? 'bg-warning/5 border-warning/30' : 'bg-success/5 border-success/30'
                )}>
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-sm font-medium">Reserve Coverage</span>
                    {portfolioMetrics.reserveCoverageRatio < 1.5 ? <XCircle className="w-5 h-5 text-danger" /> :
                     portfolioMetrics.reserveCoverageRatio < 2 ? <AlertCircle className="w-5 h-5 text-warning" /> :
                     <CheckCircle className="w-5 h-5 text-success" />}
                  </div>
                  <p className="text-2xl font-bold">{portfolioMetrics.reserveCoverageRatio.toFixed(2)}x</p>
                  <p className="text-xs text-muted-foreground">Target: &gt;2.0x</p>
                </div>
              </div>
            </div>
          </>
        )}

        {activeTab === 'clients' && (
          <>
            {/* High Risk Clients Table */}
            <div className="card">
              <div className="p-6 border-b border-border">
                <h2 className="text-lg font-semibold">High Risk & Watchlist Clients</h2>
              </div>
              <div className="overflow-x-auto">
                <table className="data-table">
                  <thead>
                    <tr>
                      <th className="px-4 py-3 text-left font-medium text-muted-foreground bg-muted/50 border-b">Client</th>
                      <th className="px-4 py-3 text-left font-medium text-muted-foreground bg-muted/50 border-b">Risk Score</th>
                      <th className="px-4 py-3 text-left font-medium text-muted-foreground bg-muted/50 border-b">Status</th>
                      <th className="px-4 py-3 text-left font-medium text-muted-foreground bg-muted/50 border-b">Exposure</th>
                      <th className="px-4 py-3 text-left font-medium text-muted-foreground bg-muted/50 border-b">Dilution</th>
                      <th className="px-4 py-3 text-left font-medium text-muted-foreground bg-muted/50 border-b">DSO</th>
                      <th className="px-4 py-3 text-left font-medium text-muted-foreground bg-muted/50 border-b">Risk Factors</th>
                    </tr>
                  </thead>
                  <tbody>
                    {[...highRiskClients, ...watchlistClients.filter(c => c.riskRating >= 50)]
                      .slice(0, 20)
                      .map(client => (
                        <tr key={client.id} className="hover:bg-muted/30">
                          <td className="px-4 py-3 border-b">
                            <div>
                              <p className="font-medium">{client.legalName}</p>
                              <p className="text-xs text-muted-foreground">{client.industry}</p>
                            </div>
                          </td>
                          <td className="px-4 py-3 border-b">
                            <div className="flex items-center gap-2">
                              <div className={cn('w-8 h-8 rounded-full flex items-center justify-center text-xs font-bold text-white', getRiskBgColor(client.riskRating))}>
                                {client.riskRating}
                              </div>
                            </div>
                          </td>
                          <td className="px-4 py-3 border-b">
                            <span className={cn(
                              'badge',
                              client.status === 'watchlist' ? 'badge-warning' :
                              client.status === 'active' ? 'badge-success' : 'badge-danger'
                            )}>
                              {client.status}
                            </span>
                          </td>
                          <td className="px-4 py-3 border-b font-medium">{formatCurrency(client.currentOutstanding)}</td>
                          <td className="px-4 py-3 border-b">
                            <span className={cn(
                              client.dilutionRate > 6 ? 'text-danger' :
                              client.dilutionRate > 4 ? 'text-warning' : ''
                            )}>
                              {formatPercent(client.dilutionRate)}
                            </span>
                          </td>
                          <td className="px-4 py-3 border-b">
                            <span className={cn(
                              client.dso > 50 ? 'text-danger' :
                              client.dso > 40 ? 'text-warning' : ''
                            )}>
                              {client.dso} days
                            </span>
                          </td>
                          <td className="px-4 py-3 border-b">
                            <div className="flex flex-wrap gap-1">
                              {client.riskRating < 50 && (
                                <span className="badge badge-danger text-xs">Low Risk Score</span>
                              )}
                              {client.dilutionRate > 5 && (
                                <span className="badge badge-warning text-xs">High Dilution</span>
                              )}
                              {client.dso > 45 && (
                                <span className="badge badge-warning text-xs">High DSO</span>
                              )}
                              {client.concentrationPct > 10 && (
                                <span className="badge badge-secondary text-xs">Concentration</span>
                              )}
                            </div>
                          </td>
                        </tr>
                      ))}
                  </tbody>
                </table>
              </div>
            </div>

            {/* Risk vs Concentration Scatter */}
            <div className="card p-6">
              <h2 className="text-lg font-semibold mb-6">Client Risk vs Concentration</h2>
              <div className="h-96">
                <ResponsiveContainer width="100%" height="100%">
                  <ScatterChart margin={{ top: 20, right: 20, bottom: 20, left: 20 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" />
                    <XAxis
                      type="number"
                      dataKey="x"
                      name="Concentration"
                      unit="%"
                      tick={{ fontSize: 12 }}
                      label={{ value: 'Concentration %', position: 'bottom', offset: 0 }}
                    />
                    <YAxis
                      type="number"
                      dataKey="y"
                      name="Risk Score"
                      tick={{ fontSize: 12 }}
                      domain={[0, 100]}
                      label={{ value: 'Risk Score', angle: -90, position: 'left' }}
                    />
                    <ZAxis type="number" dataKey="z" range={[50, 500]} name="Exposure ($M)" />
                    <Tooltip
                      cursor={{ strokeDasharray: '3 3' }}
                      formatter={(value: number, name: string) => {
                        if (name === 'Exposure ($M)') return [`$${value.toFixed(1)}M`, name]
                        if (name === 'Concentration') return [`${value.toFixed(1)}%`, name]
                        return [value, name]
                      }}
                    />
                    <Scatter
                      name="Clients"
                      data={clientScatterData}
                      fill="#3b82f6"
                      shape={(props: { cx?: number; cy?: number; fill?: string; payload?: { y: number } }) => {
                        const { cx = 0, cy = 0, payload } = props;
                        const riskScore = payload?.y ?? 50;
                        const color = riskScore >= 70 ? '#10b981' : riskScore >= 50 ? '#f59e0b' : '#ef4444';
                        return <circle cx={cx} cy={cy} r={6} fill={color} fillOpacity={0.7} stroke={color} strokeWidth={2} />;
                      }}
                    />
                  </ScatterChart>
                </ResponsiveContainer>
              </div>
              <p className="text-sm text-muted-foreground mt-4 text-center">
                Bubble size represents exposure amount. Colors: Green (low risk), Yellow (moderate), Red (high risk)
              </p>
            </div>
          </>
        )}

        {activeTab === 'fraud' && (
          <>
            {/* Fraud Alerts */}
            <div className="card">
              <div className="p-6 border-b border-border">
                <h2 className="text-lg font-semibold flex items-center gap-2">
                  <AlertTriangle className="w-5 h-5 text-danger" />
                  Active Fraud Alerts
                </h2>
              </div>
              <div className="divide-y">
                {fraudAlerts.length === 0 ? (
                  <div className="p-8 text-center text-muted-foreground">
                    <CheckCircle className="w-12 h-12 mx-auto mb-4 text-success" />
                    <p>No active fraud alerts at this time</p>
                  </div>
                ) : (
                  fraudAlerts.map(alert => (
                    <div key={alert.id} className="p-6 hover:bg-muted/30">
                      <div className="flex items-start gap-4">
                        <div className="w-10 h-10 rounded-full bg-danger/20 flex items-center justify-center flex-shrink-0">
                          <AlertTriangle className="w-5 h-5 text-danger" />
                        </div>
                        <div className="flex-1">
                          <div className="flex items-center justify-between">
                            <h3 className="font-semibold">{alert.title}</h3>
                            <span className="text-sm text-muted-foreground">{getRelativeTime(alert.timestamp)}</span>
                          </div>
                          <p className="text-sm text-muted-foreground mt-1">{alert.message}</p>
                          <div className="flex items-center gap-4 mt-4">
                            <button className="btn btn-sm btn-danger">Investigate</button>
                            <button className="btn btn-sm btn-outline">Mark as False Positive</button>
                            <button className="btn btn-sm btn-ghost">View Details</button>
                          </div>
                        </div>
                      </div>
                    </div>
                  ))
                )}
              </div>
            </div>

            {/* Fraud Detection Indicators */}
            <div className="card p-6">
              <h2 className="text-lg font-semibold mb-6">Fraud Detection Indicators</h2>
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                <div className="p-4 rounded-lg border bg-muted/30">
                  <h3 className="font-medium mb-2">Duplicate Invoice Detection</h3>
                  <p className="text-sm text-muted-foreground">AI-powered scanning for potential duplicate invoices across clients</p>
                  <div className="mt-4 flex items-center gap-2">
                    <CheckCircle className="w-4 h-4 text-success" />
                    <span className="text-sm text-success">Active - No duplicates detected</span>
                  </div>
                </div>
                <div className="p-4 rounded-lg border bg-muted/30">
                  <h3 className="font-medium mb-2">Payment Diversion Monitoring</h3>
                  <p className="text-sm text-muted-foreground">Tracking payments to ensure they hit designated lockbox accounts</p>
                  <div className="mt-4 flex items-center gap-2">
                    <CheckCircle className="w-4 h-4 text-success" />
                    <span className="text-sm text-success">Active - All payments tracked</span>
                  </div>
                </div>
                <div className="p-4 rounded-lg border bg-muted/30">
                  <h3 className="font-medium mb-2">Fictitious Debtor Detection</h3>
                  <p className="text-sm text-muted-foreground">Verification of debtor legitimacy through credit bureau data</p>
                  <div className="mt-4 flex items-center gap-2">
                    <CheckCircle className="w-4 h-4 text-success" />
                    <span className="text-sm text-success">Active - All debtors verified</span>
                  </div>
                </div>
                <div className="p-4 rounded-lg border bg-muted/30">
                  <h3 className="font-medium mb-2">Unusual Volume Alerts</h3>
                  <p className="text-sm text-muted-foreground">Flagging sudden spikes or drops in invoice volume</p>
                  <div className="mt-4 flex items-center gap-2">
                    <AlertCircle className="w-4 h-4 text-warning" />
                    <span className="text-sm text-warning">2 clients flagged for review</span>
                  </div>
                </div>
                <div className="p-4 rounded-lg border bg-muted/30">
                  <h3 className="font-medium mb-2">Invoice Pattern Analysis</h3>
                  <p className="text-sm text-muted-foreground">Detection of round numbers, sequential invoices, and other patterns</p>
                  <div className="mt-4 flex items-center gap-2">
                    <CheckCircle className="w-4 h-4 text-success" />
                    <span className="text-sm text-success">Active - No anomalies detected</span>
                  </div>
                </div>
                <div className="p-4 rounded-lg border bg-muted/30">
                  <h3 className="font-medium mb-2">Cross-Factor Duplicate Check</h3>
                  <p className="text-sm text-muted-foreground">Checking invoices against industry databases</p>
                  <div className="mt-4 flex items-center gap-2">
                    <CheckCircle className="w-4 h-4 text-success" />
                    <span className="text-sm text-success">Active - Integrated with IFA database</span>
                  </div>
                </div>
              </div>
            </div>
          </>
        )}

        {activeTab === 'concentration' && (
          <>
            {/* Concentration Summary */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              <div className="card p-6">
                <h3 className="font-semibold mb-4">Client Concentration</h3>
                <div className="space-y-4">
                  <div>
                    <div className="flex justify-between text-sm mb-1">
                      <span>Top Client</span>
                      <span className={cn(
                        'font-medium',
                        riskMetrics.concentrationRisk.topClientPct > 15 ? 'text-danger' : ''
                      )}>
                        {formatPercent(riskMetrics.concentrationRisk.topClientPct)}
                      </span>
                    </div>
                    <div className="progress h-2">
                      <div className="progress-bar bg-primary" style={{ width: `${Math.min(riskMetrics.concentrationRisk.topClientPct * 5, 100)}%` }} />
                    </div>
                    <p className="text-xs text-muted-foreground mt-1">Limit: 15%</p>
                  </div>
                  <div>
                    <div className="flex justify-between text-sm mb-1">
                      <span>Top 5 Clients</span>
                      <span className={cn(
                        'font-medium',
                        riskMetrics.concentrationRisk.top5ClientsPct > 50 ? 'text-danger' : ''
                      )}>
                        {formatPercent(riskMetrics.concentrationRisk.top5ClientsPct)}
                      </span>
                    </div>
                    <div className="progress h-2">
                      <div className="progress-bar bg-primary" style={{ width: `${riskMetrics.concentrationRisk.top5ClientsPct}%` }} />
                    </div>
                    <p className="text-xs text-muted-foreground mt-1">Limit: 50%</p>
                  </div>
                  <div>
                    <div className="flex justify-between text-sm mb-1">
                      <span>Top 10 Clients</span>
                      <span className="font-medium">{formatPercent(riskMetrics.concentrationRisk.top10ClientsPct)}</span>
                    </div>
                    <div className="progress h-2">
                      <div className="progress-bar bg-primary" style={{ width: `${riskMetrics.concentrationRisk.top10ClientsPct}%` }} />
                    </div>
                  </div>
                </div>
              </div>
              <div className="card p-6">
                <h3 className="font-semibold mb-4">Debtor Concentration</h3>
                <div className="space-y-4">
                  <div>
                    <div className="flex justify-between text-sm mb-1">
                      <span>Top Debtor</span>
                      <span className={cn(
                        'font-medium',
                        riskMetrics.concentrationRisk.topDebtorPct > 10 ? 'text-danger' : ''
                      )}>
                        {formatPercent(riskMetrics.concentrationRisk.topDebtorPct)}
                      </span>
                    </div>
                    <div className="progress h-2">
                      <div className="progress-bar bg-success" style={{ width: `${riskMetrics.concentrationRisk.topDebtorPct * 5}%` }} />
                    </div>
                    <p className="text-xs text-muted-foreground mt-1">Limit: 10%</p>
                  </div>
                  <div>
                    <div className="flex justify-between text-sm mb-1">
                      <span>Top 5 Debtors</span>
                      <span className="font-medium">{formatPercent(riskMetrics.concentrationRisk.top5DebtorsPct)}</span>
                    </div>
                    <div className="progress h-2">
                      <div className="progress-bar bg-success" style={{ width: `${riskMetrics.concentrationRisk.top5DebtorsPct}%` }} />
                    </div>
                  </div>
                  <div>
                    <div className="flex justify-between text-sm mb-1">
                      <span>Top 10 Debtors</span>
                      <span className="font-medium">{formatPercent(riskMetrics.concentrationRisk.top10DebtorsPct)}</span>
                    </div>
                    <div className="progress h-2">
                      <div className="progress-bar bg-success" style={{ width: `${riskMetrics.concentrationRisk.top10DebtorsPct}%` }} />
                    </div>
                  </div>
                </div>
              </div>
              <div className="card p-6">
                <h3 className="font-semibold mb-4">Industry Concentration</h3>
                <div className="space-y-4">
                  <div>
                    <div className="flex justify-between text-sm mb-1">
                      <span>Top Industry</span>
                      <span className={cn(
                        'font-medium',
                        riskMetrics.concentrationRisk.topIndustryPct > 35 ? 'text-danger' : ''
                      )}>
                        {formatPercent(riskMetrics.concentrationRisk.topIndustryPct)}
                      </span>
                    </div>
                    <div className="progress h-2">
                      <div className="progress-bar bg-warning" style={{ width: `${riskMetrics.concentrationRisk.topIndustryPct * 2}%` }} />
                    </div>
                    <p className="text-xs text-muted-foreground mt-1">Limit: 35%</p>
                  </div>
                </div>
              </div>
            </div>

            {/* Industry Breakdown */}
            <div className="card p-6">
              <h2 className="text-lg font-semibold mb-6">Industry Exposure Breakdown</h2>
              <div className="h-80">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={riskMetrics.industryExposure.slice(0, 8)} layout="vertical">
                    <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" />
                    <XAxis type="number" tick={{ fontSize: 12 }} tickFormatter={(v) => `${v.toFixed(0)}%`} />
                    <YAxis type="category" dataKey="industry" tick={{ fontSize: 11 }} width={200} />
                    <Tooltip formatter={(value: number) => [`${value.toFixed(1)}%`, 'Exposure']} />
                    <Bar dataKey="pctOfPortfolio" radius={[0, 4, 4, 0]}>
                      {riskMetrics.industryExposure.slice(0, 8).map((entry, index) => (
                        <Cell
                          key={`cell-${index}`}
                          fill={entry.pctOfPortfolio > 30 ? '#ef4444' : entry.pctOfPortfolio > 20 ? '#f59e0b' : '#3b82f6'}
                        />
                      ))}
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>
          </>
        )}

        {activeTab === 'debtors' && (
          <div className="card p-6">
            <h2 className="text-lg font-semibold mb-6">Top Debtors by Risk</h2>
            <div className="overflow-x-auto">
              <table className="data-table">
                <thead>
                  <tr>
                    <th className="px-4 py-3 text-left font-medium text-muted-foreground bg-muted/50 border-b">Debtor</th>
                    <th className="px-4 py-3 text-left font-medium text-muted-foreground bg-muted/50 border-b">Risk Score</th>
                    <th className="px-4 py-3 text-left font-medium text-muted-foreground bg-muted/50 border-b">Exposure</th>
                    <th className="px-4 py-3 text-left font-medium text-muted-foreground bg-muted/50 border-b">Avg Days to Pay</th>
                    <th className="px-4 py-3 text-left font-medium text-muted-foreground bg-muted/50 border-b">Disputes</th>
                    <th className="px-4 py-3 text-left font-medium text-muted-foreground bg-muted/50 border-b">Status</th>
                  </tr>
                </thead>
                <tbody>
                  {debtors
                    .sort((a, b) => a.riskScore - b.riskScore)
                    .slice(0, 20)
                    .map(debtor => (
                      <tr key={debtor.id} className="hover:bg-muted/30">
                        <td className="px-4 py-3 border-b">
                          <div>
                            <p className="font-medium">{debtor.companyName}</p>
                            <p className="text-xs text-muted-foreground">{debtor.industry}</p>
                          </div>
                        </td>
                        <td className="px-4 py-3 border-b">
                          <div className="flex items-center gap-2">
                            <div className={cn('w-8 h-8 rounded-full flex items-center justify-center text-xs font-bold text-white', getRiskBgColor(debtor.riskScore))}>
                              {debtor.riskScore}
                            </div>
                          </div>
                        </td>
                        <td className="px-4 py-3 border-b font-medium">{formatCurrency(debtor.currentExposure)}</td>
                        <td className="px-4 py-3 border-b">
                          <span className={cn(
                            debtor.avgDaysToPay > debtor.paymentTerms + 15 ? 'text-danger' :
                            debtor.avgDaysToPay > debtor.paymentTerms ? 'text-warning' : ''
                          )}>
                            {debtor.avgDaysToPay} days (terms: {debtor.paymentTerms})
                          </span>
                        </td>
                        <td className="px-4 py-3 border-b">
                          <span className={cn(
                            debtor.disputeCount > 5 ? 'text-danger' :
                            debtor.disputeCount > 2 ? 'text-warning' : ''
                          )}>
                            {debtor.disputeCount}
                          </span>
                        </td>
                        <td className="px-4 py-3 border-b">
                          <span className={cn(
                            'badge',
                            debtor.status === 'approved' ? 'badge-success' :
                            debtor.status === 'watchlist' ? 'badge-warning' : 'badge-danger'
                          )}>
                            {debtor.status}
                          </span>
                        </td>
                      </tr>
                    ))}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </div>
    </div>
  )
}
