"""TDD verification tests for Case Study 1: E-Commerce Retention & Survival LTV."""

from __future__ import annotations

import json
import math
import sqlite3
from contextlib import closing
from pathlib import Path

import pytest

from pipelines.case1_ecommerce_cohort.analyze import run_case1
from pipelines.case1_ecommerce_cohort.generate_db import build_ecommerce_db
from pipelines.common.schema import validate_case_payload

EXPECTED_CHANNELS = ("Referral", "Organic", "Paid Search", "Paid Social")


def test_build_ecommerce_db_creates_schema_and_is_idempotent(tmp_path: Path) -> None:
    db_path = tmp_path / "ecommerce.sqlite"

    summary_first = build_ecommerce_db(db_path, seed=202601)
    assert db_path.exists()
    assert summary_first["customers"] >= 2000
    assert summary_first["orders"] >= 8000
    assert summary_first["completed_orders"] >= 8000
    assert summary_first["order_items"] >= summary_first["orders"]

    # Re-running against an existing DB must cleanly replace rather than append.
    summary_second = build_ecommerce_db(db_path, seed=202601)
    assert summary_second == summary_first

    with closing(sqlite3.connect(db_path)) as conn:
        tables = {
            row[0]
            for row in conn.execute(
                "SELECT name FROM sqlite_master WHERE type = 'table'"
            ).fetchall()
        }
        assert {"customers", "orders", "order_items"}.issubset(tables)

        customer_count = conn.execute("SELECT COUNT(*) FROM customers").fetchone()[0]
        order_count = conn.execute("SELECT COUNT(*) FROM orders").fetchone()[0]
        completed_count = conn.execute(
            "SELECT COUNT(*) FROM orders WHERE status = 'completed'"
        ).fetchone()[0]
        excluded_count = conn.execute(
            "SELECT COUNT(*) FROM orders WHERE status IN ('cancelled', 'refunded')"
        ).fetchone()[0]
        item_count = conn.execute("SELECT COUNT(*) FROM order_items").fetchone()[0]

    assert customer_count == summary_first["customers"] >= 2400
    assert order_count == summary_first["orders"]
    assert completed_count == summary_first["completed_orders"] >= 9000
    assert excluded_count > 0
    assert item_count == summary_first["order_items"]


def test_run_case1_produces_schema_valid_json_and_pinned_structure(tmp_path: Path) -> None:
    db_path = tmp_path / "case1.sqlite"
    out_json = tmp_path / "case1.json"

    build_ecommerce_db(db_path, seed=202601)
    payload = run_case1(db_path, out_json)

    assert out_json.exists()
    validate_case_payload(payload)

    assert payload["id"] == "case-1"
    assert payload["slug"] == "ecommerce-cohort-survival"
    assert payload["number"] == "01"
    assert payload["data_provenance"] == "Statistically Calibrated Synthetic Benchmark"
    assert payload["data_source_mode"] == "synthetic_calibrated"
    assert isinstance(payload["math_formulation"], list)
    assert len(payload["math_formulation"]) >= 3

    # Strict JSON round-trip check with allow_nan=False.
    raw_text = out_json.read_text(encoding="utf-8")
    reloaded = json.loads(raw_text)
    json.dumps(reloaded, allow_nan=False)
    validate_case_payload(reloaded)

    assert {"survival_curves", "cohort_heatmap", "rfm_pareto", "monthly_revenue"}.issubset(
        reloaded["charts"].keys()
    )
    assert {"channel_economics", "rfm_summary"}.issubset(reloaded["tables"].keys())


def test_cohort_retention_matrix_invariants(tmp_path: Path) -> None:
    db_path = tmp_path / "case1.sqlite"
    out_json = tmp_path / "case1.json"
    build_ecommerce_db(db_path, seed=202601)
    payload = run_case1(db_path, out_json)

    heatmap = payload["charts"]["cohort_heatmap"]
    cohorts = heatmap["cohorts"]
    months = heatmap["months"]
    matrix = heatmap["matrix"]

    assert len(cohorts) == 12
    assert months == [f"M{m}" for m in range(12)]
    assert len(matrix) == len(cohorts)

    for row_idx, row in enumerate(matrix):
        assert len(row) == 12
        assert row[0] == pytest.approx(100.0)
        for col_idx, val in enumerate(row):
            if row_idx + col_idx > 11:
                assert val is None
            else:
                assert val is not None
                assert 0.0 <= val <= 100.0


def test_kaplan_meier_survival_monotonicity_ci_and_channel_ordering(tmp_path: Path) -> None:
    db_path = tmp_path / "case1.sqlite"
    out_json = tmp_path / "case1.json"
    build_ecommerce_db(db_path, seed=202601)
    payload = run_case1(db_path, out_json)

    survival = payload["charts"]["survival_curves"]
    assert survival["months"] == [f"M{m}" for m in range(12)]

    for channel in EXPECTED_CHANNELS:
        curve = survival["channels"][channel]
        ci_low = survival["ci_low"][channel]
        ci_high = survival["ci_high"][channel]

        assert len(curve) == 12
        assert len(ci_low) == 12
        assert len(ci_high) == 12
        assert curve[0] == pytest.approx(1.0)
        assert ci_low[0] == pytest.approx(1.0)
        assert ci_high[0] == pytest.approx(1.0)

        for t in range(12):
            assert 0.0 <= ci_low[t] <= curve[t] <= ci_high[t] <= 1.0
            if t < 11:
                assert curve[t] >= curve[t + 1]

    # Calibrated survival ordering at M6 (index 6):
    # Referral & Organic retain well above Paid Social.
    m6_referral = survival["channels"]["Referral"][6]
    m6_organic = survival["channels"]["Organic"][6]
    m6_paid_search = survival["channels"]["Paid Search"][6]
    m6_paid_social = survival["channels"]["Paid Social"][6]

    assert m6_referral > m6_paid_social
    assert m6_organic > m6_paid_social
    assert m6_referral > m6_paid_search > m6_paid_social


def test_sql_snippets_and_unit_economics_tables(tmp_path: Path) -> None:
    db_path = tmp_path / "case1.sqlite"
    out_json = tmp_path / "case1.json"
    build_ecommerce_db(db_path, seed=202601)
    payload = run_case1(db_path, out_json)

    snippets = payload["sql_snippets"]
    assert isinstance(snippets, list)
    assert len(snippets) >= 4
    cte_window_count = 0
    for snippet in snippets:
        assert {"title", "sql"}.issubset(snippet.keys())
        sql_upper = snippet["sql"].upper()
        if "WITH " in sql_upper and "OVER (" in sql_upper:
            cte_window_count += 1
    assert cte_window_count >= 3

    channel_rows = payload["tables"]["channel_economics"]
    assert len(channel_rows) == 4
    required_channel_cols = {
        "channel",
        "customers",
        "repeat_rate_pct",
        "m6_survival_pct",
        "ltv_12m_idr",
        "cac_idr",
        "ltv_cac_ratio",
    }
    for row in channel_rows:
        assert required_channel_cols.issubset(row.keys())
        assert row["customers"] > 0
        assert math.isfinite(row["ltv_12m_idr"]) and row["ltv_12m_idr"] > 0.0
        assert math.isfinite(row["cac_idr"]) and row["cac_idr"] > 0.0
        assert math.isfinite(row["ltv_cac_ratio"]) and row["ltv_cac_ratio"] > 0.0

    rfm_rows = payload["tables"]["rfm_summary"]
    assert len(rfm_rows) == 4
    assert {row["segment"] for row in rfm_rows} == {
        "Champions",
        "Loyal",
        "At Risk",
        "Hibernating",
    }
    assert sum(row["customer_share_pct"] for row in rfm_rows) == pytest.approx(100.0, abs=0.2)
    assert sum(row["revenue_share_pct"] for row in rfm_rows) == pytest.approx(100.0, abs=0.2)

    pareto = payload["charts"]["rfm_pareto"]
    assert len(pareto["segments"]) == 4
    assert len(pareto["customer_share_pct"]) == 4
    assert len(pareto["revenue_share_pct"]) == 4
    assert len(pareto["avg_ltv_idr"]) == 4

    monthly = payload["charts"]["monthly_revenue"]
    assert len(monthly["months"]) == 12
    assert len(monthly["revenue_idr"]) == 12
    assert len(monthly["orders"]) == 12
    assert all(val > 0 for val in monthly["revenue_idr"])
    assert all(val > 0 for val in monthly["orders"])


def test_case1_dashboard_cross_filter_reconciliation(tmp_path: Path) -> None:
    db_path = tmp_path / "case1.sqlite"
    out_json = tmp_path / "case1.json"
    db_counts = build_ecommerce_db(db_path, seed=202601)
    payload = run_case1(db_path, out_json)

    dash = payload["dashboard"]
    assert {
        "total_records",
        "channels",
        "quarters",
        "categories",
        "fact_channel_quarter_cat",
        "monthly_by_channel",
        "rfm_by_channel",
        "region_summary",
        "benchmarks",
    }.issubset(dash.keys())

    assert dash["total_records"]["customers"] == db_counts["customers"]
    assert dash["total_records"]["orders"] == db_counts["orders"]
    assert dash["total_records"]["line_items"] == db_counts["order_items"]
    assert dash["channels"] == list(EXPECTED_CHANNELS)
    assert dash["quarters"] == ["Q1", "Q2", "Q3", "Q4"]
    assert len(dash["categories"]) == 5
    assert dash["categories"] == sorted(dash["categories"])

    monthly = payload["charts"]["monthly_revenue"]
    total_completed_net_rev = sum(monthly["revenue_idr"])
    total_completed_orders = sum(monthly["orders"])

    # Fact cube reconciles cleanly with completed order net revenue.
    facts = dash["fact_channel_quarter_cat"]
    assert len(facts) == 4 * 4 * 5
    required_fact_keys = {
        "channel",
        "quarter",
        "category",
        "orders",
        "net_revenue_idr",
        "gross_revenue_idr",
        "discount_idr",
        "units",
    }
    for row in facts:
        assert required_fact_keys.issubset(row.keys())
        assert row["orders"] > 0
        assert row["units"] >= row["orders"]
        assert row["gross_revenue_idr"] == pytest.approx(
            row["net_revenue_idr"] + row["discount_idr"],
            abs=0.05,
        )
    assert sum(row["net_revenue_idr"] for row in facts) == pytest.approx(
        total_completed_net_rev,
        abs=1.0,
    )

    # Monthly-by-channel reconciles month-by-month with charts.monthly_revenue.
    mbc = dash["monthly_by_channel"]
    assert len(mbc) == 12 * 4
    for m_idx, month_str in enumerate(monthly["months"]):
        m_rows = [r for r in mbc if r["month"] == month_str]
        assert len(m_rows) == 4
        assert sum(r["orders"] for r in m_rows) == monthly["orders"][m_idx]
        assert sum(r["net_revenue_idr"] for r in m_rows) == pytest.approx(
            monthly["revenue_idr"][m_idx],
            abs=0.5,
        )

    # RFM by channel reconciles segment totals with tables.rfm_summary and total net revenue.
    rfm_ch = dash["rfm_by_channel"]
    assert len(rfm_ch) == 4 * 4
    rfm_summary_map = {r["segment"]: r for r in payload["tables"]["rfm_summary"]}
    for seg, ref_row in rfm_summary_map.items():
        seg_rows = [r for r in rfm_ch if r["segment"] == seg]
        assert sum(r["customers"] for r in seg_rows) == ref_row["customers"]
    assert sum(r["revenue_idr"] for r in rfm_ch) == pytest.approx(total_completed_net_rev, abs=1.0)

    # Region summary reconciles total customers, completed orders, and net revenue.
    regions = dash["region_summary"]
    assert len(regions) == 5 * 4
    assert sum(r["customers"] for r in regions) == db_counts["customers"]
    assert sum(r["orders"] for r in regions) == total_completed_orders
    assert sum(r["net_revenue_idr"] for r in regions) == pytest.approx(total_completed_net_rev, abs=1.0)

    benchmarks = dash["benchmarks"]
    assert benchmarks["revenue_target_idr"] == 4_000_000_000.0
    assert benchmarks["discount_cap_pct"] == 12.0
    assert benchmarks["m6_survival_target_pct"] == 30.0

    # Funnel by channel: 4 channels, total customers match, monotonically non-increasing, matches repeat rate.
    funnel = dash["funnel_by_channel"]
    assert len(funnel) == 4
    assert [row["channel"] for row in funnel] == list(EXPECTED_CHANNELS)
    assert sum(row["customers"] for row in funnel) == dash["total_records"]["customers"]
    econ_by_channel = {r["channel"]: r for r in payload["tables"]["channel_economics"]}
    for row in funnel:
        assert {
            "channel",
            "customers",
            "buyers_1plus",
            "buyers_2plus",
            "buyers_3plus",
            "buyers_5plus",
        }.issubset(row.keys())
        assert (
            row["customers"]
            >= row["buyers_1plus"]
            >= row["buyers_2plus"]
            >= row["buyers_3plus"]
            >= row["buyers_5plus"]
            >= 0
        )
        repeat_pct = round(100.0 * row["buyers_2plus"] / row["customers"], 2)
        assert repeat_pct == pytest.approx(econ_by_channel[row["channel"]]["repeat_rate_pct"], abs=0.01)
