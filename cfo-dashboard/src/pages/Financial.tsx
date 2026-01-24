import { useMemo } from 'react'
import {
  DollarSign,
  TrendingUp,
  TrendingDown,
  PiggyBank,
  CreditCard,
  BarChart3,
  ArrowUpRight,
  ArrowDownRight,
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
  Cell,
  PieChart,
  Pie,
  LineChart,
  Line,
  Legend,
} from 'recharts'
import { useDashboardStore } from '@/stores/dashboardStore'
import { formatCurrency, formatPercent, cn } from '@/lib/utils'

const COLORS = ['#3b82f6', '#10b981', '#f59e0b', '#ef4444', '#8b5cf6', '#ec4899']

export function Financial() {
  const { portfolioMetrics, clients, transactions, cashFlowForecast, borrowingBase } = useDashboardStore()

  // Revenue by client (top 10)
  const revenueByClient = useMemo(() =>
    [...clients]
      .sort((a, b) => b.revenueContributionYTD - a.revenueContributionYTD)
      .slice(0, 10)
      .map(c => ({
        name: c.legalName.substring(0, 15),
        revenue: c.revenueContributionYTD / 1000,
      })),
    [clients]
  )

  // Monthly revenue trend (simulated)
  const monthlyRevenue = useMemo(() => {
    const months = ['Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec', 'Jan']
    return months.map((month, i) => ({
      month,
      revenue: 800000 + Math.random() * 400000,
      expenses: 300000 + Math.random() * 150000,
      profit: 400000 + Math.random() * 200000,
    }))
  }, [])

  // Cash flow for chart
  const cashFlowData = useMemo(() =>
    cashFlowForecast.slice(0, 14).map((cf, i) => ({
      day: `Day ${i + 1}`,
      collections: cf.expectedCollections / 1000000,
      advances: cf.scheduledAdvances / 1000000,
      cumulative: cf.cumulativePosition / 1000000,
    })),
    [cashFlowForecast]
  )

  // Expense breakdown (simulated)
  const expenseBreakdown = [
    { name: 'Cost of Funds', value: 45 },
    { name: 'Bad Debt', value: 15 },
    { name: 'Operations', value: 20 },
    { name: 'Personnel', value: 12 },
    { name: 'Technology', value: 5 },
    { name: 'Other', value: 3 },
  ]

  // Transaction summary
  const transactionSummary = useMemo(() => {
    const advances = transactions.filter(t => t.type === 'advance' && t.status === 'completed')
    const collections = transactions.filter(t => t.type === 'collection' && t.status === 'completed')
    const fees = transactions.filter(t => t.type === 'fee' && t.status === 'completed')
    return {
      totalAdvances: advances.reduce((sum, t) => sum + t.amount, 0),
      totalCollections: collections.reduce((sum, t) => sum + t.amount, 0),
      totalFees: fees.reduce((sum, t) => sum + t.amount, 0),
      advanceCount: advances.length,
      collectionCount: collections.length,
    }
  }, [transactions])

  return (
    <div className="min-h-screen">
      {/* Header */}
      <div className="bg-white border-b border-border px-8 py-6">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold text-foreground">Financial Management</h1>
            <p className="text-muted-foreground mt-1">
              Revenue analytics, cash management, and profitability tracking
            </p>
          </div>
        </div>
      </div>

      <div className="p-8 space-y-8">
        {/* KPI Cards */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
          <div className="card p-6">
            <div className="flex items-center justify-between">
              <p className="text-sm text-muted-foreground">Portfolio Yield</p>
              <DollarSign className="w-5 h-5 text-success" />
            </div>
            <p className="text-3xl font-bold mt-2 text-success">{formatPercent(portfolioMetrics.portfolioYield)}</p>
            <div className="flex items-center gap-1 mt-2 text-sm text-success">
              <ArrowUpRight className="w-4 h-4" />
              <span>+0.5% vs last month</span>
            </div>
          </div>
          <div className="card p-6">
            <div className="flex items-center justify-between">
              <p className="text-sm text-muted-foreground">YTD Revenue</p>
              <TrendingUp className="w-5 h-5 text-primary" />
            </div>
            <p className="text-3xl font-bold mt-2">
              {formatCurrency(clients.reduce((sum, c) => sum + c.revenueContributionYTD, 0))}
            </p>
            <div className="flex items-center gap-1 mt-2 text-sm text-success">
              <ArrowUpRight className="w-4 h-4" />
              <span>+12% vs prior year</span>
            </div>
          </div>
          <div className="card p-6">
            <div className="flex items-center justify-between">
              <p className="text-sm text-muted-foreground">Cash Position</p>
              <PiggyBank className="w-5 h-5 text-accent" />
            </div>
            <p className="text-3xl font-bold mt-2">{formatCurrency(cashFlowForecast[0]?.cumulativePosition || 0)}</p>
            <p className="text-sm text-muted-foreground mt-2">Available liquidity</p>
          </div>
          <div className="card p-6">
            <div className="flex items-center justify-between">
              <p className="text-sm text-muted-foreground">Funding Capacity</p>
              <CreditCard className="w-5 h-5 text-warning" />
            </div>
            <p className="text-3xl font-bold mt-2">{formatCurrency(borrowingBase.availableToFund)}</p>
            <p className="text-sm text-muted-foreground mt-2">Available to fund</p>
          </div>
        </div>

        {/* Revenue Charts */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Revenue Trend */}
          <div className="card p-6">
            <h2 className="text-lg font-semibold mb-6">Revenue & Profit Trend</h2>
            <div className="h-80">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={monthlyRevenue}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" />
                  <XAxis dataKey="month" tick={{ fontSize: 12 }} />
                  <YAxis tick={{ fontSize: 12 }} tickFormatter={(v) => `$${(v / 1000).toFixed(0)}K`} />
                  <Tooltip formatter={(value: number) => formatCurrency(value)} />
                  <Legend />
                  <Area type="monotone" dataKey="revenue" stackId="1" stroke="#3b82f6" fill="#3b82f6" fillOpacity={0.3} name="Revenue" />
                  <Area type="monotone" dataKey="expenses" stackId="2" stroke="#ef4444" fill="#ef4444" fillOpacity={0.3} name="Expenses" />
                  <Line type="monotone" dataKey="profit" stroke="#10b981" strokeWidth={2} name="Profit" />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </div>

          {/* Revenue by Client */}
          <div className="card p-6">
            <h2 className="text-lg font-semibold mb-6">Top 10 Clients by Revenue (YTD)</h2>
            <div className="h-80">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={revenueByClient} layout="vertical">
                  <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" />
                  <XAxis type="number" tick={{ fontSize: 12 }} tickFormatter={(v) => `$${v}K`} />
                  <YAxis type="category" dataKey="name" tick={{ fontSize: 11 }} width={120} />
                  <Tooltip formatter={(value: number) => [`$${value.toFixed(0)}K`, 'Revenue']} />
                  <Bar dataKey="revenue" fill="#3b82f6" radius={[0, 4, 4, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>
        </div>

        {/* Cash Flow & Expenses */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Cash Flow Forecast */}
          <div className="card p-6 lg:col-span-2">
            <h2 className="text-lg font-semibold mb-6">14-Day Cash Flow Forecast</h2>
            <div className="h-64">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={cashFlowData}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" />
                  <XAxis dataKey="day" tick={{ fontSize: 12 }} />
                  <YAxis tick={{ fontSize: 12 }} tickFormatter={(v) => `$${v}M`} />
                  <Tooltip formatter={(value: number) => [`$${value.toFixed(2)}M`, '']} />
                  <Legend />
                  <Line type="monotone" dataKey="collections" stroke="#10b981" strokeWidth={2} name="Collections" />
                  <Line type="monotone" dataKey="advances" stroke="#3b82f6" strokeWidth={2} name="Advances" />
                  <Line type="monotone" dataKey="cumulative" stroke="#8b5cf6" strokeWidth={2} strokeDasharray="5 5" name="Cumulative" />
                </LineChart>
              </ResponsiveContainer>
            </div>
          </div>

          {/* Expense Breakdown */}
          <div className="card p-6">
            <h2 className="text-lg font-semibold mb-6">Expense Breakdown</h2>
            <div className="h-48">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={expenseBreakdown}
                    cx="50%"
                    cy="50%"
                    innerRadius={40}
                    outerRadius={60}
                    paddingAngle={2}
                    dataKey="value"
                  >
                    {expenseBreakdown.map((_, index) => (
                      <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                    ))}
                  </Pie>
                  <Tooltip formatter={(value: number) => [`${value}%`, '']} />
                </PieChart>
              </ResponsiveContainer>
            </div>
            <div className="space-y-2 mt-4">
              {expenseBreakdown.map((item, index) => (
                <div key={item.name} className="flex items-center justify-between text-sm">
                  <div className="flex items-center gap-2">
                    <div className="w-3 h-3 rounded-full" style={{ backgroundColor: COLORS[index] }} />
                    <span>{item.name}</span>
                  </div>
                  <span className="font-medium">{item.value}%</span>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Transaction Summary */}
        <div className="card p-6">
          <h2 className="text-lg font-semibold mb-6">Transaction Summary</h2>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <div className="p-4 rounded-lg bg-primary/5 border border-primary/20">
              <p className="text-sm text-muted-foreground">Total Advances</p>
              <p className="text-2xl font-bold mt-1">{formatCurrency(transactionSummary.totalAdvances)}</p>
              <p className="text-sm text-muted-foreground mt-1">{transactionSummary.advanceCount} transactions</p>
            </div>
            <div className="p-4 rounded-lg bg-success/5 border border-success/20">
              <p className="text-sm text-muted-foreground">Total Collections</p>
              <p className="text-2xl font-bold mt-1">{formatCurrency(transactionSummary.totalCollections)}</p>
              <p className="text-sm text-muted-foreground mt-1">{transactionSummary.collectionCount} payments received</p>
            </div>
            <div className="p-4 rounded-lg bg-accent/5 border border-accent/20">
              <p className="text-sm text-muted-foreground">Fee Income</p>
              <p className="text-2xl font-bold mt-1">{formatCurrency(transactionSummary.totalFees)}</p>
              <p className="text-sm text-muted-foreground mt-1">Factoring & service fees</p>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
