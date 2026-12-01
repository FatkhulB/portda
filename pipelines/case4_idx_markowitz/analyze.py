"""Analytical pipeline for Case Study 4: IDX Portfolio Risk & Markowitz Efficient Frontier."""

from __future__ import annotations

import math
import sqlite3
from contextlib import closing
from datetime import datetime, timezone
from pathlib import Path
from typing import Any

import numpy as np
from scipy.optimize import minimize

from pipelines.case4_idx_markowitz.fetch_idx import TICKERS, load_idx_prices
from pipelines.common.schema import write_strict_json

RF_ANNUAL = 0.06
TRADING_DAYS_PER_YEAR = 252
HORIZON_DAYS = 21
REFERENCE_CAPITAL_IDR = 100_000_000.0
N_MC_SIMULATIONS = 10_000
FRONTIER_POINTS = 25
EWMA_LAMBDA = 0.94
PLOT_TARGET_POINTS = 60
MIN_YEAR_TRADING_DAYS = 60
CAPITAL_PRESETS_IDR: tuple[int, ...] = (100_000_000, 500_000_000, 1_000_000_000, 5_000_000_000)

SQL_QUERIES: tuple[tuple[str, str], ...] = (
    (
        "Rolling 21-Trading-Day Return & 3-Year Total Return Screen (CTE + LAG Window)",
        """WITH lagged AS (
    SELECT
        trade_date,
        ticker,
        adj_close,
        FIRST_VALUE(adj_close) OVER (
            PARTITION BY ticker
            ORDER BY trade_date
        ) AS start_price,
        LAG(adj_close, 21) OVER (
            PARTITION BY ticker
            ORDER BY trade_date
        ) AS price_21d_ago,
        ROW_NUMBER() OVER (
            PARTITION BY ticker
            ORDER BY trade_date DESC
        ) AS recency_rank
    FROM idx_prices
)
SELECT
    ticker,
    trade_date AS latest_date,
    ROUND(adj_close, 2) AS latest_adj_close_idr,
    ROUND(100.0 * (adj_close / price_21d_ago - 1.0), 2) AS trailing_21d_return_pct,
    ROUND(100.0 * (adj_close / start_price - 1.0), 2) AS full_window_return_pct
FROM lagged
WHERE recency_rank = 1 AND price_21d_ago IS NOT NULL
ORDER BY ticker;""",
    ),
    (
        "Running Historical Peak & Max Drawdown Audit (CTE + Unbounded Window Frame)",
        """WITH running_peaks AS (
    SELECT
        trade_date,
        ticker,
        adj_close,
        MAX(adj_close) OVER (
            PARTITION BY ticker
            ORDER BY trade_date
            ROWS BETWEEN UNBOUNDED PRECEDING AND CURRENT ROW
        ) AS running_peak
    FROM idx_prices
),
drawdowns AS (
    SELECT
        trade_date,
        ticker,
        100.0 * (adj_close / running_peak - 1.0) AS drawdown_pct
    FROM running_peaks
)
SELECT
    ticker,
    ROUND(ABS(MIN(drawdown_pct)), 2) AS max_drawdown_pct,
    MIN(CASE WHEN drawdown_pct < 0 THEN trade_date END) AS first_underwater_date,
    COUNT(*) AS trading_days
FROM drawdowns
GROUP BY ticker
ORDER BY max_drawdown_pct DESC;""",
    ),
    (
        "20-Day & 60-Day Moving Average Trend Regime (CTE + Rolling Window Frame)",
        """WITH ma_regime AS (
    SELECT
        trade_date,
        ticker,
        adj_close,
        AVG(adj_close) OVER (
            PARTITION BY ticker
            ORDER BY trade_date
            ROWS BETWEEN 19 PRECEDING AND CURRENT ROW
        ) AS sma_20,
        AVG(adj_close) OVER (
            PARTITION BY ticker
            ORDER BY trade_date
            ROWS BETWEEN 59 PRECEDING AND CURRENT ROW
        ) AS sma_60,
        ROW_NUMBER() OVER (
            PARTITION BY ticker
            ORDER BY trade_date DESC
        ) AS recency_rank
    FROM idx_prices
)
SELECT
    ticker,
    trade_date AS latest_date,
    ROUND(adj_close, 2) AS adj_close_idr,
    ROUND(sma_20, 2) AS sma_20_idr,
    ROUND(sma_60, 2) AS sma_60_idr,
    CASE WHEN sma_20 >= sma_60 THEN 'BULLISH_CROSS' ELSE 'DEFENSIVE_BELOW_MA60' END AS trend_regime
FROM ma_regime
WHERE recency_rank = 1
ORDER BY ticker;""",
    ),
)


def _format_idr_compact(amount: float) -> str:
    """Format Indonesian Rupiah quantities cleanly for KPI and narrative text."""
    sign = "-" if amount < 0 else ""
    abs_val = abs(amount)
    if abs_val >= 1_000_000_000.0:
        return f"{sign}Rp {abs_val / 1_000_000_000.0:.2f}B"
    if abs_val >= 1_000_000.0:
        return f"{sign}Rp {abs_val / 1_000_000.0:.2f}M"
    return f"{sign}Rp {round(abs_val):,}"


def _execute_sqlite_audits(
    dates: list[str],
    tickers: list[str],
    prices_matrix: np.ndarray,
) -> list[dict[str, str]]:
    """Load IDX prices into in-memory SQLite, execute window-function queries, and emit snippets."""
    rows: list[tuple[str, str, float]] = []
    for date_str, price_row in zip(dates, prices_matrix):
        for ticker, price in zip(tickers, price_row):
            rows.append((date_str, ticker, float(price)))

    with closing(sqlite3.connect(":memory:")) as conn:
        conn.execute(
            """
            CREATE TABLE idx_prices (
                trade_date TEXT NOT NULL,
                ticker TEXT NOT NULL,
                adj_close REAL NOT NULL,
                PRIMARY KEY (trade_date, ticker)
            )
            """
        )
        conn.executemany(
            "INSERT INTO idx_prices (trade_date, ticker, adj_close) VALUES (?, ?, ?)",
            rows,
        )
        snippets: list[dict[str, str]] = []
        for title, sql in SQL_QUERIES:
            fetched = conn.execute(sql).fetchall()
            if not fetched:
                raise ValueError(f"SQLite window query returned zero rows: {title}")
            snippets.append({"title": title, "sql": sql})
    return snippets


def _normalize_weights(weights: np.ndarray) -> np.ndarray:
    """Project portfolio weights onto the non-negative simplex."""
    clipped = np.maximum(np.asarray(weights, dtype=np.float64), 0.0)
    total = float(np.sum(clipped))
    if total <= 0.0 or not math.isfinite(total):
        raise ValueError("Portfolio weights sum to non-positive or non-finite value")
    return clipped / total


def _weights_to_pct_list(weights: np.ndarray) -> list[float]:
    """Convert unit-sum weights to 4-decimal percentages summing cleanly to 100.0."""
    normed = _normalize_weights(weights)
    rounded = [round(float(val * 100.0), 4) for val in normed]
    residual = round(100.0 - sum(rounded), 4)
    if residual != 0.0:
        anchor_idx = int(np.argmax(normed))
        rounded[anchor_idx] = round(rounded[anchor_idx] + residual, 4)
    return rounded


def _portfolio_stats(
    weights: np.ndarray,
    mu: np.ndarray,
    sigma: np.ndarray,
    rf: float = RF_ANNUAL,
) -> tuple[float, float, float]:
    """Compute annualized return, volatility, and Sharpe ratio in decimal units."""
    ann_ret = float(weights @ mu)
    ann_var = max(float(weights @ sigma @ weights), 1e-16)
    ann_vol = math.sqrt(ann_var)
    sharpe = (ann_ret - rf) / ann_vol
    return ann_ret, ann_vol, sharpe


def _solve_min_variance(sigma: np.ndarray) -> np.ndarray:
    """Solve long-only minimum-variance portfolio via multi-start SLSQP."""
    n_assets = sigma.shape[0]
    bounds = [(0.0, 1.0)] * n_assets
    eq_sum = {"type": "eq", "fun": lambda w: float(np.sum(w) - 1.0)}

    inv_vol = 1.0 / np.maximum(np.sqrt(np.diag(sigma)), 1e-8)
    starts = [
        np.full(n_assets, 1.0 / n_assets),
        inv_vol / np.sum(inv_vol),
    ]

    best_weights: np.ndarray | None = None
    best_var = math.inf
    for x0 in starts:
        res = minimize(
            lambda w: float(w @ sigma @ w),
            x0,
            method="SLSQP",
            bounds=bounds,
            constraints=[eq_sum],
            options={"ftol": 1e-12, "maxiter": 500},
        )
        if res.success:
            candidate = _normalize_weights(res.x)
            var_val = float(candidate @ sigma @ candidate)
            if var_val < best_var:
                best_var = var_val
                best_weights = candidate

    if best_weights is None:
        raise RuntimeError("SLSQP failed to converge for Min-Variance portfolio")
    return best_weights


def _solve_max_sharpe(
    mu: np.ndarray,
    sigma: np.ndarray,
    w_min_var: np.ndarray,
    rf: float = RF_ANNUAL,
) -> np.ndarray:
    """Solve long-only maximum-Sharpe portfolio via multi-start SLSQP."""
    n_assets = sigma.shape[0]
    bounds = [(0.0, 1.0)] * n_assets
    eq_sum = {"type": "eq", "fun": lambda w: float(np.sum(w) - 1.0)}

    def neg_sharpe(w: np.ndarray) -> float:
        vol = math.sqrt(max(float(w @ sigma @ w), 1e-16))
        return -((float(w @ mu) - rf) / vol)

    starts = [np.full(n_assets, 1.0 / n_assets), w_min_var] + [
        np.eye(n_assets)[idx] for idx in range(n_assets)
    ]

    best_weights: np.ndarray | None = None
    best_sharpe = -math.inf
    for x0 in starts:
        res = minimize(
            neg_sharpe,
            x0,
            method="SLSQP",
            bounds=bounds,
            constraints=[eq_sum],
            options={"ftol": 1e-12, "maxiter": 500},
        )
        if res.success:
            candidate = _normalize_weights(res.x)
            _, _, sharpe = _portfolio_stats(candidate, mu, sigma, rf)
            if sharpe > best_sharpe:
                best_sharpe = sharpe
                best_weights = candidate

    if best_weights is None:
        raise RuntimeError("SLSQP failed to converge for Max-Sharpe portfolio")
    return best_weights


def _compute_efficient_frontier(
    mu: np.ndarray,
    sigma: np.ndarray,
    w_min_var: np.ndarray,
    n_points: int = FRONTIER_POINTS,
) -> tuple[list[float], list[float]]:
    """Trace 25 long-only efficient frontier portfolios via SLSQP target-return sweeps."""
    n_assets = sigma.shape[0]
    bounds = [(0.0, 1.0)] * n_assets
    eq_sum = {"type": "eq", "fun": lambda w: float(np.sum(w) - 1.0)}

    ret_min_var = float(w_min_var @ mu)
    max_mu = float(np.max(mu))
    ret_max = 0.98 * max_mu if max_mu > 0.0 else 1.02 * max_mu
    if ret_max < ret_min_var:
        ret_max = max_mu

    targets = np.linspace(ret_min_var, ret_max, n_points)
    max_asset_idx = int(np.argmax(mu))
    w_prev = w_min_var.copy()

    frontier_vol_pct: list[float] = []
    frontier_ret_pct: list[float] = []

    for target_ret in targets:
        eq_ret = {"type": "eq", "fun": lambda w, t=float(target_ret): float(w @ mu) - t}

        # Build a feasible convex-combination fallback seed in case warm start is near boundary.
        denom = max_mu - ret_min_var
        alpha = float(np.clip((target_ret - ret_min_var) / denom, 0.0, 1.0)) if denom > 1e-12 else 0.0
        unit_max = np.eye(n_assets)[max_asset_idx]
        x0_blend = (1.0 - alpha) * w_min_var + alpha * unit_max

        solved: np.ndarray | None = None
        for x0 in (w_prev, x0_blend):
            res = minimize(
                lambda w: float(w @ sigma @ w),
                x0,
                method="SLSQP",
                bounds=bounds,
                constraints=[eq_sum, eq_ret],
                options={"ftol": 1e-12, "maxiter": 600},
            )
            if res.success:
                solved = _normalize_weights(res.x)
                break

        if solved is None:
            raise RuntimeError(
                f"SLSQP failed to converge on efficient frontier target return {target_ret:.6f}"
            )

        w_prev = solved
        ann_ret, ann_vol, _ = _portfolio_stats(solved, mu, sigma)
        frontier_vol_pct.append(round(ann_vol * 100.0, 4))
        frontier_ret_pct.append(round(ann_ret * 100.0, 4))

    return frontier_vol_pct, frontier_ret_pct


def _simulate_monte_carlo_tail_risk(
    mu: np.ndarray,
    sigma: np.ndarray,
    portfolios: dict[str, np.ndarray],
    seed: int,
) -> dict[str, dict[str, float]]:
    """Simulate 10,000 Cholesky-correlated 21-day portfolio returns for 95%/99% VaR & CVaR."""
    n_assets = len(mu)
    horizon_scale = HORIZON_DAYS / TRADING_DAYS_PER_YEAR
    mu_21 = horizon_scale * mu
    sigma_21 = horizon_scale * sigma + 1e-10 * np.eye(n_assets)
    chol_21 = np.linalg.cholesky(sigma_21)

    rng = np.random.default_rng(seed)
    z_draws = rng.standard_normal((N_MC_SIMULATIONS, n_assets))
    log_returns_21 = mu_21 + z_draws @ chol_21.T
    simple_returns_21 = np.expm1(log_returns_21)

    tail_metrics: dict[str, dict[str, float]] = {}
    for strategy_name, weights in portfolios.items():
        portfolio_ret_21 = simple_returns_21 @ weights
        losses = -portfolio_ret_21

        var_95 = float(np.quantile(losses, 0.95))
        cvar_95 = float(np.mean(losses[losses >= var_95]))
        var_99 = float(np.quantile(losses, 0.99))
        cvar_99 = float(np.mean(losses[losses >= var_99]))

        tail_metrics[strategy_name] = {
            "var_95_1m_pct": round(var_95 * 100.0, 2),
            "cvar_95_1m_pct": round(cvar_95 * 100.0, 2),
            "var_99_1m_pct": round(var_99 * 100.0, 2),
            "cvar_99_1m_pct": round(cvar_99 * 100.0, 2),
            "var_95_1m_idr": round(var_95 * REFERENCE_CAPITAL_IDR, 0),
            "cvar_95_1m_idr": round(cvar_95 * REFERENCE_CAPITAL_IDR, 0),
            "var_99_1m_idr": round(var_99 * REFERENCE_CAPITAL_IDR, 0),
            "cvar_99_1m_idr": round(cvar_99 * REFERENCE_CAPITAL_IDR, 0),
        }
    return tail_metrics


def _compute_ewma_and_drawdown(
    simple_returns: np.ndarray,
    weights: np.ndarray,
) -> tuple[np.ndarray, np.ndarray, float]:
    """Compute RiskMetrics EWMA (lambda=0.94) annualized vol (%) and underwater drawdown (%)."""
    port_ret = simple_returns @ weights
    n_obs = len(port_ret)
    init_window = min(HORIZON_DAYS, n_obs)
    var_prev = max(float(np.var(port_ret[:init_window], ddof=1)), 1e-10)

    ewma_vars = np.empty(n_obs, dtype=np.float64)
    for idx in range(n_obs):
        var_prev = EWMA_LAMBDA * var_prev + (1.0 - EWMA_LAMBDA) * float(port_ret[idx] ** 2)
        ewma_vars[idx] = max(var_prev, 1e-10)

    ewma_vol_pct = 100.0 * np.sqrt(TRADING_DAYS_PER_YEAR * ewma_vars)

    wealth = np.cumprod(1.0 + port_ret)
    running_peak = np.maximum.accumulate(np.concatenate(([1.0], wealth)))[1:]
    drawdown_pct = 100.0 * (wealth / running_peak - 1.0)
    drawdown_pct = np.minimum(drawdown_pct, 0.0)
    max_drawdown_pct = abs(float(np.min(drawdown_pct)))
    return ewma_vol_pct, drawdown_pct, max_drawdown_pct


def _downsample_indices(length: int, target_points: int = PLOT_TARGET_POINTS) -> np.ndarray:
    """Select evenly spaced indices including both start and end timestamps."""
    count = min(target_points, length)
    return np.unique(np.round(np.linspace(0, length - 1, count)).astype(int))


def _build_dashboard(
    dates: list[str],
    tickers: list[str],
    log_returns: np.ndarray,
    simple_returns: np.ndarray,
    return_dates: list[str],
    w_min_var: np.ndarray,
    w_max_sharpe: np.ndarray,
    w_equal: np.ndarray,
    w_min_var_pct: list[float],
    w_max_sharpe_pct: list[float],
    w_equal_pct: list[float],
) -> dict[str, Any]:
    """Compute period-sliced strategy/ticker risk metrics and monthly NAV series from real returns."""
    year_day_counts: dict[str, int] = {}
    for date_str in dates:
        yr = date_str[:4]
        year_day_counts[yr] = year_day_counts.get(yr, 0) + 1

    valid_years = sorted(yr for yr, cnt in year_day_counts.items() if cnt >= MIN_YEAR_TRADING_DAYS)
    years = ["all", *valid_years]

    strategy_weights: dict[str, np.ndarray] = {
        "min_variance": w_min_var,
        "max_sharpe": w_max_sharpe,
        "equal_weight": w_equal,
    }

    yearly_strategy_metrics: dict[str, dict[str, dict[str, Any]]] = {}
    yearly_ticker_metrics: dict[str, list[dict[str, Any]]] = {}

    for yr in years:
        if yr == "all":
            mask = np.ones(len(return_dates), dtype=bool)
            td_count = len(dates)
        else:
            mask = np.array([d[:4] == yr for d in return_dates], dtype=bool)
            td_count = year_day_counts[yr]

        lr_sub = log_returns[mask]
        sr_sub = simple_returns[mask]
        mu_sub = float(TRADING_DAYS_PER_YEAR) * np.mean(lr_sub, axis=0)
        sigma_sub = float(TRADING_DAYS_PER_YEAR) * np.cov(lr_sub, rowvar=False, ddof=1)
        sigma_sub = 0.5 * (sigma_sub + sigma_sub.T)

        strat_block: dict[str, dict[str, Any]] = {}
        for strat_key, weights in strategy_weights.items():
            ann_ret, ann_vol, sharpe = _portfolio_stats(weights, mu_sub, sigma_sub, rf=RF_ANNUAL)
            port_ret = sr_sub @ weights
            wealth = np.cumprod(1.0 + port_ret)
            cum_ret_pct = 100.0 * (float(wealth[-1]) - 1.0)
            running_peak = np.maximum.accumulate(np.concatenate(([1.0], wealth)))[1:]
            dd_series = np.minimum(100.0 * (wealth / running_peak - 1.0), 0.0)
            max_dd_pct = abs(float(np.min(dd_series)))

            strat_block[strat_key] = {
                "trading_days": int(td_count),
                "cum_return_pct": round(cum_ret_pct, 2),
                "ann_return_pct": round(ann_ret * 100.0, 2),
                "ann_vol_pct": round(ann_vol * 100.0, 2),
                "max_drawdown_pct": round(max_dd_pct, 2),
                "sharpe_ratio": round(sharpe, 3),
            }
        yearly_strategy_metrics[yr] = strat_block

        ticker_rows: list[dict[str, Any]] = []
        for idx, ticker in enumerate(tickers):
            t_ann_ret = float(mu_sub[idx])
            t_ann_vol = math.sqrt(max(float(sigma_sub[idx, idx]), 1e-16))
            t_wealth = np.cumprod(1.0 + sr_sub[:, idx])
            t_cum_ret_pct = 100.0 * (float(t_wealth[-1]) - 1.0)
            t_peak = np.maximum.accumulate(np.concatenate(([1.0], t_wealth)))[1:]
            t_dd = np.minimum(100.0 * (t_wealth / t_peak - 1.0), 0.0)
            t_max_dd_pct = abs(float(np.min(t_dd)))

            ticker_rows.append(
                {
                    "ticker": ticker,
                    "cum_return_pct": round(t_cum_ret_pct, 2),
                    "ann_return_pct": round(t_ann_ret * 100.0, 2),
                    "ann_vol_pct": round(t_ann_vol * 100.0, 2),
                    "max_drawdown_pct": round(t_max_dd_pct, 2),
                    "weight_min_var_pct": w_min_var_pct[idx],
                    "weight_max_sharpe_pct": w_max_sharpe_pct[idx],
                    "weight_equal_pct": w_equal_pct[idx],
                }
            )
        yearly_ticker_metrics[yr] = ticker_rows

    # Compounded month-end NAV series (base NAV = 100.0 at dates[0]).
    daily_nav: dict[str, np.ndarray] = {
        strat_key: np.concatenate(([100.0], 100.0 * np.cumprod(1.0 + simple_returns @ weights)))
        for strat_key, weights in strategy_weights.items()
    }
    month_last_idx: dict[str, int] = {}
    for idx, date_str in enumerate(dates):
        month_last_idx[date_str[:7]] = idx

    monthly_nav_series: list[dict[str, Any]] = []
    prev_nav: dict[str, float] = {k: 100.0 for k in strategy_weights}
    for month_str in sorted(month_last_idx.keys()):
        end_idx = month_last_idx[month_str]
        mv_nav = float(daily_nav["min_variance"][end_idx])
        ms_nav = float(daily_nav["max_sharpe"][end_idx])
        eq_nav = float(daily_nav["equal_weight"][end_idx])

        mv_ret = 100.0 * (mv_nav / prev_nav["min_variance"] - 1.0)
        ms_ret = 100.0 * (ms_nav / prev_nav["max_sharpe"] - 1.0)
        eq_ret = 100.0 * (eq_nav / prev_nav["equal_weight"] - 1.0)

        prev_nav["min_variance"] = mv_nav
        prev_nav["max_sharpe"] = ms_nav
        prev_nav["equal_weight"] = eq_nav

        monthly_nav_series.append(
            {
                "month": month_str,
                "year": month_str[:4],
                "min_variance_nav": round(mv_nav, 2),
                "max_sharpe_nav": round(ms_nav, 2),
                "equal_weight_nav": round(eq_nav, 2),
                "min_variance_ret_pct": round(mv_ret, 2),
                "max_sharpe_ret_pct": round(ms_ret, 2),
                "equal_weight_ret_pct": round(eq_ret, 2),
            }
        )

    # Pearson correlation matrix of daily log returns across the full snapshot window.
    raw_corr = np.corrcoef(log_returns, rowvar=False)
    sym_corr = np.clip(0.5 * (raw_corr + raw_corr.T), -1.0, 1.0)
    np.fill_diagonal(sym_corr, 1.0)
    n_tickers = len(tickers)
    corr_matrix = [
        [
            1.0 if i == j else round(float(sym_corr[i, j]), 4)
            for j in range(n_tickers)
        ]
        for i in range(n_tickers)
    ]

    return {
        "total_records": {
            "trading_days": len(dates),
            "tickers": n_tickers,
            "mc_paths": N_MC_SIMULATIONS,
        },
        "years": years,
        "capital_presets_idr": list(CAPITAL_PRESETS_IDR),
        "yearly_strategy_metrics": yearly_strategy_metrics,
        "yearly_ticker_metrics": yearly_ticker_metrics,
        "monthly_nav_series": monthly_nav_series,
        "correlation_matrix": {
            "tickers": list(tickers),
            "matrix": corr_matrix,
        },
    }


def run_case4(
    snapshot_csv: Path,
    out_json: Path,
    allow_network: bool = True,
    seed: int = 202604,
) -> dict[str, Any]:
    """Execute full IDX Markowitz frontier, Monte Carlo VaR/CVaR, and EWMA risk pipeline."""
    dates, tickers, prices_matrix, source_mode = load_idx_prices(
        snapshot_csv=snapshot_csv,
        allow_network=allow_network,
    )

    provenance = (
        "Real IDX Market Data (Yahoo Finance)"
        if source_mode == "live_yahoo_idx"
        else "Cached IDX Historical Snapshot"
    )

    sql_snippets = _execute_sqlite_audits(dates, tickers, prices_matrix)

    log_returns = np.diff(np.log(prices_matrix), axis=0)
    simple_returns = prices_matrix[1:] / prices_matrix[:-1] - 1.0
    return_dates = dates[1:]
    n_assets = len(tickers)

    mu = float(TRADING_DAYS_PER_YEAR) * np.mean(log_returns, axis=0)
    sigma = float(TRADING_DAYS_PER_YEAR) * np.cov(log_returns, rowvar=False, ddof=1)
    sigma = 0.5 * (sigma + sigma.T)

    w_min_var = _solve_min_variance(sigma)
    w_max_sharpe = _solve_max_sharpe(mu, sigma, w_min_var, rf=RF_ANNUAL)
    w_equal = np.full(n_assets, 1.0 / n_assets, dtype=np.float64)

    strategies: dict[str, np.ndarray] = {
        "Min-Variance": w_min_var,
        "Max-Sharpe": w_max_sharpe,
        "Equal-Weight": w_equal,
    }

    frontier_vol_pct, frontier_ret_pct = _compute_efficient_frontier(
        mu=mu,
        sigma=sigma,
        w_min_var=w_min_var,
        n_points=FRONTIER_POINTS,
    )

    tail_risk = _simulate_monte_carlo_tail_risk(
        mu=mu,
        sigma=sigma,
        portfolios=strategies,
        seed=seed,
    )

    ewma_series: dict[str, np.ndarray] = {}
    dd_series: dict[str, np.ndarray] = {}
    max_dd_map: dict[str, float] = {}
    for strategy_name, weights in strategies.items():
        ewma_vol, dd_pct, max_dd = _compute_ewma_and_drawdown(simple_returns, weights)
        ewma_series[strategy_name] = ewma_vol
        dd_series[strategy_name] = dd_pct
        max_dd_map[strategy_name] = max_dd

    sample_idx = _downsample_indices(len(return_dates), PLOT_TARGET_POINTS)
    sampled_dates = [return_dates[idx] for idx in sample_idx]

    w_min_var_pct = _weights_to_pct_list(w_min_var)
    w_max_sharpe_pct = _weights_to_pct_list(w_max_sharpe)
    w_equal_pct = _weights_to_pct_list(w_equal)

    portfolio_comparison: list[dict[str, Any]] = []
    frontier_portfolios: dict[str, dict[str, float]] = {}
    key_map = {
        "Min-Variance": "min_variance",
        "Max-Sharpe": "max_sharpe",
        "Equal-Weight": "equal_weight",
    }

    for strategy_name, weights in strategies.items():
        ann_ret, ann_vol, sharpe = _portfolio_stats(weights, mu, sigma, rf=RF_ANNUAL)
        tail = tail_risk[strategy_name]
        row = {
            "strategy": strategy_name,
            "ann_return_pct": round(ann_ret * 100.0, 2),
            "ann_vol_pct": round(ann_vol * 100.0, 2),
            "sharpe_ratio": round(sharpe, 3),
            "var_95_1m_pct": tail["var_95_1m_pct"],
            "cvar_95_1m_pct": tail["cvar_95_1m_pct"],
            "var_99_1m_pct": tail["var_99_1m_pct"],
            "cvar_99_1m_pct": tail["cvar_99_1m_pct"],
            "var_95_1m_idr": tail["var_95_1m_idr"],
            "cvar_95_1m_idr": tail["cvar_95_1m_idr"],
            "var_99_1m_idr": tail["var_99_1m_idr"],
            "cvar_99_1m_idr": tail["cvar_99_1m_idr"],
            "max_drawdown_pct": round(max_dd_map[strategy_name], 2),
        }
        portfolio_comparison.append(row)
        frontier_portfolios[key_map[strategy_name]] = {
            "vol_pct": round(ann_vol * 100.0, 2),
            "ret_pct": round(ann_ret * 100.0, 2),
            "sharpe": round(sharpe, 3),
        }

    asset_stats: list[dict[str, Any]] = []
    frontier_assets: list[dict[str, Any]] = []
    for idx, ticker in enumerate(tickers):
        ann_ret = float(mu[idx])
        ann_vol = math.sqrt(max(float(sigma[idx, idx]), 1e-16))
        sharpe = (ann_ret - RF_ANNUAL) / ann_vol
        px_col = prices_matrix[:, idx]
        running_peak = np.maximum.accumulate(px_col)
        asset_max_dd = abs(float(np.min(100.0 * (px_col / running_peak - 1.0))))

        asset_stats.append(
            {
                "ticker": ticker,
                "ann_return_pct": round(ann_ret * 100.0, 2),
                "ann_vol_pct": round(ann_vol * 100.0, 2),
                "sharpe": round(sharpe, 3),
                "max_dd_pct": round(asset_max_dd, 2),
                "w_min_var_pct": w_min_var_pct[idx],
                "w_max_sharpe_pct": w_max_sharpe_pct[idx],
            }
        )
        frontier_assets.append(
            {
                "ticker": ticker,
                "vol_pct": round(ann_vol * 100.0, 2),
                "ret_pct": round(ann_ret * 100.0, 2),
            }
        )

    mv_row, ms_row, ew_row = portfolio_comparison
    vol_reduction_pp = ew_row["ann_vol_pct"] - mv_row["ann_vol_pct"]
    cvar_savings_idr = ew_row["cvar_95_1m_idr"] - mv_row["cvar_95_1m_idr"]

    top_ms_idx = int(np.argmax(w_max_sharpe))
    top_ms_ticker = tickers[top_ms_idx]
    top_ms_weight = w_max_sharpe_pct[top_ms_idx]

    top_mv_pairs = sorted(
        zip(tickers, w_min_var_pct),
        key=lambda item: item[1],
        reverse=True,
    )
    mv_top_summary = ", ".join(f"{t} {w:.1f}%" for t, w in top_mv_pairs[:3] if w > 0.0)
    rf_pct = RF_ANNUAL * 100.0
    tickers_beating_rf = [
        row["ticker"] for row in asset_stats if row["ann_return_pct"] > rf_pct
    ]
    if len(tickers_beating_rf) == 1:
        rf_hurdle_note = f"{tickers_beating_rf[0]} is the sole constituent exceeding the {rf_pct:.1f}% BI-Rate hurdle"
    elif len(tickers_beating_rf) > 1:
        rf_hurdle_note = f"{len(tickers_beating_rf)} of {len(tickers)} constituents exceed the {rf_pct:.1f}% BI-Rate hurdle"
    else:
        rf_hurdle_note = f"all {len(tickers)} constituents trail the {rf_pct:.1f}% BI-Rate hurdle over this window"

    latest_ewma_mv = round(float(ewma_series["Min-Variance"][-1]), 2)
    latest_ewma_ms = round(float(ewma_series["Max-Sharpe"][-1]), 2)

    kpis = [
        {
            "label": "Min-Variance Volatility",
            "value": f"{mv_row['ann_vol_pct']:.2f}%",
            "delta": f"{-vol_reduction_pp:+.2f} pp vs Equal-Wt",
            "detail": (
                f"Diversified core ({mv_top_summary}); "
                f"1M 95% CVaR {mv_row['cvar_95_1m_pct']:.2f}% vs Equal-Wt {ew_row['cvar_95_1m_pct']:.2f}%"
            ),
        },
        {
            "label": "Max-Sharpe Portfolio",
            "value": f"{ms_row['sharpe_ratio']:+.3f}",
            "delta": f"{ms_row['ann_return_pct']:+.2f}% ann ret",
            "detail": (
                f"Relative to {rf_pct:.1f}% BI-Rate proxy ({top_ms_ticker} {top_ms_weight:.1f}% weight); "
                f"annualized vol {ms_row['ann_vol_pct']:.2f}% vs Equal-Wt Sharpe {ew_row['sharpe_ratio']:+.3f}"
            ),
        },
        {
            "label": "Min-Var 1M 95% CVaR",
            "value": _format_idr_compact(mv_row["cvar_95_1m_idr"]),
            "delta": f"{mv_row['cvar_95_1m_pct']:.2f}% of Rp 100M",
            "detail": (
                f"95% VaR {mv_row['var_95_1m_pct']:.2f}% ({_format_idr_compact(mv_row['var_95_1m_idr'])}); "
                f"99% CVaR {mv_row['cvar_99_1m_pct']:.2f}% ({_format_idr_compact(mv_row['cvar_99_1m_idr'])})"
            ),
        },
        {
            "label": "Aligned IDX Trading Window",
            "value": f"{len(dates)} days",
            "delta": f"{len(tickers)} Blue-Chip Tickers",
            "detail": f"{dates[0]} to {dates[-1]} ({provenance})",
        },
    ]

    math_formulation = [
        r"\mu = 252\,\bar{r},\quad \Sigma = 252\,\mathrm{Cov}(R),\quad r_t = \ln\!\left(\frac{P_t}{P_{t-1}}\right),\quad r_f = 6.0\%",
        r"\min_{w \ge 0} w^\top \Sigma w \quad \text{and} \quad \max_{w \ge 0} \frac{w^\top \mu - r_f}{\sqrt{w^\top \Sigma w}} \quad \text{s.t. } \sum_{i=1}^{6} w_i = 1",
        r"R_{21} = \mu_{21} + L Z,\; L L^\top = \frac{21}{252}\Sigma,\quad \mathrm{CVaR}_\alpha = \mathbb{E}\!\left[L_{21} \mid L_{21} \ge \mathrm{VaR}_\alpha\right]",
        r"\sigma_t^2 = \lambda \sigma_{t-1}^2 + (1-\lambda) r_{p,t}^2\; (\lambda = 0.94),\quad \mathrm{DD}_t = \frac{W_t}{\max_{s \le t} W_s} - 1",
    ]

    cvar_delta_clause = (
        f"saves {_format_idr_compact(cvar_savings_idr)} in 1-month 95% CVaR tail exposure"
        if cvar_savings_idr >= 0.0
        else f"carries {_format_idr_compact(abs(cvar_savings_idr))} higher 1-month 95% CVaR"
    )

    business_recommendations = [
        (
            f"Deploy the Min-Variance allocation ({mv_top_summary}) as the defensive IDR 100M core sleeve: "
            f"it cuts annualized volatility by {vol_reduction_pp:.2f} pp vs Equal-Weight ({mv_row['ann_vol_pct']:.2f}% vs "
            f"{ew_row['ann_vol_pct']:.2f}%) and {cvar_delta_clause}."
        ),
        (
            f"Gate unconstrained Max-Sharpe ({top_ms_ticker} at {top_ms_weight:.1f}% weight, Sharpe {ms_row['sharpe_ratio']:+.3f}) "
            f"with a single-issuer risk budget: while {rf_hurdle_note}, "
            f"its 1M 95% CVaR reaches {ms_row['cvar_95_1m_pct']:.2f}% ({_format_idr_compact(ms_row['cvar_95_1m_idr'])}) with {ms_row['max_drawdown_pct']:.2f}% max drawdown."
        ),
        (
            f"Use EWMA volatility (lambda=0.94) as a dynamic rebalancing trigger rather than calendar rebalancing: "
            f"scale equity beta down whenever EWMA annualized volatility (lambda=0.94, 21-day init window; "
            f"currently {latest_ewma_mv:.2f}% Min-Var / {latest_ewma_ms:.2f}% Max-Sharpe) "
            f"exceeds the Min-Variance baseline ({mv_row['ann_vol_pct']:.2f}%) and park excess cash in {rf_pct:.1f}% BI-Rate money market instruments."
        ),
        (
            f"Enforce a hard 1-month 99% CVaR desk limit of {_format_idr_compact(mv_row['cvar_99_1m_idr'])} "
            f"({mv_row['cvar_99_1m_pct']:.2f}% of capital) verified via 10,000 Cholesky Monte Carlo paths so "
            f"correlated banking/telecom sell-offs across IDX blue chips stay within risk capital."
        ),
    ]

    dashboard = _build_dashboard(
        dates=dates,
        tickers=tickers,
        log_returns=log_returns,
        simple_returns=simple_returns,
        return_dates=return_dates,
        w_min_var=w_min_var,
        w_max_sharpe=w_max_sharpe,
        w_equal=w_equal,
        w_min_var_pct=w_min_var_pct,
        w_max_sharpe_pct=w_max_sharpe_pct,
        w_equal_pct=w_equal_pct,
    )

    payload: dict[str, Any] = {
        "id": "case-4",
        "slug": "idx-markowitz-portfolio-risk",
        "number": "04",
        "title": "Indonesian Equity (IDX) Portfolio Risk & Markowitz Frontier",
        "subtitle": "Long-Only Mean-Variance Optimization, 10,000-Path Monte Carlo VaR/CVaR & EWMA Risk Monitoring",
        "domain": "Quantitative Finance & Portfolio Risk",
        "math_methods": [
            "Markowitz Mean-Variance SLSQP Optimization",
            "Long-Only Efficient Frontier (25 Points)",
            "Cholesky Multivariate Normal Monte Carlo (21-Day)",
            "Value-at-Risk (95%/99% VaR) & Expected Shortfall (CVaR)",
            "RiskMetrics EWMA Volatility (lambda = 0.94) & Drawdown",
        ],
        "tools": ["Python", "Yahoo Finance Chart API", "SQLite (Window Functions)", "NumPy", "SciPy SLSQP"],
        "data_provenance": provenance,
        "data_source_mode": source_mode,
        "executive_summary": (
            f"Across {len(dates)} aligned trading days ({dates[0]} to {dates[-1]}) for 6 liquid IDX blue-chip equities "
            f"(BBCA.JK, BBRI.JK, BMRI.JK, TLKM.JK, ASII.JK, ICBP.JK), long-only Markowitz optimization reveals a sharp "
            f"risk-return trade-off against the 6.0% BI-Rate benchmark. Min-Variance reduces portfolio volatility to "
            f"{mv_row['ann_vol_pct']:.2f}% ({ew_row['ann_vol_pct']:.2f}% Equal-Weight) and limits 1-month 95% CVaR on "
            f"IDR 100M to {_format_idr_compact(mv_row['cvar_95_1m_idr'])} ({mv_row['cvar_95_1m_pct']:.2f}%), whereas "
            f"Max-Sharpe ({ms_row['sharpe_ratio']:+.3f}) concentrates into {top_ms_ticker} ({top_ms_weight:.1f}%) with "
            f"{ms_row['cvar_95_1m_pct']:.2f}% 1M 95% CVaR (latest EWMA vol {latest_ewma_ms:.2f}% vs {latest_ewma_mv:.2f}% Min-Var)."
        ),
        "business_problem": (
            "An Indonesian equity treasury desk managing IDR 100,000,000 across six bellwether IDX blue chips must "
            "allocate capital under a long-only mandate while competing against a 6.0% BI-Rate risk-free hurdle. "
            "Because Indonesian financials, telecom, automotive, and consumer staples exhibit elevated cross-correlation "
            "during macro drawdowns, equal-weight allocations inherit avoidable tail risk; quantitative portfolio optimization "
            "and 1-month Monte Carlo CVaR budgeting are required to separate volatility reduction from single-name return chasing."
        ),
        "methodology_steps": [
            "Ingest 3-year daily adjusted-close prices for BBCA.JK, BBRI.JK, BMRI.JK, TLKM.JK, ASII.JK, and ICBP.JK, inner-join common trading dates, and cache a clean CSV snapshot for deterministic offline reproducibility.",
            "Load aligned prices into SQLite and execute CTE + window-function audits for 21-day momentum, running historical peak drawdowns, and 20d/60d moving-average trend regimes.",
            "Compute daily log returns, annualized drift mu and covariance Sigma (252 trading days), and solve long-only SLSQP Min-Variance, Max-Sharpe (rf=6.0%), and 25-point Efficient Frontier portfolios.",
            "Run 10,000-path Cholesky-correlated multivariate normal Monte Carlo simulations over a 21-trading-day horizon to quantify 95% and 99% VaR/CVaR in both % and IDR.",
            "Track daily RiskMetrics EWMA annualized volatility (lambda=0.94) and underwater drawdown trajectories across Min-Variance, Max-Sharpe, and Equal-Weight strategies.",
        ],
        "kpis": kpis,
        "business_recommendations": business_recommendations,
        "math_formulation": math_formulation,
        "sql_snippets": sql_snippets,
        "charts": {
            "efficient_frontier": {
                "frontier_vol_pct": frontier_vol_pct,
                "frontier_ret_pct": frontier_ret_pct,
                "assets": frontier_assets,
                "portfolios": frontier_portfolios,
            },
            "portfolio_weights": {
                "tickers": list(tickers),
                "min_variance_pct": w_min_var_pct,
                "max_sharpe_pct": w_max_sharpe_pct,
                "equal_weight_pct": w_equal_pct,
            },
            "ewma_volatility": {
                "dates": sampled_dates,
                "max_sharpe_vol_pct": [round(float(ewma_series["Max-Sharpe"][idx]), 2) for idx in sample_idx],
                "equal_weight_vol_pct": [round(float(ewma_series["Equal-Weight"][idx]), 2) for idx in sample_idx],
                "min_variance_vol_pct": [round(float(ewma_series["Min-Variance"][idx]), 2) for idx in sample_idx],
            },
            "drawdown_curve": {
                "dates": sampled_dates,
                "max_sharpe_dd_pct": [round(float(dd_series["Max-Sharpe"][idx]), 2) for idx in sample_idx],
                "min_variance_dd_pct": [round(float(dd_series["Min-Variance"][idx]), 2) for idx in sample_idx],
                "equal_weight_dd_pct": [round(float(dd_series["Equal-Weight"][idx]), 2) for idx in sample_idx],
            },
        },
        "tables": {
            "portfolio_comparison": portfolio_comparison,
            "asset_stats": asset_stats,
        },
        "dashboard": dashboard,
        "metadata": {
            "tickers": list(tickers),
            "trading_days": len(dates),
            "return_observations": len(return_dates),
            "start_date": dates[0],
            "end_date": dates[-1],
            "risk_free_rate_pct": round(RF_ANNUAL * 100.0, 2),
            "reference_capital_idr": REFERENCE_CAPITAL_IDR,
            "mc_simulations": N_MC_SIMULATIONS,
            "mc_horizon_days": HORIZON_DAYS,
            "ewma_lambda": EWMA_LAMBDA,
            "seed": seed,
        },
        "generated_at": datetime.now(timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ"),
    }

    write_strict_json(payload, out_json)
    return payload


if __name__ == "__main__":
    project_root = Path(__file__).resolve().parents[2]
    default_snapshot = project_root / "data" / "idx_prices_snapshot.csv"
    default_json = project_root / "data" / "case4_idx_markowitz.json"
    result = run_case4(default_snapshot, default_json, allow_network=True)
    comp = {row["strategy"]: row for row in result["tables"]["portfolio_comparison"]}
    print(
        f"Case 4 complete ({result['data_source_mode']}): "
        f"{result['metadata']['trading_days']} days ({result['metadata']['start_date']}..{result['metadata']['end_date']}) | "
        f"Min-Var Vol={comp['Min-Variance']['ann_vol_pct']}% | "
        f"Max-Sharpe={comp['Max-Sharpe']['sharpe_ratio']:+.3f} | "
        f"Min-Var 1M CVaR95={comp['Min-Variance']['cvar_95_1m_pct']}%"
    )
