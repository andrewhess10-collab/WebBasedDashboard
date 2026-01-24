import { useMemo, useState } from 'react'
import {
  Search,
  Download,
  FileText,
  ChevronDown,
  ChevronUp,
  Filter,
  CheckCircle,
  Clock,
  AlertCircle,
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
} from 'recharts'
import { useDashboardStore } from '@/stores/dashboardStore'
import { formatCurrency, formatDate, cn } from '@/lib/utils'

const COLORS = ['#10b981', '#3b82f6', '#f59e0b', '#ef4444', '#8b5cf6', '#6b7280']

type SortField = 'invoiceNumber' | 'amount' | 'invoiceDate' | 'age' | 'status'

export function Invoices() {
  const { invoices, clients, debtors } = useDashboardStore()
  const [searchQuery, setSearchQuery] = useState('')
  const [sortField, setSortField] = useState<SortField>('invoiceDate')
  const [sortDirection, setSortDirection] = useState<'asc' | 'desc'>('desc')
  const [statusFilter, setStatusFilter] = useState<string>('all')
  const [clientFilter, setClientFilter] = useState<string>('all')

  // Filter and sort invoices
  const filteredInvoices = useMemo(() => {
    let result = [...invoices]

    if (searchQuery) {
      const query = searchQuery.toLowerCase()
      result = result.filter(inv =>
        inv.invoiceNumber.toLowerCase().includes(query)
      )
    }

    if (statusFilter !== 'all') {
      result = result.filter(inv => inv.status === statusFilter)
    }

    if (clientFilter !== 'all') {
      result = result.filter(inv => inv.clientId === clientFilter)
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
  }, [invoices, searchQuery, sortField, sortDirection, statusFilter, clientFilter])

  // Status distribution
  const statusData = useMemo(() => {
    const counts: Record<string, number> = {}
    invoices.forEach(inv => {
      counts[inv.status] = (counts[inv.status] || 0) + 1
    })
    return Object.entries(counts).map(([status, count]) => ({
      name: status.charAt(0).toUpperCase() + status.slice(1),
      value: count,
    }))
  }, [invoices])

  // Aging buckets
  const agingData = useMemo(() => {
    const buckets = { current: 0, '1-30': 0, '31-60': 0, '61-90': 0, '90+': 0 }
    invoices.forEach(inv => {
      if (inv.status === 'paid' || inv.status === 'charged-off') return
      if (inv.age <= 0) buckets.current += inv.amount
      else if (inv.age <= 30) buckets['1-30'] += inv.amount
      else if (inv.age <= 60) buckets['31-60'] += inv.amount
      else if (inv.age <= 90) buckets['61-90'] += inv.amount
      else buckets['90+'] += inv.amount
    })
    return [
      { name: 'Current', value: buckets.current / 1000000 },
      { name: '1-30 Days', value: buckets['1-30'] / 1000000 },
      { name: '31-60 Days', value: buckets['31-60'] / 1000000 },
      { name: '61-90 Days', value: buckets['61-90'] / 1000000 },
      { name: '90+ Days', value: buckets['90+'] / 1000000 },
    ]
  }, [invoices])

  const handleSort = (field: SortField) => {
    if (sortField === field) {
      setSortDirection(sortDirection === 'asc' ? 'desc' : 'asc')
    } else {
      setSortField(field)
      setSortDirection('desc')
    }
  }

  const getClient = (clientId: string) => clients.find(c => c.id === clientId)
  const getDebtor = (debtorId: string) => debtors.find(d => d.id === debtorId)

  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'paid':
      case 'funded':
      case 'verified':
        return <CheckCircle className="w-4 h-4 text-success" />
      case 'pending':
        return <Clock className="w-4 h-4 text-warning" />
      case 'disputed':
      case 'ineligible':
        return <AlertCircle className="w-4 h-4 text-danger" />
      case 'charged-off':
        return <XCircle className="w-4 h-4 text-danger" />
      default:
        return <FileText className="w-4 h-4 text-muted-foreground" />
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
            <h1 className="text-2xl font-bold text-foreground">Invoice Management</h1>
            <p className="text-muted-foreground mt-1">
              Track invoice lifecycle, verification, and collections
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
        <div className="grid grid-cols-1 md:grid-cols-5 gap-6">
          <div className="card p-6">
            <p className="text-sm text-muted-foreground">Total Invoices</p>
            <p className="text-2xl font-bold mt-1">{invoices.length.toLocaleString()}</p>
          </div>
          <div className="card p-6">
            <p className="text-sm text-muted-foreground">Total Value</p>
            <p className="text-2xl font-bold mt-1">
              {formatCurrency(invoices.reduce((sum, inv) => sum + inv.amount, 0))}
            </p>
          </div>
          <div className="card p-6">
            <p className="text-sm text-muted-foreground">Funded Amount</p>
            <p className="text-2xl font-bold mt-1 text-success">
              {formatCurrency(invoices.reduce((sum, inv) => sum + inv.fundedAmount, 0))}
            </p>
          </div>
          <div className="card p-6">
            <p className="text-sm text-muted-foreground">Pending Verification</p>
            <p className="text-2xl font-bold mt-1 text-warning">
              {invoices.filter(inv => inv.verificationStatus === 'pending').length}
            </p>
          </div>
          <div className="card p-6">
            <p className="text-sm text-muted-foreground">Disputed</p>
            <p className="text-2xl font-bold mt-1 text-danger">
              {invoices.filter(inv => inv.status === 'disputed').length}
            </p>
          </div>
        </div>

        {/* Charts Row */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Aging Analysis */}
          <div className="card p-6">
            <h2 className="text-lg font-semibold mb-6">Receivables Aging</h2>
            <div className="h-64">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={agingData}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" />
                  <XAxis dataKey="name" tick={{ fontSize: 12 }} />
                  <YAxis tick={{ fontSize: 12 }} tickFormatter={(v) => `$${v}M`} />
                  <Tooltip formatter={(value: number) => [`$${value.toFixed(2)}M`, 'Amount']} />
                  <Bar dataKey="value" radius={[4, 4, 0, 0]}>
                    {agingData.map((_, index) => (
                      <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>

          {/* Status Distribution */}
          <div className="card p-6">
            <h2 className="text-lg font-semibold mb-6">Invoice Status Distribution</h2>
            <div className="h-64">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={statusData}
                    cx="50%"
                    cy="50%"
                    innerRadius={50}
                    outerRadius={80}
                    paddingAngle={2}
                    dataKey="value"
                    label={({ name, percent }) => `${name} ${(percent * 100).toFixed(0)}%`}
                    labelLine={false}
                  >
                    {statusData.map((_, index) => (
                      <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                    ))}
                  </Pie>
                  <Tooltip />
                </PieChart>
              </ResponsiveContainer>
            </div>
          </div>
        </div>

        {/* Invoice Table */}
        <div className="card">
          <div className="p-6 border-b border-border">
            <div className="flex items-center justify-between flex-wrap gap-4">
              <h2 className="text-lg font-semibold">Invoice Register</h2>
              <div className="flex items-center gap-3 flex-wrap">
                <div className="relative">
                  <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                  <input
                    type="text"
                    placeholder="Search invoices..."
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    className="input pl-10 w-56"
                  />
                </div>
                <select
                  value={statusFilter}
                  onChange={(e) => setStatusFilter(e.target.value)}
                  className="input w-36"
                >
                  <option value="all">All Status</option>
                  <option value="pending">Pending</option>
                  <option value="verified">Verified</option>
                  <option value="funded">Funded</option>
                  <option value="partial">Partial</option>
                  <option value="paid">Paid</option>
                  <option value="disputed">Disputed</option>
                  <option value="ineligible">Ineligible</option>
                </select>
                <select
                  value={clientFilter}
                  onChange={(e) => setClientFilter(e.target.value)}
                  className="input w-48"
                >
                  <option value="all">All Clients</option>
                  {clients.slice(0, 20).map(c => (
                    <option key={c.id} value={c.id}>{c.legalName.substring(0, 25)}</option>
                  ))}
                </select>
              </div>
            </div>
          </div>
          <div className="overflow-x-auto">
            <table className="data-table">
              <thead>
                <tr>
                  <SortHeader field="invoiceNumber" label="Invoice #" />
                  <th className="px-4 py-3 text-left font-medium text-muted-foreground bg-muted/50 border-b">Client</th>
                  <th className="px-4 py-3 text-left font-medium text-muted-foreground bg-muted/50 border-b">Debtor</th>
                  <SortHeader field="amount" label="Amount" />
                  <SortHeader field="invoiceDate" label="Invoice Date" />
                  <SortHeader field="age" label="Age" />
                  <th className="px-4 py-3 text-left font-medium text-muted-foreground bg-muted/50 border-b">Verification</th>
                  <SortHeader field="status" label="Status" />
                </tr>
              </thead>
              <tbody>
                {filteredInvoices.slice(0, 50).map((invoice) => {
                  const client = getClient(invoice.clientId)
                  const debtor = getDebtor(invoice.debtorId)
                  return (
                    <tr key={invoice.id} className="hover:bg-muted/30">
                      <td className="px-4 py-3 border-b">
                        <div className="flex items-center gap-2">
                          {getStatusIcon(invoice.status)}
                          <span className="font-medium">{invoice.invoiceNumber}</span>
                        </div>
                      </td>
                      <td className="px-4 py-3 border-b">
                        <span className="text-sm">{client?.legalName.substring(0, 20) || 'Unknown'}</span>
                      </td>
                      <td className="px-4 py-3 border-b">
                        <span className="text-sm">{debtor?.companyName.substring(0, 20) || 'Unknown'}</span>
                      </td>
                      <td className="px-4 py-3 border-b">
                        <div>
                          <p className="font-medium">{formatCurrency(invoice.amount)}</p>
                          {invoice.fundedAmount > 0 && (
                            <p className="text-xs text-success">Funded: {formatCurrency(invoice.fundedAmount)}</p>
                          )}
                        </div>
                      </td>
                      <td className="px-4 py-3 border-b text-sm">{formatDate(invoice.invoiceDate)}</td>
                      <td className="px-4 py-3 border-b">
                        <span className={cn(
                          'text-sm',
                          invoice.age > 90 ? 'text-danger font-medium' :
                          invoice.age > 60 ? 'text-warning' : ''
                        )}>
                          {invoice.age} days
                        </span>
                      </td>
                      <td className="px-4 py-3 border-b">
                        <span className={cn(
                          'badge text-xs',
                          invoice.verificationStatus === 'confirmed' ? 'badge-success' :
                          invoice.verificationStatus === 'sent' ? 'badge-default' :
                          invoice.verificationStatus === 'pending' ? 'badge-warning' :
                          invoice.verificationStatus === 'disputed' ? 'badge-danger' : 'badge-secondary'
                        )}>
                          {invoice.verificationStatus}
                        </span>
                      </td>
                      <td className="px-4 py-3 border-b">
                        <span className={cn(
                          'badge',
                          invoice.status === 'funded' || invoice.status === 'paid' ? 'badge-success' :
                          invoice.status === 'verified' ? 'badge-default' :
                          invoice.status === 'pending' || invoice.status === 'partial' ? 'badge-warning' :
                          invoice.status === 'disputed' || invoice.status === 'ineligible' || invoice.status === 'charged-off' ? 'badge-danger' :
                          'badge-secondary'
                        )}>
                          {invoice.status}
                        </span>
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
          <div className="p-4 border-t border-border">
            <p className="text-sm text-muted-foreground">
              Showing {Math.min(50, filteredInvoices.length)} of {filteredInvoices.length} invoices
            </p>
          </div>
        </div>
      </div>
    </div>
  )
}
