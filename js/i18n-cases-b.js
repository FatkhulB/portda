/*
 * Case study copy (EN / ID) for Case 3 (credit risk) and Case 4 (IDX portfolio risk).
 * Grounded storytelling (/writing-shape + /teach): every technical concept is introduced
 * in plain everyday language before later sections lean on it.
 * Every numeric figure quoted here matches data/portfolio_data.json verbatim.
 */
(function (global) {
  "use strict";

  global.PortfolioI18nCases = global.PortfolioI18nCases || {};

  /* ------------------------------------------------------------------ */
  /* Case 3 - Fintech credit risk scorecard & expected-profit cutoff     */
  /* ------------------------------------------------------------------ */
  global.PortfolioI18nCases["fintech-credit-risk-cutoff"] = {
    en: {
      title: "Fintech Credit Risk Scorecard & Expected Profit Cutoff Optimization",
      subtitle: "Zero-Leakage Laplace WoE/IV, BFGS Logistic PD & Economic Underwriting Thresholds",
      domain: "Fintech Credit Risk & Decision Science",
      card_hook:
        "Replacing rigid loan rejection rules with a transparent default score that raises portfolio profit by 20% while cutting bad loans nearly in half.",
      dashboard_badge: "3 Dashboard Views · Live Cutoff Slider",

      background_story: {
        situation:
          "A digital consumer lender reviewing 8,000 unsecured personal loan applications was still relying on rigid pass-or-fail checklists — rejecting anyone who triggered a single hard threshold while approving everyone else blindly. When bad loans climbed, the risk team tightened rules across the board, turning away creditworthy borrowers alongside genuinely risky ones.",
        challenge:
          "Building a statistical credit score is easy to get wrong in two costly ways. First, many scorecards accidentally peek at test data while grouping or scaling borrower traits (called data leakage), making the model look sharper on paper than it performs in real underwriting. Second, even a strong risk score is incomplete on its own: knowing who is riskier does not tell the credit committee where to draw the exact approval line in rupiah.",
        business_impact:
          "Loan economics are sharply asymmetric: every repaid loan earns an 18% net interest margin, whereas a defaulted loan loses roughly 70% of its principal (Loss Given Default, or LGD). That means a single bad loan erases the interest profit from almost four good borrowers. Approving everyone on the 2,000-loan holdout book leaves bad loans (Non-Performing Loans, or NPL) at 12.55% and leaves Rp 658.07M in preventable losses on the table.",
        objective:
          "This study locks away 25% of applications (2,000 loans) before any feature grouping or math begins, builds a transparent Probability of Default (PD) scorecard purely on the 6,000 training applications using Weight of Evidence and Information Value (WoE/IV), and sweeps 25 approval cutoffs on the untouched holdout loans to find the exact threshold that maximizes rupiah profit."
      },

      problem_questions: [
        {
          code: "Q1",
          question: "Which borrower signals best separate reliable payers from applicants likely to default within 12 months?",
          why_it_matters:
            "Knowing which credit-bureau variables carry the strongest predictive power tells data engineering where to focus data verification and drift monitoring."
        },
        {
          code: "Q2",
          question: "Does the scorecard still separate risky from safe borrowers on 2,000 loans it never saw during training?",
          why_it_matters:
            "Honest out-of-sample testing proves the model ranks real future applicants cleanly rather than memorizing quirks of past loans."
        },
        {
          code: "Q3",
          question: "Where should the lender draw the exact PD approval line to maximize total rupiah profit?",
          why_it_matters:
            "Too strict a cutoff turns away profitable borrowers; too loose a cutoff admits defaults whose 70% principal loss wipes out 18% interest gains."
        },
        {
          code: "Q4",
          question: "How tightly are defaults concentrated inside the riskiest deciles of applicants?",
          why_it_matters:
            "If the riskiest 10%–20% of applicants drive over half of all defaults, routing just that slice away from unsecured loans transforms portfolio quality."
        }
      ],

      data_prep_steps: [
        {
          title: "Lock a stratified 75/25 train-holdout split before any transformation",
          detail:
            "Split all 8,000 applications deterministically into 6,000 training loans and 2,000 untouched holdout loans — preserving the exact default rate in both halves — before computing a single bin edge, mean, or standard deviation."
        },
        {
          title: "Fit train-only bins and Laplace-smoothed WoE with unseen fallback",
          detail:
            "Created 5 quantile bins for continuous traits and domain bins ('0', '1', '2+') for prior delinquencies using training rows only, computed Laplace (+0.5) Weight of Evidence to avoid divide-by-zero errors, and added a 'missing': 0.0 fallback for future unseen values."
        },
        {
          title: "Train a regularized logistic scorecard using frozen train statistics",
          detail:
            "Standardized WoE inputs with training-only mean and standard deviation, then solved L2-regularized logistic regression (lambda = 1.0) via BFGS with exact analytical gradients so weights stay smooth and auditable."
        },
        {
          title: "Score the 2,000 holdout loans and aggregate live cross-filter cells",
          detail:
            "Scored the untouched holdout book into 10 risk deciles (Decile 1 riskiest to Decile 10 safest) and pre-grouped cells by past-due history, risk band, and PD ceiling so the BI cutoff slider recomputes live profit and NPL accurately."
        }
      ],

      key_findings: [
        {
          question_ref: "Q1",
          title: "Debt burden and credit-limit usage dominate default prediction",
          metric_badge: "dti_ratio IV = 0.533 · Utilization IV = 0.462",
          explanation:
            "Measuring each trait's Information Value on the 6,000 training loans shows monthly debt-to-income ratio (dti_ratio, IV = 0.533, Very Strong) and revolving credit utilization (IV = 0.462, Strong) far outrank past-due count (IV = 0.253), monthly income (IV = 0.189), and job tenure (IV = 0.125).",
          business_meaning:
            "How stretched an applicant already is matters much more than how much they earn on paper — credit-bureau debt and utilization feeds deserve strict verification."
        },
        {
          question_ref: "Q2",
          title: "Zero-leakage holdout testing confirms strong real-world risk ranking",
          metric_badge: "ROC-AUC 0.809 · KS 46.0% · Gini 0.619",
          explanation:
            "On the 2,000 untouched holdout loans, the frozen scorecard reaches an ROC-AUC of 0.809, a Kolmogorov-Smirnov (KS) separation of 46.0%, and a Gini coefficient of 0.619 — confirming clear separation between payers and defaulters without any training leakage.",
          business_meaning:
            "Because the scorecard relies on five transparent WoE-binned signals rather than a black box, risk committees and regulators can audit every single decline reason."
        },
        {
          question_ref: "Q3",
          title: "Capping approvals at PD ≤ 20.00% raises expected profit by +20.2% while halving NPL",
          metric_badge: "Rp 3.91B Profit (+Rp 658.07M) · NPL 6.88%",
          explanation:
            "Under an 18% margin and 70% LGD, the theoretical break-even point is PD = 20.45% (0.18 / (0.18 + 0.70)). Sweeping 25 candidate cutoffs on the 2,000 holdout loans confirms profit peaks right next to it at PD ≤ 20.00%: the lender still approves 80.0% of applicants (1,600 loans), slashes realized NPL from 12.55% to 6.88%, and lifts expected profit from Rp 3.26B (approve-all) to Rp 3.91B (+Rp 658.07M, +20.2%), with Rp 3.96B realized profit.",
          business_meaning:
            "Declining just the riskiest one-fifth of applicants protects the portfolio from value-destroying defaults while keeping loan volume healthy at 80.0%."
        },
        {
          question_ref: "Q4",
          title: "Just the riskiest 20% of applicants generate over half of all defaults",
          metric_badge: "Top-2 Deciles Capture 56.2% of Defaults",
          explanation:
            "Ranking holdout loans into 10 equal buckets of 200 loans exposes dramatic concentration: Decile 1 (riskiest 10%) suffers a 49.5% default rate (99 defaults, 3.94x average lift), capturing 39.4% of all defaults alone. Deciles 1 and 2 combined account for 56.2% of every default, whereas the safest bucket (Decile 10) sees only 2 defaults (1.0%).",
          business_meaning:
            "Underwriting doesn't need blunt across-the-board tightening — isolating Decile 1 and 2 alone removes the majority of credit losses."
        }
      ],

      action_plan: [
        {
          priority: "Priority 1",
          title: "Deploy the automated PD ≤ 20.00% approval cutoff in underwriting",
          action:
            "Replace rigid single-rule rejections with the frozen WoE logistic scorecard and set automatic unsecured loan approval at predicted PD ≤ 20.00%.",
          expected_impact:
            "Raises expected profit on 2,000-loan scale from Rp 3.26B to Rp 3.91B (+Rp 658.07M, +20.2%) and cuts realized NPL from 12.55% to 6.88% while approving 80.0% of applicants.",
          owner: "Head of Credit Risk & Underwriting"
        },
        {
          priority: "Priority 2",
          title: "Route Decile 1 applicants away from unsecured loans",
          action:
            "Auto-decline Decile 1 applications (49.5% default rate, 3.94x lift, capturing 39.4% of all defaults in 10% of volume) for standard unsecured credit, or offer collateralized micro-limits after manual income verification.",
          expected_impact:
            "Eliminates nearly four out of every ten portfolio defaults while preserving a safe secured-credit pathway for borderline applicants.",
          owner: "Credit Policy & Operations"
        },
        {
          priority: "Priority 3",
          title: "Prioritize debt-ratio & credit-utilization feeds with monthly drift checks",
          action:
            "Enforce bureau completeness SLAs on dti_ratio (IV = 0.533) and credit_utilization (IV = 0.462) and track monthly PSI/IV population drift against the frozen training WoE dictionary.",
          expected_impact:
            "Catches data-feed breakage or economic shifts early before borrower behavior drifts away from model calibration.",
          owner: "Risk Data Engineering"
        },
        {
          priority: "Priority 4",
          title: "Tie cutoff reviews directly to funding cost and recovery rate shifts",
          action:
            "Maintain strict pre-split WoE governance and automatically recalculate the break-even PD threshold (r / (r + LGD)) whenever funding costs shift the 18% net margin or collections alter the 70% LGD.",
          expected_impact:
            "Keeps underwriting aligned to real rupiah profitability across changing interest-rate cycles rather than static historical score cuts.",
          owner: "Credit Risk & Treasury Finance"
        }
      ],

      dashboard_copy: {
        subtitle:
          "Simulate loan approval rules on 2,000 untouched holdout applications by risk cutoff, past-due history, and risk band.",
        tabs: [
          {
            id: "overview",
            label: "Credit Portfolio Overview",
            desc: "Live approval rate, bad-loan ratio (NPL), and profit by risk decile"
          },
          {
            id: "factors",
            label: "Risk Drivers (WoE & IV)",
            desc: "Which borrower signals separate good payers from defaulters best"
          },
          {
            id: "cutoff",
            label: "Profit Cutoff Simulation",
            desc: "Expected vs realized profit curve across 25 PD approval thresholds"
          }
        ],
        filter_labels: {
          pd_cutoff: "Max Approved Default Risk (PD Cutoff)",
          past_due: "Past-Due History (12M)",
          risk_band: "Risk Band",
          all: "All",
          all_past_due: "All Histories",
          past_due_0: "0 Times (Clean)",
          past_due_1: "1 Time",
          past_due_2plus: "2+ Times",
          all_risk_bands: "All Risk Bands",
          risk_low: "Low Risk (Deciles 7–10)",
          risk_medium: "Medium Risk (Deciles 4–6)",
          risk_high: "High Risk (Deciles 1–3)",
          reset: "Reset to Optimal (20%)",
          records_label: "Holdout Loans"
        },
        panel_guides: {
          "bi-c3-decile-dr": {
            how_to_read: "Bars show actual default rates across risk deciles from riskiest (D1) to safest (D10), with a horizontal reference line marking the overall holdout average. Click any decile bar to filter its risk band.",
            look_for: "Look for a steep staircase dropping smoothly from left to right — confirming the scorecard separates high-risk applicants cleanly."
          },
          "bi-c3-decile-vol": {
            how_to_read: "Stacked or grouped bars display how many holdout loans are approved versus declined inside each risk decile at your chosen PD cutoff.",
            look_for: "Slide the PD cutoff left and right to watch approvals disappear from the riskiest left-hand deciles first while keeping safe deciles intact."
          },
          "bi-c3-tbl-decile": {
            how_to_read: "Lists holdout loan count, defaults, default rate, cumulative bad capture, and risk lift per decile under active filters.",
            look_for: "Notice how Deciles 1 and 2 together capture over half of all defaults despite representing only one-fifth of applicants."
          },
          "bi-c3-iv": {
            how_to_read: "Horizontal bars rank each borrower attribute by train-only Information Value (IV) — longer bars carry stronger power to separate payers from defaulters.",
            look_for: "Debt-to-income ratio and credit utilization stand well above other features, marking them as top data-quality priorities."
          },
          "bi-c3-roc": {
            how_to_read: "Plots true-positive default capture (vertical) against false-alarm rate (horizontal) on 2,000 unseen holdout loans; the diagonal marks random coin-flip guessing.",
            look_for: "The wide bow above the diagonal reflects an AUC of 0.809 and KS of 46.0% achieved without any test leakage."
          },
          "bi-c3-risk-matrix": {
            how_to_read: "Cross-tabulates prior past-due history (rows: 0, 1, 2+) against model risk bands (columns: Low, Medium, High), displaying default rate and approved loan count in each cell.",
            look_for: "Watch darker high-default cells cluster in the High Risk + repeated past-due corner — and vanish as you tighten the PD cutoff."
          },
          "bi-c3-tbl-iv": {
            how_to_read: "Reports each predictor's exact train-only IV value alongside its standard credit-scoring strength tier (Medium, Strong, Very Strong).",
            look_for: "Focus bureau validation and monthly drift monitoring on features rated Strong or Very Strong first."
          },
          "bi-c3-profit-live": {
            how_to_read: "Curves compare expected profit and realized holdout profit across 25 candidate PD cutoffs, annotated with both the break-even PD line and your active cutoff marker.",
            look_for: "Notice profit peaks right near the theoretical 20.45% break-even line — approving riskier loans to the right destroys net rupiah value."
          },
          "bi-c3-tbl-cutoff": {
            how_to_read: "Compares approval rate, expected NPL, realized NPL, expected profit, and realized profit across candidate cutoff rows, highlighting your active threshold.",
            look_for: "Compare the 20% optimal row against the 45% or approve-all rows to see how declining the riskiest 20% boosts profit by +20.2%."
          }
        }
      },

      infographic_copy: {
        title: "Turning Credit Risk Scores into Higher Portfolio Profit",
        subtitle: "How zero-leakage scoring and break-even economics cut bad loans nearly in half while keeping approvals healthy.",
        hero: [
          {
            label: "Holdout ROC-AUC",
            meaning: "How cleanly the frozen scorecard ranks defaulters ahead of reliable payers on unseen applications."
          },
          {
            label: "Optimal PD Approval Cutoff",
            meaning: "Maximum predicted default chance still worth approving once interest margin and default loss are balanced."
          },
          {
            label: "Expected Profit Gain vs Approve-All",
            meaning: "Extra rupiah earned on the holdout book simply by declining the riskiest slice of applicants."
          }
        ],
        flow_title: "What Happens to Untouched Holdout Loans at the Optimal Cutoff",
        flow_steps: [
          { label: "Holdout applications", note: "Fresh loan applications locked aside before any model fitting began." },
          { label: "Approved loans", note: "Applicants passing the automated probability-of-default cutoff." },
          { label: "Repaid loans", note: "Approved borrowers who repaid in full and generated net interest margin." },
          { label: "Defaulted loans", note: "Remaining defaults kept tightly controlled well below the approve-all baseline." }
        ],
        waffle_title: "Bad Loans per Hundred Approved Applications",
        waffle_caption: "Red squares show defaults out of every hundred approved loans: bad loans fall from {a} when approving everyone down to {b} at the optimal cutoff.",
        waffle_unit: "defaults per hundred loans",
        waffle_groups: [
          { label: "Approve all" },
          { label: "Optimal cutoff" }
        ],
        compare_title: "Expected Holdout Profit: Approve All vs Optimal Cutoff",
        compare_caption: "Filtering out high-risk applicants lifts expected portfolio profit from {a} under approve-all up to {b} — earning more money from fewer loans.",
        compare_items: [
          { label: "Approve all" },
          { label: "Optimal cutoff" }
        ],
        concepts: [
          {
            term: "Probability of Default",
            analogy: "Think of a weather rain chance for a loan: a clear percentage showing how likely a borrower is to miss repayment.",
            one_liner: "Replacing rigid pass-fail rules with a calibrated default probability lets credit teams price and filter risk smoothly."
          },
          {
            term: "WoE & IV",
            analogy: "Like a report card grading each applicant clue on whether it leans safer or riskier than the typical borrower.",
            one_liner: "Weight of Evidence and Information Value keep scorecards transparent, auditable, and free of black-box surprises."
          },
          {
            term: "Cutoff & break-even",
            analogy: "Because one defaulted loan erases the interest from several repaid loans, there is an exact risk line where approving stops paying off.",
            one_liner: "Setting the approval line right beside break-even maximizes total rupiah profit instead of chasing raw loan volume."
          }
        ],
        takeaway: "Smart underwriting is not about rejecting everyone — declining just the riskiest fifth of applicants removes most defaults and lifts net rupiah profit substantially."
      },

      business_problem:
        "A digital consumer lender needed to replace rigid pass/fail rejections with an auditable Probability of Default (PD) scorecard and a profit-maximizing approval policy. Naive scorecards leak test information when binning or scaling before the train/test split, and optimize AUC without connecting decisions to loan-level interest margin (18%) and Loss Given Default (70%). This pipeline fits WoE/IV strictly on training data and optimizes the economic cutoff on untouched holdout loans.",
      executive_summary:
        "Using a strictly zero-leakage 75/25 stratified split on 8,000 synthetic fintech applications, a Laplace-smoothed WoE/IV Logistic Regression scorecard reaches a holdout ROC-AUC of 0.809 (KS 46.0%, Gini 0.619). Setting the approval cutoff at PD <= 20.00% under an 18% margin and 70% LGD lifts expected holdout profit from Rp 3.26B to Rp 3.91B (+20.2%) while cutting realized NPL to 6.88%.",
      methodology_steps: [
        "Run a deterministic, seeded 75/25 stratified train/holdout split (6,000 train, 2,000 holdout) before any feature transformation so zero test information leaks into the model.",
        "Fit 5-bin quantile edges on continuous predictors and domain bins ('0', '1', '2+') on past_due_count using training data only, then compute Laplace-smoothed (+0.5) Weight of Evidence with a 'missing': 0.0 fallback and Information Value.",
        "Standardize training WoE features with train-only mean/std and fit an L2-regularized Logistic Regression (lambda = 1.0) via SciPy BFGS with exact analytical gradients.",
        "Score the frozen pipeline on the untouched 2,000-loan holdout set to measure Mann-Whitney ROC-AUC, KS statistic, Gini, and 10-decile default capture lift.",
        "Sweep 25 PD cutoffs between 5% and 45% under unit economics (margin r = 18%, LGD = 70%) to maximize Expected Profit versus the approve-all baseline."
      ],
      business_recommendations: [
        "Deploy the PD <= 20.00% automated underwriting cutoff: expected net profit rises from Rp 3.26B (approve-all) to Rp 3.91B (+Rp 658.07M, +20.2%) while still approving 80.0% of applicants.",
        "Auto-decline, or route the top risk decile (Decile 1 lift 3.94x, capturing 39.4% of defaults in 10% of volume) to collateralized micro-limits or manual verification instead of unsecured lending.",
        "Prioritize dti_ratio (IV = 0.533) and credit_utilization (IV = 0.462) in credit-bureau data ingestion, and enforce monthly PSI/IV drift checks against the frozen training WoE dictionary.",
        "Keep strict pre-split WoE governance, and recalibrate the break-even cutoff whenever funding-cost changes shift the interest margin (18%) or LGD (70%)."
      ],
      kpi_labels: [
        "Holdout ROC-AUC / KS",
        "Optimal PD Approval Cutoff",
        "Expected Holdout Portfolio Profit",
        "Top Information Value Feature"
      ],
      kpi_details: [
        "Evaluated strictly on 2,000 untouched holdout loans; top-2 deciles capture 56.2% of all defaults.",
        "Aligned with the 20.45% break-even PD (r=18%, LGD=70%); cuts realized NPL from 12.55% to 6.88%.",
        "Approve-all yields Rp 3.26B expected (Rp 3.25B realized) vs Rp 3.91B expected (Rp 3.96B realized) at cutoff.",
        "Laplace (+0.5) WoE & IV fitted strictly on 6,000 training loans, with 'missing': 0.0 unseen fallback."
      ],
      tldr: {
        problem:
          "Rigid rejection rules turned away good borrowers while letting costly defaults slip through, without linking loan approvals to real rupiah profit and loss.",
        finding:
          "A transparent 5-factor scorecard reaches 0.809 AUC on 2,000 unseen holdout loans, and capping approval at PD ≤ 20.00% raises expected profit by +20.2% (+Rp 658.07M) while cutting NPL from 12.55% to 6.88%.",
        action:
          "Adopt the PD ≤ 20.00% automated cutoff, divert the riskiest decile (49.5% default rate) away from unsecured credit, and monitor debt-ratio and utilization feeds monthly."
      },
      pipeline_flow: [
        {
          step: "01",
          title: "Zero-leakage split",
          detail: "Lock 6,000 train and 2,000 holdout applications deterministically before any binning or scaling.",
          icon: "database"
        },
        {
          step: "02",
          title: "WoE/IV scorecard",
          detail: "Compute Laplace-smoothed Weight of Evidence on train rows only and fit a regularized logistic PD model.",
          icon: "sigma"
        },
        {
          step: "03",
          title: "Holdout validation",
          detail: "Verify ROC-AUC (0.809), KS (46.0%), Gini (0.619), and 10-decile default capture on unseen loans.",
          icon: "chart"
        },
        {
          step: "04",
          title: "Profit cutoff",
          detail: "Sweep 25 PD thresholds under 18% margin and 70% LGD to find the exact profit-maximizing line (20.00%).",
          icon: "target"
        }
      ],
      dataset_profile: {
        summary:
          "8,000 consumer fintech loan applications split 75/25 into 6,000 training and 2,000 holdout rows. This is a statistically calibrated synthetic benchmark generated deterministically with a fixed seed — not real lender data — modeled after Indonesian consumer-credit attributes so the zero-leakage scorecard and economic cutoff can be verified end to end.",
        rows_label: "Synthetic loan applications",
        window_label: "Train / holdout split",
        source_note:
          "Source: pipelines/case3_credit_risk/generate_data.py (NumPy, fixed seed). Stratified split on default_flag is locked before modeling.",
        columns: [
          { name: "loan_id", type: "string", unit: "ID", meaning: "Unique application number, like a loan contract reference." },
          { name: "dti_ratio", type: "float", unit: "ratio", meaning: "Share of monthly take-home pay already committed to debt payments — our strongest risk clue." },
          { name: "credit_utilization", type: "float", unit: "ratio", meaning: "How much of the applicant's revolving credit limit is already maxed out." },
          { name: "income_monthly_idr", type: "float", unit: "IDR", meaning: "Applicant's net monthly income in rupiah." },
          { name: "tenure_months", type: "integer", unit: "months", meaning: "How many months the applicant has held their job or platform history." },
          { name: "past_due_count", type: "integer", unit: "count", meaning: "How many times they paid late in the past 12 months (grouped as 0, 1, or 2+)." },
          { name: "loan_amount_idr", type: "float", unit: "IDR", meaning: "Loan principal requested in rupiah — determines how much interest is earned or principal lost." },
          { name: "default_flag", type: "binary", unit: "0 / 1", meaning: "Actual outcome: 1 if the borrower defaulted within 12 months, 0 if repaid." },
          { name: "predicted_pd", type: "float", unit: "probability", meaning: "Scorecard output on unseen holdout loans: estimated chance of default within 12 months." }
        ]
      },
      chart_guides: {
        profit_curve: {
          title: "Expected Profit vs PD Cutoff",
          caption: "Expected and realized holdout profit, approval rate, and NPL across 25 candidate PD thresholds.",
          how_to_read:
            "Slide the PD cutoff left to be stricter or right to approve more borrowers. Profit climbs as good loans enter, peaks near 20%, and drops once high-risk defaults outweigh interest earned.",
          takeaway:
            "Profit peaks at PD ≤ 20.00% (Rp 3.91B expected, Rp 3.96B realized) — right next to the 20.45% theoretical break-even point."
        },
        roc_curve: {
          title: "ROC Curve (Holdout)",
          caption: "Default detection rate versus false-alarm rate on the 2,000 untouched holdout loans.",
          how_to_read:
            "The higher the curve arches toward the top-left corner above the random-guess diagonal, the cleaner the model ranks defaulters ahead of safe payers.",
          takeaway:
            "Holdout AUC 0.809 and KS 46.0% confirm genuine ranking power on loans never seen during model training."
        },
        feature_iv: {
          title: "Information Value by Feature",
          caption: "Train-only Information Value (IV) ranking each applicant trait's ability to separate payers from defaulters.",
          how_to_read:
            "Longer bars mean stronger separation power (above 0.30 is strong; above 0.50 is very strong).",
          takeaway:
            "Debt-to-income ratio (0.533) and credit utilization (0.462) carry the heaviest signal and deserve top bureau-data priority."
        }
      },
      equation_guides: [
        {
          name: "Weight of Evidence & Information Value",
          intuition:
            "Think of a report card for risk clues: WoE measures whether one bucket (say, borrowers using over 80% of their credit limit) repays better or worse than average, and IV totals those gaps to grade how useful the whole variable is."
        },
        {
          name: "Regularized Logistic PD Model",
          intuition:
            "Like balancing weights on a kitchen scale, logistic regression combines the five scored clues into a clean 0%–100% default probability, while an L2 penalty acts as a steady hand so no single noisy bucket dominates."
        },
        {
          name: "AUC, KS & Gini",
          intuition:
            "Imagine lining up all 2,000 holdout applicants from riskiest to safest: these three gauges measure how cleanly actual defaulters crowd at the front of the line rather than mixing randomly with good payers."
        },
        {
          name: "Expected Profit & Break-Even PD",
          intuition:
            "Every good loan earns 18% margin while every default loses 70% of principal — so one bad loan wipes out nearly four good ones. Once default odds cross 20.45% (0.18 / 0.88), approving that loan loses money on average."
        }
      ],
      sql_guides: [
        {
          title: "Split Balance Audit",
          purpose: "Verifies train (6,000) and holdout (2,000) share matching default rates and loan sizes, proving the stratified split is unbiased."
        },
        {
          title: "Past-Due Bin Counts (WoE Inputs)",
          purpose: "Counts defaults and non-defaults across 0, 1, and 2+ delinquency buckets strictly inside the training split."
        },
        {
          title: "Decile Default Capture",
          purpose: "Buckets the 2,000 holdout loans into 10 equal risk tiers via NTILE(10) and calculates cumulative default capture and lift."
        }
      ],
      glossary: [
        { term: "PD (Probability of Default)", definition: "The scorecard's estimated chance (0%–100%) that a borrower will fail to repay within 12 months." },
        { term: "LGD (Loss Given Default)", definition: "The fraction of loan principal lost after a default (here 70%) once collection recovery is accounted for." },
        { term: "WoE / IV", definition: "Weight of Evidence scores how risky a specific bucket is versus average; Information Value sums those buckets to rank a feature's predictive power." },
        { term: "ROC-AUC / KS / Gini", definition: "Three ways to score how cleanly a model separates defaulters from reliable payers across all possible cutoffs — higher means sharper ranking." },
        { term: "NPL (Non-Performing Loan)", definition: "The percentage of approved loans that end up in default (bad-loan ratio)." }
      ],
      limitations: [
        {
          title: "Synthetic calibrated benchmark",
          detail: "Applications are generated deterministically with a fixed seed to mirror Indonesian fintech underwriting; metrics demonstrate methodology rather than a live lender's portfolio."
        },
        {
          title: "Fixed margin & recovery assumptions",
          detail: "The 18% net margin and 70% LGD are constant inputs; live profit models should layer in funding-cost tiers, origination fees, and collection timing."
        },
        {
          title: "Single stratified holdout snapshot",
          detail: "Validation uses one clean 75/25 holdout without out-of-time vintages, so stability across economic downturns still needs multi-quarter testing."
        },
        {
          title: "Recommended production rollout",
          detail: "Add out-of-time vintage tests, calibration plots, monthly PSI drift alerts, fairness audits, and challenger models before full automation."
        }
      ]
    },

    id: {
      title: "Scorecard Risiko Kredit Fintech & Optimasi Cutoff Profit Ekspektasi",
      subtitle: "Laplace WoE/IV Tanpa Kebocoran Data, PD Logistik BFGS & Ambang Underwriting Berbasis Ekonomi",
      domain: "Risiko Kredit Fintech & Ilmu Keputusan",
      card_hook:
        "Mengganti aturan tolak kredit yang kaku dengan skor risiko transparan yang menaikkan laba portofolio 20% sekaligus memangkas kredit macet hampir separuhnya.",
      dashboard_badge: "3 Tampilan Dashboard · Slider Cutoff Aktif",

      background_story: {
        situation:
          "Sebuah fintech pinjaman konsumer yang menangani 8.000 pengajuan kredit tanpa agunan masih mengandalkan daftar syarat kaku — otomatis menolak pemohon yang menyentuh satu batas tertentu, lalu meloloskan sisanya tanpa membedakan tingkat risiko. Saat kredit macet naik, tim risiko memperketat aturan secara pukul rata sehingga peminjam yang sebenarnya lancar ikut tertolak.",
        challenge:
          "Membangun skor kredit berbasis data mudah terjebak dua kesalahan mahal. Pertama, banyak model tanpa sengaja mengintip data uji saat mengelompokkan atau menstandarkan variabel peminjam (disebut data leakage), sehingga akurasinya tampak bagus di atas kertas padahal meleset di lapangan. Kedua, skor risiko saja belum menjawab pertanyaan paling penting bagi komite kredit: di titik mana persisnya garis persetujuan harus ditarik agar untung maksimal dalam rupiah?",
        business_impact:
          "Ekonomi pinjaman sangat tidak simetris: satu pinjaman yang lancar menghasilkan margin bunga bersih 18%, sedangkan satu pinjaman yang macet menghapus sekitar 70% dana pokok (Loss Given Default atau LGD). Artinya, satu peminjam gagal bayar langsung menggerus laba dari hampir empat peminjam lancar. Menyetujui semua pemohon pada 2.000 pinjaman uji membuat rasio kredit macet (NPL) bertahan di 12,55% dan membiarkan potensi laba Rp 658,07 Jt melayang.",
        objective:
          "Studi ini mengunci 25% data pengajuan (2.000 pinjaman) sebelum transformasi fitur dimulai, membangun scorecard peluang gagal bayar (Probability of Default atau PD) yang transparan murni dari 6.000 data latih memakai metode WoE/IV, lalu menyisir 25 batas persetujuan pada data uji holdout untuk menentukan garis cutoff yang memaksimalkan laba rupiah."
      },

      problem_questions: [
        {
          code: "Q1",
          question: "Sinyal peminjam mana yang paling kuat membedakan pembayar lancar dan calon gagal bayar dalam 12 bulan?",
          why_it_matters:
            "Mengetahui variabel biro kredit paling tajam membantu tim data memprioritaskan verifikasi data dan pemantauan pergeseran perilaku."
        },
        {
          code: "Q2",
          question: "Apakah scorecard ini tetap tajam memisahkan peminjam berisiko pada 2.000 pinjaman yang belum pernah dilihat saat pelatihan?",
          why_it_matters:
            "Pengujian jujur pada data terpisah (holdout) membuktikan model siap dipakai pada pengajuan baru, bukan sekadar menghafal data lama."
        },
        {
          code: "Q3",
          question: "Di batas peluang gagal bayar (PD) berapa persisnya perusahaan harus menyetujui kredit agar laba rupiah paling tinggi?",
          why_it_matters:
            "Terlalu ketat menolak banyak peminjam menguntungkan; terlalu longgar meloloskan kredit macet yang kerugian 70%-nya menelan bunga 18%."
        },
        {
          code: "Q4",
          question: "Seberapa terkonsentrasi kasus gagal bayar di kelompok pemohon paling berisiko?",
          why_it_matters:
            "Jika 10%–20% pemohon teratas menyumbang lebih dari separuh gagal bayar, menyaring irisan kecil itu saja sudah cukup menyelamatkan kualitas portofolio."
        }
      ],

      data_prep_steps: [
        {
          title: "Mengunci pemisahan 75/25 (latih vs uji) sebelum olah fitur apa pun",
          detail:
            "Membagi 8.000 pengajuan secara deterministik dan berstrata menjadi 6.000 data latih dan 2.000 data holdout — menjaga rasio gagal bayar tetap setara — sebelum menghitung batas bin, rata-rata, atau simpangan baku."
        },
        {
          title: "Menghitung bin dan WoE Laplace (+0,5) khusus data latih dengan cadangan unseen",
          detail:
            "Membentuk 5 bin kuantil untuk variabel kontinu dan bin domain ('0', '1', '2+') untuk riwayat telat bayar hanya dari 6.000 data latih, menambahkan smoothing Laplace +0,5 agar tidak pernah membagi nol, serta cadangan 'missing': 0,0 untuk nilai baru."
        },
        {
          title: "Melatih model logistik berregularisasi memakai statistik latih yang dibekukan",
          detail:
            "Menstandarkan fitur WoE hanya dengan mean/std data latih, lalu melatih Regresi Logistik dengan regularisasi L2 (lambda = 1,0) via BFGS bergradien analitik eksak agar bobot skor stabil dan mudah diaudit."
        },
        {
          title: "Menilai 2.000 pinjaman holdout dan menyusun sel filter silang dashboard",
          detail:
            "Memeringkat 2.000 pinjaman holdout ke 10 desil risiko (Desil 1 paling berisiko hingga Desil 10 paling aman) lalu meringkasnya per riwayat telat bayar, kelompok risiko, dan ambang PD agar slider cutoff menghitung ulang laba dan NPL secara presisi."
        }
      ],

      key_findings: [
        {
          question_ref: "Q1",
          title: "Beban cicilan terhadap gaji dan pemakaian limit kredit menjadi penentu utama risiko",
          metric_badge: "dti_ratio IV = 0,533 · Utilisasi IV = 0,462",
          explanation:
            "Pengukuran Information Value pada 6.000 data latih menempatkan rasio cicilan terhadap pendapatan bulanan (dti_ratio, IV = 0,533, Sangat Kuat) dan pemakaian limit kredit berjalan (credit_utilization, IV = 0,462, Kuat) jauh di atas jumlah tunggakan (IV = 0,253), gaji bulanan (IV = 0,189), dan lama kerja (IV = 0,125).",
          business_meaning:
            "Seberapa sesak beban utang pemohon saat ini jauh lebih menentukan daripada besar gajinya di slip — sumber data utang dan limit biro kredit wajib dijaga akurasinya."
        },
        {
          question_ref: "Q2",
          title: "Pengujian holdout bebas kebocoran membuktikan daya pemisahan risiko yang solid",
          metric_badge: "ROC-AUC 0,809 · KS 46,0% · Gini 0,619",
          explanation:
            "Pada 2.000 pinjaman holdout yang tidak tersentuh, scorecard yang dibekukan mencapai ROC-AUC 0,809, jarak pemisahan KS 46,0%, dan Gini 0,619 — membuktikan pemeringkatan risiko tetap konsisten di luar data latih.",
          business_meaning:
            "Karena hanya memakai lima sinyal transparan berbasis WoE dan bukan kotak hitam, alasan persetujuan maupun penolakan setiap pengajuan bisa dijelaskan terbuka kepada komite risiko maupun regulator."
        },
        {
          question_ref: "Q3",
          title: "Batas persetujuan PD ≤ 20,00% menaikkan ekspektasi laba +20,2% dan memangkas NPL",
          metric_badge: "Laba Rp 3,91 M (+Rp 658,07 Jt) · NPL 6,88%",
          explanation:
            "Dengan margin bunga 18% dan LGD 70%, titik impas teoretis berada di PD = 20,45% (0,18 / (0,18 + 0,70)). Penyisiran 25 kandidat batas di 2.000 data holdout mengonfirmasi puncak profit tepat di dekatnya, yaitu PD ≤ 20,00%: perusahaan tetap menyetujui 80,0% pemohon (1.600 pinjaman), menekan NPL realisasi dari 12,55% menjadi 6,88%, serta menaikkan ekspektasi laba dari Rp 3,26 M (setujui semua) ke Rp 3,91 M (+Rp 658,07 Jt, +20,2%) dengan realisasi laba Rp 3,96 M.",
          business_meaning:
            "Menolak seperlima pemohon paling berisiko saja sudah cukup melindungi portofolio dari kerugian besar sambil menjaga volume penyaluran tetap sehat di 80,0%."
        },
        {
          question_ref: "Q4",
          title: "Dua puluh persen pemohon paling berisiko menyumbang lebih dari separuh gagal bayar",
          metric_badge: "2 Desil Teratas Tangkap 56,2% Gagal Bayar",
          explanation:
            "Memecah 2.000 pinjaman holdout ke 10 desil beranggotakan 200 pinjaman memperlihatkan konsentrasi ekstrem: Desil 1 (10% paling berisiko) mengalami tingkat gagal bayar 49,5% (99 kasus, lift 3,94x) atau 39,4% dari seluruh gagal bayar. Gabungan Desil 1 dan 2 menangkap 56,2% seluruh kasus macet, sedangkan Desil 10 paling aman hanya mencatat 2 kasus macet (1,0%).",
          business_meaning:
            "Tim kredit tidak perlu mengetatkan aturan secara membabi buta — cukup menahan Desil 1 dan 2 untuk membuang mayoritas kerugian kredit."
        }
      ],

      action_plan: [
        {
          priority: "Prioritas 1",
          title: "Terapkan cutoff persetujuan otomatis PD ≤ 20,00% di sistem underwriting",
          action:
            "Ganti daftar aturan tolak kaku dengan scorecard logistik WoE yang sudah dibekukan dan tetapkan persetujuan kredit tanpa agunan otomatis pada PD prediksi ≤ 20,00%.",
          expected_impact:
            "Menaikkan ekspektasi laba skala 2.000 pinjaman dari Rp 3,26 M ke Rp 3,91 M (+Rp 658,07 Jt, +20,2%) dan menurunkan NPL realisasi dari 12,55% menjadi 6,88% sambil tetap meloloskan 80,0% pemohon.",
          owner: "Kepala Risiko Kredit & Underwriting"
        },
        {
          priority: "Prioritas 2",
          title: "Alihkan pemohon Desil 1 keluar dari jalur kredit tanpa agunan",
          action:
            "Tolak otomatis pengajuan Desil 1 (tingkat gagal bayar 49,5%, lift 3,94x, menyumbang 39,4% gagal bayar dari 10% volume) pada produk tanpa jaminan, atau tawarkan limit mikro beragunan dengan verifikasi manual.",
          expected_impact:
            "Menghilangkan hampir empat dari sepuluh kasus kredit macet sekaligus tetap memberi opsi produk aman bagi pemohon di area batas.",
          owner: "Tim Kebijakan & Operasional Kredit"
        },
        {
          priority: "Prioritas 3",
          title: "Prioritaskan akurasi data dti_ratio & utilisasi kredit plus pantauan drift bulanan",
          action:
            "Tetapkan standar kelengkapan data biro kredit untuk dti_ratio (IV = 0,533) dan credit_utilization (IV = 0,462) serta jalankan audit pergeseran PSI/IV bulanan terhadap kamus WoE latih yang dibekukan.",
          expected_impact:
            "Mendeteksi lebih awal jika aliran data biro rusak atau profil ekonomi pemohon bergeser sebelum NPL mendadak melonjak.",
          owner: "Tim Data Risiko Kredit"
        },
        {
          priority: "Prioritas 4",
          title: "Kalibrasi ulang cutoff setiap kali biaya dana atau tingkat pemulihan berubah",
          action:
            "Pertahankan tata kelola WoE pra-split yang ketat dan hitung ulang batas PD titik impas (r / (r + LGD)) kapan pun biaya dana menggeser margin bunga 18% atau kinerja penagihan mengubah LGD 70%.",
          expected_impact:
            "Menjaga kebijakan persetujuan selalu selaras dengan laba rupiah aktual di berbagai siklus suku bunga.",
          owner: "Tim Risiko Kredit & Keuangan Treasury"
        }
      ],

      dashboard_copy: {
        subtitle:
          "Simulasikan aturan persetujuan kredit pada 2.000 pengajuan holdout berdasarkan batas risiko PD, riwayat telat bayar, dan kelompok risiko.",
        tabs: [
          {
            id: "overview",
            label: "Ringkasan Portofolio Kredit",
            desc: "Tingkat persetujuan, rasio kredit macet (NPL), dan laba per desil risiko"
          },
          {
            id: "factors",
            label: "Faktor Risiko (WoE/IV)",
            desc: "Sinyal peminjam mana yang paling kuat membedakan lancar dan macet"
          },
          {
            id: "cutoff",
            label: "Simulasi Cutoff Laba",
            desc: "Kurva laba ekspektasi vs realisasi di 25 batas persetujuan PD"
          }
        ],
        filter_labels: {
          pd_cutoff: "Batas Maksimal Risiko Gagal Bayar (Cutoff PD)",
          past_due: "Riwayat Telat Bayar (12 Bln)",
          risk_band: "Kelompok Risiko",
          all: "Semua",
          all_past_due: "Semua Riwayat",
          past_due_0: "0 Kali (Bersih)",
          past_due_1: "1 Kali",
          past_due_2plus: "2+ Kali",
          all_risk_bands: "Semua Kelompok Risiko",
          risk_low: "Risiko Rendah (Desil 7–10)",
          risk_medium: "Risiko Menengah (Desil 4–6)",
          risk_high: "Risiko Tinggi (Desil 1–3)",
          reset: "Reset ke Optimal (20%)",
          records_label: "Pinjaman Holdout"
        },
        panel_guides: {
          "bi-c3-decile-dr": {
            how_to_read: "Batang menampilkan tingkat gagal bayar aktual per desil risiko dari terberisiko (D1) ke teraman (D10), lengkap dengan garis horizontal rata-rata holdout. Klik batang desil untuk memfilter kelompok risikonya.",
            look_for: "Cari pola tangga menurun tajam dari kiri ke kanan — bukti bahwa scorecard memeringkat calon peminjam macet dengan rapi."
          },
          "bi-c3-decile-vol": {
            how_to_read: "Batang menunjukkan jumlah pinjaman holdout yang disetujui dibanding ditolak pada tiap desil risiko sesuai posisi cutoff PD aktif.",
            look_for: "Geser slider cutoff PD ke kiri dan kanan untuk melihat penolakan menyasar desil paling berisiko terlebih dahulu sementara desil aman tetap lolos."
          },
          "bi-c3-tbl-decile": {
            how_to_read: "Merinci jumlah pinjaman, kasus gagal bayar, tingkat default, tangkapan gagal bayar kumulatif, dan risk lift per desil sesuai filter aktif.",
            look_for: "Perhatikan bagaimana Desil 1 dan 2 saja menangkap lebih dari separuh gagal bayar meski hanya berisi seperlima total pemohon."
          },
          "bi-c3-iv": {
            how_to_read: "Batang horizontal mengurutkan tiap sinyal peminjam menurut Information Value (IV) khusus data latih — makin panjang berarti daya pemisah makin kuat.",
            look_for: "Rasio cicilan utang dan pemakaian limit kredit unggul jauh di atas fitur lain sehingga menjadi prioritas utama kualitas data."
          },
          "bi-c3-roc": {
            how_to_read: "Memetakan tingkat penangkapan gagal bayar (vertikal) terhadap alarm palsu (horizontal) pada 2.000 pinjaman holdout; garis diagonal melambangkan tebakan acak.",
            look_for: "Lengkungan tinggi di atas diagonal mencerminkan AUC 0,809 dan KS 46,0% tanpa kebocoran data uji."
          },
          "bi-c3-risk-matrix": {
            how_to_read: "Tabel silang antara riwayat telat bayar (baris: 0, 1, 2+) dan kelompok risiko model (kolom: Rendah, Menengah, Tinggi), menampilkan tingkat gagal bayar serta jumlah pinjaman disetujui.",
            look_for: "Amati sel gelap berisiko tinggi berkumpul di sudut Risiko Tinggi + sering telat bayar — lalu lihat sel itu tersaring saat cutoff PD diperketat."
          },
          "bi-c3-tbl-iv": {
            how_to_read: "Menampilkan nilai IV persis dari data latih beserta kategori kekuatan prediktif standar industri (Sedang, Kuat, Sangat Kuat).",
            look_for: "Prioritaskan validasi data biro dan pantauan drift bulanan pada fitur berkategori Kuat dan Sangat Kuat."
          },
          "bi-c3-profit-live": {
            how_to_read: "Kurva membandingkan laba ekspektasi dan laba realisasi holdout di 25 batas PD, diberi garis vertikal titik impas PD serta penanda cutoff aktif Anda.",
            look_for: "Perhatikan puncak laba tepat di sebelah garis impas 20,45% — menyetujui peminjam lebih berisiko di sebelah kanan justru menggerus keuntungan."
          },
          "bi-c3-tbl-cutoff": {
            how_to_read: "Membandingkan tingkat persetujuan, estimasi NPL, NPL realisasi, laba ekspektasi, dan laba realisasi antar kandidat cutoff sambil menyorot posisi aktif.",
            look_for: "Bandingkan baris optimal 20% dengan baris 45% atau setujui-semua untuk melihat bagaimana menolak 20% terberisiko mengangkat laba +20,2%."
          }
        }
      },

      infographic_copy: {
        title: "Mengubah Skor Risiko Kredit Menjadi Laba Portofolio Lebih Tinggi",
        subtitle: "Bagaimana skoring bebas kebocoran dan batas impas memangkas kredit macet hampir separuhnya sambil menjaga persetujuan tetap sehat.",
        hero: [
          {
            label: "ROC-AUC Data Holdout",
            meaning: "Seberapa bersih scorecard yang dibekukan menempatkan calon gagal bayar di depan pembayar lancar pada pinjaman baru."
          },
          {
            label: "Cutoff Persetujuan PD Optimal",
            meaning: "Batas maksimal peluang gagal bayar yang masih layak disetujui setelah menimbang margin bunga dan kerugian pokok."
          },
          {
            label: "Tambahan Laba vs Setujui Semua",
            meaning: "Tambahan rupiah pada buku holdout semata dengan menyaring lapisan pemohon paling berisiko."
          }
        ],
        flow_title: "Alur Pinjaman Holdout pada Batas Persetujuan Optimal",
        flow_steps: [
          { label: "Pengajuan holdout", note: "Aplikasi pinjaman terpisah yang dikunci rapat sebelum pelatihan model dimulai." },
          { label: "Pinjaman disetujui", note: "Pemohon yang lolos batas otomatis peluang gagal bayar." },
          { label: "Pinjaman lunas", note: "Peminjam disetujui yang melunasi penuh dan memberi margin bunga bersih." },
          { label: "Pinjaman macet", note: "Sisa gagal bayar yang berhasil ditekan jauh di bawah baseline setujui semua." }
        ],
        waffle_title: "Kredit Macet per Seratus Pinjaman yang Disetujui",
        waffle_caption: "Kotak merah menunjukkan kasus gagal bayar per seratus pinjaman disetujui: kredit macet turun dari {a} bila menyetujui semua menjadi {b} pada cutoff optimal.",
        waffle_unit: "gagal bayar per seratus pinjaman",
        waffle_groups: [
          { label: "Setujui semua" },
          { label: "Cutoff optimal" }
        ],
        compare_title: "Ekspektasi Laba Holdout: Setujui Semua vs Cutoff Optimal",
        compare_caption: "Menyaring pemohon berisiko tinggi menaikkan ekspektasi laba portofolio dari {a} pada setujui semua menjadi {b} — laba lebih besar dari pinjaman lebih selektif.",
        compare_items: [
          { label: "Setujui semua" },
          { label: "Cutoff optimal" }
        ],
        concepts: [
          {
            term: "Probability of Default",
            analogy: "Seperti prakiraan peluang hujan untuk pinjaman: angka persen jelas yang menunjukkan seberapa besar kemungkinan peminjam gagal melunasi.",
            one_liner: "Mengganti aturan kaku dengan peluang gagal bayar terkalibrasi memudahkan tim risiko menyaring pengajuan secara halus."
          },
          {
            term: "WoE & IV",
            analogy: "Ibarat rapor yang menilai apakah setiap ciri peminjam cenderung lebih aman atau lebih berisiko daripada rata-rata.",
            one_liner: "Weight of Evidence dan Information Value menjaga scorecard tetap transparan, bisa diaudit, dan bebas kejutan kotak hitam."
          },
          {
            term: "Cutoff & titik impas",
            analogy: "Karena satu kredit macet menghapus bunga dari beberapa kredit lancar, ada batas risiko persis tempat persetujuan berhenti menguntungkan.",
            one_liner: "Menempatkan garis persetujuan tepat di dekat titik impas memaksimalkan laba rupiah alih-alih sekadar mengejar volume."
          }
        ],
        takeaway: "Underwriting yang cerdas bukan berarti menolak semua orang — cukup menyaring seperlima pemohon paling berisiko untuk membuang mayoritas kredit macet dan mengangkat laba bersih."
      },

      business_problem:
        "Sebuah lender konsumer digital perlu mengganti penolakan berbasis aturan kaku dengan scorecard Probability of Default (PD, peluang gagal bayar) yang bisa diaudit dan kebijakan persetujuan yang memaksimalkan laba. Scorecard biasa kerap bocor data karena binning atau penskalaan dilakukan sebelum pemisahan latih/uji, dan hanya mengejar AUC tanpa menghubungkan keputusan ke margin bunga (18%) dan Loss Given Default (70%). Pipeline ini mencocokkan WoE/IV khusus pada data latih lalu mengoptimalkan cutoff ekonomi pada holdout yang tidak tersentuh.",
      executive_summary:
        "Dengan pemisahan berstrata 75/25 tanpa kebocoran data pada 8.000 aplikasi fintech sintetis, scorecard Logistic Regression berbasis WoE/IV dengan Laplace smoothing mencapai ROC-AUC holdout 0,809 (KS 46,0%, Gini 0,619). Menetapkan cutoff persetujuan pada PD <= 20,00% dengan margin 18% dan LGD 70% menaikkan ekspektasi profit holdout dari Rp 3,26 M menjadi Rp 3,91 M (+20,2%) sekaligus menekan NPL realisasi menjadi 6,88%.",
      methodology_steps: [
        "Lakukan pemisahan latih/holdout berstrata 75/25 yang deterministik (6.000 latih, 2.000 holdout) sebelum transformasi fitur apa pun agar tidak ada informasi uji yang bocor.",
        "Tentukan batas kuantil 5 bin untuk prediktor kontinu dan bin domain ('0', '1', '2+') untuk past_due_count hanya dari data latih, lalu hitung Weight of Evidence Laplace (+0,5) dengan nilai cadangan 'missing': 0,0 serta Information Value.",
        "Standarisasi fitur WoE memakai mean/std data latih saja, lalu latih Logistic Regression regularisasi L2 (lambda = 1,0) menggunakan SciPy BFGS dengan gradien analitik eksak.",
        "Skor pipeline yang dibekukan pada 2.000 pinjaman holdout untuk mengukur ROC-AUC Mann-Whitney, statistik KS, Gini, dan lift tangkapan gagal bayar per 10 desil.",
        "Telusuri 25 cutoff PD antara 5% dan 45% di bawah unit economics (margin r = 18%, LGD = 70%) untuk memaksimalkan ekspektasi laba dibanding baseline setujui-semua."
      ],
      business_recommendations: [
        "Terapkan cutoff underwriting otomatis PD <= 20,00%: ekspektasi laba bersih naik dari Rp 3,26 M (setujui semua) menjadi Rp 3,91 M (+Rp 658,07 Jt, +20,2%) dengan tetap menyetujui 80,0% pemohon.",
        "Tolak otomatis, atau arahkan desil risiko tertinggi (lift Desil 1 3,94x, menangkap 39,4% gagal bayar hanya dalam 10% volume) ke limit mikro berjaminan atau verifikasi manual, bukan pinjaman tanpa jaminan.",
        "Prioritaskan dti_ratio (IV = 0,533) dan credit_utilization (IV = 0,462) dalam ingesti data biro kredit, serta terapkan pemeriksaan drift PSI/IV bulanan terhadap kamus WoE data latih yang dibekukan.",
        "Pertahankan tata kelola WoE pra-split yang ketat, dan kalibrasi ulang cutoff titik impas setiap kali perubahan biaya dana menggeser margin bunga (18%) atau LGD (70%)."
      ],
      kpi_labels: [
        "ROC-AUC / KS Holdout",
        "Cutoff Persetujuan PD Optimal",
        "Ekspektasi Profit Portofolio Holdout",
        "Fitur Information Value Tertinggi"
      ],
      kpi_details: [
        "Dievaluasi murni pada 2.000 pinjaman holdout tak tersentuh; 2 desil teratas menangkap 56,2% seluruh gagal bayar.",
        "Selaras dengan PD titik impas 20,45% (r=18%, LGD=70%); menekan NPL realisasi dari 12,55% ke 6,88%.",
        "Setujui-semua menghasilkan Rp 3,26 M ekspektasi (Rp 3,25 M realisasi) vs Rp 3,91 M ekspektasi (Rp 3,96 M realisasi) di cutoff.",
        "WoE & IV Laplace (+0,5) dilatih murni pada 6.000 data latih dengan cadangan 'missing': 0,0 untuk kategori baru."
      ],
      tldr: {
        problem:
          "Aturan tolak kredit yang kaku ikut menolak peminjam baik sementara kredit macet tetap lolos, tanpa menghubungkan persetujuan ke untung-rugi rupiah yang nyata.",
        finding:
          "Scorecard 5 faktor yang transparan mencapai AUC 0,809 di 2.000 pinjaman holdout, dan membatasi persetujuan di PD ≤ 20,00% menaikkan ekspektasi laba +20,2% (+Rp 658,07 Jt) sambil menekan NPL dari 12,55% ke 6,88%.",
        action:
          "Terapkan batas otomatis PD ≤ 20,00%, alihkan Desil 1 (tingkat macet 49,5%) dari kredit tanpa jaminan, dan pantau kualitas data beban utang tiap bulan."
      },
      pipeline_flow: [
        {
          step: "01",
          title: "Split bebas kebocoran",
          detail: "Kunci 6.000 data latih dan 2.000 holdout secara deterministik sebelum binning atau penskalaan.",
          icon: "database"
        },
        {
          step: "02",
          title: "Scorecard WoE/IV",
          detail: "Hitung Weight of Evidence Laplace khusus data latih dan latih model PD logistik berregularisasi.",
          icon: "sigma"
        },
        {
          step: "03",
          title: "Validasi holdout",
          detail: "Uji ROC-AUC (0,809), KS (46,0%), Gini (0,619), dan tangkapan gagal bayar 10 desil di pinjaman baru.",
          icon: "chart"
        },
        {
          step: "04",
          title: "Cutoff profit",
          detail: "Sisir 25 batas PD pada margin 18% dan LGD 70% untuk memilih garis persetujuan paling menguntungkan (20,00%).",
          icon: "target"
        }
      ],
      dataset_profile: {
        summary:
          "8.000 pengajuan kredit konsumer fintech yang dibagi 75/25 menjadi 6.000 baris latih dan 2.000 baris holdout. Ini adalah benchmark sintetis terkalibrasi secara deterministik dengan seed tetap — bukan data lender nyata — yang mencerminkan atribut underwriting fintech Indonesia agar tata kelola bebas kebocoran dan optimasi cutoff dapat diaudit utuh.",
        rows_label: "Aplikasi pinjaman sintetis",
        window_label: "Pemisahan latih / holdout",
        source_note:
          "Sumber: pipelines/case3_credit_risk/generate_data.py (NumPy, seed tetap). Pemisahan berstrata atas default_flag dikunci sebelum pemodelan.",
        columns: [
          { name: "loan_id", type: "string", unit: "ID", meaning: "Nomor unik pengajuan kredit, seperti nomor kontrak pinjaman." },
          { name: "dti_ratio", type: "float", unit: "rasio", meaning: "Porsi gaji bulanan yang sudah tersedot cicilan utang — petunjuk risiko terkuat kita." },
          { name: "credit_utilization", type: "float", unit: "rasio", meaning: "Seberapa penuh pemakaian limit kartu atau kredit berjalan milik pemohon." },
          { name: "income_monthly_idr", type: "float", unit: "IDR", meaning: "Penghasilan bersih bulanan pemohon dalam rupiah." },
          { name: "tenure_months", type: "integer", unit: "bulan", meaning: "Berapa bulan pemohon bekerja atau sudah tercatat aktif di platform." },
          { name: "past_due_count", type: "integer", unit: "jumlah", meaning: "Berapa kali pemohon menunggak dalam 12 bulan terakhir (dikelompokkan 0, 1, atau 2+)." },
          { name: "loan_amount_idr", type: "float", unit: "IDR", meaning: "Pokok pinjaman dalam rupiah — penentu besar bunga yang masuk atau pokok yang hilang." },
          { name: "default_flag", type: "biner", unit: "0 / 1", meaning: "Hasil nyata: 1 bila pinjaman macet dalam 12 bulan, 0 bila lancar." },
          { name: "predicted_pd", type: "float", unit: "probabilitas", meaning: "Keluaran scorecard pada pinjaman holdout: taksiran peluang gagal bayar dalam 12 bulan." }
        ]
      },
      chart_guides: {
        profit_curve: {
          title: "Ekspektasi Profit vs Cutoff PD",
          caption: "Laba holdout ekspektasi dan realisasi, tingkat persetujuan, serta NPL pada 25 kandidat batas PD.",
          how_to_read:
            "Geser slider ke kiri untuk lebih ketat atau ke kanan untuk meloloskan lebih banyak pemohon. Laba naik saat peminjam baik masuk, memuncak di sekitar 20%, lalu turun saat kerugian macet melampaui bunga.",
          takeaway:
            "Laba memuncak di PD ≤ 20,00% (ekspektasi Rp 3,91 M, realisasi Rp 3,96 M) — tepat di sebelah titik impas teoretis 20,45%."
        },
        roc_curve: {
          title: "Kurva ROC (Holdout)",
          caption: "Tingkat penangkapan gagal bayar dibanding alarm palsu pada 2.000 pinjaman holdout tak tersentuh.",
          how_to_read:
            "Makin melengkung kurva ke pojok kiri atas menjauhi garis tebakan acak diagonal, makin tajam scorecard memisahkan calon macet dari pembayar lancar.",
          takeaway:
            "AUC holdout 0,809 dan KS 46,0% mengonfirmasi kemampuan pemeringkatan nyata pada pinjaman di luar data latih."
        },
        feature_iv: {
          title: "Information Value per Fitur",
          caption: "Peringkat Information Value (IV) khusus data latih yang mengukur kekuatan tiap ciri peminjam.",
          how_to_read:
            "Batang makin panjang menandakan daya pemisahan makin tajam (di atas 0,30 kuat; di atas 0,50 sangat kuat).",
          takeaway:
            "Rasio cicilan utang (0,533) dan pemakaian limit kredit (0,462) memimpin jauh sehingga layak jadi prioritas utama data biro."
        }
      },
      equation_guides: [
        {
          name: "Weight of Evidence & Information Value",
          intuition:
            "Bayangkan buku rapor untuk tiap petunjuk risiko: WoE menilai apakah satu kelompok (misalnya pemohon yang limit kreditnya terpakai di atas 80%) melunasi lebih baik atau lebih buruk dari rata-rata, lalu IV menjumlahkannya untuk menilai seberapa berguna fitur itu secara utuh."
        },
        {
          name: "Model PD Logistik Berregularisasi",
          intuition:
            "Seperti menimbang lima bahan di timbangan presisi, regresi logistik menggabungkan lima sinyal WoE menjadi peluang gagal bayar 0%–100%, sementara penalti L2 menjaga bobot tetap tenang agar tidak satu pun pola kebetulan mendominasi."
        },
        {
          name: "AUC, KS & Gini",
          intuition:
            "Bayangkan mengurutkan 2.000 pemohon holdout dari yang paling berisiko sampai paling aman: ketiga angka ini menilai seberapa rapi kasus gagal bayar berkumpul di barisan depan ketimbang tercecer acak."
        },
        {
          name: "Expected Profit & PD Titik Impas",
          intuition:
            "Satu pinjaman lancar memberi margin 18%, sementara satu pinjaman macet menghapus 70% pokok — artinya satu kredit macet memakan keuntungan dari hampir empat kredit lancar. Begitu peluang gagal bayar melewati 20,45% (0,18 / 0,88), menyetujuinya rata-rata merugi."
        }
      ],
      sql_guides: [
        {
          title: "Audit Keseimbangan Split",
          purpose: "Memastikan data latih (6.000) dan holdout (2.000) punya tingkat gagal bayar dan rata-rata pokok yang setara."
        },
        {
          title: "Hitungan Bin Tunggakan (Input WoE)",
          purpose: "Menghitung jumlah lancar dan macet untuk kelompok tunggakan 0, 1, dan 2+ khusus pada data latih."
        },
        {
          title: "Penangkapan Gagal Bayar per Desil",
          purpose: "Membagi 2.000 pinjaman holdout ke 10 desil risiko setara dengan NTILE(10) untuk menghitung tangkapan kumulatif dan lift."
        }
      ],
      glossary: [
        { term: "PD (Probability of Default)", definition: "Estimasi scorecard (0%–100%) atas peluang seorang peminjam gagal melunasi cicilan dalam 12 bulan." },
        { term: "LGD (Loss Given Default)", definition: "Persentase pokok pinjaman yang benar-benar hilang saat macet (di sini 70%) setelah dikurangi hasil penagihan." },
        { term: "WoE / IV", definition: "Weight of Evidence mengukur seberapa berisiko satu kelompok dibanding rata-rata; Information Value menjumlahkannya untuk memberi peringkat kekuatan fitur." },
        { term: "ROC-AUC / KS / Gini", definition: "Tiga ukuran seberapa bersih model memisahkan peminjam macet dan lancar di semua kemungkinan batas — makin tinggi makin akurat." },
        { term: "NPL (Non-Performing Loan)", definition: "Persentase pinjaman yang disetujui yang akhirnya bermasalah atau gagal bayar." }
      ],
      limitations: [
        {
          title: "Data sintetis terkalibrasi",
          detail: "Pengajuan dibangkitkan secara deterministik dengan seed tetap mengikuti karakter fintech konsumer Indonesia; metrik menunjukkan kekuatan metode, bukan buku lender sungguhan."
        },
        {
          title: "Asumsi margin & pemulihan tetap",
          detail: "Margin bunga 18% dan LGD 70% dipakai sebagai input konstan; di operasi nyata perlu ditambah biaya dana bertingkat, biaya administrasi, dan jeda waktu penagihan."
        },
        {
          title: "Satu snapshot holdout berstrata",
          detail: "Validasi memakai satu pemisahan 75/25 tanpa uji antar-periode (out-of-time), sehingga daya tahan saat ekonomi melambat masih perlu diuji lintas kuartal."
        },
        {
          title: "Langkah lanjutan ke produksi",
          detail: "Tambahkan pengujian vintage out-of-time, kurva kalibrasi, alarm drift PSI bulanan, audit keadilan, dan model pembanding sebelum otomasi penuh."
        }
      ]
    }
  };

  /* ------------------------------------------------------------------ */
  /* Case 4 - IDX equity portfolio risk & Markowitz frontier             */
  /* ------------------------------------------------------------------ */
  global.PortfolioI18nCases["idx-markowitz-portfolio-risk"] = {
    en: {
      title: "Indonesian Equity (IDX) Portfolio Risk & Markowitz Frontier",
      subtitle: "Long-Only Mean-Variance Optimization, 10,000-Path Monte Carlo VaR/CVaR & EWMA Risk Monitoring",
      domain: "Quantitative Finance & Portfolio Risk",
      card_hook:
        "Comparing three ways to split Rp 100M across six Indonesian blue-chip stocks — and why chasing last year's single winner carries hidden crash risk.",
      dashboard_badge: "3 Dashboard Views · Capital Simulator",

      background_story: {
        situation:
          "An Indonesian equity treasury desk managing Rp 100,000,000 across six widely traded IDX blue-chip stocks — three major banks (BBCA.JK, BBRI.JK, BMRI.JK), telecom leader TLKM.JK, industrial conglomerate ASII.JK, and consumer staple ICBP.JK — must stay long-only (no short selling) while justifying equity risk against a safe 6.0% BI-Rate money-market benchmark.",
        challenge:
          "Between November 2023 and November 2026 (714 real aligned trading days), five of these six bellwethers suffered steep multi-year drawdowns between 44% and 54%, while only ASII.JK posted positive annualized returns (+9.91%). Splitting money equally (1/6 each) still leaves the portfolio heavy in correlated banking stocks that tend to fall together during market sell-offs — yet blindly chasing the highest reward-per-risk mix collapses 100% of capital into a single company.",
        business_impact:
          "Measuring only average yearly swings misses what hurts an investment committee most during sudden market panics: how much money disappears in the worst 5% or 1% of months (tail risk, measured as VaR and CVaR). Putting 100% of Rp 100M into one stock raises 1-month worst-5% average loss (95% CVaR) to Rp 17.62M and pushes short-term volatility to 44.67% — exposing the desk to unacceptable single-issuer crash risk.",
        objective:
          "Using 714 aligned days of real IDX market data, this study compares three long-only strategies (Min-Variance, Max-Sharpe, and Equal-Weight), stress-tests 1-month crash losses across 10,000 correlated Monte Carlo market scenarios, and builds a live volatility alarm (EWMA) so treasury managers can scale risk down before losses compound."
      },

      problem_questions: [
        {
          code: "Q1",
          question: "Does a risk-minimizing Markowitz mix truly lower volatility and crash risk compared with splitting capital equally?",
          why_it_matters:
            "Equal-weight feels diversified on the surface, yet overlapping bank exposure can quietly carry extra downside risk."
        },
        {
          code: "Q2",
          question: "What happens when an optimizer chases the highest Sharpe ratio above the 6.0% BI-Rate without position caps?",
          why_it_matters:
            "Seeing why pure Max-Sharpe concentrates 100% into one stock illustrates a classic real-world risk trap that requires hard allocation limits."
        },
        {
          code: "Q3",
          question: "In the worst 5% and 1% of simulated months, how many rupiah could the Rp 100M portfolio lose?",
          why_it_matters:
            "Translating volatility into concrete 1-month VaR and CVaR rupiah figures lets a treasury committee set hard capital loss limits."
        },
        {
          code: "Q4",
          question: "How can the desk detect rising market turbulence early instead of waiting for fixed calendar rebalancing?",
          why_it_matters:
            "Market stress clusters in waves — a fast-reacting volatility gauge (EWMA) flags danger weeks before a quarterly review arrives."
        }
      ],

      data_prep_steps: [
        {
          title: "Fetch 3 years of real IDX prices and align common trading days",
          detail:
            "Pulled adjusted closing prices (accounting for dividends and splits) for BBCA.JK, BBRI.JK, BMRI.JK, TLKM.JK, ASII.JK, and ICBP.JK via Yahoo Finance, inner-joined them to 714 common trading days (2023-11-27 to 2026-11-27), and cached a reproducible CSV snapshot."
        },
        {
          title: "Audit momentum, peaks, and trend regimes in SQLite",
          detail:
            "Loaded the aligned price series into SQLite and ran CTE + window queries to compute 21-day trailing returns, running peak drawdowns, and 20-day vs 60-day moving-average trend signals for every ticker."
        },
        {
          title: "Compute daily log returns, annualized covariance, and Markowitz weights",
          detail:
            "Calculated 713 daily log returns scaled by 252 trading days to estimate each stock's drift and how stocks co-move, then solved long-only Min-Variance, Max-Sharpe (against 6.0% BI-Rate), and a 25-point Efficient Frontier."
        },
        {
          title: "Run 10,000 correlated Monte Carlo paths and yearly cross-filter tables",
          detail:
            "Simulated 10,000 correlated 21-trading-day portfolio outcomes using Cholesky decomposition to measure 95%/99% VaR and CVaR, and built period-filtered NAV and stock metrics so the BI dashboard recalculates across capital sizes and years."
        }
      ],

      key_findings: [
        {
          question_ref: "Q1",
          title: "Min-Variance trims volatility by 1.42 pp and cuts 1-month tail loss by Rp 788,252 vs Equal-Weight",
          metric_badge: "23.37% Vol · Rp 13.00M 1M 95% CVaR",
          explanation:
            "By tilting toward lower-correlation staples and diversified names (ICBP.JK 38.4%, ASII.JK 20.1%, BBCA.JK 19.8%, BBRI.JK 8.9%, TLKM.JK 8.5%, BMRI.JK 4.3%), Min-Variance reduces annualized volatility from 24.79% (Equal-Weight) down to 23.37% (-1.42 pp) while keeping identical -6.56% window return. In 10,000 simulated months on Rp 100M, its 95% CVaR falls from Rp 13.79M to Rp 13.00M — saving Rp 788,252 in worst-5% tail exposure.",
          business_meaning:
            "Even during a tough 3-year Indonesian equity cycle, mathematically balancing co-movement lowers risk more effectively than naive 1/6 equal weights."
        },
        {
          question_ref: "Q2",
          title: "Unconstrained Max-Sharpe puts 100% into ASII.JK — trading diversification for single-stock crash risk",
          metric_badge: "Sharpe +0.113 · 100% ASII.JK · 40.15% Max DD",
          explanation:
            "Because ASII.JK (+9.91% annualized return) was the only stock among the six to clear the 6.0% BI-Rate hurdle over this window, unconstrained Max-Sharpe assigns 100.0% weight to ASII.JK (Sharpe +0.113 vs -0.507 Equal-Weight). That single-stock bet pushes annualized volatility to 34.74%, 1-month 95% CVaR to Rp 17.62M (17.62%), and historical peak-to-trough drawdown to 40.15%.",
          business_meaning:
            "Historical return chasing looks appealing in hindsight, but betting an entire Rp 100M mandate on one issuer violates basic treasury prudence — position caps are essential."
        },
        {
          question_ref: "Q3",
          title: "10,000-path crash simulation quantifies exact 1-month rupiah capital at risk",
          metric_badge: "95% VaR Rp 10.52M · 99% CVaR Rp 16.57M",
          explanation:
            "On the defensive Min-Variance sleeve (Rp 100M reference capital), 1-month 95% VaR is Rp 10.52M (10.52%) — meaning losses stay below that mark in 95% of simulated months — while average loss inside the worst 5% tail (95% CVaR) is Rp 13.00M, and inside the extreme worst 1% tail (99% CVaR) reaches Rp 16.57M (versus Rp 17.34M Equal-Weight and Rp 22.55M Max-Sharpe).",
          business_meaning:
            "Leadership gets clear rupiah guardrails — and can scale them instantly to Rp 500M, Rp 1B, or Rp 5B inside the BI dashboard — rather than guessing from abstract volatility percentages."
        },
        {
          question_ref: "Q4",
          title: "Current EWMA turbulence sits well above the long-term baseline, signaling defensive sizing",
          metric_badge: "Latest EWMA Vol 33.86% vs 23.37% Baseline",
          explanation:
            "Because RiskMetrics EWMA volatility (lambda = 0.94) puts heavier weight on recent trading days, it shows current short-term volatility running at 33.86% for Min-Variance (and 44.67% for Max-Sharpe) — markedly higher than the 3-year Min-Variance baseline of 23.37%.",
          business_meaning:
            "Volatility spikes in clusters. Watching EWMA lets the desk trim equity exposure and park cash in 6.0% BI-Rate money-market instruments while turbulence stays elevated."
        }
      ],

      action_plan: [
        {
          priority: "Priority 1",
          title: "Use Min-Variance as the defensive core sleeve for Rp 100M capital",
          action:
            "Anchor the portfolio on the diversified Min-Variance weights (ICBP.JK 38.4%, ASII.JK 20.1%, BBCA.JK 19.8%, plus smaller BBRI/TLKM/BMRI slices) instead of Equal-Weight.",
          expected_impact:
            "Cuts annualized volatility by 1.42 pp (23.37% vs 24.79%) and trims 1-month 95% CVaR tail exposure by Rp 788,252 per Rp 100M.",
          owner: "Portfolio Manager / Equity Desk"
        },
        {
          priority: "Priority 2",
          title: "Enforce single-stock concentration caps on any Sharpe-seeking sleeve",
          action:
            "Never deploy unconstrained Max-Sharpe (100% ASII.JK) live; apply a hard per-issuer cap (such as 25%–35%) and sector caps across banking stocks before adding return-tilted satellite positions.",
          expected_impact:
            "Prevents single-company shocks like a 40.15% drawdown or Rp 17.62M monthly tail loss from dominating the entire treasury book.",
          owner: "Investment Committee"
        },
        {
          priority: "Priority 3",
          title: "Use EWMA volatility (lambda = 0.94) as a dynamic cash-rotation trigger",
          action:
            "Scale equity beta down and park excess cash in 6.0% BI-Rate money-market instruments whenever live EWMA annualized volatility (currently 33.86% Min-Var / 44.67% Max-Sharpe) exceeds the 23.37% baseline.",
          expected_impact:
            "Reacts to turbulence waves in days rather than waiting for quarterly calendar rebalancing, protecting capital during correlated IDX sell-offs.",
          owner: "Quantitative Risk Officer"
        },
        {
          priority: "Priority 4",
          title: "Lock a hard 1-month 99% CVaR risk desk limit of 16.57% of capital",
          action:
            "Adopt Rp 16.57M per Rp 100M (16.57% of capital), verified across 10,000 Cholesky Monte Carlo paths, as the desk's maximum stress-loss budget and re-run covariance monthly.",
          expected_impact:
            "Keeps simultaneous banking and telecom sell-offs inside approved risk capital, with transparent educational disclosures (not investment advice).",
          owner: "Treasury Risk Governance"
        }
      ],

      dashboard_copy: {
        subtitle:
          "Compare diversified vs concentrated IDX stock mixes across capital sizes, calendar periods, and 1-month crash scenarios.",
        tabs: [
          {
            id: "overview",
            label: "Portfolio Overview",
            desc: "Compounded portfolio value (NAV), monthly returns, and strategy benchmark"
          },
          {
            id: "tail_risk",
            label: "Tail Risk (VaR & CVaR)",
            desc: "Markowitz frontier, 10,000-path 1-month crash risk, and EWMA volatility"
          },
          {
            id: "allocation",
            label: "Stock Allocation & Performance",
            desc: "Weight and rupiah split across 6 IDX blue-chip tickers"
          }
        ],
        filter_labels: {
          strategy: "Portfolio Strategy",
          capital: "Capital Mandate (IDR)",
          year: "Period",
          all: "Full Window (2023–2026)",
          min_variance: "Min-Variance (Defensive)",
          max_sharpe: "Max-Sharpe (Concentrated)",
          equal_weight: "Equal-Weight (1/6 Each)",
          reset: "Reset Filters",
          records_label: "Trading Days"
        },
        panel_guides: {
          "bi-c4-nav": {
            how_to_read: "Lines track compounded portfolio value starting from base 100 (dashed reference line) across all three strategies over the selected calendar period.",
            look_for: "Watch how closely Min-Variance and Equal-Weight move compared with the wider upward and downward swings of concentrated Max-Sharpe."
          },
          "bi-c4-mret": {
            how_to_read: "Bars show month-by-month percentage gains (above zero) and losses (below zero) for your currently selected portfolio strategy and period.",
            look_for: "Count the deepest negative monthly bars to feel the real short-term turbulence hidden behind annualized averages."
          },
          "bi-c4-tbl-strategy": {
            how_to_read: "Compares annualized return, volatility, Sharpe ratio, and max drawdown across all three strategies. Click any strategy row to switch the dashboard focus.",
            look_for: "Weigh Max-Sharpe's higher historical return against its steeper volatility and drawdown compared with defensive Min-Variance."
          },
          "bi-c4-frontier": {
            how_to_read: "Plots annualized volatility (horizontal) against expected return (vertical): the curve marks the best long-only combinations of the six IDX blue chips.",
            look_for: "Notice diversified portfolios sit further left (lower risk) than every individual stock, with Min-Variance anchoring the left-most tip."
          },
          "bi-c4-mc-bars": {
            how_to_read: "Grouped bars show simulated 1-month crash losses (95% VaR, 95% CVaR, and 99% CVaR) from 10,000 correlated paths, scaled live to your chosen capital.",
            look_for: "Compare Min-Variance against Max-Sharpe in rupiah to see how much extra worst-case tail capital a single-stock bet puts at risk."
          },
          "bi-c4-ewma": {
            how_to_read: "Lines show RiskMetrics exponentially weighted volatility (lambda = 0.94), reacting rapidly whenever recent trading days turn turbulent.",
            look_for: "Spikes rising above the 23.37% Min-Variance baseline act as a practical warning to trim equity exposure and hold cash."
          },
          "bi-c4-dd": {
            how_to_read: "Measures how far each strategy has fallen below its running peak value (0% means a fresh high; deeper valleys mean heavier peak-to-trough pain).",
            look_for: "Check both depth and duration underwater — even low-volatility stock mixes face deep dips during market-wide sell-offs."
          },
          "bi-c4-alloc-bar": {
            how_to_read: "Horizontal bars display target weight percentage and rupiah allocation across the six IDX blue-chip tickers for the selected strategy and capital.",
            look_for: "Contrast Min-Variance's six-stock spread against Max-Sharpe's single 100% bar on ASII.JK."
          },
          "bi-c4-alloc-treemap": {
            how_to_read: "Tile sizes show proportional rupiah capital placed in each blue-chip stock under your active strategy and capital mandate.",
            look_for: "Instantly spot concentration risk: a balanced quilt signals diversification, while one solid block reveals single-issuer exposure."
          },
          "bi-c4-ticker-ret": {
            how_to_read: "Bars compare individual stock returns across the six IDX blue chips during your selected calendar period.",
            look_for: "See which tickers carried positive momentum versus which dragged index performance during specific years."
          },
          "bi-c4-corr": {
            how_to_read: "Six-by-six grid displays daily return Pearson correlation between every pair of IDX stocks (1.00 on the diagonal; stronger shading means tighter co-movement).",
            look_for: "Notice high correlation among the three major banks (BBCA, BBRI, BMRI) — explaining why Markowitz shifts weight toward ICBP and ASII to cut risk."
          },
          "bi-c4-tbl-ticker": {
            how_to_read: "Lists each blue-chip stock's period return, annualized volatility, maximum drawdown, target weight, and rupiah capital allocation.",
            look_for: "Check how stocks with lower correlation and calmer volatility earn larger allocations inside the Min-Variance portfolio."
          }
        }
      },

      infographic_copy: {
        title: "Balancing Return and Crash Risk Across IDX Blue-Chip Stocks",
        subtitle: "Why spreading capital by correlation cuts tail loss — and why unconstrained return chasing carries hidden concentration risk.",
        hero: [
          {
            label: "Max-Sharpe Ratio",
            meaning: "Best historical excess return per unit of volatility above the safe BI-Rate hurdle, achieved by concentrating into one stock."
          },
          {
            label: "Min-Variance Volatility",
            meaning: "Yearly price swing of the calmest diversified six-stock mix — smoother than splitting capital equally."
          },
          {
            label: "Average Pairwise Correlation",
            meaning: "How tightly the six Indonesian blue-chip stocks move together on typical trading days."
          }
        ],
        flow_title: "How Real IDX Prices Become a Tail-Risk Budget",
        flow_steps: [
          { label: "Reference capital mandate", note: "Illustrative rupiah portfolio scaled cleanly across treasury sizes." },
          { label: "Liquid IDX blue-chip tickers", note: "Six bellwether stocks spanning banking, telecom, automotive, and staples." },
          { label: "Aligned market trading days", note: "Common historical exchange sessions shared cleanly across all tickers." },
          { label: "Monte Carlo market paths", note: "Correlated one-month stress simulations estimating worst-tail rupiah losses." }
        ],
        waffle_title: "Picture One-Month Tail Risk: One Bad Month in Twenty",
        waffle_caption: "Out of twenty simulated months, nineteen stay calmer while one stressed month crosses the ninety-five-percent VaR line of {a} ({b} of capital).",
        waffle_unit: "one stressed month out of twenty",
        waffle_groups: [
          { label: "One worst month in twenty" }
        ],
        compare_title: "Risk-Adjusted Performance Across Strategies (Sharpe Ratio)",
        compare_caption: "Sharpe ratio grades excess return above the safe BI-Rate per unit of volatility — {a} leads on paper, yet sacrifices diversification.",
        compare_items: [
          { label: "Min-Variance" },
          { label: "Max-Sharpe" },
          { label: "Equal-Weight" }
        ],
        concepts: [
          {
            term: "Diversification & correlation",
            analogy: "Carrying both an umbrella and sunglasses beats buying six identical umbrellas that all fail in the same wind.",
            one_liner: "Combining stocks that do not tumble in lockstep shrinks portfolio swings more effectively than equal weights."
          },
          {
            term: "VaR & CVaR",
            analogy: "VaR is the flood height exceeded only in rare storm months; CVaR is the average water depth when that storm actually hits.",
            one_liner: "Measuring worst-tail rupiah losses turns abstract volatility into hard capital risk limits."
          },
          {
            term: "Sharpe ratio",
            analogy: "Like grading a road trip by extra speed gained above the safe speed limit per bump endured along the way.",
            one_liner: "Comparing excess return per unit of volatility reveals whether taking equity risk beats parking cash safely."
          }
        ],
        takeaway: "Optimization without guardrails chases yesterday's sole winner into a risky single-stock bet. Pairing a diversified Min-Variance core with single-issuer caps, live EWMA alerts, and hard CVaR limits keeps risk disciplined."
      },

      business_problem:
        "An Indonesian equity treasury desk managing Rp 100,000,000 across six bellwether IDX blue chips must allocate capital under a long-only mandate while competing against a 6.0% BI-Rate risk-free hurdle. Because Indonesian financials, telecom, automotive, and consumer staples move tightly together during macro sell-offs, equal-weight mixes inherit avoidable crash risk. Quantitative Markowitz optimization and 1-month Monte Carlo CVaR budgeting separate genuine volatility reduction from single-stock return chasing.",
      executive_summary:
        "Across 714 aligned trading days (2023-11-27 to 2026-11-27) for 6 liquid IDX blue-chip equities (BBCA.JK, BBRI.JK, BMRI.JK, TLKM.JK, ASII.JK, ICBP.JK), long-only Markowitz optimization reveals a sharp risk-return trade-off against the 6.0% BI-Rate benchmark. Min-Variance reduces portfolio volatility to 23.37% (24.79% Equal-Weight) and limits the 1-month 95% CVaR on IDR 100M to Rp 13.00M (13.00%), whereas Max-Sharpe (+0.113) concentrates into ASII.JK (100.0%) with a 17.62% 1M 95% CVaR (latest EWMA vol 44.67% vs 33.86% for Min-Var).",
      methodology_steps: [
        "Ingest 3-year daily adjusted-close prices for BBCA.JK, BBRI.JK, BMRI.JK, TLKM.JK, ASII.JK and ICBP.JK, inner-join 714 common trading dates, and cache a clean CSV snapshot for deterministic offline reproducibility.",
        "Load the aligned prices into SQLite and run CTE + window-function audits for 21-day momentum, running historical-peak drawdowns, and 20d/60d moving-average trend regimes.",
        "Compute daily log returns, annualized drift mu and covariance Sigma (252 trading days), then solve long-only SLSQP Min-Variance, Max-Sharpe (rf = 6.0%) and 25-point Efficient Frontier portfolios.",
        "Run 10,000-path Cholesky-correlated multivariate normal Monte Carlo simulations over a 21-trading-day horizon to quantify 95% and 99% VaR/CVaR in both % and IDR.",
        "Track daily RiskMetrics EWMA annualized volatility (lambda = 0.94) and underwater drawdown trajectories across Min-Variance, Max-Sharpe, and Equal-Weight strategies."
      ],
      business_recommendations: [
        "Deploy the Min-Variance allocation (ICBP.JK 38.4%, ASII.JK 20.1%, BBCA.JK 19.8%) as the defensive IDR 100M core sleeve: it cuts annualized volatility by 1.42 pp versus Equal-Weight (23.37% vs 24.79%) and saves Rp 788,252 in 1-month 95% CVaR tail exposure.",
        "Gate unconstrained Max-Sharpe (ASII.JK at 100.0% weight, Sharpe +0.113) with a single-issuer risk budget: although ASII.JK is the only constituent above the 6.0% BI-Rate hurdle, its 1M 95% CVaR reaches 17.62% (Rp 17.62M) with a 40.15% max drawdown.",
        "Use EWMA volatility (lambda = 0.94) as a dynamic rebalancing trigger instead of calendar rebalancing: scale equity exposure down whenever EWMA annualized volatility (currently 33.86% Min-Var / 44.67% Max-Sharpe) exceeds the Min-Variance baseline (23.37%), and park excess cash in 6.0% BI-Rate money-market instruments.",
        "Enforce a hard 1-month 99% CVaR desk limit of Rp 16.57M (16.57% of capital), verified with 10,000 Cholesky Monte Carlo paths, so correlated banking/telecom sell-offs across IDX blue chips stay within risk capital."
      ],
      kpi_labels: [
        "Min-Variance Volatility",
        "Max-Sharpe Portfolio",
        "Min-Var 1M 95% CVaR",
        "Aligned IDX Trading Window"
      ],
      kpi_details: [
        "Diversified core (ICBP.JK 38.4%, ASII.JK 20.1%, BBCA.JK 19.8%); 1M 95% CVaR 13.00% vs Equal-Wt 13.79%.",
        "Measured against the 6.0% BI-Rate proxy; unconstrained optimizer puts 100.0% into ASII.JK (34.74% vol).",
        "Average loss in the worst 5% of 10,000 simulated 1-month paths on Rp 100M; 95% VaR Rp 10.52M, 99% CVaR Rp 16.57M.",
        "714 common trading dates (2023-11-27 to 2026-11-27) from real Yahoo Finance IDX snapshot."
      ],
      tldr: {
        problem:
          "Managing Rp 100M across six correlated IDX blue-chip stocks requires balancing return against sudden crash risk while beating a safe 6.0% BI-Rate benchmark.",
        finding:
          "Min-Variance trims volatility to 23.37% and cuts 1-month worst-5% loss to Rp 13.00M (saving Rp 788,252 vs Equal-Weight), whereas Max-Sharpe bets 100% on ASII.JK with Rp 17.62M tail risk.",
        action:
          "Hold Min-Variance as the core sleeve, cap single-stock weights, monitor live EWMA turbulence (currently 33.86%), and enforce a 16.57% 99% CVaR desk loss limit."
      },
      pipeline_flow: [
        {
          step: "01",
          title: "Real IDX market data",
          detail: "Pull 714 aligned daily adjusted-close prices for 6 blue chips and audit trends and drawdowns in SQLite.",
          icon: "database"
        },
        {
          step: "02",
          title: "Markowitz frontier",
          detail: "Compute log returns and covariance, then solve long-only Min-Variance, Max-Sharpe, and 25 frontier mixes.",
          icon: "sigma"
        },
        {
          step: "03",
          title: "10k Monte Carlo stress",
          detail: "Simulate 10,000 correlated 1-month outcomes via Cholesky factorization to estimate 95% and 99% VaR/CVaR.",
          icon: "layers"
        },
        {
          step: "04",
          title: "Live risk limits",
          detail: "Track EWMA turbulence and drawdowns to set cash-rotation triggers and hard rupiah loss caps.",
          icon: "target"
        }
      ],
      dataset_profile: {
        summary:
          "Real daily adjusted-close market prices for 6 major IDX blue-chip stocks (BBCA.JK, BBRI.JK, BMRI.JK, TLKM.JK, ASII.JK, ICBP.JK) across 714 aligned trading days from 2023-11-27 to 2026-11-27, cached from Yahoo Finance for deterministic offline reproducibility. Educational quantitative analysis only — not investment advice.",
        rows_label: "Aligned trading days",
        window_label: "Observation window",
        source_note:
          "Source: Yahoo Finance chart API via pipelines/case4_idx_markowitz/fetch_idx.py, backed by committed offline snapshot data/idx_prices_snapshot.csv. Past returns do not predict future performance.",
        columns: [
          { name: "trade_date", type: "date", unit: "YYYY-MM-DD", meaning: "A trading day when Indonesia's stock exchange was open and all six tickers traded." },
          { name: "ticker", type: "string", unit: "ticker.JK", meaning: "IDX stock symbol (BBCA, BBRI, BMRI, TLKM, ASII, ICBP)." },
          { name: "adj_close", type: "float", unit: "IDR", meaning: "Closing share price adjusted for dividends and stock splits — reflects true investor value." },
          { name: "log_return", type: "float", unit: "daily, unitless", meaning: "Daily continuously compounded percentage move ln(P_t / P_t-1)." },
          { name: "ann_return_pct", type: "float", unit: "% / year", meaning: "Average yearly return pace scaled to 252 trading days." },
          { name: "ann_vol_pct", type: "float", unit: "% / year", meaning: "How wildly the stock or portfolio swings over a year — higher means a bumpier ride." },
          { name: "weight_pct", type: "float", unit: "% of capital", meaning: "Share of Rp 100M placed in each stock (never negative, always sums to 100%)." },
          { name: "drawdown_pct", type: "float", unit: "%", meaning: "How far below its highest past peak the portfolio sits right now." }
        ]
      },
      chart_guides: {
        efficient_frontier: {
          title: "Efficient Frontier",
          caption: "Best achievable return for each risk level across long-only mixes of the 6 IDX stocks.",
          how_to_read:
            "Further left means calmer risk (lower volatility); higher up means stronger yearly return. Diversified mixes hug the outer boundary while single stocks sit inside.",
          takeaway:
            "Min-Variance anchors the far-left lowest-risk tip (23.37% vol), while Max-Sharpe sits at the upper-right single-stock corner (ASII.JK 100%)."
        },
        portfolio_weights: {
          title: "Portfolio Weights",
          caption: "Share of capital placed in each of the 6 tickers across the three strategies.",
          how_to_read:
            "Multiple mid-sized bars indicate real risk spreading; one full-height bar signals a concentrated single-company bet.",
          takeaway:
            "Min-Variance spreads across all six names (led by ICBP.JK 38.4%), whereas unconstrained Max-Sharpe collapses entirely into ASII.JK."
        },
        ewma_volatility: {
          title: "EWMA Volatility Monitor",
          caption: "Fast-reacting RiskMetrics annualized volatility (lambda = 0.94) over 3 years.",
          how_to_read:
            "Because recent trading days carry more weight, sharp spikes warn immediately that market risk has jumped above normal calm levels.",
          takeaway:
            "Latest EWMA sits at 33.86% for Min-Variance and 44.67% for Max-Sharpe — both above the 23.37% baseline, signaling defensive sizing."
        },
        drawdown_curve: {
          title: "Underwater Drawdown",
          caption: "Percentage drop below each strategy's running historical high across the 3-year window.",
          how_to_read:
            "0% means a new all-time high; deeper valleys show the peak-to-trough loss an investor actually endures on screen.",
          takeaway:
            "All three mixes experienced 36%–40% peak-to-trough dips during market stress, confirming why hard CVaR limits and cash triggers matter."
        }
      },
      equation_guides: [
        {
          name: "Log Returns, Drift & Covariance",
          intuition:
            "Turns raw share prices into yearly speed (expected return) and a pairing map (covariance) that reveals which Indonesian blue chips tend to tumble on the exact same bad days."
        },
        {
          name: "Min-Variance & Max-Sharpe Optimization",
          intuition:
            "Like choosing a driving route through rough terrain: Min-Variance picks the smoothest road with the smallest bumps, while Max-Sharpe chases the highest reward per bump above a safe 6.0% BI-Rate deposit — with no short-selling allowed."
        },
        {
          name: "Monte Carlo VaR & CVaR",
          intuition:
            "Imagine running 10,000 simulated storm forecasts for next month: 95% VaR is the flood level breached only in the worst 5% of months (Rp 10.52M), while 95% CVaR is the average depth when that storm actually hits (Rp 13.00M)."
        },
        {
          name: "EWMA Volatility & Drawdown",
          intuition:
            "EWMA acts like a live storm barometer that reacts right away to yesterday's turbulence instead of diluting it with calm months from two years ago; Drawdown tracks the exact drop from your portfolio's highest past watermark."
        }
      ],
      sql_guides: [
        {
          title: "Rolling Return Screen",
          purpose: "Uses LAG and FIRST_VALUE window functions to compare every ticker's latest price against 21 trading days ago and day one."
        },
        {
          title: "Peak & Max Drawdown Audit",
          purpose: "Tracks each stock's running historical peak and reports its deepest peak-to-trough loss."
        },
        {
          title: "Moving-Average Trend Regime",
          purpose: "Compares 20-day and 60-day rolling averages to classify each stock as bullish or defensive."
        }
      ],
      glossary: [
        { term: "Efficient Frontier", definition: "The curve of best-possible portfolios offering the highest return for every chosen level of volatility." },
        { term: "Sharpe Ratio", definition: "Extra return earned above a safe 6.0% BI-Rate benchmark divided by volatility — reward earned per unit of risk." },
        { term: "VaR / CVaR", definition: "Value-at-Risk (VaR) is the loss rarely exceeded over 1 month; Conditional VaR (CVaR) is the average loss inside that worst tail when the boundary breaks." },
        { term: "EWMA Volatility", definition: "A fast-reacting risk meter (lambda = 0.94) that weights recent daily price swings more heavily than older calm weeks." },
        { term: "Drawdown", definition: "How far a portfolio has fallen in percent from its previous highest value — the real pain visible on a statement." }
      ],
      limitations: [
        {
          title: "Normal-return & stable-correlation assumptions",
          detail: "Cholesky Monte Carlo assumes multivariate normal moves with steady correlations, which can understate extreme crisis fat tails when all stocks plunge together."
        },
        {
          title: "Sensitivity to the 3-year historical window",
          detail: "Because 5 of 6 blue chips finished negative in 2023–2026 while ASII.JK rose +9.91%, unconstrained Max-Sharpe is heavily sensitive to the sample period."
        },
        {
          title: "No transaction costs or position caps in base solve",
          detail: "The long-only optimization omits brokerage fees, taxes, bid-ask slippage, and regulatory single-issuer caps."
        },
        {
          title: "Educational analysis — not investment advice",
          detail: "Production portfolios should add single-stock caps, shrinkage covariance, fat-tail Student-t stress tests, and walk-forward backtesting. This study is strictly educational."
        }
      ]
    },

    id: {
      title: "Risiko Portofolio Saham Indonesia (IDX) & Frontier Markowitz",
      subtitle: "Optimasi Mean-Variance Long-Only, Monte Carlo VaR/CVaR 10.000 Lintasan & Pemantauan Risiko EWMA",
      domain: "Keuangan Kuantitatif & Risiko Portofolio",
      card_hook:
        "Membandingkan tiga cara membagi dana Rp 100 juta ke enam saham blue-chip IDX — dan mengapa mengejar satu saham pemenang menyimpan risiko kejatuhan besar.",
      dashboard_badge: "3 Tampilan Dashboard · Simulator Modal",

      background_story: {
        situation:
          "Sebuah tim treasury saham Indonesia mengelola modal Rp 100.000.000 di enam saham blue-chip paling likuid di Bursa Efek Indonesia — tiga bank besar (BBCA.JK, BBRI.JK, BMRI.JK), pemimpin telekomunikasi TLKM.JK, konglomerasi otomotif ASII.JK, dan emiten konsumer ICBP.JK — dengan aturan hanya boleh beli (long-only, tanpa short selling) sekaligus bersaing melawan bunga aman acuan BI-Rate 6,0%.",
        challenge:
          "Sepanjang November 2023 hingga November 2026 (714 hari bursa riil yang selaras), lima dari enam saham unggulan tersebut mengalami penurunan terdalam antara 44% hingga 54%, sedangkan hanya ASII.JK yang mencetak return tahunan positif (+9,91%). Membagi dana rata-rata (1/6 tiap saham) masih menumpuk risiko pada saham bank yang sering jatuh bersamaan saat tekanan pasar — namun mengejar imbal hasil per risiko tertinggi tanpa batas justru menaruh 100% modal ke satu saham saja.",
        business_impact:
          "Melihat rata-rata naik-turun harga saja belum cukup saat pasar mendadak panik. Pengelola dana perlu tahu berapa rupiah yang berpotensi hilang pada 5% atau 1% skenario bulan terburuk (tail risk, diukur lewat VaR dan CVaR). Menaruh 100% dari Rp 100 Jt ke satu saham melambungkan rata-rata kerugian 5% bulan terburuk (CVaR 95%) ke Rp 17,62 Jt dan mendorong volatilitas jangka pendek ke 44,67% — risiko konsentrasi yang berbahaya bagi mandat treasury.",
        objective:
          "Memakai 714 hari data pasar IDX riil, analisis ini membandingkan tiga strategi long-only (Min-Variance, Max-Sharpe, dan Bobot Merata), menguji potensi kerugian ekstrem 1 bulan lewat 10.000 simulasi Monte Carlo yang saling berkorelasi, serta memasang barometer volatilitas cepat (EWMA) agar pengurangan risiko bisa dilakukan sebelum kerugian menumpuk."
      },

      problem_questions: [
        {
          code: "Q1",
          question: "Apakah komposisi risiko-minimum Markowitz benar-benar lebih stabil dan aman dibanding membagi dana merata 1/6?",
          why_it_matters:
            "Bobot merata terkesan aman di permukaan, tetapi tumpukan saham perbankan yang bergerak serempak diam-diam menambah risiko jatuh."
        },
        {
          code: "Q2",
          question: "Apa risiko tersembunyi jika optimizer mengejar Sharpe Ratio tertinggi di atas BI-Rate 6,0% tanpa batas bobot?",
          why_it_matters:
            "Melihat bagaimana Max-Sharpe memusatkan 100% modal ke satu emiten membuktikan mengapa batas konsentrasi saham wajib diterapkan."
        },
        {
          code: "Q3",
          question: "Pada skenario 5% dan 1% bulan terburuk, berapa rupiah kerugian yang harus disiapkan dari modal Rp 100 Jt?",
          why_it_matters:
            "Menerjemahkan volatilitas ke angka kerugian rupiah 1 bulan (VaR dan CVaR) memberi batas modal risiko yang konkret bagi komite investasi."
        },
        {
          code: "Q4",
          question: "Bagaimana cara mendeteksi lonjakan gejolak pasar lebih dini tanpa menunggu jadwal rebalancing kalender?",
          why_it_matters:
            "Gejolak pasar datang bergelombang — alat ukur cepat seperti EWMA memberi sinyal waspada berminggu-minggu sebelum evaluasi kuartalan tiba."
        }
      ],

      data_prep_steps: [
        {
          title: "Mengambil harga riil IDX 3 tahun dan menyelaraskan hari bursa",
          detail:
            "Mengunduh harga penutupan disesuaikan (sudah memperhitungkan dividen dan stock split) untuk BBCA.JK, BBRI.JK, BMRI.JK, TLKM.JK, ASII.JK, dan ICBP.JK dari Yahoo Finance, menyelaraskan 714 hari bursa bersama (2023-11-27 s.d. 2026-11-27), dan menyimpannya ke snapshot CSV agar selalu dapat direproduksi."
        },
        {
          title: "Mengaudit tren, puncak harga, dan drawdown di SQLite",
          detail:
            "Memuat deret harga ke SQLite lalu menjalankan query CTE + window function untuk menghitung return bergulir 21 hari, penurunan dari puncak berjalan (drawdown), dan rezim tren moving average 20 vs 60 hari tiap saham."
        },
        {
          title: "Menghitung log return harian, peta kovarians, dan bobot Markowitz",
          detail:
            "Menghitung 713 log return harian yang disetahunkan (252 hari bursa) untuk memetakan gerak bersama antar saham, lalu menyelesaikan bobot long-only Min-Variance, Max-Sharpe (acuan BI-Rate 6,0%), dan Efficient Frontier 25 titik."
        },
        {
          title: "Menjalankan 10.000 simulasi Monte Carlo & metrik filter tahunan",
          detail:
            "Menyimulasikan 10.000 skenario 21 hari bursa yang tetap menjaga korelasi antar saham (dekomposisi Cholesky) untuk menghitung VaR/CVaR 95% & 99%, serta menyiapkan NAV bulanan dan metrik per tahun bagi dashboard."
        }
      ],

      key_findings: [
        {
          question_ref: "Q1",
          title: "Min-Variance memangkas volatilitas 1,42 pp dan menghemat risiko ekor Rp 788.252 dibanding Bobot Merata",
          metric_badge: "Vol 23,37% · CVaR 95% 1B Rp 13,00 Jt",
          explanation:
            "Dengan menaruh porsi lebih besar pada konsumer defensif dan komposisi seimbang (ICBP.JK 38,4%, ASII.JK 20,1%, BBCA.JK 19,8%, BBRI.JK 8,9%, TLKM.JK 8,5%, BMRI.JK 4,3%), Min-Variance menurunkan volatilitas tahunan dari 24,79% (Bobot Merata) menjadi 23,37% (-1,42 pp) pada return periode yang sama (-6,56%). Dari 10.000 simulasi 1 bulan atas dana Rp 100 Jt, CVaR 95% turun dari Rp 13,79 Jt menjadi Rp 13,00 Jt — hemat Rp 788.252 di zona 5% terburuk.",
          business_meaning:
            "Bahkan di tengah siklus saham Indonesia yang berat selama 3 tahun, menyeimbangkan korelasi antar saham secara matematis meredam gejolak lebih baik daripada sekadar membagi 1/6 rata."
        },
        {
          question_ref: "Q2",
          title: "Max-Sharpe tanpa batas menaruh 100% ke ASII.JK — menukar diversifikasi dengan risiko satu emiten",
          metric_badge: "Sharpe +0,113 · 100% ASII.JK · Max DD 40,15%",
          explanation:
            "Karena hanya ASII.JK (+9,91%/tahun) yang mengungguli acuan BI-Rate 6,0% pada periode ini, Max-Sharpe tanpa pembatasan langsung menaruh 100,0% modal di ASII.JK (Sharpe +0,113 dibanding -0,507 Bobot Merata). Taruhan tunggal itu melambungkan volatilitas tahunan ke 34,74%, CVaR 95% 1 bulan ke Rp 17,62 Jt (17,62%), dan penurunan terdalam historis ke 40,15%.",
          business_meaning:
            "Mengejar pemenang masa lalu tampak menggiurkan di atas kertas, tetapi mempertaruhkan seluruh Rp 100 Jt pada satu perusahaan melanggar prinsip kehati-hatian — batas bobot per emiten wajib dipasang."
        },
        {
          question_ref: "Q3",
          title: "Simulasi 10.000 skenario menerjemahkan risiko pasar ke batas rupiah 1 bulan yang tegas",
          metric_badge: "VaR 95% Rp 10,52 Jt · CVaR 99% Rp 16,57 Jt",
          explanation:
            "Pada inti defensif Min-Variance (modal acuan Rp 100 Jt), VaR 95% 1 bulan berada di Rp 10,52 Jt (10,52%) — artinya pada 95% bulan simulasi kerugian tidak melewati angka tersebut — sedangkan rata-rata kerugian bila masuk 5% bulan terburuk (CVaR 95%) sebesar Rp 13,00 Jt, dan pada 1% bulan paling ekstrem (CVaR 99%) mencapai Rp 16,57 Jt (vs Rp 17,34 Jt Bobot Merata dan Rp 22,55 Jt Max-Sharpe).",
          business_meaning:
            "Komite risiko mendapat angka cadangan kerugian yang jelas dalam rupiah — dan bisa menskalakannya langsung ke Rp 500 Jt, Rp 1 M, atau Rp 5 M di dashboard — bukan sekadar menebak dari persen volatilitas."
        },
        {
          question_ref: "Q4",
          title: "Volatilitas EWMA terbaru jauh di atas baseline normal, memberi sinyal jaga posisi defensif",
          metric_badge: "EWMA Terbaru 33,86% vs Baseline 23,37%",
          explanation:
            "Karena volatilitas EWMA RiskMetrics (lambda = 0,94) memberi bobot jauh lebih besar pada hari bursa terbaru, angkanya menunjukkan tekanan pasar terkini di 33,86% untuk Min-Variance (dan 44,67% untuk Max-Sharpe) — jauh melampaui garis dasar 3 tahun sebesar 23,37%.",
          business_meaning:
            "Gejolak pasar cenderung datang beruntun. Memantau EWMA memungkinkan tim mengurangi porsi saham dan memarkir kas di instrumen pasar uang BI-Rate 6,0% selama badai pasar belum reda."
        }
      ],

      action_plan: [
        {
          priority: "Prioritas 1",
          title: "Jadikan Min-Variance sebagai inti defensif portofolio modal Rp 100 Jt",
          action:
            "Gunakan bobot terdiversifikasi Min-Variance (ICBP.JK 38,4%, ASII.JK 20,1%, BBCA.JK 19,8%, dilengkapi porsi lebih kecil pada BBRI/TLKM/BMRI) menggantikan pembagian merata 1/6.",
          expected_impact:
            "Menurunkan volatilitas tahunan sebesar 1,42 pp (23,37% vs 24,79%) dan menghemat Rp 788.252 pada eksposur kerugian ekstrem CVaR 95% 1 bulan per Rp 100 Jt.",
          owner: "Manajer Portofolio / Desk Saham"
        },
        {
          priority: "Prioritas 2",
          title: "Terapkan batas maksimum per emiten pada strategi pengejar Sharpe",
          action:
            "Jangan pernah menjalankan Max-Sharpe tanpa batas (100% ASII.JK) secara langsung; pasang plafon ketat per saham (misalnya 25%–35%) dan batas sektor perbankan sebelum menambah porsi agresif.",
          expected_impact:
            "Mencegah guncangan satu emiten seperti drawdown 40,15% atau risiko rugi bulanan Rp 17,62 Jt menghantam seluruh buku treasury.",
          owner: "Komite Investasi"
        },
        {
          priority: "Prioritas 3",
          title: "Gunakan volatilitas EWMA (lambda = 0,94) sebagai pemicu rotasi kas dinamis",
          action:
            "Kurangi eksposur saham dan parkir kelebihan dana ke pasar uang berimbal BI-Rate 6,0% setiap kali volatilitas EWMA aktif (kini 33,86% Min-Var / 44,67% Max-Sharpe) menembus baseline 23,37%.",
          expected_impact:
            "Merespons gelombang gejolak dalam hitungan hari alih-alih menunggu jadwal kalender kuartalan, menjaga modal saat aksi jual serempak di IDX.",
          owner: "Analis Risiko Kuantitatif"
        },
        {
          priority: "Prioritas 4",
          title: "Kunci batas risiko desk CVaR 99% 1 bulan maksimal 16,57% dari modal",
          action:
            "Tetapkan Rp 16,57 Jt per Rp 100 Jt (16,57% modal) yang terverifikasi lewat 10.000 lintasan Monte Carlo Cholesky sebagai batas anggaran risiko stres bulanan dan perbarui matriks kovarians tiap bulan.",
          expected_impact:
            "Menjaga kejatuhan serempak saham perbankan dan telekomunikasi tetap berada dalam kapasitas modal risiko (analisis edukatif, bukan nasihat investasi).",
          owner: "Tata Kelola Risiko Treasury"
        }
      ],

      dashboard_copy: {
        subtitle:
          "Bandingkan komposisi saham IDX terdiversifikasi vs terkonsentrasi di berbagai ukuran modal, periode tahun, dan skenario kejatuhan 1 bulan.",
        tabs: [
          {
            id: "overview",
            label: "Ringkasan Portofolio",
            desc: "Nilai portofolio kumulatif (NAV), return bulanan, dan perbandingan strategi"
          },
          {
            id: "tail_risk",
            label: "Risiko Ekor (VaR/CVaR)",
            desc: "Kurva Markowitz, risiko ekstrem 1 bulan (10.000 simulasi), dan volatilitas EWMA"
          },
          {
            id: "allocation",
            label: "Alokasi & Performa Saham",
            desc: "Bobot dan pembagian rupiah pada 6 saham blue-chip IDX"
          }
        ],
        filter_labels: {
          strategy: "Strategi Portofolio",
          capital: "Simulasi Modal (IDR)",
          year: "Periode Tahun",
          all: "Semua Periode (2023–2026)",
          min_variance: "Min-Variance (Defensif)",
          max_sharpe: "Max-Sharpe (Terkonsentrasi)",
          equal_weight: "Bobot Merata (1/6 Tiap Saham)",
          reset: "Reset Filter",
          records_label: "Hari Bursa"
        },
        panel_guides: {
          "bi-c4-nav": {
            how_to_read: "Garis melacak pertumbuhan nilai portofolio majemuk mulai dari indeks 100 (garis acuan putus-putus) untuk ketiga strategi pada periode terpilih.",
            look_for: "Bandingkan kestabilan Min-Variance dan Bobot Merata terhadap ayunan naik-turun yang jauh lebih lebar pada Max-Sharpe."
          },
          "bi-c4-mret": {
            how_to_read: "Batang menunjukkan imbal hasil bulanan positif (di atas nol) dan negatif (di bawah nol) untuk strategi serta periode yang sedang aktif.",
            look_for: "Perhatikan batang merah terdalam untuk merasakan besarnya guncangan bulanan yang kerap tertutup rata-rata tahunan."
          },
          "bi-c4-tbl-strategy": {
            how_to_read: "Membandingkan return tahunan, volatilitas, Sharpe ratio, dan max drawdown ketiga strategi. Klik baris strategi mana pun untuk mengganti fokus dashboard.",
            look_for: "Timbang return historis Max-Sharpe yang lebih tinggi melawan lonjakan volatilitas dan drawdown dibanding Min-Variance."
          },
          "bi-c4-frontier": {
            how_to_read: "Memetakan volatilitas tahunan (horizontal) terhadap return ekspektasi (vertikal): kurva menunjukkan kombinasi long-only terbaik dari enam saham IDX.",
            look_for: "Lihat portofolio terdiversifikasi berada lebih ke kiri (risiko lebih rendah) daripada tiap saham tunggal, dengan Min-Variance di ujung paling kiri."
          },
          "bi-c4-mc-bars": {
            how_to_read: "Batang berkelompok menampilkan potensi rugi 1 bulan (VaR 95%, CVaR 95%, dan CVaR 99%) dari 10.000 simulasi berkorelasi yang otomatis menyesuaikan pilihan modal Anda.",
            look_for: "Bandingkan selisih rupiah antara Min-Variance dan Max-Sharpe untuk melihat biaya risiko ekstrem dari bertaruh pada satu emiten."
          },
          "bi-c4-ewma": {
            how_to_read: "Garis menampilkan volatilitas berbobot eksponensial RiskMetrics (lambda = 0,94) yang bereaksi cepat begitu hari bursa terakhir bergejolak.",
            look_for: "Lonjakan di atas baseline Min-Variance 23,37% berfungsi sebagai sinyal dini untuk mengurangi porsi saham dan menahan kas."
          },
          "bi-c4-dd": {
            how_to_read: "Mengukur seberapa dalam nilai portofolio jatuh dari rekor puncaknya (0% berarti puncak baru; lembah lebih dalam berarti tekanan kerugian lebih berat).",
            look_for: "Amati kedalaman sekaligus lamanya masa pemulihan — bahkan portofolio berisiko rendah tetap memerlukan batas rugi saat pasar turun serempak."
          },
          "bi-c4-alloc-bar": {
            how_to_read: "Batang horizontal merinci bobot target (%) dan pembagian rupiah di keenam saham blue-chip IDX sesuai strategi dan modal terpilih.",
            look_for: "Bandingkan sebaran enam saham pada Min-Variance dengan satu batang tunggal 100% pada ASII.JK di strategi Max-Sharpe."
          },
          "bi-c4-alloc-treemap": {
            how_to_read: "Luas tiap kotak menggambarkan proporsi rupiah yang ditanam di masing-masing emiten sesuai strategi dan mandat modal aktif.",
            look_for: "Langsung kenali risiko konsentrasi: beberapa kotak seimbang menandakan diversifikasi, sedangkan satu blok penuh berarti eksposur tunggal."
          },
          "bi-c4-ticker-ret": {
            how_to_read: "Batang membandingkan imbal hasil masing-masing dari enam saham blue-chip IDX pada periode tahun yang dipilih.",
            look_for: "Identifikasi emiten mana yang menopang kinerja positif dan mana yang paling tertekan pada tahun tertentu."
          },
          "bi-c4-corr": {
            how_to_read: "Matriks enam kali enam menampilkan korelasi Pearson return harian antar pasangan saham IDX (1,00 di diagonal; warna makin pekat berarti gerak makin serempak).",
            look_for: "Perhatikan tingginya korelasi tiga bank besar (BBCA, BBRI, BMRI) — alasan utama Markowitz memberi porsi lebih besar ke ICBP dan ASII demi meredam risiko."
          },
          "bi-c4-tbl-ticker": {
            how_to_read: "Merinci return periode, volatilitas tahunan, drawdown terdalam, bobot target, dan alokasi rupiah untuk setiap saham blue-chip.",
            look_for: "Lihat bagaimana saham dengan korelasi lebih longgar dan volatilitas lebih tenang memperoleh bobot lebih besar di Min-Variance."
          }
        }
      },

      infographic_copy: {
        title: "Menyeimbangkan Imbal Hasil dan Risiko Jatuh Saham Blue-Chip IDX",
        subtitle: "Mengapa menyebar modal menurut korelasi menekan kerugian ekor — dan mengapa mengejar satu pemenang menyimpan risiko konsentrasi.",
        hero: [
          {
            label: "Rasio Max-Sharpe",
            meaning: "Kelebihan imbal hasil historis tertinggi per satuan volatilitas di atas acuan BI-Rate, namun terpusat pada satu saham."
          },
          {
            label: "Volatilitas Min-Variance",
            meaning: "Ayunan harga tahunan dari campuran enam saham paling tenang — lebih stabil daripada membagi rata."
          },
          {
            label: "Rata-Rata Korelasi Antar Saham",
            meaning: "Seberapa erat keenam saham blue-chip Indonesia bergerak searah pada hari bursa biasa."
          }
        ],
        flow_title: "Bagaimana Data Harga IDX Riil Menjadi Anggaran Risiko Ekor",
        flow_steps: [
          { label: "Mandat modal acuan", note: "Nilai portofolio rupiah yang dapat diskalakan untuk berbagai ukuran dana treasury." },
          { label: "Saham blue-chip likuid IDX", note: "Enam emiten unggulan dari sektor perbankan, telekomunikasi, otomotif, dan konsumer." },
          { label: "Hari bursa selaras", note: "Tanggal perdagangan bersama yang tercatat rapi di seluruh emiten." },
          { label: "Simulasi pasar Monte Carlo", note: "Lintasan stres satu bulan berkorelasi untuk menaksir kerugian ekor dalam rupiah." }
        ],
        waffle_title: "Gambaran Risiko Ekor Satu Bulan: Satu Bulan Buruk dari Dua Puluh",
        waffle_caption: "Dari dua puluh bulan simulasi, sembilan belas berjalan lebih tenang sementara satu bulan tertekan menembus batas VaR sembilan puluh lima persen sebesar {a} ({b} dari modal).",
        waffle_unit: "satu bulan tertekan dari dua puluh",
        waffle_groups: [
          { label: "Satu bulan terburuk dari dua puluh" }
        ],
        compare_title: "Kinerja Terkoreksi Risiko Antar Strategi (Sharpe Ratio)",
        compare_caption: "Sharpe ratio menilai kelebihan return di atas BI-Rate per satuan volatilitas — {a} unggul di atas kertas namun mengorbankan diversifikasi.",
        compare_items: [
          { label: "Min-Variance" },
          { label: "Max-Sharpe" },
          { label: "Bobot Merata" }
        ],
        concepts: [
          {
            term: "Diversifikasi & korelasi",
            analogy: "Membawa payung sekaligus kacamata hitam jauh lebih bijak daripada membawa enam payung kembar yang semuanya patah di angin yang sama.",
            one_liner: "Memadukan saham yang tidak jatuh serempak meredam guncangan portofolio lebih baik daripada sekadar membagi rata."
          },
          {
            term: "VaR & CVaR",
            analogy: "VaR adalah tinggi banjir yang jarang terlampaui; CVaR adalah rata-rata kedalaman air ketika badai besar benar-benar datang.",
            one_liner: "Menghitung kerugian rupiah di skenario terburuk mengubah volatilitas abstrak menjadi batas modal risiko yang tegas."
          },
          {
            term: "Sharpe ratio",
            analogy: "Seperti menilai perjalanan dari tambahan kecepatan di atas batas aman per setiap guncangan jalan yang harus dilalui.",
            one_liner: "Membandingkan kelebihan imbal hasil per satuan risiko menunjukkan apakah risiko saham sepadan dibanding bunga aman."
          }
        ],
        takeaway: "Optimasi tanpa batas bobot hanya mengejar pemenang tunggal masa lalu ke dalam taruhan satu saham berisiko tinggi. Memadukan inti Min-Variance, plafon emiten, alarm EWMA, dan batas CVaR menjaga modal tetap disiplin."
      },

      business_problem:
        "Sebuah desk treasury saham Indonesia yang mengelola dana Rp 100.000.000 pada enam saham blue chip IDX harus mengalokasikan modal secara long-only sambil bersaing dengan acuan bebas risiko BI-Rate 6,0%. Karena sektor perbankan, telekomunikasi, otomotif, dan konsumer cenderung bergerak searah saat tekanan makro, pembagian bobot merata menanggung risiko jatuh (tail risk) yang bisa dikurangi. Optimasi Markowitz dan anggaran risiko CVaR Monte Carlo 1 bulan diperlukan untuk memisahkan penurunan volatilitas nyata dari sekadar mengejar satu saham pemenang.",
      executive_summary:
        "Pada 714 hari perdagangan yang selaras (2023-11-27 s.d. 2026-11-27) untuk 6 saham blue chip IDX yang likuid (BBCA.JK, BBRI.JK, BMRI.JK, TLKM.JK, ASII.JK, ICBP.JK), optimasi Markowitz long-only menunjukkan trade-off risiko-imbal hasil yang tajam terhadap acuan BI-Rate 6,0%. Min-Variance menurunkan volatilitas portofolio menjadi 23,37% (24,79% pada Bobot Merata) dan membatasi CVaR 95% 1 bulan atas dana IDR 100 Jt menjadi Rp 13,00 Jt (13,00%), sedangkan Max-Sharpe (+0,113) terkonsentrasi pada ASII.JK (100,0%) dengan CVaR 95% 1 bulan 17,62% (EWMA vol terbaru 44,67% vs 33,86% pada Min-Var).",
      methodology_steps: [
        "Ambil harga penutupan disesuaikan (adjusted close) harian 3 tahun untuk BBCA.JK, BBRI.JK, BMRI.JK, TLKM.JK, ASII.JK, dan ICBP.JK, gabungkan 714 tanggal bursa bersama, dan simpan snapshot CSV bersih untuk reproduksi deterministik secara offline.",
        "Muat harga selaras ke SQLite dan jalankan audit CTE + window function untuk momentum 21 hari, drawdown dari puncak historis berjalan, serta rezim tren moving average 20h/60h.",
        "Hitung log return harian, drift tahunan mu dan kovarians Sigma (252 hari bursa), lalu selesaikan portofolio Min-Variance long-only dengan SLSQP, Max-Sharpe (rf = 6,0%), dan Efficient Frontier 25 titik.",
        "Jalankan simulasi Monte Carlo multivariat normal berkorelasi Cholesky 10.000 lintasan pada horizon 21 hari bursa untuk mengukur VaR/CVaR 95% dan 99% dalam persen maupun IDR.",
        "Pantau volatilitas tahunan EWMA RiskMetrics harian (lambda = 0,94) dan lintasan drawdown (underwater) pada strategi Min-Variance, Max-Sharpe, dan Bobot Merata."
      ],
      business_recommendations: [
        "Terapkan alokasi Min-Variance (ICBP.JK 38,4%, ASII.JK 20,1%, BBCA.JK 19,8%) sebagai inti defensif dana IDR 100 Jt: menurunkan volatilitas tahunan sebesar 1,42 pp dibanding Bobot Merata (23,37% vs 24,79%) dan menghemat Rp 788.252 pada eksposur tail CVaR 95% 1 bulan.",
        "Batasi Max-Sharpe tanpa batasan (ASII.JK berbobot 100,0%, Sharpe +0,113) dengan anggaran risiko satu emiten: meski ASII.JK satu-satunya saham di atas hurdle BI-Rate 6,0%, CVaR 95% 1 bulannya mencapai 17,62% (Rp 17,62 Jt) dengan maximum drawdown 40,15%.",
        "Gunakan volatilitas EWMA (lambda = 0,94) sebagai pemicu rebalancing dinamis, bukan rebalancing kalender: kurangi eksposur saham saat volatilitas tahunan EWMA (saat ini 33,86% Min-Var / 44,67% Max-Sharpe) melampaui baseline Min-Variance (23,37%), dan parkir kas berlebih pada instrumen pasar uang berimbal BI-Rate 6,0%.",
        "Tetapkan batas desk CVaR 99% 1 bulan yang ketat sebesar Rp 16,57 Jt (16,57% dari modal), diverifikasi dengan 10.000 lintasan Monte Carlo Cholesky, agar aksi jual serempak saham perbankan/telekomunikasi blue chip IDX tetap berada dalam modal risiko."
      ],
      kpi_labels: [
        "Volatilitas Min-Variance",
        "Portofolio Max-Sharpe",
        "CVaR 95% 1 Bulan Min-Var",
        "Jendela Perdagangan IDX Selaras"
      ],
      kpi_details: [
        "Inti terdiversifikasi (ICBP.JK 38,4%, ASII.JK 20,1%, BBCA.JK 19,8%); CVaR 95% 1B 13,00% vs Bobot Merata 13,79%.",
        "Diukur terhadap proksi BI-Rate 6,0%; optimizer tanpa batas menaruh 100,0% ke ASII.JK (volatilitas 34,74%).",
        "Rata-rata rugi di 5% skenario terburuk dari 10.000 simulasi 1 bulan atas Rp 100 Jt; VaR 95% Rp 10,52 Jt, CVaR 99% Rp 16,57 Jt.",
        "714 tanggal bursa bersama (2023-11-27 s.d. 2026-11-27) dari snapshot data riil IDX Yahoo Finance."
      ],
      tldr: {
        problem:
          "Mengelola dana Rp 100 Jt pada enam saham blue-chip IDX yang saling berkorelasi menuntut keseimbangan antara return dan risiko kejatuhan mendadak melawan acuan BI-Rate 6,0%.",
        finding:
          "Min-Variance menekan volatilitas ke 23,37% dan menjaga kerugian 5% bulan terburuk di Rp 13,00 Jt (hemat Rp 788.252 vs Bobot Merata), sementara Max-Sharpe menumpuk 100% di ASII.JK dengan CVaR Rp 17,62 Jt.",
        action:
          "Gunakan Min-Variance sebagai inti defensif, batasi porsi satu emiten, pantau gejolak EWMA (kini 33,86%), dan kunci batas kerugian CVaR 99% di 16,57% modal."
      },
      pipeline_flow: [
        {
          step: "01",
          title: "Data pasar IDX riil",
          detail: "Ambil 714 harga penutupan disesuaikan harian untuk 6 saham unggulan dan audit tren serta drawdown di SQLite.",
          icon: "database"
        },
        {
          step: "02",
          title: "Frontier Markowitz",
          detail: "Hitung log return dan kovarians, lalu selesaikan portofolio Min-Variance, Max-Sharpe, dan 25 titik frontier.",
          icon: "sigma"
        },
        {
          step: "03",
          title: "Simulasi 10rb Monte Carlo",
          detail: "Simulasikan 10.000 skenario 1 bulan berkorelasi Cholesky untuk menaksir VaR dan CVaR 95% maupun 99%.",
          icon: "layers"
        },
        {
          step: "04",
          title: "Batas risiko aktif",
          detail: "Pantau volatilitas EWMA dan drawdown untuk memasang pemicu rotasi kas dan batas kerugian rupiah.",
          icon: "target"
        }
      ],
      dataset_profile: {
        summary:
          "Harga penutupan disesuaikan (adjusted close) harian riil untuk 6 saham blue-chip IDX (BBCA.JK, BBRI.JK, BMRI.JK, TLKM.JK, ASII.JK, ICBP.JK) sepanjang 714 hari bursa selaras dari 2023-11-27 hingga 2026-11-27, disimpan dari Yahoo Finance agar selalu dapat direproduksi secara offline. Hanya analisis kuantitatif edukatif — bukan nasihat investasi.",
        rows_label: "Hari bursa selaras",
        window_label: "Jendela observasi",
        source_note:
          "Sumber: API chart Yahoo Finance via pipelines/case4_idx_markowitz/fetch_idx.py, didukung snapshot offline data/idx_prices_snapshot.csv. Kinerja masa lalu tidak menjamin hasil masa depan.",
        columns: [
          { name: "trade_date", type: "date", unit: "YYYY-MM-DD", meaning: "Hari bursa saat BEI buka dan keenam saham tercatat aktif diperdagangkan." },
          { name: "ticker", type: "string", unit: "ticker.JK", meaning: "Kode emiten blue-chip IDX (BBCA, BBRI, BMRI, TLKM, ASII, ICBP)." },
          { name: "adj_close", type: "float", unit: "IDR", meaning: "Harga penutupan yang sudah memperhitungkan dividen dan stock split — mencerminkan nilai asli investor." },
          { name: "log_return", type: "float", unit: "harian, tanpa satuan", meaning: "Perubahan persentase majemuk harian ln(P_t / P_t-1)." },
          { name: "ann_return_pct", type: "float", unit: "% / tahun", meaning: "Laju rata-rata imbal hasil setahun (skala 252 hari bursa)." },
          { name: "ann_vol_pct", type: "float", unit: "% / tahun", meaning: "Seberapa liar harga saham atau portofolio berayun dalam setahun — makin tinggi makin berguncang." },
          { name: "weight_pct", type: "float", unit: "% dari modal", meaning: "Porsi dari Rp 100 Jt yang ditempatkan di tiap saham (tidak pernah negatif, jumlah selalu 100%)." },
          { name: "drawdown_pct", type: "float", unit: "%", meaning: "Seberapa dalam posisi portofolio turun dari nilai puncak tertingginya sebelumnya." }
        ]
      },
      chart_guides: {
        efficient_frontier: {
          title: "Efficient Frontier",
          caption: "Imbal hasil terbaik yang bisa dicapai pada setiap tingkat risiko untuk kombinasi long-only 6 saham IDX.",
          how_to_read:
            "Makin ke kiri berarti risiko makin tenang (volatilitas rendah); makin ke atas berarti return tahunan makin tinggi. Campuran terdiversifikasi menempel di kurva terluar.",
          takeaway:
            "Min-Variance berdiri di ujung paling kiri berisiko terendah (vol 23,37%), sedangkan Max-Sharpe di ujung kanan atas pada satu saham (ASII.JK 100%)."
        },
        portfolio_weights: {
          title: "Bobot Portofolio",
          caption: "Pembagian porsi modal ke enam saham untuk ketiga strategi.",
          how_to_read:
            "Beberapa batang berukuran sedang berarti risiko benar-benar disebar; satu batang penuh menandakan taruhan tunggal pada satu emiten.",
          takeaway:
            "Min-Variance membagi modal ke keenam saham (terbesar ICBP.JK 38,4%), sedangkan Max-Sharpe tanpa batas bertumpu penuh pada ASII.JK."
        },
        ewma_volatility: {
          title: "Pemantau Volatilitas EWMA",
          caption: "Volatilitas tahunan RiskMetrics yang cepat bereaksi (lambda = 0,94) selama 3 tahun.",
          how_to_read:
            "Karena hari bursa terbaru diberi bobot lebih berat, lonjakan garis langsung memperingatkan bahwa risiko pasar sedang naik di atas kondisi tenang.",
          takeaway:
            "EWMA terbaru berada di 33,86% (Min-Var) dan 44,67% (Max-Sharpe) — keduanya jauh di atas baseline 23,37%, memberi sinyal berjaga defensif."
        },
        drawdown_curve: {
          title: "Drawdown (Underwater)",
          caption: "Penurunan persentase dari puncak tertinggi berjalan masing-masing strategi sepanjang 3 tahun.",
          how_to_read:
            "0% berarti rekor tertinggi baru; lembah yang dalam menunjukkan kerugian puncak-ke-lembah yang benar-benar dirasakan investor di layar.",
          takeaway:
            "Ketiga strategi pernah mengalami penurunan terdalam 36%–40% saat pasar tertekan, menegaskan pentingnya batas CVaR dan pemicu kas."
        }
      },
      equation_guides: [
        {
          name: "Log Return, Drift & Kovarians",
          intuition:
            "Mengubah deretan harga saham menjadi kecepatan rata-rata tahunan (drift) dan peta pasangan (kovarians) yang menyingkap saham blue-chip mana saja yang kompak jatuh di hari buruk yang sama."
        },
        {
          name: "Optimasi Min-Variance & Max-Sharpe",
          intuition:
            "Seperti memilih jalur berkendara di jalan bergelombang: Min-Variance memilih jalur paling mulus dengan guncangan terkecil, sedangkan Max-Sharpe mengejar imbal hasil tertinggi per guncangan di atas deposito BI-Rate 6,0% — tanpa short selling."
        },
        {
          name: "Monte Carlo VaR & CVaR",
          intuition:
            "Bayangkan menjalankan 10.000 prakiraan badai untuk bulan depan: VaR 95% adalah batas banjir yang hanya terlewati di 5% bulan terburuk (Rp 10,52 Jt), sedangkan CVaR 95% adalah rata-rata kedalaman banjir saat badai itu benar-benar datang (Rp 13,00 Jt)."
        },
        {
          name: "Volatilitas EWMA & Drawdown",
          intuition:
            "EWMA bekerja seperti barometer badai yang langsung bergerak saat kemarin pasar bergejolak, bukan melarutkannya dengan bulan tenang dua tahun lalu; Drawdown mencatat jarak jatuh persis dari rekor tertinggi portofolio."
        }
      ],
      sql_guides: [
        {
          title: "Penyaring Return Bergulir",
          purpose: "Memakai LAG dan FIRST_VALUE untuk membandingkan harga terakhir tiap emiten terhadap 21 hari bursa lalu dan awal periode."
        },
        {
          title: "Audit Puncak & Max Drawdown",
          purpose: "Melacak puncak historis berjalan tiap saham dan melaporkan penurunan terdalam dari puncak tersebut."
        },
        {
          title: "Rezim Tren Moving Average",
          purpose: "Membandingkan rata-rata bergerak 20 hari dan 60 hari untuk menandai apakah emiten sedang naik atau defensif."
        }
      ],
      glossary: [
        { term: "Efficient Frontier", definition: "Kurva kumpulan portofolio terbaik yang memberi imbal hasil tertinggi untuk setiap tingkat volatilitas yang dipilih." },
        { term: "Sharpe Ratio", definition: "Kelebihan imbal hasil di atas acuan aman BI-Rate 6,0% dibagi volatilitas — imbalan yang didapat per satu satuan risiko." },
        { term: "VaR / CVaR", definition: "Value-at-Risk (VaR) adalah batas kerugian yang jarang terlampaui dalam 1 bulan; Conditional VaR (CVaR) adalah rata-rata kerugian ketika batas ekstrem itu benar-benar tertembus." },
        { term: "Volatilitas EWMA", definition: "Pengukur risiko cepat tanggap (lambda = 0,94) yang memberi bobot lebih besar pada gejolak harga beberapa hari terakhir." },
        { term: "Drawdown", definition: "Persentase penurunan nilai portofolio dari titik tertinggi sebelumnya — kerugian nyata yang terlihat di laporan." }
      ],
      limitations: [
        {
          title: "Asumsi distribusi normal & korelasi stabil",
          detail: "Monte Carlo Cholesky mengasumsikan pergerakan normal multivariat dengan korelasi konstan, sehingga bisa meremehkan lonjakan korelasi saat krisis ekstrem."
        },
        {
          title: "Sensitivitas terhadap jendela 3 tahun",
          detail: "Karena 5 dari 6 saham bernilai negatif pada 2023–2026 sementara ASII.JK +9,91%, Max-Sharpe tanpa batas sangat sensitif terhadap rentang sampel."
        },
        {
          title: "Belum memasukkan biaya transaksi & batas emiten",
          detail: "Optimasi dasar long-only belum menghitung komisi broker, pajak, spread jual-beli, serta aturan batas bobot per emiten."
        },
        {
          title: "Analisis edukatif — bukan nasihat investasi",
          detail: "Penerapan produksi perlu menambah plafon per saham, estimasi kovarians shrinkage, uji ekor gemuk Student-t, dan backtest berjalan. Studi ini murni edukatif."
        }
      ]
    }
  };
})(typeof window !== "undefined" ? window : globalThis);
