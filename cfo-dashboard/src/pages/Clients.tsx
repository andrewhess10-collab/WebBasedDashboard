import { useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import {
  Search,
  Filter,
  Download,
  Plus,
  ChevronDown,
  ChevronUp,
  Building2,
  Phone,
  Mail,
  MapPin,
  Calendar,
  TrendingUp,
  TrendingDown,
  ExternalLink,
} from 'lucide-react'
import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
} from 'recharts'
import { useDashboardStore } from '@/stores/dashboardStore'
import { formatCurrency, formatPercent, formatDate, cn, getStatusBadgeClass, getRiskLabel, getRiskBgColor } from '@/lib/utils'
import type { Client } from '@/types'

type ViewMode = 'table' | 'cards'

export function Clients() {
  const { clients, invoices, setSelectedClient } = useDashboardStore()
  const navigate = useNavigate()
  const [searchQuery, setSearchQuery] = useState('')
  const [viewMode, setViewMode] = useState<ViewMode>('table')
  const [sortField, setSortField] = useState<keyof Client>('currentOutstanding')
  const [sortDirection, setSortDirection] = useState<'asc' | 'desc'>('desc')
  const [selectedClient, setSelectedClientLocal] = useState<Client | null>(null)

  // Filter clients
  const filteredClients = useMemo(() => {
    let result = [...clients]

    if (searchQuery) {
      const query = searchQuery.toLowerCase()
      result = result.filter(
        (c) =>
          c.legalName.toLowerCase().includes(query) ||
          c.dba.toLowerCase().includes(query) ||
          c.industry.toLowerCase().includes(query) ||
          c.ein.includes(query)
      )
    }

    result.sort((a, b) => {
      const aVal = a[sortField]
      const bVal = b[sortField]
      if (typeof aVal === 'number' && typeof bVal === 'number') {
        return sortDirection === 'asc' ? aVal - bVal : bVal - aVal
      }
      if (typeof aVal === 'string' && typeof bVal === 'string') {
        return sortDirection === 'asc'
          ? aVal.localeCompare(bVal)
          : bVal.localeCompare(aVal)
      }
      return 0
    })

    return result
  }, [clients, searchQuery, sortField, sortDirection])

  // Get client invoice stats
  const getClientInvoiceStats = (clientId: string) => {
    const clientInvoices = invoices.filter((inv) => inv.clientId === clientId)
    const total = clientInvoices.length
    const funded = clientInvoices.filter((inv) => inv.status === 'funded').length
    const pending = clientInvoices.filter((inv) => inv.status === 'pending').length
    const totalValue = clientInvoices.reduce((sum, inv) => sum + inv.amount, 0)
    return { total, funded, pending, totalValue }
  }

  const handleClientClick = (client: Client) => {
    setSelectedClientLocal(client)
    setSelectedClient(client.id)
  }

  const handleSort = (field: keyof Client) => {
    if (sortField === field) {
      setSortDirection(sortDirection === 'asc' ? 'desc' : 'asc')
    } else {
      setSortField(field)
      setSortDirection('desc')
    }
  }

  return (
    <div className="min-h-screen">
      {/* Header */}
      <div className="bg-white border-b border-border px-8 py-6">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold text-foreground">Client Management</h1>
            <p className="text-muted-foreground mt-1">
              Manage your factoring clients and their facilities
            </p>
          </div>
          <div className="flex items-center gap-3">
            <button className="btn btn-outline flex items-center gap-2">
              <Download className="w-4 h-4" />
              Export
            </button>
            <button className="btn btn-primary flex items-center gap-2">
              <Plus className="w-4 h-4" />
              Add Client
            </button>
          </div>
        </div>
      </div>

      <div className="p-8">
        <div className="flex gap-8">
          {/* Main Content */}
          <div className="flex-1">
            {/* Filters */}
            <div className="card p-4 mb-6">
              <div className="flex items-center gap-4">
                <div className="relative flex-1">
                  <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                  <input
                    type="text"
                    placeholder="Search by name, DBA, EIN, or industry..."
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    className="input pl-10 w-full"
                  />
                </div>
                <div className="flex items-center gap-2 border rounded-lg p-1">
                  <button
                    onClick={() => setViewMode('table')}
                    className={cn(
                      'px-3 py-1 rounded text-sm',
                      viewMode === 'table' ? 'bg-primary text-white' : 'hover:bg-muted'
                    )}
                  >
                    Table
                  </button>
                  <button
                    onClick={() => setViewMode('cards')}
                    className={cn(
                      'px-3 py-1 rounded text-sm',
                      viewMode === 'cards' ? 'bg-primary text-white' : 'hover:bg-muted'
                    )}
                  >
                    Cards
                  </button>
                </div>
              </div>
            </div>

            {/* Client List */}
            {viewMode === 'table' ? (
              <div className="card overflow-hidden">
                <table className="data-table">
                  <thead>
                    <tr>
                      <th
                        className="px-4 py-3 text-left font-medium text-muted-foreground bg-muted/50 border-b cursor-pointer"
                        onClick={() => handleSort('legalName')}
                      >
                        <div className="flex items-center gap-1">
                          Client
                          {sortField === 'legalName' && (
                            sortDirection === 'asc' ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />
                          )}
                        </div>
                      </th>
                      <th className="px-4 py-3 text-left font-medium text-muted-foreground bg-muted/50 border-b">Facility</th>
                      <th
                        className="px-4 py-3 text-left font-medium text-muted-foreground bg-muted/50 border-b cursor-pointer"
                        onClick={() => handleSort('currentOutstanding')}
                      >
                        <div className="flex items-center gap-1">
                          Outstanding
                          {sortField === 'currentOutstanding' && (
                            sortDirection === 'asc' ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />
                          )}
                        </div>
                      </th>
                      <th
                        className="px-4 py-3 text-left font-medium text-muted-foreground bg-muted/50 border-b cursor-pointer"
                        onClick={() => handleSort('riskRating')}
                      >
                        <div className="flex items-center gap-1">
                          Risk
                          {sortField === 'riskRating' && (
                            sortDirection === 'asc' ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />
                          )}
                        </div>
                      </th>
                      <th className="px-4 py-3 text-left font-medium text-muted-foreground bg-muted/50 border-b">Status</th>
                      <th className="px-4 py-3 text-left font-medium text-muted-foreground bg-muted/50 border-b">Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {filteredClients.map((client) => {
                      const stats = getClientInvoiceStats(client.id)
                      return (
                        <tr
                          key={client.id}
                          className={cn(
                            'hover:bg-muted/30 cursor-pointer',
                            selectedClient?.id === client.id && 'bg-primary/5'
                          )}
                          onClick={() => handleClientClick(client)}
                        >
                          <td className="px-4 py-3 border-b">
                            <div className="flex items-center gap-3">
                              <div className="w-10 h-10 rounded-lg bg-primary/10 flex items-center justify-center">
                                <Building2 className="w-5 h-5 text-primary" />
                              </div>
                              <div>
                                <p className="font-medium">{client.legalName}</p>
                                <p className="text-xs text-muted-foreground">{client.industry}</p>
                              </div>
                            </div>
                          </td>
                          <td className="px-4 py-3 border-b">
                            <div>
                              <p className="text-sm capitalize">{client.facilityType}</p>
                              <p className="text-xs text-muted-foreground">{client.advanceRate}% advance rate</p>
                            </div>
                          </td>
                          <td className="px-4 py-3 border-b">
                            <div>
                              <p className="font-medium">{formatCurrency(client.currentOutstanding)}</p>
                              <div className="flex items-center gap-1 mt-1">
                                <div className="w-24 h-1.5 bg-muted rounded-full overflow-hidden">
                                  <div
                                    className="h-full bg-primary"
                                    style={{ width: `${client.currentUtilization}%` }}
                                  />
                                </div>
                                <span className="text-xs text-muted-foreground">{formatPercent(client.currentUtilization)}</span>
                              </div>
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
                            <span className={cn('badge', getStatusBadgeClass(client.status))}>
                              {client.status}
                            </span>
                          </td>
                          <td className="px-4 py-3 border-b">
                            <button
                              className="text-sm text-primary hover:underline flex items-center gap-1"
                              onClick={(e) => {
                                e.stopPropagation()
                                handleClientClick(client)
                              }}
                            >
                              Details <ExternalLink className="w-3 h-3" />
                            </button>
                          </td>
                        </tr>
                      )
                    })}
                  </tbody>
                </table>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {filteredClients.map((client) => {
                  const stats = getClientInvoiceStats(client.id)
                  return (
                    <div
                      key={client.id}
                      className={cn(
                        'card p-4 cursor-pointer transition-all hover:shadow-md',
                        selectedClient?.id === client.id && 'ring-2 ring-primary'
                      )}
                      onClick={() => handleClientClick(client)}
                    >
                      <div className="flex items-start justify-between mb-3">
                        <div className="flex items-center gap-3">
                          <div className="w-10 h-10 rounded-lg bg-primary/10 flex items-center justify-center">
                            <Building2 className="w-5 h-5 text-primary" />
                          </div>
                          <div>
                            <p className="font-medium">{client.legalName}</p>
                            <p className="text-xs text-muted-foreground">{client.industry}</p>
                          </div>
                        </div>
                        <span className={cn('badge', getStatusBadgeClass(client.status))}>
                          {client.status}
                        </span>
                      </div>
                      <div className="grid grid-cols-2 gap-4 mt-4">
                        <div>
                          <p className="text-xs text-muted-foreground">Outstanding</p>
                          <p className="font-medium">{formatCurrency(client.currentOutstanding)}</p>
                        </div>
                        <div>
                          <p className="text-xs text-muted-foreground">Utilization</p>
                          <p className="font-medium">{formatPercent(client.currentUtilization)}</p>
                        </div>
                        <div>
                          <p className="text-xs text-muted-foreground">Dilution</p>
                          <p className="font-medium">{formatPercent(client.dilutionRate)}</p>
                        </div>
                        <div>
                          <p className="text-xs text-muted-foreground">Risk Score</p>
                          <div className="flex items-center gap-1">
                            <div className={cn('w-6 h-6 rounded-full flex items-center justify-center text-[10px] font-bold text-white', getRiskBgColor(client.riskRating))}>
                              {client.riskRating}
                            </div>
                          </div>
                        </div>
                      </div>
                    </div>
                  )
                })}
              </div>
            )}
          </div>

          {/* Client Detail Panel */}
          {selectedClient && (
            <div className="w-96 flex-shrink-0">
              <div className="card p-6 sticky top-8">
                <div className="flex items-start justify-between mb-6">
                  <div>
                    <h2 className="text-xl font-bold">{selectedClient.legalName}</h2>
                    <p className="text-sm text-muted-foreground">{selectedClient.dba}</p>
                  </div>
                  <span className={cn('badge', getStatusBadgeClass(selectedClient.status))}>
                    {selectedClient.status}
                  </span>
                </div>

                {/* Contact Info */}
                <div className="space-y-3 pb-4 border-b">
                  <div className="flex items-center gap-2 text-sm">
                    <MapPin className="w-4 h-4 text-muted-foreground" />
                    <span>{selectedClient.address.city}, {selectedClient.address.state}</span>
                  </div>
                  {selectedClient.contacts[0] && (
                    <>
                      <div className="flex items-center gap-2 text-sm">
                        <Phone className="w-4 h-4 text-muted-foreground" />
                        <span>{selectedClient.contacts[0].phone}</span>
                      </div>
                      <div className="flex items-center gap-2 text-sm">
                        <Mail className="w-4 h-4 text-muted-foreground" />
                        <span>{selectedClient.contacts[0].email}</span>
                      </div>
                    </>
                  )}
                </div>

                {/* Key Metrics */}
                <div className="grid grid-cols-2 gap-4 py-4 border-b">
                  <div>
                    <p className="text-xs text-muted-foreground">Facility Limit</p>
                    <p className="font-bold">{formatCurrency(selectedClient.facilityLimit)}</p>
                  </div>
                  <div>
                    <p className="text-xs text-muted-foreground">Outstanding</p>
                    <p className="font-bold">{formatCurrency(selectedClient.currentOutstanding)}</p>
                  </div>
                  <div>
                    <p className="text-xs text-muted-foreground">Advance Rate</p>
                    <p className="font-bold">{selectedClient.advanceRate}%</p>
                  </div>
                  <div>
                    <p className="text-xs text-muted-foreground">DSO</p>
                    <p className="font-bold">{selectedClient.dso} days</p>
                  </div>
                  <div>
                    <p className="text-xs text-muted-foreground">Dilution Rate</p>
                    <p className="font-bold">{formatPercent(selectedClient.dilutionRate)}</p>
                  </div>
                  <div>
                    <p className="text-xs text-muted-foreground">Tenure</p>
                    <p className="font-bold">{Math.floor(selectedClient.tenure / 12)}y {selectedClient.tenure % 12}m</p>
                  </div>
                </div>

                {/* Risk Score */}
                <div className="py-4 border-b">
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-sm font-medium">Risk Assessment</span>
                    <span className={cn('text-lg font-bold', getRiskBgColor(selectedClient.riskRating).replace('bg-', 'text-'))}>
                      {selectedClient.riskRating}/100
                    </span>
                  </div>
                  <div className="progress">
                    <div
                      className={cn('progress-bar', getRiskBgColor(selectedClient.riskRating))}
                      style={{ width: `${selectedClient.riskRating}%` }}
                    />
                  </div>
                  <p className="text-xs text-muted-foreground mt-1">{getRiskLabel(selectedClient.riskRating)}</p>
                </div>

                {/* DSO Trend */}
                <div className="py-4 border-b">
                  <h3 className="text-sm font-medium mb-3">DSO Trend (12 months)</h3>
                  <div className="h-32">
                    <ResponsiveContainer width="100%" height="100%">
                      <LineChart data={selectedClient.historicalDSO}>
                        <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" />
                        <XAxis dataKey="month" tick={{ fontSize: 10 }} tickFormatter={(v) => v.substring(5, 7)} />
                        <YAxis tick={{ fontSize: 10 }} domain={['auto', 'auto']} />
                        <Tooltip formatter={(value: number) => [`${value} days`, 'DSO']} />
                        <Line type="monotone" dataKey="value" stroke="#3b82f6" strokeWidth={2} dot={false} />
                      </LineChart>
                    </ResponsiveContainer>
                  </div>
                </div>

                {/* Revenue */}
                <div className="py-4">
                  <h3 className="text-sm font-medium mb-3">Revenue Contribution</h3>
                  <div className="space-y-2">
                    <div className="flex justify-between text-sm">
                      <span className="text-muted-foreground">MTD</span>
                      <span className="font-medium">{formatCurrency(selectedClient.revenueContributionMTD)}</span>
                    </div>
                    <div className="flex justify-between text-sm">
                      <span className="text-muted-foreground">YTD</span>
                      <span className="font-medium">{formatCurrency(selectedClient.revenueContributionYTD)}</span>
                    </div>
                    <div className="flex justify-between text-sm">
                      <span className="text-muted-foreground">Lifetime</span>
                      <span className="font-medium">{formatCurrency(selectedClient.revenueContributionAllTime)}</span>
                    </div>
                  </div>
                </div>

                {/* Actions */}
                <div className="flex gap-2 pt-4 border-t">
                  <button className="btn btn-primary flex-1">View Full Profile</button>
                  <button className="btn btn-outline flex-1">View Invoices</button>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
