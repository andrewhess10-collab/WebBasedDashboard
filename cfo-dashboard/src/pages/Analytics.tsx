import { useMemo, useState } from 'react'
import {
  BarChart3,
  TrendingUp,
  Download,
  Filter,
  Calendar,
  PieChart as PieChartIcon,
  LineChart as LineChartIcon,
  Table,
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
  ScatterChart,
  Scatter,
  ZAxis,
} from 'recharts'
import { useDashboardStore } from '@/stores/dashboardStore'
import { formatCurrency, formatPercent, cn } from '@/lib/utils'

const COLORS = ['#3b82f6', '#10b981', '#f59e0b', '#ef4444', '#8b5cf6', '#ec4899', '#06b6d4', '#84cc16']

export function Analytics() {
  const { clients, debtors, invoices, portfolioMetrics, riskMetrics } = useDashboardStore()
  const [dateRange, setDateRange] = useState('12m')
  const [chartType, setChartType] = useState<'area' | 'bar' | 'line'>('area')

  // Portfolio growth trend (simulated)
  const portfolioGrowth = useMemo(() => {
    const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']
    let baseValue = 80000000
    return months.map(month => {
      const growth = Math.random() * 0.08 - 0.02
      baseValue *= (1 + growth)
      return {
        month,
        portfolio: baseValue / 1000000,
        advances: baseValue * 0.85 / 1000000,
        available: baseValue * 0.15 / 1000000,
      }
    })
  }, [])

  // Client acquisition trend
  const clientTrend = useMemo(() => {
    const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']
    return months.map((month, i) => ({
      month,
      acquired: Math.floor(Math.random() * 5 + 1),
      churned: Math.floor(Math.random() * 2),
      net: Math.floor(Math.random() * 4),
    }))
  }, [])

  // Yield trend
  const yieldTrend = useMemo(() => {
    const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']
    return months.map(month => ({
      month,
      yield: 18 + Math.random() * 8,
      dilution: 2 + Math.random() * 4,
      delinquency: 1 + Math.random() * 3,
    }))
  }, [])

  // Risk distribution for scatter
  const riskScatter = useMemo(() =>
    clients.map(c => ({
      name: c.legalName,
      x: c.dilutionRate,
      y: c.dso,
      z: c.currentOutstanding / 1000000,
      risk: c.riskRating,
    })),
    [clients]
  )

  // Industry performance
  const industryPerformance = useMemo(() =>
    riskMetrics.industryExposure.slice(0, 6).map(ind => ({
      industry: ind.industry.split(' ')[0],
      exposure: ind.pctOfPortfolio,
      risk: ind.avgRiskScore,
      clients: ind.clientCount,
    })),
    [riskMetrics]
  )

  // Geographic distribution
  const geoDistribution = useMemo(() =>
    riskMetrics.geographicExposure.slice(0, 8).map(geo => ({
      state: geo.state,
      value: geo.pctOfPortfolio,
    })),
    [riskMetrics]
  )

  return (
    <div className="min-h-screen">
      {/* Header */}
      <div className="bg-white border-b border-border px-8 py-6">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold text-foreground">Analytics & Business Intelligence</h1>
            <p className="text-muted-foreground mt-1">
              Advanced portfolio analytics, trends, and predictive insights
            </p>
          </div>
          <div className="flex items-center gap-3">
            <select
              value={dateRange}
              onChange={(e) => setDateRange(e.target.value)}
              className="input w-32"
            >
              <option value="3m">3 Months</option>
              <option value="6m">6 Months</option>
              <option value="12m">12 Months</option>
              <option value="ytd">YTD</option>
            </select>
            <button className="btn btn-outline flex items-center gap-2">
              <Download className="w-4 h-4" />
              Export
            </button>
          </div>
        </div>
      </div>

      <div className="p-8 space-y-8">
        {/* Summary Metrics */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
          <div className="card p-6">
            <p className="text-sm text-muted-foreground">Portfolio Growth</p>
            <p className="text-2xl font-bold mt-1 text-success">+12.4%</p>
            <p className="text-sm text-muted-foreground mt-1">YoY growth</p>
          </div>
          <div className="card p-6">
            <p className="text-sm text-muted-foreground">Avg Client Tenure</p>
            <p className="text-2xl font-bold mt-1">
              {Math.round(clients.reduce((sum, c) => sum + c.tenure, 0) / clients.length / 12)} years
            </p>
            <p className="text-sm text-muted-foreground mt-1">across {clients.length} clients</p>
          </div>
          <div className="card p-6">
            <p className="text-sm text-muted-foreground">Avg Yield</p>
            <p className="text-2xl font-bold mt-1">{formatPercent(portfolioMetrics.portfolioYield)}</p>
            <p className="text-sm text-success mt-1">+0.8% vs prior year</p>
          </div>
          <div className="card p-6">
            <p className="text-sm text-muted-foreground">Collection Efficiency</p>
            <p className="text-2xl font-bold mt-1">94.2%</p>
            <p className="text-sm text-muted-foreground mt-1">of expected collections</p>
          </div>
        </div>

        {/* Portfolio Growth Chart */}
        <div className="card p-6">
          <div className="flex items-center justify-between mb-6">
            <h2 className="text-lg font-semibold">Portfolio Growth Trend</h2>
            <div className="flex items-center gap-2">
              <button
                onClick={() => setChartType('area')}
                className={cn('p-2 rounded', chartType === 'area' ? 'bg-primary text-white' : 'hover:bg-muted')}
              >
                <BarChart3 className="w-4 h-4" />
              </button>
              <button
                onClick={() => setChartType('line')}
                className={cn('p-2 rounded', chartType === 'line' ? 'bg-primary text-white' : 'hover:bg-muted')}
              >
                <LineChartIcon className="w-4 h-4" />
              </button>
              <button
                onClick={() => setChartType('bar')}
                className={cn('p-2 rounded', chartType === 'bar' ? 'bg-primary text-white' : 'hover:bg-muted')}
              >
                <Table className="w-4 h-4" />
              </button>
            </div>
          </div>
          <div className="h-80">
            <ResponsiveContainer width="100%" height="100%">
              {chartType === 'area' ? (
                <AreaChart data={portfolioGrowth}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" />
                  <XAxis dataKey="month" tick={{ fontSize: 12 }} />
                  <YAxis tick={{ fontSize: 12 }} tickFormatter={(v) => `$${v}M`} />
                  <Tooltip formatter={(value: number) => [`$${value.toFixed(1)}M`, '']} />
                  <Legend />
                  <Area type="monotone" dataKey="portfolio" stackId="1" stroke="#3b82f6" fill="#3b82f6" fillOpacity={0.3} name="Total Portfolio" />
                  <Area type="monotone" dataKey="advances" stackId="2" stroke="#10b981" fill="#10b981" fillOpacity={0.3} name="Advances" />
                </AreaChart>
              ) : chartType === 'line' ? (
                <LineChart data={portfolioGrowth}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" />
                  <XAxis dataKey="month" tick={{ fontSize: 12 }} />
                  <YAxis tick={{ fontSize: 12 }} tickFormatter={(v) => `$${v}M`} />
                  <Tooltip formatter={(value: number) => [`$${value.toFixed(1)}M`, '']} />
                  <Legend />
                  <Line type="monotone" dataKey="portfolio" stroke="#3b82f6" strokeWidth={2} name="Total Portfolio" />
                  <Line type="monotone" dataKey="advances" stroke="#10b981" strokeWidth={2} name="Advances" />
                  <Line type="monotone" dataKey="available" stroke="#f59e0b" strokeWidth={2} name="Available" />
                </LineChart>
              ) : (
                <BarChart data={portfolioGrowth}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" />
                  <XAxis dataKey="month" tick={{ fontSize: 12 }} />
                  <YAxis tick={{ fontSize: 12 }} tickFormatter={(v) => `$${v}M`} />
                  <Tooltip formatter={(value: number) => [`$${value.toFixed(1)}M`, '']} />
                  <Legend />
                  <Bar dataKey="advances" fill="#3b82f6" radius={[4, 4, 0, 0]} name="Advances" />
                  <Bar dataKey="available" fill="#10b981" radius={[4, 4, 0, 0]} name="Available" />
                </BarChart>
              )}
            </ResponsiveContainer>
          </div>
        </div>

        {/* Secondary Charts */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Yield & Risk Trends */}
          <div className="card p-6">
            <h2 className="text-lg font-semibold mb-6">Yield, Dilution & Delinquency Trends</h2>
            <div className="h-64">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={yieldTrend}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" />
                  <XAxis dataKey="month" tick={{ fontSize: 12 }} />
                  <YAxis tick={{ fontSize: 12 }} tickFormatter={(v) => `${v}%`} />
                  <Tooltip formatter={(value: number) => [`${value.toFixed(1)}%`, '']} />
                  <Legend />
                  <Line type="monotone" dataKey="yield" stroke="#10b981" strokeWidth={2} name="Yield" />
                  <Line type="monotone" dataKey="dilution" stroke="#f59e0b" strokeWidth={2} name="Dilution" />
                  <Line type="monotone" dataKey="delinquency" stroke="#ef4444" strokeWidth={2} name="Delinquency" />
                </LineChart>
              </ResponsiveContainer>
            </div>
          </div>

          {/* Client Acquisition */}
          <div className="card p-6">
            <h2 className="text-lg font-semibold mb-6">Client Acquisition & Churn</h2>
            <div className="h-64">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={clientTrend}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" />
                  <XAxis dataKey="month" tick={{ fontSize: 12 }} />
                  <YAxis tick={{ fontSize: 12 }} />
                  <Tooltip />
                  <Legend />
                  <Bar dataKey="acquired" fill="#10b981" radius={[4, 4, 0, 0]} name="Acquired" />
                  <Bar dataKey="churned" fill="#ef4444" radius={[4, 4, 0, 0]} name="Churned" />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>
        </div>

        {/* Industry & Geographic Analysis */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Industry Performance */}
          <div className="card p-6">
            <h2 className="text-lg font-semibold mb-6">Industry Performance Analysis</h2>
            <div className="h-64">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={industryPerformance} layout="vertical">
                  <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" />
                  <XAxis type="number" tick={{ fontSize: 12 }} tickFormatter={(v) => `${v}%`} />
                  <YAxis type="category" dataKey="industry" tick={{ fontSize: 11 }} width={100} />
                  <Tooltip formatter={(value: number) => [`${value.toFixed(1)}%`, '']} />
                  <Bar dataKey="exposure" fill="#3b82f6" radius={[0, 4, 4, 0]} name="Exposure %" />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>

          {/* Geographic Distribution */}
          <div className="card p-6">
            <h2 className="text-lg font-semibold mb-6">Geographic Distribution</h2>
            <div className="h-64">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={geoDistribution}
                    cx="50%"
                    cy="50%"
                    outerRadius={80}
                    dataKey="value"
                    label={({ payload, percent }: { payload?: { state?: string }, percent?: number }) => `${payload?.state || ''} ${((percent || 0) * 100).toFixed(0)}%`}
                    labelLine={false}
                  >
                    {geoDistribution.map((_, index) => (
                      <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                    ))}
                  </Pie>
                  <Tooltip formatter={(value: number) => [`${value.toFixed(1)}%`, 'Exposure']} />
                </PieChart>
              </ResponsiveContainer>
            </div>
          </div>
        </div>

        {/* Risk Analysis Scatter */}
        <div className="card p-6">
          <h2 className="text-lg font-semibold mb-6">Client Risk Analysis (Dilution vs DSO)</h2>
          <div className="h-80">
            <ResponsiveContainer width="100%" height="100%">
              <ScatterChart margin={{ top: 20, right: 20, bottom: 20, left: 20 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" />
                <XAxis
                  type="number"
                  dataKey="x"
                  name="Dilution"
                  unit="%"
                  tick={{ fontSize: 12 }}
                  label={{ value: 'Dilution Rate %', position: 'bottom', offset: 0 }}
                />
                <YAxis
                  type="number"
                  dataKey="y"
                  name="DSO"
                  unit=" days"
                  tick={{ fontSize: 12 }}
                  label={{ value: 'DSO (days)', angle: -90, position: 'left' }}
                />
                <ZAxis type="number" dataKey="z" range={[50, 400]} name="Exposure" />
                <Tooltip
                  formatter={(value: number, name: string) => {
                    if (name === 'Exposure') return [`$${value.toFixed(1)}M`, name]
                    if (name === 'Dilution') return [`${value.toFixed(1)}%`, name]
                    if (name === 'DSO') return [`${value} days`, name]
                    return [value, name]
                  }}
                />
                <Scatter
                  name="Clients"
                  data={riskScatter}
                  fill="#3b82f6"
                  shape={(props: { cx?: number; cy?: number; fill?: string; payload?: { risk: number } }) => {
                    const { cx = 0, cy = 0, payload } = props;
                    const riskScore = payload?.risk ?? 50;
                    const color = riskScore >= 70 ? '#10b981' : riskScore >= 50 ? '#f59e0b' : '#ef4444';
                    return <circle cx={cx} cy={cy} r={6} fill={color} fillOpacity={0.7} />;
                  }}
                />
              </ScatterChart>
            </ResponsiveContainer>
          </div>
          <p className="text-sm text-muted-foreground mt-4 text-center">
            Bubble size represents exposure. Colors: Green (low risk), Yellow (moderate), Red (high risk)
          </p>
        </div>
      </div>
    </div>
  )
}
