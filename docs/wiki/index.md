# Chief-of-Staff Knowledge Wiki (`portfolio-da`)

> **Historical Wiki Discipline:** Every entry in `docs/wiki/` is explicitly dated (`On YYYY-MM-DD, ...`) and reflects verified repository state or locked planning specifications as of that date. Earlier records are marked superseded rather than silently deleted.

On 2026-11-28 (Task 1 foundation following base commit `ef6c3c3`), this Chief-of-Staff Wiki was initialized to track verified architectural decisions, candidate profile facts, system architecture, and automated engineering standards for `portfolio-da/`.

## Categorized Wiki Index

### Governance & Decisions
- [decisions.md](decisions.md) — Dated log of the 8 locked `/grill-me` decisions, pre-flight & Task 1 Q7 CV rulings, and Task 2 RED baseline evidence + `math-da-case-study` skill decision recorded on 2026-11-28.

### Candidate Ground Truth
- [profile-facts.md](profile-facts.md) — Verified identity, education, 4 CV organizational roles, skills, 10 Dicoding/DQLab certificate URLs, and strict privacy exclusions audited on 2026-11-28.

### System Architecture & Standards
- [architecture.md](architecture.md) — Implemented schema validation foundation (`pipelines/common/schema.py`) and planned 4-case pipeline + dual-mode Chart.js frontend architecture as of 2026-11-28.
- [coding-standards.md](coding-standards.md) — Dated summary of `CODING_STANDARDS.md` and the 5 Review Focus automated invariants established on 2026-11-28.

## Implementation & QA Closure Updates (On 2026-11-29)
- **On 2026-11-29, Tasks 3–9 full implementation & QA closure completed:** All 4 quantitative pipelines (`pipelines/case1_ecommerce_cohort/` through `case4_idx_markowitz/`), the unified dual-mode bundle builder (`pipelines/run_all.py`), the Editorial Quantitative Clean static web application (`index.html`, `case-study.html`, `css/{tokens,styles}.css`, `js/{data-loader,charts,app,case-viewer}.js`, `js/vendor/chart.umd.min.js`), and automated verification (`33` pytest checks + `tests/test_web_smoke.mjs`) were completed, verified after the final QA fix wave, and closed cleanly.
- **On 2026-11-29, [architecture.md](architecture.md) was updated:** Marked the 2026-11-28 planned scope as superseded and added **Implemented Full Pipeline & Frontend Architecture (Verified 2026-11-29, Tasks 3–9)** documenting implemented modules, binary64 IDX snapshot roundtrip, dual-mode `http://`/`file://` portability, `?id=`/`?case=` routing, and the `../folder 1/index.html` standalone deployment note.
- **On 2026-11-29, [decisions.md](decisions.md) was updated:** Added **2026-11-29 — Tasks 3–9 Completion Rulings, QA Fixes & Chief-of-Staff Retrospective** recording commits `e17173c` through `a56195d`, the final QA layout/chart/routing/privacy fixes, and the 4-part Chief-of-Staff retrospective (including the monthly `/schedule` maintenance recommendation).
- **On 2026-11-29, Cobalt & White Swiss Editorial redesign & EN/ID bilingual upgrade recorded:** Updated [profile-facts.md](profile-facts.md), [decisions.md](decisions.md), and [architecture.md](architecture.md) to reflect `/grill-me` Q1–Q10 (Cobalt/White `barri.my.id` palette, removal of `B.Sc.` display labels, self-hosted `Plus Jakarta Sans` + `JetBrains Mono` `.woff2` fonts, offline `EN | ID` translation modules, and 3-layer progressive guided case study depth).

## Interactive BI Dashboard Studio & 7-Part Storytelling Upgrade (On 2026-11-30)
- **On 2026-11-30, [decisions.md](decisions.md) was updated:** Added **2026-11-30 — Interactive BI Dashboard Studio, 7-Part Grounded Storytelling & `/loop-me` Workflow (`/grill-me` Q1–Q9)** recording the 9 locked design rulings for Looker-inspired BI studio views, real cross-filter pipeline cubes, `/writing-shape` + `/teach` bilingual storytelling, collapsed-by-default `<details id="tech-appendix">` (`Q8`), and landing-page business hooks + dashboard CTA (`Q9`).
- **On 2026-11-30, [architecture.md](architecture.md) was updated:** Marked the 2026-11-29 standalone parameter-explorer layout and `../folder 1/index.html` relative link note as superseded and documented the extended `dashboard` cross-filter pipeline schema across Cases 1–4, the new `js/dashboard.js` (`window.PortfolioDashboard`) BI Studio architecture, the 7-part `case-study.html` section structure with collapsible `#tech-appendix`, and expanded `tests/test_web_smoke.mjs` verification gates.
- **On 2026-11-30, reusable `/loop-me` workflow created:** Added [../../workflows/add-bi-case-study.md](../../workflows/add-bi-case-study.md) specifying the deterministic end-to-end procedure (data contract, bilingual grounding checklist, BI Studio wiring, automated `pytest`/smoke/browser QA gates, and human review brief) for adding Case 05+ without open questions.
- **On 2026-11-30 (Wave 2 — Visual Infographic Summary & Interactive BI Depth Upgrade):** Updated [decisions.md](decisions.md), [architecture.md](architecture.md), [../../README.md](../../README.md), and [../../workflows/add-bi-case-study.md](../../workflows/add-bi-case-study.md) to record the new `js/infographic.js` Visual Infographic Summary (`#sec-infographic`, zero-digit `infographic_copy` contract), 44 per-panel `"How to read"` / `"Cara membaca"` guides (`dashboard_copy.panel_guides`), click-to-filter charts/rows, Chart.js `thresholdLines` annotations, `.bi-toolbar` utilities (CSV export, URL-synced share links, Focus mode), and 6 new BI panels (`bi-c1-treemap`, `bi-c1-funnel`, `bi-c2-gauge`, `bi-c3-risk-matrix`, `bi-c4-alloc-treemap`, `bi-c4-corr`) backed by `dashboard.funnel_by_channel` and `dashboard.correlation_matrix`.

## Related Primary Documents (As of 2026-11-28, Extended 2026-11-30)
- On 2026-11-28, pit-of-success rules were documented in [../../CODING_STANDARDS.md](../../CODING_STANDARDS.md).
- On 2026-11-28, the full portfolio specification was recorded in [../specs/2026-11-28-math-data-analyst-portfolio-spec.md](../specs/2026-11-28-math-data-analyst-portfolio-spec.md).
- On 2026-11-28, the 9-task master execution plan was persisted in [../superpowers/plans/2026-11-28-math-data-analyst-portfolio.md](../superpowers/plans/2026-11-28-math-data-analyst-portfolio.md).
- On 2026-11-30, the reusable `/loop-me` BI case study specification was persisted in [../../workflows/add-bi-case-study.md](../../workflows/add-bi-case-study.md).
