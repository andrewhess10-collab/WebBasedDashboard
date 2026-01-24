import { useMemo, useState } from 'react'
import {
  TrendingUp,
  TrendingDown,
  Search,
  Filter,
  Download,
  ChevronDown,
  ChevronUp,
  Building2,
  DollarSign,
  Percent,
  Clock,
  AlertTriangle,
} from 'lucide-react'
import {
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
  BarChart,
  Bar,
} from 'recharts'
import { useDashboardStore } from '@/stores/dashboardStore'
import { formatCurrency, formatPercent, cn, getStatusBadgeClass, getRiskLabel, getRiskBgColor } from '@/lib/utils'

const COLORS = ['#3b82f6', '#10b981', '#f59e0b', '#ef4444', '#8b5cf6', '#ec4899', '#06b6d4', '#84cc16']

type SortField = 'legalName' | 'currentOutstanding' | 'concentrationPct' | 'riskRating' | 'dilutionRate' | 'dso'
type SortDirection = 'asc' | 'desc'

export function Portfolio() {
  const { clients, portfolioMetrics, riskMetrics } = useDashboardStore()
  const [searchQuery, setSearchQuery] = useState('')
  const [sortField, setSortField] = useState<SortField>('currentOutstanding')
  const [sortDirection, setSortDirection] = useState<SortDirection>('desc')
  const [statusFilter, setStatusFilter] = useState<string>('all')
  const [industryFilter, setIndustryFilter] = useState<string>('all')

  // Get unique industries
  const industries = useMemo(() => {
    const unique = [...new Set(clients.map((c) => c.industry))]
    return unique.sort()
  }, [clients])

  // Filter and sort clients
  const filteredClients = useMemo(() => {
    let result = [...clients]

    // Apply search filter
    if (searchQuery) {
      const query = searchQuery.toLowerCase()
      result = result.filter(
        (c) =>
          c.legalName.toLowerCase().includes(query) ||
          c.dba.toLowerCase().includes(query) ||
          c.industry.toLowerCase().includes(query)
      )
    }

    // Apply status filter
    if (statusFilter !== 'all') {
      result = result.filter((c) => c.status === statusFilter)
    }

    // Apply industry filter
    if (industryFilter !== 'all') {
      result = result.filter((c) => c.industry === industryFilter)
    }

    // Apply sorting
    result.sort((a, b) => {
      let aVal = a[sortField]
      let bVal = b[sortField]
      if (typeof aVal === 'string') aVal = aVal.toLowerCase() as unknown as typeof aVal
      if (typeof bVal === 'string') bVal = bVal.toLowerCase() as unknown as typeof bVal
      if (aVal < bVal) return sortDirection === 'asc' ? -1 : 1
      if (aVal > bVal) return sortDirection === 'asc' ? 1 : -1
      return 0
    })

    return result
  }, [clients, searchQuery, sortField, sortDirection, statusFilter, industryFilter])

  // Calculate portfolio metrics by industry
  const industryMetrics = useMemo(() => {
    const metrics: Record<string, { exposure: number; clients: number; avgRisk: number }> = {}
    clients.forEach((c) => {
      if (!metrics[c.industry]) {
        metrics[c.industry] = { exposure: 0, clients: 0, avgRisk: 0 }
      }
      metrics[c.industry].exposure += c.currentOutstanding
      metrics[c.industry].clients += 1
      metrics[c.industry].avgRisk += c.riskRating
    })
    Object.keys(metrics).forEach((k) => {
      metrics[k].avgRisk = Math.round(metrics[k].avgRisk / metrics[k].clients)
    })
    return Object.entries(metrics)
      .map(([industry, data]) => ({
        name: industry.split(' ')[0],
        fullName: industry,
        value: data.exposure,
        clients: data.clients,
        avgRisk: data.avgRisk,
      }))
      .sort((a, b) => b.value - a.value)
  }, [clients])

  // Handle sort
  const handleSort = (field: SortField) => {
    if (sortField === field) {
      setSortDirection(sortDirection === 'asc' ? 'desc' : 'asc')
    } else {
      setSortField(field)
      setSortDirection('desc')
    }
  }

  const SortHeader = ({ field, label }: { field: SortField; label: string }) => (
    <th
      className="px-4 py-3 text-left font-medium text-muted-foreground bg-muted/50 border-b cursor-pointer hover:bg-muted"
      onClick={() => handleSort(field)}
    >
      <div className="flex items-center gap-1">
        {label}
        {sortField === field && (
          sortDirection === 'asc' ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />
        )}
      </div>
    </th>
  )

  return (
    <div className="min-h-screen">
      {/* Header */}
      <div className="bg-white border-b border-border px-8 py-6">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold text-foreground">Portfolio Overview</h1>
            <p className="text-muted-foreground mt-1">
              Comprehensive view of your factoring portfolio
            </p>
          </div>
          <div className="flex items-center gap-3">
            <button className="btn btn-outline flex items-center gap-2">
              <Download className="w-4 h-4" />
              Export
            </button>
          </div>
        </div>
      </div>

      {/* Content */}
      <div className="p-8 space-y-8">
        {/* Summary Cards */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-6">
          <div className="card p-6">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-lg bg-primary/10 text-primary flex items-center justify-center">
                <Building2 className="w-5 h-5" />
              </div>
              <div>
                <p className="text-sm text-muted-foreground">Total Clients</p>
                <p className="text-2xl font-bold">{portfolioMetrics.totalClients}</p>
              </div>
            </div>
          </div>
          <div className="card p-6">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-lg bg-success/10 text-success flex items-center justify-center">
                <DollarSign className="w-5 h-5" />
              </div>
              <div>
                <p className="text-sm text-muted-foreground">Total Exposure</p>
                <p className="text-2xl font-bold">{formatCurrency(portfolioMetrics.advancesOutstanding)}</p>
              </div>
            </div>
          </div>
          <div className="card p-6">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-lg bg-warning/10 text-warning flex items-center justify-center">
                <Percent className="w-5 h-5" />
              </div>
              <div>
                <p className="text-sm text-muted-foreground">Avg Dilution</p>
                <p className="text-2xl font-bold">{formatPercent(portfolioMetrics.portfolioDilution)}</p>
              </div>
            </div>
          </div>
          <div className="card p-6">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-lg bg-accent/10 text-accent flex items-center justify-center">
                <Clock className="w-5 h-5" />
              </div>
              <div>
                <p className="text-sm text-muted-foreground">Weighted DSO</p>
                <p className="text-2xl font-bold">{portfolioMetrics.weightedDSO} days</p>
              </div>
            </div>
          </div>
          <div className="card p-6">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-lg bg-danger/10 text-danger flex items-center justify-center">
                <AlertTriangle className="w-5 h-5" />
              </div>
              <div>
                <p className="text-sm text-muted-foreground">Watchlist</p>
                <p className="text-2xl font-bold">{riskMetrics.watchlistClientCount}</p>
              </div>
            </div>
          </div>
        </div>

        {/* Charts Row */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Industry Distribution */}
          <div className="card p-6">
            <h2 className="text-lg font-semibold mb-6">Industry Distribution</h2>
            <div className="h-80">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={industryMetrics.slice(0, 8)}
                    cx="50%"
                    cy="50%"
                    outerRadius={100}
                    dataKey="value"
                    label={({ name, percent }) => `${name} ${(percent * 100).toFixed(0)}%`}
                    labelLine={false}
                  >
                    {industryMetrics.slice(0, 8).map((_, index) => (
                      <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                    ))}
                  </Pie>
                  <Tooltip formatter={(value: number) => formatCurrency(value)} />
                </PieChart>
              </ResponsiveContainer>
            </div>
          </div>

          {/* Top 10 Clients by Exposure */}
          <div className="card p-6">
            <h2 className="text-lg font-semibold mb-6">Top 10 Clients by Exposure</h2>
            <div className="h-80">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart
                  data={filteredClients.slice(0, 10).map((c) => ({
                    name: c.legalName.substring(0, 15),
                    value: c.currentOutstanding / 1000000,
                    risk: c.riskRating,
                  }))}
                  layout="vertical"
                >
                  <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" />
                  <XAxis type="number" tick={{ fontSize: 12 }} tickFormatter={(v) => `$${v}M`} />
                  <YAxis type="category" dataKey="name" tick={{ fontSize: 11 }} width={120} />
                  <Tooltip formatter={(value: number) => [`$${value.toFixed(2)}M`, 'Exposure']} />
                  <Bar dataKey="value" radius={[0, 4, 4, 0]}>
                    {filteredClients.slice(0, 10).map((c, index) => (
                      <Cell
                        key={`cell-${index}`}
                        fill={c.riskRating >= 70 ? '#10b981' : c.riskRating >= 50 ? '#f59e0b' : '#ef4444'}
                      />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>
        </div>

        {/* Client Table */}
        <div className="card">
          <div className="p-6 border-b border-border">
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-semibold">Client Portfolio</h2>
              <div className="flex items-center gap-3">
                {/* Search */}
                <div className="relative">
                  <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                  <input
                    type="text"
                    placeholder="Search clients..."
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    className="input pl-10 w-64"
                  />
                </div>
                {/* Status Filter */}
                <select
                  value={statusFilter}
                  onChange={(e) => setStatusFilter(e.target.value)}
                  className="input w-40"
                >
                  <option value="all">All Status</option>
                  <option value="active">Active</option>
                  <option value="watchlist">Watchlist</option>
                  <option value="inactive">Inactive</option>
                  <option value="suspended">Suspended</option>
                </select>
                {/* Industry Filter */}
                <select
                  value={industryFilter}
                  onChange={(e) => setIndustryFilter(e.target.value)}
                  className="input w-56"
                >
                  <option value="all">All Industries</option>
                  {industries.map((ind) => (
                    <option key={ind} value={ind}>{ind}</option>
                  ))}
                </select>
              </div>
            </div>
          </div>
          <div className="overflow-x-auto">
            <table className="data-table">
              <thead>
                <tr>
                  <SortHeader field="legalName" label="Client Name" />
                  <th className="px-4 py-3 text-left font-medium text-muted-foreground bg-muted/50 border-b">Industry</th>
                  <SortHeader field="currentOutstanding" label="Outstanding" />
                  <SortHeader field="concentrationPct" label="Concentration" />
                  <SortHeader field="riskRating" label="Risk Score" />
                  <SortHeader field="dilutionRate" label="Dilution" />
                  <SortHeader field="dso" label="DSO" />
                  <th className="px-4 py-3 text-left font-medium text-muted-foreground bg-muted/50 border-b">Status</th>
                  <th className="px-4 py-3 text-left font-medium text-muted-foreground bg-muted/50 border-b">Actions</th>
                </tr>
              </thead>
              <tbody>
                {filteredClients.map((client) => (
                  <tr key={client.id} className="hover:bg-muted/30">
                    <td className="px-4 py-3 border-b">
                      <div>
                        <p className="font-medium">{client.legalName}</p>
                        <p className="text-xs text-muted-foreground">{client.dba !== client.legalName ? client.dba : client.ein}</p>
                      </div>
                    </td>
                    <td className="px-4 py-3 border-b">
                      <span className="text-sm">{client.industry}</span>
                    </td>
                    <td className="px-4 py-3 border-b">
                      <div>
                        <p className="font-medium">{formatCurrency(client.currentOutstanding)}</p>
                        <p className="text-xs text-muted-foreground">
                          {formatPercent(client.currentUtilization)} of {formatCurrency(client.facilityLimit)}
                        </p>
                      </div>
                    </td>
                    <td className="px-4 py-3 border-b">
                      <div className="flex items-center gap-2">
                        <div className="w-16 h-2 bg-muted rounded-full overflow-hidden">
                          <div
                            className={cn(
                              'h-full',
                              client.concentrationPct > 15 ? 'bg-danger' :
                              client.concentrationPct > 10 ? 'bg-warning' : 'bg-success'
                            )}
                            style={{ width: `${Math.min(client.concentrationPct * 5, 100)}%` }}
                          />
                        </div>
                        <span className="text-sm">{formatPercent(client.concentrationPct)}</span>
                      </div>
                    </td>
                    <td className="px-4 py-3 border-b">
                      <div className="flex items-center gap-2">
                        <div className={cn('w-8 h-8 rounded-full flex items-center justify-center text-xs font-bold text-white', getRiskBgColor(client.riskRating))}>
                          {client.riskRating}
                        </div>
                        <span className="text-xs text-muted-foreground">{getRiskLabel(client.riskRating)}</span>
                      </div>
                    </td>
                    <td className="px-4 py-3 border-b">
                      <span className={cn(
                        'text-sm',
                        client.dilutionRate > 6 ? 'text-danger' :
                        client.dilutionRate > 4 ? 'text-warning' : 'text-foreground'
                      )}>
                        {formatPercent(client.dilutionRate)}
                      </span>
                    </td>
                    <td className="px-4 py-3 border-b">
                      <span className={cn(
                        'text-sm',
                        client.dso > 50 ? 'text-danger' :
                        client.dso > 40 ? 'text-warning' : 'text-foreground'
                      )}>
                        {client.dso} days
                      </span>
                    </td>
                    <td className="px-4 py-3 border-b">
                      <span className={cn('badge', getStatusBadgeClass(client.status))}>
                        {client.status}
                      </span>
                    </td>
                    <td className="px-4 py-3 border-b">
                      <button className="text-sm text-primary hover:underline">View Details</button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <div className="p-4 border-t border-border flex items-center justify-between">
            <p className="text-sm text-muted-foreground">
              Showing {filteredClients.length} of {clients.length} clients
            </p>
          </div>
        </div>
      </div>
    </div>
  )
}
