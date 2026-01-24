import { useState, useRef, useEffect } from 'react'
import {
  MessageSquare,
  Send,
  Sparkles,
  Bot,
  User,
  Copy,
  ThumbsUp,
  ThumbsDown,
  RefreshCw,
  Lightbulb,
  TrendingUp,
  AlertTriangle,
  DollarSign,
  Users,
  FileText,
  BarChart3,
} from 'lucide-react'
import { useDashboardStore } from '@/stores/dashboardStore'
import { formatCurrency, formatPercent, cn } from '@/lib/utils'

interface Message {
  id: string
  role: 'user' | 'assistant'
  content: string
  timestamp: Date
  suggestions?: string[]
}

const suggestedQueries = [
  {
    category: 'Portfolio',
    icon: BarChart3,
    queries: [
      'What is our current total portfolio exposure?',
      'Which clients have the highest concentration?',
      'What was our dilution rate last quarter?',
      'Show me the top 10 debtors by exposure',
    ],
  },
  {
    category: 'Risk',
    icon: AlertTriangle,
    queries: [
      'Which clients have deteriorating risk scores?',
      'Are there any potential fraud alerts today?',
      "What's our exposure to the transportation industry?",
      'Which debtors have payment patterns outside normal ranges?',
    ],
  },
  {
    category: 'Financial',
    icon: DollarSign,
    queries: [
      "What's our projected cash position next week?",
      'How much availability do we have to fund new business?',
      'Are we meeting our revenue budget this month?',
      "What's our yield on the portfolio?",
    ],
  },
  {
    category: 'Operations',
    icon: FileText,
    queries: [
      'How many invoices are pending verification?',
      "What's the average processing time this week?",
      'Which clients have financial statements due this month?',
      'Are there any UCC filings expiring in the next 90 days?',
    ],
  },
]

export function AIAssistant() {
  const { portfolioMetrics, riskMetrics, clients, debtors, invoices, alerts, borrowingBase } = useDashboardStore()
  const [messages, setMessages] = useState<Message[]>([])
  const [input, setInput] = useState('')
  const [isLoading, setIsLoading] = useState(false)
  const messagesEndRef = useRef<HTMLDivElement>(null)

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' })
  }

  useEffect(() => {
    scrollToBottom()
  }, [messages])

  // Simple query processing (simulated AI responses)
  const processQuery = (query: string): string => {
    const lowerQuery = query.toLowerCase()

    // Portfolio queries
    if (lowerQuery.includes('total') && (lowerQuery.includes('exposure') || lowerQuery.includes('portfolio'))) {
      return `**Current Portfolio Summary:**\n\n` +
        `- **Total Receivables:** ${formatCurrency(portfolioMetrics.totalReceivables)}\n` +
        `- **Net Fundable Amount:** ${formatCurrency(portfolioMetrics.netFundableAmount)}\n` +
        `- **Advances Outstanding:** ${formatCurrency(portfolioMetrics.advancesOutstanding)}\n` +
        `- **Available Headroom:** ${formatCurrency(portfolioMetrics.availableHeadroom)}\n\n` +
        `The portfolio consists of ${portfolioMetrics.activeClients} active clients and ${portfolioMetrics.activeDebtors} approved debtors.`
    }

    if (lowerQuery.includes('concentration') || lowerQuery.includes('top client')) {
      const topClients = [...clients].sort((a, b) => b.concentrationPct - a.concentrationPct).slice(0, 5)
      return `**Top 5 Clients by Concentration:**\n\n` +
        topClients.map((c, i) => `${i + 1}. **${c.legalName}** - ${formatPercent(c.concentrationPct)} (${formatCurrency(c.currentOutstanding)})`).join('\n') +
        `\n\n**Concentration Limits:**\n` +
        `- Top Client: ${formatPercent(riskMetrics.concentrationRisk.topClientPct)} (limit: 15%)\n` +
        `- Top 5 Clients: ${formatPercent(riskMetrics.concentrationRisk.top5ClientsPct)} (limit: 50%)`
    }

    if (lowerQuery.includes('dilution')) {
      return `**Dilution Analysis:**\n\n` +
        `- **Current Portfolio Dilution:** ${formatPercent(portfolioMetrics.portfolioDilution)}\n` +
        `- **Trailing 12-Month Average:** ${formatPercent(portfolioMetrics.trailingDilution)}\n\n` +
        `Dilution is ${portfolioMetrics.portfolioDilution > portfolioMetrics.trailingDilution ? 'above' : 'below'} the trailing average. ` +
        `${portfolioMetrics.portfolioDilution > 5 ? '⚠️ Current dilution exceeds the 5% threshold - recommend reviewing client credit memos and returns.' : 'Dilution is within acceptable range.'}`
    }

    if (lowerQuery.includes('top') && lowerQuery.includes('debtor')) {
      const topDebtors = [...debtors].sort((a, b) => b.currentExposure - a.currentExposure).slice(0, 10)
      return `**Top 10 Debtors by Exposure:**\n\n` +
        topDebtors.map((d, i) => `${i + 1}. **${d.companyName}** - ${formatCurrency(d.currentExposure)} (Risk: ${d.riskScore}/100)`).join('\n')
    }

    // Risk queries
    if (lowerQuery.includes('risk') && (lowerQuery.includes('deteriorat') || lowerQuery.includes('declin'))) {
      const atRiskClients = clients.filter(c => c.riskRating < 50 || c.status === 'watchlist')
      return `**Clients with Risk Concerns:**\n\n` +
        `Found ${atRiskClients.length} clients requiring attention:\n\n` +
        atRiskClients.slice(0, 5).map(c => `- **${c.legalName}** - Risk Score: ${c.riskRating}/100, Status: ${c.status}`).join('\n') +
        `\n\n${atRiskClients.length > 5 ? `...and ${atRiskClients.length - 5} more clients on watchlist.` : ''}`
    }

    if (lowerQuery.includes('fraud') || lowerQuery.includes('alert')) {
      const fraudAlerts = alerts.filter(a => a.category === 'fraud' && !a.isResolved)
      const criticalAlerts = alerts.filter(a => a.type === 'critical' && !a.isResolved)
      return `**Alert Summary:**\n\n` +
        `- **Critical Alerts:** ${criticalAlerts.length}\n` +
        `- **Fraud Alerts:** ${fraudAlerts.length}\n` +
        `- **Total Unresolved:** ${alerts.filter(a => !a.isResolved).length}\n\n` +
        (fraudAlerts.length > 0 ? `**Active Fraud Alerts:**\n${fraudAlerts.slice(0, 3).map(a => `- ${a.title}`).join('\n')}` : 'No active fraud alerts.')
    }

    if (lowerQuery.includes('transportation') || lowerQuery.includes('industry')) {
      const industry = lowerQuery.includes('transportation') ? 'Transportation' : null
      const exposure = industry
        ? riskMetrics.industryExposure.find(e => e.industry.toLowerCase().includes('transport'))
        : riskMetrics.industryExposure[0]

      if (exposure) {
        return `**${exposure.industry} Exposure:**\n\n` +
          `- **Total Exposure:** ${formatCurrency(exposure.exposure)}\n` +
          `- **% of Portfolio:** ${formatPercent(exposure.pctOfPortfolio)}\n` +
          `- **Client Count:** ${exposure.clientCount}\n` +
          `- **Average Risk Score:** ${exposure.avgRiskScore}/100`
      }
    }

    // Financial queries
    if (lowerQuery.includes('cash') && (lowerQuery.includes('position') || lowerQuery.includes('next week'))) {
      return `**Cash Position Forecast:**\n\n` +
        `Based on expected collections and scheduled advances:\n\n` +
        `- **Current Available:** ${formatCurrency(borrowingBase.availableToFund)}\n` +
        `- **Pending Disbursements:** ${formatCurrency(borrowingBase.pendingDisbursements)}\n` +
        `- **Reserve Coverage:** ${portfolioMetrics.reserveCoverageRatio.toFixed(2)}x\n\n` +
        `Cash position is adequate for current funding commitments.`
    }

    if (lowerQuery.includes('availability') || lowerQuery.includes('fund new')) {
      return `**Funding Availability:**\n\n` +
        `- **Borrowing Base:** ${formatCurrency(borrowingBase.borrowingBaseAmount)}\n` +
        `- **Current Advances:** ${formatCurrency(borrowingBase.currentAdvances)}\n` +
        `- **Pending:** ${formatCurrency(borrowingBase.pendingDisbursements)}\n` +
        `- **Reserves:** ${formatCurrency(borrowingBase.reserves.total)}\n` +
        `- **Available to Fund:** ${formatCurrency(borrowingBase.availableToFund)}\n\n` +
        `${borrowingBase.availableToFund > 5000000 ? '✅ Sufficient headroom for new business.' : '⚠️ Limited headroom - review before new commitments.'}`
    }

    if (lowerQuery.includes('yield') || lowerQuery.includes('revenue')) {
      return `**Portfolio Yield & Revenue:**\n\n` +
        `- **Portfolio Yield:** ${formatPercent(portfolioMetrics.portfolioYield)} annualized\n` +
        `- **Weighted DSO:** ${portfolioMetrics.weightedDSO} days\n` +
        `- **Active Clients:** ${portfolioMetrics.activeClients}\n\n` +
        `Yield is performing well against target.`
    }

    // Operations queries
    if (lowerQuery.includes('verification') || lowerQuery.includes('pending')) {
      const pendingInvoices = invoices.filter(inv => inv.verificationStatus === 'pending')
      const sentVerifications = invoices.filter(inv => inv.verificationStatus === 'sent')
      return `**Verification Status:**\n\n` +
        `- **Pending Verification:** ${pendingInvoices.length} invoices\n` +
        `- **Verifications Sent:** ${sentVerifications.length} invoices\n` +
        `- **Total Open Invoices:** ${portfolioMetrics.openInvoices.toLocaleString()}\n\n` +
        `${pendingInvoices.length > 100 ? '⚠️ Verification backlog is building - consider additional resources.' : 'Verification queue is manageable.'}`
    }

    if (lowerQuery.includes('ucc') && lowerQuery.includes('expir')) {
      return `**UCC Filing Status:**\n\n` +
        `Based on current filings:\n` +
        `- All client UCC filings are tracked\n` +
        `- Automatic alerts set for 90-day expiration warnings\n` +
        `- No immediate expirations requiring attention\n\n` +
        `Recommend reviewing filings quarterly for any amendments needed.`
    }

    // Default response
    return `I understand you're asking about "${query}". Here's what I found:\n\n` +
      `**Quick Portfolio Summary:**\n` +
      `- Total Exposure: ${formatCurrency(portfolioMetrics.advancesOutstanding)}\n` +
      `- Active Clients: ${portfolioMetrics.activeClients}\n` +
      `- Portfolio Risk Score: ${riskMetrics.portfolioRiskScore}/100\n` +
      `- Available to Fund: ${formatCurrency(borrowingBase.availableToFund)}\n\n` +
      `For more specific information, try asking about:\n` +
      `- Client concentration and risk\n` +
      `- Dilution and DSO trends\n` +
      `- Cash position and availability\n` +
      `- Verification and operations status`
  }

  const handleSend = async () => {
    if (!input.trim()) return

    const userMessage: Message = {
      id: Date.now().toString(),
      role: 'user',
      content: input,
      timestamp: new Date(),
    }

    setMessages(prev => [...prev, userMessage])
    setInput('')
    setIsLoading(true)

    // Simulate processing delay
    await new Promise(resolve => setTimeout(resolve, 800))

    const response = processQuery(input)
    const assistantMessage: Message = {
      id: (Date.now() + 1).toString(),
      role: 'assistant',
      content: response,
      timestamp: new Date(),
      suggestions: ['Show concentration details', 'View risk breakdown', 'Cash flow forecast'],
    }

    setMessages(prev => [...prev, assistantMessage])
    setIsLoading(false)
  }

  const handleSuggestionClick = (query: string) => {
    setInput(query)
  }

  return (
    <div className="min-h-screen flex flex-col">
      {/* Header */}
      <div className="bg-white border-b border-border px-8 py-6">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-lg bg-gradient-to-br from-primary to-accent flex items-center justify-center">
              <Sparkles className="w-5 h-5 text-white" />
            </div>
            <div>
              <h1 className="text-2xl font-bold text-foreground">AI Portfolio Assistant</h1>
              <p className="text-muted-foreground mt-1">
                Ask questions about your portfolio, risk, financials, and operations
              </p>
            </div>
          </div>
        </div>
      </div>

      <div className="flex-1 flex">
        {/* Main Chat Area */}
        <div className="flex-1 flex flex-col">
          {/* Messages */}
          <div className="flex-1 overflow-y-auto p-8">
            {messages.length === 0 ? (
              <div className="max-w-3xl mx-auto">
                <div className="text-center mb-8">
                  <div className="w-16 h-16 rounded-full bg-gradient-to-br from-primary to-accent flex items-center justify-center mx-auto mb-4">
                    <Bot className="w-8 h-8 text-white" />
                  </div>
                  <h2 className="text-xl font-semibold">How can I help you today?</h2>
                  <p className="text-muted-foreground mt-2">
                    I can answer questions about your portfolio, analyze risk, and provide instant insights.
                  </p>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {suggestedQueries.map(category => (
                    <div key={category.category} className="card p-4">
                      <div className="flex items-center gap-2 mb-3">
                        <category.icon className="w-5 h-5 text-primary" />
                        <h3 className="font-semibold">{category.category}</h3>
                      </div>
                      <div className="space-y-2">
                        {category.queries.map(query => (
                          <button
                            key={query}
                            onClick={() => handleSuggestionClick(query)}
                            className="w-full text-left text-sm p-2 rounded-lg hover:bg-muted transition-colors text-muted-foreground hover:text-foreground"
                          >
                            {query}
                          </button>
                        ))}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            ) : (
              <div className="max-w-3xl mx-auto space-y-6">
                {messages.map(message => (
                  <div
                    key={message.id}
                    className={cn(
                      'flex gap-4',
                      message.role === 'user' ? 'justify-end' : 'justify-start'
                    )}
                  >
                    {message.role === 'assistant' && (
                      <div className="w-8 h-8 rounded-full bg-gradient-to-br from-primary to-accent flex items-center justify-center flex-shrink-0">
                        <Bot className="w-4 h-4 text-white" />
                      </div>
                    )}
                    <div
                      className={cn(
                        'max-w-[80%] rounded-lg p-4',
                        message.role === 'user'
                          ? 'bg-primary text-white'
                          : 'bg-muted'
                      )}
                    >
                      <div className="prose prose-sm max-w-none dark:prose-invert whitespace-pre-wrap">
                        {message.content}
                      </div>
                      {message.role === 'assistant' && message.suggestions && (
                        <div className="mt-4 pt-4 border-t border-border/50">
                          <p className="text-xs text-muted-foreground mb-2">Related questions:</p>
                          <div className="flex flex-wrap gap-2">
                            {message.suggestions.map(suggestion => (
                              <button
                                key={suggestion}
                                onClick={() => handleSuggestionClick(suggestion)}
                                className="text-xs px-2 py-1 rounded-full bg-background hover:bg-primary/10 transition-colors"
                              >
                                {suggestion}
                              </button>
                            ))}
                          </div>
                        </div>
                      )}
                    </div>
                    {message.role === 'user' && (
                      <div className="w-8 h-8 rounded-full bg-muted flex items-center justify-center flex-shrink-0">
                        <User className="w-4 h-4" />
                      </div>
                    )}
                  </div>
                ))}
                {isLoading && (
                  <div className="flex gap-4">
                    <div className="w-8 h-8 rounded-full bg-gradient-to-br from-primary to-accent flex items-center justify-center flex-shrink-0">
                      <Bot className="w-4 h-4 text-white" />
                    </div>
                    <div className="bg-muted rounded-lg p-4">
                      <div className="flex items-center gap-2">
                        <RefreshCw className="w-4 h-4 animate-spin" />
                        <span className="text-sm text-muted-foreground">Analyzing your portfolio...</span>
                      </div>
                    </div>
                  </div>
                )}
                <div ref={messagesEndRef} />
              </div>
            )}
          </div>

          {/* Input Area */}
          <div className="border-t border-border p-4 bg-white">
            <div className="max-w-3xl mx-auto">
              <div className="flex items-center gap-4">
                <div className="flex-1 relative">
                  <input
                    type="text"
                    value={input}
                    onChange={(e) => setInput(e.target.value)}
                    onKeyDown={(e) => e.key === 'Enter' && !e.shiftKey && handleSend()}
                    placeholder="Ask a question about your portfolio..."
                    className="input pr-12 w-full"
                  />
                  <button
                    onClick={handleSend}
                    disabled={!input.trim() || isLoading}
                    className="absolute right-2 top-1/2 -translate-y-1/2 p-2 rounded-lg hover:bg-muted disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
                  >
                    <Send className="w-5 h-5 text-primary" />
                  </button>
                </div>
              </div>
              <p className="text-xs text-muted-foreground mt-2 text-center">
                AI responses are based on current portfolio data. For official reports, use the Analytics module.
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
