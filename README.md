# DataLens

DataLens is a local Streamlit dashboard for CSV intelligence and data quality analysis. Upload a CSV and it will preview, validate, clean, analyze, visualize, and summarize the data without a database or external AI service.

## Project structure

```text
.
├── app.py              # Streamlit interface and dashboard workflow
├── data_utils.py       # Loading, quality checks, cleaning, statistics, insights
├── requirements.txt    # Python dependencies
├── sample_sales.csv    # Sample mixed-type dataset with duplicates and missing data
└── sample_survey.csv   # Sample categorical/numerical dataset
```

## Libraries

- **Python** provides the application runtime.
- **Pandas** reads CSV files and performs tabular cleaning and analysis.
- **NumPy** supports numeric type selection and correlation calculations.
- **Streamlit** provides the responsive dashboard, upload, metrics, tables, and downloads.
- **Plotly** creates conditional histograms, bar charts, pie charts, and correlation heatmaps.

## Features

1. **Upload and preview:** `st.file_uploader` accepts CSV files. The loader handles empty, malformed, and common text encodings with clear errors.
2. **Overview:** The first 10 rows, dimensions, column names, and data types are displayed with metrics.
3. **Quality analysis:** Every column receives missing counts and percentages, unique counts, empty/single-value flags, and basic mixed numeric/date checks. Dataset-level duplicate and missing totals are shown.
4. **Cleaning:** A copy is cleaned by standardizing headers, trimming text, turning blank strings into missing values, filling numeric columns with their median, filling booleans/categories with their mode (or a documented fallback), and dropping exact duplicate rows. The uploaded frame is never mutated.
5. **Statistics:** Numeric columns receive count, mean, median, minimum, maximum, and standard deviation. Categorical and boolean columns include frequency distributions.
6. **Visualization:** Numeric columns use histograms; categorical columns use top-value bar charts and small pie charts when there are 2-6 categories; a heatmap appears only with at least two numeric columns.
7. **Insights:** Rule-based messages are generated only from observed missingness, duplicates, category modes, averages, and strong correlations.
8. **Comparison and export:** Cleaned results can be compared with the original and downloaded as CSV alongside a plain-text quality report.

## Run locally

Python 3.10+ is recommended.

```powershell
python -m venv .venv
.\.venv\Scripts\Activate.ps1
pip install -r requirements.txt
streamlit run app.py
```

Open the local URL printed by Streamlit, then upload either sample CSV.

## Future enhancements

- Optional column-level cleaning controls and an undoable cleaning preview.
- More validation rules for email, phone, range, and identifier formats.
- Exportable HTML/PDF reports and saved analysis sessions.
- Larger-file handling through chunked CSV loading.
- Additional time-series and geographic visualizations.
