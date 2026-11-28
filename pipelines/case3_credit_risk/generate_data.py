"""Deterministic synthetic fintech loan portfolio generator for Case Study 3."""

from __future__ import annotations

import csv
from pathlib import Path

import numpy as np

TOTAL_APPLICATIONS = 8_000
DEFAULT_SEED = 202603

CSV_COLUMNS: tuple[str, ...] = (
    "loan_id",
    "dti_ratio",
    "credit_utilization",
    "income_monthly_idr",
    "tenure_months",
    "past_due_count",
    "loan_amount_idr",
    "default_flag",
)


def generate_credit_csv(csv_path: Path, seed: int = DEFAULT_SEED) -> dict[str, int | float]:
    """Generate 8,000 synthetic fintech loan applications with calibrated default log-odds.

    Features reflect Indonesian consumer fintech underwriting attributes:
    - ``dti_ratio``: monthly debt-to-income ratio in [0.04, 0.85]
    - ``credit_utilization``: revolving credit utilization in [0.02, 0.98]
    - ``income_monthly_idr``: log-normal monthly net income in IDR
    - ``tenure_months``: employment / platform tenure in months [1, 120]
    - ``past_due_count``: prior 12-month delinquency count (0, 1, 2+)
    - ``loan_amount_idr``: approved loan principal in IDR scaled to borrower income
    - ``default_flag``: binary 12-month default indicator (~12-13% base rate)
    """
    rng = np.random.default_rng(seed)

    income_monthly_idr = np.round(
        np.clip(
            rng.lognormal(mean=np.log(7_500_000.0), sigma=0.48, size=TOTAL_APPLICATIONS),
            2_500_000.0,
            45_000_000.0,
        ),
        -4,
    )

    tenure_months = np.clip(
        np.round(rng.gamma(shape=2.1, scale=14.0, size=TOTAL_APPLICATIONS)),
        1,
        120,
    ).astype(int)

    dti_raw = rng.beta(2.6, 5.2, size=TOTAL_APPLICATIONS) - 0.03 * (
        (np.log(income_monthly_idr) - np.log(7_500_000.0)) / 0.48
    )
    dti_ratio = np.round(np.clip(dti_raw, 0.04, 0.85), 4)

    util_raw = rng.beta(2.4, 3.3, size=TOTAL_APPLICATIONS) + 0.12 * (dti_ratio - 0.33)
    credit_utilization = np.round(np.clip(util_raw, 0.02, 0.98), 4)

    delinq_rate = (
        0.12
        + 0.45 * np.maximum(credit_utilization - 0.42, 0.0)
        + 0.38 * np.maximum(dti_ratio - 0.35, 0.0)
    )
    past_due_count = np.clip(rng.poisson(delinq_rate), 0, 5).astype(int)

    loan_multiplier = rng.uniform(1.2, 3.2, size=TOTAL_APPLICATIONS)
    loan_amount_idr = np.clip(
        np.round(income_monthly_idr * loan_multiplier, -5),
        3_000_000.0,
        65_000_000.0,
    )

    # Interpretable log-odds driving ~12-13% base default rate and clear scorecard separation.
    log_inc_z = (np.log(income_monthly_idr) - np.log(7_500_000.0)) / 0.48
    dti_z = (dti_ratio - 0.33) / 0.15
    util_z = (credit_utilization - 0.42) / 0.18
    tenure_z = (tenure_months - 28.0) / 18.0
    past_due_capped = np.minimum(past_due_count, 3)

    logit_default = (
        -2.78
        + 0.72 * dti_z
        + 0.68 * util_z
        + 0.90 * past_due_capped
        - 0.44 * log_inc_z
        - 0.40 * tenure_z
    )
    prob_default = 1.0 / (1.0 + np.exp(-logit_default))
    default_flag = (rng.random(TOTAL_APPLICATIONS) < prob_default).astype(int)

    target = Path(csv_path)
    target.parent.mkdir(parents=True, exist_ok=True)
    with target.open("w", encoding="utf-8", newline="") as handle:
        writer = csv.writer(handle)
        writer.writerow(CSV_COLUMNS)
        for idx in range(TOTAL_APPLICATIONS):
            writer.writerow(
                [
                    f"LN-{idx + 1:06d}",
                    f"{float(dti_ratio[idx]):.4f}",
                    f"{float(credit_utilization[idx]):.4f}",
                    f"{float(income_monthly_idr[idx]):.2f}",
                    int(tenure_months[idx]),
                    int(past_due_count[idx]),
                    f"{float(loan_amount_idr[idx]):.2f}",
                    int(default_flag[idx]),
                ]
            )

    defaults = int(np.sum(default_flag))
    default_rate_pct = round(100.0 * defaults / TOTAL_APPLICATIONS, 2)
    return {
        "rows": TOTAL_APPLICATIONS,
        "defaults": defaults,
        "default_rate_pct": default_rate_pct,
    }


if __name__ == "__main__":
    project_root = Path(__file__).resolve().parents[2]
    out_csv = project_root / "data" / "case3_credit.csv"
    summary = generate_credit_csv(out_csv)
    print(f"Generated {out_csv}: {summary}")
