"""Strict schema, finiteness, and privacy validator for case study JSON payloads."""

from __future__ import annotations

import json
import math
import re
from pathlib import Path
from typing import Any

REQUIRED_CASE_KEYS: tuple[str, ...] = (
    "id",
    "slug",
    "number",
    "title",
    "subtitle",
    "domain",
    "math_methods",
    "tools",
    "data_provenance",
    "data_source_mode",
    "executive_summary",
    "business_problem",
    "methodology_steps",
    "kpis",
    "business_recommendations",
    "math_formulation",
    "sql_snippets",
    "charts",
    "tables",
    "dashboard",
    "generated_at",
)

NON_EMPTY_LIST_FIELDS: tuple[str, ...] = (
    "math_methods",
    "tools",
    "methodology_steps",
    "kpis",
    "business_recommendations",
)

KPI_REQUIRED_KEYS: tuple[str, ...] = ("label", "value", "delta", "detail")
FUNNEL_ROW_KEYS: tuple[str, ...] = (
    "channel",
    "customers",
    "buyers_1plus",
    "buyers_2plus",
    "buyers_3plus",
    "buyers_5plus",
)

FORBIDDEN_PHONE_REGEX = re.compile(
    r"(?:\+62\s*(?:822|851)|822[\s\-]?3454[\s\-]?3407|851[\s\-]?9832[\s\-]?3402)"
)


def _validate_funnel_by_channel(funnel: Any, total_records: Any) -> None:
    """Validate Case 1 dashboard.funnel_by_channel structure, monotonicity, and totals."""
    if not isinstance(funnel, list) or len(funnel) == 0:
        raise ValueError("dashboard.funnel_by_channel must be a non-empty list")

    total_customers = 0
    for idx, row in enumerate(funnel):
        if not isinstance(row, dict):
            raise ValueError(f"dashboard.funnel_by_channel[{idx}] must be a dict")
        for key in FUNNEL_ROW_KEYS:
            if key not in row:
                raise ValueError(f"dashboard.funnel_by_channel[{idx}] missing key: {key}")
        if not isinstance(row["channel"], str) or not row["channel"]:
            raise ValueError(f"dashboard.funnel_by_channel[{idx}].channel must be a non-empty str")

        counts = [row[k] for k in FUNNEL_ROW_KEYS[1:]]
        if any(isinstance(val, bool) or not isinstance(val, int) for val in counts):
            raise ValueError(f"dashboard.funnel_by_channel[{idx}] counts must be integers")
        c0, c1, c2, c3, c5 = counts
        if not (c0 >= c1 >= c2 >= c3 >= c5 >= 0):
            raise ValueError(
                f"dashboard.funnel_by_channel[{idx}] counts must be monotonically non-increasing"
            )
        total_customers += c0

    if isinstance(total_records, dict) and isinstance(total_records.get("customers"), int):
        if total_customers != total_records["customers"]:
            raise ValueError(
                "dashboard.funnel_by_channel customer sum must match dashboard.total_records.customers"
            )


def _validate_correlation_matrix(corr: Any) -> None:
    """Validate Case 4 dashboard.correlation_matrix symmetry, unit diagonal, and [-1, 1] bounds."""
    if not isinstance(corr, dict):
        raise ValueError("dashboard.correlation_matrix must be a dict")
    tickers = corr.get("tickers")
    matrix = corr.get("matrix")
    if not isinstance(tickers, list) or len(tickers) < 2 or not all(
        isinstance(t, str) and t for t in tickers
    ):
        raise ValueError("dashboard.correlation_matrix.tickers must be a list of >=2 strings")

    n = len(tickers)
    if not isinstance(matrix, list) or len(matrix) != n:
        raise ValueError(f"dashboard.correlation_matrix.matrix must be {n}x{n}")

    for i, row in enumerate(matrix):
        if not isinstance(row, list) or len(row) != n:
            raise ValueError(f"dashboard.correlation_matrix.matrix[{i}] must have length {n}")
        for j, val in enumerate(row):
            if isinstance(val, bool) or not isinstance(val, (int, float)):
                raise ValueError(
                    f"dashboard.correlation_matrix.matrix[{i}][{j}] must be a finite number"
                )
            fval = float(val)
            if not math.isfinite(fval):
                raise ValueError(f"non-finite float detected at dashboard.correlation_matrix[{i}][{j}]")
            if fval < -1.0 or fval > 1.0:
                raise ValueError(
                    f"dashboard.correlation_matrix.matrix[{i}][{j}]={fval} outside [-1, 1]"
                )

    for i in range(n):
        if float(matrix[i][i]) != 1.0:
            raise ValueError(
                f"dashboard.correlation_matrix diagonal entry [{i}][{i}] must equal 1.0"
            )
        for j in range(i + 1, n):
            if float(matrix[i][j]) != float(matrix[j][i]):
                raise ValueError(
                    f"dashboard.correlation_matrix must be symmetric at [{i}][{j}] vs [{j}][{i}]"
                )


def _assert_finite_numbers(value: Any, path: str = "payload") -> None:
    """Recursively verify that all floating-point numbers are finite."""
    if isinstance(value, dict):
        for key, item in value.items():
            _assert_finite_numbers(item, f"{path}.{key}")
        return
    if isinstance(value, (list, tuple)):
        for index, item in enumerate(value):
            _assert_finite_numbers(item, f"{path}[{index}]")
        return
    if isinstance(value, bool) or isinstance(value, (int, str, bytes, type(None))):
        return
    if isinstance(value, float) or hasattr(value, "__float__"):
        if not math.isfinite(float(value)):
            raise ValueError(f"non-finite float detected at {path}")


def validate_case_payload(payload: dict) -> None:
    """Validate structure, numeric finiteness, and privacy bounds of a case payload."""
    if not isinstance(payload, dict):
        raise ValueError("payload must be a dict")

    for key in REQUIRED_CASE_KEYS:
        if key not in payload:
            raise ValueError(f"missing required key: {key}")

    for field in NON_EMPTY_LIST_FIELDS:
        value = payload[field]
        if not isinstance(value, list) or len(value) == 0:
            raise ValueError(f"{field} must be a non-empty list")

    for index, kpi in enumerate(payload["kpis"]):
        if not isinstance(kpi, dict):
            raise ValueError(f"kpis[{index}] must be a dict")
        for kpi_key in KPI_REQUIRED_KEYS:
            if kpi_key not in kpi:
                raise ValueError(f"kpis[{index}] missing required key: {kpi_key}")

    if not isinstance(payload["charts"], dict) or len(payload["charts"]) == 0:
        raise ValueError("charts must be a non-empty dict")
    if not isinstance(payload["tables"], dict):
        raise ValueError("tables must be a dict")
    if not isinstance(payload["dashboard"], dict) or len(payload["dashboard"]) == 0:
        raise ValueError("dashboard must be a non-empty dict")

    dashboard = payload["dashboard"]
    if payload["slug"] == "ecommerce-cohort-survival" or "funnel_by_channel" in dashboard:
        if "funnel_by_channel" not in dashboard:
            raise ValueError("dashboard missing required key: funnel_by_channel")
        _validate_funnel_by_channel(
            dashboard["funnel_by_channel"],
            dashboard.get("total_records"),
        )
    if payload["slug"] == "idx-markowitz-portfolio-risk" or "correlation_matrix" in dashboard:
        if "correlation_matrix" not in dashboard:
            raise ValueError("dashboard missing required key: correlation_matrix")
        _validate_correlation_matrix(dashboard["correlation_matrix"])

    _assert_finite_numbers(payload)

    serialized = json.dumps(payload, ensure_ascii=False, allow_nan=False)
    if FORBIDDEN_PHONE_REGEX.search(serialized):
        raise ValueError("privacy violation: forbidden phone pattern detected")


def write_strict_json(payload: dict, path: Path) -> None:
    """Validate a case payload and write strict UTF-8 JSON without NaN or Inf."""
    validate_case_payload(payload)
    target = Path(path)
    target.parent.mkdir(parents=True, exist_ok=True)
    serialized = json.dumps(payload, indent=2, ensure_ascii=False, allow_nan=False)
    target.write_text(serialized + "\n", encoding="utf-8")
