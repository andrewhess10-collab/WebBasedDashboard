"""
Configuration settings for the Private Credit Fund Dashboard
"""
import os
from datetime import timedelta

class Config:
    """Base configuration"""
    SECRET_KEY = os.environ.get('SECRET_KEY') or 'private-credit-fund-dashboard-secret-key-2024'

    # Session configuration
    PERMANENT_SESSION_LIFETIME = timedelta(hours=8)
    SESSION_TYPE = 'filesystem'

    # Database configuration for Microsoft Access
    DATABASE_PATH = os.environ.get('DATABASE_PATH') or os.path.join(
        os.path.dirname(os.path.abspath(__file__)), 'data', 'fund_database.accdb'
    )

    # For SQLite fallback (development)
    SQLITE_DATABASE_PATH = os.path.join(
        os.path.dirname(os.path.abspath(__file__)), 'data', 'fund_database.db'
    )

    # Application settings
    ITEMS_PER_PAGE = 25
    MAX_CONTENT_LENGTH = 16 * 1024 * 1024  # 16MB max upload

    # Date format settings
    DATE_FORMAT = '%Y-%m-%d'
    DATETIME_FORMAT = '%Y-%m-%d %H:%M:%S'
    DISPLAY_DATE_FORMAT = '%m/%d/%Y'

    # Financial calculation defaults
    DEFAULT_DAY_COUNT_CONVENTION = 'Actual/360'
    DEFAULT_CURRENCY = 'USD'

    # Rate indices supported
    SUPPORTED_INDICES = ['SOFR', 'SOFR_1M', 'SOFR_3M', 'SOFR_6M', 'SOFR_12M', 'PRIME', 'FED_FUNDS']

    # Risk rating scale
    RISK_RATING_SCALE = {
        1: 'Performing - Strong',
        2: 'Performing - Satisfactory',
        3: 'Watch List',
        4: 'Substandard',
        5: 'Doubtful/Loss'
    }

    # Covenant status colors
    COVENANT_STATUS = {
        'compliant': {'color': 'success', 'label': 'Compliant'},
        'warning': {'color': 'warning', 'label': 'Warning'},
        'breach': {'color': 'danger', 'label': 'Breach'},
        'waived': {'color': 'info', 'label': 'Waived'}
    }


class DevelopmentConfig(Config):
    """Development configuration"""
    DEBUG = True
    TESTING = False
    USE_SQLITE = True  # Use SQLite for development


class ProductionConfig(Config):
    """Production configuration"""
    DEBUG = False
    TESTING = False
    USE_SQLITE = False  # Use Access in production


class TestingConfig(Config):
    """Testing configuration"""
    DEBUG = True
    TESTING = True
    USE_SQLITE = True


# Configuration dictionary
config = {
    'development': DevelopmentConfig,
    'production': ProductionConfig,
    'testing': TestingConfig,
    'default': DevelopmentConfig
}
