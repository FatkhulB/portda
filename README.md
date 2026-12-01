# Quantitative Data Analyst Portfolio — Fatkhul Barri

An end-to-end, reproducible quantitative Data Analyst portfolio built by **Fatkhul Barri** (Mathematics Student, Institut Teknologi Sepuluh Nopember — ITS). Styled in a calm **Editorial White & Cobalt Blue** light theme aligned with `barri.my.id` plus a matte obsidian dark mode (`#0E1117`), featuring locally vendored `Source Serif 4`, `IBM Plex Sans`, and `IBM Plex Mono` fonts, full offline **English / Bahasa Indonesia (`EN | ID`)** translation (`?lang=id`), **grounded business storytelling with data-driven visual infographics (`js/infographic.js`)**, and a zero-CDN **Interactive BI Dashboard Studio** (`js/dashboard.js`) with live cross-filtering, click-to-filter visuals, per-panel reading guides, threshold annotations, CSV export, shareable filter URLs, and focus mode across all 4 case studies. Every KPI, filterable fact cell, table, mathematical equation, SQL snippet, infographic metric, and `Chart.js` visualization is emitted programmatically from deterministic Python + SQLite analytical pipelines rather than hardcoded into the frontend.

---

## Architecture & Directory Layout

```text
portfolio-da/
├── index.html                  # Editorial overview, business hooks, dashboard tags, skill matrix & 10 credentials
├── case-study.html             # Grounded storytelling viewer (?id=<slug>), Infographic, BI Studio & collapsible appendix
├── css/
│   ├── tokens.css              # Light/dark editorial design tokens & tabular-numeral stacks
│   └── styles.css              # Responsive grid, Infographic, BI Studio shell, treemap/funnel/matrix & appendix styling
├── js/
│   ├── vendor/chart.umd.min.js # Locally vendored Chart.js v4.4.7 UMD (zero runtime CDN dependency)
│   ├── data-loader.js          # Dual-mode loader (PORTFOLIO_DATA / JSON fetch), SVG icon registry & TeX math renderer
│   ├── i18n.js                 # Offline EN/ID language engine, locale IDR formatters & profile/workflow copy
│   ├── i18n-cases-a.js         # Bilingual storytelling, zero-digit infographic copy & panel guides for Cases 1–2
│   ├── i18n-cases-b.js         # Bilingual storytelling, zero-digit infographic copy & panel guides for Cases 3–4
│   ├── charts.js               # Theme-aware Chart.js registry, BI helpers & thresholdLines annotation plugin
│   ├── dashboard.js            # Interactive BI Studio (3 tabs, cross-filters, click-to-filter, CSV/URL/focus, 6 panels)
│   ├── infographic.js          # Data-driven Visual Infographic Summary (hero, flow, waffle, compare, SVG concepts)
│   ├── app.js                  # Main portfolio renderer, business hooks, domain filter, comparison matrix & lightbox
│   └── case-viewer.js          # Case viewer (jump bar, infographic, story, data prep, BI mount, findings, appendix)
├── pipelines/
│   ├── common/schema.py        # Strict JSON schema validator (incl. dashboard), finite-float guard & phone regex
│   ├── case1_ecommerce_cohort/ # SQLite CTE/window diagnostics, Kaplan-Meier survival, RFM & BI cross-filter cube
│   ├── case2_ab_bayesian/      # SRM audit, Z-test, CUPED, Bayesian Beta-Binomial & device × spend-tier BI cube
│   ├── case3_credit_risk/      # Stratified 75/25 zero-leakage WoE/IV, BFGS logistic, cutoff & holdout BI cells
│   ├── case4_idx_markowitz/    # Real IDX Yahoo Finance fetch/snapshot, Markowitz SLSQP, VaR/CVaR & yearly/NAV BI data
│   └── run_all.py              # Master runner emitting data/portfolio_data.json + data/portfolio_data.js
├── data/                       # Generated SQLite DB, CSV datasets, IDX snapshot & unified JSON/JS bundles
├── workflows/
│   └── add-bi-case-study.md    # Reusable /loop-me workflow specification for adding Case 05+
├── docs/wiki/                  # Dated Chief-of-Staff historical wiki (index, decisions, architecture, standards)
├── assets/
│   ├── fonts/                  # Self-hosted Source Serif 4, IBM Plex Sans & IBM Plex Mono WOFF2 fonts
│   └── ...                     # Portrait, favicon, PDF CV & 10 verified credential thumbnails
└── tests/                      # Pytest analytical/schema/reconciliation invariants + Node ESM web smoke suite
```

---

## Case Studies & Data Provenance Transparency

| # | Slug | Analytical Focus | Data Provenance |
|---|---|---|---|
| `01` | `ecommerce-cohort-survival` | SQLite CTE/Window cohorts, NTILE(4) RFM, Kaplan-Meier survival & Greenwood 95% CI | **Statistically Calibrated Synthetic Benchmark** |
| `02` | `ab-testing-bayesian-cuped` | Chi-Square SRM, Two-Proportion Z, Power/MDE, CUPED variance reduction & Bayesian Beta-Binomial | **Statistically Calibrated Synthetic Benchmark** |
| `03` | `fintech-credit-risk-cutoff` | Strict 75/25 pre-split Laplace WoE/IV, BFGS logistic PD, ROC/KS & underwriting cutoff optimization | **Statistically Calibrated Synthetic Benchmark** |
| `04` | `idx-markowitz-portfolio-risk` | 6 IDX blue chips (`BBCA.JK`, `BBRI.JK`, `BMRI.JK`, `TLKM.JK`, `ASII.JK`, `ICBP.JK`), Markowitz SLSQP, 10k-path Cholesky VaR/CVaR & EWMA | **Real IDX Market Data (Yahoo Finance)** *(with deterministic offline CSV snapshot fallback)* |

Simulated datasets are labeled explicitly in both the UI provenance badges and JSON payloads (`data_provenance`, `data_source_mode`). Each case page combines a data-driven **Visual Infographic Summary** (`#sec-infographic`) with grounded business storytelling (Overview, Background & Problem Questions, Dataset & Prep, 3-Tab Interactive BI Dashboard Studio with click-to-filter visuals, per-panel reading guides, threshold annotations, CSV export, shareable filter URLs & focus mode, Key Findings, Action Plan & Limitations, and a collapsible Technical Appendix housing math formulas, glossary, and SQL queries).

---

## Reproducing Pipelines & Running Verification

Run all commands from inside `portfolio-da/`:

```bash
# 1. Regenerate all analytical outputs, SQLite DBs, JSON payloads & unified JS/JSON bundles
python pipelines/run_all.py

# Optional offline deterministic run (uses data/idx_prices_snapshot.csv for Case 4):
python pipelines/run_all.py --offline

# 2. Run analytical, zero-leakage, schema, and privacy tests
python -m pytest -v

# 3. Verify JavaScript syntax across all frontend scripts
node --check js/data-loader.js js/i18n.js js/i18n-cases-a.js js/i18n-cases-b.js js/charts.js js/dashboard.js js/infographic.js js/app.js js/case-viewer.js data/portfolio_data.js

# 4. Run Node frontend smoke tests (verifies Infographic, BI Studio, panel guides, dual-mode loading & privacy checks)
node tests/test_web_smoke.mjs
```

### Adding a New BI Case Study (Case 05+)
Follow the end-to-end reusable `/loop-me` workflow in [workflows/add-bi-case-study.md](workflows/add-bi-case-study.md), which specifies the Python cross-filter `dashboard` contract, `/writing-shape` + `/teach` bilingual storytelling & zero-digit `infographic_copy` checklist, per-panel reading guides, `js/infographic.js` + `js/dashboard.js` wiring, automated verification gates (`pytest`, `test_web_smoke.mjs`, live browser QA), and human review handoff brief.

### Dual-Mode Local Portability (`file://` + `http://`)
- Opening `index.html` directly via `file://` works offline without CORS errors because `data/portfolio_data.js` defines `window.PORTFOLIO_DATA` and `Chart.js v4.4.7` is vendored locally at `js/vendor/chart.umd.min.js`.
- Serving over HTTP (`python -m http.server 8000`) uses `window.PORTFOLIO_DATA` or falls back cleanly to `fetch("data/portfolio_data.json")`.

---

## Privacy Boundary

Public web pages (`index.html`, `case-study.html`), CSS, JavaScript, JSON/JS bundles, and documentation strictly expose public professional channels only (`fatkhulbarri15@gmail.com`, LinkedIn, GitHub, Kaggle, and `assets/cv-fatkhul-barri.pdf`), with automated regex checks guarding against phone number leaks.

---

## Deploying to GitHub Pages (`FatkhulB/portda`)

1. Ensure `python pipelines/run_all.py --offline`, `python -m pytest -v`, and `node tests/test_web_smoke.mjs` pass cleanly, then commit and push the `portfolio-da/` contents to `https://github.com/FatkhulB/portda` (`main` branch).
2. In GitHub repository settings (**Settings → Pages**), set **Source** to **Deploy from a branch**, select branch **`main`** and folder **`/ (root)`**, and click **Save** (`.nojekyll` is included at the repository root).
3. Once published, the site is served at `https://fatkhulb.github.io/portda/` and links back to the creative portfolio at `https://barri.my.id/`.
4. Enable **Enforce HTTPS** in GitHub Pages settings once provisioned.
