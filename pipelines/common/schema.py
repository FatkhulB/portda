"""Strict schema, finiteness, and privacy validator for case study JSON payloads."""

from __future__ import annotations

import json
import math
import re
from pathlib import Path
from typing import Any

REQUIRED_CASE_KEYS: tuple[str, ...] = (
    "id",
    "slug",
    "number",
    "title",
    "subtitle",
    "domain",
    "math_methods",
    "tools",
    "data_provenance",
    "data_source_mode",
    "executive_summary",
    "business_problem",
    "methodology_steps",
    "kpis",
    "business_recommendations",
    "math_formulation",
    "sql_snippets",
    "charts",
    "tables",
    "dashboard",
    "generated_at",
)

NON_EMPTY_LIST_FIELDS: tuple[str, ...] = (
    "math_methods",
    "tools",
    "methodology_steps",
    "kpis",
    "business_recommendations",
)

KPI_REQUIRED_KEYS: tuple[str, ...] = ("label", "value", "delta", "detail")

FORBIDDEN_PHONE_REGEX = re.compile(
    r"(?:\+62\s*(?:822|851)|822[\s\-]?3454[\s\-]?3407|851[\s\-]?9832[\s\-]?3402)"
)


def _assert_finite_numbers(value: Any, path: str = "payload") -> None:
    """Recursively verify that all floating-point numbers are finite."""
    if isinstance(value, dict):
        for key, item in value.items():
            _assert_finite_numbers(item, f"{path}.{key}")
        return
    if isinstance(value, (list, tuple)):
        for index, item in enumerate(value):
            _assert_finite_numbers(item, f"{path}[{index}]")
        return
    if isinstance(value, bool) or isinstance(value, (int, str, bytes, type(None))):
        return
    if isinstance(value, float) or hasattr(value, "__float__"):
        if not math.isfinite(float(value)):
            raise ValueError(f"non-finite float detected at {path}")


def validate_case_payload(payload: dict) -> None:
    """Validate structure, numeric finiteness, and privacy bounds of a case payload."""
    if not isinstance(payload, dict):
        raise ValueError("payload must be a dict")

    for key in REQUIRED_CASE_KEYS:
        if key not in payload:
            raise ValueError(f"missing required key: {key}")

    for field in NON_EMPTY_LIST_FIELDS:
        value = payload[field]
        if not isinstance(value, list) or len(value) == 0:
            raise ValueError(f"{field} must be a non-empty list")

    for index, kpi in enumerate(payload["kpis"]):
        if not isinstance(kpi, dict):
            raise ValueError(f"kpis[{index}] must be a dict")
        for kpi_key in KPI_REQUIRED_KEYS:
            if kpi_key not in kpi:
                raise ValueError(f"kpis[{index}] missing required key: {kpi_key}")

    if not isinstance(payload["charts"], dict) or len(payload["charts"]) == 0:
        raise ValueError("charts must be a non-empty dict")
    if not isinstance(payload["tables"], dict):
        raise ValueError("tables must be a dict")
    if not isinstance(payload["dashboard"], dict) or len(payload["dashboard"]) == 0:
        raise ValueError("dashboard must be a non-empty dict")

    _assert_finite_numbers(payload)

    serialized = json.dumps(payload, ensure_ascii=False, allow_nan=False)
    if FORBIDDEN_PHONE_REGEX.search(serialized):
        raise ValueError("privacy violation: forbidden phone pattern detected")


def write_strict_json(payload: dict, path: Path) -> None:
    """Validate a case payload and write strict UTF-8 JSON without NaN or Inf."""
    validate_case_payload(payload)
    target = Path(path)
    target.parent.mkdir(parents=True, exist_ok=True)
    serialized = json.dumps(payload, indent=2, ensure_ascii=False, allow_nan=False)
    target.write_text(serialized + "\n", encoding="utf-8")
