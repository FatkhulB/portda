# Implementation Plan: Quantitative & Mathematical Data Analyst Portfolio (`portfolio-da`)

**Date:** 2026-11-28  
**Spec:** `docs/specs/2026-11-28-math-data-analyst-portfolio-spec.md`  
**Standards:** `CODING_STANDARDS.md`  
**Execution Model:** Subagent-Driven Development (9 sequential tasks with strict TDD & verification gates)

---

## Global Invariants Across All 9 Tasks
1. **Read-Only Isolation:** Never modify any file in `../folder 1/`.
2. **Strict Privacy:** Never include personal phone/WhatsApp digits or `+62` phone prefixes in any HTML, JS, CSS, JSON, or Markdown file under `portfolio-da/`. Public channels ONLY: Email (`fatkhulbarri15@gmail.com`), LinkedIn, GitHub, Kaggle, and `assets/cv-fatkhul-barri.pdf`.
3. **Zero Hardcoded UI Metrics:** All numbers, tables, and chart series originate from executed Python/SQL pipelines bundled into `data/portfolio_data.json` and `data/portfolio_data.js` (`allow_nan=False`).
4. **Data Provenance Transparency:** Label every case study with `"Real IDX Market Data (Yahoo Finance)"` / `"Cached IDX Historical Snapshot"` or `"Statistically Calibrated Synthetic Benchmark"`.
5. **Dual-Mode Portability:** Emit both `data/portfolio_data.json` and `data/portfolio_data.js` (`window.PORTFOLIO_DATA = ...;`), and vendor Chart.js at `js/vendor/chart.umd.min.js`.
6. **Zero Data Leakage (Case 3):** Stratified 75/25 split executes strictly prior to WoE binning, IV selection, and Logistic Regression fitting.
7. **Historical Wiki Discipline:** Date every claim in `docs/wiki/*.md` (`On 2026-11-28, ...`) and mark superseded records rather than deleting history.

---

## 9-Task Execution Plan

### Task 1: Chief-of-Staff Foundation, Git Init, Asset Staging, Wiki, Spec, & Strict Schema Validator
- **Scope:** Initialize `.gitignore`, `pytest.ini`, `CODING_STANDARDS.md`, Specification (`docs/specs/2026-11-28-math-data-analyst-portfolio-spec.md`), Master Plan (`docs/superpowers/plans/2026-11-28-math-data-analyst-portfolio.md`), 5 dated Wiki files (`docs/wiki/*.md`), read-only asset staging into `assets/`, and TDD implementation of `pipelines/common/schema.py` (`validate_case_payload`, `write_strict_json`, `REQUIRED_CASE_KEYS`, `FORBIDDEN_PHONE_REGEX`).
- **Verification Gate:** Strict TDD RED -> GREEN on `tests/test_schema.py` (`4 passed`), byte-identical SHA256 asset copy check, privacy scan, clean `git status`.

### Task 2: TDD Skill Creation (`math-da-case-study`)
- **Scope:** Follow TDD for skill authoring: run baseline RED probe without the skill, author `.agents/skills/math-da-case-study/SKILL.md` encoding schema, provenance, zero-leakage, finite-float, and privacy rules, verify GREEN compliance with subagent probe, and log dated Wiki entry in `portfolio-da/docs/wiki/`.
- **Verification Gate:** Subagent baseline vs. post-skill compliance proof and updated dated Wiki records.

### Task 3: Case Study 1 — E-Commerce Cohort Retention & Kaplan-Meier Survival LTV
- **Scope:** Build `build_ecommerce_db` (SQLite synthetic benchmark dataset) and `run_case1` executing SQL CTE + Window Function cohort queries, retention matrix computation, non-parametric Kaplan-Meier survival curve $S(t)$, and discounted LTV estimation. Emit validated payload via `write_strict_json`.
- **Verification Gate:** Pytest TDD checking SQLite record counts, SQL query outputs, Kaplan-Meier survival monotonicity ($0 \le S(t_{k+1}) \le S(t_k) \le 1$), and `validate_case_payload`.

### Task 4: Case Study 2 — Product Experimentation (A/B Testing, SRM, CUPED & Bayesian Beta-Binomial)
- **Scope:** Build `generate_experiment_csv` and `run_case2` executing Sample Ratio Mismatch ($\chi^2$) guardrail, two-proportion/Welch Z-test, CUPED covariate variance reduction ($>15\%$ variance reduction), and Bayesian Beta-Binomial posterior $P(\text{B} > \text{A})$.
- **Verification Gate:** Pytest TDD verifying SRM detection/pass logic, CUPED variance reduction $>15\%$, Bayesian posterior bounds in $[0, 1]$, and strict schema pass.

### Task 5: Case Study 3 — Consumer Credit Risk (Zero-Leakage WoE/IV Scorecard & Profit Cutoff Optimization)
- **Scope:** Build `generate_credit_csv` and `run_case3` performing stratified 75/25 train/test split **before** WoE binning, Information Value calculation, and Logistic Regression PD fitting. Evaluate ROC-AUC, Gini, KS statistic, and profit-maximizing approval cutoff on the untouched holdout split.
- **Verification Gate:** Pytest TDD proving zero data leakage (binning/IV/model parameters depend strictly on train split), valid holdout ROC-AUC/KS bounds, finite profit curve, and strict schema pass.

### Task 6: Case Study 4 — Indonesian Equity Portfolio (IDX Markowitz Efficient Frontier & Monte Carlo VaR)
- **Scope:** Build `run_case4` fetching 6 real IDX tickers via Yahoo Finance with a committed Cached Historical Snapshot CSV fallback for deterministic offline testing. Compute annualized returns/covariance, Markowitz Mean-Variance Efficient Frontier (GMV + Max Sharpe), and Monte Carlo 95%/99% VaR & CVaR.
- **Verification Gate:** Pytest TDD verifying both live/online path (or recorded fetch) and offline cached snapshot fallback, portfolio weight sum $\sum w_i = 1$ ($w_i \ge 0$), VaR/CVaR ordering ($\text{CVaR} \ge \text{VaR}$ for losses), and strict schema pass.

### Task 7: Master Runner & Unified Bundle (`pipelines/run_all.py`)
- **Scope:** Implement `pipelines/run_all.py` orchestrating Cases 1–4 with canonical `data/` defaults (preserving explicit path arguments for isolated unit tests), validating every case payload, embedding verified profile/experience/education/10-certificate metadata (zero phone numbers), and emitting both `data/portfolio_data.json` and `data/portfolio_data.js` (`window.PORTFOLIO_DATA = ...;`).
- **Verification Gate:** End-to-end pipeline execution + pytest integration tests verifying dual bundle sync, 10 certificates, 4 case studies, `allow_nan=False`, and zero phone pattern leaks.

### Task 8: Editorial Quantitative Frontend (`index.html`, `case-study.html`, CSS & JS)
- **Scope:** Vendor `js/vendor/chart.umd.min.js`, implement Editorial Quantitative Clean CSS with Light/Dark tokens and `tabular-nums`, build `index.html` (executive overview, KPI strip, 4 case cards, experience, education/skills, filterable 10-cert showcase, approved contact links) and `case-study.html` (`js/charts.js`, `js/case-viewer.js`), supporting dual-mode `http://` + `file://` data loading with zero hardcoded metrics.
- **Verification Gate:** Static structural audit confirming zero hardcoded analytical numbers, vendored Chart.js presence, `tabular-nums` rules, and zero phone strings.

### Task 9: Smoke Tests, Browser Visual QA, Final Review & Chief-of-Staff Retro
- **Scope:** Implement `tests/test_web_smoke.mjs`, run automated DOM/JS/dual-mode smoke tests, perform live browser visual QA across desktop/mobile and Light/Dark modes, execute whole-branch privacy & invariant verification, and write dated Chief-of-Staff retrospective in `docs/wiki/`.
- **Verification Gate:** All pytest suites + `test_web_smoke.mjs` + live browser checks pass cleanly with zero console errors and zero broken assets.
