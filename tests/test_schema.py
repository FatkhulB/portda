"""Strict schema and privacy contract tests for portfolio case payloads."""

from __future__ import annotations

import copy
import csv
import json
import math
import shutil
import tempfile
from datetime import date, timedelta
from pathlib import Path

import numpy as np
import pytest

from pipelines.common.schema import (
    FORBIDDEN_PHONE_REGEX,
    NON_EMPTY_LIST_FIELDS,
    REQUIRED_CASE_KEYS,
    validate_case_payload,
    write_strict_json,
)

REPO_ROOT = Path(__file__).resolve().parents[1]
EXPECTED_SLUGS = [
    "ecommerce-cohort-survival",
    "ab-testing-bayesian-cuped",
    "fintech-credit-risk-cutoff",
    "idx-markowitz-portfolio-risk",
]
EXPECTED_TICKERS = ["BBCA.JK", "BBRI.JK", "BMRI.JK", "TLKM.JK", "ASII.JK", "ICBP.JK"]
ALLOWED_CERT_CATEGORIES = {"data", "sql", "python", "excel", "finance", "other"}
EXPECTED_DATA_ARTIFACTS = (
    "case1_ecommerce.sqlite",
    "case1_ecommerce.json",
    "case2_experiment.csv",
    "case2_ab_bayesian.json",
    "case3_credit.csv",
    "case3_credit_risk.json",
    "idx_prices_snapshot.csv",
    "case4_idx_markowitz.json",
    "portfolio_data.json",
    "portfolio_data.js",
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
        "dashboard": {
            "total_records": {"customers": 420},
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

    neg_inf_payload = copy.deepcopy(_sample_valid_payload())
    neg_inf_payload["charts"]["survival_curve"]["series"][0] = -math.inf
    neg_inf_path = tmp_path / "neg_inf.json"

    with pytest.raises(ValueError, match="non-finite"):
        write_strict_json(neg_inf_payload, neg_inf_path)
    assert not neg_inf_path.exists()


def test_rejects_empty_required_list_and_invalid_kpi() -> None:
    for field in NON_EMPTY_LIST_FIELDS:
        payload = copy.deepcopy(_sample_valid_payload())
        payload[field] = []
        with pytest.raises(ValueError, match=f"{field} must be a non-empty list"):
            validate_case_payload(payload)

    missing_kpi_label = copy.deepcopy(_sample_valid_payload())
    del missing_kpi_label["kpis"][0]["label"]
    with pytest.raises(ValueError, match="missing required key: label"):
        validate_case_payload(missing_kpi_label)

    empty_charts = copy.deepcopy(_sample_valid_payload())
    empty_charts["charts"] = {}
    with pytest.raises(ValueError, match="charts must be a non-empty dict"):
        validate_case_payload(empty_charts)


def test_rejects_missing_empty_or_nonfinite_dashboard() -> None:
    missing_dash = copy.deepcopy(_sample_valid_payload())
    del missing_dash["dashboard"]
    with pytest.raises(ValueError, match="missing required key: dashboard"):
        validate_case_payload(missing_dash)

    empty_dash = copy.deepcopy(_sample_valid_payload())
    empty_dash["dashboard"] = {}
    with pytest.raises(ValueError, match="dashboard must be a non-empty dict"):
        validate_case_payload(empty_dash)

    non_dict_dash = copy.deepcopy(_sample_valid_payload())
    non_dict_dash["dashboard"] = ["invalid"]
    with pytest.raises(ValueError, match="dashboard must be a non-empty dict"):
        validate_case_payload(non_dict_dash)

    nan_dash = copy.deepcopy(_sample_valid_payload())
    nan_dash["dashboard"]["bad_metric"] = math.nan
    with pytest.raises(ValueError, match="non-finite"):
        validate_case_payload(nan_dash)


def test_validates_case1_funnel_and_case4_correlation_matrix_strictly() -> None:
    # Missing funnel_by_channel on Case 1 slug must fail.
    c1_missing = copy.deepcopy(_sample_valid_payload())
    c1_missing["slug"] = "ecommerce-cohort-survival"
    with pytest.raises(ValueError, match="funnel_by_channel"):
        validate_case_payload(c1_missing)

    # Non-monotonic funnel row must fail.
    c1_bad_mono = copy.deepcopy(c1_missing)
    c1_bad_mono["dashboard"]["total_records"] = {"customers": 100}
    c1_bad_mono["dashboard"]["funnel_by_channel"] = [
        {
            "channel": "Referral",
            "customers": 100,
            "buyers_1plus": 90,
            "buyers_2plus": 95,
            "buyers_3plus": 50,
            "buyers_5plus": 10,
        }
    ]
    with pytest.raises(ValueError, match="funnel_by_channel"):
        validate_case_payload(c1_bad_mono)

    # Missing correlation_matrix on Case 4 slug must fail.
    c4_missing = copy.deepcopy(_sample_valid_payload())
    c4_missing["slug"] = "idx-markowitz-portfolio-risk"
    with pytest.raises(ValueError, match="correlation_matrix"):
        validate_case_payload(c4_missing)

    # Asymmetric correlation_matrix must fail.
    c4_asym = copy.deepcopy(c4_missing)
    c4_asym["dashboard"]["correlation_matrix"] = {
        "tickers": ["A", "B"],
        "matrix": [[1.0, 0.5], [0.4, 1.0]],
    }
    with pytest.raises(ValueError, match="symmetric"):
        validate_case_payload(c4_asym)

    # Non-unit diagonal or out-of-range value must fail.
    c4_diag = copy.deepcopy(c4_missing)
    c4_diag["dashboard"]["correlation_matrix"] = {
        "tickers": ["A", "B"],
        "matrix": [[0.99, 0.2], [0.2, 1.0]],
    }
    with pytest.raises(ValueError, match="diagonal"):
        validate_case_payload(c4_diag)

    c4_oob = copy.deepcopy(c4_missing)
    c4_oob["dashboard"]["correlation_matrix"] = {
        "tickers": ["A", "B"],
        "matrix": [[1.0, 1.2], [1.2, 1.0]],
    }
    with pytest.raises(ValueError, match=r"\[-1, 1\]"):
        validate_case_payload(c4_oob)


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


def _seed_idx_snapshot(csv_path: Path, n_days: int = 120, seed: int = 202604) -> None:
    """Seed an offline IDX price snapshot CSV from canonical data or deterministic fallback."""
    csv_path.parent.mkdir(parents=True, exist_ok=True)
    canonical_csv = REPO_ROOT / "data" / "idx_prices_snapshot.csv"
    if canonical_csv.exists():
        shutil.copy2(canonical_csv, csv_path)
        return

    rng = np.random.default_rng(seed)
    ann_mu = np.array([0.04, -0.02, 0.03, -0.05, 0.16, 0.02], dtype=np.float64)
    ann_vol = np.array([0.22, 0.28, 0.27, 0.30, 0.25, 0.18], dtype=np.float64)
    daily_ret = (ann_mu / 252.0) + (ann_vol / math.sqrt(252.0)) * rng.normal(
        0.0, 1.0, size=(n_days - 1, len(EXPECTED_TICKERS))
    )
    starts = np.array([8500.0, 4800.0, 5200.0, 3400.0, 4900.0, 9600.0])
    prices = np.vstack([starts, starts * np.exp(np.cumsum(daily_ret, axis=0))])

    dates: list[str] = []
    cur = date(2025, 1, 2)
    while len(dates) < n_days:
        if cur.weekday() < 5:
            dates.append(cur.isoformat())
        cur += timedelta(days=1)

    with csv_path.open("w", encoding="utf-8", newline="") as handle:
        writer = csv.writer(handle)
        writer.writerow(["date", *EXPECTED_TICKERS])
        for d_str, row in zip(dates, prices):
            writer.writerow([d_str, *(f"{float(v):.6f}" for v in row)])


def _assert_bundle_contract(bundle: dict, json_path: Path, js_path: Path, asset_root: Path) -> None:
    """Verify unified portfolio bundle structure, asset integrity, privacy, and JS/JSON parity."""
    assert {
        "generated_at",
        "profile",
        "education",
        "experience",
        "skills_matrix",
        "certificates",
        "case_studies",
    }.issubset(bundle.keys())

    cases = bundle["case_studies"]
    assert len(cases) == 4
    assert [c["slug"] for c in cases] == EXPECTED_SLUGS
    for case in cases:
        validate_case_payload(case)
        assert isinstance(case["dashboard"], dict) and len(case["dashboard"]) > 0

    assert json_path.stat().st_size < 380 * 1024, (
        f"portfolio_data.json exceeds 380 KB compact limit: {json_path.stat().st_size} bytes"
    )

    profile = bundle["profile"]
    assert profile["name"] == "Fatkhul Barri"
    assert set(profile["contacts"].keys()) == {"email", "linkedin", "github", "kaggle"}
    assert profile["contacts"]["email"] == "fatkhulbarri15@gmail.com"
    for key in ("avatar", "favicon", "cv_url"):
        assert (asset_root / profile[key]).is_file()
        assert (REPO_ROOT / profile[key]).is_file()

    assert len(bundle["experience"]) == 4
    assert len(bundle["education"]["coursework"]) == 5
    assert len(bundle["skills_matrix"]["mathematical_foundations"]) == 3
    assert len(bundle["skills_matrix"]["applied_tools"]) == 4

    certs = bundle["certificates"]
    assert len(certs) == 10
    for cert in certs:
        assert {"id", "title", "issuer", "year", "category", "tag_label", "image", "verify_url"}.issubset(
            cert.keys()
        )
        assert cert["category"] in ALLOWED_CERT_CATEGORIES
        assert cert["verify_url"].startswith("https://")
        assert (asset_root / cert["image"]).is_file()
        assert (REPO_ROOT / cert["image"]).is_file()

    json_text = json_path.read_text(encoding="utf-8")
    js_text = js_path.read_text(encoding="utf-8")
    assert FORBIDDEN_PHONE_REGEX.search(json_text) is None
    assert FORBIDDEN_PHONE_REGEX.search(js_text) is None

    parsed_json = json.loads(json_text)
    json.dumps(parsed_json, allow_nan=False)

    prefix = "window.PORTFOLIO_DATA = "
    assert js_text.startswith(prefix)
    stripped = js_text[len(prefix) :].rstrip()
    assert stripped.endswith(";")
    parsed_js = json.loads(stripped[:-1])
    assert parsed_js == parsed_json


def test_run_all_builds_valid_bundle(tmp_path: Path) -> None:
    from pipelines.run_all import run_all

    shutil.copytree(REPO_ROOT / "assets", tmp_path / "assets")
    _seed_idx_snapshot(tmp_path / "data" / "idx_prices_snapshot.csv")

    bundle = run_all(tmp_path, allow_network=False)

    data_dir = tmp_path / "data"
    for filename in EXPECTED_DATA_ARTIFACTS:
        assert (data_dir / filename).is_file(), f"Missing generated artifact: {filename}"

    _assert_bundle_contract(
        bundle,
        data_dir / "portfolio_data.json",
        data_dir / "portfolio_data.js",
        tmp_path,
    )


def test_run_all_rejects_missing_asset(tmp_path: Path) -> None:
    from pipelines.run_all import run_all

    shutil.copytree(REPO_ROOT / "assets", tmp_path / "assets")
    (tmp_path / "assets" / "certs" / "dq5.jpg").unlink()
    _seed_idx_snapshot(tmp_path / "data" / "idx_prices_snapshot.csv")

    with pytest.raises(FileNotFoundError, match="dq5.jpg"):
        run_all(tmp_path, allow_network=False)


def test_canonical_bundle_artifacts_exist_and_match() -> None:
    data_dir = REPO_ROOT / "data"
    json_path = data_dir / "portfolio_data.json"
    js_path = data_dir / "portfolio_data.js"

    for filename in EXPECTED_DATA_ARTIFACTS:
        assert (data_dir / filename).is_file(), f"Missing canonical artifact: {filename}"

    bundle = json.loads(json_path.read_text(encoding="utf-8"))
    _assert_bundle_contract(bundle, json_path, js_path, REPO_ROOT)
