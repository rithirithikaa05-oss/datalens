"""Reusable data loading, quality, cleaning, analysis, and insight helpers."""

from __future__ import annotations

from io import BytesIO
import re
from typing import Any

import numpy as np
import pandas as pd


def load_csv(file_bytes: bytes) -> pd.DataFrame:
    """Read CSV bytes with a small encoding fallback and useful validation errors."""
    if not file_bytes:
        raise ValueError("The uploaded file is empty.")

    last_error: Exception | None = None
    for encoding in ("utf-8-sig", "utf-8", "latin-1"):
        try:
            frame = pd.read_csv(BytesIO(file_bytes), encoding=encoding)
            if frame.empty and len(frame.columns) == 0:
                raise ValueError("The CSV contains no rows or columns.")
            return frame
        except (pd.errors.EmptyDataError, pd.errors.ParserError, UnicodeDecodeError) as error:
            last_error = error

    raise ValueError(f"Could not read this CSV file: {last_error}")


def _missing_mask(frame: pd.DataFrame) -> pd.DataFrame:
    mask = frame.isna()
    for column in frame.select_dtypes(include=["object", "string"]).columns:
        mask[column] = mask[column] | frame[column].astype("string").str.strip().eq("")
    return mask


def _column_issues(frame: pd.DataFrame, column: str) -> list[str]:
    series = frame[column]
    issues: list[str] = []
    if series.dtype == "object":
        values = series.dropna().astype(str).str.strip()
        if len(values) > 0:
            numeric_values = pd.to_numeric(values, errors="coerce")
            numeric_ratio = numeric_values.notna().mean()
            if 0 < numeric_ratio < 1:
                issues.append("mixed numeric/text values")
            date_values = pd.to_datetime(values, errors="coerce", format="mixed")
            if 0 < date_values.notna().mean() < 1:
                issues.append("mixed date/text values")
    return issues


def quality_report(frame: pd.DataFrame) -> tuple[pd.DataFrame, dict[str, Any]]:
    """Return per-column quality findings and dataset-level counts."""
    missing = _missing_mask(frame)
    rows: list[dict[str, Any]] = []
    for column in frame.columns:
        missing_count = int(missing[column].sum())
        issues = _column_issues(frame, column)
        if missing_count:
            issues.insert(0, "missing values")
        rows.append(
            {
                "Column": str(column),
                "Data type": str(frame[column].dtype),
                "Missing": missing_count,
                "Missing %": round(missing_count / max(len(frame), 1) * 100, 2),
                "Unique": int(frame[column].nunique(dropna=True)),
                "Empty column": bool(missing_count == len(frame)),
                "Single value": bool(frame[column].nunique(dropna=True) == 1),
                "Other issues": ", ".join(issues) if issues else "None detected",
            }
        )

    total_cells = max(1, len(frame) * len(frame.columns))
    missing_penalty = (int(missing.sum().sum()) / total_cells) * 100
    duplicate_penalty = (int(frame.duplicated().sum()) / max(1, len(frame))) * 100
    score = max(0.0, 100.0 - missing_penalty - duplicate_penalty)

    summary = {
        "rows": len(frame),
        "columns": len(frame.columns),
        "duplicates": int(frame.duplicated().sum()),
        "missing_values": int(missing.sum().sum()),
        "empty_columns": int(sum(item["Empty column"] for item in rows)),
        "constant_columns": int(sum(item["Single value"] for item in rows)),
        "quality_score": round(score, 1),
    }
    return pd.DataFrame(rows), summary


def _standardize_column_name(name: Any) -> str:
    cleaned = re.sub(r"[^0-9a-zA-Z]+", "_", str(name).strip().lower()).strip("_")
    return cleaned or "unnamed_column"


def clean_dataset(frame: pd.DataFrame) -> tuple[pd.DataFrame, dict[str, int]]:
    """Clean a copy of the original frame and report each class of change."""
    cleaned = frame.copy(deep=True)
    original_cells = cleaned.copy(deep=True)
    changes = {"duplicate_rows_removed": 0, "trimmed_values": 0, "filled_values": 0, "renamed_columns": 0}

    names = [_standardize_column_name(column) for column in cleaned.columns]
    used: dict[str, int] = {}
    unique_names: list[str] = []
    for name in names:
        occurrence = used.get(name, 0)
        unique_names.append(name if occurrence == 0 else f"{name}_{occurrence + 1}")
        used[name] = occurrence + 1
    changes["renamed_columns"] = sum(old != new for old, new in zip(cleaned.columns, unique_names))
    cleaned.columns = unique_names

    for column in cleaned.select_dtypes(include=["object", "string"]).columns:
        before = cleaned[column].copy()
        cleaned[column] = cleaned[column].map(lambda value: value.strip() if isinstance(value, str) else value)
        cleaned[column] = cleaned[column].replace(r"^\s*$", np.nan, regex=True)
        changes["trimmed_values"] += int((before.fillna("<NA>") != cleaned[column].fillna("<NA>")).sum())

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
        changes["filled_values"] += int(missing.sum())

    before_duplicates = int(cleaned.duplicated().sum())
    cleaned = cleaned.drop_duplicates().reset_index(drop=True)
    changes["duplicate_rows_removed"] = before_duplicates
    changes["total_changes"] = int((original_cells.astype(str).to_numpy() != frame.astype(str).to_numpy()).sum()) + changes["filled_values"] + changes["trimmed_values"] + changes["renamed_columns"]
    return cleaned, changes


def numeric_statistics(frame: pd.DataFrame) -> pd.DataFrame:
    numeric = frame.select_dtypes(include=np.number)
    if numeric.empty:
        return pd.DataFrame()
    return numeric.agg(["count", "mean", "median", "min", "max", "std"]).T.reset_index(names="Column").round(3)


def categorical_statistics(frame: pd.DataFrame) -> dict[str, pd.DataFrame]:
    result: dict[str, pd.DataFrame] = {}
    candidates = frame.select_dtypes(include=["object", "string", "category", "bool"]).columns
    for column in candidates:
        counts = frame[column].astype("string").fillna("Missing").value_counts().head(15).rename_axis("Value").reset_index(name="Frequency")
        result[str(column)] = counts
    return result


def _display_number(value: float) -> str:
    return f"{value:,.2f}" if isinstance(value, (float, np.floating)) else f"{value:,}"


def generate_insights(frame: pd.DataFrame, quality: pd.DataFrame, summary: dict[str, Any]) -> list[str]:
    insights: list[str] = []
    if summary["duplicates"]:
        insights.append(f"There are {summary['duplicates']:,} duplicate records.")
    for _, row in quality[quality["Missing"] > 0].sort_values("Missing %", ascending=False).head(4).iterrows():
        insights.append(f"{row['Column']} has {row['Missing %']:.1f}% missing values.")
    numeric = frame.select_dtypes(include=np.number)
    if not numeric.empty:
        means = numeric.mean().dropna()
        if not means.empty:
            column = str(means.idxmax())
            insights.append(f"{column} has the highest average value ({_display_number(float(means.max()))}).")
        if len(numeric.columns) > 1:
            correlations = numeric.corr().where(~np.eye(len(numeric.columns), dtype=bool))
            if not correlations.stack().empty:
                pair = correlations.stack().abs().idxmax()
                value = float(correlations.loc[pair[0], pair[1]])
                if value >= 0.7:
                    direction = "positive" if value > 0 else "negative"
                    insights.append(f"{pair[0]} and {pair[1]} have a strong {direction} correlation ({value:.2f}).")
    categorical = frame.select_dtypes(include=["object", "string", "category", "bool"])
    for column in categorical.columns:
        mode = categorical[column].mode(dropna=True)
        if not mode.empty:
            insights.append(f"{column} is most commonly {mode.iloc[0]!s} ({int((categorical[column] == mode.iloc[0]).sum())} records).")
    return insights or ["No notable quality or statistical patterns were detected in this dataset."]


def summary_report(frame: pd.DataFrame, quality: pd.DataFrame, changes: dict[str, int] | None = None) -> str:
    _, summary = quality_report(frame)
    lines = ["DataLens Summary Report", "=" * 22, f"Rows: {summary['rows']}", f"Columns: {summary['columns']}", f"Duplicate rows: {summary['duplicates']}", f"Missing values: {summary['missing_values']}"]
    if changes:
        lines.extend(["", "Cleaning changes", "----------------", *[f"{key.replace('_', ' ').title()}: {value}" for key, value in changes.items()]])
    lines.extend(["", "Column quality", "---------------", quality.to_csv(index=False)])
    return "\n".join(lines)
