import { useMemo, useState } from 'react'
import {
  Calculator,
  Download,
  RefreshCw,
  TrendingUp,
  TrendingDown,
  AlertTriangle,
  CheckCircle,
  ChevronDown,
  ChevronRight,
  FileText,
  Play,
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
  Treemap,
} from 'recharts'
import { useDashboardStore } from '@/stores/dashboardStore'
import { formatCurrency, formatPercent, formatDate, cn } from '@/lib/utils'

const COLORS = ['#ef4444', '#f97316', '#f59e0b', '#84cc16', '#10b981', '#06b6d4', '#3b82f6', '#8b5cf6']

export function BorrowingBase() {
  const { borrowingBase, clients, invoices } = useDashboardStore()
  const [showIneligibleDetails, setShowIneligibleDetails] = useState(true)
  const [showReserveDetails, setShowReserveDetails] = useState(true)
  const [scenarioMode, setScenarioMode] = useState(false)
  const [scenarioParams, setScenarioParams] = useState({
    newClientAmount: 0,
    advanceRateChange: 0,
    dilutionChange: 0,
    debtorDefault: '',
  })

  // Ineligible breakdown for chart
  const ineligibleData = useMemo(() => [
    { name: 'Over-Age (>90 days)', value: borrowingBase.ineligibles.overAge, color: '#ef4444' },
    { name: 'Cross-Aged', value: borrowingBase.ineligibles.crossAged, color: '#f97316' },
    { name: 'Concentration Excess', value: borrowingBase.ineligibles.concentrationExcess, color: '#f59e0b' },
    { name: 'Disputed', value: borrowingBase.ineligibles.disputed, color: '#84cc16' },
    { name: 'Unapproved Debtors', value: borrowingBase.ineligibles.unapprovedDebtors, color: '#10b981' },
    { name: 'Related Party', value: borrowingBase.ineligibles.relatedParty, color: '#06b6d4' },
    { name: 'Government', value: borrowingBase.ineligibles.government, color: '#3b82f6' },
    { name: 'International', value: borrowingBase.ineligibles.international, color: '#8b5cf6' },
  ].filter(item => item.value > 0), [borrowingBase])

  // Reserve breakdown for chart
  const reserveData = useMemo(() => [
    { name: 'Dilution Reserve', value: borrowingBase.reserves.dilution },
    { name: 'Cross-Aging Reserve', value: borrowingBase.reserves.crossAging },
    { name: 'Concentration Reserve', value: borrowingBase.reserves.concentration },
    { name: 'Warranty Reserve', value: borrowingBase.reserves.warranty },
    { name: 'Discretionary Reserve', value: borrowingBase.reserves.discretionary },
  ].filter(item => item.value > 0), [borrowingBase])

  // Calculate scenario impact
  const scenarioImpact = useMemo(() => {
    if (!scenarioMode) return null

    let newGrossReceivables = borrowingBase.grossReceivables
    let newIneligibles = borrowingBase.ineligibles.total
    let newAdvanceRate = borrowingBase.advanceRate

    // Add new client impact
    if (scenarioParams.newClientAmount > 0) {
      newGrossReceivables += scenarioParams.newClientAmount
      // Assume 10% ineligibles for new client
      newIneligibles += scenarioParams.newClientAmount * 0.1
    }

    // Adjust advance rate
    if (scenarioParams.advanceRateChange !== 0) {
      newAdvanceRate += scenarioParams.advanceRateChange
    }

    // Calculate impact of dilution change on reserves
    let newReserves = borrowingBase.reserves.total
    if (scenarioParams.dilutionChange !== 0) {
      newReserves += (borrowingBase.reserves.dilution * (scenarioParams.dilutionChange / 100))
    }

    const newNetEligible = newGrossReceivables - newIneligibles
    const newBorrowingBase = newNetEligible * (newAdvanceRate / 100)
    const newAvailable = newBorrowingBase - newReserves - borrowingBase.currentAdvances - borrowingBase.pendingDisbursements

    return {
      grossReceivables: newGrossReceivables,
      ineligibles: newIneligibles,
      netEligible: newNetEligible,
      advanceRate: newAdvanceRate,
      borrowingBase: newBorrowingBase,
      reserves: newReserves,
      available: newAvailable,
      changeInAvailable: newAvailable - borrowingBase.availableToFund,
    }
  }, [scenarioMode, scenarioParams, borrowingBase])

  // Borrowing base waterfall data
  const waterfallData = useMemo(() => [
    { name: 'Gross Receivables', value: borrowingBase.grossReceivables, fill: '#3b82f6' },
    { name: 'Less: Ineligibles', value: -borrowingBase.ineligibles.total, fill: '#ef4444' },
    { name: 'Net Eligible', value: borrowingBase.netEligibleReceivables, fill: '#10b981' },
    { name: 'Less: Reserves', value: -borrowingBase.reserves.total, fill: '#f59e0b' },
    { name: 'Less: Advances', value: -borrowingBase.currentAdvances, fill: '#8b5cf6' },
    { name: 'Available', value: borrowingBase.availableToFund, fill: '#06b6d4' },
  ], [borrowingBase])

  return (
    <div className="min-h-screen">
      {/* Header */}
      <div className="bg-white border-b border-border px-8 py-6">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold text-foreground">Borrowing Base & Availability</h1>
            <p className="text-muted-foreground mt-1">
              Real-time borrowing base calculation and availability analysis
            </p>
          </div>
          <div className="flex items-center gap-3">
            <span className="text-sm text-muted-foreground">
              As of: {formatDate(borrowingBase.calculationDate)}
            </span>
            <button className="btn btn-outline flex items-center gap-2">
              <RefreshCw className="w-4 h-4" />
              Recalculate
            </button>
            <button className="btn btn-outline flex items-center gap-2">
              <Download className="w-4 h-4" />
              Export BBC
            </button>
            <button
              className={cn('btn flex items-center gap-2', scenarioMode ? 'btn-primary' : 'btn-outline')}
              onClick={() => setScenarioMode(!scenarioMode)}
            >
              <Play className="w-4 h-4" />
              What-If Analysis
            </button>
          </div>
        </div>
      </div>

      <div className="p-8 space-y-8">
        {/* Scenario Panel */}
        {scenarioMode && (
          <div className="card p-6 bg-primary/5 border-primary/20">
            <h2 className="text-lg font-semibold mb-4 flex items-center gap-2">
              <Calculator className="w-5 h-5 text-primary" />
              What-If Scenario Builder
            </h2>
            <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
              <div>
                <label className="block text-sm font-medium mb-2">New Client Amount</label>
                <input
                  type="number"
                  className="input"
                  placeholder="$0"
                  value={scenarioParams.newClientAmount || ''}
                  onChange={(e) => setScenarioParams(p => ({ ...p, newClientAmount: Number(e.target.value) }))}
                />
                <p className="text-xs text-muted-foreground mt-1">Add a hypothetical new client</p>
              </div>
              <div>
                <label className="block text-sm font-medium mb-2">Advance Rate Change (%)</label>
                <input
                  type="number"
                  className="input"
                  placeholder="0"
                  value={scenarioParams.advanceRateChange || ''}
                  onChange={(e) => setScenarioParams(p => ({ ...p, advanceRateChange: Number(e.target.value) }))}
                />
                <p className="text-xs text-muted-foreground mt-1">Adjust overall advance rate</p>
              </div>
              <div>
                <label className="block text-sm font-medium mb-2">Dilution Change (%)</label>
                <input
                  type="number"
                  className="input"
                  placeholder="0"
                  value={scenarioParams.dilutionChange || ''}
                  onChange={(e) => setScenarioParams(p => ({ ...p, dilutionChange: Number(e.target.value) }))}
                />
                <p className="text-xs text-muted-foreground mt-1">Impact on dilution reserves</p>
              </div>
              <div className="flex items-end">
                <button
                  className="btn btn-outline w-full"
                  onClick={() => setScenarioParams({ newClientAmount: 0, advanceRateChange: 0, dilutionChange: 0, debtorDefault: '' })}
                >
                  Reset Scenario
                </button>
              </div>
            </div>
            {scenarioImpact && scenarioImpact.changeInAvailable !== 0 && (
              <div className="mt-4 pt-4 border-t border-primary/20">
                <div className="flex items-center gap-4">
                  <span className="text-sm font-medium">Scenario Impact on Availability:</span>
                  <span className={cn(
                    'text-lg font-bold',
                    scenarioImpact.changeInAvailable > 0 ? 'text-success' : 'text-danger'
                  )}>
                    {scenarioImpact.changeInAvailable > 0 ? '+' : ''}{formatCurrency(scenarioImpact.changeInAvailable)}
                  </span>
                  <span className="text-sm text-muted-foreground">
                    New Available: {formatCurrency(scenarioImpact.available)}
                  </span>
                </div>
              </div>
            )}
          </div>
        )}

        {/* Summary Cards */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-6">
          <div className="card p-6">
            <div className="flex items-center justify-between">
              <p className="text-sm text-muted-foreground">Gross Receivables</p>
              <FileText className="w-5 h-5 text-primary" />
            </div>
            <p className="text-2xl font-bold mt-2">{formatCurrency(borrowingBase.grossReceivables)}</p>
          </div>
          <div className="card p-6">
            <div className="flex items-center justify-between">
              <p className="text-sm text-muted-foreground">Total Ineligibles</p>
              <AlertTriangle className="w-5 h-5 text-danger" />
            </div>
            <p className="text-2xl font-bold mt-2 text-danger">({formatCurrency(borrowingBase.ineligibles.total)})</p>
            <p className="text-xs text-muted-foreground mt-1">
              {formatPercent((borrowingBase.ineligibles.total / borrowingBase.grossReceivables) * 100)} of gross
            </p>
          </div>
          <div className="card p-6">
            <div className="flex items-center justify-between">
              <p className="text-sm text-muted-foreground">Net Eligible</p>
              <CheckCircle className="w-5 h-5 text-success" />
            </div>
            <p className="text-2xl font-bold mt-2">{formatCurrency(borrowingBase.netEligibleReceivables)}</p>
            <p className="text-xs text-muted-foreground mt-1">
              @ {formatPercent(borrowingBase.advanceRate)} advance rate
            </p>
          </div>
          <div className="card p-6">
            <div className="flex items-center justify-between">
              <p className="text-sm text-muted-foreground">Current Advances</p>
              <TrendingUp className="w-5 h-5 text-accent" />
            </div>
            <p className="text-2xl font-bold mt-2">{formatCurrency(borrowingBase.currentAdvances)}</p>
            <p className="text-xs text-muted-foreground mt-1">
              + {formatCurrency(borrowingBase.pendingDisbursements)} pending
            </p>
          </div>
          <div className="card p-6 bg-success/5 border-success/20">
            <div className="flex items-center justify-between">
              <p className="text-sm text-muted-foreground">Available to Fund</p>
              <Calculator className="w-5 h-5 text-success" />
            </div>
            <p className="text-2xl font-bold mt-2 text-success">{formatCurrency(borrowingBase.availableToFund)}</p>
            <p className="text-xs text-muted-foreground mt-1">
              After reserves of {formatCurrency(borrowingBase.reserves.total)}
            </p>
          </div>
        </div>

        {/* Charts Row */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Ineligibles Breakdown */}
          <div className="card p-6">
            <div
              className="flex items-center justify-between cursor-pointer"
              onClick={() => setShowIneligibleDetails(!showIneligibleDetails)}
            >
              <h2 className="text-lg font-semibold">Ineligibles Breakdown</h2>
              {showIneligibleDetails ? <ChevronDown className="w-5 h-5" /> : <ChevronRight className="w-5 h-5" />}
            </div>
            {showIneligibleDetails && (
              <>
                <div className="h-64 mt-4">
                  <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                      <Pie
                        data={ineligibleData}
                        cx="50%"
                        cy="50%"
                        innerRadius={50}
                        outerRadius={80}
                        paddingAngle={2}
                        dataKey="value"
                      >
                        {ineligibleData.map((entry, index) => (
                          <Cell key={`cell-${index}`} fill={entry.color} />
                        ))}
                      </Pie>
                      <Tooltip formatter={(value: number) => formatCurrency(value)} />
                    </PieChart>
                  </ResponsiveContainer>
                </div>
                <div className="space-y-2 mt-4">
                  {ineligibleData.map((item) => (
                    <div key={item.name} className="flex items-center justify-between text-sm">
                      <div className="flex items-center gap-2">
                        <div className="w-3 h-3 rounded-full" style={{ backgroundColor: item.color }} />
                        <span>{item.name}</span>
                      </div>
                      <span className="font-medium">{formatCurrency(item.value)}</span>
                    </div>
                  ))}
                  <div className="flex items-center justify-between text-sm font-bold pt-2 border-t">
                    <span>Total Ineligibles</span>
                    <span className="text-danger">{formatCurrency(borrowingBase.ineligibles.total)}</span>
                  </div>
                </div>
              </>
            )}
          </div>

          {/* Reserves Breakdown */}
          <div className="card p-6">
            <div
              className="flex items-center justify-between cursor-pointer"
              onClick={() => setShowReserveDetails(!showReserveDetails)}
            >
              <h2 className="text-lg font-semibold">Reserves Breakdown</h2>
              {showReserveDetails ? <ChevronDown className="w-5 h-5" /> : <ChevronRight className="w-5 h-5" />}
            </div>
            {showReserveDetails && (
              <>
                <div className="h-64 mt-4">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={reserveData} layout="vertical">
                      <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" />
                      <XAxis type="number" tick={{ fontSize: 12 }} tickFormatter={(v) => `$${(v / 1000000).toFixed(1)}M`} />
                      <YAxis type="category" dataKey="name" tick={{ fontSize: 11 }} width={130} />
                      <Tooltip formatter={(value: number) => formatCurrency(value)} />
                      <Bar dataKey="value" fill="#f59e0b" radius={[0, 4, 4, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
                <div className="space-y-2 mt-4">
                  {reserveData.map((item, idx) => (
                    <div key={item.name} className="flex items-center justify-between text-sm">
                      <span>{item.name}</span>
                      <span className="font-medium">{formatCurrency(item.value)}</span>
                    </div>
                  ))}
                  <div className="flex items-center justify-between text-sm font-bold pt-2 border-t">
                    <span>Total Reserves</span>
                    <span className="text-warning">{formatCurrency(borrowingBase.reserves.total)}</span>
                  </div>
                </div>
              </>
            )}
          </div>
        </div>

        {/* Detailed Calculation */}
        <div className="card">
          <div className="p-6 border-b border-border">
            <h2 className="text-lg font-semibold">Borrowing Base Certificate Detail</h2>
          </div>
          <div className="p-6">
            <table className="w-full">
              <tbody>
                <tr className="border-b">
                  <td className="py-3 font-medium">Gross Receivables</td>
                  <td className="py-3 text-right font-bold">{formatCurrency(borrowingBase.grossReceivables)}</td>
                </tr>
                <tr className="border-b">
                  <td className="py-3 pl-4 text-muted-foreground">Less: Over-Age Receivables (&gt;90 days)</td>
                  <td className="py-3 text-right text-danger">({formatCurrency(borrowingBase.ineligibles.overAge)})</td>
                </tr>
                <tr className="border-b">
                  <td className="py-3 pl-4 text-muted-foreground">Less: Cross-Aged Invoices</td>
                  <td className="py-3 text-right text-danger">({formatCurrency(borrowingBase.ineligibles.crossAged)})</td>
                </tr>
                <tr className="border-b">
                  <td className="py-3 pl-4 text-muted-foreground">Less: Concentration Excess</td>
                  <td className="py-3 text-right text-danger">({formatCurrency(borrowingBase.ineligibles.concentrationExcess)})</td>
                </tr>
                <tr className="border-b">
                  <td className="py-3 pl-4 text-muted-foreground">Less: Disputed Invoices</td>
                  <td className="py-3 text-right text-danger">({formatCurrency(borrowingBase.ineligibles.disputed)})</td>
                </tr>
                <tr className="border-b">
                  <td className="py-3 pl-4 text-muted-foreground">Less: Unapproved Debtors</td>
                  <td className="py-3 text-right text-danger">({formatCurrency(borrowingBase.ineligibles.unapprovedDebtors)})</td>
                </tr>
                <tr className="border-b">
                  <td className="py-3 pl-4 text-muted-foreground">Less: Other Ineligibles</td>
                  <td className="py-3 text-right text-danger">
                    ({formatCurrency(
                      borrowingBase.ineligibles.relatedParty +
                      borrowingBase.ineligibles.government +
                      borrowingBase.ineligibles.international +
                      borrowingBase.ineligibles.contraAccounts +
                      borrowingBase.ineligibles.progressBillings
                    )})
                  </td>
                </tr>
                <tr className="border-b bg-muted/30">
                  <td className="py-3 font-bold">Net Eligible Receivables</td>
                  <td className="py-3 text-right font-bold">{formatCurrency(borrowingBase.netEligibleReceivables)}</td>
                </tr>
                <tr className="border-b">
                  <td className="py-3 pl-4 text-muted-foreground">Advance Rate Applied</td>
                  <td className="py-3 text-right">{formatPercent(borrowingBase.advanceRate)}</td>
                </tr>
                <tr className="border-b bg-muted/30">
                  <td className="py-3 font-bold">Borrowing Base Amount</td>
                  <td className="py-3 text-right font-bold">{formatCurrency(borrowingBase.borrowingBaseAmount)}</td>
                </tr>
                <tr className="border-b">
                  <td className="py-3 pl-4 text-muted-foreground">Less: Dilution Reserve</td>
                  <td className="py-3 text-right text-warning">({formatCurrency(borrowingBase.reserves.dilution)})</td>
                </tr>
                <tr className="border-b">
                  <td className="py-3 pl-4 text-muted-foreground">Less: Other Reserves</td>
                  <td className="py-3 text-right text-warning">
                    ({formatCurrency(
                      borrowingBase.reserves.crossAging +
                      borrowingBase.reserves.concentration +
                      borrowingBase.reserves.warranty +
                      borrowingBase.reserves.discretionary
                    )})
                  </td>
                </tr>
                <tr className="border-b">
                  <td className="py-3 pl-4 text-muted-foreground">Less: Current Advances Outstanding</td>
                  <td className="py-3 text-right text-accent">({formatCurrency(borrowingBase.currentAdvances)})</td>
                </tr>
                <tr className="border-b">
                  <td className="py-3 pl-4 text-muted-foreground">Less: Pending Disbursements</td>
                  <td className="py-3 text-right text-accent">({formatCurrency(borrowingBase.pendingDisbursements)})</td>
                </tr>
                <tr className="bg-success/10">
                  <td className="py-4 font-bold text-lg">Available to Fund</td>
                  <td className="py-4 text-right font-bold text-lg text-success">{formatCurrency(borrowingBase.availableToFund)}</td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  )
}
