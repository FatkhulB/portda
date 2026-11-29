"""TDD verification tests for Case Study 4: IDX Portfolio Risk & Markowitz Frontier."""

from __future__ import annotations

import csv
import json
import math
import urllib.error
from pathlib import Path

import numpy as np
import pytest

from pipelines.case4_idx_markowitz.analyze import RF_ANNUAL, run_case4
from pipelines.case4_idx_markowitz.fetch_idx import TICKERS, load_idx_prices
from pipelines.common.schema import validate_case_payload

EXPECTED_TICKERS = ["BBCA.JK", "BBRI.JK", "BMRI.JK", "TLKM.JK", "ASII.JK", "ICBP.JK"]


@pytest.fixture(scope="module")
def live_case4_artifacts(tmp_path_factory: pytest.TempPathFactory) -> tuple[Path, Path, dict]:
    """Run live Yahoo IDX pipeline once per test module into a temporary directory."""
    work_dir = tmp_path_factory.mktemp("case4_live")
    snapshot_csv = work_dir / "idx_prices_snapshot.csv"
    out_json = work_dir / "case4_idx_markowitz.json"
    payload = run_case4(snapshot_csv, out_json, allow_network=True, seed=202604)
    return snapshot_csv, out_json, payload


def test_live_idx_run_passes_schema_validation_and_pinned_contract(
    live_case4_artifacts: tuple[Path, Path, dict],
) -> None:
    snapshot_csv, out_json, payload = live_case4_artifacts

    assert snapshot_csv.exists()
    assert out_json.exists()
    validate_case_payload(payload)

    assert TICKERS == EXPECTED_TICKERS
    assert payload["id"] == "case-4"
    assert payload["slug"] == "idx-markowitz-portfolio-risk"
    assert payload["number"] == "04"
    assert payload["data_source_mode"] == "live_yahoo_idx"
    assert payload["data_provenance"] == "Real IDX Market Data (Yahoo Finance)"
    assert isinstance(payload["math_formulation"], list)
    assert len(payload["math_formulation"]) >= 3

    with snapshot_csv.open("r", encoding="utf-8", newline="") as handle:
        reader = csv.DictReader(handle)
        assert reader.fieldnames == ["date", *EXPECTED_TICKERS]
        rows = list(reader)

    assert len(rows) >= 250
    dates = [row["date"] for row in rows]
    assert dates == sorted(dates)
    assert len(set(dates)) == len(dates)
    for row in rows[:50]:
        for ticker in EXPECTED_TICKERS:
            val = float(row[ticker])
            assert math.isfinite(val) and val > 0.0

    # Strict JSON round-trip check with allow_nan=False.
    reloaded = json.loads(out_json.read_text(encoding="utf-8"))
    json.dumps(reloaded, allow_nan=False)
    validate_case_payload(reloaded)

    assert {
        "efficient_frontier",
        "portfolio_weights",
        "ewma_volatility",
        "drawdown_curve",
    }.issubset(reloaded["charts"].keys())
    assert {"portfolio_comparison", "asset_stats"}.issubset(reloaded["tables"].keys())

    frontier = reloaded["charts"]["efficient_frontier"]
    assert len(frontier["frontier_vol_pct"]) == 25
    assert len(frontier["frontier_ret_pct"]) == 25
    assert [a["ticker"] for a in frontier["assets"]] == EXPECTED_TICKERS
    assert set(frontier["portfolios"].keys()) == {"min_variance", "max_sharpe", "equal_weight"}

    ewma = reloaded["charts"]["ewma_volatility"]
    assert 40 <= len(ewma["dates"]) <= 75
    assert len(ewma["max_sharpe_vol_pct"]) == len(ewma["dates"])
    assert len(ewma["equal_weight_vol_pct"]) == len(ewma["dates"])
    assert all(v > 0.0 for v in ewma["max_sharpe_vol_pct"])
    assert all(v > 0.0 for v in ewma["equal_weight_vol_pct"])

    dd = reloaded["charts"]["drawdown_curve"]
    assert len(dd["dates"]) == len(ewma["dates"])
    assert len(dd["max_sharpe_dd_pct"]) == len(dd["dates"])
    assert len(dd["min_variance_dd_pct"]) == len(dd["dates"])
    assert len(dd["equal_weight_dd_pct"]) == len(dd["dates"])
    assert all(v <= 0.0 for v in dd["max_sharpe_dd_pct"])
    assert all(v <= 0.0 for v in dd["min_variance_dd_pct"])
    assert all(v <= 0.0 for v in dd["equal_weight_dd_pct"])

    snippets = reloaded["sql_snippets"]
    assert isinstance(snippets, list) and len(snippets) >= 2
    assert any(
        "WITH " in s["sql"].upper() and "OVER (" in s["sql"].upper()
        for s in snippets
    )


def test_markowitz_weights_sum_to_100_and_dominance_invariants(
    live_case4_artifacts: tuple[Path, Path, dict],
) -> None:
    _, _, payload = live_case4_artifacts

    weights = payload["charts"]["portfolio_weights"]
    assert weights["tickers"] == EXPECTED_TICKERS
    for key in ("min_variance_pct", "max_sharpe_pct", "equal_weight_pct"):
        vec = weights[key]
        assert len(vec) == 6
        assert all(w >= 0.0 for w in vec)
        assert sum(vec) == pytest.approx(100.0, abs=1e-3)

    asset_stats = payload["tables"]["asset_stats"]
    assert [row["ticker"] for row in asset_stats] == EXPECTED_TICKERS
    assert sum(row["w_min_var_pct"] for row in asset_stats) == pytest.approx(100.0, abs=1e-3)
    assert sum(row["w_max_sharpe_pct"] for row in asset_stats) == pytest.approx(100.0, abs=1e-3)

    comp = {row["strategy"]: row for row in payload["tables"]["portfolio_comparison"]}
    assert set(comp.keys()) == {"Min-Variance", "Max-Sharpe", "Equal-Weight"}

    min_var = comp["Min-Variance"]
    max_sharpe = comp["Max-Sharpe"]
    equal_wt = comp["Equal-Weight"]

    assert min_var["ann_vol_pct"] <= equal_wt["ann_vol_pct"] + 1e-4
    assert max_sharpe["sharpe_ratio"] >= equal_wt["sharpe_ratio"] - 1e-4
    assert max_sharpe["sharpe_ratio"] >= min_var["sharpe_ratio"] - 1e-4

    # Verify Sharpe consistency with RF_ANNUAL = 6%.
    expected_ms_sharpe = (max_sharpe["ann_return_pct"] / 100.0 - RF_ANNUAL) / (
        max_sharpe["ann_vol_pct"] / 100.0
    )
    assert max_sharpe["sharpe_ratio"] == pytest.approx(expected_ms_sharpe, abs=0.01)

    frontier = payload["charts"]["efficient_frontier"]
    rets = frontier["frontier_ret_pct"]
    vols = frontier["frontier_vol_pct"]
    assert all(rets[i] <= rets[i + 1] + 1e-6 for i in range(len(rets) - 1))
    assert all(v > 0.0 and math.isfinite(v) for v in vols)


def test_monte_carlo_tail_risk_invariants(
    live_case4_artifacts: tuple[Path, Path, dict],
) -> None:
    _, _, payload = live_case4_artifacts

    comp = payload["tables"]["portfolio_comparison"]
    required_cols = {
        "strategy",
        "ann_return_pct",
        "ann_vol_pct",
        "sharpe_ratio",
        "var_95_1m_pct",
        "cvar_95_1m_pct",
        "var_99_1m_pct",
        "cvar_99_1m_pct",
        "max_drawdown_pct",
    }
    for row in comp:
        assert required_cols.issubset(row.keys())
        assert row["var_95_1m_pct"] > 0.0
        assert row["cvar_95_1m_pct"] >= row["var_95_1m_pct"]
        assert row["var_99_1m_pct"] >= row["var_95_1m_pct"]
        assert row["cvar_99_1m_pct"] >= row["var_99_1m_pct"]
        assert row["cvar_99_1m_pct"] >= row["cvar_95_1m_pct"]
        assert row["max_drawdown_pct"] > 0.0


def test_offline_fallback_uses_cached_snapshot_and_matches_metrics(
    live_case4_artifacts: tuple[Path, Path, dict],
    tmp_path: Path,
) -> None:
    snapshot_csv, _, live_payload = live_case4_artifacts
    offline_json = tmp_path / "case4_offline.json"

    offline_payload = run_case4(snapshot_csv, offline_json, allow_network=False, seed=202604)

    assert offline_json.exists()
    validate_case_payload(offline_payload)
    assert offline_payload["data_source_mode"] == "cached_idx_snapshot"
    assert "Cached IDX Historical Snapshot" in offline_payload["data_provenance"]

    # Deterministic quantitative output parity between live run and cached CSV run.
    assert offline_payload["tables"]["portfolio_comparison"] == live_payload["tables"]["portfolio_comparison"]
    assert offline_payload["tables"]["asset_stats"] == live_payload["tables"]["asset_stats"]
    assert offline_payload["charts"]["efficient_frontier"] == live_payload["charts"]["efficient_frontier"]


def test_network_failure_falls_back_to_snapshot_and_errors_without_fake_data(
    live_case4_artifacts: tuple[Path, Path, dict],
    tmp_path: Path,
    monkeypatch: pytest.MonkeyPatch,
) -> None:
    snapshot_csv, _, _ = live_case4_artifacts

    def _raise_network_error(*args, **kwargs):  # type: ignore[no-untyped-def]
        raise urllib.error.URLError("simulated Yahoo Finance outage")

    monkeypatch.setattr("urllib.request.urlopen", _raise_network_error)

    # Fallback succeeds cleanly when a real cached snapshot exists.
    dates, tickers, prices, mode = load_idx_prices(snapshot_csv, allow_network=True)
    assert mode == "cached_idx_snapshot"
    assert tickers == EXPECTED_TICKERS
    assert len(dates) >= 250
    assert isinstance(prices, np.ndarray) and prices.shape == (len(dates), 6)

    # Never fabricates fake market prices when snapshot is absent.
    missing_csv = tmp_path / "missing_snapshot.csv"
    with pytest.raises(FileNotFoundError):
        load_idx_prices(missing_csv, allow_network=True)
    with pytest.raises(FileNotFoundError):
        load_idx_prices(missing_csv, allow_network=False)

    # Rejects invalid / non-positive cached CSV rows.
    bad_csv = tmp_path / "bad_snapshot.csv"
    bad_csv.write_text(
        "date," + ",".join(EXPECTED_TICKERS) + "\n2026-01-02,6000,0,4000,2000,5000,7000\n",
        encoding="utf-8",
    )
    with pytest.raises(ValueError):
        load_idx_prices(bad_csv, allow_network=False)
