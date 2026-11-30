"""TDD verification tests for Case Study 3: Fintech Credit Risk & Cutoff Optimization."""

from __future__ import annotations

import csv
import json
import math
from pathlib import Path

import numpy as np
import pytest

from pipelines.case3_credit_risk.analyze import (
    fit_woe_transformer,
    run_case3,
    stratified_train_test_split,
    transform_woe_features,
)
from pipelines.case3_credit_risk.generate_data import generate_credit_csv
from pipelines.common.schema import validate_case_payload

EXPECTED_CSV_COLUMNS = [
    "loan_id",
    "dti_ratio",
    "credit_utilization",
    "income_monthly_idr",
    "tenure_months",
    "past_due_count",
    "loan_amount_idr",
    "default_flag",
]


def test_generate_credit_csv_writes_8k_rows_and_target_default_rate(tmp_path: Path) -> None:
    csv_path = tmp_path / "case3_credit.csv"
    summary = generate_credit_csv(csv_path, seed=202603)

    assert csv_path.exists()
    assert summary["rows"] == 8_000
    assert 11.0 <= summary["default_rate_pct"] <= 14.0
    assert summary["default_rate_pct"] == pytest.approx(
        100.0 * summary["defaults"] / summary["rows"],
        abs=0.01,
    )

    with csv_path.open("r", encoding="utf-8", newline="") as handle:
        reader = csv.DictReader(handle)
        assert reader.fieldnames == EXPECTED_CSV_COLUMNS
        rows = list(reader)

    assert len(rows) == 8_000
    defaults_in_csv = sum(int(row["default_flag"]) for row in rows)
    assert defaults_in_csv == summary["defaults"]

    for row in rows[:200]:
        assert 0.0 < float(row["dti_ratio"]) < 1.0
        assert 0.0 <= float(row["credit_utilization"]) <= 1.0
        assert float(row["income_monthly_idr"]) > 0.0
        assert int(row["tenure_months"]) >= 1
        assert int(row["past_due_count"]) >= 0
        assert float(row["loan_amount_idr"]) > 0.0
        assert int(row["default_flag"]) in (0, 1)


def test_run_case3_passes_schema_validation_and_pinned_contract(tmp_path: Path) -> None:
    csv_path = tmp_path / "case3_credit.csv"
    out_json = tmp_path / "case3_credit_risk.json"

    generate_credit_csv(csv_path, seed=202603)
    payload = run_case3(csv_path, out_json)

    assert out_json.exists()
    validate_case_payload(payload)

    assert payload["id"] == "case-3"
    assert payload["slug"] == "fintech-credit-risk-cutoff"
    assert payload["number"] == "03"
    assert payload["data_provenance"] == "Statistically Calibrated Synthetic Benchmark"
    assert payload["data_source_mode"] == "synthetic_calibrated"
    assert isinstance(payload["math_formulation"], list)
    assert len(payload["math_formulation"]) >= 3

    reloaded = json.loads(out_json.read_text(encoding="utf-8"))
    json.dumps(reloaded, allow_nan=False)
    validate_case_payload(reloaded)

    metadata = reloaded["metadata"]
    assert metadata["woe_fitted_on"] == "train_only"
    assert metadata["metrics_evaluated_on"] == "holdout_test"
    assert metadata["train_size"] == 6_000
    assert metadata["test_size"] == 2_000
    assert metadata["train_size"] + metadata["test_size"] == 8_000
    assert 0.24 <= metadata["test_size"] / 8_000 <= 0.26
    assert metadata["unit_economics"] == {"interest_margin": 0.18, "lgd": 0.70}

    assert {"roc_curve", "feature_iv", "profit_curve"}.issubset(reloaded["charts"].keys())
    assert {"decile_capture", "woe_iv_summary"}.issubset(reloaded["tables"].keys())

    snippets = reloaded["sql_snippets"]
    assert isinstance(snippets, list) and len(snippets) >= 2
    assert any(
        "WITH " in s["sql"].upper() and "OVER (" in s["sql"].upper()
        for s in snippets
    )


def test_woe_iv_and_holdout_discrimination_bounds(tmp_path: Path) -> None:
    csv_path = tmp_path / "case3_credit.csv"
    out_json = tmp_path / "case3_credit_risk.json"

    generate_credit_csv(csv_path, seed=202603)
    payload = run_case3(csv_path, out_json)

    feature_iv = payload["charts"]["feature_iv"]
    ivs = feature_iv["iv"]
    features = feature_iv["features"]
    assert len(features) == len(ivs) >= 4
    assert all(iv >= 0.0 for iv in ivs)
    assert max(ivs) >= 0.10
    assert all(ivs[i] >= ivs[i + 1] for i in range(len(ivs) - 1))

    woe_summary = payload["tables"]["woe_iv_summary"]
    assert len(woe_summary) == len(features)
    for row in woe_summary:
        assert {"feature", "iv", "predictive_power"}.issubset(row.keys())
        assert row["iv"] >= 0.0

    metadata = payload["metadata"]
    roc = payload["charts"]["roc_curve"]
    assert 0.70 < metadata["roc_auc"] < 0.98
    assert 0.25 < metadata["ks_statistic"] < 0.90
    assert roc["auc"] == pytest.approx(metadata["roc_auc"], abs=1e-4)
    assert roc["ks_stat"] == pytest.approx(metadata["ks_statistic"], abs=1e-4)

    assert 20 <= len(roc["fpr"]) <= 45
    assert len(roc["fpr"]) == len(roc["tpr"])
    assert roc["fpr"][0] == pytest.approx(0.0, abs=1e-6)
    assert roc["tpr"][0] == pytest.approx(0.0, abs=1e-6)
    assert roc["fpr"][-1] == pytest.approx(1.0, abs=1e-6)
    assert roc["tpr"][-1] == pytest.approx(1.0, abs=1e-6)
    assert all(roc["fpr"][i] <= roc["fpr"][i + 1] for i in range(len(roc["fpr"]) - 1))
    assert all(roc["tpr"][i] <= roc["tpr"][i + 1] for i in range(len(roc["tpr"]) - 1))


def test_expected_profit_cutoff_optimization_beats_approve_all(tmp_path: Path) -> None:
    csv_path = tmp_path / "case3_credit.csv"
    out_json = tmp_path / "case3_credit_risk.json"

    generate_credit_csv(csv_path, seed=202603)
    payload = run_case3(csv_path, out_json)

    pc = payload["charts"]["profit_curve"]
    metadata = payload["metadata"]

    n_points = len(pc["cutoffs_pct"])
    assert n_points >= 15
    for key in (
        "approval_rate_pct",
        "expected_npl_pct",
        "realized_npl_pct",
        "expected_profit_million_idr",
        "realized_profit_million_idr",
    ):
        assert len(pc[key]) == n_points

    assert all(pc["cutoffs_pct"][i] < pc["cutoffs_pct"][i + 1] for i in range(n_points - 1))
    assert all(
        pc["approval_rate_pct"][i] <= pc["approval_rate_pct"][i + 1]
        for i in range(n_points - 1)
    )

    assert metadata["optimal_cutoff_pct"] == pc["optimal_cutoff_pct"]
    assert metadata["optimal_cutoff_profit_idr"] == pc["optimal_profit_idr"]
    assert metadata["approve_all_profit_idr"] == pc["approve_all_profit_idr"]

    max_expected_idr = round(max(pc["expected_profit_million_idr"]) * 1_000_000.0, 0)
    assert metadata["optimal_cutoff_profit_idr"] == max_expected_idr
    assert metadata["optimal_cutoff_profit_idr"] > metadata["approve_all_profit_idr"]


def test_decile_capture_table_has_10_rows_and_full_capture(tmp_path: Path) -> None:
    csv_path = tmp_path / "case3_credit.csv"
    out_json = tmp_path / "case3_credit_risk.json"

    generate_credit_csv(csv_path, seed=202603)
    payload = run_case3(csv_path, out_json)

    deciles = payload["tables"]["decile_capture"]
    assert len(deciles) == 10

    required_cols = {
        "decile",
        "loans",
        "defaults",
        "default_rate_pct",
        "cum_bad_capture_pct",
        "lift",
    }
    total_loans = 0
    for idx, row in enumerate(deciles):
        assert required_cols.issubset(row.keys())
        total_loans += row["loans"]
        if idx > 0:
            assert row["cum_bad_capture_pct"] >= deciles[idx - 1]["cum_bad_capture_pct"]

    assert total_loans == 2_000
    assert deciles[-1]["cum_bad_capture_pct"] == pytest.approx(100.0, abs=1e-2)
    assert deciles[0]["lift"] > 1.5
    assert deciles[0]["default_rate_pct"] > deciles[-1]["default_rate_pct"]


def test_zero_data_leakage_and_unseen_missing_fallback(tmp_path: Path) -> None:
    csv_orig = tmp_path / "case3_orig.csv"
    csv_perturbed = tmp_path / "case3_perturbed.csv"
    json_orig = tmp_path / "case3_orig.json"
    json_perturbed = tmp_path / "case3_perturbed.json"

    generate_credit_csv(csv_orig, seed=202603)
    payload_orig = run_case3(csv_orig, json_orig)

    with csv_orig.open("r", encoding="utf-8", newline="") as handle:
        rows = list(csv.DictReader(handle))

    y = np.array([int(r["default_flag"]) for r in rows], dtype=np.int64)
    train_idx, test_idx = stratified_train_test_split(y, test_ratio=0.25, seed=202603)

    assert len(train_idx) == 6_000
    assert len(test_idx) == 2_000
    assert set(int(i) for i in train_idx).isdisjoint(set(int(i) for i in test_idx))

    # Corrupt ONLY holdout test feature values while keeping labels identical so split stays identical.
    test_set = set(int(i) for i in test_idx)
    perturbed_rows = [dict(r) for r in rows]
    for idx in test_set:
        perturbed_rows[idx]["dti_ratio"] = "0.95"
        perturbed_rows[idx]["credit_utilization"] = "0.99"
        perturbed_rows[idx]["income_monthly_idr"] = "500000.00"
        perturbed_rows[idx]["tenure_months"] = "1"
        perturbed_rows[idx]["past_due_count"] = "8"

    with csv_perturbed.open("w", encoding="utf-8", newline="") as handle:
        writer = csv.DictWriter(handle, fieldnames=EXPECTED_CSV_COLUMNS)
        writer.writeheader()
        writer.writerows(perturbed_rows)

    payload_perturbed = run_case3(csv_perturbed, json_perturbed)

    # Zero leakage proof: train-fitted feature IVs and WoE summary must be byte-for-byte invariant.
    assert payload_perturbed["charts"]["feature_iv"] == payload_orig["charts"]["feature_iv"]
    assert payload_perturbed["tables"]["woe_iv_summary"] == payload_orig["tables"]["woe_iv_summary"]
    # Holdout evaluation metrics MUST respond to holdout feature perturbations.
    assert payload_perturbed["metadata"]["roc_auc"] != payload_orig["metadata"]["roc_auc"]

    # Explicit unseen/missing fallback bucket check ("missing": 0.0).
    train_features = {
        "dti_ratio": np.array([float(rows[i]["dti_ratio"]) for i in train_idx]),
        "credit_utilization": np.array([float(rows[i]["credit_utilization"]) for i in train_idx]),
        "income_monthly_idr": np.array([float(rows[i]["income_monthly_idr"]) for i in train_idx]),
        "tenure_months": np.array([float(rows[i]["tenure_months"]) for i in train_idx]),
        "past_due_count": np.array([float(rows[i]["past_due_count"]) for i in train_idx]),
    }
    woe_artifacts = fit_woe_transformer(train_features, y[train_idx])
    for feat_name, spec in woe_artifacts["features"].items():
        assert spec["woe_map"]["missing"] == 0.0, f"{feat_name} missing fallback must be 0.0"

    unseen_features = {
        "dti_ratio": np.array([math.nan, math.inf]),
        "credit_utilization": np.array([math.nan, -math.inf]),
        "income_monthly_idr": np.array([math.nan, 0.0]),
        "tenure_months": np.array([math.nan, 10.0]),
        "past_due_count": np.array([-1.0, math.nan]),
    }
    transformed_unseen = transform_woe_features(unseen_features, woe_artifacts)
    assert transformed_unseen.shape == (2, 5)
    assert np.all(np.isfinite(transformed_unseen))
    assert transformed_unseen[0, 0] == 0.0
    assert transformed_unseen[0, 4] == 0.0


def test_case3_dashboard_holdout_cells_reconciliation(tmp_path: Path) -> None:
    csv_path = tmp_path / "case3_credit.csv"
    out_json = tmp_path / "case3_credit_risk.json"
    generate_credit_csv(csv_path, seed=202603)
    payload = run_case3(csv_path, out_json)

    dash = payload["dashboard"]
    assert {
        "total_records",
        "past_due_groups",
        "risk_bands",
        "holdout_cells",
        "unit_economics",
    }.issubset(dash.keys())

    assert dash["total_records"] == {
        "total_apps": 8_000,
        "train_apps": 6_000,
        "holdout_apps": 2_000,
    }
    assert dash["past_due_groups"] == ["0", "1", "2+"]
    assert dash["risk_bands"] == ["low", "medium", "high"]

    cells = dash["holdout_cells"]
    assert len(cells) > 0
    required_cell_keys = {
        "past_due_group",
        "decile",
        "risk_band",
        "pd_max_pct",
        "loans",
        "defaults",
        "principal_idr",
        "expected_profit_idr",
        "realized_profit_idr",
        "sum_pd",
    }
    for cell in cells:
        assert required_cell_keys.issubset(cell.keys())
        assert cell["past_due_group"] in ("0", "1", "2+")
        assert 1 <= cell["decile"] <= 10
        expected_band = "high" if cell["decile"] <= 3 else ("medium" if cell["decile"] <= 6 else "low")
        assert cell["risk_band"] == expected_band
        assert cell["loans"] > 0
        assert 0 <= cell["defaults"] <= cell["loans"]
        assert cell["principal_idr"] > 0.0
        assert 0.0 <= cell["sum_pd"] <= cell["loans"]

    # All-cell totals reconcile with holdout size, decile_capture, and approve-all profits.
    assert sum(c["loans"] for c in cells) == 2_000
    decile_table = payload["tables"]["decile_capture"]
    for d_row in decile_table:
        d_cells = [c for c in cells if c["decile"] == d_row["decile"]]
        assert sum(c["loans"] for c in d_cells) == d_row["loans"]
        assert sum(c["defaults"] for c in d_cells) == d_row["defaults"]

    ue = dash["unit_economics"]
    assert ue["interest_margin_pct"] == 18.0
    assert ue["lgd_pct"] == 70.0
    assert ue["breakeven_pd_pct"] == pytest.approx(20.45, abs=0.01)
    assert ue["optimal_cutoff_pct"] == payload["metadata"]["optimal_cutoff_pct"]
    assert sum(c["expected_profit_idr"] for c in cells) == pytest.approx(
        ue["approve_all_expected_profit_idr"], abs=2.0
    )
    assert sum(c["realized_profit_idr"] for c in cells) == pytest.approx(
        ue["approve_all_realized_profit_idr"], abs=2.0
    )

    # Every point on the 25-point profit_curve cutoff sweep (including optimal cutoff) reconciles.
    pc = payload["charts"]["profit_curve"]
    for idx, cutoff_pct in enumerate(pc["cutoffs_pct"]):
        approved = [c for c in cells if c["pd_max_pct"] <= cutoff_pct]
        n_app = sum(c["loans"] for c in approved)
        assert round(100.0 * n_app / 2_000, 2) == pytest.approx(pc["approval_rate_pct"][idx], abs=0.01)
        if n_app > 0:
            exp_npl = 100.0 * sum(c["sum_pd"] for c in approved) / n_app
            real_npl = 100.0 * sum(c["defaults"] for c in approved) / n_app
            assert exp_npl == pytest.approx(pc["expected_npl_pct"][idx], abs=0.02)
            assert real_npl == pytest.approx(pc["realized_npl_pct"][idx], abs=0.02)
        exp_profit_m = sum(c["expected_profit_idr"] for c in approved) / 1_000_000.0
        real_profit_m = sum(c["realized_profit_idr"] for c in approved) / 1_000_000.0
        assert exp_profit_m == pytest.approx(pc["expected_profit_million_idr"][idx], abs=1e-4)
        assert real_profit_m == pytest.approx(pc["realized_profit_million_idr"][idx], abs=1e-4)
