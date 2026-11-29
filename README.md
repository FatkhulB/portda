# Quantitative Data Analyst Portfolio — Fatkhul Barri

An end-to-end, reproducible quantitative Data Analyst portfolio built by **Fatkhul Barri** (Mathematics Student, Institut Teknologi Sepuluh Nopember — ITS). Styled in a calm **Editorial White & Cobalt Blue** light theme aligned with `barri.my.id` plus a matte obsidian dark mode (`#0E1117`), featuring locally vendored `Source Serif 4`, `IBM Plex Sans`, and `IBM Plex Mono` fonts, full offline **English / Bahasa Indonesia (`EN | ID`)** translation (`?lang=id`), and plain-language guided case studies. Every KPI, table, mathematical equation, SQL snippet, and interactive `Chart.js` visualization is emitted programmatically from deterministic Python + SQLite analytical pipelines rather than hardcoded into the frontend.

---

## Architecture & Directory Layout

```text
portfolio-da/
├── index.html                  # Editorial Quantitative overview, skill matrix, 10 credentials & live previews
├── case-study.html             # Interactive deep-dive viewer (?id=<slug>) with parameter explorers
├── css/
│   ├── tokens.css              # Light/dark editorial design tokens & tabular-numeral stacks
│   └── styles.css              # Responsive grid, heatmap, explorer, table & SQL viewer styling
├── js/
│   ├── vendor/chart.umd.min.js # Locally vendored Chart.js v4.4.7 UMD (zero runtime CDN dependency)
│   ├── data-loader.js          # Dual-mode loader (PORTFOLIO_DATA / JSON fetch), SVG icons & TeX math renderer
│   ├── i18n.js                 # Offline EN/ID language engine, locale IDR formatters & profile/workflow copy
│   ├── i18n-cases-a.js         # Bilingual guided content (TL;DR, glossary, chart guides, data dict) for Cases 1–2
│   ├── i18n-cases-b.js         # Bilingual guided content (TL;DR, glossary, chart guides, data dict) for Cases 3–4
│   ├── charts.js               # Theme-aware, bilingual, line-style accessible Chart.js registry
│   ├── app.js                  # Main portfolio renderer, domain filter, comparison matrix & cert lightbox
│   └── case-viewer.js          # Case-study deep-dive viewer (explorers, TL;DR, pipeline flow, SQL tabs)
├── pipelines/
│   ├── common/schema.py        # Strict JSON schema validator, finite-float guard & phone privacy regex
│   ├── case1_ecommerce_cohort/ # SQLite CTE/window diagnostics + Kaplan-Meier survival & RFM LTV
│   ├── case2_ab_bayesian/      # SRM audit, two-proportion Z-test, CUPED & Bayesian Beta-Binomial
│   ├── case3_credit_risk/      # Stratified 75/25 zero-leakage Laplace WoE/IV, BFGS logistic & profit cutoff
│   ├── case4_idx_markowitz/    # Real IDX Yahoo Finance fetch/snapshot, Markowitz SLSQP, 10k MC VaR/CVaR & EWMA
│   └── run_all.py              # Master runner emitting data/portfolio_data.json + data/portfolio_data.js
├── data/                       # Generated SQLite DB, CSV datasets, IDX snapshot & unified JSON/JS bundles
├── assets/
│   ├── fonts/                  # Self-hosted Source Serif 4, IBM Plex Sans & IBM Plex Mono WOFF2 fonts
│   └── ...                     # Portrait, favicon, PDF CV & 10 verified credential thumbnails
└── tests/                      # Pytest analytical/schema invariants + Node browser/DOM smoke suite
```

---

## Case Studies & Data Provenance Transparency

| # | Slug | Analytical Focus | Data Provenance |
|---|---|---|---|
| `01` | `ecommerce-cohort-survival` | SQLite CTE/Window cohorts, NTILE(4) RFM, Kaplan-Meier survival & Greenwood 95% CI | **Statistically Calibrated Synthetic Benchmark** |
| `02` | `ab-testing-bayesian-cuped` | Chi-Square SRM, Two-Proportion Z, Power/MDE, CUPED variance reduction & Bayesian Beta-Binomial | **Statistically Calibrated Synthetic Benchmark** |
| `03` | `fintech-credit-risk-cutoff` | Strict 75/25 pre-split Laplace WoE/IV, BFGS logistic PD, ROC/KS & underwriting cutoff optimization | **Statistically Calibrated Synthetic Benchmark** |
| `04` | `idx-markowitz-portfolio-risk` | 6 IDX blue chips (`BBCA.JK`, `BBRI.JK`, `BMRI.JK`, `TLKM.JK`, `ASII.JK`, `ICBP.JK`), Markowitz SLSQP, 10k-path Cholesky VaR/CVaR & EWMA | **Real IDX Market Data (Yahoo Finance)** *(with deterministic offline CSV snapshot fallback)* |

Simulated datasets are labeled explicitly in both the UI provenance badges and JSON payloads (`data_provenance`, `data_source_mode`).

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
node --check js/data-loader.js
node --check js/charts.js
node --check js/app.js
node --check js/case-viewer.js

# 4. Run Node frontend smoke tests (verifies DOM binding, dual-mode loading & privacy checks)
node tests/test_web_smoke.mjs
```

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
