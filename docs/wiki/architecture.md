# System Architecture Overview

> **Wiki Index:** [index.md](index.md) · **Related:** [decisions.md](decisions.md) · [coding-standards.md](coding-standards.md)

## Implemented Foundation (As of 2026-11-28, Task 1)
- **On 2026-11-28**, strict schema validation was implemented in `pipelines/common/schema.py` (`validate_case_payload`, `write_strict_json`, `REQUIRED_CASE_KEYS`, `FORBIDDEN_PHONE_REGEX`), enforcing:
  - Presence of all 20 required top-level case payload keys.
  - Non-empty list validation for `math_methods`, `tools`, `methodology_steps`, `kpis`, and `business_recommendations`, dict validation for `charts` (`len > 0`) and `tables`, and KPI dict keys `("label", "value", "delta", "detail")`.
  - Recursive finite-number checks (`math.isfinite`) across nested dicts/lists paired with `json.dumps(..., allow_nan=False)`.
  - Privacy regex enforcement rejecting personal Indonesian mobile patterns prior to disk writes.
- **On 2026-11-28**, `tests/test_schema.py` (4 tests) and `pytest.ini` (`pythonpath = .`, `testpaths = tests`) were established and passed via TDD (`4 passed`).
- **On 2026-11-28**, 13 static media/document assets (`foto.jpg`, `favicon.png`, `cv-fatkhul-barri.pdf`, and 10 certificates under `assets/certs/`) were staged byte-identically from `../folder 1/assets/`.

## Planned Pipeline & Frontend Architecture (Scoped 2026-11-28 for Tasks 3–9)
- **On 2026-11-28, Case 1 pipeline was planned (Task 3):** `build_ecommerce_db` + `run_case1` generating a SQLite benchmark store, executing SQL CTE + window queries, and computing Kaplan-Meier survival curves and LTV.
- **On 2026-11-28, Case 2 pipeline was planned (Task 4):** `generate_experiment_csv` + `run_case2` executing SRM $\chi^2$ checks, Z-tests, CUPED covariate variance reduction ($>15\%$), and Bayesian Beta-Binomial inference.
- **On 2026-11-28, Case 3 pipeline was planned (Task 5):** `generate_credit_csv` + `run_case3` performing zero-leakage 75/25 stratified split prior to WoE/IV binning and Logistic Regression PD modeling, reporting holdout ROC-AUC, KS, and profit cutoff optimization.
- **On 2026-11-28, Case 4 pipeline was planned (Task 6):** `run_case4` fetching 6 real IDX tickers from Yahoo Finance with a committed CSV snapshot fallback, tracing the Markowitz Mean-Variance Efficient Frontier and Monte Carlo VaR/CVaR.
- **On 2026-11-28, unified bundle emitter was planned (Task 7):** `pipelines/run_all.py` aggregating all 4 validated payloads plus verified profile/experience/10-certificate metadata into both `data/portfolio_data.json` and `data/portfolio_data.js` (`window.PORTFOLIO_DATA = ...;`).
- **On 2026-11-28, static frontend architecture was planned (Tasks 8–9):** Editorial Quantitative Clean pages (`index.html`, `case-study.html`), `js/vendor/chart.umd.min.js`, `js/charts.js`, and `js/case-viewer.js` hydrating dynamically under both `http://` and `file://`, verified by `tests/test_web_smoke.mjs` and live browser QA.
