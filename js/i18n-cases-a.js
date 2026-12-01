/*
 * Case study copy (EN / ID) for cases 1 & 2.
 * Grounded storytelling (/writing-shape + /teach): every technical concept is introduced
 * in plain everyday language before later sections lean on it.
 * Every numeric figure quoted here matches data/portfolio_data.json verbatim.
 */
(function (global) {
  "use strict";

  global.PortfolioI18nCases = global.PortfolioI18nCases || {};

  /* ------------------------------------------------------------------ */
  /* CASE 1 - E-Commerce Cohort Retention, RFM & Kaplan-Meier Survival   */
  /* ------------------------------------------------------------------ */
  global.PortfolioI18nCases["ecommerce-cohort-survival"] = {
    en: {
      title: "E-Commerce Cohort Retention, RFM & Kaplan-Meier Survival LTV",
      subtitle: "SQLite CTE/Window Diagnostics, Right-Censored Survival Curves & Channel Payback Economics",
      domain: "E-Commerce Retention & Revenue Analytics",
      card_hook:
        "Why rising ad spend failed to grow repeat sales — and how shifting budget from paid social to referrals multiplies customer payback.",
      dashboard_badge: "3 Dashboard Views · 3 Live Filters",

      background_story: {
        situation:
          "Over 12 months, an Indonesian online retailer acquired 2,500 buyers across four marketing channels — Referral, Organic search, Paid Search, and Paid Social — generating Rp 3.65B in completed net sales across 11,086 orders. Monthly sales grew steadily on paper from Rp 74.67M in January to Rp 495.20M in December, so top-line dashboards looked healthy.",
        challenge:
          "Behind that headline growth, Growth and CRM leads spotted a worrying crack: the company kept pouring money into paid social ads, yet repeat purchases were barely moving. Worse, their simple monthly retention spreadsheet treated shoppers who signed up in November or December — who had only been around for a few weeks — the same as January signups, dragging overall averages down and hiding which channels truly kept customers coming back.",
        business_impact:
          "Without separating fair long-term retention from incomplete recent signups (what statisticians call right-censoring), the marketing team risked keeping heavy spend on Paid Social — where acquiring one buyer costs Rp 420,000, discounts eat 16.5% of gross price, and nearly half of buyers vanish before month one — while underfunding Referral, where acquisition costs Rp 120,000 and buyers return for months.",
        objective:
          "This study cleans out cancelled and refunded noise in SQLite, measures fair month-by-month customer survival for each channel, groups shoppers by buying habits (recency, frequency, and spend, known as RFM), and compares each channel's 12-month discounted lifetime value against its acquisition cost (LTV:CAC) so leadership can reallocate budget with clear rupiah evidence."
      },

      problem_questions: [
        {
          code: "Q1",
          question: "Which acquisition channel actually keeps buyers returning after their first order?",
          why_it_matters:
            "A cheap first click loses money if shoppers disappear after one discounted checkout, whereas loyal channels compound revenue every month."
        },
        {
          code: "Q2",
          question: "How concentrated is net revenue across customer loyalty groups?",
          why_it_matters:
            "Knowing whether a small core of repeat buyers drives most revenue tells CRM where retention effort pays back fastest."
        },
        {
          code: "Q3",
          question: "Do Paid Social buyers pay back their acquisition cost and heavy voucher discounts?",
          why_it_matters:
            "Comparing 12-month survival revenue against per-buyer marketing cost exposes which channels earn their budget and which leak margin."
        },
        {
          code: "Q4",
          question: "Which slipping customers offer the quickest win-back recovery in rupiah?",
          why_it_matters:
            "Winning back once-loyal shoppers who have gone quiet costs far less than buying cold traffic from ads."
        }
      ],

      data_prep_steps: [
        {
          title: "Filter out cancelled and refunded orders",
          detail:
            "Joined customers, orders, and order_items in SQLite and applied WHERE status = 'completed', removing 688 cancelled or refunded orders so reported net revenue (Rp 3.65B across 11,086 orders) reflects real cash collected."
        },
        {
          title: "Build M0–M11 signup cohorts without distorting recent months",
          detail:
            "Calculated each order's month offset since the buyer's first signup month using SQL CTEs and FIRST_VALUE window functions, leaving future unobserved months blank instead of counting them as zero."
        },
        {
          title: "Score buyer behavior into four RFM tiers in SQL",
          detail:
            "Computed days since last purchase (Recency), completed order count (Frequency), and total net spend (Monetary) per buyer, then ranked them into quartiles via NTILE(4) to label Champions, Loyal, At Risk, and Hibernating groups."
        },
        {
          title: "Prepare right-censored survival records and cross-filter cubes",
          detail:
            "Marked customers still inside the observation window as censored rather than churned for Kaplan-Meier survival estimation, and aggregated channel-by-quarter-by-category totals so every BI dashboard filter reconciles back to Rp 3.65B."
        }
      ],

      key_findings: [
        {
          question_ref: "Q1",
          title: "Referral retains four times as many buyers at Month 6 as Paid Social",
          metric_badge: "46.3% vs 11.6% M6 Survival (+34.7 pp)",
          explanation:
            "Once recent signups are handled fairly via Kaplan-Meier survival curves, 46.3% of Referral buyers and 40.7% of Organic buyers are still active six months after joining. Paid Social drops off a cliff immediately: 47.7% of Paid Social buyers never come back past month one (compared with only 13.3% lost for Referral), leaving just 11.6% active by month six.",
          business_meaning:
            "Buying Paid Social traffic fills the top of the funnel, but most of those shoppers behave like one-time bargain hunters rather than repeat customers."
        },
        {
          question_ref: "Q2",
          title: "Four out of ten buyers generate more than three-fifths of all net revenue",
          metric_badge: "62.3% Revenue from 42.0% Buyers",
          explanation:
            "Grouping buyers by how recently, how often, and how much they buy shows heavy concentration: Champions (431 buyers, 17.24% of the base, averaging 8.28 orders and Rp 2.85M spend) and Loyal buyers (620 buyers, 24.8%, averaging 5.14 orders) together bring 62.3% of total net revenue. By contrast, Hibernating buyers make up 38.0% of headcount (950 people) but contribute only 10.21% of sales.",
          business_meaning:
            "Protecting and expanding the Champions and Loyal core drives far more revenue stability than chasing low-intent one-off orders."
        },
        {
          question_ref: "Q3",
          title: "Referral delivers 14x higher payback efficiency than Paid Social",
          metric_badge: "31.29x vs 2.21x LTV:CAC",
          explanation:
            "Weighting each month's active spending by the probability a buyer is still active — discounted at 1.0% per month for the time value of money — produces a blended 12-month Survival LTV of Rp 2.21M (8.77x blended LTV:CAC). Referral reaches Rp 3.76M LTV on a Rp 120,000 acquisition cost (31.29x), Organic hits 19.18x, and Paid Search sits at 6.23x. Paid Social yields just Rp 929,522 LTV against a Rp 420,000 acquisition cost (2.21x) while also suffering a 16.5% discount rate.",
          business_meaning:
            "Every rupiah shifted from heavy-discount Paid Social ads into Referral rewards buys dramatically stronger multi-month payback."
        },
        {
          question_ref: "Q4",
          title: "Nearly 500 once-active high spenders have gone silent for five months",
          metric_badge: "499 At-Risk Buyers · Rp 2.01M Avg Spend",
          explanation:
            "The At-Risk RFM group holds 499 shoppers (19.96% of customers) who historically placed an average of 5.95 orders and spent Rp 2.01M each — accounting for 27.48% of historical net revenue — yet have not ordered for an average of 158.7 days.",
          business_meaning:
            "These shoppers already know and trust the store. Reactivating even 15% of them recovers roughly Rp 60.18M in repeat sales without paying new ad acquisition costs."
        }
      ],

      action_plan: [
        {
          priority: "Priority 1",
          title: "Shift 25–30% of Paid Social budget into Referral incentives",
          action:
            "Trim acquisition spend on Paid Social (2.21x LTV:CAC, 11.6% M6 survival, 16.5% discount leakage) and fund a two-sided Referral reward where existing Champions and Loyal buyers earn store credit when invited friends complete a non-cancelled order.",
          expected_impact:
            "Raises blended portfolio LTV:CAC above 8.77x by scaling a 31.29x channel with Rp 120,000 CAC instead of Rp 420,000.",
          owner: "Growth Marketing Lead"
        },
        {
          priority: "Priority 2",
          title: "Launch Day-14 and Day-28 onboarding nudges for Paid Social buyers",
          action:
            "Trigger automated WhatsApp and email follow-ups two and four weeks after a Paid Social shopper's first order, offering curated product bundles or free shipping instead of flat margin-draining vouchers.",
          expected_impact:
            "Directly targets the 47.7% M1 drop-off cliff in Paid Social without deepening the 16.5% discount rate.",
          owner: "CRM & Lifecycle Team"
        },
        {
          priority: "Priority 3",
          title: "Run a targeted win-back sequence for 499 At-Risk shoppers",
          action:
            "Segment the 499 At-Risk customers (avg 5.95 past orders, 158.7 days inactive) by their favorite past product category and send personalized restock reminders with time-bound VIP perks.",
          expected_impact:
            "Reactivating 15% of this group recovers approximately Rp 60.18M in high-probability repeat GMV.",
          owner: "CRM & Merchandising"
        },
        {
          priority: "Priority 4",
          title: "Replace raw retention averages with right-censored Kaplan-Meier LTV",
          action:
            "Adopt this dashboard's censored survival curve and 12-month discounted LTV:CAC benchmark in monthly channel budget reviews instead of raw M1/M3 cohort averages.",
          expected_impact:
            "Prevents recent signup cohorts from skewing payback reports downward and keeps channel spend tied to verified retention.",
          owner: "BI & Analytics Lead"
        }
      ],

      dashboard_copy: {
        subtitle:
          "Explore completed revenue, cohort retention, and channel unit economics across channels, quarters, and product categories.",
        tabs: [
          {
            id: "overview",
            label: "Executive Overview",
            desc: "Monthly net revenue, category mix, and channel performance"
          },
          {
            id: "retention",
            label: "Retention & RFM Segments",
            desc: "Kaplan-Meier survival curves, RFM buyer tiers, and cohort matrix"
          },
          {
            id: "economics",
            label: "Channel & Category Economics",
            desc: "12-month LTV vs acquisition cost, discount leakage, and regional sales"
          }
        ],
        filter_labels: {
          channel: "Acquisition Channel",
          quarter: "Quarter",
          category: "Product Category",
          all: "All",
          all_channels: "All Channels",
          all_quarters: "All Quarters (Q1–Q4)",
          all_categories: "All Categories",
          reset: "Reset Filters",
          records_label: "Completed Orders"
        },
        panel_guides: {
          "bi-c1-trend": {
            how_to_read: "Bars show completed monthly net revenue (left axis) while the line tracks order count (right axis), measured against the dashed monthly target line.",
            look_for: "Check whether revenue bars cross the target line on volume alone or widen apart from order count due to heavier discounts."
          },
          "bi-c1-cat": {
            how_to_read: "Horizontal bars rank product categories by completed net revenue under your active filters. Click any bar to filter the dashboard to that category.",
            look_for: "Spot which shelves lead rupiah sales and test whether that ranking shifts when you switch between Referral and Paid Social."
          },
          "bi-c1-ch-donut": {
            how_to_read: "Each slice shows one acquisition channel's share of filtered net revenue, with the total displayed in the center. Click any slice to focus that channel.",
            look_for: "Compare revenue share here against each channel's retention and payback in the other tabs — large top-line slices can still leak margin."
          },
          "bi-c1-treemap": {
            how_to_read: "Rectangle area is proportional to each product category's share of net revenue under the active filters. Click any tile to drill into that category.",
            look_for: "Quickly see how evenly sales spread across the five categories versus concentrating in one or two dominant lines."
          },
          "bi-c1-tbl-sales": {
            how_to_read: "Each row breaks down completed orders, gross sales, discount percentage, and net revenue with inline data-bars for quick scanning.",
            look_for: "Watch the discount rate column closely — rows flagged in amber or red signal channels giving away margin faster than the 12% cap."
          },
          "bi-c1-survival": {
            how_to_read: "Lines trace the share of buyers still active month by month from signup (M0) to M11, adjusting fairly for newer cohorts that joined later.",
            look_for: "Notice the sharp first-month plunge in Paid Social versus the gentle slope in Referral — that gap creates the payback divide."
          },
          "bi-c1-rfm": {
            how_to_read: "Grouped bars compare each RFM tier's share of buyers against its share of net revenue under the active channel filter.",
            look_for: "Whenever the revenue bar towers above the buyer bar (Champions and Loyal), that segment generates outsized value per person."
          },
          "bi-c1-funnel": {
            how_to_read: "Step bars show how many registered buyers move from 1+ order to 2+, 3+, and 5+ completed orders inside the selected channel.",
            look_for: "Compare the steepest drop between 1+ and 2+ orders across channels to pinpoint where first-time buyers fail to return."
          },
          "bi-c1-tbl-rfm": {
            how_to_read: "Summarizes customer count, average orders, average spend, and total net revenue for each behavioral RFM segment.",
            look_for: "Look at the At Risk row — high past order counts and spend make it the highest-return audience for CRM win-back offers."
          },
          "bi-c1-heatmap": {
            how_to_read: "Rows are monthly signup cohorts and columns are months since signup (M0–M11); darker cells mean higher repeat rates, while dashes mark future unobserved months.",
            look_for: "Scan diagonally down the right edge to see why newer cohorts have fewer observable columns — the exact bias corrected by Kaplan-Meier."
          },
          "bi-c1-ltv-cac": {
            how_to_read: "Side-by-side bars weigh each channel's 12-month discounted Survival LTV against the marketing cost (CAC) required to win one buyer.",
            look_for: "Wide spacing between tall LTV and low CAC marks scalable channels (Referral, Organic), whereas Paid Social barely clears its own ad cost."
          },
          "bi-c1-region": {
            how_to_read: "Horizontal bars compare completed net revenue across Indonesian regions under your active channel filter.",
            look_for: "Check whether growth channels rely on the same core regions or open up distinct geographic demand."
          },
          "bi-c1-tbl-econ": {
            how_to_read: "Consolidates repeat rate, M6 survival, 12M LTV, CAC, LTV:CAC multiple, and discount leakage with status badges per channel.",
            look_for: "Focus on channels showing both green LTV:CAC multiples and low discount leakage — those deserve incremental acquisition budget."
          }
        }
      },

      infographic_copy: {
        title: "How E-Commerce Retention Drives Channel Payback",
        subtitle: "From first signup to repeat orders and yearly customer return, distilled into calm visual blocks.",
        hero: [
          {
            label: "Completed Net Revenue",
            meaning: "Realized cash collected after excluding cancelled and refunded orders across every monthly signup wave."
          },
          {
            label: "Sixth-Month Survival Gap",
            meaning: "Percentage-point lead of Referral over Paid Social once newer signups are measured fairly without early cutoffs."
          },
          {
            label: "Top-Two RFM Revenue Share",
            meaning: "Portion of net sales generated by Champions and Loyal repeat shoppers combined."
          }
        ],
        flow_title: "Buyer Journey from Signup to Loyal Repeat Orders",
        flow_steps: [
          { label: "Registered buyers", note: "All shoppers who signed up across the full observation year." },
          { label: "Ordered at least once", note: "Customers with at least one completed, non-refunded checkout." },
          { label: "Repeat buyers", note: "Shoppers who came back for a second completed order or more." },
          { label: "Loyal multi-order buyers", note: "Regular buyers completing three or more orders who anchor steady cash flow." }
        ],
        waffle_title: "Who Is Still Buying at Month Six? (Per Hundred Buyers)",
        waffle_caption: "Each square stands for one buyer out of a hundred: {a} stay active at month six from Referral compared with only {b} from Paid Social.",
        waffle_unit: "buyers per hundred",
        waffle_groups: [
          { label: "Referral" },
          { label: "Paid Social" }
        ],
        compare_title: "Yearly Return for Every Rupiah of Acquisition Cost (LTV:CAC)",
        compare_caption: "Longer bars mean stronger payback over a full year — led by {a} at {b}, far ahead of ad-heavy channels.",
        compare_items: [],
        concepts: [
          {
            term: "Cohort",
            analogy: "Think of tracking school classmates by graduation year instead of mixing freshmen with seniors.",
            one_liner: "Grouping buyers by signup month exposes whether repeat habits are improving or fading."
          },
          {
            term: "Survival & right-censoring",
            analogy: "Like timing marathon runners at each marker without marking late starters as dropouts before they reach it.",
            one_liner: "Kaplan-Meier curves measure fair retention even when newer buyers have had less time to reorder."
          },
          {
            term: "LTV:CAC",
            analogy: "Like checking how many rupiah a loyal regular spends over a year for every rupiah spent inviting them in.",
            one_liner: "Comparing discounted yearly customer value against acquisition cost separates winning channels from leaky ones."
          }
        ],
        takeaway: "Headline revenue can grow while repeat buying quietly leaks underneath. Shifting budget from heavy-discount Paid Social into Referral incentives and winning back silent loyal buyers compounds profit fastest."
      },

      business_problem:
        "Growth and CRM leadership saw paid acquisition volume rising while repeat GMV stagnated, and simple retention averages were distorted because recent signup groups (cohorts) had been observed for a shorter time. This study isolates true channel survival under incomplete observation (right-censoring), measures discount leakage, and links buyer behavior tiers (RFM) to 12-month discounted LTV:CAC unit economics.",
      executive_summary:
        "Analysis of 2,500 customers and 11,086 completed orders (Rp 3.65B net revenue across 12 cohorts) reveals a 34.7 pp M6 survival advantage for Referral (46.3%) over Paid Social (11.6%). Top-2 RFM segments generate 62.3% of net revenue from 42.0% of buyers, while discounted 12M Survival LTV reaches Rp 2.21M (8.77x blended LTV:CAC).",
      methodology_steps: [
        "Ingest the relational customers, orders and order_items tables in SQLite and exclude 688 cancelled or refunded transactions.",
        "Compute M0–M11 cohort retention matrices with SQL CTEs and FIRST_VALUE window normalization.",
        "Segment active buyers into Champions, Loyal, At Risk and Hibernating tiers with SQL NTILE(4) RFM scoring.",
        "Estimate right-censored Kaplan-Meier survival curves and Greenwood 95% confidence bounds for each acquisition channel.",
        "Combine survival probabilities with active monthly ARPU at r=1.0%/mo to benchmark 12M LTV against channel CAC."
      ],
      business_recommendations: [
        "Reallocate 25-30% of Paid Social acquisition spend (LTV:CAC 2.21x, M6 survival 11.6%, discount rate 16.5%) toward Referral incentives (31.29x LTV:CAC, M6 survival 46.3%).",
        "Deploy automated Day-14 and Day-28 onboarding triggers for Paid Social first-time buyers to curb the M1 churn cliff (47.7% drop before M1) using bundle-value perks instead of margin-eroding flat vouchers.",
        "Launch a targeted CRM win-back sequence for 499 At-Risk customers (avg historical spend Rp 2.01M); reactivating 15% recovers ~Rp 60.18M in high-probability repeat GMV.",
        "Evaluate channel expansion strictly via censored Kaplan-Meier LTV rather than raw cohort M1/M3 averages so newly acquired cohorts do not bias payback forecasts downward."
      ],
      kpi_labels: [
        "Completed Net Revenue",
        "M6 Survival: Referral vs Paid Social",
        "Top-2 RFM Revenue Share",
        "Blended 12M Survival LTV"
      ],
      kpi_details: [
        "2,500 customers across 12 cohorts; SQL WHERE status='completed' filtered 688 cancelled/refunded orders",
        "Kaplan-Meier right-censored survival at month 6; Paid Social loses 47.7% by M1 vs 13.3% for Referral",
        "Champions + Loyal segments drive concentrated net revenue via NTILE(4) RFM scoring",
        "Discounted at r=1.0%/mo; Referral reaches 31.29x vs Paid Social at 2.21x"
      ],
      tldr: {
        problem:
          "Ad spend kept growing while repeat purchases stalled, and plain retention averages made recent signups look lost just because we hadn't watched them long enough.",
        finding:
          "Referral buyers stay active four times longer at month 6 than Paid Social buyers (46.3% vs 11.6%), and 42.0% of buyers generate 62.3% of net revenue.",
        action:
          "Move 25–30% of Paid Social budget into Referral rewards, nudge new Paid Social buyers in weeks 2 and 4, and win back 499 silent high-spend buyers."
      },
      pipeline_flow: [
        {
          step: "01",
          title: "Clean raw tables",
          detail: "Join customers, orders, and line items in SQLite after removing 688 cancelled and refunded orders.",
          icon: "database"
        },
        {
          step: "02",
          title: "Cohort & RFM SQL",
          detail: "Build the M0–M11 retention matrix, RFM buyer quartiles, and monthly revenue bridge in SQL.",
          icon: "code"
        },
        {
          step: "03",
          title: "Survival & LTV math",
          detail: "Kaplan-Meier curves with 95% error bands feed a discounted 12-month lifetime value per channel.",
          icon: "sigma"
        },
        {
          step: "04",
          title: "Budget decision",
          detail: "Compare 12-month LTV against acquisition cost to reallocate marketing spend and prioritize CRM.",
          icon: "target"
        }
      ],
      dataset_profile: {
        summary:
          "Three linked SQLite tables tracking 2,500 shoppers, their 11,086 completed orders, and individual items across 12 monthly signup cohorts. This is a statistically calibrated synthetic benchmark generated with a fixed random seed — not real company data — designed to mirror realistic channel retention gaps, basket sizes, and discount behavior end to end.",
        rows_label: "Customers / completed orders",
        window_label: "Observation window (monthly cohorts)",
        source_note:
          "Generated deterministically by pipelines/case1_ecommerce_cohort/generate_db.py into SQLite and analyzed by analyze.py. Per-channel CAC values are explicit modeling assumptions.",
        columns: [
          { name: "customers.customer_id", type: "INTEGER", unit: "id", meaning: "Unique buyer ID — like a membership card number, one row per person." },
          { name: "customers.cohort_month", type: "TEXT (YYYY-MM)", unit: "month", meaning: "The month a buyer first signed up — like their graduating class, used to track the group together." },
          { name: "customers.channel", type: "TEXT", unit: "category", meaning: "How the store acquired the buyer: Referral, Organic, Paid Search, or Paid Social." },
          { name: "orders.order_month", type: "TEXT (YYYY-MM)", unit: "month", meaning: "Calendar month the order occurred; subtracting cohort_month gives how many months later they returned." },
          { name: "orders.status", type: "TEXT", unit: "category", meaning: "Order outcome (completed, cancelled, or refunded); only completed orders count as real sales." },
          { name: "orders.revenue_idr", type: "REAL", unit: "IDR", meaning: "Actual rupiah paid on the order after promo vouchers are deducted." },
          { name: "orders.discount_idr", type: "REAL", unit: "IDR", meaning: "Rupiah given away in promo discounts — shows which channels rely on heavy couponing." },
          { name: "order_items.category", type: "TEXT", unit: "category", meaning: "Product shelf category of each item inside the cart (such as Skincare or Electronics)." },
          { name: "order_items.unit_price_idr", type: "REAL", unit: "IDR", meaning: "Sticker price of one item before order-level discounts." }
        ]
      },
      chart_guides: {
        survival_curves: {
          title: "Kaplan-Meier survival by acquisition channel",
          caption: "Share of customers in each channel still buying month by month after signup, with a shaded 95% confidence band.",
          how_to_read:
            "Follow each channel from left (signup month M0) to right (month 11). Higher lines mean buyers stay active longer; wider shaded bands on the right reflect fewer cohorts having reached those later months.",
          takeaway:
            "Referral stays high while Paid Social plunges nearly in half by month 1, driving the massive gap in channel payback."
        },
        rfm_pareto: {
          title: "RFM segments: customers vs revenue",
          caption: "Each buyer group's share of headcount placed side by side with its share of net revenue.",
          how_to_read:
            "Whenever the revenue bar stands taller than the customer bar, that group punches above its weight in rupiah.",
          takeaway:
            "Champions and Loyal buyers represent 42.0% of shoppers yet generate 62.3% of net revenue."
        },
        monthly_revenue: {
          title: "Monthly net revenue and order volume",
          caption: "Completed net revenue each month alongside completed order counts.",
          how_to_read:
            "Bars track net rupiah (left axis) while the line tracks order count (right axis). Because they climb in lockstep, growth comes from stacking new orders rather than bigger carts.",
          takeaway:
            "Top-line sales rise from Rp 74.67M to Rp 495.20M as new cohorts stack up, proving why raw sales totals can hide weak retention underneath."
        },
        cohort_heatmap: {
          title: "Cohort retention heatmap",
          caption: "For each signup month (row), the share of buyers still ordering in later months (columns).",
          how_to_read:
            "Darker cells mean stronger repeat buying. Empty lower-right cells represent months that haven't happened yet — not zeros.",
          takeaway:
            "Every signup wave fades from left to right, and newer cohorts have fewer observable columns — exactly the incomplete-window bias Kaplan-Meier solves."
        }
      },
      equation_guides: [
        {
          name: "Kaplan-Meier survival estimate",
          intuition:
            "Think of tracking runners passing each kilometer marker in a race: if some runners started later and haven't reached kilometer 6 yet, you don't mark them as quitters. You multiply each month's 'stayed active' probability using only buyers who have actually had the chance to reach that month."
        },
        {
          name: "Greenwood variance & 95% confidence band",
          intuition:
            "Just like a poll's margin of error, this measures how shaky each survival point is. When hundreds of buyers are still observed in early months the band stays tight; when fewer buyers remain by month 11, the band widens so we never confuse small-sample wobble with a real channel gap."
        },
        {
          name: "Discounted survival LTV",
          intuition:
            "Because Rp 100,000 earned today is worth slightly more than Rp 100,000 earned ten months later, we add up an average buyer's monthly spending over 12 months, weighting each month by the probability they are still active and discounting future rupiah at 1.0% per month."
        },
        {
          name: "Cohort retention & RFM score",
          intuition:
            "Cohort retention works like a monthly class attendance sheet; RFM sorts shoppers like a neighborhood cafe separating weekly regulars who spend big (Champions) from one-time visitors who haven't walked back in for months (Hibernating)."
        }
      ],
      sql_guides: [
        {
          title: "Cohort retention matrix",
          purpose: "Counts how many buyers from each signup month order again in M0–M11, normalized by cohort size via FIRST_VALUE."
        },
        {
          title: "RFM segmentation",
          purpose: "Scores every buyer's recency, frequency, and spend into quartiles with NTILE(4) and sums each segment's revenue share."
        },
        {
          title: "Channel economics & discounts",
          purpose: "Summarizes buyers, repeat rates, net sales, and discount leakage per acquisition channel to feed the LTV:CAC benchmark."
        },
        {
          title: "Monthly GMV bridge",
          purpose: "Aggregates monthly net revenue and uses LAG to compute month-over-month rupiah and order deltas."
        }
      ],
      glossary: [
        { term: "Cohort", definition: "A batch of shoppers who first signed up in the same calendar month, tracked together like classmates so newer and older customers don't get mixed." },
        { term: "Right-censoring", definition: "When newer buyers haven't been around long enough to reach month 6 or 12 yet. They haven't necessarily quit — the observation window simply ended first." },
        { term: "Kaplan-Meier survival", definition: "A fair way to measure how long buyers keep returning without penalizing recent cohorts whose observation window is still open." },
        { term: "RFM", definition: "Recency (how recently they bought), Frequency (how often), and Monetary (how much they spent) — a practical scorecard for prioritizing CRM campaigns." },
        { term: "LTV:CAC", definition: "12-month customer lifetime value divided by acquisition cost: how many rupiah a channel brings back for every Rp 1 spent to win a buyer." }
      ],
      limitations: [
        {
          title: "Synthetic calibrated benchmark",
          detail: "Records are generated deterministically with a fixed seed to mirror real Indonesian e-commerce behavior, so findings demonstrate analytical rigor rather than a live merchant's proprietary books."
        },
        {
          title: "Fixed channel acquisition costs",
          detail: "Per-channel CAC figures (Rp 120k to Rp 420k) are fixed modeling inputs; in production these should pull dynamically from ad-platform spend logs."
        },
        {
          title: "Independent censoring & 12-month horizon",
          detail: "Kaplan-Meier assumes newer cohorts aren't fundamentally different just because they joined later, and LTV stops counting after month 12."
        },
        {
          title: "Recommended production rollout",
          detail: "Connect live order and gross-margin tables, A/B test the Day-14/28 onboarding flow and At-Risk win-back offers, and schedule weekly SQL refreshes."
        }
      ]
    },

    id: {
      title: "Retensi Kohort E-Commerce, RFM & Survival LTV Kaplan-Meier",
      subtitle: "Diagnostik SQLite CTE/Window, Kurva Survival Tersensor Kanan & Ekonomi Payback per Kanal",
      domain: "Analitik Retensi & Pendapatan E-Commerce",
      card_hook:
        "Mengapa biaya iklan terus naik tapi belanja ulang mandek — dan bagaimana memindahkan anggaran dari iklan media sosial ke referral melipatgandakan balik modal pelanggan.",
      dashboard_badge: "3 Tampilan Dashboard · 3 Filter Aktif",

      background_story: {
        situation:
          "Selama 12 bulan, sebuah toko e-commerce mengakuisisi 2.500 pelanggan dari empat kanal pemasaran — Referral, pencarian Organik, Paid Search, dan Paid Social — dengan pendapatan bersih Rp 3,65 M dari 11.086 pesanan yang benar-benar selesai. Di laporan permukaan, omzet bulanan tampak melesat dari Rp 74,67 Jt di Januari menjadi Rp 495,20 Jt di Desember.",
        challenge:
          "Namun tim Growth dan CRM melihat kejanggalan di operasional harian: anggaran iklan berbayar terus membesar, tetapi transaksi belanja ulang jalan di tempat. Lebih parah lagi, laporan retensi rata-rata biasa mencampur pembeli yang baru daftar di November atau Desember — yang memang baru sempat belanja beberapa minggu — dengan pembeli Januari, sehingga angka retensi tampak merosot dan kanal terbaik ikut tersamarkan.",
        business_impact:
          "Jika data pelanggan yang waktunya belum cukup diamati (disebut right-censoring) tidak dipisahkan secara adil, perusahaan berisiko terus membakar anggaran di Paid Social — di mana biaya menggaet satu pembeli mencapai Rp 420.000, diskon menggerus 16,5% harga jual, dan hampir separuh pembeli hilang sebelum bulan pertama — sementara kanal Referral yang biaya akuisisinya cuma Rp 120.000 justru kurang didanai.",
        objective:
          "Analisis ini menyaring transaksi batal dan refund di SQLite, menghitung peluang bertahan tiap kanal secara adil bulan demi bulan, mengelompokkan pembeli berdasarkan kebiasaan belanja (kebaruan, frekuensi, dan nilai belanja atau RFM), lalu membandingkan nilai belanja 12 bulan tiap kanal terhadap biaya akuisisinya (LTV:CAC) agar realokasi anggaran berdiri di atas angka rupiah yang jelas."
      },

      problem_questions: [
        {
          code: "Q1",
          question: "Kanal pemasaran mana yang benar-benar membuat pembeli kembali berbelanja setelah pesanan pertama?",
          why_it_matters:
            "Klik iklan yang murah tetap merugi jika pembeli kabur setelah satu kali promo, sedangkan kanal loyal menumbuhkan omzet berulang setiap bulan."
        },
        {
          code: "Q2",
          question: "Seberapa besar ketergantungan omzet toko pada kelompok pembeli paling setia?",
          why_it_matters:
            "Mengetahui apakah sebagian kecil pembeli menyumbang mayoritas pendapatan menentukan ke mana energi tim CRM seharusnya diarahkan."
        },
        {
          code: "Q3",
          question: "Apakah pembeli dari Paid Social sanggup menutup biaya iklan dan potongan diskonnya dalam 12 bulan?",
          why_it_matters:
            "Membandingkan pendapatan pelanggan selama setahun dengan biaya untuk mendapatkannya langsung menunjukkan kanal mana yang sehat dan mana yang bocor."
        },
        {
          code: "Q4",
          question: "Kelompok pelanggan mana yang paling cepat dipulihkan omzetnya lewat kampanye win-back?",
          why_it_matters:
            "Mengajak balik pelanggan lama yang sudah percaya pada toko jauh lebih murah daripada membeli trafik iklan baru dari nol."
        }
      ],

      data_prep_steps: [
        {
          title: "Menyaring pesanan batal dan pengembalian dana",
          detail:
            "Menggabungkan tabel customers, orders, dan order_items di SQLite dengan syarat WHERE status = 'completed', membuang 688 pesanan batal/refund agar pendapatan bersih Rp 3,65 M dari 11.086 pesanan mencerminkan uang yang benar-benar masuk."
        },
        {
          title: "Menyusun kohort bulanan M0–M11 tanpa merugikan pembeli baru",
          detail:
            "Menghitung jarak bulan belanja sejak bulan pertama pelanggan mendaftar memakai SQL CTE dan fungsi window FIRST_VALUE, serta membiarkan bulan yang belum terjadi tetap kosong — bukan diisi nol."
        },
        {
          title: "Mengelompokkan perilaku pembeli ke 4 segmen RFM lewat SQL",
          detail:
            "Menghitung jarak hari sejak belanja terakhir (Recency), jumlah pesanan selesai (Frequency), dan total belanja bersih (Monetary), lalu membaginya ke empat kuartil dengan NTILE(4) menjadi Champions, Loyal, At Risk, dan Hibernating."
        },
        {
          title: "Menyiapkan data survival tersensor dan tabel silang untuk dashboard",
          detail:
            "Menandai pelanggan baru yang jendela pengamatannya belum selesai sebagai tersensor (bukan dianggap berhenti) untuk kurva Kaplan-Meier, lalu merangkum agregasi per kanal, kuartal, dan kategori agar semua filter dashboard cocok persis ke Rp 3,65 M."
        }
      ],

      key_findings: [
        {
          question_ref: "Q1",
          title: "Pelanggan Referral bertahan empat kali lebih tinggi di Bulan ke-6 dibanding Paid Social",
          metric_badge: "Survival M6 46,3% vs 11,6% (+34,7 pp)",
          explanation:
            "Setelah pembeli baru dihitung secara adil dengan kurva bertahan Kaplan-Meier, sebanyak 46,3% pembeli Referral dan 40,7% pembeli Organik masih aktif berbelanja di bulan ke-6. Sebaliknya, Paid Social langsung anjlok tajam: 47,7% pembelinya tidak pernah kembali setelah bulan pertama (bandingkan dengan hanya 13,3% yang lepas di Referral), hingga tersisa 11,6% di bulan ke-6.",
          business_meaning:
            "Iklan Paid Social memang cepat mengisi jumlah pembeli baru, tetapi mayoritas berperilaku seperti pemburu diskon sekali datang, bukan pelanggan jangka panjang."
        },
        {
          question_ref: "Q2",
          title: "Empat dari sepuluh pembeli menyumbang lebih dari tiga perlima omzet bersih",
          metric_badge: "62,3% Pendapatan dari 42,0% Pembeli",
          explanation:
            "Pemetaan RFM menunjukkan konsentrasi yang kuat: segmen Champions (431 pembeli atau 17,24% basis pelanggan, rata-rata 8,28 pesanan dan belanja Rp 2,85 Jt) bersama segmen Loyal (620 pembeli atau 24,8%, rata-rata 5,14 pesanan) menyumbang 62,3% total pendapatan bersih. Di sisi lain, kelompok Hibernating berjumlah 950 orang (38,0%) tetapi hanya membawa 10,21% penjualan.",
          business_meaning:
            "Menjaga kepuasan pembeli Champions dan Loyal memberi dampak kestabilan omzet yang jauh lebih besar ketimbang mengejar volume pembeli sekali transaksi."
        },
        {
          question_ref: "Q3",
          title: "Efisiensi balik modal Referral 14 kali lipat lebih tinggi daripada Paid Social",
          metric_badge: "LTV:CAC 31,29x vs 2,21x",
          explanation:
            "Dengan mengalikan belanja bulanan aktif terhadap peluang pelanggan masih bertahan — lalu mendiskonto uang masa depan sebesar 1,0% per bulan — rata-rata nilai pelanggan 12 bulan (Survival LTV) mencapai Rp 2,21 Jt (rasio LTV:CAC gabungan 8,77x). Referral mencetak LTV Rp 3,76 Jt dari biaya akuisisi Rp 120.000 (31,29x), Organik 19,18x, dan Paid Search 6,23x. Paid Social hanya menghasilkan LTV Rp 929.522 dari biaya akuisisi Rp 420.000 (2,21x) dengan rasio diskon tinggi sebesar 16,5%.",
          business_meaning:
            "Setiap rupiah yang dipindahkan dari iklan Paid Social berdiskon tebal ke program insentif Referral langsung menaikkan efisiensi balik modal secara drastis."
        },
        {
          question_ref: "Q4",
          title: "Hampir 500 mantan pelanggan loyal bernilai tinggi diam selama lima bulan",
          metric_badge: "499 Pelanggan At Risk · Rata-Rata Rp 2,01 Jt",
          explanation:
            "Segmen At Risk berisi 499 pembeli (19,96% pelanggan) yang dulu sangat aktif dengan rata-rata 5,95 pesanan dan total belanja Rp 2,01 Jt per orang — menyumbang 27,48% omzet historis — namun sudah tidak bertransaksi rata-rata selama 158,7 hari.",
          business_meaning:
            "Mereka sudah mengenal kualitas produk toko. Mengaktifkan kembali 15% saja dari kelompok ini bisa memulihkan sekitar Rp 60,18 Jt omzet ulang tanpa biaya iklan akuisisi baru."
        }
      ],

      action_plan: [
        {
          priority: "Prioritas 1",
          title: "Alihkan 25–30% anggaran Paid Social ke program insentif Referral",
          action:
            "Kurangi porsi belanja iklan Paid Social (LTV:CAC 2,21x, survival M6 11,6%, kebocoran diskon 16,5%) dan alihkan ke skema rujukan dua arah bagi pelanggan Champions dan Loyal yang baru cair setelah teman yang diajak menyelesaikan pesanan.",
          expected_impact:
            "Mendorong rasio LTV:CAC gabungan melampaui 8,77x dengan memperbesar porsi kanal 31,29x berbiaya akuisisi Rp 120.000 alih-alih Rp 420.000.",
          owner: "Tim Growth Marketing"
        },
        {
          priority: "Prioritas 2",
          title: "Pasang pemicu onboarding Hari ke-14 dan Hari ke-28 untuk pembeli Paid Social",
          action:
            "Kirim pesan tindak lanjut otomatis dua dan empat minggu setelah pembelian pertama lewat WhatsApp atau email, menawarkan paket bundle bernilai tambah atau gratis ongkir — bukan voucher potong harga datar.",
          expected_impact:
            "Menahan jurang churn 47,7% di bulan pertama pada pembeli Paid Social tanpa memperparah kebocoran diskon 16,5%.",
          owner: "Tim CRM & Lifecycle"
        },
        {
          priority: "Prioritas 3",
          title: "Jalankan kampanye win-back khusus untuk 499 pelanggan At Risk",
          action:
            "Kelompokkan 499 pembeli At Risk (rata-rata 5,95 transaksi, pasif 158,7 hari) berdasarkan kategori favorit mereka sebelumnya, lalu kirim pengingat stok ulang dengan keistimewaan member berbatas waktu.",
          expected_impact:
            "Tingkat aktivasi ulang 15% saja berpotensi memulihkan sekitar Rp 60,18 Jt repeat GMV berpeluang tinggi.",
          owner: "Tim CRM & Merchandising"
        },
        {
          priority: "Prioritas 4",
          title: "Ganti evaluasi retensi mentah dengan Kaplan-Meier LTV tersensor",
          action:
            "Jadikan kurva bertahan tersensor dan tolok ukur LTV:CAC 12 bulan di dashboard ini sebagai standar rapat evaluasi anggaran kanal bulanan, menggantikan rata-rata mentah M1/M3.",
          expected_impact:
            "Mencegah kohort pendaftar baru menarik turun estimasi balik modal secara keliru dan menjaga alokasi iklan tetap akurat.",
          owner: "Tim BI & Analitik"
        }
      ],

      dashboard_copy: {
        subtitle:
          "Telusuri pendapatan pesanan selesai, retensi pelanggan, dan ekonomi kanal berdasarkan kanal akuisisi, kuartal, dan kategori produk.",
        tabs: [
          {
            id: "overview",
            label: "Ringkasan Eksekutif",
            desc: "Pendapatan bersih bulanan, komposisi kategori, dan performa kanal"
          },
          {
            id: "retention",
            label: "Retensi & Segmen RFM",
            desc: "Kurva bertahan Kaplan-Meier, segmen pembeli RFM, dan matriks kohort"
          },
          {
            id: "economics",
            label: "Ekonomi Kanal & Kategori",
            desc: "Perbandingan LTV 12 bulan vs biaya akuisisi, kebocoran diskon, dan penjualan wilayah"
          }
        ],
        filter_labels: {
          channel: "Kanal Akuisisi",
          quarter: "Kuartal",
          category: "Kategori Produk",
          all: "Semua",
          all_channels: "Semua Kanal",
          all_quarters: "Semua Kuartal (Q1–Q4)",
          all_categories: "Semua Kategori",
          reset: "Reset Filter",
          records_label: "Pesanan Selesai"
        },
        panel_guides: {
          "bi-c1-trend": {
            how_to_read: "Batang menunjukkan omzet bersih bulanan (sumbu kiri) sementara garis melacak jumlah pesanan selesai (sumbu kanan), dibandingkan terhadap garis target putus-putus.",
            look_for: "Perhatikan apakah kenaikan batang melampaui target karena volume pesanan bertambah atau mulai melebar akibat diskon yang lebih dalam."
          },
          "bi-c1-cat": {
            how_to_read: "Batang horizontal mengurutkan kategori produk berdasarkan pendapatan bersih pada filter aktif. Klik batang mana saja untuk menyaring dashboard ke kategori tersebut.",
            look_for: "Lihat kategori mana yang menopang omzet utama dan uji apakah urutannya berubah saat berpindah antara Referral dan Paid Social."
          },
          "bi-c1-ch-donut": {
            how_to_read: "Tiap irisan menunjukkan porsi omzet bersih per kanal akuisisi dengan total rupiah di tengah. Klik irisan mana pun untuk memfokuskan kanal tersebut.",
            look_for: "Bandingkan porsi omzet di sini dengan ketahanan retensi di tab lain — kanal bervolume besar tetap bisa menggerus margin."
          },
          "bi-c1-treemap": {
            how_to_read: "Luas tiap kotak sebanding dengan porsi pendapatan bersih masing-masing kategori produk pada filter aktif. Klik kotak mana pun untuk memfilter kategori tersebut.",
            look_for: "Amati seberapa merata penjualan tersebar di lima kategori atau apakah terkonsentrasi pada satu atau dua lini dominan."
          },
          "bi-c1-tbl-sales": {
            how_to_read: "Setiap baris merinci jumlah pesanan selesai, penjualan kotor, persentase diskon, dan pendapatan bersih lengkap dengan batang data sejajar.",
            look_for: "Cermati kolom rasio diskon — tanda kuning atau merah menandakan kanal memberi potongan harga melebihi batas sehat 12%."
          },
          "bi-c1-survival": {
            how_to_read: "Garis melacak porsi pembeli yang masih aktif bulan demi bulan sejak mendaftar (M0 s.d. M11), dengan koreksi adil bagi kohort baru.",
            look_for: "Amati terjunan tajam bulan pertama di Paid Social dibanding landainya Referral — jurang inilah sumber perbedaan balik modal."
          },
          "bi-c1-rfm": {
            how_to_read: "Batang berkelompok membandingkan porsi jumlah pembeli tiap segmen RFM dengan porsi pendapatan bersihnya pada kanal terpilih.",
            look_for: "Saat batang pendapatan jauh lebih tinggi daripada batang pembeli (Champions dan Loyal), artinya segmen itu membawa nilai sangat besar per orang."
          },
          "bi-c1-funnel": {
            how_to_read: "Tangga corong menunjukkan berapa pelanggan terdaftar yang naik ke 1+, 2+, 3+, dan 5+ pesanan selesai pada kanal aktif.",
            look_for: "Bandingkan penyusutan paling curam antara pesanan ke-1 dan ke-2 antar kanal untuk menemukan titik lepas terbesar."
          },
          "bi-c1-tbl-rfm": {
            how_to_read: "Merangkum jumlah pelanggan, rata-rata pesanan, rata-rata belanja, dan total omzet bersih tiap segmen perilaku RFM.",
            look_for: "Perhatikan baris At Risk — frekuensi dan nilai belanja masa lalunya tinggi sehingga paling cepat dipulihkan lewat CRM win-back."
          },
          "bi-c1-heatmap": {
            how_to_read: "Baris adalah bulan daftar dan kolom adalah jarak bulan belanja (M0–M11); sel makin gelap berarti retensi makin tinggi, sedangkan tanda strip menandakan bulan belum terjadi.",
            look_for: "Telusuri sisi diagonal kanan bawah untuk melihat mengapa angkatan baru punya kolom lebih sedikit — bias inilah yang dikoreksi Kaplan-Meier."
          },
          "bi-c1-ltv-cac": {
            how_to_read: "Batang berdampingan menimbang nilai pelanggan 12 bulan terdiskonto (LTV) terhadap biaya akuisisi (CAC) per satu pembeli di tiap kanal.",
            look_for: "Jarak lebar antara LTV tinggi dan CAC rendah menandai kanal paling layak diperbesar (Referral, Organik), sedangkan Paid Social sangat tipis."
          },
          "bi-c1-region": {
            how_to_read: "Batang horizontal membandingkan omzet bersih pesanan selesai antar wilayah Indonesia pada kanal yang dipilih.",
            look_for: "Periksa apakah kanal pertumbuhan utama bertumpu pada wilayah yang sama atau membuka pasar geografis yang berbeda."
          },
          "bi-c1-tbl-econ": {
            how_to_read: "Menyatukan repeat rate, survival M6, LTV 12 bulan, CAC, rasio LTV:CAC, dan rasio diskon lengkap dengan lencana status tiap kanal.",
            look_for: "Fokuskan tambahan anggaran pada kanal berlencana hijau yang memadukan rasio LTV:CAC tinggi dan diskon terkendali."
          }
        }
      },

      infographic_copy: {
        title: "Cara Retensi Menggerakkan Balik Modal Kanal E-Commerce",
        subtitle: "Dari pendaftaran pertama hingga belanja berulang dan nilai pelanggan tahunan dalam tampilan visual ringkas.",
        hero: [
          {
            label: "Pendapatan Bersih Selesai",
            meaning: "Uang riil yang masuk setelah pesanan batal dan pengembalian dana dikeluarkan di seluruh angkatan daftar."
          },
          {
            label: "Selisih Bertahan Bulan Keenam",
            meaning: "Keunggulan poin persentase Referral atas Paid Social setelah pembeli baru dihitung secara adil."
          },
          {
            label: "Porsi Omzet Dua Segmen Teratas",
            meaning: "Bagian pendapatan bersih yang disumbang gabungan pembeli Champions dan Loyal."
          }
        ],
        flow_title: "Perjalanan Pembeli dari Daftar hingga Pelanggan Tetap",
        flow_steps: [
          { label: "Pelanggan terdaftar", note: "Seluruh akun pembeli yang masuk sepanjang satu tahun pengamatan." },
          { label: "Minimal satu pesanan", note: "Pelanggan dengan sedikitnya satu transaksi selesai tanpa batal atau refund." },
          { label: "Pembeli berulang", note: "Pelanggan yang kembali bertransaksi dua kali atau lebih." },
          { label: "Pelanggan setia", note: "Pembeli rutin dengan tiga pesanan atau lebih yang menopang stabilitas omzet." }
        ],
        waffle_title: "Siapa yang Masih Belanja di Bulan Keenam? (Per Seratus Pembeli)",
        waffle_caption: "Tiap kotak mewakili satu dari seratus pembeli: {a} masih aktif di bulan keenam pada Referral dibanding hanya {b} pada Paid Social.",
        waffle_unit: "pembeli per seratus",
        waffle_groups: [
          { label: "Referral" },
          { label: "Paid Social" }
        ],
        compare_title: "Pengembalian Tahunan per Rupiah Biaya Akuisisi (LTV:CAC)",
        compare_caption: "Batang lebih panjang berarti balik modal setahun lebih kuat — dipimpin {a} sebesar {b}, jauh melampaui kanal iklan berdiskon.",
        compare_items: [],
        concepts: [
          {
            term: "Kohort",
            analogy: "Seperti memantau siswa berdasarkan tahun masuk agar angkatan baru dan senior tidak tercampur.",
            one_liner: "Mengelompokkan pembeli menurut bulan daftar menyingkap apakah belanja ulang benar-benar membaik."
          },
          {
            term: "Survival & right-censoring",
            analogy: "Ibarat mencatat pelari di tiap patok tanpa menganggap pelari yang start belakangan sudah gugur.",
            one_liner: "Kurva Kaplan-Meier menghitung daya tahan secara adil meski pembeli terbaru belum lama diamati."
          },
          {
            term: "LTV:CAC",
            analogy: "Seperti menghitung berapa rupiah dibelanjakan pelanggan tetap selama setahun untuk setiap rupiah biaya mengajaknya masuk.",
            one_liner: "Membandingkan nilai pelanggan tahunan terhadap biaya akuisisi memisahkan kanal sehat dari yang bocor."
          }
        ],
        takeaway: "Omzet total bisa tampak tumbuh meski retensi di baliknya bocor. Mengalihkan sebagian anggaran Paid Social ke insentif Referral dan menjemput ulang pelanggan lama memberi dampak paling cepat."
      },

      business_problem:
        "Pimpinan Growth dan CRM melihat biaya akuisisi berbayar terus naik sementara belanja ulang stagnan, dan rata-rata retensi biasa menipu karena kelompok pendaftar baru (kohort terbaru) baru diamati dalam waktu singkat. Studi ini memisahkan peluang bertahan tiap kanal secara adil saat pengamatan belum penuh (right-censoring), mengukur kebocoran diskon, dan menghubungkan segmen perilaku RFM dengan ekonomi unit LTV:CAC terdiskonto 12 bulan.",
      executive_summary:
        "Analisis 2.500 pelanggan dan 11.086 pesanan selesai (pendapatan bersih Rp 3,65 M dari 12 kohort) menunjukkan keunggulan survival M6 sebesar 34,7 pp untuk Referral (46,3%) dibanding Paid Social (11,6%). Dua segmen RFM teratas menyumbang 62,3% pendapatan bersih dari 42,0% pembeli, sementara Survival LTV 12 bulan terdiskonto mencapai Rp 2,21 Jt (LTV:CAC gabungan 8,77x).",
      methodology_steps: [
        "Memuat tabel relasional customers, orders, dan order_items di SQLite lalu menyisihkan 688 transaksi yang dibatalkan atau di-refund.",
        "Menghitung matriks retensi kohort M0–M11 memakai SQL CTE dan normalisasi window FIRST_VALUE.",
        "Mengelompokkan pembeli aktif ke tingkat Champions, Loyal, At Risk, dan Hibernating lewat skor RFM SQL NTILE(4).",
        "Mengestimasi kurva survival Kaplan-Meier tersensor kanan beserta batas kepercayaan Greenwood 95% untuk tiap kanal akuisisi.",
        "Menggabungkan peluang bertahan dengan ARPU bulanan aktif pada diskonto r=1,0%/bln untuk membandingkan LTV 12 bulan terhadap CAC kanal."
      ],
      business_recommendations: [
        "Realokasikan 25-30% anggaran akuisisi Paid Social (LTV:CAC 2,21x, survival M6 11,6%, rasio diskon 16,5%) menuju program insentif Referral (LTV:CAC 31,29x, survival M6 46,3%).",
        "Aktifkan pemicu onboarding otomatis pada Hari-14 dan Hari-28 bagi pembeli perdana Paid Social untuk menahan lonjakan churn M1 (turun 47,7% sebelum M1) memakai paket bundle bernilai tambah alih-alih voucher datar yang menggerus margin.",
        "Jalankan kampanye CRM win-back terarah untuk 499 pelanggan segmen At Risk (rata-rata belanja historis Rp 2,01 Jt); mengaktifkan kembali 15% pelanggan memulihkan sekitar Rp 60,18 Jt repeat GMV berpeluang tinggi.",
        "Evaluasi ekspansi kanal secara ketat berbasis Kaplan-Meier LTV right-censored, bukan rata-rata mentah M1/M3, agar kohort terbaru tidak membiaskan proyeksi payback ke bawah."
      ],
      kpi_labels: [
        "Pendapatan Bersih Pesanan Selesai",
        "Survival M6: Referral vs Paid Social",
        "Porsi Pendapatan 2 Segmen RFM Teratas",
        "Survival LTV 12 Bulan (Gabungan)"
      ],
      kpi_details: [
        "2.500 pelanggan di 12 kohort; filter SQL WHERE status='completed' menyisihkan 688 pesanan batal/refund",
        "Survival Kaplan-Meier tersensor kanan pada bulan ke-6; Paid Social kehilangan 47,7% pada M1 vs 13,3% untuk Referral",
        "Segmen Champions + Loyal menyumbang pendapatan bersih yang terkonsentrasi lewat skor RFM NTILE(4)",
        "Didiskonto pada r=1,0%/bln; Referral mencapai 31,29x vs Paid Social 2,21x"
      ],
      tldr: {
        problem:
          "Biaya iklan terus naik sementara belanja ulang tidak ikut tumbuh, dan rata-rata retensi biasa membuat pembeli baru tampak berhenti padahal waktunya saja belum cukup.",
        finding:
          "Pembeli Referral bertahan empat kali lebih lama di bulan ke-6 dibanding Paid Social (46,3% vs 11,6%), dan 42,0% pembeli menghasilkan 62,3% omzet bersih.",
        action:
          "Pindahkan 25–30% anggaran Paid Social ke insentif Referral, sapa pembeli baru Paid Social di minggu ke-2 dan ke-4, lalu jemput kembali 499 pelanggan lama yang pasif."
      },
      pipeline_flow: [
        {
          step: "01",
          title: "Bersihkan tabel mentah",
          detail: "Gabungkan customers, orders, dan order items di SQLite setelah membuang 688 pesanan batal dan refund.",
          icon: "database"
        },
        {
          step: "02",
          title: "SQL Kohort & RFM",
          detail: "Hitung matriks retensi M0–M11, kuartil perilaku RFM, dan pergerakan omzet bulanan di SQL.",
          icon: "code"
        },
        {
          step: "03",
          title: "Model survival & LTV",
          detail: "Kurva Kaplan-Meier dengan pita kepercayaan 95% menjadi dasar perhitungan nilai pelanggan 12 bulan per kanal.",
          icon: "sigma"
        },
        {
          step: "04",
          title: "Keputusan anggaran",
          detail: "Bandingkan LTV 12 bulan dengan biaya akuisisi untuk mengarahkan belanja iklan dan prioritas CRM.",
          icon: "target"
        }
      ],
      dataset_profile: {
        summary:
          "Tiga tabel SQLite yang saling terhubung berisi 2.500 pelanggan, 11.086 pesanan selesai, dan rincian item belanja selama 12 bulan kohort pendaftaran. Ini adalah benchmark sintetis terkalibrasi secara statistik dengan seed acak tetap — bukan data perusahaan sungguhan — namun dirancang meniru perbedaan retensi kanal, isi keranjang, dan pola diskon di e-commerce secara utuh.",
        rows_label: "Pelanggan / pesanan selesai",
        window_label: "Jendela observasi (kohort bulanan)",
        source_note:
          "Dibangkitkan secara deterministik oleh pipelines/case1_ecommerce_cohort/generate_db.py ke SQLite dan dianalisis oleh analyze.py. Nilai CAC per kanal merupakan asumsi pemodelan eksplisit.",
        columns: [
          { name: "customers.customer_id", type: "INTEGER", unit: "id", meaning: "Nomor unik pelanggan — seperti nomor kartu member, satu baris untuk satu orang." },
          { name: "customers.cohort_month", type: "TEXT (YYYY-MM)", unit: "bulan", meaning: "Bulan pertama pelanggan mendaftar — seperti angkatan kelas, agar kelompok yang sama dipantau bersama." },
          { name: "customers.channel", type: "TEXT", unit: "kategori", meaning: "Sumber datangnya pembeli: Referral, Organic, Paid Search, atau Paid Social." },
          { name: "orders.order_month", type: "TEXT (YYYY-MM)", unit: "bulan", meaning: "Bulan transaksi terjadi; selisihnya dengan cohort_month menunjukkan bulan ke berapa ia kembali belanja." },
          { name: "orders.status", type: "TEXT", unit: "kategori", meaning: "Status pesanan (completed, cancelled, refunded); hanya pesanan completed yang dihitung sebagai pendapatan." },
          { name: "orders.revenue_idr", type: "REAL", unit: "IDR", meaning: "Nilai rupiah bersih yang benar-benar dibayar pembeli setelah potongan promo." },
          { name: "orders.discount_idr", type: "REAL", unit: "IDR", meaning: "Besar potongan harga pada transaksi — menunjukkan kanal mana yang paling bergantung pada voucher." },
          { name: "order_items.category", type: "TEXT", unit: "kategori", meaning: "Kategori barang di dalam keranjang (misalnya Skincare atau Electronics)." },
          { name: "order_items.unit_price_idr", type: "REAL", unit: "IDR", meaning: "Harga satuan barang sebelum dipotong diskon tingkat pesanan." }
        ]
      },
      chart_guides: {
        survival_curves: {
          title: "Survival Kaplan-Meier per kanal akuisisi",
          caption: "Porsi pelanggan tiap kanal yang masih aktif berbelanja dari bulan ke bulan, dilengkapi pita kepercayaan 95%.",
          how_to_read:
            "Ikuti garis tiap kanal dari kiri (bulan daftar M0) ke kanan (M11). Garis yang tetap tinggi berarti pelanggan awet berbelanja; pita yang melebar di kanan menandakan lebih sedikit kohort yang sudah melewati bulan tersebut.",
          takeaway:
            "Referral bertahan tinggi sementara Paid Social anjlok hampir separuh pada bulan pertama — sumber utama jurang balik modal antar kanal."
        },
        rfm_pareto: {
          title: "Segmen RFM: porsi pelanggan vs pendapatan",
          caption: "Perbandingan berdampingan antara porsi jumlah pembeli dan porsi pendapatan bersih pada tiap segmen perilaku.",
          how_to_read:
            "Saat batang pendapatan lebih tinggi daripada batang pelanggan, artinya segmen tersebut menghasilkan nilai rupiah jauh di atas porsi jumlah orangnya.",
          takeaway:
            "Segmen Champions dan Loyal berisi 42,0% pembeli namun menggerakkan 62,3% total pendapatan bersih."
        },
        monthly_revenue: {
          title: "Pendapatan bersih dan volume pesanan bulanan",
          caption: "Omzet pesanan selesai setiap bulan disandingkan dengan jumlah transaksi.",
          how_to_read:
            "Batang menunjukkan pendapatan bersih (sumbu kiri) dan garis menunjukkan jumlah pesanan (sumbu kanan). Keduanya naik beriringan karena pertumbuhan didorong bertambahnya volume pesanan.",
          takeaway:
            "Omzet naik dari Rp 74,67 Jt ke Rp 495,20 Jt berkat tumpukan kohort baru, membuktikan total penjualan saja bisa menutupi retensi yang lemah."
        },
        cohort_heatmap: {
          title: "Heatmap retensi kohort",
          caption: "Untuk tiap bulan daftar (baris), porsi pelanggan yang masih memesan pada bulan-bulan berikutnya (kolom).",
          how_to_read:
            "Warna lebih gelap berarti lebih banyak pelanggan kembali belanja. Sel kosong di pojok kanan bawah adalah bulan yang belum tiba, bukan angka nol.",
          takeaway:
            "Retensi menurun dari kiri ke kanan di tiap angkatan, dan angkatan terbaru punya kolom lebih sedikit — bias inilah yang dibereskan kurva survival."
        }
      },
      equation_guides: [
        {
          name: "Estimasi survival Kaplan-Meier",
          intuition:
            "Bayangkan mencatat pelari maraton di tiap patok kilometer: pelari yang start belakangan dan belum sempat sampai kilometer ke-6 tidak boleh dianggap gugur. Kita mengalikan peluang 'masih lanjut' tiap bulan hanya dari pelanggan yang memang sudah melewati durasi tersebut."
        },
        {
          name: "Varians Greenwood & pita kepercayaan 95%",
          intuition:
            "Sama seperti margin error dalam survei, rumus ini mengukur seberapa stabil tiap titik survival. Saat ratusan pembeli masih diamati di bulan awal, pitanya sempit; ketika sisa sampel menipis di bulan ke-11, pitanya melebar agar fluktuasi kecil tidak disalahartikan sebagai perbedaan nyata."
        },
        {
          name: "LTV survival terdiskonto",
          intuition:
            "Karena Rp 100.000 hari ini sedikit lebih bernilai daripada Rp 100.000 sepuluh bulan lagi, kita menjumlahkan belanja bulanan rata-rata selama 12 bulan, dibobot peluang pelanggan masih aktif dan didiskonto 1,0% per bulan."
        },
        {
          name: "Retensi kohort & skor RFM",
          intuition:
            "Retensi kohort seperti daftar hadir per angkatan pendaftaran; RFM seperti pemilik kedai kopi membedakan pelanggan tetap yang datang rutin dan belanja besar (Champions) dari tamu sekali mampir yang sudah lama menghilang (Hibernating)."
        }
      ],
      sql_guides: [
        {
          title: "Matriks retensi kohort",
          purpose: "Menghitung berapa pembeli tiap angkatan yang kembali memesan pada M0–M11, dinormalisasi terhadap ukuran kohort dengan FIRST_VALUE."
        },
        {
          title: "Segmentasi RFM",
          purpose: "Memberi skor kuartil recency, frequency, dan monetary memakai NTILE(4) lalu menjumlahkan porsi omzet tiap segmen."
        },
        {
          title: "Ekonomi kanal & diskon",
          purpose: "Merangkum jumlah pembeli, tingkat belanja ulang, omzet bersih, dan kebocoran diskon per kanal sebagai bahan perbandingan LTV:CAC."
        },
        {
          title: "Jembatan GMV bulanan",
          purpose: "Menjumlahkan pendapatan bersih per bulan dan memakai LAG untuk menghitung perubahan rupiah serta pesanan bulan ke bulan."
        }
      ],
      glossary: [
        { term: "Kohort (Cohort)", definition: "Kelompok pembeli yang mendaftar di bulan kalender yang sama dan dipantau bersama seperti satu angkatan agar pelanggan lama dan baru tidak tercampur." },
        { term: "Right-censoring", definition: "Kondisi saat pembeli baru belum cukup lama diamati untuk mencapai bulan ke-6 atau ke-12. Mereka belum tentu berhenti — waktu pengamatan saja yang keburu habis." },
        { term: "Survival Kaplan-Meier", definition: "Metode menghitung daya tahan pelanggan yang tetap adil bagi pendaftar baru yang masih dalam masa pengamatan." },
        { term: "RFM", definition: "Recency (seberapa baru belanja), Frequency (seberapa sering), dan Monetary (seberapa besar belanja) — cara praktis menentukan prioritas CRM." },
        { term: "LTV:CAC", definition: "Nilai belanja pelanggan selama 12 bulan dibagi biaya untuk mendapatkannya: berapa rupiah kembali dari tiap Rp 1 biaya akuisisi." }
      ],
      limitations: [
        {
          title: "Data sintetis terkalibrasi",
          detail: "Baris transaksi dibangkitkan secara deterministik dengan seed tetap mengikuti pola e-commerce Indonesia, sehingga temuan ini menunjukkan ketajaman metode, bukan pembukuan perusahaan nyata."
        },
        {
          title: "Biaya akuisisi berupa asumsi tetap",
          detail: "Nilai CAC per kanal (Rp 120 ribu s.d. Rp 420 ribu) ditetapkan sebagai input model; di lingkungan produksi angka ini sebaiknya ditarik langsung dari log belanja iklan."
        },
        {
          title: "Asumsi censoring & horizon 12 bulan",
          detail: "Kaplan-Meier mengasumsikan pendaftar terbaru tidak berbeda sifat semata karena daftar belakangan, dan perhitungan LTV dibatasi pada jendela 12 bulan."
        },
        {
          title: "Langkah lanjutan ke produksi",
          detail: "Hubungkan ke tabel pesanan dan margin kotor langsung, uji kampanye onboarding Hari-14/28 serta win-back lewat A/B test, dan jadwalkan pembaruan SQL mingguan."
        }
      ]
    }
  };

  /* ------------------------------------------------------------------ */
  /* CASE 2 - Checkout Pricing Experiment (SRM, CUPED & Bayesian A/B)    */
  /* ------------------------------------------------------------------ */
  global.PortfolioI18nCases["ab-testing-bayesian-cuped"] = {
    en: {
      title: "Product Growth & Checkout Pricing Experimentation (SRM, CUPED & Bayesian A/B)",
      subtitle: "Free-Shipping Threshold & Smart Bundle Nudge Evaluation with Variance Reduction & Expected Loss",
      domain: "Product Experimentation & Conversion Analytics",
      card_hook:
        "Testing whether lowering the free-shipping hurdle from Rp 150k to Rp 120k with a cart bundle truly lifts checkout sales — without slowing the page.",
      dashboard_badge: "3 Dashboard Views · 3 Live Filters",

      background_story: {
        situation:
          "An e-commerce Product Growth team wanted to redesign the checkout experience. Under the existing rule (Control), shoppers had to spend Rp 150,000 to unlock free shipping. The proposed change (Treatment) lowered that hurdle to Rp 120,000 and added a smart cart-completion bundle prompt so near-threshold shoppers could add one small item instead of abandoning checkout.",
        challenge:
          "Measuring checkout revenue cleanly in an A/B test is notoriously messy. Most browsing sessions end with Rp 0 in revenue while a few big baskets spend hundreds of thousands of rupiah, so random luck can swing a basic test average wildly. On top of that, if the traffic split breaks unevenly, if the bundle widget slows down the checkout page, or if Mobile and Desktop users react in opposite ways, a naive lift number can mislead the product team into shipping a losing feature.",
        business_impact:
          "Shipping an unverified lower free-shipping threshold could quietly subsidize delivery costs without lifting real order value, while stalling a genuinely strong checkout improvement leaves roughly Rp 186.37M per month in incremental revenue on the table across 24,000 monthly checkout sessions.",
        objective:
          "This experiment audits traffic-split fairness and page speed first, adjusts session revenue using each shopper's prior 30-day spending to strip out random noise (CUPED), checks Mobile and Desktop separately to rule out hidden mix shifts, and translates the evidence into a direct Bayesian ship-or-hold risk decision."
      },

      problem_questions: [
        {
          code: "Q1",
          question: "Was the 24,000-session A/B test run cleanly without broken traffic splitting or checkout lag?",
          why_it_matters:
            "If randomization is skewed or the new bundle widget slows checkout loading beyond 5 ms, any apparent revenue lift cannot be trusted."
        },
        {
          code: "Q2",
          question: "Did the Rp 120k free-shipping threshold and bundle nudge raise both checkout conversion and revenue per session?",
          why_it_matters:
            "Lowering the shipping threshold only pays off if higher completion rates and cart add-ons lift net revenue per visitor — not just order count."
        },
        {
          code: "Q3",
          question: "Did the improvement hold up consistently on both Mobile and Desktop shoppers?",
          why_it_matters:
            "Overall test wins can sometimes mask a drop in one major device group (Simpson's Paradox), which would require a device-specific rollout."
        },
        {
          code: "Q4",
          question: "How much faster and sharper do our tests become when we adjust for shoppers' past 30-day spend?",
          why_it_matters:
            "Cutting random revenue noise lets the product team reach confident ship decisions with smaller traffic slices and run more experiments per quarter."
        }
      ],

      data_prep_steps: [
        {
          title: "Verify 50/50 randomization integrity before reading outcomes",
          detail:
            "Ran a Pearson chi-square Sample Ratio Mismatch (SRM) audit in SQLite and Python across all 24,000 sessions (12,107 Control vs 11,893 Treatment), confirming the split was fair (chi2 = 1.91, p = 0.167)."
        },
        {
          title: "Check page latency guardrail and covariate balance",
          detail:
            "Verified that Treatment added only +1.10 ms of average load time (strictly below the 5.0 ms cap) and confirmed both test arms held matching pre-experiment 30-day spend quartiles."
        },
        {
          title: "Build pre-experiment spend tiers for fair cross-filtering",
          detail:
            "Partitioned each user's pre_spend_30d — recorded strictly before the experiment started so treatment cannot contaminate it — into low, mid, and high spend tiers alongside Mobile and Desktop device groups."
        },
        {
          title: "Apply CUPED noise adjustment and Bayesian posterior modeling",
          detail:
            "Used pre_spend_30d (correlation r = 0.53 with session revenue) to shrink the revenue standard error by 27.8% in variance, then computed a Beta(1,1) Monte Carlo posterior to quantify exact ship risk."
        }
      ],

      key_findings: [
        {
          question_ref: "Q1",
          title: "Both engineering and randomization guardrails passed cleanly",
          metric_badge: "SRM p = 0.167 · Latency +1.10 ms",
          explanation:
            "Traffic divided cleanly into 12,107 Control and 11,893 Treatment sessions (SRM chi2 = 1.91, p = 0.167 — well above the alarm threshold), and the smart bundle widget added only +1.10 ms of page load time against a 5.0 ms engineering limit.",
          business_meaning:
            "The experimental foundation is sound: observed gains reflect shopper behavior rather than a broken assignment script or sluggish UI."
        },
        {
          question_ref: "Q2",
          title: "Checkout conversion jumped +1.99 pp and noise-adjusted RPU rose +Rp 7,765",
          metric_badge: "+1.99 pp CR · +Rp 7,765 CUPED RPU",
          explanation:
            "Conversion climbed from 11.36% in Control to 13.34% in Treatment (+17.5% relative lift, Z = 4.68, p = 2.88e-06, 95% CI [+1.15, +2.82] pp). After removing predictable pre-test spend variation via CUPED, revenue per session gained +Rp 7,765 (95% CI [Rp 4,607, Rp 10,923], p = 1.44e-06). Bayesian modeling confirms P(Treatment > Control) = 100.00% with 0.0000 pp expected loss from shipping versus a 1.99 pp opportunity cost of holding back.",
          business_meaning:
            "Across 24,000 monthly checkout sessions, shipping the new experience adds roughly Rp 186.37M per month in incremental revenue with near-zero downside risk."
        },
        {
          question_ref: "Q3",
          title: "Both Mobile and Desktop won decisively — zero Simpson's reversal",
          metric_badge: "Mobile +1.34 pp · Desktop +3.14 pp",
          explanation:
            "Breaking results down by device shows consistent gains in every group: Mobile conversion rose from 8.48% to 9.82% (+1.34 pp, +Rp 5,513 CUPED RPU across 15,624 sessions), while Desktop rose from 16.75% to 19.89% (+3.14 pp, +Rp 11,913 CUPED RPU across 8,376 sessions).",
          business_meaning:
            "Because Desktop shoppers respond even more strongly to cart-completion bundles while Mobile still gains solidly, the team can roll out uniformly to 100% of traffic without maintaining separate pricing rules."
        },
        {
          question_ref: "Q4",
          title: "Using prior 30-day spend cut revenue estimator variance by 27.8%",
          metric_badge: "-27.8% Variance · Power 77.1% → 83.4%",
          explanation:
            "Because past 30-day spending correlates strongly with checkout revenue (r = 0.53), CUPED shrank the revenue standard error from Rp 1,896 raw down to Rp 1,611 — a 27.8% variance cut. At n = 4,000 sessions per arm, statistical power climbs from 77.1% to 83.4%, clearing the 80% reliability bar without waiting for extra traffic.",
          business_meaning:
            "Standardizing CUPED across the company's experimentation platform lets product teams validate pricing and UI bets significantly faster on the exact same traffic."
        }
      ],

      action_plan: [
        {
          priority: "Priority 1",
          title: "Ship the Rp 120k free-shipping threshold & smart bundle to 100% of traffic",
          action:
            "Promote Treatment from 50% test exposure to full production across both Mobile and Desktop checkout flows, backed by P(B > A) = 100.00% and 0.0000 pp expected downside loss.",
          expected_impact:
            "Captures approximately Rp 186.37M/month in incremental checkout revenue (+Rp 7,765 CUPED RPU across 24,000 monthly sessions) with only +1.10 ms latency.",
          owner: "Product Growth & Checkout Engineering"
        },
        {
          priority: "Priority 2",
          title: "Keep a 5% post-launch holdout and monitor unit contribution margin",
          action:
            "Retain a small clean holdout slice for 30 days after launch to confirm repeat-purchase behavior holds once novelty wears off and verify delivery subsidies stay below incremental gross margin.",
          expected_impact:
            "Guards against hidden shipping-cost creep and verifies that the +1.99 pp lift remains durable past the initial rollout.",
          owner: "Finance Partner & Growth Analytics"
        },
        {
          priority: "Priority 3",
          title: "Tailor bundle suggestions further for Mobile checkout screens",
          action:
            "Study why Desktop achieved a +3.14 pp lift versus +1.34 pp on Mobile, and run a follow-up test with a compact one-tap add-on card sized for smaller mobile screens.",
          expected_impact:
            "Unlocks additional upside on Mobile, which accounts for nearly two-thirds of total checkout sessions (15,624 of 24,000).",
          owner: "Mobile Product Design"
        },
        {
          priority: "Priority 4",
          title: "Make pre_spend_30d CUPED + SRM audits mandatory in the A/B template",
          action:
            "Automate the SQLite/SQL SRM check, latency guardrail check, and pre-30d spend CUPED adjustment in the team's standard experiment notebook.",
          expected_impact:
            "Cuts RPU variance by ~27.8% and lifts n = 4,000/arm power from 77.1% to 83.4%, speeding up future roadmap decisions.",
          owner: "Experimentation & Data Platform"
        }
      ],

      dashboard_copy: {
        subtitle:
          "Compare Control vs Treatment checkout results across devices, prior spend tiers, and statistical validity checks.",
        tabs: [
          {
            id: "overview",
            label: "Experiment Overview",
            desc: "Conversion lift, revenue per session, and Bayesian ship probability"
          },
          {
            id: "segments",
            label: "Device & Spend Segments",
            desc: "Mobile vs Desktop parity and prior 30-day spend tier breakdown"
          },
          {
            id: "validity",
            label: "Validity & Guardrails",
            desc: "Traffic split fairness (SRM), page speed guardrail, and CUPED power gain"
          }
        ],
        filter_labels: {
          device: "Device",
          spend_tier: "Prior 30-Day Spend Tier",
          metric: "Metric Focus",
          all: "All",
          all_devices: "All Devices",
          all_tiers: "All Spend Tiers",
          low: "New / Low Spend",
          mid: "Mid Spend",
          high: "High Spend",
          metric_conversion: "Conversion Rate",
          metric_revenue: "Revenue per Session",
          metric_latency: "Page Latency (ms)",
          reset: "Reset Filters",
          records_label: "Checkout Sessions"
        },
        panel_guides: {
          "bi-c2-compare": {
            how_to_read: "Side-by-side bars compare Control against Treatment on your selected focus metric (conversion, revenue per session, or latency) inside the filtered slice.",
            look_for: "For conversion and revenue, higher Treatment bars mean a win; for page latency, bars should stay nearly level to confirm zero slowdown."
          },
          "bi-c2-posterior": {
            how_to_read: "Bell curves show plausible conversion rates for Control and Treatment after observing the experiment, with a reference marker highlighting separation.",
            look_for: "Minimal overlap between the two bells signals high statistical certainty that Treatment beats Control rather than random noise."
          },
          "bi-c2-gauge": {
            how_to_read: "Half-circle gauge displays the approximate Bayesian probability P(Treatment > Control) computed directly for your active device and spend-tier filter.",
            look_for: "Readings above 95% support a confident ship call; watch how certainty behaves when narrowing down to smaller sub-segments."
          },
          "bi-c2-tbl-summary": {
            how_to_read: "Summarizes Control and Treatment session counts, conversion rates, revenue per session, and directional status across active segments.",
            look_for: "Verify that lift stays positive across rows and check sample sizes so small slices are interpreted with proper caution."
          },
          "bi-c2-seg-bar": {
            how_to_read: "Grouped bars compare Control vs Treatment across device and prior spend segments. Click a device bar to filter the studio to Mobile or Desktop.",
            look_for: "Confirm Treatment leads Control inside both Mobile and Desktop so overall lift is not an illusion caused by traffic mix (Simpson's Paradox)."
          },
          "bi-c2-lift-div": {
            how_to_read: "Diverging bars plot the exact lift (Treatment minus Control) extending right for positive gains and left for negative drops across segments.",
            look_for: "Every bar extending to the right means uniform gains; compare bar lengths to see which buyer tiers react most strongly to the bundle."
          },
          "bi-c2-tbl-segments": {
            how_to_read: "Lists every Device × Prior-Spend cell with Control and Treatment conversion, revenue per session, and inline lift data-bars.",
            look_for: "Check how higher prior-spend tiers earn much higher session revenue — explaining why pre_spend_30d works so well as a CUPED covariate."
          },
          "bi-c2-power": {
            how_to_read: "Lines trace the probability of catching a true effect as sessions per arm grow, comparing standard raw analysis against CUPED.",
            look_for: "Notice the CUPED line crossing the 80% target earlier on the left, meaning future tests can finish sooner with less traffic."
          },
          "bi-c2-cuped": {
            how_to_read: "Grouped bars compare lift estimate, standard error, and 95% confidence half-width before (Raw) and after (CUPED) noise adjustment.",
            look_for: "Shorter standard-error and confidence-width bars under CUPED visually confirm the 27.8% variance cut."
          },
          "bi-c2-tbl-guardrail": {
            how_to_read: "Audits traffic-split fairness (SRM chi-square), page load delta against the 5.0 ms cap, CUPED variance cut, and Bayesian ship verdict with PASS/FAIL badges.",
            look_for: "Every guardrail row must read PASS before trusting the revenue lift — a single FAIL invalidates an experiment."
          }
        }
      },

      infographic_copy: {
        title: "Did the New Checkout Rule Truly Lift Sales?",
        subtitle: "Fair randomization, noise reduction, and Bayesian release risk translated into a clear ship call.",
        hero: [
          {
            label: "Chance Treatment Beats Control",
            meaning: "Bayesian posterior certainty that the lower free-shipping hurdle and bundle prompt outperform the legacy checkout."
          },
          {
            label: "Checkout Conversion Lift",
            meaning: "Extra percentage points of visitors finishing payment under the new checkout design."
          },
          {
            label: "CUPED Variance Reduction",
            meaning: "Share of random revenue wobble removed by adjusting for each shopper's prior spending habit."
          }
        ],
        flow_title: "From Randomized Traffic to Clear Release Decision",
        flow_steps: [
          { label: "Total checkout sessions", note: "All randomized checkout visits audited for clean tracking." },
          { label: "Control vs Treatment split", note: "Balanced traffic verified by a Sample Ratio Mismatch fairness audit." },
          { label: "Completed orders per arm", note: "Visitors who paid successfully under each checkout version." },
          { label: "Release verdict", note: "Final call combining statistical certainty, speed safety, and expected downside risk." }
        ],
        waffle_title: "Completed Checkouts per Hundred Visits",
        waffle_caption: "Out of every hundred checkout sessions, {a} finish paying under the legacy threshold compared with {b} under the new threshold and bundle nudge.",
        waffle_unit: "checkouts per hundred sessions",
        waffle_groups: [
          { label: "Control (legacy rule)" },
          { label: "Treatment (new rule + bundle)" }
        ],
        compare_title: "Sharper Revenue Precision with CUPED (Standard Error)",
        compare_caption: "Subtracting each shopper's predictable prior spending trims revenue standard error from {a} raw down to {b} — faster answers from the same traffic.",
        compare_items: [
          { label: "Without CUPED" },
          { label: "With CUPED" }
        ],
        concepts: [
          {
            term: "A/B test",
            analogy: "Like splitting a shop's entrance into two identical lanes so you compare two price signs under the exact same weather and crowd.",
            one_liner: "Randomly dividing visitors isolates the true impact of a product change from outside trends."
          },
          {
            term: "CUPED",
            analogy: "Like judging a new running shoe after accounting for each runner's personal best from last month.",
            one_liner: "Using prior shopping history cancels out natural spender differences so true revenue lifts stand out earlier."
          },
          {
            term: "Bayesian probability",
            analogy: "Instead of a cryptic pass/fail code, it answers directly: how likely is the new design better, and what do we lose if we are wrong?",
            one_liner: "Posterior curves turn test counts into concrete ship-or-hold odds and expected loss."
          }
        ],
        takeaway: "Every check points the same way: the lower free-shipping threshold with a cart-completion bundle lifts conversion and revenue across both Mobile and Desktop while keeping checkout fast — ready for full rollout."
      },

      business_problem:
        "Product Growth wanted to test an adaptive Rp 120,000 free-shipping threshold paired with a smart cart-completion bundle nudge against the legacy Rp 150,000 threshold. Because e-commerce session revenue has many zeros and occasional large orders, basic A/B tests suffer wide error bars and hidden Mobile vs Desktop mix shifts; this pipeline enforces fair traffic-split checks (SRM), pre-spend noise reduction (CUPED), device-level parity, and Bayesian expected-loss ship decisions.",
      executive_summary:
        "Across 24,000 randomized checkout sessions (SRM chi2=1.91, p=0.167), lowering the free-shipping threshold with a smart bundle nudge lifted conversion by +1.99 pp (11.36% -> 13.34%, p=2.88e-06) and CUPED-adjusted revenue per session by +Rp 7,765. Pre-30d spend covariate adjustment cut RPU estimator variance by 27.8%, while Bayesian Beta-Binomial modeling yields P(B > A) = 100.00% with 0.0000 pp expected loss (SHIP).",
      methodology_steps: [
        "Audit assignment integrity with a Pearson chi-square Sample Ratio Mismatch (SRM) check against the 50/50 split and verify the <5 ms page latency guardrail.",
        "Run in-memory SQLite CTE and window queries to verify variant share, device mix and pre-experiment covariate quartile balance.",
        "Compute the two-proportion Z-test, unpooled 95% confidence intervals and raw vs CUPED statistical power / MDE curves.",
        "Apply CUPED adjustment using pre_spend_30d (theta = Cov(Y,X)/Var(X)) to shrink RPU standard errors and remove pre-test noise.",
        "Stratify conversion and CUPED RPU lifts across Mobile and Desktop tiers (Simpson's Paradox check) and derive a Beta(1,1) Monte Carlo ship decision."
      ],
      business_recommendations: [
        "SHIP the IDR 120k free-shipping threshold + smart bundle nudge to 100% of traffic: Bayesian P(B > A) = 100.00% with negligible downside risk (expected loss 0.0000 pp vs 1.99 pp opportunity cost of holding).",
        "Capture ~Rp 186.37M/month in incremental checkout revenue (+7,765 IDR/session CUPED estimate across 24,000 monthly sessions, p=1.44e-06).",
        "Roll out uniformly across both Mobile (+1.34 pp CR lift, +Rp 5,513 RPU) and Desktop (+3.14 pp CR lift, +Rp 11,913 RPU) with zero Simpson's reversal and +1.10 ms latency impact.",
        "Standardize pre_spend_30d CUPED adjustment across the experimentation platform: variance fell by 27.8%, boosting n=4,000/arm conversion power from 77.1% to 83.4% and accelerating test velocity."
      ],
      kpi_labels: [
        "Conversion Rate Lift",
        "CUPED RPU Lift (IDR)",
        "Bayesian P(Treatment > Control)",
        "SRM & Latency Guardrails"
      ],
      kpi_details: [
        "Treatment 13.34% vs Control 11.36% (95% CI [+1.15, +2.82] pp, p=2.88e-06)",
        "CUPED SE Rp 1,611 vs Raw SE Rp 1,896 (r=0.53, 95% CI [Rp 4,607, Rp 10,923])",
        "Beta(1,1) posterior decision: SHIP; 95% credible lift [+1.16, +2.82] pp",
        "Traffic split 12,107 vs 11,893 (chi2=1.91); latency delta remains strictly below 5.0 ms threshold"
      ],
      tldr: {
        problem:
          "Product Growth needed proof that lowering free shipping from Rp 150k to Rp 120k with a bundle prompt truly raises checkout sales rather than creating noise or page lag.",
        finding:
          "Conversion rose +1.99 pp and noise-adjusted revenue gained +Rp 7,765 per session (~Rp 186.37M/month), with clean traffic split, +1.10 ms speed impact, and wins on both Mobile and Desktop.",
        action:
          "Ship the new threshold and bundle nudge to 100% of users, monitor shipping margin via a small holdout, and standardize CUPED noise reduction in future tests."
      },
      pipeline_flow: [
        {
          step: "01",
          title: "Raw checkout sessions",
          detail: "24,000 randomized checkout rows recording test arm, device, prior 30-day spend, conversion, revenue, and load speed.",
          icon: "database"
        },
        {
          step: "02",
          title: "SQL guardrail audit",
          detail: "CTE and window queries confirm fair 50/50 splitting, page latency safety, and balanced prior-spend quartiles.",
          icon: "code"
        },
        {
          step: "03",
          title: "CUPED & Bayesian math",
          detail: "Z-test, pre-spend noise adjustment (CUPED), power curves, and Beta-Binomial posterior simulation.",
          icon: "sigma"
        },
        {
          step: "04",
          title: "Ship or hold call",
          detail: "Expected loss and device-level parity convert statistics into a clear 100% rollout recommendation.",
          icon: "target"
        }
      ],
      dataset_profile: {
        summary:
          "24,000 randomized checkout sessions split between Control (legacy Rp 150k free-shipping rule) and Treatment (new Rp 120k threshold + smart cart bundle). This is a statistically calibrated synthetic benchmark generated deterministically with a fixed seed — not live company logs — built so past spending correlates realistically with current session revenue (r = 0.53) to demonstrate CUPED accurately.",
        rows_label: "Sessions (Control / Treatment)",
        window_label: "Experiment strata",
        source_note:
          "Generated by pipelines/case2_ab_bayesian/generate_data.py into CSV and analyzed by analyze.py with in-memory SQLite guardrail checks.",
        columns: [
          { name: "session_id", type: "TEXT", unit: "id", meaning: "Unique receipt ID for a single checkout visit." },
          { name: "user_id", type: "TEXT", unit: "id", meaning: "Anonymized shopper ID (shuffled token, never tied to real identities)." },
          { name: "variant", type: "TEXT", unit: "category", meaning: "Which checkout version the shopper saw: Control (old Rp 150k rule) or Treatment (new Rp 120k + bundle)." },
          { name: "device_tier", type: "TEXT", unit: "category", meaning: "Mobile or Desktop — checked separately so device mix cannot fake an overall win." },
          { name: "pre_spend_30d", type: "REAL", unit: "IDR", meaning: "What this shopper spent in the 30 days before the test started — acts like a baseline handicap for CUPED." },
          { name: "converted", type: "INTEGER (0/1)", unit: "flag", meaning: "1 if the shopper finished paying, 0 if they left without buying." },
          { name: "revenue_idr", type: "REAL", unit: "IDR", meaning: "Checkout order value in rupiah — zero whenever the shopper did not convert." },
          { name: "page_latency_ms", type: "REAL", unit: "ms", meaning: "Milliseconds the checkout page took to load — our engineering safety check (< 5.0 ms increase allowed)." }
        ]
      },
      chart_guides: {
        bayesian_posterior: {
          title: "Bayesian posterior of conversion rate",
          caption: "Plausible conversion-rate ranges for Control and Treatment after observing 24,000 sessions.",
          how_to_read:
            "Each bell curve shows where each version's true conversion rate likely sits. The less the two bells overlap, the more certain we are that one genuinely beats the other.",
          takeaway:
            "Treatment sits completely to the right of Control with virtually zero overlap, giving P(B > A) = 100.00% and 0.0000 pp ship loss."
        },
        power_curve: {
          title: "Statistical power: raw vs CUPED",
          caption: "Probability of catching a real lift as sessions per arm grow, before and after CUPED.",
          how_to_read:
            "Look for where each curve crosses the 80% target line. Crossing further to the left means you can finish the experiment sooner with fewer visitors.",
          takeaway:
            "CUPED beats raw testing at every sample size — lifting n = 4,000/arm power from 77.1% to 83.4%."
        },
        cuped_comparison: {
          title: "Raw vs CUPED revenue-per-session lift",
          caption: "Side-by-side revenue lift, standard error, and 95% confidence margin before and after CUPED.",
          how_to_read:
            "Shorter error bars mean less noise and a sharper estimate of how much extra rupiah each session truly earns.",
          takeaway:
            "CUPED trims standard error from Rp 1,896 to Rp 1,611 (-27.8% variance) while confirming a decisive +Rp 7,765 lift."
        },
        segment_breakdown: {
          title: "Conversion by device segment",
          caption: "Control vs Treatment conversion rates split by Mobile and Desktop shoppers.",
          how_to_read:
            "Check that the Treatment bar stands higher than Control inside both device groups, not just in the blended average.",
          takeaway:
            "Treatment wins clearly on Mobile (+1.34 pp) and even more strongly on Desktop (+3.14 pp), ruling out Simpson's Paradox."
        }
      },
      equation_guides: [
        {
          name: "SRM check & two-proportion Z-test",
          intuition:
            "First inspect the coin before calling heads or tails: SRM verifies that the 50/50 split didn't tilt unfairly (12,107 vs 11,893), and only then does the Z-test check whether the +1.99 pp conversion gain is far too big to be random luck."
        },
        {
          name: "CUPED adjustment",
          intuition:
            "Imagine testing a new running shoe by timing runners on a track. If you adjust each runner's finish time using their personal record from last month, natural fitness differences cancel out and the shoe's real speed gain jumps off the page — here, prior 30-day spend acts as that personal baseline."
        },
        {
          name: "Power & minimum detectable effect",
          intuition:
            "Think of adjusting binoculars before spotting a distant boat: statistical power tells you the chance your sample size is large enough to spot a real lift, while MDE tells you the smallest lift you can reliably detect without wasting extra weeks."
        },
        {
          name: "Bayesian posterior & expected loss",
          intuition:
            "Instead of an abstract test score, this answers a director's exact business question: 'How sure are we that the new checkout wins, and if we're wrong, how many conversion points do we risk losing?'"
        }
      ],
      sql_guides: [
        {
          title: "SRM & guardrail summary",
          purpose: "Counts sessions per variant, traffic share percentages, and average latency so broken splits surface immediately."
        },
        {
          title: "Device stratification check",
          purpose: "Measures conversion and revenue per variant inside Mobile and Desktop separately to guard against Simpson's Paradox."
        },
        {
          title: "Covariate quartile balance",
          purpose: "Splits shoppers into four prior-spend bands via NTILE(4) to verify both arms started balanced and that past spend predicts current sales."
        }
      ],
      glossary: [
        { term: "SRM (Sample Ratio Mismatch)", definition: "A fairness check verifying that the actual 50/50 visitor split matches the intended plan. A broken split invalidates the whole experiment." },
        { term: "CUPED", definition: "Controlled-experiment Using Pre-Experiment Data: subtracting each buyer's predictable pre-test spending baseline so random heavy spenders stop clouding the lift." },
        { term: "P-Value", definition: "How unlikely our observed gap would be if the checkout change actually had zero effect. Here p = 2.88e-06 means pure luck is virtually ruled out." },
        { term: "Expected Loss", definition: "The average conversion points we would forfeit if we shipped a variant and it somehow turned out worse — a direct business risk measure." },
        { term: "Simpson's Paradox", definition: "A statistical trap where an overall average looks positive even though every subgroup went negative (or vice versa) because of uneven mix shifts." }
      ],
      limitations: [
        {
          title: "Synthetic calibrated benchmark",
          detail: "Sessions are deterministically generated with a fixed seed and built-in positive lift so the full SRM -> CUPED -> Bayesian pipeline can be audited transparently."
        },
        {
          title: "Session independence & novelty effects",
          detail: "Standard tests treat each session as independent; live production rollouts should cluster by user ID and watch for short-lived curiosity spikes."
        },
        {
          title: "Gross revenue vs delivery subsidy margin",
          detail: "The Rp 186.37M/month projection measures top-line checkout revenue and does not subtract incremental shipping subsidies from lowering the threshold to Rp 120,000."
        },
        {
          title: "Recommended production rollout",
          detail: "Pre-register sample size on live traffic, stream latency and SRM alerts continuously, track gross profit after shipping cost, and hold back 5% of traffic for 30 days."
        }
      ]
    },

    id: {
      title: "Product Growth & Eksperimen Harga Checkout (SRM, CUPED & Bayesian A/B)",
      subtitle: "Evaluasi Ambang Gratis Ongkir & Smart Bundle Nudge dengan Reduksi Varians & Expected Loss",
      domain: "Eksperimen Produk & Analitik Konversi",
      card_hook:
        "Menguji apakah menurunkan syarat gratis ongkir dari Rp 150 ribu ke Rp 120 ribu plus rekomendasi paket benar-benar menaikkan transaksi — tanpa bikin halaman lambat.",
      dashboard_badge: "3 Tampilan Dashboard · 3 Filter Aktif",

      background_story: {
        situation:
          "Tim Product Growth sebuah toko online ingin memperbaiki halaman checkout. Pada aturan lama (Kontrol), pembeli wajib belanja minimal Rp 150.000 untuk mendapat gratis ongkir. Pada rancangan baru (Perlakuan), batas itu diturunkan menjadi Rp 120.000 sambil menampilkan kotak rekomendasi paket pelengkap keranjang agar pembeli yang tanggung tinggal menambah satu barang kecil.",
        challenge:
          "Mengukur dampak rupiah di eksperimen checkout tidak sesederhana membandingkan dua rata-rata. Sebagian besar sesi belanja berakhir tanpa transaksi (Rp 0), sementara segelintir pembeli borongan bisa menarik rata-rata satu kelompok semata karena kebetulan. Selain itu, kalau pembagian trafik 50/50 melenceng, widget rekomendasi bikin halaman melambat, atau pengguna ponsel dan komputer bereaksi berlawanan, angka kenaikan mentah bisa menjebak tim merilis fitur yang merugi.",
        business_impact:
          "Merilis ambang gratis ongkir lebih rendah tanpa bukti kuat berisiko membebani subsidi ongkir tanpa menaikkan nilai pesanan. Sebaliknya, ragu merilis fitur yang benar-benar menang membuat toko kehilangan peluang tambahan pendapatan sekitar Rp 186,37 Jt per bulan dari 24.000 sesi checkout.",
        objective:
          "Studi ini memeriksa kewajaran pembagian trafik dan kecepatan halaman lebih dulu, menyaring kebisingan acak memakai riwayat belanja 30 hari sebelumnya (metode CUPED), memisahkan hasil Mobile dan Desktop agar tidak tertipu pergeseran komposisi, lalu merangkum risiko rilis secara langsung lewat model Bayesian."
      },

      problem_questions: [
        {
          code: "Q1",
          question: "Apakah eksperimen 24.000 sesi ini berjalan adil tanpa cacat pembagian trafik atau halaman checkout yang melambat?",
          why_it_matters:
            "Kalau pembagian 50/50 pincang atau fitur baru memperlambat halaman lebih dari 5 ms, seluruh kesimpulan kenaikan omzet langsung gugur."
        },
        {
          code: "Q2",
          question: "Apakah batas gratis ongkir Rp 120 ribu + saran paket benar-benar menaikkan konversi sekaligus pendapatan per sesi?",
          why_it_matters:
            "Menurunkan syarat gratis ongkir baru layak dilakukan jika lonjakan checkout dan tambahan isi keranjang ikut mengangkat pendapatan per pengunjung."
        },
        {
          code: "Q3",
          question: "Apakah kenaikan transaksi terjadi merata di pengguna Mobile maupun Desktop?",
          why_it_matters:
            "Rata-rata gabungan kadang menyembunyikan penurunan di satu jenis perangkat (fenomena Simpson's Paradox), sehingga kita perlu cek tiap segmen secara terpisah."
        },
        {
          code: "Q4",
          question: "Seberapa besar data belanja 30 hari sebelumnya membantu mempercepat dan mempertajam hasil A/B test?",
          why_it_matters:
            "Memangkas kebisingan acak membuat tim produk bisa mengambil keputusan rilis dengan jumlah sesi lebih sedikit dan menguji lebih banyak ide tiap kuartal."
        }
      ],

      data_prep_steps: [
        {
          title: "Menguji kewajaran pembagian trafik 50/50 sebelum melihat hasil",
          detail:
            "Menjalankan uji Sample Ratio Mismatch (SRM) chi-square di SQLite dan Python pada 24.000 sesi (12.107 Kontrol vs 11.893 Perlakuan), memastikan pembagian acak berjalan wajar (chi2 = 1,91, p = 0,167)."
        },
        {
          title: "Memastikan kecepatan halaman dan keseimbangan riwayat belanja",
          detail:
            "Memeriksa bahwa rancangan baru hanya menambah +1,10 ms waktu muat (jauh di bawah batas aman 5,0 ms) serta kedua kelompok punya sebaran belanja 30 hari sebelumnya yang seimbang."
        },
        {
          title: "Membagi kelompok belanja pra-eksperimen untuk filter silang dashboard",
          detail:
            "Memetakan variabel pre_spend_30d — yang direkam murni sebelum tes berjalan agar tidak tercemar perlakuan — ke kategori belanja Baru/Rendah, Menengah, dan Tinggi bersama segmen Mobile dan Desktop."
        },
        {
          title: "Menerapkan pengurangan noise CUPED dan simulasi risiko Bayesian",
          detail:
            "Memanfaatkan korelasi kuat antara belanja 30 hari lalu dan pendapatan sesi (r = 0,53) untuk memangkas varians error sebesar 27,8%, lalu menjalankan posterior Beta(1,1) untuk menghitung peluang menang dan risiko salah pilih."
        }
      ],

      key_findings: [
        {
          question_ref: "Q1",
          title: "Seluruh guardrail pembagian trafik dan kecepatan halaman lolos mulus",
          metric_badge: "SRM p = 0,167 · Latensi +1,10 ms",
          explanation:
            "Pengunjung terbagi merata ke 12.107 sesi Kontrol dan 11.893 sesi Perlakuan (SRM chi2 = 1,91, p = 0,167 — jauh di atas batas waspada), dan tambahan waktu muat kotak rekomendasi hanya +1,10 ms dibanding batas teknis 5,0 ms.",
          business_meaning:
            "Fondasi pengujian bersih: perbedaan angka yang muncul benar-benar berasal dari respons pembeli, bukan bug teknis atau halaman yang berat."
        },
        {
          question_ref: "Q2",
          title: "Konversi checkout melonjak +1,99 pp dan pendapatan per sesi CUPED naik +Rp 7.765",
          metric_badge: "+1,99 pp Konversi · +Rp 7.765 RPU CUPED",
          explanation:
            "Tingkat konversi naik dari 11,36% di Kontrol menjadi 13,34% di Perlakuan (+17,5% relatif, Z = 4,68, p = 2,88e-06, CI 95% [+1,15; +2,82] pp). Setelah kebisingan belanja awal dibersihkan lewat CUPED, pendapatan per sesi bertambah +Rp 7.765 (CI 95% [Rp 4.607; Rp 10.923], p = 1,44e-06). Model Bayesian memberi P(Perlakuan > Kontrol) = 100,00% dengan risiko rugi salah rilis 0,0000 pp dibanding kerugian peluang 1,99 pp bila menunda rilis.",
          business_meaning:
            "Pada skala 24.000 sesi checkout per bulan, merilis perubahan ini mendatangkan sekitar Rp 186,37 Jt tambahan omzet bulanan dengan risiko salah keputusan nyaris nol."
        },
        {
          question_ref: "Q3",
          title: "Menang konsisten di Mobile maupun Desktop — bebas jebakan Simpson's Paradox",
          metric_badge: "Mobile +1,34 pp · Desktop +3,14 pp",
          explanation:
            "Saat dibelah per perangkat, keduanya kompak naik: konversi Mobile meningkat dari 8,48% menjadi 9,82% (+1,34 pp, RPU CUPED +Rp 5.513 pada 15.624 sesi), sementara Desktop naik dari 16,75% menjadi 19,89% (+3,14 pp, RPU CUPED +Rp 11.913 pada 8.376 sesi).",
          business_meaning:
            "Karena pengguna Desktop merespons paket pelengkap keranjang lebih kuat dan Mobile juga naik sehat, fitur ini aman diluncurkan seragam ke 100% trafik tanpa aturan terpisah."
        },
        {
          question_ref: "Q4",
          title: "Koreksi belanja 30 hari lalu memangkas varians pendapatan sebesar 27,8%",
          metric_badge: "-27,8% Varians · Power 77,1% → 83,4%",
          explanation:
            "Karena kebiasaan belanja 30 hari sebelumnya berkorelasi erat dengan transaksi saat tes (r = 0,53), CUPED mengecilkan standard error RPU dari Rp 1.896 menjadi Rp 1.611 (turun 27,8% secara varians). Pada ukuran 4.000 sesi per varian, daya deteksi (statistical power) naik dari 77,1% menjadi 83,4%, melampaui target standar 80% lebih cepat.",
          business_meaning:
            "Menjadikan CUPED prosedur baku membantu tim produk menuntaskan eksperimen harga dan tampilan jauh lebih cepat dengan jumlah pengunjung yang sama."
        }
      ],

      action_plan: [
        {
          priority: "Prioritas 1",
          title: "Rilis ambang gratis ongkir Rp 120 ribu + saran paket ke 100% trafik",
          action:
            "Naikkan eksposur Perlakuan dari 50% menjadi 100% di seluruh halaman checkout Mobile dan Desktop berdasarkan kepastian P(B > A) = 100,00% dan risiko rugi rilis 0,0000 pp.",
          expected_impact:
            "Menangkap tambahan pendapatan checkout sekitar Rp 186,37 Jt/bulan (+Rp 7.765 RPU CUPED di 24.000 sesi bulanan) dengan dampak latensi hanya +1,10 ms.",
          owner: "Product Growth & Tim Engineering Checkout"
        },
        {
          priority: "Prioritas 2",
          title: "Pertahankan kelompok pembanding 5% dan pantau margin subsidi ongkir",
          action:
            "Sisakan 5% trafik sebagai kelompok kontrol pasca-rilis selama 30 hari untuk memastikan lonjakan tidak hanya efek penasaran sesaat dan biaya subsidi ongkir tetap lebih kecil dari tambahan margin kotor.",
          expected_impact:
            "Melindungi profitabilitas dari pembengkakan biaya kirim sekaligus memverifikasi ketahanan kenaikan +1,99 pp dalam jangka menengah.",
          owner: "Finance Partner & Growth Analytics"
        },
        {
          priority: "Prioritas 3",
          title: "Optimalkan tampilan kartu rekomendasi paket khusus layar Mobile",
          action:
            "Pelajari mengapa Desktop naik +3,14 pp sedangkan Mobile +1,34 pp, lalu uji versi kartu tambah-barang satu ketuk yang lebih ringkas di layar ponsel.",
          expected_impact:
            "Membuka ruang kenaikan tambahan pada segmen Mobile yang menyumbang hampir dua pertiga total sesi checkout (15.624 dari 24.000 sesi).",
          owner: "Tim Desain Produk Mobile"
        },
        {
          priority: "Prioritas 4",
          title: "Bakukan audit SRM dan koreksi CUPED pre_spend_30d di semua eksperimen",
          action:
            "Tanamkan query pemeriksaan SRM, batas latensi 5 ms, dan koreksi CUPED ke dalam template laporan A/B test standar perusahaan.",
          expected_impact:
            "Memangkas varians metrik pendapatan ~27,8% dan menaikkan power pada n = 4.000/varian dari 77,1% menjadi 83,4%, mempercepat siklus inovasi produk.",
          owner: "Tim Platform Eksperimen & Data"
        }
      ],

      dashboard_copy: {
        subtitle:
          "Bandingkan hasil checkout Kontrol vs Perlakuan menurut perangkat, kelompok belanja sebelumnya, dan uji validitas eksperimen.",
        tabs: [
          {
            id: "overview",
            label: "Ringkasan Eksperimen",
            desc: "Kenaikan konversi, pendapatan per sesi, dan peluang rilis Bayesian"
          },
          {
            id: "segments",
            label: "Perangkat & Segmen Belanja",
            desc: "Perbandingan Mobile vs Desktop dan rincian tingkat belanja 30 hari lalu"
          },
          {
            id: "validity",
            label: "Validitas & Guardrail",
            desc: "Kewajaran pembagian trafik (SRM), batas kecepatan halaman, dan efisiensi CUPED"
          }
        ],
        filter_labels: {
          device: "Perangkat",
          spend_tier: "Kelompok Belanja 30 Hari Lalu",
          metric: "Fokus Metrik",
          all: "Semua",
          all_devices: "Semua Perangkat",
          all_tiers: "Semua Kelompok Belanja",
          low: "Baru / Rendah",
          mid: "Menengah",
          high: "Tinggi",
          metric_conversion: "Tingkat Konversi",
          metric_revenue: "Pendapatan per Sesi",
          metric_latency: "Kecepatan Halaman (ms)",
          reset: "Reset Filter",
          records_label: "Sesi Checkout"
        },
        panel_guides: {
          "bi-c2-compare": {
            how_to_read: "Batang berdampingan membandingkan Kontrol dan Perlakuan pada fokus metrik terpilih (konversi, pendapatan per sesi, atau latensi) sesuai filter aktif.",
            look_for: "Untuk konversi dan pendapatan, batang Perlakuan yang lebih tinggi berarti menang; untuk latensi halaman, keduanya harus sejajar agar checkout tetap cepat."
          },
          "bi-c2-posterior": {
            how_to_read: "Dua kurva lonceng menunjukkan kisaran konversi yang masuk akal bagi Kontrol dan Perlakuan setelah eksperimen, lengkap dengan garis acuan pemisah.",
            look_for: "Tumpang tindih yang sangat tipis menandakan kepastian tinggi bahwa Perlakuan benar-benar unggul dan bukan sekadar kebetulan."
          },
          "bi-c2-gauge": {
            how_to_read: "Busur setengah lingkaran menampilkan aproksimasi probabilitas Bayesian P(Perlakuan > Kontrol) yang dihitung langsung untuk filter perangkat dan kelompok belanja aktif.",
            look_for: "Angka di atas 95% mendukung keputusan rilis penuh; amati perubahan kepastian saat menyaring segmen yang lebih sempit."
          },
          "bi-c2-tbl-summary": {
            how_to_read: "Merangkum jumlah sesi Kontrol dan Perlakuan, tingkat konversi, pendapatan per sesi, dan status arah kenaikan di segmen aktif.",
            look_for: "Pastikan selisih tetap positif di seluruh baris dan perhatikan ukuran sampel agar irisan kecil tetap dibaca secara proporsional."
          },
          "bi-c2-seg-bar": {
            how_to_read: "Batang berkelompok membandingkan Kontrol vs Perlakuan lintas perangkat dan segmen belanja. Klik batang perangkat untuk memfilter Mobile atau Desktop.",
            look_for: "Pastikan Perlakuan menang di Mobile maupun Desktop agar hasil keseluruhan tidak tertipu komposisi trafik (Simpson's Paradox)."
          },
          "bi-c2-lift-div": {
            how_to_read: "Batang menyebar menunjukkan selisih tepat (Perlakuan dikurangi Kontrol): menjulur ke kanan untuk kenaikan dan ke kiri bila turun.",
            look_for: "Semua batang mengarah ke kanan menandakan dampak seragam positif; bandingkan panjangnya untuk melihat segmen paling responsif."
          },
          "bi-c2-tbl-segments": {
            how_to_read: "Menampilkan setiap kombinasi Perangkat × Kelompok Belanja sebelumnya lengkap dengan konversi, RPU, dan batang data selisih.",
            look_for: "Perhatikan bagaimana kelompok belanja masa lalu yang lebih tinggi menghasilkan RPU jauh lebih besar — alasan pre_spend_30d efektif bagi CUPED."
          },
          "bi-c2-power": {
            how_to_read: "Garis melacak peluang tes menangkap efek nyata seiring bertambahnya sesi per kelompok, membandingkan metode mentah vs CUPED.",
            look_for: "Lihat garis CUPED menembus target 80% lebih ke kiri, artinya eksperimen masa depan bisa selesai lebih cepat dengan trafik lebih hemat."
          },
          "bi-c2-cuped": {
            how_to_read: "Batang berkelompok membandingkan estimasi lift, standard error, dan setengah lebar interval kepercayaan 95% sebelum (Mentah) dan sesudah CUPED.",
            look_for: "Batang standard error dan interval kepercayaan yang lebih pendek di CUPED membuktikan pemangkasan varians 27,8%."
          },
          "bi-c2-tbl-guardrail": {
            how_to_read: "Mengaudit kewajaran pembagian trafik (SRM chi-square), tambahan waktu muat terhadap batas 5,0 ms, reduksi varians CUPED, dan keputusan rilis dengan lencana LULUS/GAGAL.",
            look_for: "Seluruh baris guardrail harus berstatus LULUS sebelum memercayai kenaikan omzet — satu saja GAGAL berarti eksperimen perlu diulang."
          }
        }
      },

      infographic_copy: {
        title: "Apakah Aturan Checkout Baru Benar-Benar Menaikkan Penjualan?",
        subtitle: "Kewajaran pembagian trafik, penyaringan noise, dan risiko rilis Bayesian dalam satu pandangan ringkas.",
        hero: [
          {
            label: "Peluang Perlakuan Mengungguli Kontrol",
            meaning: "Tingkat kepastian model Bayesian bahwa ambang gratis ongkir baru plus saran paket lebih baik dari aturan lama."
          },
          {
            label: "Kenaikan Konversi Checkout",
            meaning: "Tambahan poin persentase pengunjung yang berhasil menyelesaikan pembayaran."
          },
          {
            label: "Pemangkasan Varians CUPED",
            meaning: "Porsi kebisingan acak pendapatan yang hilang setelah disesuaikan dengan kebiasaan belanja sebelumnya."
          }
        ],
        flow_title: "Dari Pembagian Trafik Acak hingga Keputusan Rilis",
        flow_steps: [
          { label: "Total sesi checkout", note: "Seluruh kunjungan checkout teracak yang diaudit kebersihan pencatatannya." },
          { label: "Pembagian Kontrol vs Perlakuan", note: "Keseimbangan trafik yang diverifikasi lewat uji kewajaran Sample Ratio Mismatch." },
          { label: "Transaksi selesai tiap kelompok", note: "Jumlah pengunjung yang tuntas membayar pada masing-masing versi checkout." },
          { label: "Keputusan rilis", note: "Keputusan akhir yang memadukan kepastian statistik, batas kecepatan halaman, dan risiko salah pilih." }
        ],
        waffle_title: "Transaksi Selesai per Seratus Kunjungan",
        waffle_caption: "Dari setiap seratus sesi checkout, {a} selesai membayar pada aturan lama dibanding {b} dengan ambang gratis ongkir baru dan rekomendasi paket.",
        waffle_unit: "transaksi per seratus sesi",
        waffle_groups: [
          { label: "Kontrol (aturan lama)" },
          { label: "Perlakuan (aturan baru + paket)" }
        ],
        compare_title: "Estimasi Pendapatan Lebih Presisi dengan CUPED (Standard Error)",
        compare_caption: "Mengurangi pola belanja sebelumnya memangkas standard error pendapatan per sesi dari {a} mentah menjadi {b} — kesimpulan lebih cepat dari trafik yang sama.",
        compare_items: [
          { label: "Tanpa CUPED" },
          { label: "Dengan CUPED" }
        ],
        concepts: [
          {
            term: "A/B test",
            analogy: "Seperti membagi pintu masuk toko menjadi dua jalur kembar agar dua papan promo diuji pada jam dan keramaian yang persis sama.",
            one_liner: "Pengacakan pengunjung memisahkan dampak asli fitur baru dari kebetulan musiman."
          },
          {
            term: "CUPED",
            analogy: "Ibarat menilai sepatu lari baru setelah memperhitungkan catatan waktu terbaik tiap pelari bulan lalu.",
            one_liner: "Memakai riwayat belanja pra-tes menghapus perbedaan alami antar pembeli agar kenaikan omzet lebih cepat terbaca."
          },
          {
            term: "Probabilitas Bayesian",
            analogy: "Alih-alih skor statistik kaku, metode ini menjawab langsung: seberapa yakin versi baru menang, dan berapa ruginya bila salah pilih?",
            one_liner: "Kurva posterior mengubah data tes menjadi peluang menang dan taksiran risiko rilis yang lugas."
          }
        ],
        takeaway: "Semua pengujian mengarah ke kesimpulan yang sama: batas gratis ongkir lebih ringan bersama saran paket menaikkan konversi dan pendapatan di Mobile maupun Desktop tanpa memperlambat halaman — layak dirilis penuh."
      },

      business_problem:
        "Tim Product Growth ingin menguji ambang gratis ongkir Rp 120.000 yang dipadukan dengan saran paket pelengkap keranjang dibanding ambang lama Rp 150.000. Karena pendapatan per sesi e-commerce banyak bernilai nol dan sesekali sangat besar, A/B test biasa rentan meleset dan menyembunyikan perbedaan Mobile vs Desktop. Pipeline ini menegakkan uji keadilan trafik (SRM), pengurangan noise pra-tes (CUPED), kesetaraan antar perangkat, serta keputusan rilis berbasis risiko rugi Bayesian.",
      executive_summary:
        "Dari 24.000 sesi checkout yang diacak (SRM chi2=1,91, p=0,167), penurunan ambang gratis ongkir dengan smart bundle nudge menaikkan konversi sebesar +1,99 pp (11,36% -> 13,34%, p=2,88e-06) dan pendapatan per sesi terkoreksi CUPED sebesar +Rp 7.765. Penyesuaian kovariat belanja 30 hari sebelumnya memangkas varians estimator RPU sebesar 27,8%, sementara model Bayesian Beta-Binomial menghasilkan P(B > A) = 100,00% dengan expected loss 0,0000 pp (RILIS).",
      methodology_steps: [
        "Mengaudit integritas pembagian trafik dengan uji Sample Ratio Mismatch (SRM) chi-square Pearson terhadap pembagian 50/50 serta memverifikasi guardrail latensi halaman <5 ms.",
        "Menjalankan query SQLite CTE dan window in-memory untuk memeriksa porsi varian, komposisi perangkat, dan keseimbangan kuartil kovariat pra-eksperimen.",
        "Menghitung uji Z dua proporsi, interval kepercayaan 95% unpooled, serta kurva power statistik / MDE mentah vs CUPED.",
        "Menerapkan penyesuaian CUPED memakai pre_spend_30d (theta = Cov(Y,X)/Var(X)) untuk mengecilkan standard error RPU dan menghilangkan noise pra-tes.",
        "Menstratifikasi lift konversi dan lift RPU CUPED pada tier Mobile dan Desktop (pemeriksaan Simpson's Paradox) serta menurunkan keputusan rilis Monte Carlo Beta(1,1)."
      ],
      business_recommendations: [
        "RILIS (SHIP) ambang gratis ongkir Rp 120 ribu + smart bundle nudge ke 100% traffic: Bayesian P(B > A) = 100,00% dengan risiko kerugian nyaris nol (expected loss 0,0000 pp dibanding biaya peluang 1,99 pp bila menahan rilis).",
        "Raih potensi tambahan pendapatan checkout sekitar Rp 186,37 Jt/bulan (estimasi CUPED +Rp 7.765/sesi pada 24.000 sesi bulanan, p=1,44e-06).",
        "Terapkan serentak pada Mobile (lift konversi +1,34 pp, RPU +Rp 5.513) maupun Desktop (lift konversi +3,14 pp, RPU +Rp 11.913) tanpa pembalikan Simpson's Paradox dan dampak latensi hanya +1,10 ms.",
        "Standardisasi penyesuaian CUPED berbasis pre_spend_30d di seluruh platform eksperimen: varians turun 27,8%, meningkatkan statistical power pada n=4.000/varian dari 77,1% menjadi 83,4% sehingga kecepatan eksperimen meningkat."
      ],
      kpi_labels: [
        "Lift Conversion Rate",
        "Lift RPU CUPED (IDR)",
        "Bayesian P(Perlakuan > Kontrol)",
        "Guardrail SRM & Latensi"
      ],
      kpi_details: [
        "Perlakuan 13,34% vs Kontrol 11,36% (CI 95% [+1,15; +2,82] pp, p=2,88e-06)",
        "SE CUPED Rp 1.611 vs SE mentah Rp 1.896 (r=0,53, CI 95% [Rp 4.607; Rp 10.923])",
        "Keputusan posterior Beta(1,1): RILIS; lift kredibel 95% [+1,16; +2,82] pp",
        "Pembagian trafik 12.107 vs 11.893 (chi2=1,91); selisih latensi tetap jauh di bawah ambang 5,0 ms"
      ],
      tldr: {
        problem:
          "Tim produk butuh bukti nyata apakah menurunkan syarat gratis ongkir dari Rp 150 ribu ke Rp 120 ribu plus saran paket benar-benar menaikkan penjualan tanpa memperlambat halaman.",
        finding:
          "Konversi naik +1,99 pp dan pendapatan terkoreksi CUPED naik +Rp 7.765/sesi (~Rp 186,37 Jt/bulan), dengan pembagian trafik adil, latensi hanya +1,10 ms, dan menang di Mobile maupun Desktop.",
        action:
          "Luncurkan fitur baru ke 100% pengguna, pantau margin ongkir lewat pembanding 5%, dan jadikan CUPED standar semua eksperimen berikutnya."
      },
      pipeline_flow: [
        {
          step: "01",
          title: "Sesi checkout mentah",
          detail: "24.000 baris sesi teracak berisi varian, perangkat, belanja 30 hari lalu, konversi, omzet, dan latensi halaman.",
          icon: "database"
        },
        {
          step: "02",
          title: "Audit guardrail SQL",
          detail: "Query CTE dan window memastikan pembagian 50/50 adil, halaman tetap cepat, dan riwayat belanja seimbang.",
          icon: "code"
        },
        {
          step: "03",
          title: "Model CUPED & Bayesian",
          detail: "Uji Z, pengurangan noise pra-tes (CUPED), kurva power, dan simulasi posterior Beta-Binomial.",
          icon: "sigma"
        },
        {
          step: "04",
          title: "Keputusan rilis",
          detail: "Risiko salah pilih dan kesetaraan perangkat mengubah bukti statistik menjadi rekomendasi rilis 100%.",
          icon: "target"
        }
      ],
      dataset_profile: {
        summary:
          "24.000 sesi checkout acak yang terbagi menjadi Kontrol (aturan lama Rp 150 ribu) dan Perlakuan (aturan baru Rp 120 ribu + rekomendasi paket). Ini adalah benchmark sintetis terkalibrasi dengan seed tetap — bukan log toko nyata — dirancang agar belanja sebelumnya berkorelasi realistis dengan pendapatan sesi (r = 0,53) untuk mendemonstrasikan metode CUPED secara utuh.",
        rows_label: "Sesi (Kontrol / Perlakuan)",
        window_label: "Strata eksperimen",
        source_note:
          "Dibuat oleh pipelines/case2_ab_bayesian/generate_data.py ke CSV dan dianalisis oleh analyze.py dengan audit guardrail SQLite di memori.",
        columns: [
          { name: "session_id", type: "TEXT", unit: "id", meaning: "Nomor unik tiap kunjungan ke halaman checkout." },
          { name: "user_id", type: "TEXT", unit: "id", meaning: "Kode pengguna anonim (token acak, tidak merujuk ke identitas nyata)." },
          { name: "variant", type: "TEXT", unit: "kategori", meaning: "Versi checkout yang dilihat pembeli: Control (batas lama Rp 150 ribu) atau Treatment (Rp 120 ribu + saran paket)." },
          { name: "device_tier", type: "TEXT", unit: "kategori", meaning: "Mobile atau Desktop — diperiksa terpisah agar komposisi perangkat tidak menipu hasil total." },
          { name: "pre_spend_30d", type: "REAL", unit: "IDR", meaning: "Total belanja pengguna selama 30 hari sebelum tes dimulai — dipakai sebagai patokan awal metode CUPED." },
          { name: "converted", type: "INTEGER (0/1)", unit: "flag", meaning: "1 jika pengunjung selesai membayar, 0 jika batal di tengah jalan." },
          { name: "revenue_idr", type: "REAL", unit: "IDR", meaning: "Nilai transaksi checkout dalam rupiah — bernilai nol jika tidak terjadi pembelian." },
          { name: "page_latency_ms", type: "REAL", unit: "ms", meaning: "Waktu muat halaman dalam milidetik — pengaman teknis agar tampilan baru tidak bikin checkout lemot (< 5,0 ms)." }
        ]
      },
      chart_guides: {
        bayesian_posterior: {
          title: "Posterior Bayesian tingkat konversi",
          caption: "Rentang tingkat konversi yang masuk akal untuk Kontrol dan Perlakuan setelah mengamati 24.000 sesi.",
          how_to_read:
            "Setiap kurva lonceng menunjukkan kisaran konversi asli masing-masing versi. Makin sedikit kedua kurva bertumpuk, makin yakin kita satu versi benar-benar unggul.",
          takeaway:
            "Kurva Perlakuan berdiri utuh di kanan Kontrol tanpa tumpang tindih berarti, memberi P(B > A) = 100,00% dan risiko rugi rilis 0,0000 pp."
        },
        power_curve: {
          title: "Power statistik: mentah vs CUPED",
          caption: "Peluang tes menangkap efek nyata seiring bertambahnya sesi per kelompok, sebelum dan sesudah CUPED.",
          how_to_read:
            "Perhatikan titik saat garis melewati target 80%. Garis yang menembus 80% lebih ke kiri berarti tes bisa selesai lebih cepat dengan pengunjung lebih sedikit.",
          takeaway:
            "CUPED selalu unggul di tiap ukuran sampel — menaikkan power pada n = 4.000/varian dari 77,1% menjadi 83,4%."
        },
        cuped_comparison: {
          title: "Lift pendapatan per sesi: mentah vs CUPED",
          caption: "Perbandingan selisih pendapatan, standard error, dan rentang ketidakpastian 95% sebelum dan sesudah CUPED.",
          how_to_read:
            "Batang error yang lebih pendek menandakan noise lebih kecil dan taksiran tambahan rupiah per sesi yang jauh lebih presisi.",
          takeaway:
            "CUPED menekan standard error dari Rp 1.896 ke Rp 1.611 (-27,8% varians) sambil mengonfirmasi kenaikan nyata +Rp 7.765."
        },
        segment_breakdown: {
          title: "Konversi per segmen perangkat",
          caption: "Perbandingan konversi Kontrol vs Perlakuan khusus pengguna Mobile dan Desktop.",
          how_to_read:
            "Pastikan batang Perlakuan lebih tinggi daripada Kontrol di kedua kelompok perangkat, bukan hanya di angka gabungan.",
          takeaway:
            "Perlakuan menang jelas di Mobile (+1,34 pp) dan lebih kuat lagi di Desktop (+3,14 pp), memastikan tidak ada jebakan Simpson's Paradox."
        }
      },
      equation_guides: [
        {
          name: "Pemeriksaan SRM & uji Z dua proporsi",
          intuition:
            "Ibarat memeriksa koin dulu sebelum percaya hasil lemparan: SRM memastikan pembagian 50/50 tidak miring (12.107 vs 11.893), baru kemudian uji Z mengecek apakah lompatan konversi +1,99 pp terlalu besar untuk terjadi karena kebetulan."
        },
        {
          name: "Penyesuaian CUPED",
          intuition:
            "Bayangkan menguji sepatu lari baru dengan mencatat waktu pelari di lintasan. Kalau catatan waktu tiap pelari disesuaikan dengan rekor pribadi bulan lalu, perbedaan stamina alami langsung terhapus dan efek asli sepatu terlihat jelas — di sini, belanja 30 hari lalu berfungsi sebagai patokan awal itu."
        },
        {
          name: "Power & efek minimum terdeteksi (MDE)",
          intuition:
            "Seperti menyetel pembesaran teropong: statistical power menunjukkan seberapa besar peluang sampel kita mampu menangkap efek yang nyata, sedangkan MDE adalah ukuran perubahan terkecil yang bisa dideteksi tanpa mengulur waktu tes."
        },
        {
          name: "Posterior Bayesian & expected loss",
          intuition:
            "Alih-alih angka statistik yang kaku, ini langsung menjawab pertanyaan direktur produk: 'Berapa persen peluang desain baru ini menang, dan kalau kita salah pilih, berapa poin konversi yang berisiko hilang?'"
        }
      ],
      sql_guides: [
        {
          title: "Ringkasan SRM & guardrail",
          purpose: "Menghitung sesi per varian, persentase pembagian trafik, dan rata-rata latensi agar masalah pembagian ketahuan sejak awal."
        },
        {
          title: "Pemeriksaan stratifikasi perangkat",
          purpose: "Menghitung konversi dan pendapatan tiap varian di dalam Mobile dan Desktop secara terpisah untuk mencegah Simpson's Paradox."
        },
        {
          title: "Keseimbangan kuartil kovariat",
          purpose: "Membagi pembeli ke empat kelompok belanja 30 hari lalu dengan NTILE(4) untuk memastikan kedua varian seimbang di garis start."
        }
      ],
      glossary: [
        { term: "SRM (Sample Ratio Mismatch)", definition: "Uji kewajaran untuk memastikan pembagian pengunjung 50/50 benar-benar terjadi sesuai rencana. Jika melenceng, seluruh hasil tes tidak layak dipakai." },
        { term: "CUPED", definition: "Teknik memakai data perilaku pembeli sebelum eksperimen untuk menghapus perbedaan alami antar pelanggan, sehingga efek fitur terlihat lebih tajam." },
        { term: "P-Value", definition: "Seberapa kecil peluang selisih yang terlihat muncul secara kebetulan bila fitur sebenarnya tidak berdampak. Angka p = 2,88e-06 berarti kebetulan nyaris mustahil." },
        { term: "Expected Loss", definition: "Rata-rata poin konversi yang berisiko hilang jika kita merilis satu versi dan ternyata versi itu lebih buruk — ukuran risiko bisnis yang langsung bisa dibaca." },
        { term: "Simpson's Paradox", definition: "Jebakan statistik ketika hasil gabungan tampak naik padahal di dalam masing-masing subkelompok (seperti Mobile dan Desktop) arahnya justru berbalik." }
      ],
      limitations: [
        {
          title: "Data sintetis terkalibrasi",
          detail: "Baris sesi dibangkitkan secara deterministik dengan seed tetap dan efek positif terukur agar seluruh alur SRM -> CUPED -> Bayesian bisa diaudit transparan."
        },
        {
          title: "Independensi sesi & efek kebaruan",
          detail: "Uji standar menganggap tiap sesi independen; pada penerapan langsung, analisis perlu dikelompokkan per pengguna dan dipantau apakah efek bertahan setelah rasa penasaran mereda."
        },
        {
          title: "Omzet kotor vs biaya subsidi ongkir",
          detail: "Proyeksi Rp 186,37 Jt/bulan mencerminkan tambahan pendapatan checkout dan belum mengurangi tambahan biaya subsidi ongkir dari batas Rp 120.000."
        },
        {
          title: "Langkah lanjutan ke produksi",
          detail: "Daftarkan ukuran sampel sebelum tes langsung, pasang peringatan otomatis untuk SRM dan latensi, pantau laba bersih setelah ongkir, dan sisakan 5% holdout selama 30 hari."
        }
      ]
    }
  };
})(typeof window !== "undefined" ? window : globalThis);
