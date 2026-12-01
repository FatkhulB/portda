"""TDD verification tests for Case Study 4: IDX Portfolio Risk & Markowitz Frontier."""

from __future__ import annotations

import csv
import http.client
import io
import json
import math
import urllib.error
from datetime import date, timedelta
from pathlib import Path
from typing import Any

import numpy as np
import pytest
from scipy.optimize import OptimizeResult

from pipelines.case4_idx_markowitz.analyze import (
    REFERENCE_CAPITAL_IDR,
    RF_ANNUAL,
    _compute_efficient_frontier,
    run_case4,
)
from pipelines.case4_idx_markowitz.fetch_idx import (
    TICKERS,
    _fetch_ticker_series,
    _read_snapshot_csv,
    _write_snapshot_csv,
    load_idx_prices,
)
from pipelines.common.schema import validate_case_payload

EXPECTED_TICKERS = ["BBCA.JK", "BBRI.JK", "BMRI.JK", "TLKM.JK", "ASII.JK", "ICBP.JK"]


def _write_deterministic_idx_csv(csv_path: Path, n_days: int = 320, seed: int = 202604) -> Path:
    """Create a deterministic 6-ticker local IDX snapshot CSV for offline unit/integration tests."""
    rng = np.random.default_rng(seed)
    ann_mu = np.array([0.04, -0.02, 0.03, -0.05, 0.18, 0.02], dtype=np.float64)
    ann_vol = np.array([0.22, 0.28, 0.27, 0.30, 0.25, 0.18], dtype=np.float64)

    # Correlated market + idiosyncratic daily log-returns.
    market_factor = rng.normal(0.0, 1.0, size=(n_days - 1, 1))
    idio = rng.normal(0.0, 1.0, size=(n_days - 1, len(EXPECTED_TICKERS)))
    beta = np.array([0.55, 0.65, 0.65, 0.50, 0.50, 0.35])
    daily_shock = beta * market_factor + np.sqrt(1.0 - beta**2) * idio
    daily_log_ret = (ann_mu / 252.0) + (ann_vol / math.sqrt(252.0)) * daily_shock

    start_prices = np.array([8500.0, 4800.0, 5200.0, 3400.0, 4900.0, 9600.0])
    prices = np.vstack([start_prices, start_prices * np.exp(np.cumsum(daily_log_ret, axis=0))])

    trading_dates: list[str] = []
    cur = date(2025, 1, 2)
    while len(trading_dates) < n_days:
        if cur.weekday() < 5:
            trading_dates.append(cur.isoformat())
        cur += timedelta(days=1)

    with csv_path.open("w", encoding="utf-8", newline="") as handle:
        writer = csv.writer(handle)
        writer.writerow(["date", *EXPECTED_TICKERS])
        for d_str, row in zip(trading_dates, prices):
            writer.writerow([d_str, *(f"{float(v):.6f}" for v in row)])
    return csv_path


def _assert_pinned_payload_structure(payload: dict[str, Any], out_json: Path) -> None:
    """Assert schema validity, strict JSON round-trip, and pinned Case 4 chart/table contracts."""
    validate_case_payload(payload)
    assert payload["id"] == "case-4"
    assert payload["slug"] == "idx-markowitz-portfolio-risk"
    assert payload["number"] == "04"
    assert isinstance(payload["math_formulation"], list)
    assert len(payload["math_formulation"]) >= 3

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
    for key in ("max_sharpe_dd_pct", "min_variance_dd_pct", "equal_weight_dd_pct"):
        assert len(dd[key]) == len(dd["dates"])
        assert all(v <= 0.0 for v in dd[key])

    snippets = reloaded["sql_snippets"]
    assert isinstance(snippets, list) and len(snippets) >= 2
    assert any(
        "WITH " in s["sql"].upper() and "OVER (" in s["sql"].upper()
        for s in snippets
    )


def _assert_markowitz_and_frontier_invariants(payload: dict[str, Any]) -> None:
    """Assert weight simplex, Sharpe/variance optimality, and frontier monotonicity + Min-Var parity."""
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

    expected_ms_sharpe = (max_sharpe["ann_return_pct"] / 100.0 - RF_ANNUAL) / (
        max_sharpe["ann_vol_pct"] / 100.0
    )
    assert max_sharpe["sharpe_ratio"] == pytest.approx(expected_ms_sharpe, abs=0.01)

    frontier = payload["charts"]["efficient_frontier"]
    rets = frontier["frontier_ret_pct"]
    vols = frontier["frontier_vol_pct"]
    assert all(rets[i] <= rets[i + 1] + 1e-6 for i in range(len(rets) - 1))
    assert all(vols[i] <= vols[i + 1] + 1e-4 for i in range(len(vols) - 1))
    assert all(v > 0.0 and math.isfinite(v) for v in vols)
    assert vols[0] == pytest.approx(min_var["ann_vol_pct"], abs=0.01)
    assert rets[0] == pytest.approx(min_var["ann_return_pct"], abs=0.01)


@pytest.fixture(scope="module")
def offline_case4_artifacts(tmp_path_factory: pytest.TempPathFactory) -> tuple[Path, Path, dict[str, Any]]:
    """Build deterministic offline snapshot CSV and run Case 4 without network access."""
    work_dir = tmp_path_factory.mktemp("case4_offline")
    snapshot_csv = _write_deterministic_idx_csv(work_dir / "idx_prices_snapshot.csv")
    out_json = work_dir / "case4_offline.json"
    payload = run_case4(snapshot_csv, out_json, allow_network=False, seed=202604)
    return snapshot_csv, out_json, payload


def test_offline_snapshot_runs_schema_and_pinned_contract(
    offline_case4_artifacts: tuple[Path, Path, dict[str, Any]],
) -> None:
    _, out_json, payload = offline_case4_artifacts
    assert TICKERS == EXPECTED_TICKERS
    assert payload["data_source_mode"] == "cached_idx_snapshot"
    assert "Cached IDX Historical Snapshot" in payload["data_provenance"]
    _assert_pinned_payload_structure(payload, out_json)


def test_markowitz_weights_frontier_monotonicity_and_dominance_invariants(
    offline_case4_artifacts: tuple[Path, Path, dict[str, Any]],
) -> None:
    _, _, payload = offline_case4_artifacts
    _assert_markowitz_and_frontier_invariants(payload)


def test_monte_carlo_tail_risk_invariants(
    offline_case4_artifacts: tuple[Path, Path, dict[str, Any]],
) -> None:
    _, _, payload = offline_case4_artifacts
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
        assert row["cvar_95_1m_idr"] == pytest.approx(
            row["cvar_95_1m_pct"] / 100.0 * REFERENCE_CAPITAL_IDR,
            rel=0.01,
        )


def test_compute_efficient_frontier_raises_on_slsqp_failure(
    monkeypatch: pytest.MonkeyPatch,
) -> None:
    mu = np.array([0.05, 0.08, 0.12], dtype=np.float64)
    sigma = np.diag([0.04, 0.06, 0.09])
    w_mv = np.array([0.5, 0.3, 0.2], dtype=np.float64)

    def _always_fail(*args: Any, **kwargs: Any) -> OptimizeResult:
        return OptimizeResult(x=w_mv, success=False, status=8, message="forced SLSQP failure")

    monkeypatch.setattr("pipelines.case4_idx_markowitz.analyze.minimize", _always_fail)
    with pytest.raises(RuntimeError, match="SLSQP failed to converge"):
        _compute_efficient_frontier(mu, sigma, w_mv, n_points=5)


def test_fetch_ticker_series_mocked_json_parsing_and_error_handling(
    monkeypatch: pytest.MonkeyPatch,
) -> None:
    class _FakeResponse(io.BytesIO):
        def __enter__(self) -> "_FakeResponse":
            return self

        def __exit__(self, *args: Any) -> None:
            self.close()

    # 1. adjclose preferred, None/NaN/non-positive dropped, gmtoffset WIB shifts 17:00 UTC to next WIB date.
    payload_adj = {
        "chart": {
            "error": None,
            "result": [
                {
                    "meta": {"gmtoffset": 25200},
                    "timestamp": [1735664400, 1735783200, 1735869600, 1735956000],  # 2024-12-31 17:00 UTC -> 2025-01-01 WIB
                    "indicators": {
                        "quote": [{"close": [9000.0, 9100.0, 9200.0, 9300.0]}],
                        "adjclose": [{"adjclose": [8800.5, None, -10.0, 9150.25]}],
                    },
                }
            ],
        }
    }
    monkeypatch.setattr(
        "urllib.request.urlopen",
        lambda req, timeout=10: _FakeResponse(json.dumps(payload_adj).encode("utf-8")),
    )
    parsed_adj = _fetch_ticker_series("BBCA.JK")
    assert parsed_adj == {"2025-01-01": 8800.5, "2025-01-04": 9150.25}

    # 2. Falls back to quote[0].close when adjclose is missing or misaligned in length.
    payload_close_fallback = {
        "chart": {
            "error": None,
            "result": [
                {
                    "meta": {"gmtoffset": 25200},
                    "timestamp": [1735783200, 1735869600],
                    "indicators": {
                        "quote": [{"close": [3100.0, 3150.0]}],
                        "adjclose": [{"adjclose": [3000.0]}],  # misaligned length -> use close
                    },
                }
            ],
        }
    }
    monkeypatch.setattr(
        "urllib.request.urlopen",
        lambda req, timeout=10: _FakeResponse(json.dumps(payload_close_fallback).encode("utf-8")),
    )
    parsed_close = _fetch_ticker_series("BBRI.JK")
    assert parsed_close == {"2025-01-02": 3100.0, "2025-01-03": 3150.0}

    # 3. Raises ValueError when Yahoo returns chart.error.
    payload_err = {"chart": {"error": {"code": "Not Found"}, "result": None}}
    monkeypatch.setattr(
        "urllib.request.urlopen",
        lambda req, timeout=10: _FakeResponse(json.dumps(payload_err).encode("utf-8")),
    )
    with pytest.raises(ValueError, match="Yahoo Finance returned error"):
        _fetch_ticker_series("BAD.JK")


def test_network_failure_falls_back_to_snapshot_and_errors_without_fake_data(
    offline_case4_artifacts: tuple[Path, Path, dict[str, Any]],
    tmp_path: Path,
    monkeypatch: pytest.MonkeyPatch,
) -> None:
    snapshot_csv, _, offline_payload = offline_case4_artifacts

    for exc_factory in (
        lambda: urllib.error.URLError("simulated Yahoo Finance outage"),
        lambda: http.client.RemoteDisconnected("simulated incomplete HTTP response"),
    ):
        def _raise_err(*args: Any, _f=exc_factory, **kwargs: Any) -> Any:
            raise _f()

        monkeypatch.setattr("urllib.request.urlopen", _raise_err)

        # Fallback succeeds cleanly when cached snapshot exists.
        dates, tickers, prices, mode = load_idx_prices(snapshot_csv, allow_network=True)
        assert mode == "cached_idx_snapshot"
        assert tickers == EXPECTED_TICKERS
        assert len(dates) >= 250
        assert isinstance(prices, np.ndarray) and prices.shape == (len(dates), 6)

        fallback_json = tmp_path / "fallback_case4.json"
        fallback_payload = run_case4(snapshot_csv, fallback_json, allow_network=True, seed=202604)
        assert fallback_payload["data_source_mode"] == "cached_idx_snapshot"
        assert fallback_payload["tables"] == offline_payload["tables"]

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

    # Snapshot CSV roundtrip preserves full IEEE-754 float64 precision (>6 decimal places).
    precision_csv = tmp_path / "precision_roundtrip.csv"
    raw_prices = np.full((30, len(EXPECTED_TICKERS)), 1000.0, dtype=np.float64)
    raw_prices[0] = np.array(
        [
            7876.7919921875,
            4204.8359375,
            4522.0615234375,
            2972.5009765625,
            4343.86962890625,
            9809.1201171875,
        ],
        dtype=np.float64,
    )
    raw_dates = [(date(2025, 1, 1) + timedelta(days=idx)).isoformat() for idx in range(30)]
    _write_snapshot_csv(precision_csv, raw_dates, raw_prices)
    _, _, loaded_prices = _read_snapshot_csv(precision_csv)
    assert np.array_equal(loaded_prices, raw_prices)


def _assert_nested_approx(actual: Any, expected: Any, rel: float = 1e-6) -> None:
    """Compare nested dicts/lists using exact key/string checks and pytest.approx for floats."""
    if isinstance(expected, dict):
        assert isinstance(actual, dict)
        assert set(actual.keys()) == set(expected.keys())
        for key in expected:
            _assert_nested_approx(actual[key], expected[key], rel=rel)
        return
    if isinstance(expected, list):
        assert isinstance(actual, list)
        assert len(actual) == len(expected)
        for act_item, exp_item in zip(actual, expected):
            _assert_nested_approx(act_item, exp_item, rel=rel)
        return
    if isinstance(expected, (bool, str)) or expected is None:
        assert actual == expected
        return
    assert actual == pytest.approx(expected, rel=rel, abs=1e-9)


def test_live_yahoo_idx_integration_and_cache_parity(tmp_path: Path) -> None:
    """Cleanly scoped live Yahoo Finance IDX probe verifying real market ingestion and cache parity."""
    snapshot_csv = tmp_path / "live_idx_snapshot.csv"
    live_json = tmp_path / "live_case4.json"
    offline_json = tmp_path / "offline_case4.json"

    try:
        live_payload = run_case4(snapshot_csv, live_json, allow_network=True, seed=202604)
    except FileNotFoundError:
        pytest.skip("Yahoo Finance network unavailable in offline test environment")

    assert live_payload["data_source_mode"] == "live_yahoo_idx"
    assert live_payload["data_provenance"] == "Real IDX Market Data (Yahoo Finance)"
    _assert_pinned_payload_structure(live_payload, live_json)
    _assert_markowitz_and_frontier_invariants(live_payload)

    with snapshot_csv.open("r", encoding="utf-8", newline="") as handle:
        reader = csv.DictReader(handle)
        assert reader.fieldnames == ["date", *EXPECTED_TICKERS]
        rows = list(reader)
    assert len(rows) >= 250

    offline_payload = run_case4(snapshot_csv, offline_json, allow_network=False, seed=202604)
    assert offline_payload["data_source_mode"] == "cached_idx_snapshot"
    assert "Cached IDX Historical Snapshot" in offline_payload["data_provenance"]
    _assert_nested_approx(
        offline_payload["tables"]["portfolio_comparison"],
        live_payload["tables"]["portfolio_comparison"],
        rel=1e-6,
    )
    _assert_nested_approx(
        offline_payload["tables"]["asset_stats"],
        live_payload["tables"]["asset_stats"],
        rel=1e-6,
    )
    _assert_nested_approx(
        offline_payload["charts"]["efficient_frontier"],
        live_payload["charts"]["efficient_frontier"],
        rel=1e-6,
    )
    _assert_nested_approx(
        offline_payload["dashboard"],
        live_payload["dashboard"],
        rel=1e-6,
    )


def test_case4_dashboard_yearly_metrics_and_monthly_nav_reconciliation(
    offline_case4_artifacts: tuple[Path, Path, dict[str, Any]],
) -> None:
    _, _, payload = offline_case4_artifacts
    dash = payload["dashboard"]
    assert {
        "total_records",
        "years",
        "capital_presets_idr",
        "yearly_strategy_metrics",
        "yearly_ticker_metrics",
        "monthly_nav_series",
    }.issubset(dash.keys())

    assert dash["total_records"] == {
        "trading_days": payload["metadata"]["trading_days"],
        "tickers": len(EXPECTED_TICKERS),
        "mc_paths": payload["metadata"]["mc_simulations"],
    }
    assert dash["capital_presets_idr"] == [100_000_000, 500_000_000, 1_000_000_000, 5_000_000_000]
    assert dash["years"][0] == "all"
    assert len(dash["years"]) >= 2

    # Check yearly_strategy_metrics covers every listed year & strategy and "all" matches portfolio_comparison.
    strat_metrics = dash["yearly_strategy_metrics"]
    assert set(strat_metrics.keys()) == set(dash["years"])
    for yr in dash["years"]:
        yr_map = strat_metrics[yr]
        assert set(yr_map.keys()) == {"min_variance", "max_sharpe", "equal_weight"}
        for s_key, metrics in yr_map.items():
            assert {
                "trading_days",
                "cum_return_pct",
                "ann_return_pct",
                "ann_vol_pct",
                "max_drawdown_pct",
                "sharpe_ratio",
            }.issubset(metrics.keys())
            if yr != "all":
                assert metrics["trading_days"] >= 60
            assert metrics["ann_vol_pct"] > 0.0
            assert metrics["max_drawdown_pct"] >= 0.0

    comp_map = {
        "Min-Variance": "min_variance",
        "Max-Sharpe": "max_sharpe",
        "Equal-Weight": "equal_weight",
    }
    for row in payload["tables"]["portfolio_comparison"]:
        m_all = strat_metrics["all"][comp_map[row["strategy"]]]
        assert m_all["trading_days"] == payload["metadata"]["trading_days"]
        assert m_all["ann_return_pct"] == pytest.approx(row["ann_return_pct"], abs=0.01)
        assert m_all["ann_vol_pct"] == pytest.approx(row["ann_vol_pct"], abs=0.01)
        assert m_all["sharpe_ratio"] == pytest.approx(row["sharpe_ratio"], abs=0.002)
        assert m_all["max_drawdown_pct"] == pytest.approx(row["max_drawdown_pct"], abs=0.01)

    # Check yearly_ticker_metrics covers all years & tickers and "all" reconciles with asset_stats.
    ticker_metrics = dash["yearly_ticker_metrics"]
    assert set(ticker_metrics.keys()) == set(dash["years"])
    asset_stats_by_ticker = {r["ticker"]: r for r in payload["tables"]["asset_stats"]}
    for yr in dash["years"]:
        rows = ticker_metrics[yr]
        assert [r["ticker"] for r in rows] == EXPECTED_TICKERS
        for r in rows:
            assert {
                "ticker",
                "cum_return_pct",
                "ann_return_pct",
                "ann_vol_pct",
                "max_drawdown_pct",
                "weight_min_var_pct",
                "weight_max_sharpe_pct",
                "weight_equal_pct",
            }.issubset(r.keys())
            assert r["ann_vol_pct"] > 0.0
            assert r["max_drawdown_pct"] >= 0.0
    for r in ticker_metrics["all"]:
        ref = asset_stats_by_ticker[r["ticker"]]
        assert r["ann_return_pct"] == pytest.approx(ref["ann_return_pct"], abs=0.01)
        assert r["ann_vol_pct"] == pytest.approx(ref["ann_vol_pct"], abs=0.01)
        assert r["max_drawdown_pct"] == pytest.approx(ref["max_dd_pct"], abs=0.01)
        assert r["weight_min_var_pct"] == pytest.approx(ref["w_min_var_pct"], abs=1e-4)
        assert r["weight_max_sharpe_pct"] == pytest.approx(ref["w_max_sharpe_pct"], abs=1e-4)

    # Check monthly_nav_series ordering and full-window cumulative return reconciliation.
    nav_series = dash["monthly_nav_series"]
    assert len(nav_series) >= 12
    months = [r["month"] for r in nav_series]
    assert months == sorted(months)
    for row in nav_series:
        assert {
            "month",
            "year",
            "min_variance_nav",
            "max_sharpe_nav",
            "equal_weight_nav",
            "min_variance_ret_pct",
            "max_sharpe_ret_pct",
            "equal_weight_ret_pct",
        }.issubset(row.keys())
        assert row["year"] == row["month"][:4]
        assert row["min_variance_nav"] > 0.0
        assert row["max_sharpe_nav"] > 0.0
        assert row["equal_weight_nav"] > 0.0

    last_nav = nav_series[-1]
    for s_key in ("min_variance", "max_sharpe", "equal_weight"):
        expected_final_nav = 100.0 * (1.0 + strat_metrics["all"][s_key]["cum_return_pct"] / 100.0)
        assert last_nav[f"{s_key}_nav"] == pytest.approx(expected_final_nav, abs=0.05)

    # Check correlation_matrix: 6x6 symmetric Pearson correlation of daily log returns, diag=1.0, in [-1, 1].
    corr = dash["correlation_matrix"]
    assert set(corr.keys()) == {"tickers", "matrix"}
    assert corr["tickers"] == EXPECTED_TICKERS
    matrix = corr["matrix"]
    assert len(matrix) == len(EXPECTED_TICKERS)
    for i, row in enumerate(matrix):
        assert len(row) == len(EXPECTED_TICKERS)
        assert row[i] == 1.0
        for j, val in enumerate(row):
            assert isinstance(val, (int, float)) and not isinstance(val, bool)
            assert math.isfinite(val)
            assert -1.0 <= val <= 1.0
            assert matrix[i][j] == matrix[j][i]
