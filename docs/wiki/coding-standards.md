# Coding Standards & Review Focus Invariants

> **Wiki Index:** [index.md](index.md) · **Full Policy:** [../../CODING_STANDARDS.md](../../CODING_STANDARDS.md)

On 2026-11-28, project-wide coding standards were established in [../../CODING_STANDARDS.md](../../CODING_STANDARDS.md) to enforce pit-of-success invariants across analytical pipelines, tests, and static frontend code.

## Summary of Core Engineering Rules (Established 2026-11-28)
- **On 2026-11-28**, strict TDD (`RED -> GREEN -> REFACTOR`) with zero skipped or relaxed assertions was adopted for all Python pipelines and web smoke suites.
- **On 2026-11-28**, all JSON outputs were bound to `pipelines/common/schema.py` (`validate_case_payload` + `write_strict_json(..., allow_nan=False)`).
- **On 2026-11-28**, strict read-only isolation was locked for `../folder 1/` and strict phone redaction was locked for `portfolio-da/`.

## The 5 Review Focus Automated Invariants (Established 2026-11-28)

1. **On 2026-11-28, Invariant 1 — Strict Schema & Zero `NaN`/`Inf`:** Every emitted case payload contains all 20 `REQUIRED_CASE_KEYS`, valid KPI structures, and exclusively finite floats verified recursively (`math.isfinite`) and serialized with `allow_nan=False`.
2. **On 2026-11-28, Invariant 2 — Strict Privacy Enforcement:** `FORBIDDEN_PHONE_REGEX` and repository text scans reject any banned personal mobile digits or `+62` phone prefixes across HTML, JS, CSS, JSON, and Markdown files.
3. **On 2026-11-28, Invariant 3 — Zero Data Leakage (Case 3):** Automated tests confirm that stratified 75/25 train/test splitting runs strictly before WoE binning, Information Value calculation, and Logistic Regression training.
4. **On 2026-11-28, Invariant 4 — Zero Hardcoded Metrics & Dual-Mode Portability:** `index.html` and `case-study.html` hydrate strictly from `data/portfolio_data.json` / `data/portfolio_data.js` (`window.PORTFOLIO_DATA`) using locally vendored `js/vendor/chart.umd.min.js`, working seamlessly over both `http://` and `file://`.
5. **On 2026-11-28, Invariant 5 — Provenance & Mathematical Integrity:** Every case study carries its exact `data_provenance` label, Case 1 Kaplan-Meier survival probabilities remain monotonically non-increasing, Case 2 CUPED exceeds 15% variance reduction, and numeric UI metrics enforce `font-variant-numeric: tabular-nums`.
