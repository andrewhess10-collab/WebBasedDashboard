import { useMemo, useState } from 'react'
import {
  ClipboardCheck,
  FileText,
  AlertTriangle,
  CheckCircle,
  Clock,
  Calendar,
  Shield,
  Building2,
  AlertCircle,
} from 'lucide-react'
import { useDashboardStore } from '@/stores/dashboardStore'
import { formatDate, formatCurrency, cn } from '@/lib/utils'

export function Compliance() {
  const { clients, uccFilings, fieldExams, alerts } = useDashboardStore()
  const [activeTab, setActiveTab] = useState<'covenants' | 'ucc' | 'audits' | 'documents'>('covenants')

  // Covenant compliance summary
  const covenantSummary = useMemo(() => {
    let compliant = 0
    let warning = 0
    let breach = 0
    clients.forEach(c => {
      c.covenants.forEach(cov => {
        if (cov.status === 'compliant') compliant++
        else if (cov.status === 'warning') warning++
        else if (cov.status === 'breach') breach++
      })
    })
    return { compliant, warning, breach, total: compliant + warning + breach }
  }, [clients])

  // UCC filings summary
  const uccSummary = useMemo(() => {
    const now = new Date()
    const sixtyDays = new Date(now.getTime() + 60 * 24 * 60 * 60 * 1000)
    const expiringSoon = uccFilings.filter(f => {
      const expDate = new Date(f.expirationDate)
      return expDate <= sixtyDays && f.status === 'active'
    })
    return {
      total: uccFilings.length,
      active: uccFilings.filter(f => f.status === 'active').length,
      expiringSoon: expiringSoon.length,
    }
  }, [uccFilings])

  // Field exams summary
  const examSummary = useMemo(() => {
    const withFindings = fieldExams.filter(e => e.status === 'findings')
    const scheduled = fieldExams.filter(e => e.status === 'scheduled')
    const openFindings = fieldExams.flatMap(e => e.findings.filter(f => f.status !== 'resolved'))
    return {
      total: fieldExams.length,
      withFindings: withFindings.length,
      scheduled: scheduled.length,
      openFindings: openFindings.length,
      criticalFindings: openFindings.filter(f => f.severity === 'critical').length,
    }
  }, [fieldExams])

  // Clients with covenant issues
  const clientsWithIssues = useMemo(() =>
    clients.filter(c => c.covenants.some(cov => cov.status === 'breach' || cov.status === 'warning')),
    [clients]
  )

  const tabs = [
    { id: 'covenants', label: 'Covenant Compliance', icon: ClipboardCheck },
    { id: 'ucc', label: 'UCC Filings', icon: FileText },
    { id: 'audits', label: 'Field Exams & Audits', icon: Shield },
    { id: 'documents', label: 'Documents', icon: FileText },
  ]

  return (
    <div className="min-h-screen">
      {/* Header */}
      <div className="bg-white border-b border-border px-8 py-6">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold text-foreground">Compliance & Regulatory</h1>
            <p className="text-muted-foreground mt-1">
              Covenant monitoring, UCC filings, and audit management
            </p>
          </div>
        </div>
      </div>

      {/* Tabs */}
      <div className="bg-white border-b border-border px-8">
        <div className="flex gap-1">
          {tabs.map(tab => (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id as typeof activeTab)}
              className={cn(
                'flex items-center gap-2 px-4 py-3 text-sm font-medium border-b-2 transition-colors',
                activeTab === tab.id
                  ? 'border-primary text-primary'
                  : 'border-transparent text-muted-foreground hover:text-foreground'
              )}
            >
              <tab.icon className="w-4 h-4" />
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      <div className="p-8 space-y-8">
        {/* Summary Cards */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
          <div className="card p-6">
            <div className="flex items-center justify-between">
              <p className="text-sm text-muted-foreground">Covenant Status</p>
              <ClipboardCheck className="w-5 h-5 text-primary" />
            </div>
            <p className="text-2xl font-bold mt-2">
              {covenantSummary.compliant}/{covenantSummary.total}
            </p>
            <p className="text-sm text-muted-foreground mt-1">
              {covenantSummary.breach > 0 && <span className="text-danger">{covenantSummary.breach} breaches</span>}
              {covenantSummary.breach > 0 && covenantSummary.warning > 0 && ', '}
              {covenantSummary.warning > 0 && <span className="text-warning">{covenantSummary.warning} warnings</span>}
            </p>
          </div>
          <div className="card p-6">
            <div className="flex items-center justify-between">
              <p className="text-sm text-muted-foreground">UCC Filings</p>
              <FileText className="w-5 h-5 text-success" />
            </div>
            <p className="text-2xl font-bold mt-2">{uccSummary.active}</p>
            <p className="text-sm mt-1">
              {uccSummary.expiringSoon > 0 ? (
                <span className="text-warning">{uccSummary.expiringSoon} expiring in 60 days</span>
              ) : (
                <span className="text-success">All filings current</span>
              )}
            </p>
          </div>
          <div className="card p-6">
            <div className="flex items-center justify-between">
              <p className="text-sm text-muted-foreground">Field Exams</p>
              <Shield className="w-5 h-5 text-accent" />
            </div>
            <p className="text-2xl font-bold mt-2">{examSummary.scheduled}</p>
            <p className="text-sm text-muted-foreground mt-1">Scheduled this quarter</p>
          </div>
          <div className="card p-6">
            <div className="flex items-center justify-between">
              <p className="text-sm text-muted-foreground">Open Findings</p>
              <AlertTriangle className={cn('w-5 h-5', examSummary.criticalFindings > 0 ? 'text-danger' : 'text-warning')} />
            </div>
            <p className="text-2xl font-bold mt-2">{examSummary.openFindings}</p>
            <p className="text-sm mt-1">
              {examSummary.criticalFindings > 0 && (
                <span className="text-danger">{examSummary.criticalFindings} critical</span>
              )}
            </p>
          </div>
        </div>

        {activeTab === 'covenants' && (
          <>
            {/* Covenant Compliance Table */}
            <div className="card">
              <div className="p-6 border-b border-border">
                <h2 className="text-lg font-semibold">Client Covenant Compliance</h2>
              </div>
              <div className="overflow-x-auto">
                <table className="data-table">
                  <thead>
                    <tr>
                      <th className="px-4 py-3 text-left font-medium text-muted-foreground bg-muted/50 border-b">Client</th>
                      <th className="px-4 py-3 text-left font-medium text-muted-foreground bg-muted/50 border-b">Covenant</th>
                      <th className="px-4 py-3 text-left font-medium text-muted-foreground bg-muted/50 border-b">Threshold</th>
                      <th className="px-4 py-3 text-left font-medium text-muted-foreground bg-muted/50 border-b">Current Value</th>
                      <th className="px-4 py-3 text-left font-medium text-muted-foreground bg-muted/50 border-b">Status</th>
                      <th className="px-4 py-3 text-left font-medium text-muted-foreground bg-muted/50 border-b">Last Checked</th>
                    </tr>
                  </thead>
                  <tbody>
                    {clientsWithIssues.flatMap(client =>
                      client.covenants.filter(cov => cov.status !== 'compliant').map(cov => (
                        <tr key={`${client.id}-${cov.id}`} className="hover:bg-muted/30">
                          <td className="px-4 py-3 border-b">
                            <div className="flex items-center gap-2">
                              <Building2 className="w-4 h-4 text-muted-foreground" />
                              <span className="font-medium">{client.legalName}</span>
                            </div>
                          </td>
                          <td className="px-4 py-3 border-b">
                            <div>
                              <p className="font-medium">{cov.name}</p>
                              <p className="text-xs text-muted-foreground capitalize">{cov.type}</p>
                            </div>
                          </td>
                          <td className="px-4 py-3 border-b">
                            {cov.comparisonOperator === 'gte' ? '≥' : cov.comparisonOperator === 'lte' ? '≤' : '='} {' '}
                            {typeof cov.threshold === 'number' && cov.threshold > 1000
                              ? formatCurrency(cov.threshold)
                              : `${cov.threshold}%`}
                          </td>
                          <td className="px-4 py-3 border-b font-medium">
                            {typeof cov.currentValue === 'number' && cov.currentValue > 1000
                              ? formatCurrency(cov.currentValue)
                              : `${cov.currentValue}%`}
                          </td>
                          <td className="px-4 py-3 border-b">
                            <span className={cn(
                              'badge',
                              cov.status === 'compliant' ? 'badge-success' :
                              cov.status === 'warning' ? 'badge-warning' : 'badge-danger'
                            )}>
                              {cov.status}
                            </span>
                          </td>
                          <td className="px-4 py-3 border-b text-sm text-muted-foreground">
                            {formatDate(cov.lastChecked)}
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          </>
        )}

        {activeTab === 'ucc' && (
          <div className="card">
            <div className="p-6 border-b border-border">
              <h2 className="text-lg font-semibold">UCC Filing Register</h2>
            </div>
            <div className="overflow-x-auto">
              <table className="data-table">
                <thead>
                  <tr>
                    <th className="px-4 py-3 text-left font-medium text-muted-foreground bg-muted/50 border-b">Client</th>
                    <th className="px-4 py-3 text-left font-medium text-muted-foreground bg-muted/50 border-b">Filing Number</th>
                    <th className="px-4 py-3 text-left font-medium text-muted-foreground bg-muted/50 border-b">State</th>
                    <th className="px-4 py-3 text-left font-medium text-muted-foreground bg-muted/50 border-b">Filing Date</th>
                    <th className="px-4 py-3 text-left font-medium text-muted-foreground bg-muted/50 border-b">Expiration</th>
                    <th className="px-4 py-3 text-left font-medium text-muted-foreground bg-muted/50 border-b">Status</th>
                  </tr>
                </thead>
                <tbody>
                  {uccFilings.slice(0, 30).map(filing => {
                    const client = clients.find(c => c.id === filing.clientId)
                    const daysToExpiration = Math.ceil((new Date(filing.expirationDate).getTime() - Date.now()) / (1000 * 60 * 60 * 24))
                    return (
                      <tr key={filing.id} className="hover:bg-muted/30">
                        <td className="px-4 py-3 border-b font-medium">{client?.legalName || 'Unknown'}</td>
                        <td className="px-4 py-3 border-b">{filing.filingNumber}</td>
                        <td className="px-4 py-3 border-b">{filing.filingState}</td>
                        <td className="px-4 py-3 border-b">{formatDate(filing.filingDate)}</td>
                        <td className="px-4 py-3 border-b">
                          <div>
                            <p>{formatDate(filing.expirationDate)}</p>
                            {daysToExpiration <= 90 && daysToExpiration > 0 && (
                              <p className="text-xs text-warning">{daysToExpiration} days remaining</p>
                            )}
                          </div>
                        </td>
                        <td className="px-4 py-3 border-b">
                          <span className={cn(
                            'badge',
                            filing.status === 'active' ? 'badge-success' :
                            filing.status === 'amended' ? 'badge-warning' : 'badge-danger'
                          )}>
                            {filing.status}
                          </span>
                        </td>
                      </tr>
                    )
                  })}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {activeTab === 'audits' && (
          <div className="card">
            <div className="p-6 border-b border-border">
              <h2 className="text-lg font-semibold">Field Examinations</h2>
            </div>
            <div className="overflow-x-auto">
              <table className="data-table">
                <thead>
                  <tr>
                    <th className="px-4 py-3 text-left font-medium text-muted-foreground bg-muted/50 border-b">Client</th>
                    <th className="px-4 py-3 text-left font-medium text-muted-foreground bg-muted/50 border-b">Exam Type</th>
                    <th className="px-4 py-3 text-left font-medium text-muted-foreground bg-muted/50 border-b">Scheduled Date</th>
                    <th className="px-4 py-3 text-left font-medium text-muted-foreground bg-muted/50 border-b">Examiner</th>
                    <th className="px-4 py-3 text-left font-medium text-muted-foreground bg-muted/50 border-b">Status</th>
                    <th className="px-4 py-3 text-left font-medium text-muted-foreground bg-muted/50 border-b">Findings</th>
                  </tr>
                </thead>
                <tbody>
                  {fieldExams.slice(0, 30).map(exam => {
                    const client = clients.find(c => c.id === exam.clientId)
                    const openFindings = exam.findings.filter(f => f.status !== 'resolved')
                    return (
                      <tr key={exam.id} className="hover:bg-muted/30">
                        <td className="px-4 py-3 border-b font-medium">{client?.legalName || 'Unknown'}</td>
                        <td className="px-4 py-3 border-b capitalize">{exam.examType}</td>
                        <td className="px-4 py-3 border-b">{formatDate(exam.scheduledDate)}</td>
                        <td className="px-4 py-3 border-b">{exam.examiner}</td>
                        <td className="px-4 py-3 border-b">
                          <span className={cn(
                            'badge',
                            exam.status === 'completed' ? 'badge-success' :
                            exam.status === 'findings' ? 'badge-warning' :
                            exam.status === 'scheduled' ? 'badge-secondary' : 'badge-default'
                          )}>
                            {exam.status}
                          </span>
                        </td>
                        <td className="px-4 py-3 border-b">
                          {exam.findings.length > 0 ? (
                            <span className={cn(
                              'text-sm',
                              openFindings.length > 0 ? 'text-warning' : 'text-muted-foreground'
                            )}>
                              {openFindings.length} open / {exam.findings.length} total
                            </span>
                          ) : (
                            <span className="text-sm text-muted-foreground">None</span>
                          )}
                        </td>
                      </tr>
                    )
                  })}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {activeTab === 'documents' && (
          <div className="card p-8 text-center">
            <FileText className="w-12 h-12 mx-auto text-muted-foreground mb-4" />
            <h2 className="text-lg font-semibold">Document Management</h2>
            <p className="text-muted-foreground mt-2">
              Document repository, expiration tracking, and renewal workflows
            </p>
            <p className="text-sm text-muted-foreground mt-4">
              Integration with document management system coming soon
            </p>
          </div>
        )}
      </div>
    </div>
  )
}
