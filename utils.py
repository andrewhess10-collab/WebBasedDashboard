"""
Utility functions for Private Credit Fund Dashboard
"""
from datetime import datetime, timedelta
from decimal import Decimal, ROUND_HALF_UP
import re


def format_currency(value, currency='USD', include_symbol=True):
    """
    Format a value as currency

    Args:
        value: Numeric value to format
        currency: Currency code (default USD)
        include_symbol: Whether to include currency symbol

    Returns:
        Formatted currency string
    """
    if value is None:
        return '$0.00' if include_symbol else '0.00'

    try:
        value = float(value)
    except (ValueError, TypeError):
        return '$0.00' if include_symbol else '0.00'

    # Handle negative values
    is_negative = value < 0
    value = abs(value)

    # Format with commas and 2 decimal places
    formatted = '{:,.2f}'.format(value)

    if include_symbol:
        symbol = '$' if currency == 'USD' else currency + ' '
        formatted = symbol + formatted

    if is_negative:
        formatted = '(' + formatted + ')'

    return formatted


def format_currency_millions(value, currency='USD'):
    """
    Format a value as currency in millions

    Args:
        value: Numeric value to format
        currency: Currency code

    Returns:
        Formatted string (e.g., "$45.2M")
    """
    if value is None:
        return '$0.0M'

    try:
        value = float(value)
    except (ValueError, TypeError):
        return '$0.0M'

    millions = value / 1000000
    symbol = '$' if currency == 'USD' else currency + ' '

    if abs(millions) >= 1000:
        return f'{symbol}{millions/1000:.1f}B'
    elif abs(millions) >= 1:
        return f'{symbol}{millions:.1f}M'
    else:
        return f'{symbol}{value/1000:.1f}K'


def format_percentage(value, decimals=2, include_symbol=True):
    """
    Format a value as percentage

    Args:
        value: Numeric value (as decimal, e.g., 0.085 for 8.5%)
        decimals: Number of decimal places
        include_symbol: Whether to include % symbol

    Returns:
        Formatted percentage string
    """
    if value is None:
        return '0.00%' if include_symbol else '0.00'

    try:
        value = float(value)
    except (ValueError, TypeError):
        return '0.00%' if include_symbol else '0.00'

    # If value is already in percentage form (> 1), don't multiply
    if abs(value) > 1:
        pct = value
    else:
        pct = value * 100

    formatted = f'{pct:.{decimals}f}'

    if include_symbol:
        formatted += '%'

    return formatted


def format_basis_points(value):
    """
    Format a value as basis points

    Args:
        value: Numeric value in basis points

    Returns:
        Formatted string (e.g., "450 bps")
    """
    if value is None:
        return '0 bps'

    try:
        value = float(value)
    except (ValueError, TypeError):
        return '0 bps'

    return f'{value:.0f} bps'


def format_date(value, format_str='%m/%d/%Y'):
    """
    Format a date value

    Args:
        value: Date value (datetime, date, or string)
        format_str: Output format string

    Returns:
        Formatted date string
    """
    if value is None:
        return ''

    if isinstance(value, str):
        try:
            # Try parsing common date formats
            for fmt in ['%Y-%m-%d', '%Y-%m-%d %H:%M:%S', '%m/%d/%Y', '%d/%m/%Y']:
                try:
                    value = datetime.strptime(value, fmt)
                    break
                except ValueError:
                    continue
            else:
                return value  # Return original string if parsing fails
        except Exception:
            return value

    try:
        return value.strftime(format_str)
    except AttributeError:
        return str(value)


def format_datetime(value, format_str='%m/%d/%Y %I:%M %p'):
    """Format a datetime value"""
    return format_date(value, format_str)


def format_number(value, decimals=0):
    """
    Format a number with commas

    Args:
        value: Numeric value
        decimals: Number of decimal places

    Returns:
        Formatted number string
    """
    if value is None:
        return '0'

    try:
        value = float(value)
    except (ValueError, TypeError):
        return '0'

    if decimals == 0:
        return '{:,.0f}'.format(value)
    else:
        return f'{value:,.{decimals}f}'


def format_multiple(value, decimals=2):
    """
    Format a value as a multiple (e.g., 1.35x)

    Args:
        value: Numeric value
        decimals: Number of decimal places

    Returns:
        Formatted multiple string
    """
    if value is None:
        return '0.00x'

    try:
        value = float(value)
    except (ValueError, TypeError):
        return '0.00x'

    return f'{value:.{decimals}f}x'


def calculate_weighted_average(items, value_key, weight_key):
    """
    Calculate weighted average

    Args:
        items: List of dictionaries
        value_key: Key for the value to average
        weight_key: Key for the weight

    Returns:
        Weighted average value
    """
    if not items:
        return 0

    total_weight = sum(item.get(weight_key, 0) or 0 for item in items)
    if total_weight == 0:
        return 0

    weighted_sum = sum(
        (item.get(value_key, 0) or 0) * (item.get(weight_key, 0) or 0)
        for item in items
    )

    return weighted_sum / total_weight


def calculate_days_between(start_date, end_date):
    """
    Calculate days between two dates

    Args:
        start_date: Start date
        end_date: End date

    Returns:
        Number of days
    """
    if isinstance(start_date, str):
        start_date = datetime.strptime(start_date, '%Y-%m-%d')
    if isinstance(end_date, str):
        end_date = datetime.strptime(end_date, '%Y-%m-%d')

    if hasattr(start_date, 'date'):
        start_date = start_date.date() if hasattr(start_date, 'date') else start_date
    if hasattr(end_date, 'date'):
        end_date = end_date.date() if hasattr(end_date, 'date') else end_date

    return (end_date - start_date).days


def calculate_day_count(start_date, end_date, convention='Actual/360'):
    """
    Calculate day count based on convention

    Args:
        start_date: Period start date
        end_date: Period end date
        convention: Day count convention

    Returns:
        Tuple of (days_in_period, days_in_year)
    """
    actual_days = calculate_days_between(start_date, end_date)

    if convention == 'Actual/360':
        return (actual_days, 360)
    elif convention == 'Actual/365':
        return (actual_days, 365)
    elif convention == '30/360':
        # 30/360 calculation
        d1 = min(30, start_date.day)
        d2 = min(30, end_date.day) if d1 == 30 else end_date.day
        m1 = start_date.month
        m2 = end_date.month
        y1 = start_date.year
        y2 = end_date.year
        days_30_360 = 360 * (y2 - y1) + 30 * (m2 - m1) + (d2 - d1)
        return (days_30_360, 360)
    else:
        return (actual_days, 360)


def calculate_interest(principal, rate, days, days_in_year=360):
    """
    Calculate interest for a period

    Args:
        principal: Principal balance
        rate: Annual interest rate (decimal)
        days: Number of days in period
        days_in_year: Days in year for calculation

    Returns:
        Interest amount
    """
    try:
        principal = Decimal(str(principal))
        rate = Decimal(str(rate))
        days = Decimal(str(days))
        days_in_year = Decimal(str(days_in_year))

        interest = principal * rate * days / days_in_year
        return float(interest.quantize(Decimal('0.01'), rounding=ROUND_HALF_UP))
    except Exception:
        return 0


def parse_rate(rate_string):
    """
    Parse a rate string to decimal

    Args:
        rate_string: Rate as string (e.g., "5.25%", "525 bps", "0.0525")

    Returns:
        Rate as decimal
    """
    if rate_string is None:
        return 0

    if isinstance(rate_string, (int, float)):
        # Assume it's already a decimal if small, otherwise percentage
        if abs(rate_string) < 1:
            return float(rate_string)
        else:
            return float(rate_string) / 100

    rate_string = str(rate_string).strip().lower()

    # Check for basis points
    if 'bps' in rate_string or 'bp' in rate_string:
        bps = float(re.sub(r'[^\d.-]', '', rate_string))
        return bps / 10000

    # Check for percentage
    if '%' in rate_string:
        pct = float(re.sub(r'[^\d.-]', '', rate_string))
        return pct / 100

    # Assume it's a decimal
    try:
        value = float(rate_string)
        if value > 1:
            return value / 100
        return value
    except ValueError:
        return 0


def get_period_dates(period_type, reference_date=None):
    """
    Get start and end dates for a period

    Args:
        period_type: 'mtd', 'qtd', 'ytd', 'prior_month', 'prior_quarter', 'prior_year'
        reference_date: Reference date (default: today)

    Returns:
        Tuple of (start_date, end_date)
    """
    if reference_date is None:
        reference_date = datetime.now()

    if isinstance(reference_date, str):
        reference_date = datetime.strptime(reference_date, '%Y-%m-%d')

    if period_type == 'mtd':
        start = reference_date.replace(day=1)
        end = reference_date
    elif period_type == 'qtd':
        quarter_start_month = ((reference_date.month - 1) // 3) * 3 + 1
        start = reference_date.replace(month=quarter_start_month, day=1)
        end = reference_date
    elif period_type == 'ytd':
        start = reference_date.replace(month=1, day=1)
        end = reference_date
    elif period_type == 'prior_month':
        first_of_month = reference_date.replace(day=1)
        end = first_of_month - timedelta(days=1)
        start = end.replace(day=1)
    elif period_type == 'prior_quarter':
        quarter_start_month = ((reference_date.month - 1) // 3) * 3 + 1
        quarter_start = reference_date.replace(month=quarter_start_month, day=1)
        end = quarter_start - timedelta(days=1)
        prior_quarter_start_month = ((end.month - 1) // 3) * 3 + 1
        start = end.replace(month=prior_quarter_start_month, day=1)
    elif period_type == 'prior_year':
        start = reference_date.replace(year=reference_date.year - 1, month=1, day=1)
        end = reference_date.replace(year=reference_date.year - 1, month=12, day=31)
    else:
        start = reference_date
        end = reference_date

    return (start.date() if hasattr(start, 'date') else start,
            end.date() if hasattr(end, 'date') else end)


def get_risk_rating_label(rating):
    """Get label for risk rating"""
    ratings = {
        1: 'Performing - Strong',
        2: 'Performing - Satisfactory',
        3: 'Watch List',
        4: 'Substandard',
        5: 'Doubtful/Loss'
    }
    return ratings.get(rating, 'Unknown')


def get_risk_rating_class(rating):
    """Get CSS class for risk rating"""
    classes = {
        1: 'success',
        2: 'success',
        3: 'warning',
        4: 'danger',
        5: 'danger'
    }
    return classes.get(rating, 'secondary')


def get_covenant_status_class(status):
    """Get CSS class for covenant status"""
    classes = {
        'Compliant': 'success',
        'Warning': 'warning',
        'Breach': 'danger',
        'Waived': 'info'
    }
    return classes.get(status, 'secondary')


def calculate_irr(cash_flows, nav=0, frequency='daily'):
    """
    Calculate Internal Rate of Return

    Args:
        cash_flows: List of (date, amount) tuples. Negative = outflow, Positive = inflow
        nav: Current NAV (treated as final inflow)
        frequency: 'daily' or 'annual'

    Returns:
        IRR as decimal
    """
    if not cash_flows:
        return 0

    # Simple IRR approximation using Newton-Raphson
    # For production, use numpy_financial or scipy
    try:
        # Sort cash flows by date
        sorted_flows = sorted(cash_flows, key=lambda x: x[0])

        if nav > 0:
            # Add NAV as final cash flow
            last_date = sorted_flows[-1][0]
            sorted_flows.append((last_date, nav))

        # Convert to relative days from first cash flow
        base_date = sorted_flows[0][0]
        flows_with_days = [
            (calculate_days_between(base_date, cf[0]), cf[1])
            for cf in sorted_flows
        ]

        # Newton-Raphson IRR solver
        rate = 0.10  # Initial guess

        for _ in range(100):  # Max iterations
            npv = sum(
                cf[1] / ((1 + rate) ** (cf[0] / 365))
                for cf in flows_with_days
            )
            npv_prime = sum(
                -cf[0] / 365 * cf[1] / ((1 + rate) ** (cf[0] / 365 + 1))
                for cf in flows_with_days
            )

            if abs(npv_prime) < 1e-10:
                break

            rate = rate - npv / npv_prime

            if abs(npv) < 0.01:
                break

        return rate

    except Exception:
        return 0


def calculate_moic(contributions, distributions, nav):
    """
    Calculate Multiple on Invested Capital

    Args:
        contributions: Total contributed capital
        distributions: Total distributions received
        nav: Current NAV

    Returns:
        MOIC as decimal
    """
    if contributions == 0:
        return 0

    return (distributions + nav) / contributions


def calculate_tvpi(contributions, distributions, nav):
    """Calculate Total Value to Paid-In Capital"""
    return calculate_moic(contributions, distributions, nav)


def calculate_dpi(contributions, distributions):
    """
    Calculate Distributions to Paid-In Capital

    Args:
        contributions: Total contributed capital
        distributions: Total distributions received

    Returns:
        DPI as decimal
    """
    if contributions == 0:
        return 0

    return distributions / contributions


def calculate_rvpi(contributions, nav):
    """
    Calculate Residual Value to Paid-In Capital

    Args:
        contributions: Total contributed capital
        nav: Current NAV

    Returns:
        RVPI as decimal
    """
    if contributions == 0:
        return 0

    return nav / contributions


def slugify(text):
    """Convert text to URL-friendly slug"""
    text = text.lower()
    text = re.sub(r'[^\w\s-]', '', text)
    text = re.sub(r'[-\s]+', '-', text)
    return text.strip('-')


def truncate(text, length=50, suffix='...'):
    """Truncate text to specified length"""
    if not text:
        return ''
    if len(text) <= length:
        return text
    return text[:length - len(suffix)] + suffix


def safe_divide(numerator, denominator, default=0):
    """Safely divide two numbers"""
    try:
        if denominator == 0:
            return default
        return numerator / denominator
    except (TypeError, ValueError):
        return default
