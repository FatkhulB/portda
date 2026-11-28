# Architectural & `/grill-me` Decisions Log

> **Wiki Index:** [index.md](index.md) · **Related:** [architecture.md](architecture.md) · [coding-standards.md](coding-standards.md)

## 2026-11-28 — Locked `/grill-me` Design Decisions (Task 1 Foundation)

1. **On 2026-11-28, isolated workspace decision:** All new quantitative portfolio code and staged assets were scoped exclusively to `portfolio-da/`, leaving `../folder 1/` strictly read-only.
2. **On 2026-11-28, strict privacy boundary decision:** Legacy personal mobile/WhatsApp phone numbers and residential street addresses were banned across all HTML, JS, CSS, JSON, and Markdown deliverables inside `portfolio-da/`. Public channels were restricted to Email (`fatkhulbarri15@gmail.com`), LinkedIn, GitHub, Kaggle, and `assets/cv-fatkhul-barri.pdf`.
3. **On 2026-11-28, visual aesthetic decision:** The portfolio design was locked to **Editorial Quantitative Clean** (`index.html` + `case-study.html`), featuring Light/Dark CSS tokens, `font-variant-numeric: tabular-nums`, structured KPI readouts, mathematical equations, SQL transparency, and interactive `Chart.js` plots.
4. **On 2026-11-28, analytical depth decision:** The portfolio scope was locked to 4 mathematical and business case studies rather than generic toy projects:
   - Case 1: E-Commerce Cohort Retention & Kaplan-Meier Survival LTV
   - Case 2: Product Experimentation (A/B Testing, SRM, CUPED & Bayesian Beta-Binomial)
   - Case 3: Consumer Credit Risk (Zero-Leakage WoE/IV Scorecard & Profit Cutoff Optimization)
   - Case 4: Indonesian Equities (IDX 6-Ticker Markowitz Efficient Frontier & Monte Carlo VaR/CVaR)
5. **On 2026-11-28, zero-hardcoded-metrics decision:** Every KPI value, delta, table row, and chart dataset in the frontend was mandated to originate from executed Python/SQL pipelines validated by `pipelines/common/schema.py`.
6. **On 2026-11-28, data provenance transparency decision:** Every case study payload and UI view was required to expose explicit `data_provenance` and `data_source_mode` labels distinguishing `"Real IDX Market Data (Yahoo Finance)"` / `"Cached IDX Historical Snapshot"` from `"Statistically Calibrated Synthetic Benchmark"`.
7. **On 2026-11-28, dual-mode static portability decision:** `pipelines/run_all.py` was specified to emit both `data/portfolio_data.json` (HTTP `fetch`) and `data/portfolio_data.js` (`window.PORTFOLIO_DATA = ...;` for `file://`), paired with locally vendored `js/vendor/chart.umd.min.js`.
8. **On 2026-11-28, governance & QA decision:** Strict pytest TDD, a reusable `.agents/skills/math-da-case-study/SKILL.md` workflow, dated `/chief-of-staff` Wiki records, Node smoke tests (`tests/test_web_smoke.mjs`), and live browser QA were adopted as mandatory merge gates.

## 2026-11-28 — Pre-Flight Coordination Rulings

- **On 2026-11-28, base git commit ruling:** An initial empty commit `ef6c3c3` (`chore: initialize portfolio-da repository`) was created before Task 1 so `BASE..HEAD` diffs operate cleanly across all tasks.
- **On 2026-11-28, canonical paths vs. isolated test paths ruling:** Downstream pipeline modules (`build_ecommerce_db`, `run_case1`, `generate_experiment_csv`, `run_case2`, `generate_credit_csv`, `run_case3`, `run_case4`) were specified to use canonical `data/` defaults when invoked by `pipelines/run_all.py` while accepting explicit path arguments so `pytest` runs (`tmp_path`) never pollute committed `data/` outputs.
- **On 2026-11-28, frontend/backend key pinning ruling:** Exact `charts` and `tables` JSON keys were specified to be pinned across Case 1–4 task briefs and mirrored identically by Task 8 (`js/charts.js` and `js/case-viewer.js`).
