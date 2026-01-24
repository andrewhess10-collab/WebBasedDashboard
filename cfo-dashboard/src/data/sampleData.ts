import type { Client, Debtor, Invoice, Alert, Transaction, CashFlowForecast, BorrowingBase, UCCFiling, FieldExam, FeeSchedule, PortfolioMetrics, RiskMetrics, MonthlyData } from '@/types'

// Helper functions to generate realistic data
const generateId = () => Math.random().toString(36).substring(2, 15)

const randomBetween = (min: number, max: number) => Math.floor(Math.random() * (max - min + 1)) + min

const randomFloat = (min: number, max: number, decimals: number = 2) =>
  parseFloat((Math.random() * (max - min) + min).toFixed(decimals))

const randomDate = (start: Date, end: Date) => {
  return new Date(start.getTime() + Math.random() * (end.getTime() - start.getTime()))
}

const formatDateStr = (date: Date) => date.toISOString().split('T')[0]

const randomFromArray = <T>(arr: readonly T[]): T => arr[Math.floor(Math.random() * arr.length)]

// Industry data
const industries = [
  { name: 'Transportation & Freight', naics: '484', category: 'Transportation' },
  { name: 'Staffing & Employment Services', naics: '561', category: 'Services' },
  { name: 'Manufacturing - Metal Products', naics: '332', category: 'Manufacturing' },
  { name: 'Manufacturing - Machinery', naics: '333', category: 'Manufacturing' },
  { name: 'Wholesale Trade - Durable Goods', naics: '423', category: 'Wholesale' },
  { name: 'Wholesale Trade - Nondurable Goods', naics: '424', category: 'Wholesale' },
  { name: 'Construction - Specialty Trade', naics: '238', category: 'Construction' },
  { name: 'Professional Services', naics: '541', category: 'Services' },
  { name: 'Healthcare Services', naics: '621', category: 'Healthcare' },
  { name: 'Food & Beverage Distribution', naics: '311', category: 'Distribution' },
]

const companyNames = [
  'Apex Logistics', 'Summit Staffing Solutions', 'Precision Metal Works', 'Atlantic Freight Lines',
  'Valley Manufacturing Co', 'Midwest Distribution Partners', 'Coastal Carriers Inc', 'Premier Staffing Group',
  'Industrial Supply Corp', 'Metro Transport Services', 'Cardinal Medical Staffing', 'Pioneer Freight Systems',
  'Titan Steel Fabrication', 'Skyline Logistics LLC', 'Harbor Wholesale Distributors', 'Elite Trucking Services',
  'Cornerstone Staffing', 'Dynamic Manufacturing Inc', 'National Freight Solutions', 'Unity Healthcare Staffing',
  'Crossroads Distribution', 'Evergreen Transport Co', 'Quantum Staffing Partners', 'Stellar Machine Works',
  'Continental Carriers', 'Pinnacle Workforce Solutions', 'Fortress Industrial Supply', 'Heartland Logistics',
  'Cascade Manufacturing', 'Liberty Freight Lines', 'Vanguard Staffing Services', 'Iron Mountain Fabrication',
  'Pacific Distribution Group', 'Keystone Transport LLC', 'Nexus Employment Services', 'Granite Construction Supply',
  'Midwest Carriers Inc', 'Alliance Workforce Group', 'Delta Metal Industries', 'Bayshore Logistics',
  'Phoenix Staffing Solutions', 'Northstar Manufacturing', 'Empire Freight Systems', 'Horizon Medical Staffing',
  'Central Wholesale Corp', 'Trailblazer Transport', 'Fusion Staffing Partners', 'Sterling Industrial',
  'Redwood Distribution LLC', 'Patriot Freight Services', 'Catalyst Workforce Solutions', 'Ironclad Manufacturing',
  'Gateway Logistics Inc', 'Summit Healthcare Staffing', 'Velocity Distribution', 'Maverick Transport Co',
  'Silverline Staffing', 'Precision Industrial Supply', 'Bluestone Freight Lines', 'Advantage Workforce Group',
]

const debtorNames = [
  'Amazon Logistics', 'Walmart Distribution', 'Target Corporation', 'Home Depot Supply',
  'Lowes Companies Inc', 'Costco Wholesale', 'Kroger Distribution', 'FedEx Ground',
  'UPS Supply Chain', 'CVS Health Corp', 'Walgreens Boots Alliance', 'McKesson Corporation',
  'Cardinal Health Inc', 'AmerisourceBergen', 'Sysco Corporation', 'US Foods Inc',
  'Performance Food Group', 'McLane Company', 'Grainger Inc', 'Fastenal Company',
  'HD Supply Holdings', 'Wesco International', 'Motion Industries', 'Applied Industrial Tech',
  'General Electric', 'Caterpillar Inc', 'John Deere', 'Paccar Inc',
  'Navistar International', 'AGCO Corporation', 'Terex Corporation', 'Oshkosh Corporation',
  'Trinity Industries', 'Hyster-Yale Materials', 'Dover Corporation', 'Illinois Tool Works',
  'Parker Hannifin', 'Eaton Corporation', 'Emerson Electric', 'Rockwell Automation',
  'Johnson Controls', 'Honeywell International', 'United Rentals', 'H&E Equipment Services',
  'Sunbelt Rentals', 'Herc Holdings Inc', 'BlueLine Rental', 'Maxim Crane Works',
  'All Crane Rental', 'Bigge Crane & Rigging', 'Barnhart Crane & Rigging', 'Lampson International',
  'Mammoet Americas', 'Sarens North America', 'ALE USA Holdings', 'Deep South Crane',
  'TNT Crane & Rigging', 'Essex Crane Rental', 'Crane Rental Corp', 'Bragg Companies',
  'Beyel Brothers Inc', 'Allegiance Crane', 'Imperial Crane', 'Capital City Crane',
  'Central States Crane', 'Mountain Crane Service', 'Bay Crane Service', 'Scott-Macon Equipment',
  'Hoist & Crane Service', 'Phoenix Lifting Group', 'Buckner Heavy Lift', 'Select Crane Sales',
  'Action Lift Inc', 'Certified Rigging', 'Industrial Lift', 'Precision Crane & Rigging',
]

const states = ['CA', 'TX', 'FL', 'NY', 'PA', 'IL', 'OH', 'GA', 'NC', 'MI', 'NJ', 'VA', 'WA', 'AZ', 'MA', 'TN', 'IN', 'MO', 'MD', 'WI']
const cities: Record<string, string[]> = {
  'CA': ['Los Angeles', 'San Francisco', 'San Diego', 'Sacramento', 'Fresno'],
  'TX': ['Houston', 'Dallas', 'Austin', 'San Antonio', 'Fort Worth'],
  'FL': ['Miami', 'Orlando', 'Tampa', 'Jacksonville', 'Fort Lauderdale'],
  'NY': ['New York', 'Buffalo', 'Rochester', 'Albany', 'Syracuse'],
  'PA': ['Philadelphia', 'Pittsburgh', 'Allentown', 'Harrisburg', 'Lancaster'],
  'IL': ['Chicago', 'Aurora', 'Naperville', 'Rockford', 'Joliet'],
  'OH': ['Columbus', 'Cleveland', 'Cincinnati', 'Toledo', 'Akron'],
  'GA': ['Atlanta', 'Augusta', 'Savannah', 'Columbus', 'Macon'],
  'NC': ['Charlotte', 'Raleigh', 'Greensboro', 'Durham', 'Winston-Salem'],
  'MI': ['Detroit', 'Grand Rapids', 'Warren', 'Sterling Heights', 'Lansing'],
  'NJ': ['Newark', 'Jersey City', 'Paterson', 'Elizabeth', 'Edison'],
  'VA': ['Virginia Beach', 'Norfolk', 'Chesapeake', 'Richmond', 'Arlington'],
  'WA': ['Seattle', 'Spokane', 'Tacoma', 'Vancouver', 'Bellevue'],
  'AZ': ['Phoenix', 'Tucson', 'Mesa', 'Chandler', 'Scottsdale'],
  'MA': ['Boston', 'Worcester', 'Springfield', 'Cambridge', 'Lowell'],
  'TN': ['Nashville', 'Memphis', 'Knoxville', 'Chattanooga', 'Clarksville'],
  'IN': ['Indianapolis', 'Fort Wayne', 'Evansville', 'South Bend', 'Carmel'],
  'MO': ['Kansas City', 'St. Louis', 'Springfield', 'Columbia', 'Independence'],
  'MD': ['Baltimore', 'Frederick', 'Rockville', 'Gaithersburg', 'Bowie'],
  'WI': ['Milwaukee', 'Madison', 'Green Bay', 'Kenosha', 'Racine'],
}

const generateAddress = () => {
  const state = randomFromArray(states)
  const city = randomFromArray(cities[state] || ['Unknown'])
  return {
    street: `${randomBetween(100, 9999)} ${randomFromArray(['Main', 'Oak', 'Industrial', 'Commerce', 'Business', 'Corporate', 'Enterprise'])} ${randomFromArray(['Street', 'Avenue', 'Boulevard', 'Drive', 'Way', 'Parkway'])}`,
    city,
    state,
    zip: `${randomBetween(10000, 99999)}`,
    country: 'USA',
  }
}

const generateContact = (isPrimary: boolean) => ({
  id: generateId(),
  name: `${randomFromArray(['John', 'Jane', 'Michael', 'Sarah', 'David', 'Lisa', 'Robert', 'Emily', 'William', 'Jennifer'])} ${randomFromArray(['Smith', 'Johnson', 'Williams', 'Brown', 'Jones', 'Davis', 'Miller', 'Wilson', 'Moore', 'Taylor'])}`,
  title: randomFromArray(['CEO', 'CFO', 'Controller', 'AP Manager', 'AR Manager', 'Operations Manager', 'Owner']),
  email: `contact${randomBetween(1, 1000)}@company.com`,
  phone: `(${randomBetween(200, 999)}) ${randomBetween(200, 999)}-${randomBetween(1000, 9999)}`,
  isPrimary,
  role: randomFromArray(['owner', 'controller', 'ap', 'ar', 'operations', 'other']) as 'owner' | 'controller' | 'ap' | 'ar' | 'operations' | 'other',
})

const generateMonthlyData = (months: number, minVal: number, maxVal: number): MonthlyData[] => {
  const data: MonthlyData[] = []
  const now = new Date()
  for (let i = months - 1; i >= 0; i--) {
    const date = new Date(now.getFullYear(), now.getMonth() - i, 1)
    data.push({
      month: formatDateStr(date),
      value: randomFloat(minVal, maxVal, 2),
    })
  }
  return data
}

// Generate Clients
export const generateClients = (count: number): Client[] => {
  const clients: Client[] = []
  const usedNames = new Set<string>()

  for (let i = 0; i < count; i++) {
    let name = randomFromArray(companyNames)
    while (usedNames.has(name)) {
      name = `${name} ${randomFromArray(['LLC', 'Inc', 'Corp', 'Group', 'Partners'])}`
    }
    usedNames.add(name)

    const industry = randomFromArray(industries)
    const facilityLimit = randomBetween(500000, 10000000)
    const currentUtilization = randomFloat(30, 95)
    const currentOutstanding = facilityLimit * (currentUtilization / 100)
    const riskRating = randomBetween(25, 95)
    const status = riskRating >= 70 ? 'active' : riskRating >= 50 ? 'watchlist' : randomFromArray(['active', 'watchlist', 'inactive'])

    const client: Client = {
      id: generateId(),
      legalName: name,
      dba: Math.random() > 0.7 ? `${name.split(' ')[0]} Services` : name,
      ein: `${randomBetween(10, 99)}-${randomBetween(1000000, 9999999)}`,
      naicsCode: industry.naics,
      industry: industry.name,
      industryCategory: industry.category,
      facilityType: Math.random() > 0.3 ? 'recourse' : 'non-recourse',
      advanceRate: randomFloat(75, 92, 0),
      facilityLimit,
      currentUtilization,
      currentOutstanding,
      tenure: randomBetween(3, 84),
      lifetimeVolume: randomBetween(5000000, 150000000),
      profitabilityScore: randomBetween(50, 100),
      riskRating,
      externalCreditScore: randomBetween(550, 850),
      status: status as 'active' | 'watchlist' | 'inactive' | 'suspended',
      address: generateAddress(),
      contacts: [generateContact(true), generateContact(false)],
      covenants: [
        {
          id: generateId(),
          type: 'financial',
          name: 'Minimum EBITDA',
          threshold: randomBetween(100000, 500000),
          currentValue: randomBetween(80000, 600000),
          comparisonOperator: 'gte',
          status: Math.random() > 0.15 ? 'compliant' : Math.random() > 0.5 ? 'warning' : 'breach',
          frequency: 'quarterly',
          lastChecked: formatDateStr(randomDate(new Date(2024, 0, 1), new Date())),
        },
        {
          id: generateId(),
          type: 'operational',
          name: 'Maximum Dilution Rate',
          threshold: randomFloat(3, 8),
          currentValue: randomFloat(1, 10),
          comparisonOperator: 'lte',
          status: Math.random() > 0.1 ? 'compliant' : 'warning',
          frequency: 'monthly',
          lastChecked: formatDateStr(randomDate(new Date(2024, 6, 1), new Date())),
        },
      ],
      createdAt: formatDateStr(randomDate(new Date(2020, 0, 1), new Date(2024, 0, 1))),
      lastReviewDate: formatDateStr(randomDate(new Date(2024, 0, 1), new Date())),
      nextReviewDate: formatDateStr(randomDate(new Date(), new Date(2025, 11, 31))),
      dilutionRate: randomFloat(0.5, 8),
      historicalDilution: generateMonthlyData(12, 0.5, 10),
      dso: randomBetween(28, 65),
      historicalDSO: generateMonthlyData(12, 25, 70),
      paymentVelocity: randomBetween(25, 55),
      concentrationPct: randomFloat(0.5, 15),
      revenueContributionYTD: randomBetween(50000, 800000),
      revenueContributionMTD: randomBetween(5000, 80000),
      revenueContributionAllTime: randomBetween(100000, 5000000),
      creditLimitUtilization: currentUtilization,
      avgAdvanceRateUtilized: randomFloat(70, 90),
    }
    clients.push(client)
  }

  // Normalize concentration percentages to sum to ~100%
  const totalConcentration = clients.reduce((sum, c) => sum + c.concentrationPct, 0)
  clients.forEach(c => {
    c.concentrationPct = (c.concentrationPct / totalConcentration) * 100
  })

  return clients
}

// Generate Debtors
export const generateDebtors = (count: number, clientIds: string[]): Debtor[] => {
  const debtors: Debtor[] = []
  const usedNames = new Set<string>()

  for (let i = 0; i < count; i++) {
    let name = randomFromArray(debtorNames)
    if (usedNames.has(name)) {
      name = `${name} - ${randomFromArray(['East', 'West', 'North', 'South', 'Central'])} Division`
    }
    usedNames.add(name)

    const creditLimit = randomBetween(100000, 5000000)
    const currentExposure = randomBetween(0, creditLimit)
    const riskScore = randomBetween(30, 95)
    const status = riskScore >= 70 ? 'approved' : riskScore >= 50 ? 'watchlist' : 'unapproved'

    const assignedClients = Array.from(
      { length: randomBetween(1, Math.min(5, clientIds.length)) },
      () => randomFromArray(clientIds)
    ).filter((v, i, a) => a.indexOf(v) === i)

    const debtor: Debtor = {
      id: generateId(),
      companyName: name,
      dba: name,
      address: generateAddress(),
      creditLimit,
      currentExposure,
      paymentScore: randomBetween(40, 100),
      avgDaysToPay: randomBetween(25, 75),
      paymentTerms: randomFromArray([30, 45, 60, 90]),
      consistencyScore: randomBetween(50, 100),
      disputeCount: randomBetween(0, 10),
      shortPayCount: randomBetween(0, 15),
      riskScore,
      dnbRating: randomFromArray(['1', '2', '3', '4', '5']),
      experianScore: randomBetween(1, 100),
      industry: randomFromArray(industries).name,
      status: status as 'approved' | 'watchlist' | 'unapproved' | 'suspended',
      crossClientExposure: assignedClients.length > 1 ? currentExposure * randomFloat(1.2, 2) : currentExposure,
      clientIds: assignedClients,
      lastPaymentDate: formatDateStr(randomDate(new Date(2024, 0, 1), new Date())),
      createdAt: formatDateStr(randomDate(new Date(2019, 0, 1), new Date(2024, 0, 1))),
      paymentHistory: Array.from({ length: randomBetween(5, 20) }, () => ({
        date: formatDateStr(randomDate(new Date(2023, 0, 1), new Date())),
        amount: randomBetween(5000, 500000),
        invoiceId: generateId(),
        daysToPayFromDue: randomBetween(-10, 45),
      })),
    }
    debtors.push(debtor)
  }

  return debtors
}

// Generate Invoices
export const generateInvoices = (count: number, clients: Client[], debtors: Debtor[]): Invoice[] => {
  const invoices: Invoice[] = []
  const clientDebtorMap = new Map<string, string[]>()

  // Build client-debtor mapping
  debtors.forEach(debtor => {
    debtor.clientIds.forEach(clientId => {
      if (!clientDebtorMap.has(clientId)) {
        clientDebtorMap.set(clientId, [])
      }
      clientDebtorMap.get(clientId)!.push(debtor.id)
    })
  })

  for (let i = 0; i < count; i++) {
    const client = randomFromArray(clients)
    const clientDebtors = clientDebtorMap.get(client.id) || []
    const debtorId = clientDebtors.length > 0 ? randomFromArray(clientDebtors) : randomFromArray(debtors).id

    const invoiceDate = randomDate(new Date(2023, 6, 1), new Date())
    const dueDate = new Date(invoiceDate)
    dueDate.setDate(dueDate.getDate() + randomFromArray([30, 45, 60, 90]))

    const amount = randomBetween(5000, 250000)
    const age = Math.floor((new Date().getTime() - invoiceDate.getTime()) / (1000 * 60 * 60 * 24))

    const statusWeights = [
      { status: 'funded', weight: 35 },
      { status: 'paid', weight: 25 },
      { status: 'verified', weight: 15 },
      { status: 'pending', weight: 10 },
      { status: 'partial', weight: 8 },
      { status: 'disputed', weight: 4 },
      { status: 'ineligible', weight: 2 },
      { status: 'charged-off', weight: 1 },
    ]
    const totalWeight = statusWeights.reduce((sum, s) => sum + s.weight, 0)
    let random = Math.random() * totalWeight
    let status: Invoice['status'] = 'pending'
    for (const sw of statusWeights) {
      random -= sw.weight
      if (random <= 0) {
        status = sw.status as Invoice['status']
        break
      }
    }

    const advanceRate = client.advanceRate - randomBetween(0, 5)
    const fundedAmount = ['funded', 'partial', 'paid'].includes(status) ? amount * (advanceRate / 100) : 0

    const ineligibilityReasons: string[] = []
    if (status === 'ineligible') {
      const reasons = ['over-age', 'cross-aged', 'concentration-excess', 'unapproved-debtor', 'disputed', 'contra-account']
      const numReasons = randomBetween(1, 3)
      for (let j = 0; j < numReasons; j++) {
        ineligibilityReasons.push(randomFromArray(reasons))
      }
    }

    const verificationStatuses = ['pending', 'sent', 'confirmed', 'disputed', 'unverified'] as const
    type VerificationStatus = typeof verificationStatuses[number]
    const verificationStatus: VerificationStatus = status === 'disputed' ? 'disputed' :
      ['funded', 'paid'].includes(status) ? 'confirmed' :
        status === 'pending' ? randomFromArray(['pending', 'sent'] as const) :
          randomFromArray(verificationStatuses)

    const invoice: Invoice = {
      id: generateId(),
      invoiceNumber: `INV-${client.legalName.substring(0, 3).toUpperCase()}-${randomBetween(10000, 99999)}`,
      clientId: client.id,
      debtorId,
      amount,
      fundedAmount,
      advanceRate,
      invoiceDate: formatDateStr(invoiceDate),
      dueDate: formatDateStr(dueDate),
      age,
      status,
      verificationStatus,
      verificationDate: ['confirmed', 'disputed'].includes(verificationStatus) ? formatDateStr(randomDate(invoiceDate, new Date())) : null,
      eligibilityStatus: status === 'ineligible' ? 'ineligible' : Math.random() > 0.9 ? 'partial' : 'eligible',
      ineligibilityReasons,
      paymentAmount: status === 'paid' ? amount : status === 'partial' ? amount * randomFloat(0.3, 0.8) : 0,
      paymentDate: status === 'paid' ? formatDateStr(randomDate(dueDate, new Date())) : null,
      dilution: Math.random() > 0.85 ? randomFloat(1, 15) : 0,
      creditMemoAmount: Math.random() > 0.9 ? randomBetween(100, amount * 0.1) : 0,
      supportingDocs: Math.random() > 0.3 ? ['BOL', 'POD'] : [],
      createdAt: formatDateStr(invoiceDate),
    }
    invoices.push(invoice)
  }

  return invoices
}

// Generate Alerts
export const generateAlerts = (clients: Client[], debtors: Debtor[]): Alert[] => {
  const alerts: Alert[] = []
  const categories = ['fraud', 'covenant', 'concentration', 'payment', 'verification', 'compliance', 'risk'] as const

  // Critical alerts
  const criticalAlerts = [
    { title: 'Potential Duplicate Invoice Detected', message: 'Invoice INV-APX-87234 appears to match a previously funded invoice from 30 days ago.', category: 'fraud' },
    { title: 'Covenant Breach Warning', message: 'Client ABC Corp has breached minimum EBITDA covenant - current value $85,000 vs required $100,000.', category: 'covenant' },
    { title: 'Concentration Limit Exceeded', message: 'Debtor Amazon Logistics exposure has exceeded 10% of total portfolio at 12.3%.', category: 'concentration' },
    { title: 'Unusual Invoice Pattern Detected', message: 'Client XYZ Inc submitted 45 invoices today vs 7-day average of 12. Review recommended.', category: 'fraud' },
    { title: 'Payment Diversion Alert', message: 'Expected lockbox payment of $125,000 from Target Corp not received - potential payment diversion.', category: 'fraud' },
  ]

  // Warning alerts
  const warningAlerts = [
    { title: 'Approaching Concentration Limit', message: 'Top 5 debtors now represent 38% of portfolio, approaching 40% limit.', category: 'concentration' },
    { title: 'Dilution Rate Increasing', message: 'Client Summit Staffing dilution has increased to 6.2% vs 3-month average of 4.1%.', category: 'risk' },
    { title: 'DSO Deterioration', message: 'Portfolio-wide DSO has increased to 48 days vs target of 42 days.', category: 'risk' },
    { title: 'UCC Filing Expiring Soon', message: '3 UCC filings will expire within the next 60 days. Renewals required.', category: 'compliance' },
    { title: 'Client Review Overdue', message: 'Quarterly review for Apex Logistics is 15 days overdue.', category: 'compliance' },
    { title: 'Debtor Credit Downgrade', message: 'FedEx Ground credit rating downgraded from A to BBB. Review exposure.', category: 'risk' },
    { title: 'Invoice Verification Backlog', message: '127 invoices pending verification for more than 5 business days.', category: 'verification' },
  ]

  // Info alerts
  const infoAlerts = [
    { title: 'Large Payment Received', message: 'Payment of $2,450,000 received from Walmart Distribution.', category: 'payment' },
    { title: 'New Invoice Batch Submitted', message: 'Client Precision Metal Works submitted 23 new invoices totaling $1.2M.', category: 'verification' },
    { title: 'Verification Completed', message: '45 invoices verified today representing $3.1M in receivables.', category: 'verification' },
    { title: 'Monthly Report Generated', message: 'Portfolio performance report for December 2024 is now available.', category: 'compliance' },
    { title: 'Client Onboarding Complete', message: 'New client Cascade Manufacturing has completed onboarding and is ready for funding.', category: 'compliance' },
  ]

  // Add critical alerts
  criticalAlerts.forEach(alert => {
    alerts.push({
      id: generateId(),
      type: 'critical',
      category: alert.category as Alert['category'],
      title: alert.title,
      message: alert.message,
      entityType: 'client',
      entityId: randomFromArray(clients).id,
      timestamp: formatDateStr(randomDate(new Date(Date.now() - 24 * 60 * 60 * 1000), new Date())),
      isRead: Math.random() > 0.5,
      isResolved: false,
      resolvedBy: null,
      resolvedAt: null,
    })
  })

  // Add warning alerts
  warningAlerts.forEach(alert => {
    alerts.push({
      id: generateId(),
      type: 'warning',
      category: alert.category as Alert['category'],
      title: alert.title,
      message: alert.message,
      entityType: randomFromArray(['client', 'debtor']),
      entityId: Math.random() > 0.5 ? randomFromArray(clients).id : randomFromArray(debtors).id,
      timestamp: formatDateStr(randomDate(new Date(Date.now() - 7 * 24 * 60 * 60 * 1000), new Date())),
      isRead: Math.random() > 0.3,
      isResolved: Math.random() > 0.7,
      resolvedBy: Math.random() > 0.7 ? 'John Smith' : null,
      resolvedAt: Math.random() > 0.7 ? formatDateStr(new Date()) : null,
    })
  })

  // Add info alerts
  infoAlerts.forEach(alert => {
    alerts.push({
      id: generateId(),
      type: 'info',
      category: alert.category as Alert['category'],
      title: alert.title,
      message: alert.message,
      entityType: randomFromArray(['client', 'debtor', 'invoice', 'system']),
      entityId: Math.random() > 0.5 ? randomFromArray(clients).id : null,
      timestamp: formatDateStr(randomDate(new Date(Date.now() - 3 * 24 * 60 * 60 * 1000), new Date())),
      isRead: Math.random() > 0.2,
      isResolved: true,
      resolvedBy: null,
      resolvedAt: null,
    })
  })

  return alerts.sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime())
}

// Generate Cash Flow Forecasts
export const generateCashFlowForecast = (days: number): CashFlowForecast[] => {
  const forecasts: CashFlowForecast[] = []
  let cumulative = randomBetween(5000000, 15000000)

  for (let i = 0; i < days; i++) {
    const date = new Date()
    date.setDate(date.getDate() + i)

    const expectedCollections = randomBetween(500000, 3000000)
    const scheduledAdvances = randomBetween(400000, 2500000)
    const operatingExpenses = i % 7 === 0 ? randomBetween(200000, 500000) : randomBetween(20000, 100000)
    const netCashFlow = expectedCollections - scheduledAdvances - operatingExpenses

    cumulative += netCashFlow

    forecasts.push({
      date: formatDateStr(date),
      expectedCollections,
      scheduledAdvances,
      operatingExpenses,
      netCashFlow,
      cumulativePosition: cumulative,
    })
  }

  return forecasts
}

// Generate Transactions
export const generateTransactions = (count: number, clients: Client[], debtors: Debtor[], invoices: Invoice[]): Transaction[] => {
  const transactions: Transaction[] = []
  const types = ['advance', 'collection', 'fee', 'adjustment', 'reserve'] as const

  for (let i = 0; i < count; i++) {
    const type = randomFromArray(types)
    const client = randomFromArray(clients)
    const invoice = randomFromArray(invoices.filter(inv => inv.clientId === client.id)) || randomFromArray(invoices)

    transactions.push({
      id: generateId(),
      type,
      clientId: client.id,
      debtorId: type === 'collection' ? invoice.debtorId : null,
      invoiceId: ['advance', 'collection'].includes(type) ? invoice.id : null,
      amount: type === 'fee' ? randomBetween(50, 5000) : randomBetween(10000, 500000),
      date: formatDateStr(randomDate(new Date(2024, 0, 1), new Date())),
      description: type === 'advance' ? `Advance on ${invoice.invoiceNumber}` :
        type === 'collection' ? `Payment received - ${invoice.invoiceNumber}` :
          type === 'fee' ? 'Wire transfer fee' :
            type === 'adjustment' ? 'Dilution adjustment' : 'Reserve release',
      status: Math.random() > 0.05 ? 'completed' : 'pending',
      reference: `TXN-${randomBetween(100000, 999999)}`,
    })
  }

  return transactions.sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime())
}

// Generate Borrowing Base
export const generateBorrowingBase = (clients: Client[], invoices: Invoice[]): BorrowingBase => {
  const grossReceivables = invoices.reduce((sum, inv) => sum + inv.amount, 0)

  const ineligibles: BorrowingBase['ineligibles'] = {
    overAge: grossReceivables * randomFloat(0.02, 0.08),
    crossAged: grossReceivables * randomFloat(0.01, 0.04),
    concentrationExcess: grossReceivables * randomFloat(0.01, 0.05),
    disputed: grossReceivables * randomFloat(0.005, 0.02),
    relatedParty: grossReceivables * randomFloat(0, 0.01),
    government: grossReceivables * randomFloat(0, 0.02),
    international: grossReceivables * randomFloat(0, 0.015),
    contraAccounts: grossReceivables * randomFloat(0, 0.01),
    progressBillings: grossReceivables * randomFloat(0, 0.005),
    unapprovedDebtors: grossReceivables * randomFloat(0.01, 0.03),
    total: 0,
  }
  ineligibles.total = Object.values(ineligibles).reduce((sum, val) => sum + val, 0) - ineligibles.total

  const netEligible = grossReceivables - ineligibles.total
  const avgAdvanceRate = clients.reduce((sum, c) => sum + c.advanceRate, 0) / clients.length / 100
  const borrowingBaseAmount = netEligible * avgAdvanceRate

  const reserves: BorrowingBase['reserves'] = {
    dilution: borrowingBaseAmount * randomFloat(0.02, 0.05),
    crossAging: borrowingBaseAmount * randomFloat(0.01, 0.03),
    concentration: borrowingBaseAmount * randomFloat(0.01, 0.03),
    warranty: borrowingBaseAmount * randomFloat(0.005, 0.02),
    discretionary: borrowingBaseAmount * randomFloat(0.01, 0.03),
    total: 0,
  }
  reserves.total = Object.values(reserves).reduce((sum, val) => sum + val, 0) - reserves.total

  const currentAdvances = invoices
    .filter(inv => ['funded', 'partial'].includes(inv.status))
    .reduce((sum, inv) => sum + inv.fundedAmount, 0)

  const pendingDisbursements = randomBetween(500000, 2000000)

  return {
    calculationDate: formatDateStr(new Date()),
    grossReceivables,
    ineligibles,
    netEligibleReceivables: netEligible,
    advanceRate: avgAdvanceRate * 100,
    borrowingBaseAmount,
    currentAdvances,
    pendingDisbursements,
    availableToFund: borrowingBaseAmount - reserves.total - currentAdvances - pendingDisbursements,
    reserves,
  }
}

// Generate UCC Filings
export const generateUCCFilings = (clients: Client[]): UCCFiling[] => {
  return clients.map(client => ({
    id: generateId(),
    clientId: client.id,
    filingNumber: `${randomBetween(2020, 2024)}${randomBetween(1000000, 9999999)}`,
    filingState: client.address.state,
    filingDate: client.createdAt,
    expirationDate: formatDateStr(new Date(new Date(client.createdAt).getTime() + 5 * 365 * 24 * 60 * 60 * 1000)),
    status: Math.random() > 0.1 ? 'active' : 'amended',
    collateralDescription: 'All accounts, chattel paper, deposit accounts, documents, equipment, general intangibles, instruments, inventory, investment property, and all proceeds thereof.',
    amendmentDate: Math.random() > 0.9 ? formatDateStr(randomDate(new Date(client.createdAt), new Date())) : null,
  }))
}

// Generate Field Exams
export const generateFieldExams = (clients: Client[]): FieldExam[] => {
  const exams: FieldExam[] = []

  clients.forEach(client => {
    const examCount = Math.ceil(client.tenure / 12)
    for (let i = 0; i < Math.min(examCount, 3); i++) {
      const scheduledDate = randomDate(new Date(2023, 0, 1), new Date())
      const isCompleted = scheduledDate < new Date()

      const findings: FieldExam['findings'] = []
      if (isCompleted && Math.random() > 0.6) {
        const findingCount = randomBetween(1, 4)
        for (let j = 0; j < findingCount; j++) {
          findings.push({
            id: generateId(),
            severity: randomFromArray(['critical', 'major', 'minor', 'observation']),
            category: randomFromArray(['Documentation', 'Collateral', 'Financial Reporting', 'Operations', 'Compliance']),
            description: randomFromArray([
              'Missing proof of delivery documentation for select invoices',
              'Aged receivables not properly reserved',
              'Credit memo processing delays identified',
              'Debtor concentration limits need updating',
              'Invoice verification procedures need strengthening',
            ]),
            remediation: 'Implement corrective action plan as discussed',
            status: Math.random() > 0.3 ? 'resolved' : randomFromArray(['open', 'in-progress']),
            dueDate: formatDateStr(new Date(scheduledDate.getTime() + 30 * 24 * 60 * 60 * 1000)),
            resolvedDate: Math.random() > 0.3 ? formatDateStr(randomDate(scheduledDate, new Date())) : null,
          })
        }
      }

      exams.push({
        id: generateId(),
        clientId: client.id,
        examType: i === 0 ? 'initial' : Math.random() > 0.8 ? 'targeted' : 'annual',
        scheduledDate: formatDateStr(scheduledDate),
        completedDate: isCompleted ? formatDateStr(scheduledDate) : null,
        examiner: randomFromArray(['John Smith', 'Sarah Johnson', 'Michael Davis', 'Emily Wilson', 'Robert Brown']),
        status: isCompleted ? (findings.length > 0 ? 'findings' : 'completed') : randomFromArray(['scheduled', 'in-progress']),
        findings,
        nextScheduledDate: formatDateStr(new Date(scheduledDate.getTime() + 365 * 24 * 60 * 60 * 1000)),
      })
    }
  })

  return exams
}

// Generate Fee Schedules
export const generateFeeSchedules = (clients: Client[]): FeeSchedule[] => {
  return clients.map(client => ({
    id: generateId(),
    clientId: client.id,
    feeType: 'factoring',
    rate: randomFloat(1.5, 4),
    rateType: Math.random() > 0.7 ? 'tiered' : 'flat',
    tiers: Math.random() > 0.7 ? [
      { minVolume: 0, maxVolume: 500000, rate: randomFloat(3, 4) },
      { minVolume: 500001, maxVolume: 1000000, rate: randomFloat(2.5, 3.5) },
      { minVolume: 1000001, maxVolume: Infinity, rate: randomFloat(2, 3) },
    ] : [],
    minimumFee: randomBetween(500, 2500),
    effectiveDate: client.createdAt,
    expirationDate: null,
  }))
}

// Generate Portfolio Metrics
export const generatePortfolioMetrics = (clients: Client[], debtors: Debtor[], invoices: Invoice[]): PortfolioMetrics => {
  const activeClients = clients.filter(c => c.status === 'active')
  const activeDebtors = debtors.filter(d => d.status === 'approved')
  const openInvoices = invoices.filter(inv => !['paid', 'charged-off'].includes(inv.status))

  const totalReceivables = invoices.reduce((sum, inv) => sum + inv.amount, 0)
  const fundedInvoices = invoices.filter(inv => ['funded', 'partial'].includes(inv.status))
  const advancesOutstanding = fundedInvoices.reduce((sum, inv) => sum + inv.fundedAmount, 0)

  // Calculate ineligibles estimate
  const ineligiblePct = randomFloat(0.08, 0.15)
  const netFundable = totalReceivables * (1 - ineligiblePct)

  // Calculate delinquency rates
  const delinquent30 = invoices.filter(inv => inv.age > 30 && inv.age <= 60 && !['paid', 'charged-off'].includes(inv.status))
  const delinquent60 = invoices.filter(inv => inv.age > 60 && inv.age <= 90 && !['paid', 'charged-off'].includes(inv.status))
  const delinquent90Plus = invoices.filter(inv => inv.age > 90 && !['paid', 'charged-off'].includes(inv.status))

  return {
    totalReceivables,
    netFundableAmount: netFundable,
    advancesOutstanding,
    availableHeadroom: netFundable * 0.85 - advancesOutstanding,
    portfolioYield: randomFloat(18, 28),
    weightedDSO: Math.round(clients.reduce((sum, c) => sum + c.dso * c.concentrationPct, 0) / 100),
    portfolioDilution: randomFloat(2, 6),
    trailingDilution: randomFloat(2.5, 5.5),
    delinquencyRate30: (delinquent30.reduce((s, i) => s + i.amount, 0) / totalReceivables) * 100,
    delinquencyRate60: (delinquent60.reduce((s, i) => s + i.amount, 0) / totalReceivables) * 100,
    delinquencyRate90Plus: (delinquent90Plus.reduce((s, i) => s + i.amount, 0) / totalReceivables) * 100,
    reserveCoverageRatio: randomFloat(1.5, 3),
    totalClients: clients.length,
    activeClients: activeClients.length,
    totalDebtors: debtors.length,
    activeDebtors: activeDebtors.length,
    totalInvoices: invoices.length,
    openInvoices: openInvoices.length,
  }
}

// Generate Risk Metrics
export const generateRiskMetrics = (clients: Client[], debtors: Debtor[]): RiskMetrics => {
  const sortedClientsByConcentration = [...clients].sort((a, b) => b.concentrationPct - a.concentrationPct)
  const sortedDebtorsByExposure = [...debtors].sort((a, b) => b.currentExposure - a.currentExposure)
  const totalDebtorExposure = debtors.reduce((sum, d) => sum + d.currentExposure, 0)

  // Industry exposure
  const industryMap = new Map<string, { exposure: number; clientCount: number; riskScores: number[] }>()
  clients.forEach(client => {
    const existing = industryMap.get(client.industry) || { exposure: 0, clientCount: 0, riskScores: [] }
    existing.exposure += client.currentOutstanding
    existing.clientCount += 1
    existing.riskScores.push(client.riskRating)
    industryMap.set(client.industry, existing)
  })

  const totalExposure = clients.reduce((sum, c) => sum + c.currentOutstanding, 0)
  const industryExposure = Array.from(industryMap.entries()).map(([industry, data]) => ({
    industry,
    exposure: data.exposure,
    pctOfPortfolio: (data.exposure / totalExposure) * 100,
    clientCount: data.clientCount,
    avgRiskScore: Math.round(data.riskScores.reduce((s, r) => s + r, 0) / data.riskScores.length),
  })).sort((a, b) => b.exposure - a.exposure)

  // Geographic exposure
  const stateMap = new Map<string, { exposure: number; clientCount: number }>()
  clients.forEach(client => {
    const existing = stateMap.get(client.address.state) || { exposure: 0, clientCount: 0 }
    existing.exposure += client.currentOutstanding
    existing.clientCount += 1
    stateMap.set(client.address.state, existing)
  })

  const geographicExposure = Array.from(stateMap.entries()).map(([state, data]) => ({
    state,
    exposure: data.exposure,
    pctOfPortfolio: (data.exposure / totalExposure) * 100,
    clientCount: data.clientCount,
  })).sort((a, b) => b.exposure - a.exposure)

  return {
    portfolioRiskScore: Math.round(clients.reduce((sum, c) => sum + c.riskRating * c.concentrationPct, 0) / 100),
    highRiskClientCount: clients.filter(c => c.riskRating < 50).length,
    watchlistClientCount: clients.filter(c => c.status === 'watchlist').length,
    fraudAlertsCount: randomBetween(0, 5),
    concentrationRisk: {
      topClientPct: sortedClientsByConcentration[0]?.concentrationPct || 0,
      top5ClientsPct: sortedClientsByConcentration.slice(0, 5).reduce((s, c) => s + c.concentrationPct, 0),
      top10ClientsPct: sortedClientsByConcentration.slice(0, 10).reduce((s, c) => s + c.concentrationPct, 0),
      topDebtorPct: totalDebtorExposure > 0 ? (sortedDebtorsByExposure[0]?.currentExposure / totalDebtorExposure) * 100 : 0,
      top5DebtorsPct: totalDebtorExposure > 0 ? (sortedDebtorsByExposure.slice(0, 5).reduce((s, d) => s + d.currentExposure, 0) / totalDebtorExposure) * 100 : 0,
      top10DebtorsPct: totalDebtorExposure > 0 ? (sortedDebtorsByExposure.slice(0, 10).reduce((s, d) => s + d.currentExposure, 0) / totalDebtorExposure) * 100 : 0,
      topIndustryPct: industryExposure[0]?.pctOfPortfolio || 0,
    },
    industryExposure,
    geographicExposure,
  }
}

// Master data generation function
export const generateAllData = () => {
  console.log('Generating sample data...')

  const clients = generateClients(75)
  const clientIds = clients.map(c => c.id)

  const debtors = generateDebtors(600, clientIds)
  const invoices = generateInvoices(12000, clients, debtors)
  const alerts = generateAlerts(clients, debtors)
  const cashFlowForecast = generateCashFlowForecast(90)
  const transactions = generateTransactions(500, clients, debtors, invoices)
  const borrowingBase = generateBorrowingBase(clients, invoices)
  const uccFilings = generateUCCFilings(clients)
  const fieldExams = generateFieldExams(clients)
  const feeSchedules = generateFeeSchedules(clients)
  const portfolioMetrics = generatePortfolioMetrics(clients, debtors, invoices)
  const riskMetrics = generateRiskMetrics(clients, debtors)

  console.log(`Generated: ${clients.length} clients, ${debtors.length} debtors, ${invoices.length} invoices`)

  return {
    clients,
    debtors,
    invoices,
    alerts,
    cashFlowForecast,
    transactions,
    borrowingBase,
    uccFilings,
    fieldExams,
    feeSchedules,
    portfolioMetrics,
    riskMetrics,
  }
}

// Export pre-generated data for immediate use
export const sampleData = generateAllData()
