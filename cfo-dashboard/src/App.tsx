import { BrowserRouter as Router, Routes, Route } from 'react-router-dom'
import { Layout } from '@/components/layout/Layout'
import {
  CommandCenter,
  Portfolio,
  Clients,
  Debtors,
  Invoices,
  BorrowingBase,
  RiskManagement,
  Financial,
  Compliance,
  Operations,
  Analytics,
  AIAssistant,
} from '@/pages'

function App() {
  return (
    <Router>
      <Routes>
        <Route path="/" element={<Layout />}>
          <Route index element={<CommandCenter />} />
          <Route path="portfolio" element={<Portfolio />} />
          <Route path="clients" element={<Clients />} />
          <Route path="debtors" element={<Debtors />} />
          <Route path="invoices" element={<Invoices />} />
          <Route path="borrowing-base" element={<BorrowingBase />} />
          <Route path="risk" element={<RiskManagement />} />
          <Route path="financial" element={<Financial />} />
          <Route path="compliance" element={<Compliance />} />
          <Route path="operations" element={<Operations />} />
          <Route path="analytics" element={<Analytics />} />
          <Route path="assistant" element={<AIAssistant />} />
        </Route>
      </Routes>
    </Router>
  )
}

export default App
