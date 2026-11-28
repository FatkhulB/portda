-- @name: cohort_retention
WITH cohort_sizes AS (
    SELECT
        cohort_month,
        COUNT(*) AS cohort_size
    FROM customers
    GROUP BY cohort_month
),
completed_orders AS (
    SELECT
        c.cohort_month,
        o.customer_id,
        (CAST(SUBSTR(o.order_month, 1, 4) AS INTEGER) - CAST(SUBSTR(c.cohort_month, 1, 4) AS INTEGER)) * 12
        + (CAST(SUBSTR(o.order_month, 6, 2) AS INTEGER) - CAST(SUBSTR(c.cohort_month, 6, 2) AS INTEGER)) AS month_offset
    FROM orders o
    JOIN customers c ON c.customer_id = o.customer_id
    WHERE o.status = 'completed'
),
cohort_activity AS (
    SELECT
        cohort_month,
        month_offset,
        COUNT(DISTINCT customer_id) AS active_customers
    FROM completed_orders
    WHERE month_offset BETWEEN 0 AND 11
    GROUP BY cohort_month, month_offset
)
SELECT
    ca.cohort_month,
    ca.month_offset,
    cs.cohort_size,
    ca.active_customers,
    FIRST_VALUE(ca.active_customers) OVER (
        PARTITION BY ca.cohort_month
        ORDER BY ca.month_offset
    ) AS m0_active_customers,
    ROUND(100.0 * ca.active_customers / cs.cohort_size, 2) AS retention_pct
FROM cohort_activity ca
JOIN cohort_sizes cs ON cs.cohort_month = ca.cohort_month
ORDER BY ca.cohort_month, ca.month_offset;

-- @name: rfm_segments
WITH reference_date AS (
    SELECT MAX(order_date) AS snapshot_date
    FROM orders
    WHERE status = 'completed'
),
customer_rfm AS (
    SELECT
        c.customer_id,
        CAST(JULIANDAY(r.snapshot_date) - JULIANDAY(MAX(o.order_date)) AS INTEGER) AS recency_days,
        COUNT(o.order_id) AS frequency_orders,
        SUM(o.revenue_idr) AS monetary_idr
    FROM customers c
    JOIN orders o
        ON o.customer_id = c.customer_id
        AND o.status = 'completed'
    CROSS JOIN reference_date r
    GROUP BY c.customer_id, r.snapshot_date
),
rfm_scored AS (
    SELECT
        customer_id,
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
        recency_days,
        frequency_orders,
        monetary_idr,
        CASE
            WHEN r_score = 4 AND f_score >= 3 AND m_score >= 3 THEN 'Champions'
            WHEN r_score >= 3 AND (f_score >= 2 OR m_score >= 2) THEN 'Loyal'
            WHEN r_score <= 2 AND (f_score >= 3 OR m_score >= 3) THEN 'At Risk'
            ELSE 'Hibernating'
        END AS segment
    FROM rfm_scored
),
segment_agg AS (
    SELECT
        segment,
        COUNT(*) AS customers,
        ROUND(AVG(recency_days), 1) AS avg_recency_days,
        ROUND(AVG(frequency_orders), 2) AS avg_orders,
        ROUND(AVG(monetary_idr), 2) AS avg_ltv_idr,
        ROUND(SUM(monetary_idr), 2) AS segment_revenue_idr
    FROM rfm_labeled
    GROUP BY segment
)
SELECT
    segment,
    customers,
    ROUND(100.0 * customers / SUM(customers) OVER (), 2) AS customer_share_pct,
    ROUND(100.0 * segment_revenue_idr / SUM(segment_revenue_idr) OVER (), 2) AS revenue_share_pct,
    avg_recency_days,
    avg_orders,
    avg_ltv_idr,
    segment_revenue_idr
FROM segment_agg
ORDER BY segment_revenue_idr DESC;

-- @name: channel_unit_economics
WITH completed_customer_orders AS (
    SELECT
        customer_id,
        COUNT(order_id) AS completed_orders,
        SUM(revenue_idr) AS net_revenue_idr,
        SUM(discount_idr) AS discount_idr
    FROM orders
    WHERE status = 'completed'
    GROUP BY customer_id
),
customer_orders AS (
    SELECT
        c.customer_id,
        c.channel,
        COALESCE(o.completed_orders, 0) AS completed_orders,
        COALESCE(o.net_revenue_idr, 0.0) AS net_revenue_idr,
        COALESCE(o.discount_idr, 0.0) AS discount_idr
    FROM customers c
    LEFT JOIN completed_customer_orders o
        ON o.customer_id = c.customer_id
),
channel_agg AS (
    SELECT
        channel,
        COUNT(*) AS customers,
        SUM(completed_orders) AS completed_orders,
        ROUND(100.0 * SUM(CASE WHEN completed_orders >= 2 THEN 1 ELSE 0 END) / COUNT(*), 2) AS repeat_rate_pct,
        ROUND(SUM(net_revenue_idr) / NULLIF(SUM(completed_orders), 0), 2) AS aov_idr,
        ROUND(SUM(net_revenue_idr), 2) AS total_net_revenue_idr,
        ROUND(
            100.0 * SUM(discount_idr)
            / NULLIF(SUM(net_revenue_idr + discount_idr), 0),
            2
        ) AS discount_rate_pct,
        ROUND(SUM(net_revenue_idr) / COUNT(*), 2) AS realized_12m_rev_per_customer_idr
    FROM customer_orders
    GROUP BY channel
)
SELECT
    channel,
    customers,
    completed_orders,
    repeat_rate_pct,
    aov_idr,
    total_net_revenue_idr,
    discount_rate_pct,
    realized_12m_rev_per_customer_idr,
    ROUND(100.0 * total_net_revenue_idr / SUM(total_net_revenue_idr) OVER (), 2) AS revenue_share_pct
FROM channel_agg
ORDER BY realized_12m_rev_per_customer_idr DESC;

-- @name: monthly_revenue_bridge
WITH monthly_metrics AS (
    SELECT
        order_month,
        COUNT(*) AS completed_orders,
        COUNT(DISTINCT customer_id) AS active_customers,
        ROUND(SUM(revenue_idr), 2) AS net_revenue_idr,
        ROUND(SUM(revenue_idr + discount_idr), 2) AS gross_gmv_idr
    FROM orders
    WHERE status = 'completed'
    GROUP BY order_month
),
lagged_metrics AS (
    SELECT
        order_month,
        completed_orders,
        active_customers,
        net_revenue_idr,
        gross_gmv_idr,
        LAG(net_revenue_idr) OVER (ORDER BY order_month) AS prev_net_revenue_idr,
        LAG(completed_orders) OVER (ORDER BY order_month) AS prev_completed_orders
    FROM monthly_metrics
)
SELECT
    order_month,
    completed_orders,
    active_customers,
    net_revenue_idr,
    gross_gmv_idr,
    COALESCE(prev_net_revenue_idr, net_revenue_idr) AS prev_net_revenue_idr,
    ROUND(net_revenue_idr - COALESCE(prev_net_revenue_idr, net_revenue_idr), 2) AS mom_revenue_delta_idr,
    ROUND(
        CASE
            WHEN prev_net_revenue_idr IS NULL OR prev_net_revenue_idr = 0 THEN 0.0
            ELSE 100.0 * (net_revenue_idr - prev_net_revenue_idr) / prev_net_revenue_idr
        END,
        2
    ) AS mom_revenue_pct,
    completed_orders - COALESCE(prev_completed_orders, completed_orders) AS mom_order_delta
FROM lagged_metrics
ORDER BY order_month;
