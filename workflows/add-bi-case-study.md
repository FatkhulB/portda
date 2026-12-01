# Reusable `/loop-me` Workflow: Add an Interactive BI Case Study (Case 05+)

> **Workflow ID:** `add-bi-case-study`  
> **Scope:** `portfolio-da/` only (`../folder 1/` is strictly read-only)  
> **Prerequisites:** Read `CODING_STANDARDS.md`, `.agents/skills/math-da-case-study/SKILL.md`, and `docs/wiki/architecture.md` before starting.

This specification defines the complete, end-to-end loop for adding a new quantitative **Interactive BI Case Study** (e.g., Case `05`) to Fatkhul Barri's Data Analyst portfolio. Follow every stage in order so a future implementer agent can deliver a production-ready case study without asking clarifying questions.

---

## 0. Trigger & Pre-Flight Inputs

### When to Trigger
- Adding a new quantitative case study (`05`, `06`, ...) with an interactive multi-tab BI Dashboard Studio and 7-part bilingual storytelling.
- Upgrading an existing analytical notebook or SQL/Python script into a live static portfolio case study.

### Required Specification Inputs
Before writing code, lock these 6 facts (from the user prompt or a brief `/grill-me` pass):
1. **Identity:** `number` (e.g. `"05"`), `id` (e.g. `"case5"`), `slug` (kebab-case URL slug, e.g. `"supply-chain-inventory-eoq"`), and `domain` (e.g. `"Supply Chain & Operations"`).
2. **Data Provenance:** Exact `data_provenance` label and `data_source_mode` enum:
   - Live/cached external dataset -> `"live_<source>"` / `"cached_<source>_snapshot"` with committed lossless CSV snapshot (`repr(float(val))`).
   - Deterministic simulated benchmark -> `"synthetic_calibrated"` labeled `"Statistically Calibrated Synthetic Benchmark"`.
3. **Economic Decision Target:** Never stop at descriptive stats or bare p-values/AUC. Define the concrete economic decision output (e.g., optimal reorder threshold, profit-maximizing cutoff, expected loss ship rule, risk-adjusted allocation).
4. **3 BI Dashboard Views (`tabs`):**
   - Tab 1 (`overview`): Executive KPIs, primary trend/comparison chart, and core breakdown table.
   - Tab 2 (`<deep_view_a>`): Segmentation, drivers, or risk distribution view.
   - Tab 3 (`<deep_view_b>`): Unit economics, guardrails, policy simulation, or allocation view.
5. **3 Live Cross-Filters:** Exact filter controls (dropdowns, chip selectors, or range slider) backed by real pre-aggregated rows in `dashboard`.
6. **Analytical Benchmarks / Guardrails:** Explicit target lines or decision thresholds stored separately from observed dataset metrics.

### Mandatory Runtime Probe
Always probe the active Python and Node environment before importing third-party libraries:

```bash
python -c "import sqlite3, numpy, scipy, pytest; print('Python OK')"
node --version
```

> **Strict Rule:** Do **not** assume `pandas`, `scikit-learn`, or `statsmodels` are installed. Build pipelines using verified standard-library (`sqlite3`, `csv`, `json`, `math`, `statistics`) plus `numpy` and `scipy`.

---

## 1. Data & Cross-Filter Contract (`pipelines/` + `data/`)

### Directory & Module Pattern
Create `pipelines/case0X_<short_name>/` (following `case1_ecommerce_cohort/` through `case4_idx_markowitz/`):
- `generate_data.py` or `fetch_<source>.py` — deterministic data generator (fixed RNG seed) or real market/public API fetcher with committed offline CSV snapshot fallback.
- `queries.sql` *(recommended whenever relational aggregation applies)* — transparent CTE + window-function SQL executed directly via `sqlite3`.
- `analyze.py` — exposes a canonical `run_case0X(...)` function accepting explicit path arguments (defaulting to `data/`) so `pytest` can run in isolated `tmp_path` directories without mutating committed files.
- `tests/test_case0X_<short_name>.py` — TDD unit, mathematical invariant, zero-leakage (if predictive), and cross-filter reconciliation tests.

### Top-Level Payload Contract (`pipelines/common/schema.py`)
Every emitted case JSON MUST pass `validate_case_payload(payload)` and `write_strict_json(payload, path)`:
- All core `REQUIRED_CASE_KEYS` (`id`, `slug`, `number`, `title`, `subtitle`, `domain`, `math_methods`, `tools`, `data_provenance`, `data_source_mode`, `executive_summary`, `business_problem`, `methodology_steps`, `kpis`, `business_recommendations`, `math_formulation`, `sql_snippets`, `charts`, `tables`, `dashboard`, `generated_at`).
- `kpis`: non-empty list of `{ label, value, delta, detail }`.
- `math_formulation`: `list[str]` of exact LaTeX-style formulas rendered by `renderMathFormula()` (never a `dict`).
- `sql_snippets`: `list[{ title, sql }]` (never bare strings).
- `charts`: non-empty `dict`; `tables`: `dict`.
- **Zero `NaN` / `Inf`:** All floats recursively pass `math.isfinite` and serialize with `allow_nan=False`.
- **Zero Data Leakage (Predictive/ML Cases):** Execute stratified train/holdout split strictly **before** supervised binning, WoE/IV computation, scaling, or model fitting. Use `+0.5` Laplace smoothing and an explicit `"missing": 0.0` fallback bucket.
- **Zero PII / Phone Leaks:** Must pass `FORBIDDEN_PHONE_REGEX`.

### `dashboard` Cross-Filter Schema Contract
Every case payload MUST emit a compact, deterministic `"dashboard"` dictionary computed strictly from the raw SQLite/CSV dataset so the browser BI Studio can cross-filter live with **zero invented numbers**:

| Required Element | Design Standard | Reference Examples (Cases 01–04) |
|---|---|---|
| `total_records` | Dict of exact raw dataset counts shown in `.bi-dataset-foot` | C1 `{ customers, orders, line_items }` · C2 `{ sessions, users }` · C3 `{ total_apps, train_apps, holdout_apps }` · C4 `{ trading_days, tickers, mc_paths }` |
| Dimension Arrays | Explicit filter option lists matching fact-table keys verbatim | C1 `channels`, `quarters`, `categories` · C2 `devices`, `spend_tiers` (+ `spend_tier_bounds`) · C3 `past_due_groups`, `risk_bands` · C4 `years`, `capital_presets_idr` |
| Pre-Aggregated Fact / Cell Tables | Compact additive aggregations (counts, sums, weighted numerators/denominators) enabling exact ratio recomputation under any filter subset | C1 `fact_channel_quarter_cat`, `monthly_by_channel`, `rfm_by_channel`, `region_summary`, `funnel_by_channel` · C2 `fact_device_tier_variant` · C3 `holdout_cells` · C4 `yearly_strategy_metrics`, `yearly_ticker_metrics`, `monthly_nav_series`, `correlation_matrix` |
| Benchmarks / Guardrails / Economics | Explicitly named policy targets, guardrails, or unit-economic constants | C1 `benchmarks` · C2 `guardrails` · C3 `unit_economics` |

### Additive Ratio Rule & Bundle Budget
1. **Store additive numerators and denominators** in fact cells (`orders`, `conversions`, `n`, `defaults`, `sum_pd`, `net_revenue_idr`, `gross_revenue_idr`, `discount_idr`), never only pre-averaged percentages, so filtered KPIs compute exact weighted rates (`sum(conversions) / sum(n)`, `sum(defaults) / sum(loans)`).
2. **Reconciliation Invariant (Pytest Gate):** Write a pytest assertion proving that summing the unfiltered `dashboard` fact/cell rows reproduces the case's top-level KPIs and main summary tables within floating-point tolerance.
3. **Payload Size Budget:** Keep total `data/portfolio_data.json` compact (**target `< 380 KB`**, hard QA ceiling **`< 450 KB`**). Aggregate cells cleanly rather than dumping raw row-level CSVs into JSON.
4. **Unified Dual-Mode Bundle (`pipelines/run_all.py`):** Register `run_case0X` in `pipelines/run_all.py` so one command writes byte-parity `data/portfolio_data.json` (for `http://`) and `data/portfolio_data.js` (`window.PORTFOLIO_DATA = ...;` for `file://`).

---

## 2. Narrative Grounding Checklist (`/writing-shape` + `/teach`)

All user-facing copy lives in offline bilingual modules (`js/i18n.js`, `js/i18n-cases-a.js`, `js/i18n-cases-b.js`, or a new `js/i18n-cases-c.js` loaded before `js/case-viewer.js` and `js/app.js`). Every new case MUST provide complete, natural **both `en` and `id`** entries.

### `/writing-shape` Grounding Rules (Mandatory Review)
- [ ] **Zero ungrounded jargon:** Introduce every statistical, financial, or domain term in plain everyday English/Indonesian *before* any later sentence relies on it.
- [ ] **Human analyst voice:** Write directly to a business director or hiring manager. Ban corporate AI clichés (no "leverage synergies", "holistic paradigm", "cutting-edge insights", "unlock transformative value").
- [ ] **Exact numeric provenance:** Every figure cited in narrative text (`tldr`, `background_story`, `key_findings`, `action_plan`) MUST match `data/portfolio_data.json` verbatim.
- [ ] **Strict hygiene:** Zero `B.Sc.` / `Bachelor of Mathematics` strings; zero personal mobile/WhatsApp phone numbers or residential addresses.

### `/teach` Bilingual Case Content Schema (Required Keys in BOTH `en` and `id`)
Add the new `<slug>` object under both `en` and `id` with every key below:

1. **Landing Page Discovery (`index.html`):**
   - `card_hook`: 1-sentence plain-language business hook (zero jargon; states the real operational stakes).
   - `dashboard_badge`: Concise studio tag (e.g., EN `"3 Dashboard Views · 3 Live Filters"` / ID `"3 Tampilan Dashboard · 3 Filter Aktif"`).
2. **Overview & Visual Infographic Summary (`#sec-overview` + `#sec-infographic`):**
   - `title`, `subtitle`, `domain`, `provenance`, `tldr` (plain-language executive takeaway).
   - `infographic_copy`: `{ title, subtitle, hero: [{ label, meaning } x3], flow_title, flow_steps: [{ label, note } x4], waffle_title, waffle_caption, waffle_unit, waffle_groups: [{ label } xN], compare_title, compare_caption, compare_items: [{ label } xN], concepts: [{ term, analogy, one_liner } x3], takeaway }`.
     - **CRITICAL ZERO-DIGIT RULE:** No string anywhere inside `infographic_copy` may contain digits (`0-9`, enforced via regex `/\d/` in `tests/test_web_smoke.mjs`). Write numbers as words (`"seratus"`, `"enam"`, `"bulan keenam"`) or inject live pipeline figures through `{a}`, `{b}`, `{c}`, `{n}` placeholders hydrated in `js/infographic.js`.
3. **Background & Problem Questions (`#sec-background`):**
   - `background_story`: `{ situation, challenge, business_impact, objective }` — 4 concrete paragraphs explaining *who* owns the decision, *what* is breaking day-to-day, *why* it costs money/risk, and *what* this analysis resolves.
   - `problem_questions`: 3–4 items `[{ code: "Q1", question, why_it_matters }, ...]`.
4. **Dataset Overview & Data Prep (`#sec-data`):**
   - `pipeline_flow`: 4-node plain-language data pipeline schematic (`Raw Data -> Cleaning/SQL -> Model/Math -> Business Decision`).
   - `data_prep_steps`: 3–4 items `[{ title, detail }, ...]` detailing concrete cleaning, filtering, calendar alignment, or zero-leakage split steps.
   - `dataset_profile`: Dataset summary stats + column dictionary where every column meaning uses everyday analogies.
5. **Interactive BI Dashboard Copy (`#sec-dashboard`):**
   - `dashboard_copy`:
     - `subtitle`: 1-line subtitle inside `.bi-topbar`.
     - `tabs`: Exactly 3 objects `[{ id, label, desc }, ...]` matching the 3 views in `js/dashboard.js`.
     - `filter_labels`: Localized labels for all filter dropdowns/chips/sliders, `"all"` option, `"reset"` button, and any coded tier/band display labels.
     - `panel_guides`: Dictionary keyed by every chart canvas ID, table panel key, heatmap, treemap, funnel, gauge, and matrix key rendered by that case, each shaped `{ how_to_read: "1-2 sentences", look_for: "1-2 sentences" }` (Cases 1–4 require 13 + 10 + 9 + 12 = 44 keys per language).
6. **Key Findings (`#sec-findings`):**
   - `key_findings`: 3–4 items `[{ question_ref: "Q1", title, metric_badge, explanation, business_meaning }, ...]` mapping cleanly to `problem_questions` (what the numbers show -> why it happens -> what it means for the business).
7. **Action Plan & Limitations (`#sec-recommendations`):**
   - `action_plan`: 3–4 items `[{ priority, title, action, expected_impact, owner }, ...]` (`priority`: `"Priority 1"` / `"Prioritas 1"`, etc.).
   - `limitations`: Honest scope boundaries, synthetic/historical caveats, and next data requirements.
8. **Collapsible Technical Appendix (`#sec-technical` -> `<details id="tech-appendix">`):**
   - `equation_guides`: 1-sentence business intuition positioned *above* every mathematical formula.
   - `glossary`: Plain-language term definitions.
   - `sql_notes`: 1-line business purpose bar above each SQL query tab.

---

## 3. BI Dashboard & Frontend Wiring (`js/` + `css/` + HTML)

### Design & Visual Invariants
- **Theme Tokens:** Strictly reuse `css/tokens.css` — White (`#FFFFFF`) & Cobalt Blue (`#015FCC`) Light Mode + Matte Obsidian (`#0E1117`) & `#58A6FF` Dark Mode. Zero neon glow, zero external CDN URLs, zero emojis (use clean inline SVG icons).
- **Typography & Alignment:** Self-hosted `Source Serif 4`, `IBM Plex Sans`, and `IBM Plex Mono`; apply `font-variant-numeric: tabular-nums` to all KPIs, deltas, axes, and table numbers.
- **Page Layout (`case-study.html`):** Keep `#sec-overview` (with `#case-jump-dashboard-cta` and sticky `#case-jump-bar`), `#sec-infographic` (mounting `#case-infographic-mount` via `js/infographic.js` loaded strictly between `js/dashboard.js` and `js/case-viewer.js`), `#sec-background`, `#sec-data`, `#sec-dashboard` (`.container.container-wide` up to `1240px`, mounting `#bi-dashboard-mount`), `#sec-findings`, `#sec-recommendations`, and `#sec-technical` (`<details id="tech-appendix">` **WITHOUT** the `open` attribute so it stays collapsed by default). Respect `@media (prefers-reduced-motion: reduce)` across all animations.

### Wiring Checklist in `js/`
1. **`js/infographic.js` (`window.PortfolioInfographic`):**
   - Register the new case slug inside `PortfolioInfographic.render(mountEl, cs, loc, lang)` computing all numbers live from `cs.kpis`, `cs.tables`, `cs.charts`, and `cs.dashboard` (zero hardcoded numbers), interpolating `{a}`, `{b}`, `{c}`, `{n}` placeholders from `loc.infographic_copy`.
   - Render `.ig-hero-grid` (3 stats with verified SVG icons from `ICON_PATHS`), `.ig-flow` (4 proportional bars), `.ig-waffle-wrap` (10×10 or 5×4 `.is-20` waffle grid + exact numeric legend), `.ig-compare` bars (`.is-best` highlight), `.ig-concepts-grid` (3 cards with inline SVG mini-diagrams, zero emojis), and `.ig-takeaway` CTA linking to `#sec-dashboard`.
2. **`js/dashboard.js` (`window.PortfolioDashboard`):**
   - Add a dedicated case renderer keyed by the new `slug` inside `js/dashboard.js`.
   - Render inside the shared `.bi-studio` frame:
     - `.bi-topbar`: title, subtitle, live `#bi-active-scope` pill, `#bi-reset-btn`, and `.bi-toolbar` utilities (**Download CSV** with RFC-4180 escaping, **Copy view link** encoding `view` + `f_*` URL params with `.bi-toast` feedback + hydration on load, and **Focus mode** toggling `.bi-studio.is-focus` + `Escape` exit).
     - `.bi-sidebar`: 3 `.bi-nav-tab` buttons (`aria-selected`), 3 filter controls wired to live recomputation, and `.bi-dataset-foot` record count summary.
     - `.bi-main`:
       - `.bi-kpi-strip`: 4 `.bi-kpi-card` tiles with `.bi-kpi-head` icon + label, mono values with reduced-motion-safe count-up, directional delta badges (`.is-positive` / `.is-negative` / `.is-neutral`), real `.bi-kpi-spark` inline SVG sparklines where series exist, and target progress bars where meaningful.
       - `.bi-panels-grid`: 2–3 synchronized Chart.js canvases + conditional-formatted `.bi-table` (inline `.bi-databar-cell` bars + `.bi-status-pill` status badges) + specialized BI panels (`.bi-treemap`, `.bi-funnel`, `.bi-gauge-wrap`, `.bi-matrix` heatmap/cross-tab where relevant). Every panel MUST wire `guideKey` to render the collapsible `.bi-panel-guide-btn` ("How to read" / "Cara membaca") populated from `loc.dashboard_copy.panel_guides[guideKey]`, and primary interactive bars/slices/rows should support click-to-filter with `.bi-click-hint`.
       - `.bi-takeaways-row`: 2 live callout cards (`Insight` & `Kesimpulan`) dynamically computed from the *currently active filter and tab* in natural EN or ID.
   - **State Preservation:** When `PortfolioDashboard.mount(...)` re-runs after a theme (`light` <-> `dark`) or language (`en` <-> `id`) toggle, preserve the user's active tab, filter selections, and URL parameters while disposing all previous Chart.js instances cleanly.
3. **`js/charts.js`:**
   - Reuse shared BI chart primitives (`renderBiComboChart`, `renderBiHorizontalBar`, `renderBiDonutChart`, `renderBiGroupedBar`, `renderBiDivergingBar`, `renderBiLineChart`) plus the zero-CDN `thresholdLines` Chart.js annotation plugin (`options.plugins.thresholdLines`) using theme tokens from `getChartPalette()` and `transitions.resize.animation.duration = 0`.
   - Add the new case slug to `renderMiniCaseChart()` for the `index.html` preview strip.
4. **`js/case-viewer.js` & `js/app.js`:**
   - Confirm `?id=<slug>` and `?case=<slug>` routing resolves the new case automatically from `window.PORTFOLIO_DATA.case_studies` and invokes `PortfolioInfographic.render(...)` + `PortfolioDashboard.mount(...)` cleanly on initial load, language toggle, and theme toggle.
   - Confirm `index.html` renders the new case row with `card_hook`, `dashboard_badge`, mini chart, `"Open Dashboard & Analysis"` / `"Buka Dashboard & Analisis"` CTA, domain filter inclusion, and comparison matrix row.
   - If a new `js/i18n-cases-c.js` file is created, load it via `<script defer>` in both `index.html` and `case-study.html` right after `js/i18n-cases-b.js`.

---

## 4. Automated Verification Gate (Zero Exceptions)

Run every check below from inside `portfolio-da/`. Do **not** skip or weaken assertions to pass.

### Step 4.1 — Regenerate Unified Data Bundle
```bash
python pipelines/run_all.py --offline
```
*(If Case 05 fetches live external data, also run online once to refresh its committed snapshot, then re-verify `--offline` produces identical results.)*

### Step 4.2 — Pytest Contract, Math, Leakage & Cross-Filter Reconciliation
```bash
python -m pytest -v
```
Confirm **100% pass (0 failures, 0 skipped)** including:
- Schema validation (`validate_case_payload`) with `dashboard` key required.
- Mathematical invariants and zero-leakage assertions.
- Exact reconciliation between unfiltered `dashboard` fact/cell sums and top-level KPIs.

### Step 4.3 — JavaScript Syntax Check
```bash
node --check js/data-loader.js js/i18n.js js/i18n-cases-a.js js/i18n-cases-b.js js/charts.js js/dashboard.js js/infographic.js js/app.js js/case-viewer.js data/portfolio_data.js
```

### Step 4.4 — Update & Run Node ESM Smoke Suite
Update `tests/test_web_smoke.mjs`:
- Add the new slug to `REQUIRED_CASE_SLUGS` (and update expected case count).
- Add a per-case `dashboard` shape assertion for the new slug's fact/cell tables and record counts.
- Add the new slug's exact `dashboard_copy.panel_guides` key list and verify zero digits (`/\d/`) in `infographic_copy` across both `en` and `id`.
- Verify the new slug passes the EN/ID narrative completeness check (`background_story`, `problem_questions`, `data_prep_steps`, `key_findings`, `action_plan`, `card_hook`, `dashboard_copy`, `infographic_copy`).

Run:
```bash
node tests/test_web_smoke.mjs
```
Confirm exact stdout: `ALL WEB SMOKE CHECKS PASSED`.

### Step 4.5 — Repo Hygiene & Read-Only Isolation Audit
Verify all 5 invariants:
1. `0` occurrences of `B.Sc.` or `Bachelor of Mathematics` across public web/bundle/README files.
2. `0` external CDN links (`cdn.jsdelivr`, `unpkg`, `cdnjs`, `fonts.googleapis`, external `<script>`/`<link>`).
3. `0` personal phone leaks across HTML, CSS, JS, JSON, CSV, SQL, Python, and Markdown files.
4. `data/portfolio_data.json` size `< 450 KB` (target `< 380 KB`).
5. `git -C "../folder 1" status -s` returns empty output.

### Step 4.6 — Live Browser QA (Desktop `1440×900` + Mobile `390×844`)
Start a temporary local server inside `portfolio-da/` (and **kill it immediately after QA**):

```bash
python -m http.server 8767 --bind 127.0.0.1
```

Execute interactive visual QA across **Light & Dark** and **EN & ID**:
- **Landing (`index.html`):** Verify new case's 1-sentence `card_hook`, `dashboard_badge`, mini chart, and `"Buka Dashboard & Analisis"` / `"Open Dashboard & Analysis"` CTA; zero console or network errors.
- **Case Page (`case-study.html?id=<slug>`):**
  - Navigate from `index.html` in `EN`, click `#lang-toggle` to switch to `ID` in-place (verifies `?lang=en` override regression stays fixed).
  - Verify the Visual Infographic section (`#sec-infographic`) renders hero stats, proportional flow, waffle grid, comparison bars, 3 SVG concept cards, and takeaway CTA with zero `NaN`/`undefined`.
  - Verify all sections render in order and `<details id="tech-appendix">` starts **collapsed**.
  - Click all 3 BI Studio tabs (`1`, `2`, `3`), test per-panel `"How to read"` / `"Cara membaca"` guides, click-to-filter charts/rows, CSV export, Copy View Link URL reload restoration (`view=` & `f_*`), Focus Mode (`Escape` exit), and Reset Filter, confirming KPIs + sparklines + threshold annotation lines + charts + conditional table + `Insight`/`Kesimpulan` boxes recompute live with real figures.
  - Click `<summary>` on `#tech-appendix` and verify methodology, formulas + intuition, glossary, and SQL tabs expand cleanly.
- **Mobile (`390×844`):** Verify `document.documentElement.scrollWidth <= window.innerWidth` on both `index.html?lang=id` and `case-study.html?id=<slug>&lang=id`.
- Save 2 full-window `1440×900` verification screenshots (e.g., Light ID + Dark ID) for the review brief.

---

## 5. Wiki Logging & Push-Right Human Review Brief

### Historical Wiki Update (`/chief-of-staff`)
Append explicitly dated entries (`On YYYY-MM-DD, ...`) to:
- `docs/wiki/index.md`
- `docs/wiki/decisions.md`
- `docs/wiki/architecture.md`
- `README.md` (add the new case to the Case Studies table and update file tree if any new module was added)

Never silently delete prior wiki records; mark changed architecture entries as superseded with the date.

### Push-Right Human Review Brief Template
End the loop by delivering this compact brief so the human owner only reviews high-leverage judgment items:

```markdown
## Case 0X Review Brief — <Case Title> (`<slug>`)

### 1. Analytical & Verification Summary
- **Data Provenance:** `<data_provenance>` (`<data_source_mode>`)
- **Economic Decision Modeled:** <1-line decision rule>
- **Automated Gates:** `pytest` (<N> passed, 0 failed) · `test_web_smoke.mjs` (`ALL WEB SMOKE CHECKS PASSED`) · `portfolio_data.json` (<KB> KB) · `folder 1` untouched
- **Browser QA:** `1440×900` + `390×844` (Light/Dark, EN/ID), 0 console/network errors, 0 horizontal overflow
- **Screenshots:** `<path-light-id>` · `<path-dark-id>`

### 2. Decisions Pushed Right for Human Sign-Off
1. **Business Benchmarks / Assumptions:** Confirm the benchmark targets (`<list thresholds>`) match your domain intuition.
2. **Indonesian & English Narrative Voice:** Spot-check `background_story` and `action_plan` in `ID` mode for natural phrasing.
3. **Release Approval:** Confirm ready to commit & push `portfolio-da/` to `FatkhulB/portda`.
```
