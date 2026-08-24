import requests
import sys

print("Testing /api/analyze on port 5001...")
try:
    with open("sample_sales.csv", "rb") as f:
        r = requests.post(
            "http://127.0.0.1:5001/api/analyze",
            files={"file": ("sample_sales.csv", f, "text/csv")}
        )
    print(f"HTTP status: {r.status_code}")
    if r.status_code == 200:
        d = r.json()
        print(f"Quality score: {d['summary']['quality_score']}")
        print(f"Insights: {len(d['insights'])}")
        print(f"Preview rows: {len(d['preview'])}")
        print("API Analyze Test PASSED")
    else:
        print(f"Error body: {r.text[:300]}")
        sys.exit(1)
except Exception as e:
    print(f"Error: {e}")
    sys.exit(1)

print("\nTesting /api/clean on port 5001...")
try:
    with open("sample_sales.csv", "rb") as f:
        r = requests.post(
            "http://127.0.0.1:5001/api/clean",
            files={"file": ("sample_sales.csv", f, "text/csv")}
        )
    print(f"HTTP status: {r.status_code}")
    if r.status_code == 200:
        d = r.json()
        print(f"Duplicates removed: {d['changes']['duplicate_rows_removed']}")
        print(f"Filled values: {d['changes']['filled_values']}")
        print(f"Original quality score: {d['original_summary']['quality_score']}")
        print(f"Cleaned quality score: {d['cleaned_summary']['quality_score']}")
        print("API Clean Test PASSED")
    else:
        print(f"Error body: {r.text[:300]}")
        sys.exit(1)
except Exception as e:
    print(f"Error: {e}")
    sys.exit(1)

