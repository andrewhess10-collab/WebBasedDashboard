import { useMemo, useState } from 'react'
import {
  Search,
  Download,
  Building2,
  ChevronDown,
  ChevronUp,
  TrendingUp,
  AlertCircle,
} from 'lucide-react'
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
} from 'recharts'
import { useDashboardStore } from '@/stores/dashboardStore'
import { formatCurrency, formatPercent, cn, getRiskBgColor, getRiskLabel } from '@/lib/utils'
import type { Debtor } from '@/types'

type SortField = 'companyName' | 'currentExposure' | 'riskScore' | 'avgDaysToPay' | 'paymentScore'

export function Debtors() {
  const { debtors, clients, invoices } = useDashboardStore()
  const [searchQuery, setSearchQuery] = useState('')
  const [sortField, setSortField] = useState<SortField>('currentExposure')
  const [sortDirection, setSortDirection] = useState<'asc' | 'desc'>('desc')
  const [statusFilter, setStatusFilter] = useState<string>('all')
  const [selectedDebtor, setSelectedDebtor] = useState<Debtor | null>(null)

  // Filter and sort debtors
  const filteredDebtors = useMemo(() => {
    let result = [...debtors]

    if (searchQuery) {
      const query = searchQuery.toLowerCase()
      result = result.filter(d =>
        d.companyName.toLowerCase().includes(query) ||
        d.industry.toLowerCase().includes(query)
      )
    }

    if (statusFilter !== 'all') {
      result = result.filter(d => d.status === statusFilter)
    }

    result.sort((a, b) => {
      const aVal = a[sortField]
      const bVal = b[sortField]
      if (typeof aVal === 'number' && typeof bVal === 'number') {
        return sortDirection === 'asc' ? aVal - bVal : bVal - aVal
      }
      if (typeof aVal === 'string' && typeof bVal === 'string') {
        return sortDirection === 'asc' ? aVal.localeCompare(bVal) : bVal.localeCompare(aVal)
      }
      return 0
    })

    return result
  }, [debtors, searchQuery, sortField, sortDirection, statusFilter])

  // Top debtors for chart
  const topDebtorsData = useMemo(() =>
    filteredDebtors.slice(0, 10).map(d => ({
      name: d.companyName.substring(0, 15),
      exposure: d.currentExposure / 1000000,
      risk: d.riskScore,
    })),
    [filteredDebtors]
  )

  const handleSort = (field: SortField) => {
    if (sortField === field) {
      setSortDirection(sortDirection === 'asc' ? 'desc' : 'asc')
    } else {
      setSortField(field)
      setSortDirection('desc')
    }
  }

  const getDebtorClients = (debtor: Debtor) => {
    return clients.filter(c => debtor.clientIds.includes(c.id))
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
            <h1 className="text-2xl font-bold text-foreground">Debtor Management</h1>
            <p className="text-muted-foreground mt-1">
              Track and manage account debtors across your portfolio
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

      <div className="p-8 space-y-8">
        {/* Summary Cards */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
          <div className="card p-6">
            <p className="text-sm text-muted-foreground">Total Debtors</p>
            <p className="text-2xl font-bold mt-1">{debtors.length}</p>
          </div>
          <div className="card p-6">
            <p className="text-sm text-muted-foreground">Total Exposure</p>
            <p className="text-2xl font-bold mt-1">
              {formatCurrency(debtors.reduce((sum, d) => sum + d.currentExposure, 0))}
            </p>
          </div>
          <div className="card p-6">
            <p className="text-sm text-muted-foreground">Avg Payment Score</p>
            <p className="text-2xl font-bold mt-1">
              {Math.round(debtors.reduce((sum, d) => sum + d.paymentScore, 0) / debtors.length)}
            </p>
          </div>
          <div className="card p-6">
            <p className="text-sm text-muted-foreground">Watchlist Debtors</p>
            <p className="text-2xl font-bold mt-1 text-warning">
              {debtors.filter(d => d.status === 'watchlist').length}
            </p>
          </div>
        </div>

        {/* Top Debtors Chart */}
        <div className="card p-6">
          <h2 className="text-lg font-semibold mb-6">Top 10 Debtors by Exposure</h2>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={topDebtorsData} layout="vertical">
                <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" />
                <XAxis type="number" tick={{ fontSize: 12 }} tickFormatter={(v) => `$${v}M`} />
                <YAxis type="category" dataKey="name" tick={{ fontSize: 11 }} width={120} />
                <Tooltip formatter={(value: number) => [`$${value.toFixed(2)}M`, 'Exposure']} />
                <Bar dataKey="exposure" fill="#3b82f6" radius={[0, 4, 4, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Debtor Table */}
        <div className="card">
          <div className="p-6 border-b border-border">
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-semibold">Debtor Directory</h2>
              <div className="flex items-center gap-3">
                <div className="relative">
                  <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                  <input
                    type="text"
                    placeholder="Search debtors..."
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    className="input pl-10 w-64"
                  />
                </div>
                <select
                  value={statusFilter}
                  onChange={(e) => setStatusFilter(e.target.value)}
                  className="input w-40"
                >
                  <option value="all">All Status</option>
                  <option value="approved">Approved</option>
                  <option value="watchlist">Watchlist</option>
                  <option value="unapproved">Unapproved</option>
                  <option value="suspended">Suspended</option>
                </select>
              </div>
            </div>
          </div>
          <div className="overflow-x-auto">
            <table className="data-table">
              <thead>
                <tr>
                  <SortHeader field="companyName" label="Debtor Name" />
                  <th className="px-4 py-3 text-left font-medium text-muted-foreground bg-muted/50 border-b">Industry</th>
                  <SortHeader field="currentExposure" label="Exposure" />
                  <SortHeader field="riskScore" label="Risk Score" />
                  <SortHeader field="avgDaysToPay" label="Avg Days to Pay" />
                  <SortHeader field="paymentScore" label="Payment Score" />
                  <th className="px-4 py-3 text-left font-medium text-muted-foreground bg-muted/50 border-b">Status</th>
                  <th className="px-4 py-3 text-left font-medium text-muted-foreground bg-muted/50 border-b">Clients</th>
                </tr>
              </thead>
              <tbody>
                {filteredDebtors.slice(0, 50).map((debtor) => {
                  const debtorClients = getDebtorClients(debtor)
                  return (
                    <tr
                      key={debtor.id}
                      className={cn(
                        'hover:bg-muted/30 cursor-pointer',
                        selectedDebtor?.id === debtor.id && 'bg-primary/5'
                      )}
                      onClick={() => setSelectedDebtor(debtor)}
                    >
                      <td className="px-4 py-3 border-b">
                        <div className="flex items-center gap-3">
                          <div className="w-8 h-8 rounded-lg bg-muted flex items-center justify-center">
                            <Building2 className="w-4 h-4 text-muted-foreground" />
                          </div>
                          <div>
                            <p className="font-medium">{debtor.companyName}</p>
                            <p className="text-xs text-muted-foreground">{debtor.address.city}, {debtor.address.state}</p>
                          </div>
                        </div>
                      </td>
                      <td className="px-4 py-3 border-b text-sm">{debtor.industry}</td>
                      <td className="px-4 py-3 border-b">
                        <div>
                          <p className="font-medium">{formatCurrency(debtor.currentExposure)}</p>
                          <p className="text-xs text-muted-foreground">Limit: {formatCurrency(debtor.creditLimit)}</p>
                        </div>
                      </td>
                      <td className="px-4 py-3 border-b">
                        <div className="flex items-center gap-2">
                          <div className={cn('w-8 h-8 rounded-full flex items-center justify-center text-xs font-bold text-white', getRiskBgColor(debtor.riskScore))}>
                            {debtor.riskScore}
                          </div>
                        </div>
                      </td>
                      <td className="px-4 py-3 border-b">
                        <span className={cn(
                          debtor.avgDaysToPay > debtor.paymentTerms + 15 ? 'text-danger' :
                          debtor.avgDaysToPay > debtor.paymentTerms ? 'text-warning' : ''
                        )}>
                          {debtor.avgDaysToPay} days
                        </span>
                        <span className="text-xs text-muted-foreground ml-1">(Net {debtor.paymentTerms})</span>
                      </td>
                      <td className="px-4 py-3 border-b">
                        <div className="flex items-center gap-2">
                          <div className="w-16 h-2 bg-muted rounded-full overflow-hidden">
                            <div
                              className={cn(
                                'h-full',
                                debtor.paymentScore >= 80 ? 'bg-success' :
                                debtor.paymentScore >= 60 ? 'bg-primary' :
                                debtor.paymentScore >= 40 ? 'bg-warning' : 'bg-danger'
                              )}
                              style={{ width: `${debtor.paymentScore}%` }}
                            />
                          </div>
                          <span className="text-sm">{debtor.paymentScore}</span>
                        </div>
                      </td>
                      <td className="px-4 py-3 border-b">
                        <span className={cn(
                          'badge',
                          debtor.status === 'approved' ? 'badge-success' :
                          debtor.status === 'watchlist' ? 'badge-warning' :
                          debtor.status === 'unapproved' ? 'badge-secondary' : 'badge-danger'
                        )}>
                          {debtor.status}
                        </span>
                      </td>
                      <td className="px-4 py-3 border-b">
                        <div className="flex items-center gap-1">
                          <span className="text-sm">{debtorClients.length}</span>
                          {debtorClients.length > 1 && (
                            <span title="Cross-client exposure">
                              <AlertCircle className="w-4 h-4 text-warning" />
                            </span>
                          )}
                        </div>
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
          <div className="p-4 border-t border-border">
            <p className="text-sm text-muted-foreground">
              Showing {Math.min(50, filteredDebtors.length)} of {filteredDebtors.length} debtors
            </p>
          </div>
        </div>
      </div>
    </div>
  )
}
