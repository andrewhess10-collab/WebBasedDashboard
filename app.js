// Accounting Dashboard Application
// Sample Data and Interactive Functionality

// ============================================
// SAMPLE DATA
// ============================================

const sampleData = {
    // Financial KPIs
    kpis: {
        totalRevenue: 248750.00,
        totalExpenses: 142380.00,
        netProfit: 106370.00,
        cashFlow: 89540.00
    },

    // Monthly revenue and expenses data for charts
    monthlyData: {
        labels: ['Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'],
        revenue: [35200, 42100, 38750, 45600, 41200, 45900],
        expenses: [22400, 25800, 21950, 24300, 23180, 24750]
    },

    // Expense breakdown by category
    expenseCategories: {
        labels: ['Payroll', 'Marketing', 'Operations', 'Technology', 'Office', 'Other'],
        values: [52000, 28500, 24300, 18750, 12830, 6000],
        colors: [
            '#4F46E5',
            '#10B981',
            '#F59E0B',
            '#EF4444',
            '#8B5CF6',
            '#6B7280'
        ]
    },

    // Account balances
    accounts: [
        { name: 'Business Checking', number: '****4521', balance: 78450.00, type: 'bank' },
        { name: 'Savings Account', number: '****8834', balance: 125000.00, type: 'savings' },
        { name: 'Credit Card', number: '****2290', balance: -8450.00, type: 'credit' },
        { name: 'Payroll Account', number: '****7712', balance: 35620.00, type: 'bank' }
    ],

    // Recent transactions
    transactions: [
        { date: '2026-01-14', description: 'Client Payment - Acme Corp', category: 'Revenue', amount: 12500.00, type: 'income', status: 'completed' },
        { date: '2026-01-13', description: 'Office Supplies - Staples', category: 'Office', amount: -245.80, type: 'expense', status: 'completed' },
        { date: '2026-01-13', description: 'Software Subscription', category: 'Technology', amount: -299.00, type: 'expense', status: 'completed' },
        { date: '2026-01-12', description: 'Client Payment - TechStart', category: 'Revenue', amount: 8750.00, type: 'income', status: 'pending' },
        { date: '2026-01-12', description: 'Google Ads Campaign', category: 'Marketing', amount: -1500.00, type: 'expense', status: 'completed' },
        { date: '2026-01-11', description: 'Employee Reimbursement', category: 'Operations', amount: -425.00, type: 'expense', status: 'completed' },
        { date: '2026-01-10', description: 'Client Payment - GlobalTech', category: 'Revenue', amount: 15000.00, type: 'income', status: 'completed' },
        { date: '2026-01-09', description: 'AWS Hosting Fees', category: 'Technology', amount: -850.00, type: 'expense', status: 'completed' }
    ],

    // Pending invoices
    invoices: [
        { client: 'Acme Corporation', date: 'Due Jan 20, 2026', amount: 8500.00 },
        { client: 'TechStart Inc', date: 'Due Jan 25, 2026', amount: 12750.00 },
        { client: 'Global Industries', date: 'Due Feb 1, 2026', amount: 6200.00 },
        { client: 'StartupXYZ', date: 'Due Feb 5, 2026', amount: 4800.00 }
    ],

    // Summary data
    summary: {
        accountsReceivable: 32250.00,
        accountsPayable: 15420.00,
        outstandingInvoices: 8,
        profitMargin: 42.8
    }
};

// ============================================
// UTILITY FUNCTIONS
// ============================================

function formatCurrency(amount) {
    const absAmount = Math.abs(amount);
    const formatted = new Intl.NumberFormat('en-US', {
        style: 'currency',
        currency: 'USD',
        minimumFractionDigits: 0,
        maximumFractionDigits: 0
    }).format(absAmount);

    return amount < 0 ? `-${formatted}` : formatted;
}

function formatDate(dateString) {
    const date = new Date(dateString);
    return date.toLocaleDateString('en-US', {
        month: 'short',
        day: 'numeric',
        year: 'numeric'
    });
}

// ============================================
// DOM POPULATION FUNCTIONS
// ============================================

function updateKPIs() {
    document.getElementById('totalRevenue').textContent = formatCurrency(sampleData.kpis.totalRevenue);
    document.getElementById('totalExpenses').textContent = formatCurrency(sampleData.kpis.totalExpenses);
    document.getElementById('netProfit').textContent = formatCurrency(sampleData.kpis.netProfit);
    document.getElementById('cashFlow').textContent = formatCurrency(sampleData.kpis.cashFlow);
}

function populateAccounts() {
    const accountsList = document.getElementById('accountsList');
    accountsList.innerHTML = '';

    sampleData.accounts.forEach(account => {
        const accountHtml = `
            <div class="account-item">
                <div class="account-info">
                    <div class="account-icon ${account.type}">
                        ${account.type === 'bank' ? '&#127974;' : account.type === 'savings' ? '&#128176;' : '&#128179;'}
                    </div>
                    <div class="account-details">
                        <span class="account-name">${account.name}</span>
                        <span class="account-number">${account.number}</span>
                    </div>
                </div>
                <span class="account-balance ${account.balance >= 0 ? 'positive' : 'negative'}">
                    ${formatCurrency(account.balance)}
                </span>
            </div>
        `;
        accountsList.insertAdjacentHTML('beforeend', accountHtml);
    });
}

function populateTransactions() {
    const transactionsBody = document.getElementById('transactionsBody');
    transactionsBody.innerHTML = '';

    sampleData.transactions.forEach(transaction => {
        const transactionHtml = `
            <tr>
                <td>${formatDate(transaction.date)}</td>
                <td>${transaction.description}</td>
                <td><span class="category-tag">${transaction.category}</span></td>
                <td class="transaction-amount ${transaction.type}">
                    ${transaction.type === 'income' ? '+' : ''}${formatCurrency(transaction.amount)}
                </td>
                <td><span class="status-badge ${transaction.status}">${transaction.status.charAt(0).toUpperCase() + transaction.status.slice(1)}</span></td>
            </tr>
        `;
        transactionsBody.insertAdjacentHTML('beforeend', transactionHtml);
    });
}

function populateInvoices() {
    const invoicesList = document.getElementById('invoicesList');
    invoicesList.innerHTML = '';

    sampleData.invoices.forEach(invoice => {
        const invoiceHtml = `
            <div class="invoice-item">
                <div class="invoice-info">
                    <span class="invoice-client">${invoice.client}</span>
                    <span class="invoice-date">${invoice.date}</span>
                </div>
                <span class="invoice-amount">${formatCurrency(invoice.amount)}</span>
            </div>
        `;
        invoicesList.insertAdjacentHTML('beforeend', invoiceHtml);
    });
}

function updateSummary() {
    document.getElementById('accountsReceivable').textContent = formatCurrency(sampleData.summary.accountsReceivable);
    document.getElementById('accountsPayable').textContent = formatCurrency(sampleData.summary.accountsPayable);
    document.getElementById('outstandingInvoices').textContent = sampleData.summary.outstandingInvoices;
    document.getElementById('profitMargin').textContent = sampleData.summary.profitMargin + '%';
}

// ============================================
// CHART FUNCTIONS
// ============================================

let revenueExpenseChart = null;
let expenseBreakdownChart = null;

function initializeCharts() {
    // Revenue vs Expenses Line Chart
    const revenueExpenseCtx = document.getElementById('revenueExpenseChart').getContext('2d');

    revenueExpenseChart = new Chart(revenueExpenseCtx, {
        type: 'line',
        data: {
            labels: sampleData.monthlyData.labels,
            datasets: [
                {
                    label: 'Revenue',
                    data: sampleData.monthlyData.revenue,
                    borderColor: '#10B981',
                    backgroundColor: 'rgba(16, 185, 129, 0.1)',
                    borderWidth: 3,
                    fill: true,
                    tension: 0.4,
                    pointBackgroundColor: '#10B981',
                    pointBorderColor: '#fff',
                    pointBorderWidth: 2,
                    pointRadius: 5,
                    pointHoverRadius: 7
                },
                {
                    label: 'Expenses',
                    data: sampleData.monthlyData.expenses,
                    borderColor: '#EF4444',
                    backgroundColor: 'rgba(239, 68, 68, 0.1)',
                    borderWidth: 3,
                    fill: true,
                    tension: 0.4,
                    pointBackgroundColor: '#EF4444',
                    pointBorderColor: '#fff',
                    pointBorderWidth: 2,
                    pointRadius: 5,
                    pointHoverRadius: 7
                }
            ]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            plugins: {
                legend: {
                    display: false
                },
                tooltip: {
                    backgroundColor: '#1F2937',
                    titleColor: '#F9FAFB',
                    bodyColor: '#F9FAFB',
                    borderColor: '#374151',
                    borderWidth: 1,
                    padding: 12,
                    cornerRadius: 8,
                    displayColors: true,
                    callbacks: {
                        label: function(context) {
                            return context.dataset.label + ': ' + formatCurrency(context.raw);
                        }
                    }
                }
            },
            scales: {
                x: {
                    grid: {
                        display: false
                    },
                    ticks: {
                        color: '#6B7280',
                        font: {
                            size: 12
                        }
                    }
                },
                y: {
                    grid: {
                        color: '#E5E7EB',
                        drawBorder: false
                    },
                    ticks: {
                        color: '#6B7280',
                        font: {
                            size: 12
                        },
                        callback: function(value) {
                            return '$' + (value / 1000) + 'k';
                        }
                    },
                    beginAtZero: true
                }
            },
            interaction: {
                intersect: false,
                mode: 'index'
            }
        }
    });

    // Expense Breakdown Doughnut Chart
    const expenseBreakdownCtx = document.getElementById('expenseBreakdownChart').getContext('2d');

    expenseBreakdownChart = new Chart(expenseBreakdownCtx, {
        type: 'doughnut',
        data: {
            labels: sampleData.expenseCategories.labels,
            datasets: [{
                data: sampleData.expenseCategories.values,
                backgroundColor: sampleData.expenseCategories.colors,
                borderColor: '#FFFFFF',
                borderWidth: 3,
                hoverOffset: 10
            }]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            cutout: '65%',
            plugins: {
                legend: {
                    position: 'bottom',
                    labels: {
                        padding: 20,
                        usePointStyle: true,
                        pointStyle: 'circle',
                        font: {
                            size: 12
                        },
                        color: '#6B7280'
                    }
                },
                tooltip: {
                    backgroundColor: '#1F2937',
                    titleColor: '#F9FAFB',
                    bodyColor: '#F9FAFB',
                    borderColor: '#374151',
                    borderWidth: 1,
                    padding: 12,
                    cornerRadius: 8,
                    callbacks: {
                        label: function(context) {
                            const total = context.dataset.data.reduce((a, b) => a + b, 0);
                            const percentage = ((context.raw / total) * 100).toFixed(1);
                            return context.label + ': ' + formatCurrency(context.raw) + ' (' + percentage + '%)';
                        }
                    }
                }
            }
        }
    });
}

// ============================================
// EVENT HANDLERS
// ============================================

function setupEventHandlers() {
    // Date range filter
    const dateRangeSelect = document.getElementById('dateRange');
    dateRangeSelect.addEventListener('change', function() {
        // Simulate data refresh based on date range
        console.log('Date range changed to:', this.value, 'days');
        refreshDashboard();
    });

    // Quick action buttons
    const quickActions = document.querySelectorAll('.quick-action');
    quickActions.forEach(action => {
        action.addEventListener('click', function() {
            const actionName = this.querySelector('span:last-child').textContent;
            console.log('Quick action clicked:', actionName);
            alert(`${actionName} feature would open here.`);
        });
    });

    // Navigation items
    const navItems = document.querySelectorAll('.nav-item');
    navItems.forEach(item => {
        item.addEventListener('click', function(e) {
            e.preventDefault();
            navItems.forEach(nav => nav.classList.remove('active'));
            this.classList.add('active');
        });
    });

    // New Transaction button
    const newTransactionBtn = document.querySelector('.btn-primary');
    newTransactionBtn.addEventListener('click', function() {
        alert('New Transaction form would open here.');
    });
}

function refreshDashboard() {
    // Animate KPI values
    animateValue('totalRevenue', 0, sampleData.kpis.totalRevenue, 1000);
    animateValue('totalExpenses', 0, sampleData.kpis.totalExpenses, 1000);
    animateValue('netProfit', 0, sampleData.kpis.netProfit, 1000);
    animateValue('cashFlow', 0, sampleData.kpis.cashFlow, 1000);
}

function animateValue(elementId, start, end, duration) {
    const element = document.getElementById(elementId);
    const range = end - start;
    const startTime = performance.now();

    function update(currentTime) {
        const elapsed = currentTime - startTime;
        const progress = Math.min(elapsed / duration, 1);

        // Easing function for smooth animation
        const easeOutQuart = 1 - Math.pow(1 - progress, 4);
        const current = start + (range * easeOutQuart);

        element.textContent = formatCurrency(current);

        if (progress < 1) {
            requestAnimationFrame(update);
        }
    }

    requestAnimationFrame(update);
}

// ============================================
// INITIALIZATION
// ============================================

document.addEventListener('DOMContentLoaded', function() {
    // Initialize all dashboard components
    updateKPIs();
    populateAccounts();
    populateTransactions();
    populateInvoices();
    updateSummary();
    initializeCharts();
    setupEventHandlers();

    // Add initial animation to KPIs
    setTimeout(() => {
        refreshDashboard();
    }, 500);

    console.log('Accounting Dashboard initialized successfully!');
});

// ============================================
// EXPORT FOR TESTING (if needed)
// ============================================

if (typeof module !== 'undefined' && module.exports) {
    module.exports = {
        sampleData,
        formatCurrency,
        formatDate
    };
}
