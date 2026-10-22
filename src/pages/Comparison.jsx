import { useEffect, useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import Sidebar from '../components/Sidebar.jsx'
import { getCurrentUser, getTransactions } from '../utils/storage.js'
import { calculateTotals, calculateCategoryTotals, formatCurrency, formatMonthLabel, formatLocalDate } from '../utils/calculations.js'

function monthData(transactions, month) {
  return transactions.filter((item) => item.date?.slice(0, 7) === month)
}

function percentageChange(current, previous) {
  if (previous === 0) return current === 0 ? '0%' : 'New'
  const value = ((current - previous) / Math.abs(previous)) * 100
  return `${value > 0 ? '+' : ''}${value.toFixed(1)}%`
}

function Comparison() {
  const navigate = useNavigate()
  const [user, setUser] = useState(null)
  const [transactions, setTransactions] = useState([])
  const currentMonth = formatLocalDate().slice(0, 7)
  const previousMonthDate = new Date()
  previousMonthDate.setMonth(previousMonthDate.getMonth() - 1)
  const previousMonth = `${previousMonthDate.getFullYear()}-${String(previousMonthDate.getMonth() + 1).padStart(2, '0')}`
  const [selectedMonth, setSelectedMonth] = useState(currentMonth)
  const [compareMonth, setCompareMonth] = useState(previousMonth)

  useEffect(() => {
    const currentUser = getCurrentUser()
    if (!currentUser) { navigate('/login'); return }
    setUser(currentUser)
    setTransactions(getTransactions())
  }, [navigate])

  const selectedTransactions = useMemo(() => monthData(transactions, selectedMonth), [transactions, selectedMonth])
  const compareTransactions = useMemo(() => monthData(transactions, compareMonth), [transactions, compareMonth])
  const selectedTotals = calculateTotals(selectedTransactions)
  const compareTotals = calculateTotals(compareTransactions)
  const selectedSavingsRate = selectedTotals.income ? (selectedTotals.balance / selectedTotals.income) * 100 : 0
  const compareSavingsRate = compareTotals.income ? (compareTotals.balance / compareTotals.income) * 100 : 0
  const selectedCategories = calculateCategoryTotals(selectedTransactions, 'expense')
  const compareCategories = calculateCategoryTotals(compareTransactions, 'expense')
  const categoryRows = [...new Set([...Object.keys(selectedCategories), ...Object.keys(compareCategories)])]
    .map((category) => ({
      category,
      current: selectedCategories[category] || 0,
      previous: compareCategories[category] || 0,
      difference: (selectedCategories[category] || 0) - (compareCategories[category] || 0),
    }))
    .sort((a, b) => Math.abs(b.difference) - Math.abs(a.difference))
  const chartMax = Math.max(selectedTotals.income, selectedTotals.expenses, compareTotals.income, compareTotals.expenses, 1)
  const hasData = selectedTransactions.length > 0 || compareTransactions.length > 0

  function change(metric) {
    const current = metric === 'income' ? selectedTotals.income : metric === 'expenses' ? selectedTotals.expenses : selectedTotals.balance
    const previous = metric === 'income' ? compareTotals.income : metric === 'expenses' ? compareTotals.expenses : compareTotals.balance
    return { absolute: current - previous, percent: percentageChange(current, previous) }
  }

  return (
    <div className="app-shell">
      <Sidebar user={user} />
      <main className="app-main">
        <div className="app-header">
          <div><h1>Monthly comparison</h1><p className="sub">Compare your real income, expenses, savings, and category spending.</p></div>
        </div>
        <div className="comparison-controls panel">
          <div className="field"><label htmlFor="comparison-primary">Month to review</label><input id="comparison-primary" type="month" value={selectedMonth} onChange={(event) => setSelectedMonth(event.target.value)} /></div>
          <span className="comparison-vs">vs</span>
          <div className="field"><label htmlFor="comparison-previous">Compare with</label><input id="comparison-previous" type="month" value={compareMonth} onChange={(event) => setCompareMonth(event.target.value)} /></div>
          <div className="comparison-month-names"><strong>{formatMonthLabel(selectedMonth)}</strong><span>compared with</span><strong>{formatMonthLabel(compareMonth)}</strong></div>
        </div>
        {!hasData ? <div className="panel empty-state"><h3>No transaction data for these months</h3><p>Add transactions for either selected month to see a comparison.</p><button className="btn btn-outline btn-sm" onClick={() => navigate('/transactions')}>Go to transactions</button></div> : <>
          <div className="stat-cards comparison-stats">
            {[
              ['Income', 'income', selectedTotals.income],
              ['Expenses', 'expenses', selectedTotals.expenses],
              ['Net savings', 'balance', selectedTotals.balance],
            ].map(([label, key, value]) => {
              const delta = change(key)
              return <div className={`stat-card ${key === 'expenses' ? 'expense' : key === 'balance' ? 'balance' : ''}`} key={key}>
                <div className="label">{label} · {formatMonthLabel(selectedMonth)}</div>
                <div className="value">{formatCurrency(value)}</div>
                <div className="comparison-delta">{delta.absolute > 0 ? '+' : ''}{formatCurrency(delta.absolute)} <span>({delta.percent}) vs {formatMonthLabel(compareMonth)}</span></div>
              </div>
            })}
            <div className="stat-card gold"><div className="label">Savings rate</div><div className="value">{selectedSavingsRate.toFixed(1)}%</div><div className="comparison-delta">{(selectedSavingsRate - compareSavingsRate) > 0 ? '+' : ''}{(selectedSavingsRate - compareSavingsRate).toFixed(1)} percentage points</div></div>
          </div>

          <div className="dashboard-grid comparison-grid">
            <section className="panel">
              <div className="panel-head"><div><span className="panel-kicker">Cash flow</span><h3>Income and expenses</h3></div></div>
              <div className="chart-legend"><span><i className="legend-dot" style={{ background: 'var(--primary)' }} />Income</span><span><i className="legend-dot" style={{ background: 'var(--expense)' }} />Expenses</span></div>
              <div className="comparison-chart" role="img" aria-label="Side-by-side income and expense comparison chart">
                {[{ label: formatMonthLabel(selectedMonth), totals: selectedTotals }, { label: formatMonthLabel(compareMonth), totals: compareTotals }].map(({ label, totals }) => (
                  <div className="comparison-chart-group" key={label}>
                    <div className="comparison-chart-bars">
                      <div className="comparison-chart-bar income" style={{ height: `${totals.income ? Math.max(2, totals.income / chartMax * 100) : 0}%` }} title={`Income: ${formatCurrency(totals.income)}`} />
                      <div className="comparison-chart-bar expense" style={{ height: `${totals.expenses ? Math.max(2, totals.expenses / chartMax * 100) : 0}%` }} title={`Expenses: ${formatCurrency(totals.expenses)}`} />
                    </div><span>{label}</span>
                  </div>
                ))}
              </div>
              <div className="comparison-chart-values"><span>{formatCurrency(selectedTotals.income)} income · {formatCurrency(selectedTotals.expenses)} expenses</span><span>{formatCurrency(compareTotals.income)} income · {formatCurrency(compareTotals.expenses)} expenses</span></div>
            </section>
            <section className="panel">
              <div className="panel-head"><div><span className="panel-kicker">Spending</span><h3>Category changes</h3></div></div>
              {categoryRows.length ? <div className="category-change-list">{categoryRows.map((row) => {
                const max = Math.max(row.current, row.previous, 1)
                return <div className="category-change-row" key={row.category}>
                  <div className="category-change-head"><strong>{row.category}</strong><span className={row.difference > 0 ? 'change-up' : row.difference < 0 ? 'change-down' : ''}>{row.difference > 0 ? '↑ ' : row.difference < 0 ? '↓ ' : '— '}{formatCurrency(Math.abs(row.difference))}</span></div>
                  <div className="category-change-bars"><i className="current" style={{ width: `${row.current / max * 100}%` }} /><i className="previous" style={{ width: `${row.previous / max * 100}%` }} /></div>
                  <small>{formatMonthLabel(selectedMonth)} {formatCurrency(row.current)} · {formatMonthLabel(compareMonth)} {formatCurrency(row.previous)}</small>
                </div>
              })}</div> : <p>No expense categories recorded for these months.</p>}
            </section>
          </div>
          <div className="dashboard-insight"><div className="insight-mark">i</div><div><span>Based on the selected months</span><strong>{categoryRows.length ? `${categoryRows[0].category} spending ${categoryRows[0].difference > 0 ? 'increased' : categoryRows[0].difference < 0 ? 'decreased' : 'was unchanged'} by ${formatCurrency(Math.abs(categoryRows[0].difference))}.` : `No category expenses to compare between ${formatMonthLabel(selectedMonth)} and ${formatMonthLabel(compareMonth)}.`}</strong></div></div>
        </>}
      </main>
    </div>
  )
}

export default Comparison
