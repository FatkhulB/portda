"""Analytical pipeline for Case Study 1: Cohort Retention, RFM & Kaplan-Meier Survival LTV."""

from __future__ import annotations

import math
import sqlite3
from contextlib import closing
from datetime import datetime, timezone
from pathlib import Path
from typing import Any

from scipy.stats import norm

from pipelines.case1_ecommerce_cohort.generate_db import build_ecommerce_db
from pipelines.common.schema import write_strict_json

CHANNEL_ORDER: tuple[str, ...] = ("Referral", "Organic", "Paid Search", "Paid Social")
CHANNEL_CAC_IDR: dict[str, float] = {
    "Referral": 120_000.0,
    "Organic": 150_000.0,
    "Paid Search": 280_000.0,
    "Paid Social": 420_000.0,
}
RFM_SEGMENT_ORDER: tuple[str, ...] = ("Champions", "Loyal", "At Risk", "Hibernating")
QUARTER_ORDER: tuple[str, ...] = ("Q1", "Q2", "Q3", "Q4")
MONTHLY_DISCOUNT_RATE: float = 0.01
BENCHMARK_REVENUE_TARGET_IDR: float = 4_000_000_000.0
BENCHMARK_DISCOUNT_CAP_PCT: float = 12.0
BENCHMARK_M6_SURVIVAL_TARGET_PCT: float = 30.0

SNIPPET_TITLES: dict[str, str] = {
    "cohort_retention": "Monthly Cohort Retention Matrix (CTE + FIRST_VALUE)",
    "rfm_segments": "Customer RFM Quartile Segmentation (NTILE(4) + Window Share)",
    "channel_unit_economics": "Channel Unit Economics & Discount Leakage (CTE + Window Share)",
    "monthly_revenue_bridge": "Monthly GMV & MoM Revenue Bridge (LAG Window)",
}

QUERIES_PATH = Path(__file__).with_name("queries.sql")


def _ym_to_int(ym: str) -> int:
    """Convert YYYY-MM string to integer month index."""
    year_str, month_str = ym.split("-")
    return int(year_str) * 12 + int(month_str)


def _format_idr(amount: float) -> str:
    """Format Indonesian Rupiah amount cleanly for executive KPI cards."""
    if abs(amount) >= 1_000_000_000.0:
        return f"Rp {amount / 1_000_000_000.0:.2f}B"
    if abs(amount) >= 1_000_000.0:
        return f"Rp {amount / 1_000_000.0:.2f}M"
    return f"Rp {round(amount):,}"


def parse_named_queries(sql_path: Path = QUERIES_PATH) -> dict[str, str]:
    """Parse `-- @name: <block>` SQL blocks from queries.sql into an ordered dict."""
    blocks: dict[str, list[str]] = {}
    current_name: str | None = None
    for raw_line in sql_path.read_text(encoding="utf-8").splitlines():
        stripped = raw_line.strip()
        if stripped.startswith("-- @name:"):
            current_name = stripped.split(":", 1)[1].strip()
            blocks[current_name] = []
        elif current_name is not None:
            blocks[current_name].append(raw_line)

    return {name: "\n".join(lines).strip() for name, lines in blocks.items() if "\n".join(lines).strip()}


def _fetch_dicts(conn: sqlite3.Connection, sql: str) -> list[dict[str, Any]]:
    """Execute a SQL SELECT statement and return rows as dictionaries."""
    conn.row_factory = sqlite3.Row
    cursor = conn.execute(sql)
    return [dict(row) for row in cursor.fetchall()]


def _build_cohort_heatmap(cohort_rows: list[dict[str, Any]]) -> dict[str, Any]:
    """Assemble triangular cohort retention matrix with null for unobserved future cells."""
    cohorts = sorted({row["cohort_month"] for row in cohort_rows})
    if not cohorts:
        raise ValueError("cohort_retention query returned zero rows")

    max_cohort_int = max(_ym_to_int(c) for c in cohorts)
    lookup = {
        (row["cohort_month"], int(row["month_offset"])): float(row["retention_pct"])
        for row in cohort_rows
    }

    months = [f"M{m}" for m in range(12)]
    matrix: list[list[float | None]] = []
    for cohort in cohorts:
        cohort_int = _ym_to_int(cohort)
        max_obs_offset = max_cohort_int - cohort_int
        row_vals: list[float | None] = []
        for offset in range(12):
            if offset > max_obs_offset:
                row_vals.append(None)
            else:
                val = lookup.get((cohort, offset), 0.0)
                row_vals.append(round(float(val), 2))
        matrix.append(row_vals)

    return {"cohorts": cohorts, "months": months, "matrix": matrix}


def _compute_kaplan_meier_by_channel(
    conn: sqlite3.Connection,
) -> tuple[dict[str, Any], dict[str, float]]:
    """Compute right-censored Kaplan-Meier survival curves, Greenwood 95% CIs, and active ARPU."""
    study_end_ym_row = conn.execute(
        "SELECT MAX(order_month) FROM orders WHERE status = 'completed'"
    ).fetchone()
    if not study_end_ym_row or not study_end_ym_row[0]:
        raise ValueError("No completed orders found in database")
    study_end_int = _ym_to_int(str(study_end_ym_row[0]))

    customer_rows = conn.execute(
        """
        WITH last_completed AS (
            SELECT
                customer_id,
                MAX(order_month) AS last_order_month
            FROM orders
            WHERE status = 'completed'
            GROUP BY customer_id
        )
        SELECT
            c.customer_id,
            c.channel,
            c.cohort_month,
            COALESCE(lc.last_order_month, c.cohort_month) AS last_order_month
        FROM customers c
        LEFT JOIN last_completed lc
            ON lc.customer_id = c.customer_id
        """
    ).fetchall()

    records_by_channel: dict[str, list[tuple[int, int]]] = {ch: [] for ch in CHANNEL_ORDER}
    for _, channel, cohort_month, last_order_month in customer_rows:
        if channel not in records_by_channel:
            continue
        cohort_int = _ym_to_int(cohort_month)
        last_int = _ym_to_int(last_order_month)
        max_obs_offset = max(0, study_end_int - cohort_int)
        last_active_offset = max(0, min(max_obs_offset, last_int - cohort_int))

        if last_active_offset >= max_obs_offset:
            duration = min(11, max_obs_offset)
            event = 0  # Right-censored: still active through end of study window.
        else:
            duration = min(11, last_active_offset + 1)
            event = 1  # Churned in the month following last completed order.
        records_by_channel[channel].append((duration, event))

    z_crit = float(norm.ppf(0.975))
    months = [f"M{m}" for m in range(12)]
    channels_surv: dict[str, list[float]] = {}
    ci_low_map: dict[str, list[float]] = {}
    ci_high_map: dict[str, list[float]] = {}

    for channel in CHANNEL_ORDER:
        obs = records_by_channel[channel]
        s_vals: list[float] = [1.0]
        low_vals: list[float] = [1.0]
        high_vals: list[float] = [1.0]
        surv = 1.0
        greenwood_sum = 0.0

        for t in range(1, 12):
            n_at_risk = sum(1 for dur, _ in obs if dur >= t)
            d_events = sum(1 for dur, ev in obs if dur == t and ev == 1)

            if n_at_risk > 0:
                surv = surv * (1.0 - (d_events / n_at_risk))
                if d_events > 0 and (n_at_risk - d_events) > 0:
                    greenwood_sum += d_events / (n_at_risk * (n_at_risk - d_events))
                se = surv * math.sqrt(greenwood_sum) if n_at_risk > d_events else 0.0
            else:
                se = surv * math.sqrt(greenwood_sum)

            s_round = round(min(s_vals[-1], max(0.0, surv)), 4)
            ci_l = round(min(s_round, max(0.0, surv - z_crit * se)), 4)
            ci_h = round(max(s_round, min(1.0, surv + z_crit * se)), 4)
            s_vals.append(s_round)
            low_vals.append(ci_l)
            high_vals.append(ci_h)

        channels_surv[channel] = s_vals
        ci_low_map[channel] = low_vals
        ci_high_map[channel] = high_vals

    # Active-customer ARPU by (channel, month_offset) for Discounted Survival LTV.
    arpu_rows = conn.execute(
        """
        SELECT
            c.channel AS channel,
            (CAST(SUBSTR(o.order_month, 1, 4) AS INTEGER) - CAST(SUBSTR(c.cohort_month, 1, 4) AS INTEGER)) * 12
            + (CAST(SUBSTR(o.order_month, 6, 2) AS INTEGER) - CAST(SUBSTR(c.cohort_month, 6, 2) AS INTEGER)) AS month_offset,
            SUM(o.revenue_idr) AS net_revenue_idr,
            COUNT(DISTINCT o.customer_id) AS active_customers
        FROM orders o
        JOIN customers c ON c.customer_id = o.customer_id
        WHERE o.status = 'completed'
        GROUP BY c.channel, month_offset
        HAVING month_offset BETWEEN 0 AND 11
        """
    ).fetchall()

    arpu_lookup: dict[tuple[str, int], float] = {}
    channel_rev_sum: dict[str, float] = {ch: 0.0 for ch in CHANNEL_ORDER}
    channel_active_sum: dict[str, int] = {ch: 0 for ch in CHANNEL_ORDER}
    for channel, offset, rev, active in arpu_rows:
        if channel in channel_rev_sum and active and active > 0:
            arpu_lookup[(channel, int(offset))] = float(rev) / int(active)
            channel_rev_sum[channel] += float(rev)
            channel_active_sum[channel] += int(active)

    ltv_by_channel: dict[str, float] = {}
    for channel in CHANNEL_ORDER:
        fallback_arpu = (
            channel_rev_sum[channel] / channel_active_sum[channel]
            if channel_active_sum[channel] > 0
            else 0.0
        )
        disc_ltv = 0.0
        for t in range(12):
            arpu_t = arpu_lookup.get((channel, t), fallback_arpu)
            disc_ltv += (channels_surv[channel][t] * arpu_t) / ((1.0 + MONTHLY_DISCOUNT_RATE) ** t)
        ltv_by_channel[channel] = round(disc_ltv, 2)

    survival_chart = {
        "months": months,
        "channels": channels_surv,
        "ci_low": ci_low_map,
        "ci_high": ci_high_map,
    }
    return survival_chart, ltv_by_channel


def _build_dashboard(
    conn: sqlite3.Connection,
    total_customers: int,
    total_orders: int,
    total_completed_orders: int,
) -> dict[str, Any]:
    """Compute cross-filterable BI dashboard cubes strictly from SQLite tables."""
    total_line_items = int(conn.execute("SELECT COUNT(*) FROM order_items").fetchone()[0])
    categories = [
        str(row[0])
        for row in conn.execute(
            "SELECT DISTINCT category FROM order_items ORDER BY category"
        ).fetchall()
    ]

    channel_rank = {ch: idx for idx, ch in enumerate(CHANNEL_ORDER)}
    quarter_rank = {q: idx for idx, q in enumerate(QUARTER_ORDER)}
    rfm_rank = {seg: idx for idx, seg in enumerate(RFM_SEGMENT_ORDER)}

    fact_raw = _fetch_dicts(
        conn,
        """
        WITH order_gross AS (
            SELECT
                oi.order_id,
                SUM(oi.qty * oi.unit_price_idr) AS item_gross_total
            FROM order_items oi
            JOIN orders o ON o.order_id = oi.order_id
            WHERE o.status = 'completed'
            GROUP BY oi.order_id
        ),
        prorated_items AS (
            SELECT
                c.channel,
                CASE
                    WHEN CAST(SUBSTR(o.order_month, 6, 2) AS INTEGER) <= 3 THEN 'Q1'
                    WHEN CAST(SUBSTR(o.order_month, 6, 2) AS INTEGER) <= 6 THEN 'Q2'
                    WHEN CAST(SUBSTR(o.order_month, 6, 2) AS INTEGER) <= 9 THEN 'Q3'
                    ELSE 'Q4'
                END AS quarter,
                oi.category,
                o.order_id,
                oi.qty,
                (oi.qty * oi.unit_price_idr) AS gross_idr,
                o.revenue_idr * ((oi.qty * oi.unit_price_idr) / og.item_gross_total) AS net_idr,
                o.discount_idr * ((oi.qty * oi.unit_price_idr) / og.item_gross_total) AS disc_idr
            FROM order_items oi
            JOIN orders o ON o.order_id = oi.order_id
            JOIN order_gross og ON og.order_id = oi.order_id
            JOIN customers c ON c.customer_id = o.customer_id
            WHERE o.status = 'completed' AND og.item_gross_total > 0
        )
        SELECT
            channel,
            quarter,
            category,
            COUNT(DISTINCT order_id) AS orders,
            ROUND(SUM(net_idr), 2) AS net_revenue_idr,
            ROUND(SUM(gross_idr), 2) AS gross_revenue_idr,
            ROUND(SUM(disc_idr), 2) AS discount_idr,
            SUM(qty) AS units
        FROM prorated_items
        GROUP BY channel, quarter, category
        """,
    )
    fact_channel_quarter_cat = [
        {
            "channel": str(row["channel"]),
            "quarter": str(row["quarter"]),
            "category": str(row["category"]),
            "orders": int(row["orders"]),
            "net_revenue_idr": float(row["net_revenue_idr"]),
            "gross_revenue_idr": float(row["gross_revenue_idr"]),
            "discount_idr": float(row["discount_idr"]),
            "units": int(row["units"]),
        }
        for row in sorted(
            fact_raw,
            key=lambda r: (
                channel_rank.get(str(r["channel"]), 99),
                quarter_rank.get(str(r["quarter"]), 99),
                str(r["category"]),
            ),
        )
    ]

    monthly_raw = _fetch_dicts(
        conn,
        """
        SELECT
            o.order_month AS month,
            CASE
                WHEN CAST(SUBSTR(o.order_month, 6, 2) AS INTEGER) <= 3 THEN 'Q1'
                WHEN CAST(SUBSTR(o.order_month, 6, 2) AS INTEGER) <= 6 THEN 'Q2'
                WHEN CAST(SUBSTR(o.order_month, 6, 2) AS INTEGER) <= 9 THEN 'Q3'
                ELSE 'Q4'
            END AS quarter,
            c.channel AS channel,
            COUNT(*) AS orders,
            ROUND(SUM(o.revenue_idr), 2) AS net_revenue_idr,
            ROUND(SUM(o.discount_idr), 2) AS discount_idr,
            COUNT(DISTINCT o.customer_id) AS active_customers
        FROM orders o
        JOIN customers c ON c.customer_id = o.customer_id
        WHERE o.status = 'completed'
        GROUP BY o.order_month, c.channel
        """,
    )
    monthly_by_channel = [
        {
            "month": str(row["month"]),
            "quarter": str(row["quarter"]),
            "channel": str(row["channel"]),
            "orders": int(row["orders"]),
            "net_revenue_idr": float(row["net_revenue_idr"]),
            "discount_idr": float(row["discount_idr"]),
            "active_customers": int(row["active_customers"]),
        }
        for row in sorted(
            monthly_raw,
            key=lambda r: (str(r["month"]), channel_rank.get(str(r["channel"]), 99)),
        )
    ]

    rfm_raw = _fetch_dicts(
        conn,
        """
        WITH reference_date AS (
            SELECT MAX(order_date) AS snapshot_date
            FROM orders
            WHERE status = 'completed'
        ),
        customer_rfm AS (
            SELECT
                c.customer_id,
                c.channel,
                CAST(JULIANDAY(r.snapshot_date) - JULIANDAY(MAX(o.order_date)) AS INTEGER) AS recency_days,
                COUNT(o.order_id) AS frequency_orders,
                SUM(o.revenue_idr) AS monetary_idr
            FROM customers c
            JOIN orders o
                ON o.customer_id = c.customer_id
                AND o.status = 'completed'
            CROSS JOIN reference_date r
            GROUP BY c.customer_id, c.channel, r.snapshot_date
        ),
        rfm_scored AS (
            SELECT
                customer_id,
                channel,
                recency_days,
                frequency_orders,
                monetary_idr,
                NTILE(4) OVER (ORDER BY recency_days DESC, customer_id ASC) AS r_score,
                NTILE(4) OVER (ORDER BY frequency_orders ASC, monetary_idr ASC, customer_id ASC) AS f_score,
                NTILE(4) OVER (ORDER BY monetary_idr ASC, customer_id ASC) AS m_score
            FROM customer_rfm
        ),
        rfm_labeled AS (
            SELECT
                customer_id,
                channel,
                frequency_orders,
                monetary_idr,
                CASE
                    WHEN r_score = 4 AND f_score >= 3 AND m_score >= 3 THEN 'Champions'
                    WHEN r_score >= 3 AND (f_score >= 2 OR m_score >= 2) THEN 'Loyal'
                    WHEN r_score <= 2 AND (f_score >= 3 OR m_score >= 3) THEN 'At Risk'
                    ELSE 'Hibernating'
                END AS segment
            FROM rfm_scored
        )
        SELECT
            channel,
            segment,
            COUNT(*) AS customers,
            ROUND(SUM(monetary_idr), 2) AS revenue_idr,
            ROUND(AVG(frequency_orders), 2) AS avg_orders,
            ROUND(AVG(monetary_idr), 2) AS avg_spend_idr
        FROM rfm_labeled
        GROUP BY channel, segment
        """,
    )
    rfm_by_channel = [
        {
            "channel": str(row["channel"]),
            "segment": str(row["segment"]),
            "customers": int(row["customers"]),
            "revenue_idr": float(row["revenue_idr"]),
            "avg_orders": float(row["avg_orders"]),
            "avg_spend_idr": float(row["avg_spend_idr"]),
        }
        for row in sorted(
            rfm_raw,
            key=lambda r: (
                channel_rank.get(str(r["channel"]), 99),
                rfm_rank.get(str(r["segment"]), 99),
            ),
        )
    ]

    region_raw = _fetch_dicts(
        conn,
        """
        WITH completed_cust AS (
            SELECT
                customer_id,
                COUNT(*) AS orders,
                SUM(revenue_idr) AS net_revenue_idr
            FROM orders
            WHERE status = 'completed'
            GROUP BY customer_id
        )
        SELECT
            c.region,
            c.channel,
            COUNT(*) AS customers,
            COALESCE(SUM(cc.orders), 0) AS orders,
            ROUND(COALESCE(SUM(cc.net_revenue_idr), 0.0), 2) AS net_revenue_idr
        FROM customers c
        LEFT JOIN completed_cust cc ON cc.customer_id = c.customer_id
        GROUP BY c.region, c.channel
        """,
    )
    region_summary = [
        {
            "region": str(row["region"]),
            "channel": str(row["channel"]),
            "customers": int(row["customers"]),
            "orders": int(row["orders"]),
            "net_revenue_idr": float(row["net_revenue_idr"]),
        }
        for row in sorted(
            region_raw,
            key=lambda r: (str(r["region"]), channel_rank.get(str(r["channel"]), 99)),
        )
    ]

    funnel_raw = _fetch_dicts(
        conn,
        """
        WITH completed_counts AS (
            SELECT
                customer_id,
                COUNT(*) AS completed_orders
            FROM orders
            WHERE status = 'completed'
            GROUP BY customer_id
        )
        SELECT
            c.channel,
            COUNT(*) AS customers,
            SUM(CASE WHEN COALESCE(cc.completed_orders, 0) >= 1 THEN 1 ELSE 0 END) AS buyers_1plus,
            SUM(CASE WHEN COALESCE(cc.completed_orders, 0) >= 2 THEN 1 ELSE 0 END) AS buyers_2plus,
            SUM(CASE WHEN COALESCE(cc.completed_orders, 0) >= 3 THEN 1 ELSE 0 END) AS buyers_3plus,
            SUM(CASE WHEN COALESCE(cc.completed_orders, 0) >= 5 THEN 1 ELSE 0 END) AS buyers_5plus
        FROM customers c
        LEFT JOIN completed_counts cc ON cc.customer_id = c.customer_id
        GROUP BY c.channel
        """,
    )
    funnel_by_channel = [
        {
            "channel": str(row["channel"]),
            "customers": int(row["customers"]),
            "buyers_1plus": int(row["buyers_1plus"]),
            "buyers_2plus": int(row["buyers_2plus"]),
            "buyers_3plus": int(row["buyers_3plus"]),
            "buyers_5plus": int(row["buyers_5plus"]),
        }
        for row in sorted(
            funnel_raw,
            key=lambda r: channel_rank.get(str(r["channel"]), 99),
        )
    ]

    return {
        "total_records": {
            "customers": total_customers,
            "orders": total_orders,
            "completed_orders": total_completed_orders,
            "line_items": total_line_items,
        },
        "channels": list(CHANNEL_ORDER),
        "quarters": list(QUARTER_ORDER),
        "categories": categories,
        "fact_channel_quarter_cat": fact_channel_quarter_cat,
        "monthly_by_channel": monthly_by_channel,
        "rfm_by_channel": rfm_by_channel,
        "region_summary": region_summary,
        "funnel_by_channel": funnel_by_channel,
        "benchmarks": {
            "revenue_target_idr": BENCHMARK_REVENUE_TARGET_IDR,
            "discount_cap_pct": BENCHMARK_DISCOUNT_CAP_PCT,
            "m6_survival_target_pct": BENCHMARK_M6_SURVIVAL_TARGET_PCT,
        },
    }


def run_case1(db_path: Path, out_json: Path) -> dict[str, Any]:
    """Execute Case Study 1 SQL & Survival Analysis pipeline and write strict JSON."""
    db_file = Path(db_path)
    if not db_file.exists():
        raise FileNotFoundError(f"SQLite database not found: {db_file}")

    named_queries = parse_named_queries(QUERIES_PATH)
    required_queries = (
        "cohort_retention",
        "rfm_segments",
        "channel_unit_economics",
        "monthly_revenue_bridge",
    )
    for q_name in required_queries:
        if q_name not in named_queries:
            raise KeyError(f"Missing required query block '{q_name}' in {QUERIES_PATH}")

    with closing(sqlite3.connect(db_file)) as conn:
        cohort_rows = _fetch_dicts(conn, named_queries["cohort_retention"])
        rfm_rows_raw = _fetch_dicts(conn, named_queries["rfm_segments"])
        channel_rows_raw = _fetch_dicts(conn, named_queries["channel_unit_economics"])
        monthly_rows = _fetch_dicts(conn, named_queries["monthly_revenue_bridge"])

        order_audit = conn.execute(
            """
            SELECT
                COUNT(*) AS total_orders,
                SUM(CASE WHEN status = 'completed' THEN 1 ELSE 0 END) AS completed_orders,
                SUM(CASE WHEN status IN ('cancelled', 'refunded') THEN 1 ELSE 0 END) AS excluded_orders
            FROM orders
            """
        ).fetchone()
        total_customers = int(conn.execute("SELECT COUNT(*) FROM customers").fetchone()[0])

        survival_chart, ltv_by_channel = _compute_kaplan_meier_by_channel(conn)
        dashboard = _build_dashboard(
            conn=conn,
            total_customers=total_customers,
            total_orders=int(order_audit[0]),
            total_completed_orders=int(order_audit[1]),
        )

    cohort_heatmap = _build_cohort_heatmap(cohort_rows)

    # Order RFM segments consistently for Pareto chart and summary table.
    rfm_by_seg = {row["segment"]: row for row in rfm_rows_raw}
    ordered_rfm = [rfm_by_seg[seg] for seg in RFM_SEGMENT_ORDER if seg in rfm_by_seg]

    rfm_pareto = {
        "segments": [row["segment"] for row in ordered_rfm],
        "customer_share_pct": [float(row["customer_share_pct"]) for row in ordered_rfm],
        "revenue_share_pct": [float(row["revenue_share_pct"]) for row in ordered_rfm],
        "avg_ltv_idr": [float(row["avg_ltv_idr"]) for row in ordered_rfm],
    }
    rfm_summary = [
        {
            "segment": row["segment"],
            "customers": int(row["customers"]),
            "customer_share_pct": float(row["customer_share_pct"]),
            "revenue_share_pct": float(row["revenue_share_pct"]),
            "avg_recency_days": float(row["avg_recency_days"]),
            "avg_orders": float(row["avg_orders"]),
        }
        for row in ordered_rfm
    ]

    monthly_revenue = {
        "months": [row["order_month"] for row in monthly_rows],
        "revenue_idr": [float(row["net_revenue_idr"]) for row in monthly_rows],
        "orders": [int(row["completed_orders"]) for row in monthly_rows],
    }

    channel_by_name = {row["channel"]: row for row in channel_rows_raw}
    channel_economics: list[dict[str, Any]] = []
    blended_ltv_num = 0.0
    blended_cac_num = 0.0
    for channel in CHANNEL_ORDER:
        row = channel_by_name[channel]
        customers_n = int(row["customers"])
        m6_surv_pct = round(100.0 * survival_chart["channels"][channel][6], 2)
        ltv_12m = float(ltv_by_channel[channel])
        cac_idr = float(CHANNEL_CAC_IDR[channel])
        ltv_cac_ratio = round(ltv_12m / cac_idr, 2)
        blended_ltv_num += ltv_12m * customers_n
        blended_cac_num += cac_idr * customers_n

        channel_economics.append(
            {
                "channel": channel,
                "customers": customers_n,
                "repeat_rate_pct": float(row["repeat_rate_pct"]),
                "m6_survival_pct": m6_surv_pct,
                "ltv_12m_idr": ltv_12m,
                "cac_idr": cac_idr,
                "ltv_cac_ratio": ltv_cac_ratio,
            }
        )

    total_completed_orders = int(order_audit[1])
    total_excluded_orders = int(order_audit[2])
    total_net_revenue_idr = sum(monthly_revenue["revenue_idr"])
    blended_ltv_idr = round(blended_ltv_num / total_customers, 2)
    blended_cac_idr = round(blended_cac_num / total_customers, 2)
    blended_ltv_cac = round(blended_ltv_idr / blended_cac_idr, 2)

    ref_m6 = round(100.0 * survival_chart["channels"]["Referral"][6], 1)
    soc_m6 = round(100.0 * survival_chart["channels"]["Paid Social"][6], 1)
    m6_gap_pp = round(ref_m6 - soc_m6, 1)

    ref_m1 = round(100.0 * survival_chart["channels"]["Referral"][1], 1)
    soc_m1 = round(100.0 * survival_chart["channels"]["Paid Social"][1], 1)

    champ_rev_share = float(rfm_by_seg.get("Champions", {}).get("revenue_share_pct", 0.0))
    loyal_rev_share = float(rfm_by_seg.get("Loyal", {}).get("revenue_share_pct", 0.0))
    top2_rev_share = round(champ_rev_share + loyal_rev_share, 1)
    top2_cust_share = round(
        float(rfm_by_seg.get("Champions", {}).get("customer_share_pct", 0.0))
        + float(rfm_by_seg.get("Loyal", {}).get("customer_share_pct", 0.0)),
        1,
    )

    at_risk_row = rfm_by_seg.get("At Risk", {})
    at_risk_customers = int(at_risk_row.get("customers", 0))
    at_risk_avg_ltv = float(at_risk_row.get("avg_ltv_idr", 0.0))
    paid_social_row = channel_by_name["Paid Social"]
    paid_social_econ = next(r for r in channel_economics if r["channel"] == "Paid Social")
    referral_econ = next(r for r in channel_economics if r["channel"] == "Referral")

    kpis = [
        {
            "label": "Completed Net Revenue",
            "value": _format_idr(total_net_revenue_idr),
            "delta": f"{total_completed_orders:,} orders",
            "detail": (
                f"{total_customers:,} customers across 12 cohorts; "
                f"SQL WHERE status='completed' filtered {total_excluded_orders:,} cancelled/refunded orders"
            ),
        },
        {
            "label": "M6 Survival: Referral vs Paid Social",
            "value": f"{ref_m6:.1f}% vs {soc_m6:.1f}%",
            "delta": f"+{m6_gap_pp:.1f} pp gap",
            "detail": (
                f"Kaplan-Meier right-censored survival at month 6; "
                f"Paid Social loses {100.0 - soc_m1:.1f}% by M1 vs {100.0 - ref_m1:.1f}% for Referral"
            ),
        },
        {
            "label": "Top-2 RFM Revenue Share",
            "value": f"{top2_rev_share:.1f}%",
            "delta": f"from {top2_cust_share:.1f}% buyers",
            "detail": "Champions + Loyal segments drive concentrated net revenue via NTILE(4) RFM scoring",
        },
        {
            "label": "Blended 12M Survival LTV",
            "value": _format_idr(blended_ltv_idr),
            "delta": f"{blended_ltv_cac:.2f}x LTV:CAC",
            "detail": (
                f"Discounted at r=1.0%/mo; Referral reaches {referral_econ['ltv_cac_ratio']:.2f}x "
                f"vs Paid Social at {paid_social_econ['ltv_cac_ratio']:.2f}x"
            ),
        },
    ]

    math_formulation = [
        r"\hat{S}_c(t) = \prod_{j=1}^{t}\left(1 - \frac{d_{c,j}}{n_{c,j}}\right), \quad \hat{S}_c(0) = 1.0",
        r"\widehat{\mathrm{Var}}(\hat{S}_c(t)) = \hat{S}_c(t)^2 \sum_{j=1}^{t}\frac{d_{c,j}}{n_{c,j}(n_{c,j} - d_{c,j})}, \quad \mathrm{CI}_{95\%} = \mathrm{clip}\!\left(\hat{S}_c(t) \pm z_{0.975}\mathrm{SE}_c(t),\,0,\,1\right)",
        r"\mathrm{LTV}_c = \sum_{t=0}^{11} \frac{\hat{S}_c(t)\cdot \mathrm{ARPU}_{c,\mathrm{active}}(t)}{(1 + r)^t}, \quad r = 0.01\text{ / month}",
        r"\mathrm{Retention}_{m,k} = \frac{\mathrm{ActiveCustomers}_{m,k}}{N_m}\times 100\%, \quad \mathrm{RFM}_i = \mathrm{NTILE}_4(R_i, F_i, M_i)",
    ]

    sql_snippets = [
        {
            "title": SNIPPET_TITLES.get(q_name, q_name),
            "sql": named_queries[q_name],
        }
        for q_name in required_queries
    ]

    business_recommendations = [
        (
            f"Reallocate 25-30% of Paid Social acquisition spend (LTV:CAC {paid_social_econ['ltv_cac_ratio']:.2f}x, "
            f"M6 survival {soc_m6:.1f}%, discount rate {paid_social_row['discount_rate_pct']:.1f}%) "
            f"toward Referral incentives ({referral_econ['ltv_cac_ratio']:.2f}x LTV:CAC, M6 survival {ref_m6:.1f}%)."
        ),
        (
            f"Deploy automated Day-14 and Day-28 onboarding triggers for Paid Social first-time buyers "
            f"to curb the M1 churn cliff ({100.0 - soc_m1:.1f}% drop before M1) using bundle-value perks instead of margin-eroding flat vouchers."
        ),
        (
            f"Launch a targeted CRM win-back sequence for {at_risk_customers:,} At-Risk customers "
            f"(avg historical spend {_format_idr(at_risk_avg_ltv)}); reactivating 15% recovers "
            f"~{_format_idr(0.15 * at_risk_customers * at_risk_avg_ltv * 0.4)} in high-probability repeat GMV."
        ),
        (
            "Evaluate channel expansion strictly via censored Kaplan-Meier LTV rather than raw cohort M1/M3 "
            "averages so newly acquired cohorts do not bias payback forecasts downward."
        ),
    ]

    payload: dict[str, Any] = {
        "id": "case-1",
        "slug": "ecommerce-cohort-survival",
        "number": "01",
        "title": "E-Commerce Cohort Retention, RFM & Kaplan-Meier Survival LTV",
        "subtitle": "SQLite CTE/Window Diagnostics, Right-Censored Survival Curves & Channel Payback Economics",
        "domain": "E-Commerce Retention & Revenue Analytics",
        "math_methods": [
            "Kaplan-Meier Survival Analysis",
            "Greenwood 95% Confidence Intervals",
            "Discounted Survival LTV",
            "RFM Quartile Segmentation (NTILE)",
            "Cohort Retention Matrix",
        ],
        "tools": ["Python", "SQLite", "SQL (CTE + Window Functions)", "NumPy", "SciPy"],
        "data_provenance": "Statistically Calibrated Synthetic Benchmark",
        "data_source_mode": "synthetic_calibrated",
        "executive_summary": (
            f"Analysis of {total_customers:,} customers and {total_completed_orders:,} completed orders "
            f"({_format_idr(total_net_revenue_idr)} net revenue across 12 cohorts) reveals a {m6_gap_pp:.1f} pp "
            f"M6 survival advantage for Referral ({ref_m6:.1f}%) over Paid Social ({soc_m6:.1f}%). "
            f"Top-2 RFM segments generate {top2_rev_share:.1f}% of net revenue from {top2_cust_share:.1f}% of buyers, "
            f"while discounted 12M Survival LTV reaches {_format_idr(blended_ltv_idr)} ({blended_ltv_cac:.2f}x blended LTV:CAC)."
        ),
        "business_problem": (
            "Growth and CRM leadership observed rising paid acquisition volume alongside stagnating repeat GMV, "
            "with naive retention averages distorted by recent cohorts having shorter observation windows. "
            "This study isolates true channel survival under right-censoring, quantifies discount leakage, "
            "and links RFM behavioral tiers to 12-month discounted LTV:CAC unit economics."
        ),
        "methodology_steps": [
            "Ingest relational customers, orders, and order_items tables in SQLite and exclude cancelled/refunded transactions.",
            "Compute M0-M11 cohort retention matrices using SQL CTEs and FIRST_VALUE window normalization.",
            "Segment active buyers into Champions, Loyal, At Risk, and Hibernating tiers via SQL NTILE(4) RFM scoring.",
            "Estimate right-censored Kaplan-Meier survival curves and Greenwood 95% confidence bounds per acquisition channel.",
            "Integrate survival probabilities with active monthly ARPU at r=1.0%/mo to benchmark 12M LTV against channel CAC.",
        ],
        "kpis": kpis,
        "business_recommendations": business_recommendations,
        "math_formulation": math_formulation,
        "sql_snippets": sql_snippets,
        "charts": {
            "survival_curves": survival_chart,
            "cohort_heatmap": cohort_heatmap,
            "rfm_pareto": rfm_pareto,
            "monthly_revenue": monthly_revenue,
        },
        "tables": {
            "channel_economics": channel_economics,
            "rfm_summary": rfm_summary,
        },
        "dashboard": dashboard,
        "generated_at": datetime.now(timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ"),
    }

    write_strict_json(payload, out_json)
    return payload


if __name__ == "__main__":
    project_root = Path(__file__).resolve().parents[2]
    default_db = project_root / "data" / "case1_ecommerce.sqlite"
    default_json = project_root / "data" / "case1_ecommerce.json"
    build_ecommerce_db(default_db)
    result = run_case1(default_db, default_json)
    print(f"Case 1 complete: {result['kpis'][0]['value']} ({result['kpis'][1]['value']})")
