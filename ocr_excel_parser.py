# ocr_excel_parser.py
import io
import os
import pandas as pd
import pdfplumber
import pyodbc
from flask import Blueprint, render_template, request, redirect, send_file, flash, session, url_for
from werkzeug.utils import secure_filename
import db_pool
import time
from datetime import datetime

ocr_blueprint = Blueprint('ocr', __name__, template_folder='templates')
UPLOAD_FOLDER = 'uploads'
os.makedirs(UPLOAD_FOLDER, exist_ok=True)

# Max age for uploaded files before cleanup (in seconds)
MAX_UPLOAD_AGE = int(os.getenv('MAX_UPLOAD_AGE', str(24 * 60 * 60)))  # Default: 24 hours

def insert_to_access(df):
    """Insert DataFrame rows to Access using batch insert for better performance."""
    conn = db_pool.get_connection()
    cursor = conn.cursor()

    # Prepare data for batch insert using executemany
    data = [
        (
            row['Contract ID'],
            row['Your Share of Loan'],
            row['Start Date'],
            row['End Date'],
            row['Days'],
            row['Cash Rate'],
            row['Cash Interest'],
            row['Borrower'],
            row['Agent'],
            row['Effective Date']
        )
        for _, row in df.iterrows()
    ]

    # Use executemany for batch insert (10-100x faster than individual inserts)
    cursor.executemany("""
        INSERT INTO OCRInterestPayments
        (ContractID, YourShare, StartDate, EndDate, Days, CashRate, CashInterest, Borrower, Agent, EffectiveDate)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    """, data)

    conn.commit()
    # Return connection to pool instead of closing
    db_pool.return_connection(conn)

def cleanup_old_uploads():
    """
    Clean up old uploaded PDF files to prevent disk space issues.
    Removes files older than MAX_UPLOAD_AGE.
    """
    if not os.path.exists(UPLOAD_FOLDER):
        return 0

    current_time = time.time()
    removed_count = 0

    for filename in os.listdir(UPLOAD_FOLDER):
        filepath = os.path.join(UPLOAD_FOLDER, filename)

        # Skip if not a file
        if not os.path.isfile(filepath):
            continue

        # Check file age
        file_age = current_time - os.path.getmtime(filepath)

        if file_age > MAX_UPLOAD_AGE:
            try:
                os.remove(filepath)
                removed_count += 1
            except Exception as e:
                # Log but don't fail if cleanup fails
                print(f"Warning: Failed to remove old file {filepath}: {e}")

    return removed_count

def detect_agent(text):
    if 'alterdomus.com' in text.lower():
        return 'Alter Domus'
    elif 'gsloanagent.com' in text.lower():
        return 'Goldman Sachs'
    else:
        return 'Unknown'

@ocr_blueprint.route('/ocr_review', methods=['GET', 'POST'])
def ocr_review():
    if request.method == 'POST':
        df = pd.read_json(session.get('ocr_data'))
        insert_to_access(df)
        flash('Data successfully posted to Access.', 'success')
        return redirect(url_for('ocr.ocr_upload'))

    df = pd.read_json(session.get('ocr_data'))
    return render_template("ocr_review.html", table=df.to_dict(orient='records'), columns=df.columns)

@ocr_blueprint.route('/ocr_upload', methods=['GET', 'POST'])
def ocr_upload():
    # Clean up old uploaded files on each request to prevent disk space issues
    cleanup_old_uploads()

    if request.method == 'POST':
        uploaded_files = request.files.getlist('pdfs')
        all_rows = []

        for file in uploaded_files:
            if not file.filename.lower().endswith('.pdf'):
                continue

            filepath = os.path.join(UPLOAD_FOLDER, secure_filename(file.filename))
            file.save(filepath)

            with pdfplumber.open(filepath) as pdf:
                page = pdf.pages[0]
                text = page.extract_text()
                lines = text.split('\n')
                agent_name = detect_agent(text)

                # Extract shared metadata
                borrower = agent = effective_date = fund_name = payment_type = None
                for line in lines:
                    if 'Borrower:' in line:
                        borrower = line.split('Borrower:')[-1].strip()
                    elif 'Effective Date:' in line and not effective_date:
                        effective_date = line.split('Effective Date:')[-1].strip()
                    elif 'Agent ID:' in line:
                        agent = line.split('Agent ID:')[-1].strip()
                    elif line.strip().startswith('To:'):
                        fund_name = line.split('To:')[-1].strip()
                    elif 'Description:' in line:
                        payment_type = line.split('Description:')[-1].strip()

                if agent_name == 'Alter Domus':
                    in_interest_section = False
                    for line in lines:
                        if 'INTEREST PAYMENTS' in line:
                            in_interest_section = True
                            continue
                        if in_interest_section and line.strip() == 'NEW LOANS':
                            break
                        if in_interest_section and line.strip() and any(char.isdigit() for char in line):
                            if line.strip().isdigit() or ' ' not in line.strip():
                                continue
                            parts = line.strip().split()
                            if len(parts) >= 7 and parts[0].isdigit():
                                record = {
                                    'Contract ID': parts[0],
                                    'Fund Name': fund_name,
                                    'Your Share of Loan': parts[1].replace(',', '').replace('$', ''),
                                    'Start Date': parts[2],
                                    'End Date': parts[3],
                                    'Days': parts[4],
                                    'Cash Rate': parts[5].replace('%', ''),
                                    'Cash Interest': parts[6].replace(',', '').replace('$', ''),
                                    'Borrower': borrower,
                                    'Agent': agent,
                                    'Effective Date': effective_date,
                                    'Payment Type': payment_type
                                }
                                all_rows.append(record)

                elif agent_name == 'Goldman Sachs':
                    parsed = {}
                    for line in lines:
                        if 'Your Share:' in line and 'New Global Loan Amount' not in line:
                            parsed['Your Share of Loan'] = line.split('Your Share:')[-1].strip().replace(',', '').replace('$', '')
                        elif 'Effective Date of Repayment:' in line:
                            parsed['Effective Date'] = line.split(':')[-1].strip()
                        elif 'Pro Rata Share:' in line:
                            parsed['Cash Rate'] = line.split(':')[-1].strip().replace('%', '')
                        elif 'Contract Maturity Date:' in line:
                            parsed['End Date'] = line.split(':')[-1].strip()
                        elif 'Description:' in line:
                            payment_type = line.split(':')[-1].strip()
                        elif 'To:' in line:
                            fund_name = line.split('To:')[-1].strip()

                    if parsed.get('Your Share of Loan'):
                        record = {
                            'Contract ID': agent,
                            'Fund Name': fund_name,
                            'Your Share of Loan': parsed.get('Your Share of Loan'),
                            'Start Date': effective_date,  # No explicit Start Date, fallback to effective
                            'End Date': parsed.get('End Date'),
                            'Days': None,
                            'Cash Rate': parsed.get('Cash Rate'),
                            'Cash Interest': parsed.get('Your Share of Loan'),  # Stored here for compatibility
                            'Borrower': borrower,
                            'Agent': agent,
                            'Effective Date': parsed.get('Effective Date'),
                            'Payment Type': payment_type
                        }
                        all_rows.append(record)

        if not all_rows:
            flash('No recognizable interest payment data found in any files.', 'warning')
            return redirect(request.url)

        df = pd.DataFrame(all_rows)

        # Convert data types
        df['Your Share of Loan'] = pd.to_numeric(df['Your Share of Loan'], errors='coerce')
        df['Cash Interest'] = pd.to_numeric(df['Cash Interest'], errors='coerce')
        df['Cash Rate'] = pd.to_numeric(df['Cash Rate'], errors='coerce')
        df['Start Date'] = pd.to_datetime(df['Start Date'], errors='coerce')
        df['End Date'] = pd.to_datetime(df['End Date'], errors='coerce')
        df['Effective Date'] = pd.to_datetime(df['Effective Date'], errors='coerce')

        session['ocr_data'] = df.to_json(orient='records', date_format='iso')
        return redirect(url_for('ocr.ocr_review'))

    return render_template("ocr_upload.html")
