"""Analytical pipeline for Case Study 3: Zero-Leakage WoE/IV Scorecard & Profit Cutoff Optimization."""

from __future__ import annotations

import csv
import math
import sqlite3
from contextlib import closing
from datetime import datetime, timezone
from pathlib import Path
from typing import Any

import numpy as np
from scipy.optimize import minimize
from scipy.special import expit
from scipy.stats import mannwhitneyu

from pipelines.case3_credit_risk.generate_data import generate_credit_csv
from pipelines.common.schema import write_strict_json

SPLIT_SEED = 202603
TEST_RATIO = 0.25
N_QUANTILE_BINS = 5
LAMBDA_L2 = 1.0
INTEREST_MARGIN = 0.18
LGD = 0.70
CUTOFF_SWEEP_POINTS = 25
CUTOFF_MIN = 0.05
CUTOFF_MAX = 0.45
ROC_PLOT_TARGET_POINTS = 32

CONTINUOUS_FEATURES: tuple[str, ...] = (
    "dti_ratio",
    "credit_utilization",
    "income_monthly_idr",
    "tenure_months",
)
DISCRETE_FEATURES: tuple[str, ...] = ("past_due_count",)
MODEL_FEATURES: tuple[str, ...] = CONTINUOUS_FEATURES + DISCRETE_FEATURES
PAST_DUE_BINS: tuple[str, ...] = ("0", "1", "2+")
RISK_BANDS: tuple[str, ...] = ("low", "medium", "high")

SQL_QUERIES: tuple[tuple[str, str], ...] = (
    (
        "Stratified Train/Holdout Split Balance & Default Rate Audit (CTE + Window Share)",
        """WITH split_agg AS (
    SELECT
        split,
        COUNT(*) AS loans,
        SUM(default_flag) AS defaults,
        ROUND(100.0 * AVG(default_flag), 2) AS default_rate_pct,
        ROUND(AVG(loan_amount_idr), 0) AS avg_loan_idr,
        ROUND(AVG(dti_ratio), 4) AS avg_dti_ratio
    FROM credit_applications
    GROUP BY split
)
SELECT
    split,
    loans,
    ROUND(100.0 * loans / SUM(loans) OVER (), 2) AS split_share_pct,
    defaults,
    default_rate_pct,
    avg_loan_idr,
    avg_dti_ratio
FROM split_agg
ORDER BY split DESC;""",
    ),
    (
        "Train-Only Past-Due Binning for Laplace WoE/IV Calculation (CTE + Window Totals)",
        """WITH train_bins AS (
    SELECT
        CASE
            WHEN past_due_count = 0 THEN '0'
            WHEN past_due_count = 1 THEN '1'
            ELSE '2+'
        END AS past_due_bin,
        SUM(default_flag) AS events,
        COUNT(*) - SUM(default_flag) AS non_events,
        COUNT(*) AS total_loans
    FROM credit_applications
    WHERE split = 'train'
    GROUP BY past_due_bin
)
SELECT
    past_due_bin,
    total_loans,
    events,
    non_events,
    ROUND(100.0 * events / SUM(events) OVER (), 2) AS pct_events,
    ROUND(100.0 * non_events / SUM(non_events) OVER (), 2) AS pct_non_events,
    ROUND(100.0 * events / total_loans, 2) AS bin_default_rate_pct
FROM train_bins
ORDER BY past_due_bin;""",
    ),
    (
        "Holdout Test Risk Decile Capture & Cumulative Bad Recall (NTILE(10) + Window)",
        """WITH ranked AS (
    SELECT
        loan_id,
        predicted_pd,
        default_flag,
        loan_amount_idr,
        NTILE(10) OVER (ORDER BY predicted_pd DESC, loan_id ASC) AS risk_decile
    FROM holdout_scores
),
decile_agg AS (
    SELECT
        risk_decile,
        COUNT(*) AS loans,
        SUM(default_flag) AS defaults,
        ROUND(100.0 * AVG(default_flag), 2) AS default_rate_pct,
        ROUND(100.0 * AVG(predicted_pd), 2) AS avg_pd_pct
    FROM ranked
    GROUP BY risk_decile
)
SELECT
    risk_decile,
    loans,
    defaults,
    default_rate_pct,
    avg_pd_pct,
    ROUND(100.0 * SUM(defaults) OVER (ORDER BY risk_decile) / SUM(defaults) OVER (), 2) AS cum_bad_capture_pct
FROM decile_agg
ORDER BY risk_decile;""",
    ),
)


def _format_idr(amount: float) -> str:
    """Format Indonesian Rupiah values cleanly for KPI cards and executive copy."""
    sign = "-" if amount < 0 else ""
    abs_val = abs(amount)
    if abs_val >= 1_000_000_000.0:
        return f"{sign}Rp {abs_val / 1_000_000_000.0:.2f}B"
    if abs_val >= 1_000_000.0:
        return f"{sign}Rp {abs_val / 1_000_000.0:.2f}M"
    return f"{sign}Rp {round(abs_val):,}"


def _predictive_power_label(iv: float) -> str:
    """Classify Information Value using standard Siddiqi credit scorecard thresholds."""
    if iv < 0.02:
        return "Unpredictive"
    if iv < 0.10:
        return "Weak"
    if iv < 0.30:
        return "Medium"
    if iv < 0.50:
        return "Strong"
    return "Very Strong"


def _load_credit_csv(csv_file: Path) -> dict[str, Any]:
    """Load fintech credit CSV into typed arrays and raw records."""
    loan_ids: list[str] = []
    dti: list[float] = []
    util: list[float] = []
    income: list[float] = []
    tenure: list[float] = []
    past_due: list[float] = []
    loan_amount: list[float] = []
    default_flag: list[int] = []

    with csv_file.open("r", encoding="utf-8", newline="") as handle:
        reader = csv.DictReader(handle)
        for row in reader:
            loan_ids.append(row["loan_id"].strip())
            dti.append(float(row["dti_ratio"]))
            util.append(float(row["credit_utilization"]))
            income.append(float(row["income_monthly_idr"]))
            tenure.append(float(row["tenure_months"]))
            past_due.append(float(row["past_due_count"]))
            loan_amount.append(float(row["loan_amount_idr"]))
            default_flag.append(int(row["default_flag"]))

    if not loan_ids:
        raise ValueError(f"Credit CSV is empty: {csv_file}")

    features: dict[str, np.ndarray] = {
        "dti_ratio": np.array(dti, dtype=np.float64),
        "credit_utilization": np.array(util, dtype=np.float64),
        "income_monthly_idr": np.array(income, dtype=np.float64),
        "tenure_months": np.array(tenure, dtype=np.float64),
        "past_due_count": np.array(past_due, dtype=np.float64),
    }
    return {
        "loan_id": loan_ids,
        "features": features,
        "loan_amount_idr": np.array(loan_amount, dtype=np.float64),
        "default_flag": np.array(default_flag, dtype=np.int64),
    }


def stratified_train_test_split(
    y: np.ndarray,
    test_ratio: float = TEST_RATIO,
    seed: int = SPLIT_SEED,
) -> tuple[np.ndarray, np.ndarray]:
    """Perform a deterministic stratified train/test split strictly prior to modeling."""
    if not (0.0 < test_ratio < 1.0):
        raise ValueError(f"test_ratio must lie in (0, 1), got {test_ratio}")

    n_total = len(y)
    pos_idx = np.flatnonzero(y == 1)
    neg_idx = np.flatnonzero(y == 0)
    if len(pos_idx) < 2 or len(neg_idx) < 2 or len(pos_idx) + len(neg_idx) != n_total:
        raise ValueError("Binary target y must contain at least 2 positives and 2 negatives")

    rng = np.random.default_rng(seed)
    rng.shuffle(pos_idx)
    rng.shuffle(neg_idx)

    n_test_total = round(test_ratio * n_total)
    n_pos_test = max(1, min(len(pos_idx) - 1, round(test_ratio * len(pos_idx))))
    n_neg_test = max(1, min(len(neg_idx) - 1, n_test_total - n_pos_test))

    test_idx = np.concatenate([pos_idx[:n_pos_test], neg_idx[:n_neg_test]])
    train_idx = np.concatenate([pos_idx[n_pos_test:], neg_idx[n_neg_test:]])
    rng.shuffle(train_idx)
    rng.shuffle(test_idx)

    train_set = set(int(i) for i in train_idx)
    test_set = set(int(i) for i in test_idx)
    if not train_set.isdisjoint(test_set) or len(train_set) + len(test_set) != n_total:
        raise RuntimeError("Train/test split integrity check failed: overlapping or missing indices")

    return train_idx, test_idx


def _assign_continuous_bins(values: np.ndarray, interior_edges: np.ndarray) -> list[str]:
    """Map continuous values onto frozen quantile bins with 'missing' fallback for non-finite inputs."""
    labels: list[str] = ["missing"] * len(values)
    finite_mask = np.isfinite(values)
    if np.any(finite_mask):
        bin_indices = np.searchsorted(interior_edges, values[finite_mask], side="right")
        finite_positions = np.flatnonzero(finite_mask)
        for pos, bin_idx in zip(finite_positions, bin_indices):
            labels[int(pos)] = f"bin_{int(bin_idx)}"
    return labels


def _assign_past_due_bins(values: np.ndarray) -> list[str]:
    """Map past_due_count values into ('0', '1', '2+') with 'missing' fallback."""
    labels: list[str] = []
    for raw in values:
        val = float(raw)
        if not math.isfinite(val) or val < 0.0:
            labels.append("missing")
        else:
            count = int(round(val))
            if count == 0:
                labels.append("0")
            elif count == 1:
                labels.append("1")
            else:
                labels.append("2+")
    return labels


def _compute_woe_and_iv(
    bin_labels: list[str],
    y: np.ndarray,
    ordered_bins: list[str],
) -> tuple[dict[str, float], float]:
    """Compute Laplace-smoothed (+0.5) WoE map and Information Value strictly on training counts."""
    counts: dict[str, list[int]] = {bin_key: [0, 0] for bin_key in ordered_bins}
    for label, target in zip(bin_labels, y):
        if label in counts:
            counts[label][int(target)] += 1

    n_bins_eff = len(ordered_bins)
    total_non_events_smooth = sum(counts[k][0] for k in ordered_bins) + 0.5 * n_bins_eff
    total_events_smooth = sum(counts[k][1] for k in ordered_bins) + 0.5 * n_bins_eff

    woe_map: dict[str, float] = {}
    iv = 0.0
    for bin_key in ordered_bins:
        non_events, events = counts[bin_key]
        pct_non_ev = (non_events + 0.5) / total_non_events_smooth
        pct_ev = (events + 0.5) / total_events_smooth
        woe_val = math.log(pct_non_ev / pct_ev)
        woe_map[bin_key] = woe_val
        iv += (pct_non_ev - pct_ev) * woe_val

    woe_map["missing"] = 0.0
    return woe_map, float(iv)


def fit_woe_transformer(
    features: dict[str, np.ndarray],
    y_train: np.ndarray,
    n_bins: int = N_QUANTILE_BINS,
) -> dict[str, Any]:
    """Fit quantile/domain bin edges, Laplace-smoothed WoE maps, and IVs strictly on train data."""
    if n_bins < 2:
        raise ValueError(f"n_bins must be >= 2, got {n_bins}")

    quantiles = np.linspace(0.0, 1.0, n_bins + 1)[1:-1]
    feature_specs: dict[str, dict[str, Any]] = {}

    for feat_name in MODEL_FEATURES:
        arr = np.asarray(features[feat_name], dtype=np.float64)
        if len(arr) != len(y_train):
            raise ValueError(f"Feature '{feat_name}' length mismatch with y_train")

        if feat_name in CONTINUOUS_FEATURES:
            valid = arr[np.isfinite(arr)]
            if len(valid) == 0:
                raise ValueError(f"Training feature '{feat_name}' contains no finite values")
            interior_edges = np.unique(np.quantile(valid, quantiles))
            ordered_bins = [f"bin_{idx}" for idx in range(len(interior_edges) + 1)]
            bin_labels = _assign_continuous_bins(arr, interior_edges)
            woe_map, iv = _compute_woe_and_iv(bin_labels, y_train, ordered_bins)
            feature_specs[feat_name] = {
                "kind": "continuous",
                "interior_edges": interior_edges,
                "ordered_bins": ordered_bins,
                "woe_map": woe_map,
                "iv": iv,
            }
        else:
            ordered_bins = list(PAST_DUE_BINS)
            bin_labels = _assign_past_due_bins(arr)
            woe_map, iv = _compute_woe_and_iv(bin_labels, y_train, ordered_bins)
            feature_specs[feat_name] = {
                "kind": "discrete",
                "interior_edges": np.array([], dtype=np.float64),
                "ordered_bins": ordered_bins,
                "woe_map": woe_map,
                "iv": iv,
            }

    return {"feature_order": list(MODEL_FEATURES), "features": feature_specs}


def transform_woe_features(
    features: dict[str, np.ndarray],
    woe_artifacts: dict[str, Any],
) -> np.ndarray:
    """Transform feature dict into WoE matrix using frozen train-fitted bins and 'missing': 0.0."""
    feature_order: list[str] = woe_artifacts["feature_order"]
    n_rows = len(features[feature_order[0]])
    woe_matrix = np.zeros((n_rows, len(feature_order)), dtype=np.float64)

    for col_idx, feat_name in enumerate(feature_order):
        spec = woe_artifacts["features"][feat_name]
        arr = np.asarray(features[feat_name], dtype=np.float64)
        if spec["kind"] == "continuous":
            labels = _assign_continuous_bins(arr, spec["interior_edges"])
        else:
            labels = _assign_past_due_bins(arr)

        woe_map: dict[str, float] = spec["woe_map"]
        fallback = float(woe_map.get("missing", 0.0))
        woe_matrix[:, col_idx] = [float(woe_map.get(lbl, fallback)) for lbl in labels]

    if not np.all(np.isfinite(woe_matrix)):
        raise ValueError("Non-finite WoE value produced during feature transformation")
    return woe_matrix


def fit_logistic_bfgs(
    x_train_z: np.ndarray,
    y_train: np.ndarray,
    lambda_l2: float = LAMBDA_L2,
) -> tuple[float, np.ndarray]:
    """Fit L2-regularized logistic regression via SciPy BFGS using exact analytical gradients."""
    y_float = np.asarray(y_train, dtype=np.float64)
    n_features = x_train_z.shape[1]
    base_rate = float(np.clip(np.mean(y_float), 1e-4, 1.0 - 1e-4))
    init_params = np.zeros(1 + n_features, dtype=np.float64)
    init_params[0] = math.log(base_rate / (1.0 - base_rate))

    def _nll_and_grad(params: np.ndarray) -> tuple[float, np.ndarray]:
        intercept = float(params[0])
        weights = params[1:]
        eta = intercept + x_train_z @ weights
        probs = expit(eta)
        nll = float(np.sum(np.logaddexp(0.0, eta) - y_float * eta))
        loss = nll + 0.5 * lambda_l2 * float(np.dot(weights, weights))

        residual = probs - y_float
        grad_b = float(np.sum(residual))
        grad_w = x_train_z.T @ residual + lambda_l2 * weights
        return loss, np.concatenate(([grad_b], grad_w))

    result = minimize(_nll_and_grad, init_params, method="BFGS", jac=True, options={"gtol": 1e-6})
    if not result.success and float(np.max(np.abs(result.jac))) > 1e-3:
        raise RuntimeError(f"Logistic BFGS optimization failed: {result.message}")

    return float(result.x[0]), np.asarray(result.x[1:], dtype=np.float64)


def _evaluate_holdout_roc_ks(y_test: np.ndarray, pd_test: np.ndarray) -> dict[str, Any]:
    """Compute exact holdout ROC-AUC (Mann-Whitney U), KS statistic, and downsampled ROC curve."""
    pos_scores = pd_test[y_test == 1]
    neg_scores = pd_test[y_test == 0]
    total_pos = float(len(pos_scores))
    total_neg = float(len(neg_scores))
    if total_pos == 0.0 or total_neg == 0.0:
        raise ValueError("Holdout split must contain both default and non-default loans")

    mw_res = mannwhitneyu(pos_scores, neg_scores, alternative="greater")
    roc_auc = float(mw_res.statistic / (total_pos * total_neg))

    desc_order = np.argsort(-pd_test, kind="mergesort")
    y_sorted = y_test[desc_order]
    scores_sorted = pd_test[desc_order]
    distinct_mask = np.r_[np.diff(scores_sorted) != 0.0, True]

    tps = np.cumsum(y_sorted)[distinct_mask]
    fps = np.cumsum(1 - y_sorted)[distinct_mask]
    tpr_full = np.r_[0.0, tps / total_pos]
    fpr_full = np.r_[0.0, fps / total_neg]

    ks_diffs = tpr_full - fpr_full
    ks_idx = int(np.argmax(ks_diffs))
    ks_stat = float(ks_diffs[ks_idx])

    base_idx = np.round(np.linspace(0, len(fpr_full) - 1, ROC_PLOT_TARGET_POINTS)).astype(int)
    plot_idx = sorted(set(int(i) for i in base_idx) | {0, ks_idx, len(fpr_full) - 1})

    return {
        "auc": round(roc_auc, 4),
        "ks_stat": round(ks_stat, 4),
        "gini": round(2.0 * roc_auc - 1.0, 4),
        "fpr": [round(float(fpr_full[i]), 4) for i in plot_idx],
        "tpr": [round(float(tpr_full[i]), 4) for i in plot_idx],
    }


def _compute_decile_capture(
    y_test: np.ndarray,
    pd_test: np.ndarray,
    test_loan_ids: list[str],
) -> list[dict[str, Any]]:
    """Rank holdout loans by predicted PD descending into 10 risk deciles and compute bad capture."""
    n_test = len(y_test)
    total_bads = int(np.sum(y_test))
    overall_bad_rate = total_bads / n_test

    sorted_indices = sorted(
        range(n_test),
        key=lambda i: (-float(pd_test[i]), test_loan_ids[i]),
    )
    chunks = np.array_split(np.array(sorted_indices, dtype=np.int64), 10)

    decile_rows: list[dict[str, Any]] = []
    cum_defaults = 0
    for decile_num, idx_chunk in enumerate(chunks, start=1):
        loans_n = int(len(idx_chunk))
        defaults_n = int(np.sum(y_test[idx_chunk]))
        cum_defaults += defaults_n
        bad_rate = defaults_n / loans_n if loans_n > 0 else 0.0
        decile_rows.append(
            {
                "decile": decile_num,
                "loans": loans_n,
                "defaults": defaults_n,
                "default_rate_pct": round(100.0 * bad_rate, 2),
                "cum_bad_capture_pct": round(100.0 * cum_defaults / total_bads, 2),
                "lift": round(bad_rate / overall_bad_rate, 3) if overall_bad_rate > 0.0 else 0.0,
            }
        )
    return decile_rows


def _compute_profit_curve(
    y_test: np.ndarray,
    pd_test: np.ndarray,
    loan_amount_test: np.ndarray,
) -> dict[str, Any]:
    """Sweep 25 PD approval cutoffs in [0.05, 0.45] and optimize expected portfolio profit."""
    n_test = len(y_test)
    cutoffs = np.linspace(CUTOFF_MIN, CUTOFF_MAX, CUTOFF_SWEEP_POINTS)

    cutoffs_pct: list[float] = []
    approval_rate_pct: list[float] = []
    expected_npl_pct: list[float] = []
    realized_npl_pct: list[float] = []
    expected_profit_idr_list: list[float] = []
    expected_profit_million_idr: list[float] = []
    realized_profit_million_idr: list[float] = []
    realized_profit_idr_list: list[float] = []

    for tau in cutoffs:
        mask = pd_test <= float(tau)
        n_approved = int(np.sum(mask))
        cutoffs_pct.append(round(100.0 * float(tau), 2))
        approval_rate_pct.append(round(100.0 * n_approved / n_test, 2))

        if n_approved > 0:
            p_sub = pd_test[mask]
            y_sub = y_test[mask]
            l_sub = loan_amount_test[mask]
            exp_npl = 100.0 * float(np.mean(p_sub))
            real_npl = 100.0 * float(np.mean(y_sub))
            raw_exp_profit = float(np.sum((1.0 - p_sub) * INTEREST_MARGIN * l_sub - p_sub * LGD * l_sub))
            raw_real_profit = float(np.sum((1.0 - y_sub) * INTEREST_MARGIN * l_sub - y_sub * LGD * l_sub))
        else:
            exp_npl = 0.0
            real_npl = 0.0
            raw_exp_profit = 0.0
            raw_real_profit = 0.0

        exp_profit_idr = float(round(raw_exp_profit, 0))
        real_profit_idr = float(round(raw_real_profit, 0))

        expected_npl_pct.append(round(exp_npl, 2))
        realized_npl_pct.append(round(real_npl, 2))
        expected_profit_idr_list.append(exp_profit_idr)
        realized_profit_idr_list.append(real_profit_idr)
        expected_profit_million_idr.append(round(exp_profit_idr / 1_000_000.0, 6))
        realized_profit_million_idr.append(round(real_profit_idr / 1_000_000.0, 6))

    optimal_idx = max(range(len(cutoffs_pct)), key=lambda i: expected_profit_idr_list[i])
    optimal_cutoff_pct = cutoffs_pct[optimal_idx]
    optimal_profit_idr = expected_profit_idr_list[optimal_idx]

    approve_all_exp_idr = float(
        round(
            float(np.sum((1.0 - pd_test) * INTEREST_MARGIN * loan_amount_test - pd_test * LGD * loan_amount_test)),
            0,
        )
    )
    approve_all_real_idr = float(
        round(
            float(np.sum((1.0 - y_test) * INTEREST_MARGIN * loan_amount_test - y_test * LGD * loan_amount_test)),
            0,
        )
    )

    return {
        "cutoffs_pct": cutoffs_pct,
        "approval_rate_pct": approval_rate_pct,
        "expected_npl_pct": expected_npl_pct,
        "realized_npl_pct": realized_npl_pct,
        "expected_profit_million_idr": expected_profit_million_idr,
        "realized_profit_million_idr": realized_profit_million_idr,
        "optimal_cutoff_pct": optimal_cutoff_pct,
        "optimal_profit_idr": optimal_profit_idr,
        "approve_all_profit_idr": approve_all_exp_idr,
        "optimal_realized_profit_idr": realized_profit_idr_list[optimal_idx],
        "approve_all_realized_profit_idr": approve_all_real_idr,
        "optimal_approval_rate_pct": approval_rate_pct[optimal_idx],
        "optimal_expected_npl_pct": expected_npl_pct[optimal_idx],
        "optimal_realized_npl_pct": realized_npl_pct[optimal_idx],
    }


def _build_dashboard(
    total_apps: int,
    train_apps: int,
    y_test: np.ndarray,
    pd_test: np.ndarray,
    loan_amount_test: np.ndarray,
    past_due_test: np.ndarray,
    test_loan_ids: list[str],
    profit_eval: dict[str, Any],
    breakeven_pd_pct: float,
) -> dict[str, Any]:
    """Aggregate scored holdout loans into compact cross-filter cells aligned with cutoff sweeps."""
    n_test = len(y_test)
    sorted_indices = sorted(
        range(n_test),
        key=lambda i: (-float(pd_test[i]), test_loan_ids[i]),
    )
    chunks = np.array_split(np.array(sorted_indices, dtype=np.int64), 10)
    decile_of = np.empty(n_test, dtype=np.int64)
    for decile_num, idx_chunk in enumerate(chunks, start=1):
        decile_of[idx_chunk] = decile_num

    past_due_groups = _assign_past_due_bins(past_due_test)

    # Align bin ceilings to the union of the 25-point cutoff sweep and integer 1% cutoffs (5%..45%).
    sweep_taus = np.linspace(CUTOFF_MIN, CUTOFF_MAX, CUTOFF_SWEEP_POINTS)
    edge_map: dict[float, float] = {float(k): k / 100.0 for k in range(5, 46)}
    for tau in sweep_taus:
        edge_map[round(100.0 * float(tau), 2)] = float(tau)
    edge_map[100.0] = 1.0
    sorted_edges = [(edge_map[label], label) for label in sorted(edge_map.keys())]

    agg: dict[tuple[str, int, str, float], list[float]] = {}
    for i in range(n_test):
        p = float(pd_test[i])
        y_val = int(y_test[i])
        amt = float(loan_amount_test[i])
        pd_grp = past_due_groups[i] if past_due_groups[i] in PAST_DUE_BINS else "0"
        dec = int(decile_of[i])
        band = "high" if dec <= 3 else ("medium" if dec <= 6 else "low")

        pd_max_pct = 100.0
        for tau_val, label_pct in sorted_edges:
            if p <= tau_val:
                pd_max_pct = label_pct
                break

        key = (pd_grp, dec, band, pd_max_pct)
        if key not in agg:
            agg[key] = [0.0, 0.0, 0.0, 0.0, 0.0, 0.0]
        acc = agg[key]
        acc[0] += 1.0
        acc[1] += float(y_val)
        acc[2] += amt
        acc[3] += (1.0 - p) * INTEREST_MARGIN * amt - p * LGD * amt
        acc[4] += (1.0 - y_val) * INTEREST_MARGIN * amt - y_val * LGD * amt
        acc[5] += p

    pd_grp_rank = {g: idx for idx, g in enumerate(PAST_DUE_BINS)}
    holdout_cells = [
        {
            "past_due_group": pd_grp,
            "decile": dec,
            "risk_band": band,
            "pd_max_pct": pd_max_pct,
            "loans": int(vals[0]),
            "defaults": int(vals[1]),
            "principal_idr": round(vals[2], 2),
            "expected_profit_idr": round(vals[3], 2),
            "realized_profit_idr": round(vals[4], 2),
            "sum_pd": round(vals[5], 6),
        }
        for (pd_grp, dec, band, pd_max_pct), vals in sorted(
            agg.items(),
            key=lambda item: (
                pd_grp_rank.get(item[0][0], 99),
                item[0][1],
                item[0][3],
            ),
        )
    ]

    return {
        "total_records": {
            "total_apps": total_apps,
            "train_apps": train_apps,
            "holdout_apps": n_test,
        },
        "past_due_groups": list(PAST_DUE_BINS),
        "risk_bands": list(RISK_BANDS),
        "holdout_cells": holdout_cells,
        "unit_economics": {
            "interest_margin_pct": round(INTEREST_MARGIN * 100.0, 2),
            "lgd_pct": round(LGD * 100.0, 2),
            "breakeven_pd_pct": breakeven_pd_pct,
            "optimal_cutoff_pct": profit_eval["optimal_cutoff_pct"],
            "approve_all_expected_profit_idr": profit_eval["approve_all_profit_idr"],
            "approve_all_realized_profit_idr": profit_eval["approve_all_realized_profit_idr"],
        },
    }


def _execute_sqlite_audits(
    data: dict[str, Any],
    train_idx: np.ndarray,
    test_idx: np.ndarray,
    pd_test: np.ndarray,
) -> list[dict[str, str]]:
    """Populate in-memory SQLite tables with train/test split and holdout scores, then run CTE queries."""
    split_labels = ["train"] * len(data["loan_id"])
    for idx in test_idx:
        split_labels[int(idx)] = "test"

    features = data["features"]
    app_rows = [
        (
            data["loan_id"][i],
            split_labels[i],
            float(features["dti_ratio"][i]),
            float(features["credit_utilization"][i]),
            float(features["income_monthly_idr"][i]),
            int(round(float(features["tenure_months"][i]))),
            int(round(float(features["past_due_count"][i]))),
            float(data["loan_amount_idr"][i]),
            int(data["default_flag"][i]),
        )
        for i in range(len(data["loan_id"]))
    ]
    holdout_rows = [
        (
            data["loan_id"][int(idx)],
            float(pd_test[pos]),
            int(data["default_flag"][int(idx)]),
            float(data["loan_amount_idr"][int(idx)]),
        )
        for pos, idx in enumerate(test_idx)
    ]

    with closing(sqlite3.connect(":memory:")) as conn:
        conn.execute(
            """
            CREATE TABLE credit_applications (
                loan_id TEXT PRIMARY KEY,
                split TEXT NOT NULL,
                dti_ratio REAL NOT NULL,
                credit_utilization REAL NOT NULL,
                income_monthly_idr REAL NOT NULL,
                tenure_months INTEGER NOT NULL,
                past_due_count INTEGER NOT NULL,
                loan_amount_idr REAL NOT NULL,
                default_flag INTEGER NOT NULL
            )
            """
        )
        conn.execute(
            """
            CREATE TABLE holdout_scores (
                loan_id TEXT PRIMARY KEY,
                predicted_pd REAL NOT NULL,
                default_flag INTEGER NOT NULL,
                loan_amount_idr REAL NOT NULL
            )
            """
        )
        conn.executemany(
            "INSERT INTO credit_applications VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)",
            app_rows,
        )
        conn.executemany(
            "INSERT INTO holdout_scores VALUES (?, ?, ?, ?)",
            holdout_rows,
        )

        snippets: list[dict[str, str]] = []
        for title, sql in SQL_QUERIES:
            rows = conn.execute(sql).fetchall()
            if not rows:
                raise ValueError(f"SQLite audit query returned zero rows: {title}")
            snippets.append({"title": title, "sql": sql})
    return snippets


def run_case3(csv_path: Path, out_json: Path) -> dict[str, Any]:
    """Execute Case Study 3 zero-leakage credit risk pipeline and emit strict JSON."""
    csv_file = Path(csv_path)
    if not csv_file.exists():
        raise FileNotFoundError(f"Credit CSV not found: {csv_file}")

    data = _load_credit_csv(csv_file)
    y_all = data["default_flag"]
    features_all = data["features"]

    # 1. MANDATORY Zero-Leakage Gate: deterministic stratified 75/25 split BEFORE any fitting.
    train_idx, test_idx = stratified_train_test_split(y_all, test_ratio=TEST_RATIO, seed=SPLIT_SEED)
    train_features = {k: v[train_idx] for k, v in features_all.items()}
    test_features = {k: v[test_idx] for k, v in features_all.items()}
    y_train = y_all[train_idx]
    y_test = y_all[test_idx]

    # 2. Fit quantile/domain bin edges, Laplace (+0.5) WoE maps, and IVs strictly on TRAIN ONLY.
    woe_artifacts = fit_woe_transformer(train_features, y_train, n_bins=N_QUANTILE_BINS)
    w_train = transform_woe_features(train_features, woe_artifacts)
    w_test = transform_woe_features(test_features, woe_artifacts)

    # 3. Standardize WoE columns using TRAIN ONLY moments and fit L2 Logistic Regression via BFGS.
    mu_train = np.mean(w_train, axis=0)
    sigma_train = np.std(w_train, axis=0, ddof=0)
    sigma_safe = np.where(sigma_train > 1e-12, sigma_train, 1.0)
    z_train = (w_train - mu_train) / sigma_safe
    z_test = (w_test - mu_train) / sigma_safe

    intercept, weights = fit_logistic_bfgs(z_train, y_train, lambda_l2=LAMBDA_L2)
    pd_test = expit(intercept + z_test @ weights)

    # 4. Evaluate discrimination, decile capture, and Expected Profit optimization strictly on HOLDOUT TEST.
    roc_metrics = _evaluate_holdout_roc_ks(y_test, pd_test)
    test_loan_ids = [data["loan_id"][int(i)] for i in test_idx]
    decile_capture = _compute_decile_capture(y_test, pd_test, test_loan_ids)

    loan_amount_test = data["loan_amount_idr"][test_idx]
    profit_eval = _compute_profit_curve(y_test, pd_test, loan_amount_test)

    sql_snippets = _execute_sqlite_audits(data, train_idx, test_idx, pd_test)

    # Sort features descending by Information Value.
    iv_items = sorted(
        (
            (feat_name, round(float(woe_artifacts["features"][feat_name]["iv"]), 4))
            for feat_name in MODEL_FEATURES
        ),
        key=lambda item: item[1],
        reverse=True,
    )
    feature_iv_chart = {
        "features": [item[0] for item in iv_items],
        "iv": [item[1] for item in iv_items],
    }
    woe_iv_summary = [
        {
            "feature": feat_name,
            "iv": iv_val,
            "predictive_power": _predictive_power_label(iv_val),
        }
        for feat_name, iv_val in iv_items
    ]

    profit_curve_chart = {
        "cutoffs_pct": profit_eval["cutoffs_pct"],
        "approval_rate_pct": profit_eval["approval_rate_pct"],
        "expected_npl_pct": profit_eval["expected_npl_pct"],
        "realized_npl_pct": profit_eval["realized_npl_pct"],
        "expected_profit_million_idr": profit_eval["expected_profit_million_idr"],
        "realized_profit_million_idr": profit_eval["realized_profit_million_idr"],
        "optimal_cutoff_pct": profit_eval["optimal_cutoff_pct"],
        "optimal_profit_idr": profit_eval["optimal_profit_idr"],
        "approve_all_profit_idr": profit_eval["approve_all_profit_idr"],
    }
    roc_curve_chart = {
        "fpr": roc_metrics["fpr"],
        "tpr": roc_metrics["tpr"],
        "auc": roc_metrics["auc"],
        "ks_stat": roc_metrics["ks_stat"],
    }

    train_size = int(len(train_idx))
    test_size = int(len(test_idx))
    holdout_bad_rate_pct = round(100.0 * float(np.mean(y_test)), 2)
    optimal_cutoff_pct = profit_eval["optimal_cutoff_pct"]
    optimal_profit_idr = profit_eval["optimal_profit_idr"]
    approve_all_profit_idr = profit_eval["approve_all_profit_idr"]
    profit_gain_idr = optimal_profit_idr - approve_all_profit_idr
    profit_gain_pct = (
        round(100.0 * profit_gain_idr / abs(approve_all_profit_idr), 1)
        if abs(approve_all_profit_idr) > 0.0
        else 0.0
    )
    top_feature, top_iv = iv_items[0]
    decile1_capture_pct = decile_capture[0]["cum_bad_capture_pct"]
    top2_capture_pct = decile_capture[1]["cum_bad_capture_pct"]
    breakeven_pd_pct = round(100.0 * INTEREST_MARGIN / (INTEREST_MARGIN + LGD), 2)

    kpis = [
        {
            "label": "Holdout ROC-AUC / KS",
            "value": f"{roc_metrics['auc']:.3f} / {100.0 * roc_metrics['ks_stat']:.1f}%",
            "delta": f"Gini {roc_metrics['gini']:.3f}",
            "detail": (
                f"Evaluated strictly on n={test_size:,} untouched holdout loans; "
                f"top-2 deciles capture {top2_capture_pct:.1f}% of all defaults"
            ),
        },
        {
            "label": "Optimal PD Approval Cutoff",
            "value": f"<= {optimal_cutoff_pct:.2f}% PD",
            "delta": f"{profit_eval['optimal_approval_rate_pct']:.1f}% approval rate",
            "detail": (
                f"Aligned with unit-economics break-even PD ({breakeven_pd_pct:.2f}% at r=18%, LGD=70%); "
                f"cuts NPL from {holdout_bad_rate_pct:.2f}% to {profit_eval['optimal_realized_npl_pct']:.2f}%"
            ),
        },
        {
            "label": "Expected Holdout Portfolio Profit",
            "value": _format_idr(optimal_profit_idr),
            "delta": f"+{_format_idr(profit_gain_idr)} (+{profit_gain_pct:.1f}% vs approve-all)",
            "detail": (
                f"Approve-all baseline yields {_format_idr(approve_all_profit_idr)} expected "
                f"({_format_idr(profit_eval['approve_all_realized_profit_idr'])} realized) vs "
                f"{_format_idr(profit_eval['optimal_realized_profit_idr'])} realized at cutoff"
            ),
        },
        {
            "label": "Top Information Value Feature",
            "value": f"{top_feature} ({top_iv:.3f})",
            "delta": f"{_predictive_power_label(top_iv)} predictor",
            "detail": (
                f"Laplace (+0.5) WoE & IV fitted strictly on n={train_size:,} train split "
                f"with 'missing': 0.0 unseen fallback"
            ),
        },
    ]

    math_formulation = [
        r"\mathrm{WoE}_k = \ln\!\left(\frac{(n_k + 0.5)/(N + 0.5K)}{(e_k + 0.5)/(E + 0.5K)}\right), \quad \mathrm{IV} = \sum_{k=1}^{K}\left(\%\mathrm{NonEvent}_k - \%\mathrm{Event}_k\right)\cdot \mathrm{WoE}_k",
        r"P(y_i = 1 \mid \mathbf{z}_i) = \sigma\!\left(\beta_0 + \mathbf{w}^\top \mathbf{z}_i\right), \quad \min_{\beta_0,\mathbf{w}} \sum_{i \in \mathrm{train}} \left[\log(1 + e^{\eta_i}) - y_i \eta_i\right] + \frac{\lambda}{2}\|\mathbf{w}\|_2^2",
        r"\mathrm{AUC} = \frac{U_1}{n_{\mathrm{pos}}\,n_{\mathrm{neg}}}, \quad \mathrm{KS} = \max_{t} \left|\mathrm{TPR}(t) - \mathrm{FPR}(t)\right|, \quad \mathrm{Gini} = 2\,\mathrm{AUC} - 1",
        r"\Pi(\tau) = \sum_{p_i \le \tau} L_i \left[(1 - p_i)\,r - p_i\,\mathrm{LGD}\right], \quad p^*_{\mathrm{breakeven}} = \frac{r}{r + \mathrm{LGD}} = \frac{0.18}{0.88} \approx 20.45\%",
    ]

    business_recommendations = [
        (
            f"Deploy the <= {optimal_cutoff_pct:.2f}% PD automated underwriting cutoff on {test_size:,}-loan scale: "
            f"expected net profit rises from {_format_idr(approve_all_profit_idr)} (approve-all) to "
            f"{_format_idr(optimal_profit_idr)} (+{_format_idr(profit_gain_idr)}, +{profit_gain_pct:.1f}%), "
            f"while approving {profit_eval['optimal_approval_rate_pct']:.1f}% of applicants."
        ),
        (
            f"Auto-decline or route top risk decile applicants (Decile 1 lift {decile_capture[0]['lift']:.2f}x, "
            f"capturing {decile1_capture_pct:.1f}% of defaults in 10% of volume) to collateralized micro-limits "
            f"or manual verification rather than unsecured lending."
        ),
        (
            f"Prioritize {top_feature} (IV={top_iv:.3f}) and {iv_items[1][0]} (IV={iv_items[1][1]:.3f}) in credit bureau "
            f"data ingestion pipelines; enforce monthly PSI/IV drift checks against the frozen train WoE dictionary."
        ),
        (
            f"Maintain strict pre-split WoE governance (train n={train_size:,}, holdout n={test_size:,}) and "
            f"recalibrate the break-even cutoff whenever funding cost changes shift interest margin (r=18%) or LGD (70%)."
        ),
    ]

    metadata = {
        "woe_fitted_on": "train_only",
        "metrics_evaluated_on": "holdout_test",
        "train_size": train_size,
        "test_size": test_size,
        "roc_auc": roc_metrics["auc"],
        "ks_statistic": roc_metrics["ks_stat"],
        "optimal_cutoff_pct": optimal_cutoff_pct,
        "optimal_cutoff_profit_idr": optimal_profit_idr,
        "approve_all_profit_idr": approve_all_profit_idr,
        "unit_economics": {
            "interest_margin": INTEREST_MARGIN,
            "lgd": LGD,
        },
    }

    dashboard = _build_dashboard(
        total_apps=int(len(y_all)),
        train_apps=train_size,
        y_test=y_test,
        pd_test=pd_test,
        loan_amount_test=loan_amount_test,
        past_due_test=test_features["past_due_count"],
        test_loan_ids=test_loan_ids,
        profit_eval=profit_eval,
        breakeven_pd_pct=breakeven_pd_pct,
    )

    payload: dict[str, Any] = {
        "id": "case-3",
        "slug": "fintech-credit-risk-cutoff",
        "number": "03",
        "title": "Fintech Credit Risk Scorecard & Expected Profit Cutoff Optimization",
        "subtitle": "Zero-Leakage Laplace WoE/IV, BFGS Logistic PD & Economic Underwriting Thresholds",
        "domain": "Fintech Credit Risk & Decision Science",
        "math_methods": [
            "Stratified Pre-Split Governance (Zero Leakage)",
            "Laplace-Smoothed WoE & Information Value",
            "L2-Regularized Logistic Regression (BFGS)",
            "Mann-Whitney ROC-AUC, Gini & KS Separation",
            "Expected Profit Underwriting Cutoff Optimization",
        ],
        "tools": ["Python", "SQLite (CTE + Window Deciles)", "NumPy", "SciPy (BFGS + Mann-Whitney)"],
        "data_provenance": "Statistically Calibrated Synthetic Benchmark",
        "data_source_mode": "synthetic_calibrated",
        "executive_summary": (
            f"Using a strictly zero-leakage 75/25 stratified split (n={train_size:,} train, n={test_size:,} holdout) "
            f"on 8,000 synthetic fintech applications, a Laplace-smoothed WoE/IV Logistic Regression scorecard achieves "
            f"holdout ROC-AUC {roc_metrics['auc']:.3f} (KS {100.0 * roc_metrics['ks_stat']:.1f}%, Gini {roc_metrics['gini']:.3f}). "
            f"Optimizing the approval cutoff at PD <= {optimal_cutoff_pct:.2f}% under 18% margin and 70% LGD lifts expected "
            f"holdout profit from {_format_idr(approve_all_profit_idr)} to {_format_idr(optimal_profit_idr)} "
            f"(+{profit_gain_pct:.1f}%) while slashing realized NPL to {profit_eval['optimal_realized_npl_pct']:.2f}%."
        ),
        "business_problem": (
            "A digital consumer lender needed to replace rigid rule-based rejections with an auditable Probability of Default (PD) "
            "scorecard and profit-maximizing approval policy. Naive scorecards frequently suffer data leakage when binning or scaling "
            "before train/test separation and optimize AUC without tying decisions to loan-level interest margin (18%) and Loss Given "
            "Default (70%); this pipeline enforces strict train-only WoE/IV fitting and economic cutoff optimization on untouched holdout loans."
        ),
        "methodology_steps": [
            "Execute a deterministic stratified 75/25 split (seed=202603, train=6,000, test=2,000) before any feature transformation.",
            "Fit 5-bin quantile edges on continuous predictors and domain bins ('0', '1', '2+') on past_due_count strictly on train data, computing Laplace (+0.5) WoE with 'missing': 0.0 fallback and Information Value.",
            "Standardize train WoE features using train-only mean/std and fit L2-regularized Logistic Regression (lambda=1.0) via SciPy BFGS with exact analytical gradients.",
            "Score the frozen pipeline on the untouched 2,000-loan holdout set to measure Mann-Whitney ROC-AUC, KS statistic, and 10-decile bad capture lift.",
            "Sweep 25 PD cutoffs in [5%, 45%] under unit economics (r=18%, LGD=70%) to maximize Expected Profit vs the approve-all baseline.",
        ],
        "kpis": kpis,
        "business_recommendations": business_recommendations,
        "math_formulation": math_formulation,
        "sql_snippets": sql_snippets,
        "charts": {
            "roc_curve": roc_curve_chart,
            "feature_iv": feature_iv_chart,
            "profit_curve": profit_curve_chart,
        },
        "tables": {
            "decile_capture": decile_capture,
            "woe_iv_summary": woe_iv_summary,
        },
        "dashboard": dashboard,
        "metadata": metadata,
        "generated_at": datetime.now(timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ"),
    }

    write_strict_json(payload, out_json)
    return payload


if __name__ == "__main__":
    project_root = Path(__file__).resolve().parents[2]
    default_csv = project_root / "data" / "case3_credit.csv"
    default_json = project_root / "data" / "case3_credit_risk.json"
    generate_credit_csv(default_csv)
    result = run_case3(default_csv, default_json)
    print(
        f"Case 3 complete: AUC={result['metadata']['roc_auc']:.4f} | "
        f"KS={result['metadata']['ks_statistic']:.4f} | "
        f"Optimal Cutoff={result['metadata']['optimal_cutoff_pct']:.2f}% | "
        f"Optimal Profit={_format_idr(result['metadata']['optimal_cutoff_profit_idr'])}"
    )
