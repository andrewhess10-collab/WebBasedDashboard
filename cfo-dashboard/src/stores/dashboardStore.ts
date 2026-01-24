import { create } from 'zustand'
import { sampleData } from '@/data/sampleData'
import type {
  Client,
  Debtor,
  Invoice,
  Alert,
  Transaction,
  CashFlowForecast,
  BorrowingBase,
  UCCFiling,
  FieldExam,
  FeeSchedule,
  PortfolioMetrics,
  RiskMetrics,
  DashboardFilter,
} from '@/types'

interface DashboardState {
  // Data
  clients: Client[]
  debtors: Debtor[]
  invoices: Invoice[]
  alerts: Alert[]
  transactions: Transaction[]
  cashFlowForecast: CashFlowForecast[]
  borrowingBase: BorrowingBase
  uccFilings: UCCFiling[]
  fieldExams: FieldExam[]
  feeSchedules: FeeSchedule[]
  portfolioMetrics: PortfolioMetrics
  riskMetrics: RiskMetrics

  // UI State
  sidebarCollapsed: boolean
  darkMode: boolean
  currentFilter: DashboardFilter
  selectedClientId: string | null
  selectedDebtorId: string | null
  searchQuery: string

  // Actions
  setSidebarCollapsed: (collapsed: boolean) => void
  toggleDarkMode: () => void
  setFilter: (filter: Partial<DashboardFilter>) => void
  resetFilter: () => void
  setSelectedClient: (id: string | null) => void
  setSelectedDebtor: (id: string | null) => void
  setSearchQuery: (query: string) => void
  markAlertAsRead: (id: string) => void
  resolveAlert: (id: string, resolvedBy: string) => void

  // Computed getters
  getClientById: (id: string) => Client | undefined
  getDebtorById: (id: string) => Debtor | undefined
  getInvoicesByClient: (clientId: string) => Invoice[]
  getInvoicesByDebtor: (debtorId: string) => Invoice[]
  getAlertsByType: (type: Alert['type']) => Alert[]
  getUnreadAlerts: () => Alert[]
  getTopClients: (count: number) => Client[]
  getTopDebtors: (count: number) => Debtor[]
  getRecentTransactions: (count: number) => Transaction[]
}

const defaultFilter: DashboardFilter = {
  dateRange: 'month',
  startDate: null,
  endDate: null,
  clientIds: [],
  industries: [],
  riskLevels: [],
  statuses: [],
}

export const useDashboardStore = create<DashboardState>((set, get) => ({
  // Initialize with sample data
  clients: sampleData.clients,
  debtors: sampleData.debtors,
  invoices: sampleData.invoices,
  alerts: sampleData.alerts,
  transactions: sampleData.transactions,
  cashFlowForecast: sampleData.cashFlowForecast,
  borrowingBase: sampleData.borrowingBase,
  uccFilings: sampleData.uccFilings,
  fieldExams: sampleData.fieldExams,
  feeSchedules: sampleData.feeSchedules,
  portfolioMetrics: sampleData.portfolioMetrics,
  riskMetrics: sampleData.riskMetrics,

  // UI State
  sidebarCollapsed: false,
  darkMode: false,
  currentFilter: defaultFilter,
  selectedClientId: null,
  selectedDebtorId: null,
  searchQuery: '',

  // Actions
  setSidebarCollapsed: (collapsed) => set({ sidebarCollapsed: collapsed }),

  toggleDarkMode: () => set((state) => {
    const newDarkMode = !state.darkMode
    if (newDarkMode) {
      document.documentElement.classList.add('dark')
    } else {
      document.documentElement.classList.remove('dark')
    }
    return { darkMode: newDarkMode }
  }),

  setFilter: (filter) => set((state) => ({
    currentFilter: { ...state.currentFilter, ...filter }
  })),

  resetFilter: () => set({ currentFilter: defaultFilter }),

  setSelectedClient: (id) => set({ selectedClientId: id }),

  setSelectedDebtor: (id) => set({ selectedDebtorId: id }),

  setSearchQuery: (query) => set({ searchQuery: query }),

  markAlertAsRead: (id) => set((state) => ({
    alerts: state.alerts.map((alert) =>
      alert.id === id ? { ...alert, isRead: true } : alert
    )
  })),

  resolveAlert: (id, resolvedBy) => set((state) => ({
    alerts: state.alerts.map((alert) =>
      alert.id === id
        ? { ...alert, isResolved: true, resolvedBy, resolvedAt: new Date().toISOString() }
        : alert
    )
  })),

  // Computed getters
  getClientById: (id) => get().clients.find((c) => c.id === id),

  getDebtorById: (id) => get().debtors.find((d) => d.id === id),

  getInvoicesByClient: (clientId) =>
    get().invoices.filter((inv) => inv.clientId === clientId),

  getInvoicesByDebtor: (debtorId) =>
    get().invoices.filter((inv) => inv.debtorId === debtorId),

  getAlertsByType: (type) =>
    get().alerts.filter((alert) => alert.type === type),

  getUnreadAlerts: () =>
    get().alerts.filter((alert) => !alert.isRead),

  getTopClients: (count) =>
    [...get().clients]
      .sort((a, b) => b.currentOutstanding - a.currentOutstanding)
      .slice(0, count),

  getTopDebtors: (count) =>
    [...get().debtors]
      .sort((a, b) => b.currentExposure - a.currentExposure)
      .slice(0, count),

  getRecentTransactions: (count) =>
    [...get().transactions]
      .sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime())
      .slice(0, count),
}))
