# PROJECT DOCUMENTATION: DataLens – CSV Intelligence Platform

DataLens is a lightweight, responsive, and highly interactive web-based data quality analyzer and cleaning platform. It allows users to upload raw CSV files, analyze their statistical distributions, check data cleanliness metrics, view automated insights, execute automated cleaning workflows (imputing missing values, removing duplicates, trimming spaces, standardizing column headers), and download the cleaned datasets.

---

## 1. Project Overview

### Purpose & Problem Solved
Data analysis pipelines are frequently halted or corrupted by dirty source data. Raw CSV datasets often contain missing values, trailing whitespaces, duplicate records, non-standardized column names, and unexpected mixed-type values (e.g. text values mixed inside a numeric column). Fixing these issues manually is tedious and error-prone. 

DataLens resolves this by providing an automated, real-time interface to inspect, analyze, clean, and download CSV data. It provides an immediate data sanity check, helping analysts "see their data clearly."

### Main Objective
The primary objective of DataLens is to democratize data preprocessing. It wraps robust Pandas and NumPy operations into a beautiful, dark-themed SaaS-like web dashboard with interactive visualizations (built with Plotly.js) and animated metrics.

### Target Users
* **Data Analysts & Scientists** looking for a fast exploratory data analysis (EDA) tool.
* **Business Intelligence Professionals** verifying the integrity of data files before loading them into BI platforms (like Tableau or Power BI).
* **Developers** who need to pre-clean files for database ingestion scripts.

### Key Features
1. **Interactive Drag-and-Drop Upload**: Handles local files smoothly with validation.
2. **Circular Data Quality Score**: A calculated rating from 0% to 100% based on duplicates and cell missingness.
3. **Automated Data Cleaning**:
   - Removes duplicate rows.
   - Standardizes headers to snake_case.
   - Trims whitespaces.
   - Imputes missing values (using column medians for numeric fields and modes for categorical ones).
4. **Before/After Comparison**: Side-by-side metrics showing the performance and impact of cleaning actions.
5. **Interactive Dark Visualizations**: Auto-generated histograms (data distribution) and high-contrast correlation matrices.
6. **Automated Insights**: Dynamically generated notes on high missings, duplicate records, categorical modes, and high correlations.
7. **Cleaned CSV Download**: Allows downloading the resulting dataset with a single click.

---

## 2. Technology Stack

The project relies on a decoupled architecture containing a Python backend API and a Vanilla HTML/CSS/JS frontend.

| Layer | Technology | Details / Version | Rationale for Selection in this Project |
| :--- | :--- | :--- | :--- |
| **Backend Framework** | **Flask** | `>=3.0,<4` | Chosen for its minimalist footprint, low overhead, and ease of routing JSON payloads. Perfect for building stateless utility microservices. |
| **Data Processing** | **Pandas** | `>=2.0,<3` | The industry-standard library for Python data manipulation. Handles DataFrame reading, imputation, deduplication, and quality scoring. |
| **Numerical Logic** | **NumPy** | `>=1.24,<3` | Used for underlying array math, NaN handling, and dtype checks. Works natively with Pandas. |
| **JSON Serialization** | **Flask JSON Provider / custom Encoder** | Custom encoder subclassing `json.JSONEncoder` | NumPy and Pandas types (like `np.int64` or `pd.NA`) are not JSON-serializable by default. A custom encoder converts these to Python primitives (`int`, `float`, `None`) before sending data over the network. |
| **Frontend Structure** | **HTML5** | Semantic tags | Uses HTML5 wrappers (`<main>`, `<header>`, `<section>`, `<canvas>`) for accessibility and structured DOM manipulation. |
| **Frontend Styling** | **CSS3 (Vanilla)** | Custom stylesheets | Avoids Tailwind CSS, utilizing custom HSL color tokens, transitions, blur filters, keyframe animations, and custom cursors for a custom brand layout. |
| **Frontend Logic** | **JavaScript (ES6+)** | Vanilla JS | Handles dropzone drags, triggers counters, renders tables, calls APIs via native `fetch`, and manages responsiveness dynamically. |
| **Visualization** | **Plotly.js** | `v2.24.2` | Offers fully interactive zooming, hovering, and custom styling in a canvas/SVG environment, styled matching the application dark theme. |
| **Runtime & Testing** | **Python 3 / requests** | Standard environment | Allows local execution and test coverage using standard scripting. |

---

## 3. Project Architecture

The architecture is designed around stateless JSON exchanges. The backend does not persist uploaded files, keeping the server footprint zero and maximizing privacy.

```
       +-----------------------------------------------------------+
       |                        FRONTEND                           |
       |  HTML5 Skeleton & Grid  |  CSS3 Variables & Animations   |
       |  JS Controls, Cursor    |  Plotly.js Engine               |
       +-----------------------------+-----------------------------+
                                     |
                         HTTP POST   |   JSON Response
                (Multipart File)    |   (Quality, Preview, Charts)
                                     v
       +-----------------------------------------------------------+
       |                        BACKEND (Flask)                    |
       |  app.py: Router, CORS, Custom JSON Encoder                |
       +-----------------------------+-----------------------------+
                                     |
                                     v
       +-----------------------------------------------------------+
       |                    DATA PROCESSING LAYER                  |
       |  data_utils.py: Load, Score, Clean, Analyze, Insights     |
       +-----------------------------------------------------------+
```

### Data Flow Workflows

#### A. Upload & Analysis Flow
1. User drops a CSV file. JavaScript validates it and captures its metadata.
2. The user clicks **Analyze Dataset**. JavaScript packs the file in a `FormData` object and fires a POST request to `/api/analyze`.
3. The Flask backend receives the file stream, parses it via `data_utils.load_csv` (testing UTF-8, UTF-8-sig, and Latin-1 encodings).
4. `data_utils.quality_report` computes quality metrics (null counts, duplicates) and generates a quality score.
5. Statistical modules (`numeric_statistics`, `categorical_statistics`) aggregate data.
6. The backend automatically identifies valid columns for charts (e.g. standard deviation > 0, not fully empty) and returns a consolidated JSON response.
7. JavaScript updates the DOM: metric counters increment, Plotly renders the charts, and insights fade into view.

#### B. Data Cleaning Flow
1. The user clicks **Clean Data**. The frontend fires a POST request to `/api/clean`.
2. The backend cleans the dataset (`clean_dataset`): standardizes headers, trims spaces, imputes missing values, and drops duplicates.
3. The backend calculates clean statistics, compares them with original statistics, converts the cleaned DataFrame to a CSV string, and returns everything in a JSON response.
4. The frontend updates the circular progress ring to reflect the new quality score, animates the Before → After differences, displays the change logs, and exposes a **Download Cleaned CSV** button.
5. Clicking Download generates a dynamic local blob containing the returned CSV string, downloading it locally.

---

## 4. Project Folder Structure

The project directory structure is laid out cleanly:

```
c:/zeai_soft/task4-Datalens/
│
├── app.py                     # Flask application router, JSON encoders, and HTTP cache headers
├── data_utils.py              # Computational core: load, quality checks, cleaning algorithms
├── requirements.txt           # Declared Python library dependencies
├── test_api.py                # Standalone API verification script for test execution
├── sample_sales.csv           # Sample sales dataset containing nulls and duplicates
├── sample_survey.csv          # Sample customer survey dataset containing categorical fields
│
├── templates/
│   └── index.html             # HTML layout, structural nodes, and asset includes
│
└── static/
    ├── css/
    │   └── style.css          # Design system stylesheet, custom cursors, layout grid, transitions
    ├── js/
    │   └── script.js          # Cursor trails, dropzone, counter anims, Plotly configs, ResizeObservers
    └── images/
        └── datalens-logo.png  # Optional brand logo image slot (gracefully falling back to CSS emoji logo)
```

---

## 5. Main Features

### I. CSV Parsing & Encoding Fallback
* **Input**: Raw uploaded file bytes.
* **Processing**: Tries loading using standard pandas `read_csv` with three fallbacks: `utf-8-sig` (removes BOM bytes), `utf-8`, and `latin-1`.
* **Output**: A Pandas DataFrame. Errors (empty file, parsing errors) are trapped and returned as user-friendly strings.

### II. Data Quality Score
* **Input**: Loaded DataFrame.
* **Processing**: 
  - Cell Missingness Penalty: `(null_cells / total_cells) * 100`
  - Duplicate Row Penalty: `(duplicate_rows / total_rows) * 100`
  - Score Calculation: `max(0.0, 100.0 - cell_missingness_penalty - duplicate_row_penalty)`
* **Output**: A float value (e.g. `73.8`) representing the clean percentile.

### III. Automated Imputation & Cleaning
* **Input**: Loaded DataFrame.
* **Processing**:
  - Drops duplicate rows.
  - Trims trailing/leading spaces in object/string columns.
  - Empty strings (`""` or `"  "`) are replaced with `NaN`.
  - Imputes numeric columns with their **median**. If all values are NaN, defaults to `0`.
  - Imputes boolean columns with their **mode**. If mode is empty, defaults to `False`.
  - Imputes object/string columns with their **mode**. If mode is empty, defaults to `"Unknown"`.
  - Cleans header names to lowercase, replaces non-alphanumeric chars with `_`, and appends uniqueness suffixes (`_2`, `_3`) for duplicate headers.
* **Output**: Cleaned DataFrame and a structured change log object.

### IV. Automated Pattern & Insight Generator
* **Input**: DataFrame, Quality metrics, and Column summaries.
* **Processing**:
  - Detects duplicate counts.
  - Flags top 4 columns with missing values and lists their percentages.
  - Finds the numeric column with the highest mathematical average value.
  - Evaluates all numeric columns for correlations (correlation coef >= 0.7) and reports the strongest positive or negative correlation pair.
  - Identifies modes and frequencies for categorical fields.
* **Output**: A list of plain-text description strings representing insights.

---

## 6. Important Code Snippets

### A. Custom Serializer (from `app.py`)
To handle pandas structures and numpy integers/floats without serialization crashes:
```python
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
```

### B. Imputation Logic (from `data_utils.py` inside `clean_dataset`)
This algorithm guarantees null-free arrays without corrupting structural data types:
```python
    for column in cleaned.columns:
        missing = cleaned[column].isna()
        if not missing.any():
            continue
        if pd.api.types.is_numeric_dtype(cleaned[column]):
            fill_value = cleaned[column].median()
            fill_value = 0 if pd.isna(fill_value) else fill_value
        elif pd.api.types.is_bool_dtype(cleaned[column]):
            mode = cleaned[column].mode(dropna=True)
            fill_value = bool(mode.iloc[0]) if not mode.empty else False
        else:
            mode = cleaned[column].mode(dropna=True)
            fill_value = mode.iloc[0] if not mode.empty else "Unknown"
            cleaned[column] = cleaned[column].astype("string").fillna(str(fill_value))
        if pd.api.types.is_numeric_dtype(cleaned[column]) or pd.api.types.is_bool_dtype(cleaned[column]):
            cleaned[column] = cleaned[column].fillna(fill_value)
```

### C. Cache-Control Header Middleware (from `app.py`)
Ensures browser caching is disabled so script changes are immediately visible:
```python
@app.after_request
def add_header(response):
    response.headers['Cache-Control'] = 'no-store, no-cache, must-revalidate, post-check=0, pre-check=0, max-age=0'
    response.headers['Pragma'] = 'no-cache'
    response.headers['Expires'] = '-1'
    return response
```

### D. Correlation Heatmap Configuration (from `static/js/script.js`)
Configures a high-contrast diverging scale mapping purple/violet (negative), slate gray (no correlation), and electric cyan (positive), while adding visual cell boundaries (`xgap` / `ygap`):
```javascript
  if (charts.correlations) {
    const el = makeCard();
    Plotly.newPlot(el, [{
      z:    charts.correlations.z,
      x:    charts.correlations.x,
      y:    charts.correlations.y,
      type: 'heatmap',
      colorscale: [
        [0.0, '#a78bfa'], // Violet/Purple (strong negative correlation)
        [0.5, '#334155'], // Slate Gray (no correlation)
        [1.0, '#06b6d4']  // Electric Cyan (strong positive correlation)
      ],
      zmin: -1.0,
      zmax: 1.0,
      showscale: true,
      hoverongaps: false,
      xgap: 2,
      ygap: 2
    }], {
      ...DARK_LAYOUT,
      title: { text: 'Correlation Matrix', ...DARK_LAYOUT.title },
      margin: { t: 60, r: 60, b: 80, l: 80 },
    }, PLOT_CONFIG);
  }
```

### E. ResizeObserver Binding (from `static/js/script.js` inside `makeCard`)
Solves hidden-to-visible rendering sizing issues in Plotly:
```javascript
  function makeCard() {
    const card  = document.createElement('div');
    card.className = 'chart-card';
    const inner = document.createElement('div');
    inner.className = 'chart-inner';
    card.appendChild(inner);
    grid.appendChild(card);
    
    // Automatically trigger Plotly resize on container size change
    const resizeObserver = new ResizeObserver(() => {
      Plotly.Plots.resize(inner);
    });
    resizeObserver.observe(inner);
    
    return inner;
  }
```

---

## 7. Data Visualization Explanation

### Distribution Graph (Histogram)
* **What it Represents**: The spread and frequency distribution of data points within the first numeric column of the CSV.
* **X-Axis**: The range of numerical values (binned automatically by Plotly).
* **Y-Axis**: The frequency (count) of occurrences of values in each bin.
* **Why it is Useful**: Helps identify outliers, skewness (e.g. positive skew, negative skew), or multi-modal peaks.
* **Data Selection**: Filters NaN values and automatically feeds a 1D clean numeric array to the histogram trace.

### Correlation Matrix (Heatmap)
* **What Correlation Means**: The linear relationship between two variables, measured by Pearson’s correlation coefficient ($r$), ranging from $-1.0$ to $+1.0$.
* **Value Meanings**:
  - $+1.0$: Perfect positive relationship (as $X$ goes up, $Y$ goes up).
  - $0.0$: No linear relationship (no trend line matches the points).
  - $-1.0$: Perfect negative relationship (as $X$ goes up, $Y$ goes down).
* **Color Palette Design**:
  - Cool-toned **Electric Cyan** (`#06b6d4`) denotes positive correlation.
  - Muted **Slate Gray** (`#334155`) denotes zero correlation.
  - Soft **Violet/Purple** (`#a78bfa`) denotes negative correlation.
* **Visibility Features**: Uses `xgap` and `ygap` grid lines to separate individual cells, preventing color blending and ensuring readability on a dark UI.
* **Why it is Useful**: Essential for multi-collinearity checks, feature selection, and discovering hidden relationships in raw datasets.

---

## 8. Requirements

### Software Requirements
* **Operating System**: Windows, macOS, or Linux.
* **Programming Language**: Python `3.8+` (tested on Python `3.10` / `3.11`).
* **Web Browser**: Modern browsers (Chrome, Firefox, Safari, Edge) with JavaScript and SVG rendering enabled.

### Dependencies (`requirements.txt`)
* `Flask>=3.0,<4`
* `pandas>=2.0,<3`
* `numpy>=1.24,<3`
* `plotly>=5.18,<7`
* `Werkzeug`

---

## 9. Installation

Follow these steps to set up the project on a new workstation:

1. **Extract/Open the Project folder**:
   Ensure you have the source files in a local directory (e.g., `c:\zeai_soft\task4-Datalens`).

2. **Open a terminal/PowerShell**:
   Navigate to the project root directory:
   ```powershell
   cd c:\zeai_soft\task4-Datalens
   ```

3. **Create a virtual environment (Recommended)**:
   ```powershell
   python -m venv venv
   ```

4. **Activate the virtual environment**:
   - **Windows PowerShell**:
     ```powershell
     .\venv\Scripts\Activate.ps1
     ```
   - **macOS/Linux Terminal**:
     ```bash
     source venv/bin/activate
     ```

5. **Install required dependencies**:
   ```powershell
   pip install -r requirements.txt
   ```

---

## 10. How to Run the Project

1. **Start the Flask Backend**:
   Run `app.py` directly using Python:
   ```powershell
   python app.py
   ```
   *Note: Ensure you are in the virtual environment where dependencies were installed.*

2. **Port Number**:
   The server launches at port **`5001`**:
   `http://127.0.0.1:5001` (or `http://localhost:5001`).

3. **Open the browser**:
   Navigate to [http://localhost:5001](http://localhost:5001) to interact with the application.

---

## 11. Example Usage

```
+-----------------------------------+
|  1. Drag & Drop CSV               | --> Shows metadata (Name, Size, Type)
+-----------------------------------+
                 |
                 v
+-----------------------------------+
|  2. Click "Analyze Dataset"       | --> Displays circular Quality Score
+-----------------------------------+     Shows Overview Cards (Rows, Columns, etc.)
                 |                        Fades in data preview & automated insights
                 v
+-----------------------------------+
|  3. Click "Clean Data"            | --> Imputes null values and drops duplicates
+-----------------------------------+     Animates Before → After stats comparison
                 |                        Exposes download button
                 v
+-----------------------------------+
|  4. Click "Download Cleaned CSV"  | --> Prompts download of the processed dataset
+-----------------------------------+
```

---

## 12. Sample CSV Structure

### Sample Sales Dataset (`sample_sales.csv`)
```csv
Order ID,Department,Sales,Profit,Order Date,Region,Reviewed
1001, North ,1200,240,2026-01-05,East,True
1002,South,850,120,2026-01-06,West,False
1003,North,,180,2026-01-07,East,True
1003,North,,180,2026-01-07,East,True
1004,South,2100,500,2026-01-08,North,True
1005,Online,450,45,,South,
```

### Analysis of the Columns:
* **Numeric Columns**: `Order ID` (used as identifier), `Sales` (distribution chart), `Profit` (correlation calculations).
* **Categorical/Object Columns**: `Department`, `Order Date`, `Region`, `Reviewed`.
* **Imputations**:
  - `Sales` in rows 3 & 4 has missing values, filled with the column median (`850`).
  - `Order ID: 1003` (row 4) is a duplicate row, dropped.
  - `Order Date` and `Reviewed` in row 6 have missing values, filled with modes/defaults.

---

## 13. Error Handling

* **Invalid CSV Structure**: Trapped inside `load_csv` fallback parsing blocks. Displays an alert to the user.
* **Empty CSV Files**: `ValueError` thrown if row/column length is 0. Returns `400 Bad Request` with message `The uploaded file is empty`.
* **Missing/NaN Values**: Handled safely in stats, insights, and charts. Replaced with `null` in the preview table and styled with italicized placeholders.
* **Constant Columns (zero standard deviation)**: Filtered out before computing correlations to prevent `NaN` correlation rows from displaying.
* **Insufficient Numeric Columns**: If the CSV contains less than two valid numeric columns, the correlation matrix section is automatically hidden.
* **HTML/JS Asset Loading**: Uses cache-busting version identifiers and headers, preventing rendering bugs from outdated assets.

---

## 14. Testing

### Run Standalone API Tests
You can verify the backend endpoints independently using the built-in `test_api.py` script:
```powershell
python test_api.py
```
**Expected Console Output**:
```text
Testing /api/analyze on port 5001...
HTTP status: 200
Quality score: 73.8
Insights: 10
Preview rows: 6
API Analyze Test PASSED

Testing /api/clean on port 5001...
HTTP status: 200
Duplicates removed: 1
Filled values: 4
Original quality score: 73.8
Cleaned quality score: 100.0
API Clean Test PASSED
```

### Manual Testing Guidelines
1. **Empty File Test**: Upload a 0-byte file. Verify that a user alert warns about the empty file.
2. **One Numeric Column Test**: Upload a CSV with only one numeric column (e.g. only ID and Name). Verify that the Distribution chart renders, but the Correlation Matrix is gracefully hidden.
3. **Responsive UI Test**: Resize the window. Verify that both charts automatically recalculate their widths and remain fully visible inside their boxes.

---

## 15. Known Issues / Limitations

* **Memory Allocation**: Files are processed in memory. Large datasets (e.g., files larger than 100MB) can cause server response lags.
* **Statelessness**: The backend does not persist file states. If the page is refreshed, the user must upload and analyze the CSV file again.
* **Plotly CDN Dependency**: The HTML references a Plotly CDN script. If the workstation is offline (not connected to the internet), Plotly charts will not render.

---

## 16. Future Enhancements

1. **Additional Visualizations**: Support for box plots (outlier detection) and scatter plots (regression trends).
2. **Custom Imputation Methods**: Let the user choose imputation rules (e.g., mean, median, mode, constant, or forward-fill) for individual columns.
3. **Offline Mode**: Bundle local copies of Plotly assets (`plotly-2.24.2.min.js`) into the `static/` directory for offline use.
4. **Enhanced Statistics**: Display kurtosis, skewness, and variance directly on metric hover states.

---

## 17. Deployment

DataLens can be deployed locally or in a production environment using a WSGI server (like Gunicorn for Linux or Waitress for Windows) to run the Flask backend.

### Optional Production Deployment using Waitress (Windows)
1. Install Waitress:
   ```powershell
   pip install waitress
   ```
2. Modify the startup block in `app.py` to use Waitress or run a production script:
   ```python
   from waitress import serve
   serve(app, host='0.0.0.0', port=5001)
   ```

---

## 18. Troubleshooting

* **Port 5001 Already in Use**:
  * *Symptoms*: Server fails to start with `OSError: [Errno 98] Address already in use`.
  * *Solution*: Check for running Python processes in the task manager or terminate the process listening on port 5001, then restart `python app.py`.
* **Outdated UI / Cached Styles**:
  * *Symptoms*: Heatmap displays violet/navy cells or grid sizes are incorrect.
  * *Solution*: Clear your browser cache or perform a hard refresh (`Ctrl + F5` or `Cmd + Shift + R`). The version parameters (`?v=3`) should prevent this automatically.
* **Missing Packages**:
  * *Symptoms*: `ImportError: No module named pandas` (or similar).
  * *Solution*: Ensure your virtual environment is active and run `pip install -r requirements.txt`.

---

## 19. Project Summary

DataLens is a lightweight, responsive CSV quality analyzer and cleaning dashboard. Combining Flask, Pandas, and NumPy on the backend with Vanilla CSS variables, custom JavaScript animations, and Plotly.js on the frontend, it delivers an interactive data cleaning workspace. 

Its calculated Quality Score, animated metric cards, high-contrast Red-Yellow-Green correlation heatmaps, and local file downloads make it a useful tool for exploratory data analysis and ingestion preparation.
