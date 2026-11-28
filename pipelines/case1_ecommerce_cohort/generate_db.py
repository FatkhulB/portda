"""Deterministic SQLite benchmark generator for Case Study 1 (E-Commerce Cohort Retention)."""

from __future__ import annotations

import calendar
import sqlite3
from contextlib import closing
from dataclasses import dataclass
from pathlib import Path
from typing import Sequence, TypeVar

import numpy as np

T = TypeVar("T")


@dataclass(frozen=True)
class ChannelSpec:
    """Calibrated acquisition channel parameters for survival and basket simulation."""

    name: str
    share: float
    weibull_scale: float
    weibull_shape: float
    repeat_order_lambda: float
    active_month_prob: float
    basket_log_mu: float
    basket_log_sigma: float
    discount_mean: float


CHANNEL_SPECS: tuple[ChannelSpec, ...] = (
    ChannelSpec(
        name="Referral",
        share=0.17,
        weibull_scale=8.6,
        weibull_shape=0.86,
        repeat_order_lambda=0.68,
        active_month_prob=0.88,
        basket_log_mu=12.82,
        basket_log_sigma=0.38,
        discount_mean=0.055,
    ),
    ChannelSpec(
        name="Organic",
        share=0.30,
        weibull_scale=7.5,
        weibull_shape=0.84,
        repeat_order_lambda=0.55,
        active_month_prob=0.86,
        basket_log_mu=12.74,
        basket_log_sigma=0.40,
        discount_mean=0.070,
    ),
    ChannelSpec(
        name="Paid Search",
        share=0.25,
        weibull_scale=4.0,
        weibull_shape=0.74,
        repeat_order_lambda=0.45,
        active_month_prob=0.84,
        basket_log_mu=12.66,
        basket_log_sigma=0.42,
        discount_mean=0.105,
    ),
    ChannelSpec(
        name="Paid Social",
        share=0.28,
        weibull_scale=1.92,
        weibull_shape=0.60,
        repeat_order_lambda=0.32,
        active_month_prob=0.80,
        basket_log_mu=12.52,
        basket_log_sigma=0.44,
        discount_mean=0.165,
    ),
)

REGIONS: tuple[str, ...] = (
    "Jabodetabek",
    "Surabaya & East Java",
    "Bandung & West Java",
    "Medan & Sumatra",
    "Other",
)
REGION_CDF: tuple[float, ...] = (0.46, 0.64, 0.80, 0.91, 1.00)

CATEGORIES: tuple[str, ...] = (
    "Skincare & Beauty",
    "Electronics & Accessories",
    "Home & Living",
    "Fashion & Apparel",
    "Health & Wellness",
)
CATEGORY_CDF: tuple[float, ...] = (0.26, 0.44, 0.64, 0.86, 1.00)

ITEM_COUNTS: tuple[int, ...] = (1, 2, 3)
ITEM_COUNT_CDF: tuple[float, ...] = (0.52, 0.86, 1.00)
QTY_CDF: tuple[float, ...] = (0.74, 0.94, 1.00)

COHORT_MONTHS: tuple[str, ...] = tuple(f"2025-{month:02d}" for month in range(1, 13))
COHORT_WEIGHTS: tuple[float, ...] = (
    0.072,
    0.074,
    0.078,
    0.080,
    0.082,
    0.084,
    0.086,
    0.086,
    0.088,
    0.088,
    0.092,
    0.090,
)

DDL_STATEMENTS: tuple[str, ...] = (
    """
    CREATE TABLE customers (
        customer_id INTEGER PRIMARY KEY,
        signup_date TEXT NOT NULL,
        cohort_month TEXT NOT NULL,
        channel TEXT NOT NULL,
        region TEXT NOT NULL
    )
    """,
    """
    CREATE TABLE orders (
        order_id INTEGER PRIMARY KEY,
        customer_id INTEGER NOT NULL,
        order_date TEXT NOT NULL,
        order_month TEXT NOT NULL,
        status TEXT NOT NULL,
        revenue_idr REAL NOT NULL,
        discount_idr REAL NOT NULL,
        FOREIGN KEY (customer_id) REFERENCES customers(customer_id)
    )
    """,
    """
    CREATE TABLE order_items (
        item_id INTEGER PRIMARY KEY,
        order_id INTEGER NOT NULL,
        category TEXT NOT NULL,
        qty INTEGER NOT NULL,
        unit_price_idr REAL NOT NULL,
        FOREIGN KEY (order_id) REFERENCES orders(order_id)
    )
    """,
    "CREATE INDEX idx_customers_cohort ON customers(cohort_month, channel)",
    "CREATE INDEX idx_orders_customer_status ON orders(customer_id, status, order_month)",
    "CREATE INDEX idx_orders_status_month ON orders(status, order_month)",
    "CREATE INDEX idx_order_items_order ON order_items(order_id)",
)


def _build_cdf(weights: Sequence[float]) -> tuple[float, ...]:
    """Normalize a sequence of weights into a cumulative probability tuple."""
    total = float(sum(weights))
    acc = 0.0
    cdf: list[float] = []
    for weight in weights[:-1]:
        acc += float(weight) / total
        cdf.append(acc)
    cdf.append(1.0)
    return tuple(cdf)


def _pick_cdf(u: float, items: Sequence[T], cdf: Sequence[float]) -> T:
    """Fast scalar selection from a discrete cumulative distribution."""
    for item, cutoff in zip(items, cdf):
        if u <= cutoff:
            return item
    return items[-1]


def _month_str(cohort_idx: int) -> str:
    """Convert zero-based month index (0..11) in 2025 into YYYY-MM format."""
    return f"2025-{cohort_idx + 1:02d}"


def _sample_order_items(
    rng: np.random.Generator,
    order_id: int,
    spec: ChannelSpec,
    next_item_id: int,
) -> tuple[list[tuple[int, int, str, int, float]], float, int]:
    """Generate 1-3 line items matching a calibrated log-normal order basket in IDR."""
    target_gross = float(np.exp(rng.normal(spec.basket_log_mu, spec.basket_log_sigma)))
    if target_gross < 75_000.0:
        target_gross = 75_000.0
    elif target_gross > 2_800_000.0:
        target_gross = 2_800_000.0

    n_items = _pick_cdf(float(rng.random()), ITEM_COUNTS, ITEM_COUNT_CDF)
    raw_weights = [float(rng.random()) + 0.15 for _ in range(n_items)]
    weight_sum = sum(raw_weights)

    items: list[tuple[int, int, str, int, float]] = []
    gross_total = 0.0
    for idx in range(n_items):
        category = _pick_cdf(float(rng.random()), CATEGORIES, CATEGORY_CDF)
        qty = _pick_cdf(float(rng.random()), ITEM_COUNTS, QTY_CDF)
        line_target = target_gross * (raw_weights[idx] / weight_sum)
        unit_price = round(max(25_000.0, line_target / qty), -2)
        gross_total += unit_price * qty
        items.append((next_item_id, order_id, category, qty, float(unit_price)))
        next_item_id += 1

    return items, float(round(gross_total, 2)), next_item_id


def _append_order(
    rng: np.random.Generator,
    orders_rows: list[tuple[int, int, str, str, str, float, float]],
    items_rows: list[tuple[int, int, str, int, float]],
    order_id: int,
    next_item_id: int,
    customer_id: int,
    order_date: str,
    order_month: str,
    status: str,
    spec: ChannelSpec,
) -> tuple[int, int]:
    """Create one order row plus its corresponding order_items rows."""
    line_items, gross_idr, next_item_id = _sample_order_items(rng, order_id, spec, next_item_id)
    disc_rate = float(rng.normal(spec.discount_mean, 0.025))
    disc_rate = max(0.0, min(0.35, disc_rate))
    discount_idr = float(round(gross_idr * disc_rate, -2))
    revenue_idr = float(round(max(10_000.0, gross_idr - discount_idr), 2))
    orders_rows.append(
        (order_id, customer_id, order_date, order_month, status, revenue_idr, discount_idr)
    )
    items_rows.extend(line_items)
    return order_id + 1, next_item_id


def build_ecommerce_db(
    db_path: Path,
    seed: int = 202601,
    n_customers: int = 2500,
) -> dict[str, int]:
    """Build a deterministic calibrated SQLite benchmark database for Case Study 1."""
    target = Path(db_path)
    target.parent.mkdir(parents=True, exist_ok=True)
    if target.exists():
        target.unlink()

    rng = np.random.default_rng(seed)
    channel_cdf = _build_cdf([spec.share for spec in CHANNEL_SPECS])
    cohort_cdf = _build_cdf(COHORT_WEIGHTS)
    cohort_indices = tuple(range(12))

    customers_rows: list[tuple[int, str, str, str, str]] = []
    orders_rows: list[tuple[int, int, str, str, str, float, float]] = []
    items_rows: list[tuple[int, int, str, int, float]] = []

    next_order_id = 1
    next_item_id = 1
    completed_orders = 0

    for customer_id in range(1, n_customers + 1):
        cohort_idx = _pick_cdf(float(rng.random()), cohort_indices, cohort_cdf)
        cohort_month = COHORT_MONTHS[cohort_idx]
        signup_day = int(rng.integers(1, 25))
        signup_date = f"{cohort_month}-{signup_day:02d}"

        spec = _pick_cdf(float(rng.random()), CHANNEL_SPECS, channel_cdf)
        region = _pick_cdf(float(rng.random()), REGIONS, REGION_CDF)
        customers_rows.append((customer_id, signup_date, cohort_month, spec.name, region))

        # Draw Weibull latent survival duration in integer months.
        u = max(1e-9, min(1.0 - 1e-9, float(rng.random())))
        latent_months = int(np.floor(spec.weibull_scale * ((-np.log(u)) ** (1.0 / spec.weibull_shape))))
        max_obs_offset = 11 - cohort_idx
        observed_horizon = min(latent_months, max_obs_offset)

        # M0 guaranteed completed order(s) so baseline retention equals 100.0%.
        m0_days_in_month = calendar.monthrange(2025, cohort_idx + 1)[1]
        m0_orders = 1 + int(rng.poisson(spec.repeat_order_lambda * 0.60))
        for order_idx in range(m0_orders):
            order_day = signup_day if order_idx == 0 else int(rng.integers(signup_day, m0_days_in_month + 1))
            order_date = f"{cohort_month}-{order_day:02d}"
            next_order_id, next_item_id = _append_order(
                rng,
                orders_rows,
                items_rows,
                next_order_id,
                next_item_id,
                customer_id,
                order_date,
                cohort_month,
                "completed",
                spec,
            )
            completed_orders += 1

        # Subsequent active months t = 1..observed_horizon.
        for offset in range(1, observed_horizon + 1):
            cal_idx = cohort_idx + offset
            order_month = _month_str(cal_idx)
            days_in_month = calendar.monthrange(2025, cal_idx + 1)[1]

            is_last_latent = latent_months <= max_obs_offset and offset == latent_months
            if is_last_latent or float(rng.random()) < spec.active_month_prob:
                month_orders = 1 + int(rng.poisson(spec.repeat_order_lambda))
                for _ in range(month_orders):
                    order_day = int(rng.integers(1, days_in_month + 1))
                    order_date = f"{order_month}-{order_day:02d}"
                    next_order_id, next_item_id = _append_order(
                        rng,
                        orders_rows,
                        items_rows,
                        next_order_id,
                        next_item_id,
                        customer_id,
                        order_date,
                        order_month,
                        "completed",
                        spec,
                    )
                    completed_orders += 1

            # Realistic ~6% cancelled/refunded noise orders excluded by SQL WHERE status='completed'.
            if float(rng.random()) < 0.085:
                bad_status = "cancelled" if float(rng.random()) < 0.68 else "refunded"
                order_day = int(rng.integers(1, days_in_month + 1))
                order_date = f"{order_month}-{order_day:02d}"
                next_order_id, next_item_id = _append_order(
                    rng,
                    orders_rows,
                    items_rows,
                    next_order_id,
                    next_item_id,
                    customer_id,
                    order_date,
                    order_month,
                    bad_status,
                    spec,
                )

        # Also allow small M0 cancelled/refunded noise after signup_day.
        if float(rng.random()) < 0.08:
            bad_status = "cancelled" if float(rng.random()) < 0.68 else "refunded"
            order_day = int(rng.integers(signup_day, m0_days_in_month + 1))
            order_date = f"{cohort_month}-{order_day:02d}"
            next_order_id, next_item_id = _append_order(
                rng,
                orders_rows,
                items_rows,
                next_order_id,
                next_item_id,
                customer_id,
                order_date,
                cohort_month,
                bad_status,
                spec,
            )

    with closing(sqlite3.connect(target)) as conn:
        with conn:
            for ddl in DDL_STATEMENTS:
                conn.execute(ddl)
            conn.executemany("INSERT INTO customers VALUES (?, ?, ?, ?, ?)", customers_rows)
            conn.executemany("INSERT INTO orders VALUES (?, ?, ?, ?, ?, ?, ?)", orders_rows)
            conn.executemany("INSERT INTO order_items VALUES (?, ?, ?, ?, ?)", items_rows)

    return {
        "customers": len(customers_rows),
        "orders": len(orders_rows),
        "completed_orders": completed_orders,
        "order_items": len(items_rows),
    }
