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

## 2026-11-28 — Task 1 Review Ruling: Unmodified CV PDF vs. Web Privacy Boundary

- **On 2026-11-28, Task 1 Q7 CV PDF preservation ruling:** Following Task 1 completion (`953d014`) and the user's explicit Q7 directive ("nomor tetap ada di CV"), `assets/cv-fatkhul-barri.pdf` was ruled to remain byte-identical to `../folder 1/assets/cv-fatkhul-barri.pdf` so recruiters downloading the CV receive the unmodified document, while zero personal mobile/WhatsApp phone numbers remain strictly enforced across all HTML, JS, CSS, JSON, and Markdown files under `portfolio-da/`.

## 2026-11-28 — Task 2 TDD Skill Creation (`math-da-case-study`) & RED Baseline Evidence

- **On 2026-11-28, Task 2 RED baseline probes (`199cfb26`, `6dbc2abd`):** Prior to authoring `math-da-case-study`, two fresh subagent probes were run without the skill under time-pressure and skip-check conditions. Both baselines refused to fabricate metrics, but exposed 5 concrete gaps:
  1. **Uninstalled library assumptions (`6dbc2abd`):** Emitted `pandas`, `scikit-learn`, and `statsmodels` imports without verifying runtime availability (the local Python environment provides `sqlite3`, `numpy`, `scipy`, and `pytest`).
  2. **Stopping at statistical tests without decision economics (`6dbc2abd`):** Stopped A/B analysis at Z-test/Welch t-test (`1.96` multiplier) without Power/MDE, CUPED variance reduction, or Bayesian Expected Loss, and stopped credit scoring at `Base=600, PDO=20` scaling without Expected Profit cutoff optimization ($\arg\max_\tau E[\text{Profit}(\tau)]$).
  3. **Silent `NaN` / edge-case exposure (`6dbc2abd`):** Used `NaN`-prone `cut`/binning without an unseen/out-of-range fallback bucket, `math.isfinite`, or `json.dumps(..., allow_nan=False)`.
  4. **Contract shape mismatch (`199cfb26`):** Emitted `math_formulation` as a `dict` instead of `list[str]`, `sql_snippets` as bare strings instead of `[{title, sql}]`, and empty `charts: []` lists instead of finite chart series.
  5. **Missing portability & privacy guardrails:** Omitted dual-mode `window.PORTFOLIO_DATA` bundle rules and explicit phone/PII scrubbing.
- **On 2026-11-28, `math-da-case-study` skill authoring decision:** Created `.agents/skills/math-da-case-study/SKILL.md` at workspace root (`472` whitespace-delimited words, strictly `< 500` words) with a trigger-only SDO `description`, a 6-part Required Case Study Contract, a Rationalization Table & Red Flags targeting all 5 RED gaps, a 13-line runnable `sqlite3`+Python pre-split WoE check pattern (`allow_nan=False`), and a 4-domain Quick Reference table.
- **On 2026-11-28, Task 2 GREEN verification (`1e2c71e7`):** A fresh `flash` subagent loaded only `.agents/skills/math-da-case-study/SKILL.md` under the same 3-pressure scenario and passed all gates: probed `sqlite3`/`numpy`/`scipy` before coding (rejected uninstalled `pandas`/`sklearn`), enforced pre-split WoE + Laplace `+0.5` + `"missing": 0.0` fallback, computed CUPED (`17.1%` variance reduction), SRM, Power/MDE, Bayesian Expected Loss, and Expected Profit cutoff (`tau*=0.20`), enforced `allow_nan=False`, and emitted the exact 6-part contract shape (`math_formulation` list, `sql_snippets` `[{title, sql}]`, `charts` dict, `window.PORTFOLIO_DATA` JS bundle). Note: `1e2c71e7` placed the human-readable label in `data_source_mode` as well as `data_provenance` (`SKILL.md:18`), which downstream Tasks 3–6 pin explicitly as enum `"synthetic_calibrated"` / `"live_yahoo_idx"` / `"cached_idx_snapshot"`.
