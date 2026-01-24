// Core entity types for the CFO Portfolio Dashboard

export interface Client {
  id: string
  legalName: string
  dba: string
  ein: string
  naicsCode: string
  industry: string
  industryCategory: string
  facilityType: 'recourse' | 'non-recourse'
  advanceRate: number
  facilityLimit: number
  currentUtilization: number
  currentOutstanding: number
  tenure: number // months
  lifetimeVolume: number
  profitabilityScore: number
  riskRating: number // 0-100
  externalCreditScore: number
  status: 'active' | 'watchlist' | 'inactive' | 'suspended'
  address: Address
  contacts: Contact[]
  covenants: Covenant[]
  createdAt: string
  lastReviewDate: string
  nextReviewDate: string
  dilutionRate: number
  historicalDilution: MonthlyData[]
  dso: number
  historicalDSO: MonthlyData[]
  paymentVelocity: number
  concentrationPct: number
  revenueContributionYTD: number
  revenueContributionMTD: number
  revenueContributionAllTime: number
  creditLimitUtilization: number
  avgAdvanceRateUtilized: number
}

export interface Debtor {
  id: string
  companyName: string
  dba: string
  address: Address
  creditLimit: number
  currentExposure: number
  paymentScore: number // 0-100
  avgDaysToPay: number
  paymentTerms: number
  consistencyScore: number
  disputeCount: number
  shortPayCount: number
  riskScore: number // 0-100
  dnbRating: string
  experianScore: number
  industry: string
  status: 'approved' | 'watchlist' | 'unapproved' | 'suspended'
  crossClientExposure: number
  clientIds: string[]
  lastPaymentDate: string
  createdAt: string
  paymentHistory: PaymentRecord[]
}

export interface Invoice {
  id: string
  invoiceNumber: string
  clientId: string
  debtorId: string
  amount: number
  fundedAmount: number
  advanceRate: number
  invoiceDate: string
  dueDate: string
  age: number
  status: 'pending' | 'verified' | 'funded' | 'partial' | 'paid' | 'disputed' | 'ineligible' | 'charged-off'
  verificationStatus: 'pending' | 'sent' | 'confirmed' | 'disputed' | 'unverified'
  verificationDate: string | null
  eligibilityStatus: 'eligible' | 'ineligible' | 'partial'
  ineligibilityReasons: string[]
  paymentAmount: number
  paymentDate: string | null
  dilution: number
  creditMemoAmount: number
  supportingDocs: string[]
  createdAt: string
}

export interface Address {
  street: string
  city: string
  state: string
  zip: string
  country: string
}

export interface Contact {
  id: string
  name: string
  title: string
  email: string
  phone: string
  isPrimary: boolean
  role: 'owner' | 'controller' | 'ap' | 'ar' | 'operations' | 'other'
}

export interface Covenant {
  id: string
  type: 'financial' | 'operational' | 'reporting'
  name: string
  threshold: number
  currentValue: number
  comparisonOperator: 'gte' | 'lte' | 'eq'
  status: 'compliant' | 'warning' | 'breach'
  frequency: 'monthly' | 'quarterly' | 'annually'
  lastChecked: string
}

export interface MonthlyData {
  month: string
  value: number
}

export interface PaymentRecord {
  date: string
  amount: number
  invoiceId: string
  daysToPayFromDue: number
}

export interface Alert {
  id: string
  type: 'critical' | 'warning' | 'info'
  category: 'fraud' | 'covenant' | 'concentration' | 'payment' | 'verification' | 'compliance' | 'risk'
  title: string
  message: string
  entityType: 'client' | 'debtor' | 'invoice' | 'system'
  entityId: string | null
  timestamp: string
  isRead: boolean
  isResolved: boolean
  resolvedBy: string | null
  resolvedAt: string | null
}

export interface CashFlowForecast {
  date: string
  expectedCollections: number
  scheduledAdvances: number
  operatingExpenses: number
  netCashFlow: number
  cumulativePosition: number
}

export interface BorrowingBase {
  calculationDate: string
  grossReceivables: number
  ineligibles: IneligibleBreakdown
  netEligibleReceivables: number
  advanceRate: number
  borrowingBaseAmount: number
  currentAdvances: number
  pendingDisbursements: number
  availableToFund: number
  reserves: ReserveBreakdown
}

export interface IneligibleBreakdown {
  overAge: number
  crossAged: number
  concentrationExcess: number
  disputed: number
  relatedParty: number
  government: number
  international: number
  contraAccounts: number
  progressBillings: number
  unapprovedDebtors: number
  total: number
}

export interface ReserveBreakdown {
  dilution: number
  crossAging: number
  concentration: number
  warranty: number
  discretionary: number
  total: number
}

export interface Transaction {
  id: string
  type: 'advance' | 'collection' | 'fee' | 'adjustment' | 'reserve'
  clientId: string
  debtorId: string | null
  invoiceId: string | null
  amount: number
  date: string
  description: string
  status: 'pending' | 'completed' | 'reversed'
  reference: string
}

export interface FeeSchedule {
  id: string
  clientId: string
  feeType: 'factoring' | 'wire' | 'ach' | 'verification' | 'dueDiligence' | 'termination' | 'late'
  rate: number
  rateType: 'flat' | 'percent' | 'tiered' | 'perDiem'
  tiers: FeeTier[]
  minimumFee: number
  effectiveDate: string
  expirationDate: string | null
}

export interface FeeTier {
  minVolume: number
  maxVolume: number
  rate: number
}

export interface UCCFiling {
  id: string
  clientId: string
  filingNumber: string
  filingState: string
  filingDate: string
  expirationDate: string
  status: 'active' | 'expired' | 'terminated' | 'amended'
  collateralDescription: string
  amendmentDate: string | null
}

export interface FieldExam {
  id: string
  clientId: string
  examType: 'initial' | 'annual' | 'targeted'
  scheduledDate: string
  completedDate: string | null
  examiner: string
  status: 'scheduled' | 'in-progress' | 'completed' | 'findings'
  findings: ExamFinding[]
  nextScheduledDate: string
}

export interface ExamFinding {
  id: string
  severity: 'critical' | 'major' | 'minor' | 'observation'
  category: string
  description: string
  remediation: string
  status: 'open' | 'in-progress' | 'resolved'
  dueDate: string
  resolvedDate: string | null
}

export interface PortfolioMetrics {
  totalReceivables: number
  netFundableAmount: number
  advancesOutstanding: number
  availableHeadroom: number
  portfolioYield: number
  weightedDSO: number
  portfolioDilution: number
  trailingDilution: number
  delinquencyRate30: number
  delinquencyRate60: number
  delinquencyRate90Plus: number
  reserveCoverageRatio: number
  totalClients: number
  activeClients: number
  totalDebtors: number
  activeDebtors: number
  totalInvoices: number
  openInvoices: number
}

export interface RiskMetrics {
  portfolioRiskScore: number
  highRiskClientCount: number
  watchlistClientCount: number
  fraudAlertsCount: number
  concentrationRisk: ConcentrationRisk
  industryExposure: IndustryExposure[]
  geographicExposure: GeographicExposure[]
}

export interface ConcentrationRisk {
  topClientPct: number
  top5ClientsPct: number
  top10ClientsPct: number
  topDebtorPct: number
  top5DebtorsPct: number
  top10DebtorsPct: number
  topIndustryPct: number
}

export interface IndustryExposure {
  industry: string
  exposure: number
  pctOfPortfolio: number
  clientCount: number
  avgRiskScore: number
}

export interface GeographicExposure {
  state: string
  exposure: number
  pctOfPortfolio: number
  clientCount: number
}

export interface User {
  id: string
  name: string
  email: string
  role: 'cfo' | 'portfolio_manager' | 'operations' | 'collections' | 'readonly'
  permissions: string[]
  lastLogin: string
}

export interface DashboardFilter {
  dateRange: 'day' | 'week' | 'month' | 'quarter' | 'year' | 'custom'
  startDate: string | null
  endDate: string | null
  clientIds: string[]
  industries: string[]
  riskLevels: string[]
  statuses: string[]
}

export interface ChartData {
  labels: string[]
  datasets: {
    label: string
    data: number[]
    backgroundColor?: string | string[]
    borderColor?: string
    fill?: boolean
  }[]
}

export interface TableColumn<T> {
  key: keyof T | string
  header: string
  sortable?: boolean
  filterable?: boolean
  render?: (value: unknown, row: T) => React.ReactNode
  width?: string
  align?: 'left' | 'center' | 'right'
}

export interface PaginationState {
  page: number
  pageSize: number
  total: number
}

export interface SortState {
  column: string
  direction: 'asc' | 'desc'
}

export type QueryType =
  | 'portfolio_overview'
  | 'client_details'
  | 'debtor_details'
  | 'risk_assessment'
  | 'financial_metrics'
  | 'cash_position'
  | 'compliance_status'
  | 'operations_status'
