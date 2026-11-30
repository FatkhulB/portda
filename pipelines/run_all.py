"""Master pipeline runner and unified portfolio data bundle builder."""

from __future__ import annotations

import argparse
import json
import sys
from datetime import datetime, timezone
from pathlib import Path
from typing import Any

_REPO_ROOT = Path(__file__).resolve().parent.parent
if str(_REPO_ROOT) not in sys.path:
    sys.path.insert(0, str(_REPO_ROOT))

from pipelines.case1_ecommerce_cohort.analyze import run_case1
from pipelines.case1_ecommerce_cohort.generate_db import build_ecommerce_db
from pipelines.case2_ab_bayesian.analyze import run_case2
from pipelines.case2_ab_bayesian.generate_data import generate_experiment_csv
from pipelines.case3_credit_risk.analyze import run_case3
from pipelines.case3_credit_risk.generate_data import generate_credit_csv
from pipelines.case4_idx_markowitz.analyze import run_case4
from pipelines.common.schema import FORBIDDEN_PHONE_REGEX, validate_case_payload

JS_BUNDLE_PREFIX = "window.PORTFOLIO_DATA = "
MAX_BUNDLE_BYTES = 380 * 1024
ALLOWED_CERT_CATEGORIES = frozenset({"data", "sql", "python", "excel", "finance", "other"})

# (id, title, issuer, year, category, tag_label, image, verify_url)
_CERT_RECORDS: tuple[tuple[str, str, str, str, str, str, str, str], ...] = (
    (
        "cert-1",
        "Belajar Dasar Data Science",
        "Dicoding Indonesia",
        "2026",
        "data",
        "DATA SCIENCE",
        "assets/certs/1.jpg",
        "https://dicoding.com/certificates/KEXLQRVKRPG2",
    ),
    (
        "cert-2",
        "Belajar Dasar Structured Query Language (SQL)",
        "Dicoding Indonesia",
        "2026",
        "sql",
        "SQL",
        "assets/certs/2.jpg",
        "https://dicoding.com/certificates/98XW0M9M0XM3",
    ),
    (
        "cert-3",
        "Memulai Pemrograman dengan Python",
        "Dicoding Indonesia",
        "2026",
        "python",
        "PYTHON",
        "assets/certs/3.jpg",
        "https://dicoding.com/certificates/KEXLQRK5RPG2",
    ),
    (
        "cert-4",
        "Belajar Strategi Pengembangan Diri",
        "Dicoding Indonesia",
        "2026",
        "other",
        "SOFT SKILLS",
        "assets/certs/4.jpg",
        "https://dicoding.com/certificates/QLZ99LJL9Z5D",
    ),
    (
        "cert-5",
        "Introduction to Financial Literacy",
        "Dicoding Indonesia",
        "2026",
        "finance",
        "FINANCE",
        "assets/certs/5.jpg",
        "https://dicoding.com/certificates/KEXLQKOVYPG2",
    ),
    (
        "cert-6",
        "Mini Bootcamp : Introduction to Data Analytics Batch 14",
        "DQLab",
        "2026",
        "data",
        "DATA SCIENCE",
        "assets/certs/dq1.jpg",
        "https://academy.dqlab.id/Certificate_check/result/DQLABMBINTLC14UPEROC",
    ),
    (
        "cert-7",
        "Introduction to Data Science with Python",
        "DQLab",
        "2026",
        "python",
        "PYTHON",
        "assets/certs/dq2.jpg",
        "https://academy.dqlab.id/Certificate_check/result/DQLABINTP1IKJBUK",
    ),
    (
        "cert-8",
        "Study Case Bootcamp Data Analyst with SQL & Python",
        "DQLab",
        "2026",
        "sql",
        "SQL",
        "assets/certs/dq3.jpg",
        "https://academy.dqlab.id/Certificate_check/result/DQLABMB14SPKTKSDU",
    ),
    (
        "cert-9",
        "Study Case Bootcamp Data Analyst with Excel",
        "DQLab",
        "2026",
        "excel",
        "EXCEL",
        "assets/certs/dq4.jpg",
        "https://academy.dqlab.id/Certificate_check/result/DQLABMB14EXCTCKBQM",
    ),
    (
        "cert-10",
        "Study Case Bootcamp Machine Learning & AI for Beginner",
        "DQLab",
        "2026",
        "data",
        "MACHINE LEARNING",
        "assets/certs/dq5.jpg",
        "https://academy.dqlab.id/Certificate_check/result/DQLABMB14MAIUMRHGL",
    ),
)


def _build_profile() -> dict[str, Any]:
    """Return verified public candidate profile metadata excluding private phone/address."""
    return {
        "name": "Fatkhul Barri",
        "title": "Mathematics Student · ITS — Data Analyst & Quantitative Problem Solver",
        "availability": "Open for Data Analyst / BI Internship · Surabaya / Remote",
        "location": "Surabaya, East Java, Indonesia",
        "avatar": "assets/foto.jpg",
        "favicon": "assets/favicon.png",
        "cv_url": "assets/cv-fatkhul-barri.pdf",
        "contacts": {
            "email": "fatkhulbarri15@gmail.com",
            "linkedin": "https://www.linkedin.com/in/fatkhulbarrii/",
            "github": "https://github.com/FatkhulB",
            "kaggle": "https://www.kaggle.com/flbarri",
        },
        "bio_summary": (
            "Mathematics student at Institut Teknologi Sepuluh Nopember (ITS) combining "
            "probability theory, linear algebra, optimization, and stochastic modeling with SQL and Python "
            "pipelines to deliver auditable business, experimentation, credit risk, and financial decisions."
        ),
        "creative_portfolio_url": "https://barri.my.id/",
    }


def _build_education() -> dict[str, Any]:
    """Return verified academic background and quantitative coursework relevant to data analytics."""
    return {
        "institution": "Institut Teknologi Sepuluh Nopember (ITS)",
        "degree": "Mathematics Undergraduate Program (S1 Matematika)",
        "period": "2024 - Present",
        "location": "Surabaya, East Java, Indonesia",
        "focus": "Quantitative reasoning, probability & statistics, optimization, and data analytics",
        "coursework": [
            "Probability & Mathematical Statistics",
            "Linear Algebra & Matrix Theory",
            "Optimization & Operations Research",
            "Differential Equations & Systems Modeling",
            "Numerical Computing & Algorithms",
        ],
        "prior_education": {
            "institution": "SMAN 3 Tuban",
            "program": "Science Major (MIPA)",
            "period": "2021 - 2024",
        },
    }


def _build_experience() -> list[dict[str, Any]]:
    """Return the four verified CV organizational roles."""
    return [
        {
            "organization": "ITS - EA TOURNAMENT",
            "role": "Creative Media Staff",
            "period": "September 2025 - November 2025",
            "highlights": [
                "Provided organizational visual identity through logo design.",
                "Created event posters and banners for branding and visual communication.",
                "Documented organizational activities through photography and video.",
            ],
        },
        {
            "organization": "Neuva Genesis",
            "role": "Event Staff",
            "period": "June 2025 - August 2025",
            "highlights": [
                "Served as Master of Ceremony.",
                "Assisted in compiling technical guidelines and fulfilling event requirements.",
                "Assisted in compiling the Master of Ceremonies script for the event.",
            ],
        },
        {
            "organization": "Zenitron (Forda Tuban)",
            "role": "Creative Media Staff",
            "period": "February 2025 - September 2025",
            "highlights": [
                "Managed and disseminated information through creative content.",
                "Prepared publication infographics.",
                "Built the Zenitron brand through creative content.",
            ],
        },
        {
            "organization": "Ini Lho ITS! 2025 x Forda Tuban",
            "role": "IT Staff",
            "period": "October 2024 - February 2025",
            "highlights": [
                "Planned and maintained event equipment.",
                "Compiled required equipment lists and collaborated with clients to ensure availability.",
                "Checked systems and servers to maintain stable venue networks.",
            ],
        },
    ]


def _build_skills_matrix() -> dict[str, Any]:
    """Map mathematical foundations to applied data analytics and visual communication tools."""
    return {
        "mathematical_foundations": [
            {
                "foundation": "Probability & Statistical Inference",
                "concepts": [
                    "Kaplan-Meier Survival & Greenwood 95% Confidence Intervals",
                    "Chi-Square SRM, Two-Proportion Z-Test & Power/MDE",
                    "CUPED Covariate Variance Reduction & Bayesian Beta-Binomial",
                ],
                "applied_tools": [
                    "SQL — SQLite/PostgreSQL CTEs & Window Functions",
                    "Python — NumPy, SciPy & Analytical Pipelines",
                ],
                "business_application": (
                    "Right-censored cohort LTV modeling, causal experimentation, and expected-loss ship decisions."
                ),
            },
            {
                "foundation": "Optimization & Linear Algebra",
                "concepts": [
                    "Markowitz Mean-Variance SLSQP & Efficient Frontier",
                    "L2-Regularized Logistic Regression via BFGS Gradients",
                    "Expected Profit Underwriting Cutoff Optimization",
                ],
                "applied_tools": [
                    "Python — NumPy, SciPy & Analytical Pipelines",
                    "Spreadsheets & BI — Excel, Google Sheets, Chart.js",
                ],
                "business_application": (
                    "Capital-efficient portfolio weighting and profit-maximizing credit approval policies."
                ),
            },
            {
                "foundation": "Stochastic & Risk Modeling",
                "concepts": [
                    "Cholesky Multivariate Normal Monte Carlo (95%/99% VaR & CVaR)",
                    "RiskMetrics EWMA Volatility (lambda = 0.94) & Max Drawdown",
                    "Zero-Leakage Laplace WoE/IV & Holdout KS/ROC-AUC",
                ],
                "applied_tools": [
                    "SQL — SQLite/PostgreSQL CTEs & Window Functions",
                    "Spreadsheets & BI — Excel, Google Sheets, Chart.js",
                    "Visual Communication — Figma & Canva",
                ],
                "business_application": (
                    "Tail-risk capital limits, auditable credit scorecards, and clear executive reporting."
                ),
            },
        ],
        "applied_tools": [
            {
                "name": "SQL — SQLite/PostgreSQL CTEs & Window Functions",
                "category": "Data Engineering & Querying",
                "details": (
                    "Multi-stage CTEs, NTILE(4)/NTILE(10), LAG, FIRST_VALUE, and running window aggregations."
                ),
            },
            {
                "name": "Python — NumPy, SciPy & Analytical Pipelines",
                "category": "Quantitative Modeling",
                "details": (
                    "Vectorized simulation, SLSQP/BFGS optimization, statistical testing, and schema validation (plus foundational Java)."
                ),
            },
            {
                "name": "Spreadsheets & BI — Excel, Google Sheets, Chart.js",
                "category": "Decision Reporting & BI",
                "details": (
                    "Microsoft Office (Excel, Word, PowerPoint), Google Workspace (Sheets, Docs), and interactive Chart.js dashboards."
                ),
            },
            {
                "name": "Visual Communication — Figma & Canva",
                "category": "Executive Storytelling",
                "details": (
                    "Publication infographics, editorial hierarchy, and visual communication for technical and non-technical audiences."
                ),
            },
        ],
    }


def _build_certificates() -> list[dict[str, str]]:
    """Build and validate all 10 verified Dicoding and DQLab certificate records."""
    certs: list[dict[str, str]] = []
    for cert_id, title, issuer, year, category, tag_label, image, verify_url in _CERT_RECORDS:
        if category not in ALLOWED_CERT_CATEGORIES:
            raise ValueError(f"Unsupported certificate category {category!r} for {cert_id}")
        if not verify_url.startswith("https://"):
            raise ValueError(f"Certificate verify_url must use https:// for {cert_id}")
        certs.append(
            {
                "id": cert_id,
                "title": title,
                "issuer": issuer,
                "year": year,
                "category": category,
                "tag_label": tag_label,
                "image": image,
                "verify_url": verify_url,
            }
        )
    return certs


def _validate_required_assets(
    root_dir: Path,
    profile: dict[str, Any],
    certificates: list[dict[str, str]],
) -> None:
    """Verify every referenced portrait, favicon, CV PDF, and certificate image exists on disk."""
    required_paths = [
        profile["avatar"],
        profile["favicon"],
        profile["cv_url"],
        *(cert["image"] for cert in certificates),
    ]
    for rel_path in required_paths:
        asset_path = root_dir / rel_path
        if not asset_path.is_file() or asset_path.stat().st_size <= 0:
            raise FileNotFoundError(f"Required portfolio asset missing or empty: {asset_path}")


def run_all(root_dir: Path, allow_network: bool = True) -> dict[str, Any]:
    """Execute all four analytical pipelines and emit unified JSON and JS bundles."""
    base_dir = Path(root_dir)
    profile = _build_profile()
    education = _build_education()
    experience = _build_experience()
    skills_matrix = _build_skills_matrix()
    certificates = _build_certificates()

    # Fail fast before heavy pipeline runs if staged static assets are missing.
    _validate_required_assets(base_dir, profile, certificates)

    data_dir = base_dir / "data"
    data_dir.mkdir(parents=True, exist_ok=True)

    case1_db = data_dir / "case1_ecommerce.sqlite"
    build_ecommerce_db(case1_db)
    case1 = run_case1(case1_db, data_dir / "case1_ecommerce.json")

    case2_csv = data_dir / "case2_experiment.csv"
    generate_experiment_csv(case2_csv)
    case2 = run_case2(case2_csv, data_dir / "case2_ab_bayesian.json")

    case3_csv = data_dir / "case3_credit.csv"
    generate_credit_csv(case3_csv)
    case3 = run_case3(case3_csv, data_dir / "case3_credit_risk.json")

    case4 = run_case4(
        data_dir / "idx_prices_snapshot.csv",
        data_dir / "case4_idx_markowitz.json",
        allow_network=allow_network,
    )

    case_studies = [case1, case2, case3, case4]
    for case_payload in case_studies:
        validate_case_payload(case_payload)

    bundle: dict[str, Any] = {
        "generated_at": datetime.now(timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ"),
        "profile": profile,
        "education": education,
        "experience": experience,
        "skills_matrix": skills_matrix,
        "certificates": certificates,
        "case_studies": case_studies,
    }

    serialized = json.dumps(bundle, indent=2, ensure_ascii=False, allow_nan=False)
    if FORBIDDEN_PHONE_REGEX.search(serialized):
        raise ValueError("privacy violation: forbidden phone pattern detected in unified bundle")

    bundle_bytes = len((serialized + "\n").encode("utf-8"))
    if bundle_bytes >= MAX_BUNDLE_BYTES:
        raise ValueError(
            f"portfolio_data.json exceeds compact size budget: {bundle_bytes} >= {MAX_BUNDLE_BYTES} bytes"
        )

    (data_dir / "portfolio_data.json").write_text(serialized + "\n", encoding="utf-8")
    (data_dir / "portfolio_data.js").write_text(
        f"{JS_BUNDLE_PREFIX}{serialized};\n",
        encoding="utf-8",
    )
    return bundle


def main(argv: list[str] | None = None) -> int:
    """CLI entrypoint for building canonical portfolio datasets and web bundles."""
    parser = argparse.ArgumentParser(description="Run all quantitative portfolio pipelines.")
    parser.add_argument(
        "--offline",
        action="store_true",
        help="Use cached IDX price snapshot CSV instead of fetching live Yahoo Finance prices.",
    )
    args = parser.parse_args(argv)

    root_dir = Path(__file__).resolve().parent.parent
    bundle = run_all(root_dir=root_dir, allow_network=not args.offline)
    case4_mode = bundle["case_studies"][3]["data_source_mode"]
    json_size = (root_dir / "data" / "portfolio_data.json").stat().st_size
    print(
        f"Portfolio bundle generated ({bundle['generated_at']}): "
        f"{len(bundle['case_studies'])} cases (case4={case4_mode}), "
        f"{len(bundle['certificates'])} certificates, "
        f"{json_size:,} bytes -> "
        f"data/portfolio_data.json & data/portfolio_data.js"
    )
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
