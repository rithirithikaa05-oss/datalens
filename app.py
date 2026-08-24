from flask import Flask, request, jsonify, render_template, make_response
import pandas as pd
import numpy as np
import io
import json
from flask.json.provider import DefaultJSONProvider

from data_utils import (
    load_csv,
    quality_report,
    clean_dataset,
    numeric_statistics,
    categorical_statistics,
    generate_insights
)

class NpJSONProvider(DefaultJSONProvider):
    def dumps(self, obj, **kwargs):
        return json.dumps(obj, cls=NpEncoder, **kwargs)
    def loads(self, s, **kwargs):
        return json.loads(s, **kwargs)

class NpEncoder(json.JSONEncoder):
    def default(self, obj):
        if isinstance(obj, np.integer):
            return int(obj)
        if isinstance(obj, np.floating):
            return float(obj)
        if isinstance(obj, np.ndarray):
            return obj.tolist()
        try:
            if pd.isna(obj):
                return None
        except Exception:
            pass
        return super().default(obj)

app = Flask(__name__, template_folder='templates', static_folder='static')
app.json_provider_class = NpJSONProvider
app.json = NpJSONProvider(app)

@app.after_request
def add_header(response):
    response.headers['Cache-Control'] = 'no-store, no-cache, must-revalidate, post-check=0, pre-check=0, max-age=0'
    response.headers['Pragma'] = 'no-cache'
    response.headers['Expires'] = '-1'
    return response

@app.route('/')
def index():
    return render_template('index.html')

@app.route('/api/analyze', methods=['POST'])
def analyze():
    if 'file' not in request.files:
        return jsonify({'error': 'No file uploaded'}), 400
        
    file = request.files['file']
    if file.filename == '':
        return jsonify({'error': 'Empty filename'}), 400
        
    try:
        file_bytes = file.read()
        df = load_csv(file_bytes)
    except Exception as e:
        return jsonify({'error': str(e)}), 400

    # Save original dataset temporarily for later cleaning
    # In a real app we'd use sessions or database, but for this stateless demo
    # we'll just process it again. Wait, the frontend can just send the file again for cleaning,
    # or the backend can clean it immediately and send both before & after stats.
    # To keep the API simple and stateless, we'll return both original and cleaned stats here!
    # Wait, the prompt says POST /api/analyze and POST /api/clean. 
    # Let's keep them separate, frontend sends file again for clean.

    quality, summary = quality_report(df)
    insights = generate_insights(df, quality, summary)
    
    num_stats = numeric_statistics(df)
    cat_stats = categorical_statistics(df)
    
    # Prepare preview
    preview = df.head(10).replace({np.nan: None}).to_dict(orient='records')
    columns = [{'name': col, 'type': str(df[col].dtype)} for col in df.columns]

    # Prepare chart data (Distribution & Correlation)
    all_num_cols = df.select_dtypes(include=np.number).columns.tolist()
    num_cols = [col for col in all_num_cols if df[col].notna().any()]
    
    all_cat_cols = df.select_dtypes(include=["object", "string", "category", "bool"]).columns.tolist()
    cat_cols = [col for col in all_cat_cols if df[col].notna().any()]
    
    charts = {
        'numeric_cols': num_cols,
        'categorical_cols': cat_cols,
        'correlations': None
    }
    
    # Only calculate correlation for columns with nunique > 1 to avoid NaN values
    corr_cols = [col for col in num_cols if df[col].nunique() > 1]
    if len(corr_cols) >= 2:
        corr = df[corr_cols].corr().fillna(0.0)
        charts['correlations'] = {
            'z': corr.values.tolist(),
            'x': corr.columns.tolist(),
            'y': corr.columns.tolist()
        }
        
    # We will send raw data for the first valid numeric column to plot a histogram
    if num_cols:
        col = num_cols[0]
        charts['default_hist'] = {
            'column': col,
            'data': df[col].dropna().tolist()
        }
        
    if cat_cols:
        col = cat_cols[0]
        counts = df[col].astype("string").fillna("Missing").value_counts().head(15)
        charts['default_bar'] = {
            'column': col,
            'labels': counts.index.tolist(),
            'values': counts.values.tolist()
        }

    response_data = {
        'summary': summary,
        'quality': quality.to_dict(orient='records'),
        'insights': insights,
        'preview': preview,
        'columns': columns,
        'charts': charts
    }
    
    return json.dumps(response_data, cls=NpEncoder), 200, {'Content-Type': 'application/json'}

@app.route('/api/clean', methods=['POST'])
def clean():
    if 'file' not in request.files:
        return jsonify({'error': 'No file uploaded'}), 400
        
    file = request.files['file']
    try:
        file_bytes = file.read()
        df = load_csv(file_bytes)
        
        # Analyze Original
        _, original_summary = quality_report(df)
        
        # Clean
        cleaned_df, changes = clean_dataset(df)
        
        # Analyze Cleaned
        _, cleaned_summary = quality_report(cleaned_df)
        
        # For download
        csv_buffer = io.StringIO()
        cleaned_df.to_csv(csv_buffer, index=False)
        csv_str = csv_buffer.getvalue()
        
        response_data = {
            'changes': changes,
            'original_summary': original_summary,
            'cleaned_summary': cleaned_summary,
            'csv_data': csv_str
        }
        return json.dumps(response_data, cls=NpEncoder), 200, {'Content-Type': 'application/json'}
        
    except Exception as e:
        return jsonify({'error': str(e)}), 400

if __name__ == '__main__':
    app.run(debug=False, port=5001, use_reloader=False)
