# Specification: Quantitative & Mathematical Data Analyst Portfolio (`portfolio-da`)

**Date:** 2026-11-28  
**Author:** Fatkhul Barri (Mathematics, Institut Teknologi Sepuluh Nopember)  
**Target Directory:** `portfolio-da/` (`folder 1/` remains strictly read-only)

---

## 1. Purpose & Scope
Build a recruiter- and hiring-manager-grade quantitative Data Analyst portfolio that transforms raw mathematical rigor, SQL/Python execution, statistical inference, and financial optimization into verifiable, reproducible, browser-ready case studies. Unlike static mockups, every number, table, and chart rendered in the UI originates from executed analytical pipelines validated against a strict JSON schema contract.

---

## 2. The 8 Locked `/grill-me` Design Decisions

1. **Isolated Workspace (`portfolio-da/`):** Build the quantitative analyst portfolio inside `portfolio-da/` while treating legacy `folder 1/` strictly as a read-only source of verified profile assets (portrait, favicon, CV PDF, and 10 certificate images).
2. **Strict Privacy Boundary:** Exclude all personal mobile/WhatsApp phone numbers and street-level residential addresses across HTML, JS, CSS, JSON, and Markdown deliverables. Expose only the five approved public channels: Email (`fatkhulbarri15@gmail.com`), LinkedIn, GitHub, Kaggle, and CV PDF download (`assets/cv-fatkhul-barri.pdf`).
3. **Editorial Quantitative Clean Aesthetic:** Replace game-themed UI chrome with an Editorial Quantitative Clean design language featuring Light & Dark token themes, disciplined typography, `font-variant-numeric: tabular-nums`, structured KPI summary cards, mathematical formulations, SQL transparency, and interactive `Chart.js` visualizations across `index.html` and `case-study.html`.
4. **Four Deep Mathematical & Business Case Studies:** Prioritize analytical depth over shallow project counts across four complementary business domains:
   - Case 1: E-Commerce Cohort Retention & Kaplan-Meier Survival LTV
   - Case 2: Product Experimentation — A/B Testing, SRM, CUPED & Bayesian Inference
   - Case 3: Consumer Credit Risk — WoE/IV Scorecard & Profit Cutoff Optimization
   - Case 4: Indonesian Equities (IDX) — Markowitz Efficient Frontier & Monte Carlo VaR/CVaR
5. **Zero Hardcoded UI Metrics:** Prohibit hand-typed metrics in frontend templates or JavaScript; all KPIs, tables, formulas, provenance tags, and chart series derive from Python/SQL pipelines bundled by `pipelines/run_all.py`.
6. **Explicit Data Provenance Transparency:** Label every case study explicitly with its exact `data_provenance` and `data_source_mode` (`"Real IDX Market Data (Yahoo Finance)"` / `"Cached IDX Historical Snapshot"` vs. `"Statistically Calibrated Synthetic Benchmark"`).
7. **Dual-Mode Static Portability (`http://` + `file://`):** Emit both `data/portfolio_data.json` (for HTTP `fetch`) and `data/portfolio_data.js` (`window.PORTFOLIO_DATA = ...;` for `file://` `<script>` fallback), alongside locally vendored `js/vendor/chart.umd.min.js`.
8. **Chief-of-Staff Governance, TDD, & Automated QA:** Enforce strict pytest TDD across all pipeline modules, document a reusable `.agents/skills/math-da-case-study/SKILL.md` workflow, maintain strictly dated `/chief-of-staff` Wiki records in `docs/wiki/`, and verify frontend rendering via Node smoke checks (`tests/test_web_smoke.mjs`) and live browser QA.

---

## 3. Verified Profile, Experience, Skills, & Certifications

### 3.1 Identity & Public Channels
- **Name:** Fatkhul Barri
- **Academic Program:** Bachelor of Mathematics, Sepuluh Nopember Institute of Technology (Institut Teknologi Sepuluh Nopember / ITS), `2024 - Present`
- **Prior Education:** SMAN 3 Tuban — Science Major (MIPA), `2021 - 2024`
- **Location:** Surabaya, East Java, Indonesia
- **Email:** `fatkhulbarri15@gmail.com`
- **LinkedIn:** `https://www.linkedin.com/in/fatkhulbarrii/`
- **GitHub:** `https://github.com/FatkhulB`
- **Kaggle:** `https://www.kaggle.com/flbarri`
- **CV Asset:** `assets/cv-fatkhul-barri.pdf`
- **Portrait & Favicon:** `assets/foto.jpg`, `assets/favicon.png`

### 3.2 Organizational Experience (Verified from `cv-fatkhul-barri.pdf`)
1. **ITS - EA TOURNAMENT** (`September 2025 - November 2025`) — *Creative Media Staff*
   - Provided organizational visual identity through logo design.
   - Created posters and banners for event visualization and branding.
   - Documented organizational activities through photography and video.
2. **Neuva Genesis** (`June 2025 - August 2025`) — *Event Staff*
   - Served as Master of Ceremony.
   - Assisted in compiling technical guidelines and fulfilling event requirements.
   - Assisted in compiling the Master of Ceremonies script for the event.
3. **Zenitron (Forda Tuban)** (`February 2025 - September 2025`) — *Creative Media Staff*
   - Managed and disseminated information through creative content.
   - Prepared publication infographics.
   - Built the Zenitron brand through creative content.
4. **Ini Lho ITS! 2025 x Forda Tuban** (`October 2024 - February 2025`) — *IT Staff*
   - Planned and maintained event equipment.
   - Compiled equipment requirement lists and collaborated with clients to ensure availability.
   - Checked systems and servers, maintaining stable event networks.

### 3.3 Skills (Verified from `cv-fatkhul-barri.pdf`)
- **Data & Programming:** SQL, Python, Java
- **Software & Creative:** Microsoft Office (Excel, Word, PowerPoint), Google Workspace (Sheets, Docs), Figma, Canva

### 3.4 Verified Certificates (10 Total — Dicoding Indonesia & DQLab, 2026)
| # | Title | Issuer | Year | Tag | Local Asset | Verification URL |
|---|---|---|---|---|---|---|
| 1 | Belajar Dasar Data Science | Dicoding Indonesia | 2026 | DATA SCIENCE | `assets/certs/1.jpg` | `https://dicoding.com/certificates/KEXLQRVKRPG2` |
| 2 | Belajar Dasar Structured Query Language (SQL) | Dicoding Indonesia | 2026 | SQL | `assets/certs/2.jpg` | `https://dicoding.com/certificates/98XW0M9M0XM3` |
| 3 | Memulai Pemrograman dengan Python | Dicoding Indonesia | 2026 | PYTHON | `assets/certs/3.jpg` | `https://dicoding.com/certificates/KEXLQRK5RPG2` |
| 4 | Belajar Strategi Pengembangan Diri | Dicoding Indonesia | 2026 | SOFT SKILLS | `assets/certs/4.jpg` | `https://dicoding.com/certificates/QLZ99LJL9Z5D` |
| 5 | Introduction to Financial Literacy | Dicoding Indonesia | 2026 | FINANCE | `assets/certs/5.jpg` | `https://dicoding.com/certificates/KEXLQKOVYPG2` |
| 6 | Mini Bootcamp : Introduction to Data Analytics Batch 14 | DQLab | 2026 | DATA SCIENCE | `assets/certs/dq1.jpg` | `https://academy.dqlab.id/Certificate_check/result/DQLABMBINTLC14UPEROC` |
| 7 | Introduction to Data Science with Python | DQLab | 2026 | PYTHON | `assets/certs/dq2.jpg` | `https://academy.dqlab.id/Certificate_check/result/DQLABINTP1IKJBUK` |
| 8 | Study Case Bootcamp Data Analyst with SQL & Python | DQLab | 2026 | SQL | `assets/certs/dq3.jpg` | `https://academy.dqlab.id/Certificate_check/result/DQLABMB14SPKTKSDU` |
| 9 | Study Case Bootcamp Data Analyst with Excel | DQLab | 2026 | EXCEL | `assets/certs/dq4.jpg` | `https://academy.dqlab.id/Certificate_check/result/DQLABMB14EXCTCKBQM` |
| 10 | Study Case Bootcamp Machine Learning & AI for Beginner | DQLab | 2026 | MACHINE LEARNING | `assets/certs/dq5.jpg` | `https://academy.dqlab.id/Certificate_check/result/DQLABMB14MAIUMRHGL` |

---

## 4. Strict Data & Schema Contract (`pipelines/common/schema.py`)
- **`REQUIRED_CASE_KEYS` (20 keys):**
  `id`, `slug`, `number`, `title`, `subtitle`, `domain`, `math_methods`, `tools`, `data_provenance`, `data_source_mode`, `executive_summary`, `business_problem`, `methodology_steps`, `kpis`, `business_recommendations`, `math_formulation`, `sql_snippets`, `charts`, `tables`, `generated_at`.
- **Structural Invariants:**
  - `math_methods`, `tools`, `methodology_steps`, `kpis`, `business_recommendations` are non-empty lists.
  - Each KPI entry in `kpis` is a dictionary containing `("label", "value", "delta", "detail")`.
  - `charts` is a non-empty dictionary and `tables` is a dictionary.
- **Numeric Finiteness:** Recursive traversal guarantees every floating-point value passes `math.isfinite`, paired with `json.dumps(..., allow_nan=False)`.
- **Privacy Enforcement:** `FORBIDDEN_PHONE_REGEX` rejects any serialized payload containing banned Indonesian mobile digits or `+62` phone prefixes.

---

## 5. Mathematical & Business Specifications for the 4 Case Studies

### Case Study 1 — E-Commerce Cohort Retention & Survival LTV
- **Provenance:** `"Statistically Calibrated Synthetic Benchmark"` (`data_source_mode`: `"synthetic_benchmark"`)
- **Storage & SQL Engine:** Relational SQLite database built by `build_ecommerce_db` with customers, orders, and acquisition channel metadata; queried via SQL Common Table Expressions (CTEs) and window functions (`ROW_NUMBER()`, `LAG()`, cohort month indexing).
- **Mathematical Core:**
  - Monthly retention matrix across acquisition cohorts.
  - Kaplan-Meier non-parametric survival estimator under right-censoring:
    $$\hat{S}(t) = \prod_{t_i \le t} \left(1 - \frac{d_i}{n_i}\right)$$
    guaranteed monotonically non-increasing ($0 \le \hat{S}(t_{k+1}) \le \hat{S}(t_k) \le 1$).
  - Expected discounted Customer Lifetime Value (LTV) and retention-hazard diagnostics.
- **Business Output:** Segment retention deltas, churn cliff timing, and lifecycle retention recommendations.

### Case Study 2 — Product Experimentation: A/B Testing, SRM & Bayesian CUPED
- **Provenance:** `"Statistically Calibrated Synthetic Benchmark"`
- **Data Pipeline:** `generate_experiment_csv` -> `run_case2`
- **Mathematical Core:**
  - **Sample Ratio Mismatch (SRM):** Pearson $\chi^2$ goodness-of-fit guardrail on assignment traffic split prior to interpreting lift.
  - **Frequentist Test:** Two-proportion / Welch Z-test for treatment vs. control conversion and revenue metrics.
  - **CUPED Variance Reduction:** Pre-experiment covariate $X$ adjustment:
    $$Y_{\text{cuped}} = Y - \theta (X - \mathbb{E}[X]), \quad \theta = \frac{\text{Cov}(Y, X)}{\text{Var}(X)}$$
    targeting $>15\%$ variance reduction while preserving unbiasedness.
  - **Bayesian Inference:** Conjugate Beta-Binomial posterior distributions yielding exact $P(p_B > p_A)$ and credible intervals for conversion uplift.
- **Business Output:** Ship/hold decision framework combining SRM validity, variance-reduced confidence intervals, and Bayesian probability of superiority.

### Case Study 3 — Consumer Credit Risk: Zero-Leakage WoE/IV Scorecard & Profit Cutoff Optimization
- **Provenance:** `"Statistically Calibrated Synthetic Benchmark"`
- **Data Pipeline:** `generate_credit_csv` -> `run_case3`
- **Zero-Leakage Guarantee:** Perform stratified `75% train / 25% test` split **strictly before** any Weight of Evidence (`WoE`) binning, Information Value (`IV`) calculation, or Logistic Regression fitting.
- **Mathematical Core:**
  - $\text{WoE}_i = \ln\left(\frac{\%\text{Non-Event}_i}{\%\text{Event}_i}\right)$ and $\text{IV} = \sum_i (\%\text{Non-Event}_i - \%\text{Event}_i) \cdot \text{WoE}_i$ computed exclusively on the 75% training split.
  - Logistic Regression Probability of Default (PD) scorecard fit on WoE-transformed training features.
  - Holdout test evaluation: `ROC-AUC`, `Gini = 2 * AUC - 1`, and Kolmogorov-Smirnov (`KS`) maximum separation statistic.
  - Expected Profit / Loss curve across PD approval cutoffs balancing interest margin on performing loans against LGD-adjusted default losses.
- **Business Output:** Optimal approval cutoff threshold maximizing expected net portfolio profit under controlled default exposure.

### Case Study 4 — Indonesian Equity Portfolio (IDX): Markowitz Efficient Frontier & Monte Carlo VaR
- **Provenance:** `"Real IDX Market Data (Yahoo Finance)"` with automatic offline fallback to `"Cached IDX Historical Snapshot"`.
- **Data Pipeline:** `run_case4` fetching 6 real IDX equities (`BBCA.JK`, `BBRI.JK`, `BMRI.JK`, `TLKM.JK`, `ASII.JK`, `ICBP.JK` or configured 6-ticker IDX basket) via Yahoo Finance with a committed snapshot CSV fallback for deterministic offline reproducibility.
- **Mathematical Core:**
  - Log/arithmetic daily return matrix, annualized return vector $\mu$, and sample covariance matrix $\Sigma$.
  - Markowitz Mean-Variance optimization (`min w^T \Sigma w` subject to `\sum w_i = 1`, `w_i \ge 0`) tracing the Efficient Frontier, Global Minimum Variance (GMV) portfolio, and Maximum Sharpe Ratio (Tangency) portfolio.
  - Monte Carlo simulation (correlated multivariate draws) computing 95% and 99% portfolio Value-at-Risk ($\text{VaR}_\alpha$) and Conditional Value-at-Risk / Expected Shortfall ($\text{CVaR}_\alpha$).
- **Business Output:** Risk-return allocation weights, diversification benefit vs. single-stock concentration, and tail-loss capital buffer quantification.

---

## 6. Frontend Editorial Quantitative Clean Specification
- **Pages:**
  - `index.html`: Analyst overview, KPI strip across the 4 case studies, interactive 4-case showcase cards with provenance badges, verified organizational experience, education/skills, and filterable 10-certificate gallery with lightbox/verification links.
  - `case-study.html`: Deep-dive analytical reader resolved by `?case=<slug>`, displaying executive summary, business problem, KPI deck, methodology timeline, mathematical formulation block, SQL code blocks, interactive Chart.js canvases (`js/charts.js`), quantitative tables (`js/case-viewer.js`), and actionable business recommendations.
- **Styling & Tokens:**
  - Light & Dark theme CSS custom properties (`data-theme="light" | "dark"`), subtle editorial rules, generous whitespace, crisp mono/sans hierarchy, and `font-variant-numeric: tabular-nums` on every numeric element.
- **Runtime Portability:**
  - Loads `js/vendor/chart.umd.min.js` locally.
  - Hydrates via `window.PORTFOLIO_DATA` (`data/portfolio_data.js`) when opened via `file://` or via `fetch("data/portfolio_data.json")` over `http://`.

---

## 7. Review Focus Automated Invariants
Every merge/completion gate validates five automated invariants:
1. **Strict Schema & Zero NaN/Inf:** `validate_case_payload` and `write_strict_json(..., allow_nan=False)` pass across all generated case payloads and the unified bundle.
2. **Strict Privacy Compliance:** Zero forbidden phone digits or `+62` phone prefixes appear in any HTML, JS, CSS, JSON, or Markdown file under `portfolio-da/`.
3. **Zero Data Leakage (Case 3):** Automated tests prove stratified 75/25 split occurs strictly before WoE binning, IV scoring, and Logistic Regression training.
4. **Zero Hardcoded UI Metrics & Dual-Mode Portability:** Automated smoke tests (`tests/test_web_smoke.mjs`) and browser checks verify dynamic hydration under both `http://` and `file://` with vendored Chart.js.
5. **Data Provenance & Mathematical Invariants:** Explicit `data_provenance` tags on every case, Kaplan-Meier monotonic non-increasing survival curves, CUPED variance reduction $>15\%$, and `tabular-nums` styling across numeric UI readouts.
