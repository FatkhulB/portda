"""Strict schema and privacy contract tests for portfolio case payloads."""

from __future__ import annotations

import copy
import json
import math
import tempfile
from pathlib import Path

import pytest

from pipelines.common.schema import (
    REQUIRED_CASE_KEYS,
    validate_case_payload,
    write_strict_json,
)


def _sample_valid_payload() -> dict:
    """Return a minimal schema-compliant case study payload for tests."""
    return {
        "id": "case-1",
        "slug": "ecommerce-cohort-survival-ltv",
        "number": "01",
        "title": "E-Commerce Cohort Retention & Survival LTV",
        "subtitle": "Kaplan-Meier non-parametric survival and cohort revenue retention",
        "domain": "E-Commerce Analytics",
        "math_methods": ["Kaplan-Meier Survival Analysis", "Cohort Matrix"],
        "tools": ["Python", "SQLite", "SQL (CTE + Window)"],
        "data_provenance": "Statistically Calibrated Synthetic Benchmark",
        "data_source_mode": "synthetic_benchmark",
        "executive_summary": "Cohort retention stabilizes after month 4 with positive LTV/CAC.",
        "business_problem": "Estimate customer survival probability under right-censoring.",
        "methodology_steps": [
            "Aggregate orders into monthly acquisition cohorts via SQL CTEs.",
            "Estimate Kaplan-Meier survival curve S(t) across censored tenures.",
        ],
        "kpis": [
            {
                "label": "Month-6 Retention",
                "value": "34.2%",
                "delta": "+4.1 pp",
                "detail": "Weighted across 12 acquisition cohorts",
            }
        ],
        "business_recommendations": [
            "Focus day-30 lifecycle CRM campaigns where hazard rates peak."
        ],
        "math_formulation": {
            "equation": "S(t) = prod_{t_i <= t} (1 - d_i / n_i)",
            "notes": "Right-censored observations remain in the risk set until censoring time.",
        },
        "sql_snippets": [
            {
                "title": "Cohort Activity CTE",
                "query": "WITH cohorts AS (SELECT customer_id, MIN(order_month) AS cohort FROM orders GROUP BY 1) SELECT * FROM cohorts;",
            }
        ],
        "charts": {
            "survival_curve": {
                "labels": [0, 1, 2, 3],
                "series": [1.0, 0.72, 0.54, 0.43],
            }
        },
        "tables": {
            "cohort_summary": [
                {"cohort": "2025-01", "customers": 420, "retention_m3": 0.45}
            ]
        },
        "generated_at": "2026-11-28T15:00:00Z",
    }


def test_valid_payload_passes() -> None:
    payload = _sample_valid_payload()
    assert set(REQUIRED_CASE_KEYS).issubset(payload.keys())
    validate_case_payload(payload)

    with tempfile.TemporaryDirectory() as tmp_dir:
        out_path = Path(tmp_dir) / "nested" / "case1.json"
        write_strict_json(payload, out_path)
        assert out_path.exists()
        loaded = json.loads(out_path.read_text(encoding="utf-8"))
        assert loaded["id"] == "case-1"


def test_rejects_missing_required_field() -> None:
    payload = _sample_valid_payload()
    del payload["data_provenance"]

    with pytest.raises(ValueError, match="data_provenance"):
        validate_case_payload(payload)


def test_rejects_nan_and_inf(tmp_path: Path) -> None:
    nan_payload = copy.deepcopy(_sample_valid_payload())
    nan_payload["charts"]["survival_curve"]["series"][1] = math.nan
    nan_path = tmp_path / "nan.json"

    with pytest.raises(ValueError, match="non-finite"):
        write_strict_json(nan_payload, nan_path)
    assert not nan_path.exists()

    inf_payload = copy.deepcopy(_sample_valid_payload())
    inf_payload["tables"]["cohort_summary"][0]["retention_m3"] = math.inf
    inf_path = tmp_path / "inf.json"

    with pytest.raises(ValueError, match="non-finite"):
        write_strict_json(inf_payload, inf_path)
    assert not inf_path.exists()


def test_rejects_phone_number_leak() -> None:
    leaked_variants = [
        "-".join(["822", "3454", "3407"]),
        "".join(["851", "9832", "3402"]),
        "+62 " + "822",
        "+62 " + "851",
    ]
    for leaked in leaked_variants:
        payload = copy.deepcopy(_sample_valid_payload())
        payload["executive_summary"] = f"Contact analyst via {leaked} for details."
        with pytest.raises(ValueError, match="privacy"):
            validate_case_payload(payload)
