from flask import Flask, render_template, request, redirect, url_for, flash, send_file
import pyodbc
import pandas as pd
from datetime import datetime
from ocr_excel_parser import ocr_blueprint
import io
import csv
import rates_store
import os
import db_pool

template_folder = 'templates/rates'

app = Flask(__name__)
# Use environment variable for secret key in production
app.secret_key = os.getenv('SECRET_KEY', 'your_secret_key')

# Database connection is now handled by connection pool
def get_connection():
    """Get a database connection from the pool."""
    return db_pool.get_connection()

@app.route('/rates', methods=['GET','POST'])
def rates():
    if request.method == 'POST' and 'rates_csv' in request.files:
        f = request.files['rates_csv']
        if f and f.filename.lower().endswith('.csv'):
            content = f.stream.read().decode('utf-8-sig')
            added = rates_store.append_upload(list(csv.DictReader(io.StringIO(content))))
            flash(f'Uploaded {added} rates.', 'success')
        else:
            flash('Please upload a CSV with columns: Date,Index,Rate (YYYY-MM-DD,SOFR,5.34)', 'warning')

    info = rates_store.latest_info()
    q_idx = request.args.get('index') or (info['indices'][0] if info['indices'] else '')
    q_date = request.args.get('date') or (info['last_date'].isoformat() if info['last_date'] else '')
    looked_up = None
    if q_idx and q_date:
        try:
            looked_up = rates_store.get_index_rate(q_idx, datetime.strptime(q_date, '%Y-%m-%d').date())
        except Exception:
            looked_up = None
    recent = list(reversed(rates_store.read_cache(limit=50)))  # show newest first
    return render_template('rates.html', info=info, recent=recent, q_idx=q_idx, q_date=q_date, looked_up=looked_up)

@app.route('/rates/export')
def rates_export():
    rows = rates_store.read_cache(limit=50000)
    output = io.StringIO()
    w = csv.writer(output);
    w.writerow(['Date','Index','Rate'])
    for r in rows:
        w.writerow([r['Date'].isoformat(), r['Index'], f'{r["Rate"]}'])
    output.seek(0)
    return send_file(io.BytesIO(output.getvalue().encode('utf-8')), mimetype='text/csv', as_attachment=True, download_name='index_rates_cache.csv')

app.register_blueprint(ocr_blueprint)

@app.route('/dashboard')
def dashboard():
    return render_template('dashboard.html')

# Add cache control headers for better performance
@app.after_request
def add_cache_headers(response):
    """Add cache control headers for static assets and CDN resources."""
    # Cache static files for 1 hour
    if request.path.startswith('/static/'):
        response.cache_control.max_age = 3600
        response.cache_control.public = True
    # Don't cache dynamic content
    elif request.path.startswith('/rates') or request.path.startswith('/ocr'):
        response.cache_control.no_cache = True
        response.cache_control.no_store = True
        response.cache_control.must_revalidate = True
    return response

if __name__ == '__main__':
    # Use environment variables for configuration
    debug_mode = os.getenv('FLASK_DEBUG', 'False').lower() in ('true', '1', 'yes')
    host = os.getenv('FLASK_HOST', '127.0.0.1')
    port = int(os.getenv('FLASK_PORT', '5000'))

    app.run(debug=debug_mode, host=host, port=port)