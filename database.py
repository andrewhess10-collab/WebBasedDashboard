"""
Database Manager for Private Credit Fund Dashboard
Supports Microsoft Access (pyodbc) and SQLite fallback
"""
import os
import sqlite3
from datetime import datetime, timedelta
from decimal import Decimal
from contextlib import contextmanager
from flask import g
import json

# Try to import pyodbc for Access support
try:
    import pyodbc
    PYODBC_AVAILABLE = True
except ImportError:
    PYODBC_AVAILABLE = False


class DatabaseManager:
    """Manages database connections and initialization"""

    def __init__(self, config):
        self.config = config
        self.use_sqlite = config.get('USE_SQLITE', True) or not PYODBC_AVAILABLE

    def get_connection(self):
        """Get a database connection"""
        if self.use_sqlite:
            return self._get_sqlite_connection()
        else:
            return self._get_access_connection()

    def _get_sqlite_connection(self):
        """Get SQLite connection"""
        db_path = self.config.get('SQLITE_DATABASE_PATH')
        os.makedirs(os.path.dirname(db_path), exist_ok=True)
        conn = sqlite3.connect(db_path)
        conn.row_factory = sqlite3.Row
        return conn

    def _get_access_connection(self):
        """Get Microsoft Access connection"""
        db_path = self.config.get('DATABASE_PATH')
        conn_str = (
            r'DRIVER={Microsoft Access Driver (*.mdb, *.accdb)};'
            f'DBQ={db_path};'
        )
        return pyodbc.connect(conn_str)

    def initialize_database(self):
        """Initialize database with schema and sample data"""
        if self.use_sqlite:
            self._initialize_sqlite()
        else:
            self._initialize_access()

    def _initialize_sqlite(self):
        """Initialize SQLite database with schema"""
        conn = self._get_sqlite_connection()
        cursor = conn.cursor()

        # Create tables
        cursor.executescript(SQLITE_SCHEMA)

        # Insert sample data
        self._insert_sample_data(cursor)

        conn.commit()
        conn.close()

    def _initialize_access(self):
        """Initialize Access database (assumes tables exist)"""
        # Access database would typically be pre-created
        pass

    def _insert_sample_data(self, cursor):
        """Insert sample data for development/demo"""
        # Check if data already exists
        cursor.execute("SELECT COUNT(*) FROM Funds")
        if cursor.fetchone()[0] > 0:
            return

        # Insert sample funds
        cursor.executescript(SAMPLE_DATA_SQL)


# SQLite Schema
SQLITE_SCHEMA = """
-- Funds Table
CREATE TABLE IF NOT EXISTS Funds (
    FundID INTEGER PRIMARY KEY AUTOINCREMENT,
    FundName TEXT NOT NULL,
    FundType TEXT,
    InceptionDate DATE,
    TargetSize REAL,
    ManagementFeeRate REAL DEFAULT 0.015,
    IncentiveFeeRate REAL DEFAULT 0.20,
    PreferredReturn REAL DEFAULT 0.08,
    CurrencyBase TEXT DEFAULT 'USD',
    FiscalYearEnd TEXT DEFAULT '12-31',
    Status TEXT DEFAULT 'Active',
    CreatedAt DATETIME DEFAULT CURRENT_TIMESTAMP,
    UpdatedAt DATETIME DEFAULT CURRENT_TIMESTAMP
);

-- Borrowers Table
CREATE TABLE IF NOT EXISTS Borrowers (
    BorrowerID INTEGER PRIMARY KEY AUTOINCREMENT,
    BorrowerName TEXT NOT NULL,
    Industry TEXT,
    Sponsor TEXT,
    Geography TEXT,
    Website TEXT,
    PrimaryContact TEXT,
    ContactEmail TEXT,
    ContactPhone TEXT,
    TaxID TEXT,
    Notes TEXT,
    CreatedAt DATETIME DEFAULT CURRENT_TIMESTAMP,
    UpdatedAt DATETIME DEFAULT CURRENT_TIMESTAMP
);

-- Loans Table
CREATE TABLE IF NOT EXISTS Loans (
    LoanID INTEGER PRIMARY KEY AUTOINCREMENT,
    BorrowerID INTEGER REFERENCES Borrowers(BorrowerID),
    FundID INTEGER REFERENCES Funds(FundID),
    LoanName TEXT,
    FacilityType TEXT, -- Term Loan, Revolver, Delayed Draw
    OriginalCommitment REAL NOT NULL,
    CurrentCommitment REAL NOT NULL,
    FundedBalance REAL DEFAULT 0,
    UnfundedAmount REAL,
    Spread REAL NOT NULL, -- Basis points over index
    IndexType TEXT DEFAULT 'SOFR', -- SOFR, PRIME, etc.
    FloorRate REAL DEFAULT 0,
    AllInRate REAL,
    PIKRate REAL DEFAULT 0,
    PIKBalance REAL DEFAULT 0,
    OriginationDate DATE NOT NULL,
    MaturityDate DATE NOT NULL,
    DayCountConvention TEXT DEFAULT 'Actual/360',
    AmortizationSchedule TEXT, -- JSON
    CollateralType TEXT,
    LienPosition TEXT, -- 1st, 2nd, Mezz
    AgentBank TEXT,
    ParticipationPct REAL DEFAULT 1.0,
    InternalRiskRating INTEGER DEFAULT 2, -- 1-5
    ExternalRating TEXT,
    OnWatchlist INTEGER DEFAULT 0,
    WatchlistReason TEXT,
    Status TEXT DEFAULT 'Active',
    Notes TEXT,
    CreatedAt DATETIME DEFAULT CURRENT_TIMESTAMP,
    UpdatedAt DATETIME DEFAULT CURRENT_TIMESTAMP
);

-- Investors Table
CREATE TABLE IF NOT EXISTS Investors (
    InvestorID INTEGER PRIMARY KEY AUTOINCREMENT,
    InvestorName TEXT NOT NULL,
    InvestorType TEXT, -- LP, GP, Feeder
    TaxStatus TEXT, -- US, Non-US, Tax-Exempt
    CommitmentAmount REAL,
    ContributedCapital REAL DEFAULT 0,
    UnfundedCommitment REAL,
    AdmissionDate DATE,
    WithdrawalDate DATE,
    ManagementFeeRate REAL,
    IncentiveFeeRate REAL,
    PreferredReturnRate REAL,
    SpecialTerms TEXT, -- JSON for side letter provisions
    AddressLine1 TEXT,
    AddressLine2 TEXT,
    City TEXT,
    State TEXT,
    ZipCode TEXT,
    Country TEXT DEFAULT 'USA',
    WireInstructions TEXT, -- JSON
    PrimaryContact TEXT,
    ContactEmail TEXT,
    ContactPhone TEXT,
    Status TEXT DEFAULT 'Active',
    CreatedAt DATETIME DEFAULT CURRENT_TIMESTAMP,
    UpdatedAt DATETIME DEFAULT CURRENT_TIMESTAMP
);

-- Investor Fund Mapping
CREATE TABLE IF NOT EXISTS InvestorFunds (
    ID INTEGER PRIMARY KEY AUTOINCREMENT,
    InvestorID INTEGER REFERENCES Investors(InvestorID),
    FundID INTEGER REFERENCES Funds(FundID),
    CommitmentAmount REAL,
    ContributedCapital REAL DEFAULT 0,
    UnfundedCommitment REAL,
    AdmissionDate DATE,
    UNIQUE(InvestorID, FundID)
);

-- Chart of Accounts
CREATE TABLE IF NOT EXISTS ChartOfAccounts (
    AccountID INTEGER PRIMARY KEY AUTOINCREMENT,
    AccountNumber TEXT NOT NULL UNIQUE,
    AccountName TEXT NOT NULL,
    AccountType TEXT NOT NULL, -- Asset, Liability, Equity, Income, Expense
    AccountSubType TEXT,
    ParentAccountID INTEGER REFERENCES ChartOfAccounts(AccountID),
    IsActive INTEGER DEFAULT 1,
    Description TEXT,
    NormalBalance TEXT, -- Debit, Credit
    DisplayOrder INTEGER,
    CreatedAt DATETIME DEFAULT CURRENT_TIMESTAMP
);

-- General Ledger Transactions
CREATE TABLE IF NOT EXISTS Transactions (
    TransactionID INTEGER PRIMARY KEY AUTOINCREMENT,
    JournalEntryID INTEGER,
    TransactionDate DATE NOT NULL,
    PostingDate DATE,
    AccountID INTEGER REFERENCES ChartOfAccounts(AccountID),
    FundID INTEGER REFERENCES Funds(FundID),
    LoanID INTEGER REFERENCES Loans(LoanID),
    InvestorID INTEGER REFERENCES Investors(InvestorID),
    Debit REAL DEFAULT 0,
    Credit REAL DEFAULT 0,
    Description TEXT,
    Reference TEXT,
    TransactionType TEXT, -- Interest, Principal, Fee, etc.
    Memo TEXT,
    PostedBy TEXT,
    PostedAt DATETIME,
    ApprovedBy TEXT,
    ApprovedAt DATETIME,
    Reversed INTEGER DEFAULT 0,
    ReversalOf INTEGER,
    CreatedAt DATETIME DEFAULT CURRENT_TIMESTAMP
);

-- Journal Entry Headers
CREATE TABLE IF NOT EXISTS JournalEntries (
    JournalEntryID INTEGER PRIMARY KEY AUTOINCREMENT,
    EntryDate DATE NOT NULL,
    EntryNumber TEXT,
    FundID INTEGER REFERENCES Funds(FundID),
    Description TEXT,
    EntryType TEXT, -- Manual, Accrual, Fee, Capital, etc.
    TemplateID INTEGER,
    Status TEXT DEFAULT 'Draft', -- Draft, Pending, Posted, Reversed
    PreparedBy TEXT,
    PreparedAt DATETIME,
    ReviewedBy TEXT,
    ReviewedAt DATETIME,
    PostedBy TEXT,
    PostedAt DATETIME,
    TotalDebit REAL DEFAULT 0,
    TotalCredit REAL DEFAULT 0,
    CreatedAt DATETIME DEFAULT CURRENT_TIMESTAMP
);

-- Interest Accruals
CREATE TABLE IF NOT EXISTS InterestAccruals (
    AccrualID INTEGER PRIMARY KEY AUTOINCREMENT,
    LoanID INTEGER REFERENCES Loans(LoanID),
    AccrualDate DATE NOT NULL,
    PeriodStartDate DATE,
    PeriodEndDate DATE,
    PrincipalBalance REAL,
    IndexRate REAL,
    Spread REAL,
    AllInRate REAL,
    DayCount INTEGER,
    DaysInYear INTEGER DEFAULT 360,
    CashInterest REAL,
    PIKInterest REAL DEFAULT 0,
    TotalInterest REAL,
    Posted INTEGER DEFAULT 0,
    JournalEntryID INTEGER REFERENCES JournalEntries(JournalEntryID),
    CreatedAt DATETIME DEFAULT CURRENT_TIMESTAMP
);

-- Capital Activity
CREATE TABLE IF NOT EXISTS CapitalActivity (
    ActivityID INTEGER PRIMARY KEY AUTOINCREMENT,
    InvestorID INTEGER REFERENCES Investors(InvestorID),
    FundID INTEGER REFERENCES Funds(FundID),
    ActivityType TEXT NOT NULL, -- Call, Contribution, Distribution, Return
    ActivityDate DATE NOT NULL,
    DueDate DATE,
    CallAmount REAL,
    ContributionAmount REAL,
    DistributionAmount REAL,
    InvestmentPortion REAL,
    FeePortion REAL,
    ExpensePortion REAL,
    ReturnOfCapital REAL,
    Profit REAL,
    Status TEXT DEFAULT 'Pending', -- Pending, Received, Distributed
    Reference TEXT,
    Notes TEXT,
    JournalEntryID INTEGER REFERENCES JournalEntries(JournalEntryID),
    CreatedAt DATETIME DEFAULT CURRENT_TIMESTAMP
);

-- Covenants
CREATE TABLE IF NOT EXISTS Covenants (
    CovenantID INTEGER PRIMARY KEY AUTOINCREMENT,
    LoanID INTEGER REFERENCES Loans(LoanID),
    CovenantType TEXT NOT NULL, -- Financial, Reporting, Affirmative, Negative
    CovenantName TEXT NOT NULL,
    TestFrequency TEXT, -- Monthly, Quarterly, Annual
    Threshold REAL,
    ThresholdType TEXT, -- Minimum, Maximum, Range
    CurrentValue REAL,
    LastTestDate DATE,
    NextTestDate DATE,
    Status TEXT DEFAULT 'Compliant', -- Compliant, Warning, Breach, Waived
    CurePeriodDays INTEGER,
    Notes TEXT,
    CreatedAt DATETIME DEFAULT CURRENT_TIMESTAMP,
    UpdatedAt DATETIME DEFAULT CURRENT_TIMESTAMP
);

-- Index Rates
CREATE TABLE IF NOT EXISTS IndexRates (
    RateID INTEGER PRIMARY KEY AUTOINCREMENT,
    RateDate DATE NOT NULL,
    IndexName TEXT NOT NULL, -- SOFR, SOFR_1M, SOFR_3M, PRIME, etc.
    Rate REAL NOT NULL,
    Source TEXT,
    ImportedAt DATETIME DEFAULT CURRENT_TIMESTAMP,
    UNIQUE(RateDate, IndexName)
);

-- Bank Accounts
CREATE TABLE IF NOT EXISTS BankAccounts (
    BankAccountID INTEGER PRIMARY KEY AUTOINCREMENT,
    AccountName TEXT NOT NULL,
    BankName TEXT,
    AccountNumber TEXT,
    RoutingNumber TEXT,
    AccountType TEXT, -- Checking, Savings, Money Market
    FundID INTEGER REFERENCES Funds(FundID),
    GLAccountID INTEGER REFERENCES ChartOfAccounts(AccountID),
    CurrentBalance REAL DEFAULT 0,
    LastReconciliationDate DATE,
    Status TEXT DEFAULT 'Active',
    CreatedAt DATETIME DEFAULT CURRENT_TIMESTAMP
);

-- Month End Checklist
CREATE TABLE IF NOT EXISTS MonthEndChecklist (
    ChecklistID INTEGER PRIMARY KEY AUTOINCREMENT,
    Period TEXT NOT NULL, -- YYYY-MM
    FundID INTEGER REFERENCES Funds(FundID),
    TaskName TEXT NOT NULL,
    TaskDescription TEXT,
    TaskOrder INTEGER,
    Status TEXT DEFAULT 'Pending', -- Pending, In Progress, Complete, N/A
    AssignedTo TEXT,
    CompletedBy TEXT,
    CompletedAt DATETIME,
    Notes TEXT,
    CreatedAt DATETIME DEFAULT CURRENT_TIMESTAMP
);

-- Audit Log
CREATE TABLE IF NOT EXISTS AuditLog (
    LogID INTEGER PRIMARY KEY AUTOINCREMENT,
    TableName TEXT NOT NULL,
    RecordID INTEGER,
    Action TEXT NOT NULL, -- INSERT, UPDATE, DELETE
    OldValues TEXT, -- JSON
    NewValues TEXT, -- JSON
    ChangedBy TEXT,
    ChangedAt DATETIME DEFAULT CURRENT_TIMESTAMP,
    IPAddress TEXT,
    SessionID TEXT
);

-- Data Quality Issues
CREATE TABLE IF NOT EXISTS DataQualityIssues (
    IssueID INTEGER PRIMARY KEY AUTOINCREMENT,
    IssueType TEXT NOT NULL, -- Missing, Invalid, Stale, Mismatch
    TableName TEXT,
    RecordID INTEGER,
    FieldName TEXT,
    Description TEXT NOT NULL,
    Severity TEXT DEFAULT 'Warning', -- Error, Warning, Info
    Status TEXT DEFAULT 'Open', -- Open, Resolved, Ignored
    DetectedAt DATETIME DEFAULT CURRENT_TIMESTAMP,
    ResolvedBy TEXT,
    ResolvedAt DATETIME
);

-- Tasks
CREATE TABLE IF NOT EXISTS Tasks (
    TaskID INTEGER PRIMARY KEY AUTOINCREMENT,
    TaskName TEXT NOT NULL,
    TaskDescription TEXT,
    TaskType TEXT, -- Operations, Accounting, Compliance, Reporting
    AssignedTo TEXT,
    DueDate DATE,
    Priority TEXT DEFAULT 'Medium', -- High, Medium, Low
    Status TEXT DEFAULT 'Pending', -- Pending, In Progress, Complete, Cancelled
    RelatedEntity TEXT, -- Loan, Investor, Fund
    RelatedEntityID INTEGER,
    CreatedBy TEXT,
    CreatedAt DATETIME DEFAULT CURRENT_TIMESTAMP,
    CompletedBy TEXT,
    CompletedAt DATETIME
);

-- Create indexes for performance
CREATE INDEX IF NOT EXISTS idx_loans_borrower ON Loans(BorrowerID);
CREATE INDEX IF NOT EXISTS idx_loans_fund ON Loans(FundID);
CREATE INDEX IF NOT EXISTS idx_loans_status ON Loans(Status);
CREATE INDEX IF NOT EXISTS idx_transactions_date ON Transactions(TransactionDate);
CREATE INDEX IF NOT EXISTS idx_transactions_account ON Transactions(AccountID);
CREATE INDEX IF NOT EXISTS idx_transactions_fund ON Transactions(FundID);
CREATE INDEX IF NOT EXISTS idx_accruals_loan ON InterestAccruals(LoanID);
CREATE INDEX IF NOT EXISTS idx_accruals_date ON InterestAccruals(AccrualDate);
CREATE INDEX IF NOT EXISTS idx_capital_investor ON CapitalActivity(InvestorID);
CREATE INDEX IF NOT EXISTS idx_covenants_loan ON Covenants(LoanID);
CREATE INDEX IF NOT EXISTS idx_rates_date ON IndexRates(RateDate);
CREATE INDEX IF NOT EXISTS idx_audit_table ON AuditLog(TableName, RecordID);
"""

# Sample Data SQL
SAMPLE_DATA_SQL = """
-- Insert Sample Fund
INSERT INTO Funds (FundName, FundType, InceptionDate, TargetSize, ManagementFeeRate, IncentiveFeeRate, PreferredReturn)
VALUES
    ('Apex Credit Fund I', 'Private Credit', '2023-01-15', 500000000, 0.015, 0.20, 0.08),
    ('Apex Credit Fund II', 'Private Credit', '2024-06-01', 750000000, 0.0125, 0.20, 0.08);

-- Insert Sample Borrowers
INSERT INTO Borrowers (BorrowerName, Industry, Sponsor, Geography)
VALUES
    ('TechFlow Solutions Inc.', 'Technology', 'Vista Equity Partners', 'Northeast'),
    ('MediCore Healthcare', 'Healthcare', 'Welsh Carson', 'Southeast'),
    ('Industrial Dynamics LLC', 'Manufacturing', 'Blackstone', 'Midwest'),
    ('RetailMax Holdings', 'Retail', 'Apollo', 'West'),
    ('CloudScale Technologies', 'Technology', 'Thoma Bravo', 'West'),
    ('SafeGuard Insurance Group', 'Financial Services', 'KKR', 'Northeast'),
    ('GreenEnergy Partners', 'Energy', 'Brookfield', 'Southwest'),
    ('LogiTech Freight Systems', 'Transportation', 'Platinum Equity', 'Midwest');

-- Insert Sample Loans
INSERT INTO Loans (BorrowerID, FundID, LoanName, FacilityType, OriginalCommitment, CurrentCommitment, FundedBalance, UnfundedAmount, Spread, IndexType, FloorRate, AllInRate, OriginationDate, MaturityDate, LienPosition, InternalRiskRating, Status)
VALUES
    (1, 1, 'TechFlow Term Loan A', 'Term Loan', 45000000, 45000000, 45000000, 0, 450, 'SOFR', 0.0100, 0.0985, '2023-03-15', '2028-03-15', '1st', 2, 'Active'),
    (1, 1, 'TechFlow Revolver', 'Revolver', 10000000, 10000000, 3500000, 6500000, 425, 'SOFR', 0.0100, 0.0960, '2023-03-15', '2028-03-15', '1st', 2, 'Active'),
    (2, 1, 'MediCore Senior Term', 'Term Loan', 75000000, 75000000, 72000000, 3000000, 500, 'SOFR', 0.0075, 0.1035, '2023-06-01', '2028-06-01', '1st', 2, 'Active'),
    (3, 1, 'Industrial Dynamics TL', 'Term Loan', 38000000, 38000000, 38000000, 0, 550, 'SOFR', 0.0100, 0.1085, '2023-09-01', '2028-09-01', '1st', 3, 'Active'),
    (4, 1, 'RetailMax First Lien', 'Term Loan', 55000000, 55000000, 52000000, 3000000, 475, 'SOFR', 0.0100, 0.1010, '2024-01-15', '2029-01-15', '1st', 3, 'Active'),
    (5, 1, 'CloudScale Senior', 'Term Loan', 62000000, 62000000, 62000000, 0, 425, 'SOFR', 0.0075, 0.0960, '2024-03-01', '2029-03-01', '1st', 1, 'Active'),
    (6, 2, 'SafeGuard Term Loan', 'Term Loan', 85000000, 85000000, 85000000, 0, 400, 'SOFR', 0.0100, 0.0935, '2024-07-01', '2029-07-01', '1st', 2, 'Active'),
    (7, 2, 'GreenEnergy Delayed Draw', 'Delayed Draw', 50000000, 50000000, 25000000, 25000000, 525, 'SOFR', 0.0100, 0.1060, '2024-08-15', '2029-08-15', '1st', 2, 'Active'),
    (8, 2, 'LogiTech Mezz Note', 'Term Loan', 20000000, 20000000, 20000000, 0, 850, 'SOFR', 0.0200, 0.1385, '2024-09-01', '2029-09-01', '2nd', 3, 'Active');

-- Update UnfundedAmount
UPDATE Loans SET UnfundedAmount = CurrentCommitment - FundedBalance;

-- Set watchlist items
UPDATE Loans SET OnWatchlist = 1, WatchlistReason = 'Underperforming revenue vs. budget' WHERE LoanID = 4;
UPDATE Loans SET OnWatchlist = 1, WatchlistReason = 'Covenant warning - leverage ratio trending' WHERE LoanID = 5;

-- Insert Sample Investors
INSERT INTO Investors (InvestorName, InvestorType, TaxStatus, CommitmentAmount, ContributedCapital, AdmissionDate, ManagementFeeRate, IncentiveFeeRate, PreferredReturnRate)
VALUES
    ('State Teachers Pension Fund', 'LP', 'Tax-Exempt', 75000000, 52500000, '2023-01-15', 0.015, 0.20, 0.08),
    ('Endowment Partners LLC', 'LP', 'Tax-Exempt', 50000000, 35000000, '2023-01-15', 0.015, 0.20, 0.08),
    ('Family Office Alpha', 'LP', 'US', 25000000, 17500000, '2023-01-15', 0.0125, 0.20, 0.08),
    ('Apex Capital GP LLC', 'GP', 'US', 10000000, 7000000, '2023-01-15', 0, 0.20, 0),
    ('Insurance Capital Partners', 'LP', 'US', 100000000, 70000000, '2023-03-01', 0.015, 0.20, 0.08),
    ('Sovereign Wealth Fund X', 'LP', 'Non-US', 150000000, 105000000, '2024-06-01', 0.0125, 0.20, 0.08);

-- Insert Investor-Fund mappings
INSERT INTO InvestorFunds (InvestorID, FundID, CommitmentAmount, ContributedCapital, AdmissionDate)
VALUES
    (1, 1, 75000000, 52500000, '2023-01-15'),
    (2, 1, 50000000, 35000000, '2023-01-15'),
    (3, 1, 25000000, 17500000, '2023-01-15'),
    (4, 1, 10000000, 7000000, '2023-01-15'),
    (5, 1, 100000000, 70000000, '2023-03-01'),
    (4, 2, 15000000, 7500000, '2024-06-01'),
    (6, 2, 150000000, 75000000, '2024-06-01');

-- Update unfunded commitments
UPDATE Investors SET UnfundedCommitment = CommitmentAmount - ContributedCapital;
UPDATE InvestorFunds SET UnfundedCommitment = CommitmentAmount - ContributedCapital;

-- Insert Chart of Accounts
INSERT INTO ChartOfAccounts (AccountNumber, AccountName, AccountType, AccountSubType, NormalBalance, DisplayOrder) VALUES
-- Assets
('1000', 'Cash & Equivalents', 'Asset', 'Current', 'Debit', 100),
('1010', 'Operating Cash - Bank of America', 'Asset', 'Current', 'Debit', 101),
('1020', 'Money Market Account', 'Asset', 'Current', 'Debit', 102),
('1100', 'Loans Receivable', 'Asset', 'Current', 'Debit', 110),
('1150', 'PIK Interest Receivable', 'Asset', 'Current', 'Debit', 115),
('1200', 'Interest Receivable - Cash', 'Asset', 'Current', 'Debit', 120),
('1300', 'Organizational Costs', 'Asset', 'Other', 'Debit', 130),
('1310', 'Accumulated Amortization - Org Costs', 'Asset', 'Other', 'Credit', 131),
('1400', 'Deferred Financing Costs', 'Asset', 'Other', 'Debit', 140),
('1500', 'Other Receivables', 'Asset', 'Current', 'Debit', 150),
-- Liabilities
('2000', 'Credit Facility Payable', 'Liability', 'Current', 'Credit', 200),
('2100', 'Management Fee Payable', 'Liability', 'Current', 'Credit', 210),
('2200', 'Incentive Fee Payable', 'Liability', 'Current', 'Credit', 220),
('2300', 'Accounts Payable', 'Liability', 'Current', 'Credit', 230),
('2400', 'Interest Payable', 'Liability', 'Current', 'Credit', 240),
('2500', 'Investor Distributions Payable', 'Liability', 'Current', 'Credit', 250),
-- Partners Capital
('3000', 'LP Capital Contributions', 'Equity', 'Capital', 'Credit', 300),
('3100', 'GP Capital Contributions', 'Equity', 'Capital', 'Credit', 310),
('3200', 'Retained Earnings', 'Equity', 'Retained', 'Credit', 320),
('3300', 'Current Period Earnings', 'Equity', 'Retained', 'Credit', 330),
-- Income
('4000', 'Interest Income - Cash', 'Income', 'Operating', 'Credit', 400),
('4100', 'Interest Income - PIK', 'Income', 'Operating', 'Credit', 410),
('4200', 'Origination Fee Income', 'Income', 'Operating', 'Credit', 420),
('4300', 'Amendment Fee Income', 'Income', 'Operating', 'Credit', 430),
('4400', 'Prepayment Penalty Income', 'Income', 'Operating', 'Credit', 440),
('4500', 'Other Income', 'Income', 'Other', 'Credit', 450),
-- Expenses
('5000', 'Management Fee Expense', 'Expense', 'Operating', 'Debit', 500),
('5100', 'Incentive Fee Expense', 'Expense', 'Operating', 'Debit', 510),
('5200', 'Interest Expense', 'Expense', 'Operating', 'Debit', 520),
('5300', 'Professional Fees', 'Expense', 'Operating', 'Debit', 530),
('5310', 'Legal Fees', 'Expense', 'Operating', 'Debit', 531),
('5320', 'Audit Fees', 'Expense', 'Operating', 'Debit', 532),
('5330', 'Tax Preparation Fees', 'Expense', 'Operating', 'Debit', 533),
('5400', 'Administration Fees', 'Expense', 'Operating', 'Debit', 540),
('5500', 'Organizational Cost Amortization', 'Expense', 'Operating', 'Debit', 550),
('5600', 'Other Operating Expenses', 'Expense', 'Operating', 'Debit', 560);

-- Insert Sample Index Rates (SOFR history)
INSERT INTO IndexRates (RateDate, IndexName, Rate, Source) VALUES
('2025-01-17', 'SOFR', 0.0535, 'Federal Reserve'),
('2025-01-16', 'SOFR', 0.0533, 'Federal Reserve'),
('2025-01-15', 'SOFR', 0.0534, 'Federal Reserve'),
('2025-01-14', 'SOFR', 0.0532, 'Federal Reserve'),
('2025-01-13', 'SOFR', 0.0531, 'Federal Reserve'),
('2025-01-10', 'SOFR', 0.0530, 'Federal Reserve'),
('2025-01-09', 'SOFR', 0.0529, 'Federal Reserve'),
('2025-01-08', 'SOFR', 0.0528, 'Federal Reserve'),
('2025-01-07', 'SOFR', 0.0527, 'Federal Reserve'),
('2025-01-06', 'SOFR', 0.0526, 'Federal Reserve'),
('2025-01-17', 'PRIME', 0.0850, 'WSJ'),
('2025-01-16', 'PRIME', 0.0850, 'WSJ'),
('2025-01-15', 'PRIME', 0.0850, 'WSJ');

-- Insert Sample Covenants
INSERT INTO Covenants (LoanID, CovenantType, CovenantName, TestFrequency, Threshold, ThresholdType, CurrentValue, LastTestDate, NextTestDate, Status) VALUES
(1, 'Financial', 'Total Leverage Ratio', 'Quarterly', 5.5, 'Maximum', 4.8, '2024-12-31', '2025-03-31', 'Compliant'),
(1, 'Financial', 'Interest Coverage Ratio', 'Quarterly', 2.0, 'Minimum', 3.2, '2024-12-31', '2025-03-31', 'Compliant'),
(2, 'Financial', 'Total Leverage Ratio', 'Quarterly', 6.0, 'Maximum', 5.5, '2024-12-31', '2025-03-31', 'Compliant'),
(3, 'Financial', 'Total Leverage Ratio', 'Quarterly', 5.0, 'Maximum', 5.2, '2024-12-31', '2025-03-31', 'Warning'),
(3, 'Financial', 'Fixed Charge Coverage', 'Quarterly', 1.1, 'Minimum', 1.15, '2024-12-31', '2025-03-31', 'Compliant'),
(4, 'Financial', 'Total Leverage Ratio', 'Quarterly', 5.25, 'Maximum', 5.1, '2024-12-31', '2025-03-31', 'Warning'),
(5, 'Financial', 'Total Leverage Ratio', 'Quarterly', 5.0, 'Maximum', 5.3, '2024-12-31', '2025-03-31', 'Warning'),
(5, 'Financial', 'Minimum Liquidity', 'Monthly', 5000000, 'Minimum', 6200000, '2024-12-31', '2025-01-31', 'Compliant'),
(6, 'Financial', 'Total Leverage Ratio', 'Quarterly', 4.5, 'Maximum', 3.8, '2024-12-31', '2025-03-31', 'Compliant'),
(7, 'Financial', 'Debt Service Coverage', 'Quarterly', 1.2, 'Minimum', 1.4, '2024-12-31', '2025-03-31', 'Compliant');

-- Insert Sample Bank Accounts
INSERT INTO BankAccounts (AccountName, BankName, AccountNumber, AccountType, FundID, CurrentBalance, LastReconciliationDate) VALUES
('Apex Fund I Operating', 'Bank of America', '****4521', 'Checking', 1, 12500000, '2024-12-31'),
('Apex Fund I Reserve', 'Bank of America', '****4522', 'Money Market', 1, 8500000, '2024-12-31'),
('Apex Fund II Operating', 'JPMorgan Chase', '****7891', 'Checking', 2, 18750000, '2024-12-31');

-- Insert Sample Capital Activity
INSERT INTO CapitalActivity (InvestorID, FundID, ActivityType, ActivityDate, CallAmount, ContributionAmount, Status) VALUES
(1, 1, 'Call', '2023-01-20', 26250000, 26250000, 'Received'),
(2, 1, 'Call', '2023-01-20', 17500000, 17500000, 'Received'),
(3, 1, 'Call', '2023-01-20', 8750000, 8750000, 'Received'),
(4, 1, 'Call', '2023-01-20', 3500000, 3500000, 'Received'),
(1, 1, 'Call', '2023-06-15', 26250000, 26250000, 'Received'),
(2, 1, 'Call', '2023-06-15', 17500000, 17500000, 'Received'),
(3, 1, 'Call', '2023-06-15', 8750000, 8750000, 'Received'),
(4, 1, 'Call', '2023-06-15', 3500000, 3500000, 'Received'),
(5, 1, 'Call', '2023-03-15', 35000000, 35000000, 'Received'),
(5, 1, 'Call', '2023-09-15', 35000000, 35000000, 'Received');

-- Insert Sample Month End Checklist Template
INSERT INTO MonthEndChecklist (Period, FundID, TaskName, TaskOrder, Status) VALUES
('2025-01', 1, 'Reconcile all bank accounts', 1, 'Pending'),
('2025-01', 1, 'Reconcile loan balances to agent statements', 2, 'Pending'),
('2025-01', 1, 'Verify all interest payments received', 3, 'Pending'),
('2025-01', 1, 'Post interest accrual entries', 4, 'Pending'),
('2025-01', 1, 'Post management fee accrual', 5, 'Pending'),
('2025-01', 1, 'Reconcile intercompany balances', 6, 'Pending'),
('2025-01', 1, 'Review and post adjusting entries', 7, 'Pending'),
('2025-01', 1, 'Generate trial balance', 8, 'Pending'),
('2025-01', 1, 'Review financial statements', 9, 'Pending'),
('2025-01', 1, 'Calculate NAV', 10, 'Pending'),
('2025-01', 1, 'Calculate investor allocations', 11, 'Pending'),
('2025-01', 1, 'Generate investor statements', 12, 'Pending'),
('2025-01', 1, 'Management review and sign-off', 13, 'Pending');
"""


class Database:
    """Database access layer for the fund dashboard"""

    def __init__(self, connection):
        self.conn = connection

    def _execute(self, query, params=None):
        """Execute a query and return cursor"""
        cursor = self.conn.cursor()
        if params:
            cursor.execute(query, params)
        else:
            cursor.execute(query)
        return cursor

    def _fetchall(self, query, params=None):
        """Execute query and fetch all results as dicts"""
        cursor = self._execute(query, params)
        columns = [description[0] for description in cursor.description]
        return [dict(zip(columns, row)) for row in cursor.fetchall()]

    def _fetchone(self, query, params=None):
        """Execute query and fetch one result as dict"""
        cursor = self._execute(query, params)
        row = cursor.fetchone()
        if row:
            columns = [description[0] for description in cursor.description]
            return dict(zip(columns, row))
        return None

    # ========================================================================
    # Fund Methods
    # ========================================================================
    def get_all_funds(self):
        """Get all funds"""
        return self._fetchall("SELECT * FROM Funds WHERE Status = 'Active' ORDER BY FundName")

    def get_fund(self, fund_id):
        """Get a specific fund"""
        return self._fetchone("SELECT * FROM Funds WHERE FundID = ?", (fund_id,))

    # ========================================================================
    # Loan Methods
    # ========================================================================
    def get_all_loans(self):
        """Get all loans with borrower info"""
        query = """
            SELECT l.*, b.BorrowerName, b.Industry, b.Sponsor, f.FundName
            FROM Loans l
            JOIN Borrowers b ON l.BorrowerID = b.BorrowerID
            JOIN Funds f ON l.FundID = f.FundID
            WHERE l.Status = 'Active'
            ORDER BY l.FundedBalance DESC
        """
        return self._fetchall(query)

    def get_loan(self, loan_id):
        """Get a specific loan with details"""
        query = """
            SELECT l.*, b.BorrowerName, b.Industry, b.Sponsor, b.Geography, f.FundName
            FROM Loans l
            JOIN Borrowers b ON l.BorrowerID = b.BorrowerID
            JOIN Funds f ON l.FundID = f.FundID
            WHERE l.LoanID = ?
        """
        return self._fetchone(query, (loan_id,))

    def get_loan_summary(self):
        """Get loan portfolio summary statistics"""
        query = """
            SELECT
                COUNT(*) as total_loans,
                SUM(CurrentCommitment) as total_commitment,
                SUM(FundedBalance) as total_funded_balance,
                SUM(UnfundedAmount) as total_unfunded,
                AVG(Spread) as avg_spread,
                AVG(AllInRate) as avg_all_in_rate,
                SUM(PIKBalance) as total_pik_balance,
                SUM(CASE WHEN OnWatchlist = 1 THEN FundedBalance ELSE 0 END) as watchlist_balance
            FROM Loans
            WHERE Status = 'Active'
        """
        return self._fetchone(query) or {}

    def get_loans_with_rates(self):
        """Get all loans with current rate information"""
        query = """
            SELECT l.*,
                   (SELECT Rate FROM IndexRates
                    WHERE IndexName = l.IndexType
                    ORDER BY RateDate DESC LIMIT 1) as CurrentIndexRate
            FROM Loans l
            WHERE l.Status = 'Active'
        """
        loans = self._fetchall(query)
        # Calculate all-in rate
        for loan in loans:
            index_rate = loan.get('CurrentIndexRate', 0) or 0
            spread = (loan.get('Spread', 0) or 0) / 10000  # Convert bps to decimal
            floor = loan.get('FloorRate', 0) or 0
            loan['all_in_rate'] = max(index_rate + spread, floor + spread)
            loan['funded_balance'] = loan.get('FundedBalance', 0) or 0
            loan['spread'] = spread
        return loans

    def get_loan_transactions(self, loan_id):
        """Get transactions for a specific loan"""
        query = """
            SELECT t.*, c.AccountName
            FROM Transactions t
            JOIN ChartOfAccounts c ON t.AccountID = c.AccountID
            WHERE t.LoanID = ?
            ORDER BY t.TransactionDate DESC, t.TransactionID DESC
            LIMIT 100
        """
        return self._fetchall(query, (loan_id,))

    def get_loan_covenants(self, loan_id):
        """Get covenants for a specific loan"""
        query = """
            SELECT * FROM Covenants
            WHERE LoanID = ?
            ORDER BY NextTestDate
        """
        return self._fetchall(query, (loan_id,))

    def get_loan_accruals(self, loan_id):
        """Get interest accruals for a loan"""
        query = """
            SELECT * FROM InterestAccruals
            WHERE LoanID = ?
            ORDER BY AccrualDate DESC
            LIMIT 12
        """
        return self._fetchall(query, (loan_id,))

    # ========================================================================
    # Borrower Methods
    # ========================================================================
    def get_all_borrowers(self):
        """Get all borrowers with loan summaries"""
        query = """
            SELECT b.*,
                   COUNT(l.LoanID) as loan_count,
                   SUM(l.FundedBalance) as total_exposure,
                   SUM(l.UnfundedAmount) as total_unfunded
            FROM Borrowers b
            LEFT JOIN Loans l ON b.BorrowerID = l.BorrowerID AND l.Status = 'Active'
            GROUP BY b.BorrowerID
            ORDER BY total_exposure DESC
        """
        return self._fetchall(query)

    # ========================================================================
    # Watchlist Methods
    # ========================================================================
    def get_watchlist(self):
        """Get all watchlist items"""
        query = """
            SELECT l.*, b.BorrowerName, b.Industry, b.Sponsor
            FROM Loans l
            JOIN Borrowers b ON l.BorrowerID = b.BorrowerID
            WHERE l.OnWatchlist = 1 AND l.Status = 'Active'
            ORDER BY l.FundedBalance DESC
        """
        return self._fetchall(query)

    def get_watchlist_count(self):
        """Get count of watchlist items"""
        result = self._fetchone("SELECT COUNT(*) as cnt FROM Loans WHERE OnWatchlist = 1 AND Status = 'Active'")
        return result['cnt'] if result else 0

    def get_watchlist_balance(self):
        """Get total balance on watchlist"""
        result = self._fetchone("SELECT SUM(FundedBalance) as total FROM Loans WHERE OnWatchlist = 1 AND Status = 'Active'")
        return result['total'] or 0 if result else 0

    # ========================================================================
    # Covenant Methods
    # ========================================================================
    def get_all_covenants(self):
        """Get all covenants with loan info"""
        query = """
            SELECT c.*, l.LoanName, b.BorrowerName
            FROM Covenants c
            JOIN Loans l ON c.LoanID = l.LoanID
            JOIN Borrowers b ON l.BorrowerID = b.BorrowerID
            ORDER BY c.NextTestDate, c.Status DESC
        """
        return self._fetchall(query)

    def get_upcoming_covenant_tests(self, days=30):
        """Get covenants with tests coming up"""
        query = """
            SELECT c.*, l.LoanID, l.LoanName, b.BorrowerName,
                   CAST(julianday(c.NextTestDate) - julianday('now') AS INTEGER) as days_until
            FROM Covenants c
            JOIN Loans l ON c.LoanID = l.LoanID
            JOIN Borrowers b ON l.BorrowerID = b.BorrowerID
            WHERE c.NextTestDate <= date('now', '+' || ? || ' days')
              AND c.NextTestDate >= date('now')
            ORDER BY c.NextTestDate
        """
        return self._fetchall(query, (days,))

    # ========================================================================
    # Investor Methods
    # ========================================================================
    def get_all_investors(self):
        """Get all investors"""
        query = """
            SELECT i.*,
                   (SELECT SUM(ContributedCapital) FROM InvestorFunds WHERE InvestorID = i.InvestorID) as total_contributed,
                   (SELECT SUM(UnfundedCommitment) FROM InvestorFunds WHERE InvestorID = i.InvestorID) as total_unfunded
            FROM Investors i
            WHERE i.Status = 'Active'
            ORDER BY i.CommitmentAmount DESC
        """
        return self._fetchall(query)

    def get_investor(self, investor_id):
        """Get a specific investor"""
        return self._fetchone("SELECT * FROM Investors WHERE InvestorID = ?", (investor_id,))

    def get_investor_summary(self):
        """Get investor summary statistics"""
        query = """
            SELECT
                COUNT(*) as total_investors,
                SUM(CommitmentAmount) as total_commitment,
                SUM(ContributedCapital) as total_contributed,
                SUM(UnfundedCommitment) as total_unfunded
            FROM Investors
            WHERE Status = 'Active'
        """
        return self._fetchone(query) or {}

    def get_fund_investors(self, fund_id):
        """Get investors for a specific fund"""
        query = """
            SELECT i.*, if.CommitmentAmount as FundCommitment,
                   if.ContributedCapital as FundContributed,
                   if.UnfundedCommitment as FundUnfunded
            FROM Investors i
            JOIN InvestorFunds if ON i.InvestorID = if.InvestorID
            WHERE if.FundID = ?
            ORDER BY if.CommitmentAmount DESC
        """
        return self._fetchall(query, (fund_id,))

    def get_investor_capital_activity(self, investor_id):
        """Get capital activity for an investor"""
        query = """
            SELECT ca.*, f.FundName
            FROM CapitalActivity ca
            JOIN Funds f ON ca.FundID = f.FundID
            WHERE ca.InvestorID = ?
            ORDER BY ca.ActivityDate DESC
        """
        return self._fetchall(query, (investor_id,))

    def get_investor_statements(self, investor_id):
        """Get available statements for an investor (placeholder)"""
        return []

    # ========================================================================
    # Cash Methods
    # ========================================================================
    def get_cash_position(self):
        """Get current cash position"""
        query = """
            SELECT
                SUM(CurrentBalance) as total_cash,
                SUM(CurrentBalance) as available_cash
            FROM BankAccounts
            WHERE Status = 'Active'
        """
        result = self._fetchone(query) or {}

        # Add payables due
        payables_query = """
            SELECT SUM(Credit - Debit) as payables
            FROM Transactions t
            JOIN ChartOfAccounts c ON t.AccountID = c.AccountID
            WHERE c.AccountType = 'Liability' AND t.Reversed = 0
        """
        payables_result = self._fetchone(payables_query)
        result['payables_due'] = payables_result.get('payables', 0) if payables_result else 0

        return result

    def get_cash_position_detail(self):
        """Get detailed cash position"""
        accounts = self._fetchall("SELECT * FROM BankAccounts WHERE Status = 'Active' ORDER BY AccountName")
        summary = self.get_cash_position()
        unfunded = self.get_loan_summary().get('total_unfunded', 0)

        return {
            'accounts': accounts,
            'total_cash': summary.get('total_cash', 0),
            'available_cash': summary.get('available_cash', 0),
            'payables_due': summary.get('payables_due', 0),
            'unfunded_commitments': unfunded,
            'net_available': summary.get('total_cash', 0) - summary.get('payables_due', 0)
        }

    def get_bank_accounts(self):
        """Get all bank accounts"""
        return self._fetchall("SELECT * FROM BankAccounts WHERE Status = 'Active' ORDER BY AccountName")

    # ========================================================================
    # Income Methods
    # ========================================================================
    def get_income_summary(self, start_date, end_date):
        """Get income summary for a period"""
        # Simplified - would need actual transaction queries
        return {
            'nii_mtd': 2850000,
            'nii_qtd': 8250000,
            'nii_ytd': 32500000
        }

    def get_average_daily_expense(self):
        """Get average daily operating expense"""
        # Simplified calculation
        return 125000  # ~$3.75M annual operating expense / 365

    # ========================================================================
    # Chart of Accounts Methods
    # ========================================================================
    def get_chart_of_accounts(self):
        """Get full chart of accounts"""
        query = """
            SELECT * FROM ChartOfAccounts
            WHERE IsActive = 1
            ORDER BY AccountNumber
        """
        return self._fetchall(query)

    # ========================================================================
    # Trial Balance Methods
    # ========================================================================
    def get_trial_balance(self, fund_id=None, as_of_date=None):
        """Get trial balance"""
        # Build query based on filters
        query = """
            SELECT
                c.AccountNumber,
                c.AccountName,
                c.AccountType,
                SUM(t.Debit) as TotalDebit,
                SUM(t.Credit) as TotalCredit,
                SUM(t.Debit) - SUM(t.Credit) as Balance
            FROM ChartOfAccounts c
            LEFT JOIN Transactions t ON c.AccountID = t.AccountID
                AND t.Reversed = 0
        """
        params = []

        if fund_id:
            query += " AND t.FundID = ?"
            params.append(fund_id)

        if as_of_date:
            query += " AND t.TransactionDate <= ?"
            params.append(as_of_date)

        query += """
            GROUP BY c.AccountID, c.AccountNumber, c.AccountName, c.AccountType
            HAVING SUM(t.Debit) > 0 OR SUM(t.Credit) > 0
            ORDER BY c.AccountNumber
        """

        return self._fetchall(query, params if params else None)

    # ========================================================================
    # Journal Entry Methods
    # ========================================================================
    def get_journal_entries(self, page=1, per_page=25):
        """Get journal entries with pagination"""
        offset = (page - 1) * per_page
        query = """
            SELECT je.*, f.FundName,
                   (SELECT COUNT(*) FROM Transactions WHERE JournalEntryID = je.JournalEntryID) as line_count
            FROM JournalEntries je
            LEFT JOIN Funds f ON je.FundID = f.FundID
            ORDER BY je.EntryDate DESC, je.JournalEntryID DESC
            LIMIT ? OFFSET ?
        """
        return self._fetchall(query, (per_page, offset))

    def get_journal_templates(self):
        """Get journal entry templates"""
        # Would return pre-defined templates
        return [
            {'id': 1, 'name': 'Interest Accrual', 'type': 'Accrual'},
            {'id': 2, 'name': 'Management Fee', 'type': 'Fee'},
            {'id': 3, 'name': 'Capital Call', 'type': 'Capital'},
            {'id': 4, 'name': 'Distribution', 'type': 'Capital'},
        ]

    def post_journal_entry(self, entry_data):
        """Post a journal entry"""
        try:
            # Would implement full posting logic
            return {'success': True, 'journal_entry_id': 1}
        except Exception as e:
            return {'success': False, 'error': str(e)}

    # ========================================================================
    # Capital Activity Methods
    # ========================================================================
    def get_capital_calls(self):
        """Get capital calls"""
        query = """
            SELECT ca.*, i.InvestorName, f.FundName
            FROM CapitalActivity ca
            JOIN Investors i ON ca.InvestorID = i.InvestorID
            JOIN Funds f ON ca.FundID = f.FundID
            WHERE ca.ActivityType IN ('Call', 'Contribution')
            ORDER BY ca.ActivityDate DESC
        """
        return self._fetchall(query)

    def get_distributions(self):
        """Get distributions"""
        query = """
            SELECT ca.*, i.InvestorName, f.FundName
            FROM CapitalActivity ca
            JOIN Investors i ON ca.InvestorID = i.InvestorID
            JOIN Funds f ON ca.FundID = f.FundID
            WHERE ca.ActivityType IN ('Distribution', 'Return')
            ORDER BY ca.ActivityDate DESC
        """
        return self._fetchall(query)

    def process_capital_call(self, call_data):
        """Process a capital call"""
        try:
            # Would implement capital call processing
            return {'success': True}
        except Exception as e:
            return {'success': False, 'error': str(e)}

    def get_fund_capital_activity(self, fund_id):
        """Get all capital activity for a fund"""
        query = """
            SELECT ca.*, i.InvestorName
            FROM CapitalActivity ca
            JOIN Investors i ON ca.InvestorID = i.InvestorID
            WHERE ca.FundID = ?
            ORDER BY ca.ActivityDate
        """
        return self._fetchall(query, (fund_id,))

    # ========================================================================
    # Rate Methods
    # ========================================================================
    def get_index_rates(self, days=30):
        """Get recent index rates"""
        query = """
            SELECT * FROM IndexRates
            WHERE RateDate >= date('now', '-' || ? || ' days')
            ORDER BY RateDate DESC, IndexName
        """
        return self._fetchall(query, (days,))

    def get_missing_rates(self):
        """Get dates with missing rate data"""
        # Simplified - would check for gaps in rate data
        return []

    def get_current_rate(self, index_name):
        """Get the most recent rate for an index"""
        query = """
            SELECT * FROM IndexRates
            WHERE IndexName = ?
            ORDER BY RateDate DESC
            LIMIT 1
        """
        return self._fetchone(query, (index_name,))

    def import_rates_csv(self, file):
        """Import rates from CSV file"""
        try:
            # Would implement CSV parsing and import
            return {'success': True, 'imported': 0}
        except Exception as e:
            return {'success': False, 'error': str(e)}

    # ========================================================================
    # Concentration Methods
    # ========================================================================
    def get_industry_concentration(self):
        """Get concentration by industry"""
        query = """
            SELECT b.Industry as name, SUM(l.FundedBalance) as value
            FROM Loans l
            JOIN Borrowers b ON l.BorrowerID = b.BorrowerID
            WHERE l.Status = 'Active'
            GROUP BY b.Industry
            ORDER BY value DESC
        """
        return self._fetchall(query)

    def get_borrower_concentration(self):
        """Get concentration by borrower"""
        query = """
            SELECT b.BorrowerName as name, SUM(l.FundedBalance) as value
            FROM Loans l
            JOIN Borrowers b ON l.BorrowerID = b.BorrowerID
            WHERE l.Status = 'Active'
            GROUP BY b.BorrowerID
            ORDER BY value DESC
        """
        return self._fetchall(query)

    def get_sponsor_concentration(self):
        """Get concentration by sponsor"""
        query = """
            SELECT b.Sponsor as name, SUM(l.FundedBalance) as value
            FROM Loans l
            JOIN Borrowers b ON l.BorrowerID = b.BorrowerID
            WHERE l.Status = 'Active'
            GROUP BY b.Sponsor
            ORDER BY value DESC
        """
        return self._fetchall(query)

    def get_geography_concentration(self):
        """Get concentration by geography"""
        query = """
            SELECT b.Geography as name, SUM(l.FundedBalance) as value
            FROM Loans l
            JOIN Borrowers b ON l.BorrowerID = b.BorrowerID
            WHERE l.Status = 'Active'
            GROUP BY b.Geography
            ORDER BY value DESC
        """
        return self._fetchall(query)

    def get_lien_concentration(self):
        """Get concentration by lien position"""
        query = """
            SELECT LienPosition as name, SUM(FundedBalance) as value
            FROM Loans
            WHERE Status = 'Active'
            GROUP BY LienPosition
            ORDER BY value DESC
        """
        return self._fetchall(query)

    def get_maturity_concentration(self):
        """Get concentration by maturity bucket"""
        query = """
            SELECT
                CASE
                    WHEN MaturityDate < date('now', '+1 year') THEN '< 1 Year'
                    WHEN MaturityDate < date('now', '+2 years') THEN '1-2 Years'
                    WHEN MaturityDate < date('now', '+3 years') THEN '2-3 Years'
                    WHEN MaturityDate < date('now', '+4 years') THEN '3-4 Years'
                    ELSE '4+ Years'
                END as name,
                SUM(FundedBalance) as value
            FROM Loans
            WHERE Status = 'Active'
            GROUP BY name
            ORDER BY MIN(MaturityDate)
        """
        return self._fetchall(query)

    # ========================================================================
    # Chart Data Methods
    # ========================================================================
    def get_aum_history(self, months=12):
        """Get AUM history for chart"""
        # Simplified - would calculate from historical data
        return {
            'labels': ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'][-months:],
            'data': [380, 395, 410, 425, 435, 450, 465, 475, 490, 505, 515, 530][-months:]
        }

    def get_yield_spread_distribution(self):
        """Get yield/spread distribution for chart"""
        query = """
            SELECT Spread, FundedBalance
            FROM Loans
            WHERE Status = 'Active'
            ORDER BY Spread
        """
        return self._fetchall(query)

    def get_maturity_profile(self):
        """Get maturity profile for chart"""
        query = """
            SELECT
                strftime('%Y-%m', MaturityDate) as month,
                SUM(FundedBalance) as amount
            FROM Loans
            WHERE Status = 'Active'
            GROUP BY month
            ORDER BY month
        """
        return self._fetchall(query)

    def get_spread_distribution(self):
        """Get spread distribution for chart"""
        query = """
            SELECT
                CASE
                    WHEN Spread < 400 THEN '< 400 bps'
                    WHEN Spread < 500 THEN '400-500 bps'
                    WHEN Spread < 600 THEN '500-600 bps'
                    WHEN Spread < 700 THEN '600-700 bps'
                    ELSE '700+ bps'
                END as bucket,
                SUM(FundedBalance) as amount
            FROM Loans
            WHERE Status = 'Active'
            GROUP BY bucket
            ORDER BY MIN(Spread)
        """
        return self._fetchall(query)

    def get_metric_change(self, metric):
        """Get period-over-period change for a metric"""
        # Simplified
        changes = {
            'aum': 2.8,
            'yield': -0.15,
            'nii': 5.2,
            'cash': -1.5
        }
        return changes.get(metric, 0)

    def get_metric_history(self, metric, days=30):
        """Get historical values for sparkline"""
        # Simplified - returns sample data
        import random
        base_values = {
            'aum': 520000000,
            'yield': 9.5,
            'days_cash': 95
        }
        base = base_values.get(metric, 100)
        return [base * (1 + random.uniform(-0.02, 0.02)) for _ in range(days)]

    def get_unfunded_by_borrower(self):
        """Get unfunded commitments by borrower"""
        query = """
            SELECT b.BorrowerName, SUM(l.UnfundedAmount) as unfunded
            FROM Loans l
            JOIN Borrowers b ON l.BorrowerID = b.BorrowerID
            WHERE l.Status = 'Active' AND l.UnfundedAmount > 0
            GROUP BY b.BorrowerID
            ORDER BY unfunded DESC
        """
        return self._fetchall(query)

    # ========================================================================
    # Expected Payments Methods
    # ========================================================================
    def get_expected_interest_payments(self, days=7):
        """Get expected interest payments in the next N days"""
        # Would query based on payment schedules
        return []

    def get_expiring_commitments(self, days=30):
        """Get commitments expiring soon"""
        query = """
            SELECT l.*, b.BorrowerName,
                   CAST(julianday(l.MaturityDate) - julianday('now') AS INTEGER) as days_until
            FROM Loans l
            JOIN Borrowers b ON l.BorrowerID = b.BorrowerID
            WHERE l.Status = 'Active'
              AND l.UnfundedAmount > 0
              AND l.MaturityDate <= date('now', '+' || ? || ' days')
            ORDER BY l.MaturityDate
        """
        return self._fetchall(query, (days,))

    def get_upcoming_rate_resets(self, days=14):
        """Get upcoming rate resets"""
        # Would need rate reset schedule table
        return []

    def get_upcoming_payments(self, days=30):
        """Get upcoming payments schedule"""
        # Would return scheduled payments
        return []

    # ========================================================================
    # Reconciliation Methods
    # ========================================================================
    def get_reconciliation_exceptions(self):
        """Get reconciliation exceptions"""
        # Would query exceptions table
        return []

    # ========================================================================
    # Transaction Methods
    # ========================================================================
    def get_recent_transactions(self, limit=10):
        """Get recent transactions"""
        query = """
            SELECT t.*, c.AccountName, f.FundName
            FROM Transactions t
            JOIN ChartOfAccounts c ON t.AccountID = c.AccountID
            LEFT JOIN Funds f ON t.FundID = f.FundID
            WHERE t.Reversed = 0
            ORDER BY t.TransactionDate DESC, t.TransactionID DESC
            LIMIT ?
        """
        return self._fetchall(query, (limit,))

    # ========================================================================
    # Month End Methods
    # ========================================================================
    def get_month_end_checklist(self, period):
        """Get month-end checklist for a period"""
        query = """
            SELECT * FROM MonthEndChecklist
            WHERE Period = ?
            ORDER BY TaskOrder
        """
        return self._fetchall(query, (period,))

    # ========================================================================
    # Data Quality Methods
    # ========================================================================
    def get_data_quality_issues(self):
        """Get open data quality issues"""
        query = """
            SELECT * FROM DataQualityIssues
            WHERE Status = 'Open'
            ORDER BY Severity, DetectedAt DESC
        """
        return self._fetchall(query)

    # ========================================================================
    # Task Methods
    # ========================================================================
    def get_tasks(self):
        """Get all tasks"""
        query = """
            SELECT * FROM Tasks
            WHERE Status NOT IN ('Complete', 'Cancelled')
            ORDER BY DueDate, Priority
        """
        return self._fetchall(query)

    # ========================================================================
    # Compliance Methods
    # ========================================================================
    def get_compliance_issues(self):
        """Get compliance issues"""
        # Would query compliance tracking table
        return []

    def get_audit_logs(self, page=1, per_page=25):
        """Get audit logs with pagination"""
        offset = (page - 1) * per_page
        query = """
            SELECT * FROM AuditLog
            ORDER BY ChangedAt DESC
            LIMIT ? OFFSET ?
        """
        return self._fetchall(query, (per_page, offset))

    # ========================================================================
    # Performance Methods
    # ========================================================================
    def get_fund_cash_flows(self, fund_id):
        """Get cash flows for a fund"""
        query = """
            SELECT
                ActivityDate as date,
                CASE WHEN ActivityType IN ('Call', 'Contribution') THEN 'contribution' ELSE 'distribution' END as type,
                COALESCE(ContributionAmount, DistributionAmount, 0) as amount
            FROM CapitalActivity
            WHERE FundID = ?
            ORDER BY ActivityDate
        """
        return self._fetchall(query, (fund_id,)) if fund_id else []

    def get_fund_nav(self, fund_id):
        """Get current NAV for a fund"""
        # Would calculate from GL balances
        return 0

    # ========================================================================
    # Yield Analysis Methods
    # ========================================================================
    def get_yield_trend(self):
        """Get yield trend over time"""
        return []

    def get_spread_trend(self):
        """Get spread trend over time"""
        return []

    def get_rate_sensitivity(self):
        """Get rate sensitivity analysis"""
        return {}

    def get_income_bridge(self):
        """Get income bridge analysis"""
        return {}

    # ========================================================================
    # Cash Forecast Methods
    # ========================================================================
    def generate_cash_forecast(self, weeks):
        """Generate cash forecast"""
        return {
            'weeks': list(range(1, weeks + 1)),
            'projected_balance': [21000000 + (i * 500000) for i in range(weeks)]
        }

    # ========================================================================
    # Report Methods
    # ========================================================================
    def get_schedule_of_investments(self, fund_id, as_of_date):
        """Get schedule of investments data"""
        query = """
            SELECT l.*, b.BorrowerName, b.Industry, b.Sponsor
            FROM Loans l
            JOIN Borrowers b ON l.BorrowerID = b.BorrowerID
            WHERE l.Status = 'Active'
        """
        params = []
        if fund_id:
            query += " AND l.FundID = ?"
            params.append(fund_id)

        query += " ORDER BY b.BorrowerName, l.LoanName"

        return self._fetchall(query, params if params else None)


# Flask integration
_db_manager = None


def init_db(app):
    """Initialize database for Flask app"""
    global _db_manager
    _db_manager = DatabaseManager(app.config)
    _db_manager.initialize_database()


def get_db():
    """Get database connection for current request"""
    if 'db' not in g:
        g.db = Database(_db_manager.get_connection())
    return g.db


def close_db(e=None):
    """Close database connection"""
    db = g.pop('db', None)
    if db is not None:
        db.conn.close()
