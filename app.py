"""
Private Credit Fund Dashboard - Main Flask Application
A comprehensive web-based accounting and operations dashboard for private credit funds.
"""
import os
from flask import Flask, render_template, jsonify, request, session, redirect, url_for, flash
from datetime import datetime, timedelta
from decimal import Decimal
import json

from config import config
from database import DatabaseManager, get_db
from utils import (
    format_currency, format_percentage, format_date, format_number,
    calculate_weighted_average, calculate_days_between
)

app = Flask(__name__)

# Load configuration
env = os.environ.get('FLASK_ENV', 'development')
app.config.from_object(config[env])

# Initialize database manager
db_manager = DatabaseManager(app.config)


# ============================================================================
# Template Filters
# ============================================================================
@app.template_filter('currency')
def currency_filter(value):
    """Format value as currency"""
    return format_currency(value)


@app.template_filter('percentage')
def percentage_filter(value, decimals=2):
    """Format value as percentage"""
    return format_percentage(value, decimals)


@app.template_filter('date')
def date_filter(value, format_str=None):
    """Format date value"""
    return format_date(value, format_str or app.config['DISPLAY_DATE_FORMAT'])


@app.template_filter('number')
def number_filter(value, decimals=0):
    """Format number with commas"""
    return format_number(value, decimals)


# ============================================================================
# Context Processors
# ============================================================================
@app.context_processor
def inject_globals():
    """Inject global variables into all templates"""
    return {
        'current_date': datetime.now(),
        'app_name': 'Private Credit Fund Dashboard',
        'version': '1.0.0'
    }


# ============================================================================
# Error Handlers
# ============================================================================
@app.errorhandler(404)
def not_found_error(error):
    return render_template('errors/404.html'), 404


@app.errorhandler(500)
def internal_error(error):
    return render_template('errors/500.html'), 500


# ============================================================================
# Module 1: Executive Dashboard Routes
# ============================================================================
@app.route('/')
@app.route('/dashboard')
def dashboard():
    """
    Executive Dashboard - Main landing page with KPIs, charts, and alerts
    """
    db = get_db()

    # Calculate all KPIs
    kpis = calculate_dashboard_kpis(db)

    # Get upcoming events and alerts
    upcoming = get_upcoming_events(db)

    # Get watchlist items
    watchlist = get_watchlist_items(db)

    # Get recent activity
    recent_activity = get_recent_activity(db)

    # Get alerts and notifications
    alerts = get_dashboard_alerts(db)

    return render_template('dashboard/index.html',
                          kpis=kpis,
                          upcoming=upcoming,
                          watchlist=watchlist,
                          recent_activity=recent_activity,
                          alerts=alerts)


@app.route('/api/dashboard/kpis')
def api_dashboard_kpis():
    """API endpoint for dashboard KPIs (for AJAX refresh)"""
    db = get_db()
    kpis = calculate_dashboard_kpis(db)
    return jsonify(kpis)


@app.route('/api/dashboard/charts/aum-trend')
def api_aum_trend():
    """API endpoint for AUM trend chart data"""
    db = get_db()
    months = request.args.get('months', 12, type=int)
    data = get_aum_trend_data(db, months)
    return jsonify(data)


@app.route('/api/dashboard/charts/yield-spread')
def api_yield_spread():
    """API endpoint for yield/spread distribution chart"""
    db = get_db()
    data = get_yield_spread_data(db)
    return jsonify(data)


@app.route('/api/dashboard/charts/maturity-profile')
def api_maturity_profile():
    """API endpoint for loan maturity profile chart"""
    db = get_db()
    data = get_maturity_profile_data(db)
    return jsonify(data)


@app.route('/api/dashboard/charts/concentration')
def api_concentration():
    """API endpoint for portfolio concentration chart"""
    db = get_db()
    by = request.args.get('by', 'industry')
    data = get_concentration_data(db, by)
    return jsonify(data)


# ============================================================================
# Module 2: Portfolio & Loan Management Routes
# ============================================================================
@app.route('/portfolio')
@app.route('/portfolio/loans')
def loan_book():
    """Loan Book Register - Comprehensive loan tracking"""
    db = get_db()
    loans = db.get_all_loans()
    summary = db.get_loan_summary()
    return render_template('portfolio/loan_book.html',
                          loans=loans,
                          summary=summary)


@app.route('/portfolio/loans/<int:loan_id>')
def loan_detail(loan_id):
    """Loan Detail View"""
    db = get_db()
    loan = db.get_loan(loan_id)
    if not loan:
        flash('Loan not found', 'error')
        return redirect(url_for('loan_book'))

    transactions = db.get_loan_transactions(loan_id)
    covenants = db.get_loan_covenants(loan_id)
    accruals = db.get_loan_accruals(loan_id)

    return render_template('portfolio/loan_detail.html',
                          loan=loan,
                          transactions=transactions,
                          covenants=covenants,
                          accruals=accruals)


@app.route('/portfolio/borrowers')
def borrower_summary():
    """Borrower Summary View"""
    db = get_db()
    borrowers = db.get_all_borrowers()
    return render_template('portfolio/borrowers.html', borrowers=borrowers)


@app.route('/portfolio/watchlist')
def watchlist():
    """Portfolio Watchlist"""
    db = get_db()
    watchlist_items = db.get_watchlist()
    return render_template('portfolio/watchlist.html', watchlist=watchlist_items)


@app.route('/portfolio/covenants')
def covenant_tracking():
    """Covenant Tracking Dashboard"""
    db = get_db()
    covenants = db.get_all_covenants()
    upcoming_tests = db.get_upcoming_covenant_tests(days=30)
    return render_template('portfolio/covenants.html',
                          covenants=covenants,
                          upcoming_tests=upcoming_tests)


# ============================================================================
# Module 3: Fund Accounting & GL Routes
# ============================================================================
@app.route('/accounting')
@app.route('/accounting/trial-balance')
def trial_balance():
    """Enhanced Trial Balance View"""
    db = get_db()
    fund_id = request.args.get('fund_id', type=int)
    as_of_date = request.args.get('as_of', datetime.now().strftime('%Y-%m-%d'))

    trial_balance_data = db.get_trial_balance(fund_id, as_of_date)
    funds = db.get_all_funds()

    return render_template('accounting/trial_balance.html',
                          trial_balance=trial_balance_data,
                          funds=funds,
                          selected_fund=fund_id,
                          as_of_date=as_of_date)


@app.route('/accounting/journal-entry', methods=['GET', 'POST'])
def journal_entry():
    """Journal Entry System"""
    db = get_db()

    if request.method == 'POST':
        # Process journal entry
        entry_data = request.get_json() if request.is_json else request.form
        result = db.post_journal_entry(entry_data)
        if result['success']:
            flash('Journal entry posted successfully', 'success')
            return jsonify(result) if request.is_json else redirect(url_for('journal_log'))
        else:
            flash(result['error'], 'error')

    accounts = db.get_chart_of_accounts()
    funds = db.get_all_funds()
    templates = db.get_journal_templates()

    return render_template('accounting/journal_entry.html',
                          accounts=accounts,
                          funds=funds,
                          templates=templates)


@app.route('/accounting/journal-log')
def journal_log():
    """Journal Entry Log"""
    db = get_db()
    page = request.args.get('page', 1, type=int)
    per_page = app.config['ITEMS_PER_PAGE']

    entries = db.get_journal_entries(page, per_page)
    return render_template('accounting/journal_log.html', entries=entries)


@app.route('/accounting/chart-of-accounts')
def chart_of_accounts():
    """Chart of Accounts Management"""
    db = get_db()
    accounts = db.get_chart_of_accounts()
    return render_template('accounting/chart_of_accounts.html', accounts=accounts)


@app.route('/accounting/bank-reconciliation')
def bank_reconciliation():
    """Bank Reconciliation"""
    db = get_db()
    accounts = db.get_bank_accounts()
    return render_template('accounting/bank_reconciliation.html', accounts=accounts)


# ============================================================================
# Module 4: Investor Accounting Routes
# ============================================================================
@app.route('/investors')
def investor_list():
    """Investor Master List"""
    db = get_db()
    investors = db.get_all_investors()
    summary = db.get_investor_summary()
    return render_template('investors/investor_list.html',
                          investors=investors,
                          summary=summary)


@app.route('/investors/<int:investor_id>')
def investor_detail(investor_id):
    """Investor Detail View"""
    db = get_db()
    investor = db.get_investor(investor_id)
    if not investor:
        flash('Investor not found', 'error')
        return redirect(url_for('investor_list'))

    capital_activity = db.get_investor_capital_activity(investor_id)
    statements = db.get_investor_statements(investor_id)

    return render_template('investors/investor_detail.html',
                          investor=investor,
                          capital_activity=capital_activity,
                          statements=statements)


@app.route('/investors/capital-calls', methods=['GET', 'POST'])
def capital_calls():
    """Capital Call Management"""
    db = get_db()

    if request.method == 'POST':
        call_data = request.get_json() if request.is_json else request.form
        result = db.process_capital_call(call_data)
        if result['success']:
            flash('Capital call processed successfully', 'success')
        else:
            flash(result['error'], 'error')

    calls = db.get_capital_calls()
    return render_template('investors/capital_calls.html', calls=calls)


@app.route('/investors/distributions')
def distributions():
    """Distribution Management"""
    db = get_db()
    distributions = db.get_distributions()
    return render_template('investors/distributions.html', distributions=distributions)


@app.route('/investors/waterfall')
def waterfall_calculator():
    """Waterfall Calculator"""
    db = get_db()
    funds = db.get_all_funds()
    return render_template('investors/waterfall.html', funds=funds)


@app.route('/api/investors/waterfall/calculate', methods=['POST'])
def api_calculate_waterfall():
    """API endpoint for waterfall calculation"""
    db = get_db()
    params = request.get_json()
    result = calculate_waterfall(db, params)
    return jsonify(result)


# ============================================================================
# Module 5: Performance & Analytics Routes
# ============================================================================
@app.route('/analytics')
@app.route('/analytics/performance')
def performance():
    """Fund Performance Dashboard"""
    db = get_db()
    fund_id = request.args.get('fund_id', type=int)
    metrics = calculate_performance_metrics(db, fund_id)
    return render_template('analytics/performance.html', metrics=metrics)


@app.route('/analytics/concentration')
def concentration():
    """Portfolio Concentration Analysis"""
    db = get_db()
    concentration_data = get_all_concentration_data(db)
    return render_template('analytics/concentration.html', data=concentration_data)


@app.route('/analytics/yield')
def yield_analysis():
    """Yield Analysis"""
    db = get_db()
    yield_data = get_yield_analysis_data(db)
    return render_template('analytics/yield.html', data=yield_data)


# ============================================================================
# Module 6: Cash Management Routes
# ============================================================================
@app.route('/cash')
@app.route('/cash/position')
def cash_position():
    """Cash Position Dashboard"""
    db = get_db()
    position = calculate_cash_position(db)
    return render_template('cash/position.html', position=position)


@app.route('/cash/forecast')
def cash_forecast():
    """Cash Forecasting"""
    db = get_db()
    weeks = request.args.get('weeks', 13, type=int)
    forecast = generate_cash_forecast(db, weeks)
    return render_template('cash/forecast.html', forecast=forecast)


@app.route('/cash/upcoming-payments')
def upcoming_payments():
    """Upcoming Payments Schedule"""
    db = get_db()
    days = request.args.get('days', 30, type=int)
    payments = db.get_upcoming_payments(days)
    return render_template('cash/upcoming_payments.html', payments=payments)


# ============================================================================
# Module 7: Reporting Routes
# ============================================================================
@app.route('/reports')
def reports_index():
    """Reports Index"""
    return render_template('reports/index.html')


@app.route('/reports/schedule-of-investments')
def schedule_of_investments():
    """Schedule of Investments Report"""
    db = get_db()
    as_of_date = request.args.get('as_of', datetime.now().strftime('%Y-%m-%d'))
    fund_id = request.args.get('fund_id', type=int)
    soi_data = db.get_schedule_of_investments(fund_id, as_of_date)
    return render_template('reports/schedule_of_investments.html',
                          data=soi_data,
                          as_of_date=as_of_date)


@app.route('/reports/generate/<report_type>')
def generate_report(report_type):
    """Generate Report (PDF/Excel)"""
    db = get_db()
    format_type = request.args.get('format', 'pdf')
    # Report generation logic here
    return jsonify({'status': 'Report generation initiated'})


# ============================================================================
# Module 8: Operations Routes
# ============================================================================
@app.route('/operations')
@app.route('/operations/month-end')
def month_end_close():
    """Month-End Close Checklist"""
    db = get_db()
    period = request.args.get('period', datetime.now().strftime('%Y-%m'))
    checklist = db.get_month_end_checklist(period)
    return render_template('operations/month_end.html',
                          checklist=checklist,
                          period=period)


@app.route('/operations/data-quality')
def data_quality():
    """Data Quality Dashboard"""
    db = get_db()
    issues = db.get_data_quality_issues()
    return render_template('operations/data_quality.html', issues=issues)


@app.route('/operations/tasks')
def tasks():
    """Task Management"""
    db = get_db()
    tasks = db.get_tasks()
    return render_template('operations/tasks.html', tasks=tasks)


# ============================================================================
# Module 9: Rate Management Routes
# ============================================================================
@app.route('/rates')
def rates():
    """Index Rate Management"""
    db = get_db()
    rates = db.get_index_rates()
    missing = db.get_missing_rates()
    return render_template('rates/index.html', rates=rates, missing=missing)


@app.route('/rates/upload', methods=['POST'])
def upload_rates():
    """Upload Rate Data"""
    db = get_db()
    if 'file' in request.files:
        file = request.files['file']
        result = db.import_rates_csv(file)
        return jsonify(result)
    return jsonify({'error': 'No file provided'}), 400


# ============================================================================
# Module 10: Compliance & Audit Routes
# ============================================================================
@app.route('/compliance')
def compliance():
    """Compliance Dashboard"""
    db = get_db()
    issues = db.get_compliance_issues()
    return render_template('compliance/index.html', issues=issues)


@app.route('/compliance/audit-trail')
def audit_trail():
    """Audit Trail Viewer"""
    db = get_db()
    page = request.args.get('page', 1, type=int)
    logs = db.get_audit_logs(page, app.config['ITEMS_PER_PAGE'])
    return render_template('compliance/audit_trail.html', logs=logs)


# ============================================================================
# Admin Routes
# ============================================================================
@app.route('/admin')
def admin():
    """Admin Dashboard"""
    return render_template('admin/index.html')


@app.route('/admin/settings')
def settings():
    """System Settings"""
    return render_template('admin/settings.html')


# ============================================================================
# Helper Functions for Dashboard KPIs
# ============================================================================
def calculate_dashboard_kpis(db):
    """Calculate all KPIs for the executive dashboard"""
    now = datetime.now()
    month_start = now.replace(day=1)
    quarter_start = now.replace(month=((now.month - 1) // 3) * 3 + 1, day=1)
    year_start = now.replace(month=1, day=1)

    # Get raw data from database
    loan_data = db.get_loan_summary()
    cash_data = db.get_cash_position()
    income_data = db.get_income_summary(year_start, now)

    # Calculate KPIs
    total_aum = loan_data.get('total_funded_balance', 0) + cash_data.get('total_cash', 0)

    # Weighted average calculations
    gross_yield = calculate_weighted_yield(db)
    weighted_spread = calculate_weighted_spread(db)

    # Net Interest Income calculations
    nii_mtd = income_data.get('nii_mtd', 0)
    nii_qtd = income_data.get('nii_qtd', 0)
    nii_ytd = income_data.get('nii_ytd', 0)

    # Cash metrics
    cash_available = cash_data.get('available_cash', 0)
    unfunded_commitments = loan_data.get('total_unfunded', 0)

    # Risk metrics
    days_cash_on_hand = calculate_days_cash(db, cash_available)
    portfolio_at_risk = calculate_portfolio_at_risk(db, total_aum)

    return {
        'total_aum': {
            'value': total_aum,
            'change': calculate_change(db, 'aum'),
            'trend': get_sparkline_data(db, 'aum', 30)
        },
        'gross_yield': {
            'value': gross_yield,
            'change': calculate_change(db, 'yield'),
            'trend': get_sparkline_data(db, 'yield', 30)
        },
        'net_interest_income': {
            'mtd': nii_mtd,
            'qtd': nii_qtd,
            'ytd': nii_ytd,
            'change': calculate_change(db, 'nii')
        },
        'cash_available': {
            'value': cash_available,
            'committed_unfunded': unfunded_commitments,
            'payables_due': cash_data.get('payables_due', 0)
        },
        'unfunded_commitments': {
            'value': unfunded_commitments,
            'by_borrower': db.get_unfunded_by_borrower()
        },
        'weighted_spread': {
            'value': weighted_spread,
            'distribution': get_spread_distribution(db)
        },
        'days_cash_on_hand': {
            'value': days_cash_on_hand,
            'trend': get_sparkline_data(db, 'days_cash', 30)
        },
        'portfolio_at_risk': {
            'value': portfolio_at_risk,
            'watchlist_count': db.get_watchlist_count()
        }
    }


def calculate_weighted_yield(db):
    """Calculate weighted average yield across portfolio"""
    loans = db.get_loans_with_rates()
    if not loans:
        return 0

    total_balance = sum(loan.get('funded_balance', 0) for loan in loans)
    if total_balance == 0:
        return 0

    weighted_rate = sum(
        loan.get('funded_balance', 0) * loan.get('all_in_rate', 0)
        for loan in loans
    )
    return weighted_rate / total_balance


def calculate_weighted_spread(db):
    """Calculate weighted average spread over index"""
    loans = db.get_loans_with_rates()
    if not loans:
        return 0

    total_balance = sum(loan.get('funded_balance', 0) for loan in loans)
    if total_balance == 0:
        return 0

    weighted_spread = sum(
        loan.get('funded_balance', 0) * loan.get('spread', 0)
        for loan in loans
    )
    return weighted_spread / total_balance


def calculate_days_cash(db, cash_available):
    """Calculate days of cash on hand"""
    avg_daily_expense = db.get_average_daily_expense()
    if avg_daily_expense == 0:
        return 999  # Effectively infinite
    return int(cash_available / avg_daily_expense)


def calculate_portfolio_at_risk(db, total_aum):
    """Calculate portfolio at risk percentage"""
    if total_aum == 0:
        return 0
    watchlist_balance = db.get_watchlist_balance()
    return (watchlist_balance / total_aum) * 100


def calculate_change(db, metric):
    """Calculate period-over-period change for a metric"""
    # This would compare current value to prior period
    # Simplified for now
    return db.get_metric_change(metric)


def get_sparkline_data(db, metric, days):
    """Get sparkline trend data for a metric"""
    return db.get_metric_history(metric, days)


def get_spread_distribution(db):
    """Get spread distribution for chart"""
    return db.get_spread_distribution()


def get_upcoming_events(db):
    """Get upcoming events for dashboard"""
    return {
        'covenant_tests': db.get_upcoming_covenant_tests(30),
        'interest_payments': db.get_expected_interest_payments(7),
        'commitment_expirations': db.get_expiring_commitments(30),
        'rate_resets': db.get_upcoming_rate_resets(14)
    }


def get_watchlist_items(db):
    """Get watchlist items for dashboard"""
    return db.get_watchlist()


def get_recent_activity(db):
    """Get recent activity for dashboard"""
    return db.get_recent_transactions(10)


def get_dashboard_alerts(db):
    """Get alerts and notifications for dashboard"""
    alerts = []

    # Covenant alerts
    covenant_tests = db.get_upcoming_covenant_tests(30)
    for test in covenant_tests:
        alerts.append({
            'type': 'covenant',
            'severity': 'warning',
            'message': f"Covenant test due in {test['days_until']} days: {test['borrower']}",
            'link': url_for('loan_detail', loan_id=test['loan_id'])
        })

    # Missing rate alerts
    missing_rates = db.get_missing_rates()
    for rate in missing_rates:
        alerts.append({
            'type': 'rate',
            'severity': 'error',
            'message': f"Missing rate data: {rate['index']} for {rate['date']}",
            'link': url_for('rates')
        })

    # Reconciliation exceptions
    exceptions = db.get_reconciliation_exceptions()
    for exc in exceptions:
        alerts.append({
            'type': 'reconciliation',
            'severity': 'warning',
            'message': f"Reconciliation exception: {exc['description']}",
            'link': url_for('bank_reconciliation')
        })

    return sorted(alerts, key=lambda x: {'error': 0, 'warning': 1, 'info': 2}.get(x['severity'], 3))


# Additional helper functions for other modules
def get_aum_trend_data(db, months):
    """Get AUM trend data for chart"""
    return db.get_aum_history(months)


def get_yield_spread_data(db):
    """Get yield/spread data for chart"""
    return db.get_yield_spread_distribution()


def get_maturity_profile_data(db):
    """Get maturity profile data for chart"""
    return db.get_maturity_profile()


def get_concentration_data(db, by):
    """Get concentration data by category"""
    if by == 'industry':
        return db.get_industry_concentration()
    elif by == 'borrower':
        return db.get_borrower_concentration()
    elif by == 'sponsor':
        return db.get_sponsor_concentration()
    elif by == 'geography':
        return db.get_geography_concentration()
    else:
        return db.get_industry_concentration()


def calculate_waterfall(db, params):
    """Calculate waterfall distribution"""
    fund_id = params.get('fund_id')
    waterfall_type = params.get('type', 'european')

    fund = db.get_fund(fund_id)
    investors = db.get_fund_investors(fund_id)
    capital_activity = db.get_fund_capital_activity(fund_id)

    # Calculate waterfall based on type
    if waterfall_type == 'european':
        return calculate_european_waterfall(fund, investors, capital_activity, params)
    else:
        return calculate_american_waterfall(fund, investors, capital_activity, params)


def calculate_european_waterfall(fund, investors, capital_activity, params):
    """European (whole fund) waterfall calculation"""
    # Implementation would go here
    return {'tiers': [], 'allocations': []}


def calculate_american_waterfall(fund, investors, capital_activity, params):
    """American (deal-by-deal) waterfall calculation"""
    # Implementation would go here
    return {'tiers': [], 'allocations': []}


def calculate_performance_metrics(db, fund_id):
    """Calculate fund performance metrics"""
    cash_flows = db.get_fund_cash_flows(fund_id)
    nav = db.get_fund_nav(fund_id)

    # Calculate IRR, MOIC, TVPI, DPI, RVPI
    return {
        'gross_irr': calculate_irr(cash_flows, nav, 'gross'),
        'net_irr': calculate_irr(cash_flows, nav, 'net'),
        'moic': calculate_moic(cash_flows, nav),
        'tvpi': calculate_tvpi(cash_flows, nav),
        'dpi': calculate_dpi(cash_flows),
        'rvpi': calculate_rvpi(cash_flows, nav)
    }


def calculate_irr(cash_flows, nav, type_):
    """Calculate IRR"""
    # IRR calculation implementation
    return 0.0


def calculate_moic(cash_flows, nav):
    """Calculate MOIC"""
    total_contributions = sum(cf['amount'] for cf in cash_flows if cf['type'] == 'contribution')
    total_distributions = sum(cf['amount'] for cf in cash_flows if cf['type'] == 'distribution')
    if total_contributions == 0:
        return 0
    return (total_distributions + nav) / total_contributions


def calculate_tvpi(cash_flows, nav):
    """Calculate TVPI"""
    return calculate_moic(cash_flows, nav)


def calculate_dpi(cash_flows):
    """Calculate DPI"""
    total_contributions = sum(cf['amount'] for cf in cash_flows if cf['type'] == 'contribution')
    total_distributions = sum(cf['amount'] for cf in cash_flows if cf['type'] == 'distribution')
    if total_contributions == 0:
        return 0
    return total_distributions / total_contributions


def calculate_rvpi(cash_flows, nav):
    """Calculate RVPI"""
    total_contributions = sum(cf['amount'] for cf in cash_flows if cf['type'] == 'contribution')
    if total_contributions == 0:
        return 0
    return nav / total_contributions


def get_all_concentration_data(db):
    """Get all concentration analysis data"""
    return {
        'by_borrower': db.get_borrower_concentration(),
        'by_industry': db.get_industry_concentration(),
        'by_geography': db.get_geography_concentration(),
        'by_sponsor': db.get_sponsor_concentration(),
        'by_lien': db.get_lien_concentration(),
        'by_maturity': db.get_maturity_concentration()
    }


def get_yield_analysis_data(db):
    """Get yield analysis data"""
    return {
        'yield_trend': db.get_yield_trend(),
        'spread_trend': db.get_spread_trend(),
        'rate_sensitivity': db.get_rate_sensitivity(),
        'income_bridge': db.get_income_bridge()
    }


def calculate_cash_position(db):
    """Calculate current cash position"""
    return db.get_cash_position_detail()


def generate_cash_forecast(db, weeks):
    """Generate cash forecast"""
    return db.generate_cash_forecast(weeks)


# ============================================================================
# Main Entry Point
# ============================================================================
if __name__ == '__main__':
    # Create data directory if it doesn't exist
    os.makedirs('data', exist_ok=True)
    os.makedirs('templates', exist_ok=True)
    os.makedirs('static', exist_ok=True)

    # Initialize database
    db_manager.initialize_database()

    # Run the application
    app.run(debug=True, host='0.0.0.0', port=5000)
