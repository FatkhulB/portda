"""Deterministic CSV experiment generator for Case Study 2 (A/B Pricing & Bundle Nudge)."""

from __future__ import annotations

import csv
from pathlib import Path

import numpy as np

TOTAL_SESSIONS = 24_000
TREATMENT_ALLOCATION = 0.50
DESKTOP_SHARE = 0.35

CSV_COLUMNS: tuple[str, ...] = (
    "session_id",
    "user_id",
    "variant",
    "device_tier",
    "pre_spend_30d",
    "converted",
    "revenue_idr",
    "page_latency_ms",
)


def generate_experiment_csv(csv_path: Path, seed: int = 202602) -> dict[str, int]:
    """Generate a 24,000-session A/B experiment CSV with correlated pre-spend covariate.

    Scenario: Free-shipping threshold adjustment (IDR 150k -> IDR 120k) + smart bundle nudge.
    - 50/50 randomized split across Control and Treatment.
    - ~65% Mobile / ~35% Desktop device stratification.
    - Gamma-distributed pre_spend_30d strongly correlated with post-experiment revenue (r >= 0.45)
      to enable >15% CUPED variance reduction without covariate leakage.
    - Consistent positive conversion & revenue lift across both device tiers (no Simpson reversal).
    - Page latency guardrail remains within <5 ms difference between arms.
    """
    rng = np.random.default_rng(seed)

    is_treatment = rng.random(TOTAL_SESSIONS) < TREATMENT_ALLOCATION
    is_desktop = rng.random(TOTAL_SESSIONS) < DESKTOP_SHARE

    # Pre-experiment covariate generated strictly prior to treatment effects.
    gamma_scale = np.where(is_desktop, 200_000.0, 155_000.0)
    pre_spend_30d = np.round(
        np.maximum(5_000.0, rng.gamma(shape=2.2, scale=gamma_scale, size=TOTAL_SESSIONS)),
        2,
    )
    z_pre = (pre_spend_30d - float(np.mean(pre_spend_30d))) / float(np.std(pre_spend_30d))

    # Logistic conversion propensity with positive treatment lift across both Mobile & Desktop.
    base_logit = np.where(is_desktop, -2.18, -2.55)
    conversion_logit = base_logit + 0.95 * z_pre + np.where(is_treatment, 0.24, 0.0)
    conversion_prob = 1.0 / (1.0 + np.exp(-conversion_logit))
    converted = (rng.random(TOTAL_SESSIONS) < conversion_prob).astype(int)

    # Conditional order revenue driven by pre-experiment spend, device tier, and bundle nudge lift.
    expected_aov = (
        (125_000.0 + 0.38 * pre_spend_30d + np.where(is_desktop, 35_000.0, 0.0))
        * np.where(is_treatment, 1.045, 1.0)
        * np.exp(rng.normal(0.0, 0.20, size=TOTAL_SESSIONS))
    )
    revenue_idr = np.where(converted == 1, np.round(expected_aov, -2), 0.0)

    # Latency guardrail: negligible UI badge rendering delta (<5 ms) between Control & Treatment.
    latency_mean = np.where(is_desktop, 235.0, 310.0) + np.where(is_treatment, 0.8, 0.0)
    latency_sd = np.where(is_desktop, 32.0, 42.0)
    page_latency_ms = np.round(
        np.clip(rng.normal(latency_mean, latency_sd, size=TOTAL_SESSIONS), 100.0, 1200.0),
        2,
    )

    user_order = rng.permutation(TOTAL_SESSIONS) + 1
    variants = np.where(is_treatment, "Treatment", "Control")
    devices = np.where(is_desktop, "Desktop", "Mobile")

    target = Path(csv_path)
    target.parent.mkdir(parents=True, exist_ok=True)
    with target.open("w", encoding="utf-8", newline="") as handle:
        writer = csv.writer(handle)
        writer.writerow(CSV_COLUMNS)
        for idx in range(TOTAL_SESSIONS):
            writer.writerow(
                [
                    f"SES-{idx + 1:06d}",
                    f"USR-{int(user_order[idx]):06d}",
                    str(variants[idx]),
                    str(devices[idx]),
                    f"{float(pre_spend_30d[idx]):.2f}",
                    int(converted[idx]),
                    f"{float(revenue_idr[idx]):.2f}",
                    f"{float(page_latency_ms[idx]):.2f}",
                ]
            )

    n_treatment = int(np.sum(is_treatment))
    n_control = TOTAL_SESSIONS - n_treatment
    return {
        "rows": TOTAL_SESSIONS,
        "control": n_control,
        "treatment": n_treatment,
    }


if __name__ == "__main__":
    project_root = Path(__file__).resolve().parents[2]
    out_csv = project_root / "data" / "case2_experiment.csv"
    summary = generate_experiment_csv(out_csv)
    print(f"Generated {out_csv}: {summary}")
