"""TDD verification tests for Case Study 2: Product Growth & Bayesian A/B Experimentation."""

from __future__ import annotations

import csv
import json
import math
from pathlib import Path

import numpy as np
import pytest

from pipelines.case2_ab_bayesian.analyze import run_case2
from pipelines.case2_ab_bayesian.generate_data import generate_experiment_csv
from pipelines.common.schema import validate_case_payload

EXPECTED_CSV_COLUMNS = [
    "session_id",
    "user_id",
    "variant",
    "device_tier",
    "pre_spend_30d",
    "converted",
    "revenue_idr",
    "page_latency_ms",
]
EXPECTED_SAMPLE_SIZES = [1000, 2000, 4000, 6000, 8000, 10000, 12000, 15000]


def test_generate_experiment_csv_writes_24k_rows_and_balanced_strata(tmp_path: Path) -> None:
    csv_path = tmp_path / "case2_experiment.csv"
    summary = generate_experiment_csv(csv_path, seed=202602)

    assert csv_path.exists()
    assert summary["rows"] == 24_000
    assert summary["control"] + summary["treatment"] == 24_000
    assert summary["control"] > 11_000
    assert summary["treatment"] > 11_000

    with csv_path.open("r", encoding="utf-8", newline="") as handle:
        reader = csv.DictReader(handle)
        assert reader.fieldnames == EXPECTED_CSV_COLUMNS
        rows = list(reader)

    assert len(rows) == 24_000
    variants = {row["variant"] for row in rows}
    devices = {row["device_tier"] for row in rows}
    assert variants == {"Control", "Treatment"}
    assert devices == {"Mobile", "Desktop"}

    mobile_share = sum(1 for row in rows if row["device_tier"] == "Mobile") / len(rows)
    assert 0.60 <= mobile_share <= 0.70

    pre_spend = np.array([float(row["pre_spend_30d"]) for row in rows])
    revenue = np.array([float(row["revenue_idr"]) for row in rows])
    assert np.all(pre_spend > 0.0)
    assert np.all(revenue >= 0.0)

    corr = float(np.corrcoef(pre_spend, revenue)[0, 1])
    assert corr >= 0.45


def test_run_case2_passes_schema_validation_and_pinned_contract(tmp_path: Path) -> None:
    csv_path = tmp_path / "case2_experiment.csv"
    out_json = tmp_path / "case2_ab_bayesian.json"

    generate_experiment_csv(csv_path, seed=202602)
    payload = run_case2(csv_path, out_json)

    assert out_json.exists()
    validate_case_payload(payload)

    assert payload["id"] == "case-2"
    assert payload["slug"] == "ab-testing-bayesian-cuped"
    assert payload["number"] == "02"
    assert payload["data_provenance"] == "Statistically Calibrated Synthetic Benchmark"
    assert payload["data_source_mode"] == "synthetic_calibrated"
    assert isinstance(payload["math_formulation"], list)
    assert len(payload["math_formulation"]) >= 3

    # Strict JSON round-trip check with allow_nan=False.
    reloaded = json.loads(out_json.read_text(encoding="utf-8"))
    json.dumps(reloaded, allow_nan=False)
    validate_case_payload(reloaded)

    assert {
        "bayesian_posterior",
        "power_curve",
        "cuped_comparison",
        "segment_breakdown",
    }.issubset(reloaded["charts"].keys())
    assert {"segment_table", "summary_metrics"}.issubset(reloaded["tables"].keys())

    snippets = reloaded["sql_snippets"]
    assert isinstance(snippets, list) and len(snippets) >= 2
    assert any(
        "WITH " in s["sql"].upper() and "OVER (" in s["sql"].upper()
        for s in snippets
    )


def test_srm_and_latency_guardrails_pass(tmp_path: Path) -> None:
    csv_path = tmp_path / "case2_experiment.csv"
    out_json = tmp_path / "case2_ab_bayesian.json"
    generate_experiment_csv(csv_path, seed=202602)
    payload = run_case2(csv_path, out_json)

    metrics = payload["tables"]["summary_metrics"]
    required_summary_keys = {
        "srm_p_value",
        "srm_chi2",
        "z_stat",
        "freq_p_value",
        "cuped_variance_reduction_pct",
        "raw_se_idr",
        "cuped_se_idr",
        "bayesian_prob_b_beats_a",
        "bayesian_expected_loss_b_pp",
        "latency_diff_ms",
    }
    assert required_summary_keys.issubset(metrics.keys())

    assert metrics["srm_p_value"] > 0.01
    assert metrics["srm_chi2"] >= 0.0
    assert abs(metrics["latency_diff_ms"]) < 5.0
    assert 0.0 <= metrics["freq_p_value"] <= 1.0


def test_bayesian_posterior_bounds_and_grid(tmp_path: Path) -> None:
    csv_path = tmp_path / "case2_experiment.csv"
    out_json = tmp_path / "case2_ab_bayesian.json"
    generate_experiment_csv(csv_path, seed=202602)
    payload = run_case2(csv_path, out_json)

    metrics = payload["tables"]["summary_metrics"]
    posterior = payload["charts"]["bayesian_posterior"]

    assert 0.0 <= metrics["bayesian_prob_b_beats_a"] <= 1.0
    assert metrics["bayesian_expected_loss_b_pp"] >= 0.0
    assert 0.0 <= posterior["prob_b_beats_a"] <= 1.0
    assert posterior["expected_loss_b_pp"] >= 0.0
    assert posterior["prob_b_beats_a"] == pytest.approx(metrics["bayesian_prob_b_beats_a"])
    assert posterior["expected_loss_b_pp"] == pytest.approx(metrics["bayesian_expected_loss_b_pp"])

    assert len(posterior["p_pct"]) == 60
    assert len(posterior["control_pdf"]) == 60
    assert len(posterior["treatment_pdf"]) == 60
    assert all(posterior["p_pct"][i] < posterior["p_pct"][i + 1] for i in range(59))
    assert all(math.isfinite(v) and v >= 0.0 for v in posterior["control_pdf"])
    assert all(math.isfinite(v) and v >= 0.0 for v in posterior["treatment_pdf"])


def test_cuped_variance_reduction_exceeds_threshold(tmp_path: Path) -> None:
    csv_path = tmp_path / "case2_experiment.csv"
    out_json = tmp_path / "case2_ab_bayesian.json"
    generate_experiment_csv(csv_path, seed=202602)
    payload = run_case2(csv_path, out_json)

    metrics = payload["tables"]["summary_metrics"]
    cuped = payload["charts"]["cuped_comparison"]

    assert metrics["cuped_variance_reduction_pct"] > 15.0
    assert metrics["cuped_se_idr"] < metrics["raw_se_idr"]

    assert cuped["metrics"] == ["Raw RPU Diff", "CUPED RPU Diff"]
    assert len(cuped["lift_idr"]) == 2
    assert len(cuped["se_idr"]) == 2
    assert len(cuped["ci_half_idr"]) == 2
    assert cuped["se_idr"][1] < cuped["se_idr"][0]
    assert cuped["ci_half_idr"][1] < cuped["ci_half_idr"][0]
    assert cuped["variance_reduction_pct"] > 15.0


def test_power_curve_monotonicity_and_cuped_advantage(tmp_path: Path) -> None:
    csv_path = tmp_path / "case2_experiment.csv"
    out_json = tmp_path / "case2_ab_bayesian.json"
    generate_experiment_csv(csv_path, seed=202602)
    payload = run_case2(csv_path, out_json)

    pc = payload["charts"]["power_curve"]
    assert pc["sample_size_per_arm"] == EXPECTED_SAMPLE_SIZES
    for key in ("power_raw", "power_cuped", "mde_raw_pp", "mde_cuped_pp"):
        assert len(pc[key]) == len(EXPECTED_SAMPLE_SIZES)

    for i in range(len(EXPECTED_SAMPLE_SIZES)):
        assert 0.0 <= pc["power_raw"][i] <= 1.0
        assert 0.0 <= pc["power_cuped"][i] <= 1.0
        assert pc["power_cuped"][i] >= pc["power_raw"][i]
        assert pc["mde_cuped_pp"][i] <= pc["mde_raw_pp"][i]
        assert pc["mde_cuped_pp"][i] > 0.0
        if i > 0:
            assert pc["power_raw"][i] >= pc["power_raw"][i - 1]
            assert pc["power_cuped"][i] >= pc["power_cuped"][i - 1]
            assert pc["mde_raw_pp"][i] <= pc["mde_raw_pp"][i - 1]
            assert pc["mde_cuped_pp"][i] <= pc["mde_cuped_pp"][i - 1]

    assert pc["power_cuped"][-1] >= pc["power_raw"][-1]


def test_segment_breakdown_has_mobile_and_desktop_without_simpson_reversal(
    tmp_path: Path,
) -> None:
    csv_path = tmp_path / "case2_experiment.csv"
    out_json = tmp_path / "case2_ab_bayesian.json"
    generate_experiment_csv(csv_path, seed=202602)
    payload = run_case2(csv_path, out_json)

    seg_chart = payload["charts"]["segment_breakdown"]
    assert seg_chart["segments"] == ["Mobile", "Desktop"]
    for key in ("control_cr_pct", "treatment_cr_pct", "lift_pp"):
        assert len(seg_chart[key]) == 2
    assert all(lift > 0.0 for lift in seg_chart["lift_pp"])

    seg_table = payload["tables"]["segment_table"]
    assert len(seg_table) == 2
    by_seg = {row["segment"]: row for row in seg_table}
    assert set(by_seg.keys()) == {"Mobile", "Desktop"}

    required_cols = {
        "segment",
        "n_control",
        "n_treatment",
        "cr_control_pct",
        "cr_treatment_pct",
        "lift_pp",
        "cuped_rpu_lift_idr",
    }
    total_sessions = 0
    for seg_name in ("Mobile", "Desktop"):
        row = by_seg[seg_name]
        assert required_cols.issubset(row.keys())
        assert row["n_control"] > 0
        assert row["n_treatment"] > 0
        assert row["lift_pp"] > 0.0
        assert row["cuped_rpu_lift_idr"] > 0.0
        total_sessions += row["n_control"] + row["n_treatment"]

    assert total_sessions == 24_000


def test_case2_dashboard_cross_filter_reconciliation(tmp_path: Path) -> None:
    csv_path = tmp_path / "case2_experiment.csv"
    out_json = tmp_path / "case2_ab_bayesian.json"
    generate_experiment_csv(csv_path, seed=202602)
    payload = run_case2(csv_path, out_json)

    dash = payload["dashboard"]
    assert {
        "total_records",
        "devices",
        "spend_tiers",
        "spend_tier_bounds",
        "fact_device_tier_variant",
        "guardrails",
    }.issubset(dash.keys())

    assert dash["total_records"] == {"sessions": 24_000, "users": 24_000}
    assert dash["devices"] == ["Mobile", "Desktop"]
    assert dash["spend_tiers"] == ["low", "mid", "high"]
    assert set(dash["spend_tier_bounds"].keys()) == {"low", "mid", "high"}
    assert all(isinstance(v, str) and len(v) > 0 for v in dash["spend_tier_bounds"].values())

    facts = dash["fact_device_tier_variant"]
    assert len(facts) == 2 * 3 * 2
    required_fact_keys = {
        "device",
        "spend_tier",
        "variant",
        "n",
        "conversions",
        "conversion_rate_pct",
        "revenue_total_idr",
        "rev_per_session_idr",
        "mean_pre_spend_idr",
        "mean_latency_ms",
        "p95_latency_ms",
    }
    for row in facts:
        assert required_fact_keys.issubset(row.keys())
        assert row["n"] > 0
        assert 0 <= row["conversions"] <= row["n"]
        assert row["conversion_rate_pct"] == pytest.approx(100.0 * row["conversions"] / row["n"], abs=0.01)
        assert row["rev_per_session_idr"] == pytest.approx(row["revenue_total_idr"] / row["n"], abs=0.05)
        assert row["p95_latency_ms"] >= row["mean_latency_ms"] > 0.0

    # Reconcile total sessions, conversion rates, raw RPU diff, and latency diff with summary_metrics.
    summary = payload["tables"]["summary_metrics"]
    ctrl_rows = [r for r in facts if r["variant"] == "Control"]
    treat_rows = [r for r in facts if r["variant"] == "Treatment"]
    n_ctrl = sum(r["n"] for r in ctrl_rows)
    n_treat = sum(r["n"] for r in treat_rows)
    assert n_ctrl + n_treat == 24_000

    cr_ctrl = 100.0 * sum(r["conversions"] for r in ctrl_rows) / n_ctrl
    cr_treat = 100.0 * sum(r["conversions"] for r in treat_rows) / n_treat
    assert cr_ctrl == pytest.approx(summary["cr_control_pct"], abs=0.005)
    assert cr_treat == pytest.approx(summary["cr_treatment_pct"], abs=0.005)

    rpu_ctrl = sum(r["revenue_total_idr"] for r in ctrl_rows) / n_ctrl
    rpu_treat = sum(r["revenue_total_idr"] for r in treat_rows) / n_treat
    assert (rpu_treat - rpu_ctrl) == pytest.approx(summary["raw_rpu_diff_idr"], abs=0.1)

    lat_ctrl = sum(r["mean_latency_ms"] * r["n"] for r in ctrl_rows) / n_ctrl
    lat_treat = sum(r["mean_latency_ms"] * r["n"] for r in treat_rows) / n_treat
    assert (lat_treat - lat_ctrl) == pytest.approx(summary["latency_diff_ms"], abs=0.02)

    # Reconcile device-level aggregates with tables.segment_table.
    for seg_row in payload["tables"]["segment_table"]:
        dev = seg_row["segment"]
        dev_c = [r for r in ctrl_rows if r["device"] == dev]
        dev_t = [r for r in treat_rows if r["device"] == dev]
        assert sum(r["n"] for r in dev_c) == seg_row["n_control"]
        assert sum(r["n"] for r in dev_t) == seg_row["n_treatment"]
        assert 100.0 * sum(r["conversions"] for r in dev_c) / seg_row["n_control"] == pytest.approx(
            seg_row["cr_control_pct"], abs=0.005
        )
        assert 100.0 * sum(r["conversions"] for r in dev_t) / seg_row["n_treatment"] == pytest.approx(
            seg_row["cr_treatment_pct"], abs=0.005
        )

    guardrails = dash["guardrails"]
    assert guardrails["srm_p_value"] == summary["srm_p_value"]
    assert guardrails["srm_pass"] is True
    assert guardrails["latency_delta_ms"] == summary["latency_diff_ms"]
    assert guardrails["latency_limit_ms"] == 5.0
    assert guardrails["latency_pass"] is True
    assert guardrails["cuped_variance_reduction_pct"] == summary["cuped_variance_reduction_pct"]
    assert guardrails["prob_b_beats_a_pct"] == pytest.approx(
        100.0 * summary["bayesian_prob_b_beats_a"], abs=0.01
    )
