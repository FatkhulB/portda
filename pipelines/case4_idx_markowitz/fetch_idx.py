"""Live Yahoo Finance IDX price loader with inner-join date alignment and CSV cache fallback."""

from __future__ import annotations

import csv
import http.client
import json
import math
import urllib.error
import urllib.request
from datetime import datetime, timedelta, timezone
from pathlib import Path

import numpy as np

TICKERS: list[str] = ["BBCA.JK", "BBRI.JK", "BMRI.JK", "TLKM.JK", "ASII.JK", "ICBP.JK"]
YAHOO_CHART_URL = "https://query1.finance.yahoo.com/v8/finance/chart/{ticker}?range=3y&interval=1d"
REQUEST_TIMEOUT_SEC = 10
MIN_LIVE_TRADING_DAYS = 250
MIN_CACHED_TRADING_DAYS = 30

_NETWORK_EXCEPTIONS = (
    urllib.error.URLError,
    urllib.error.HTTPError,
    http.client.HTTPException,
    TimeoutError,
    OSError,
    json.JSONDecodeError,
    KeyError,
    TypeError,
    ValueError,
)


def _fetch_ticker_series(ticker: str) -> dict[str, float]:
    """Fetch 3-year daily adjusted-close (or close) prices for a single IDX ticker."""
    url = YAHOO_CHART_URL.format(ticker=ticker)
    req = urllib.request.Request(url, headers={"User-Agent": "Mozilla/5.0"})
    with urllib.request.urlopen(req, timeout=REQUEST_TIMEOUT_SEC) as response:
        payload = json.loads(response.read().decode("utf-8"))

    chart = payload.get("chart") or {}
    if chart.get("error"):
        raise ValueError(f"Yahoo Finance returned error for {ticker}: {chart['error']}")

    results = chart.get("result") or []
    if not results:
        raise ValueError(f"Yahoo Finance returned empty chart result for {ticker}")

    result = results[0]
    timestamps = result.get("timestamp") or []
    indicators = result.get("indicators") or {}
    quotes = (indicators.get("quote") or [{}])[0]
    closes = quotes.get("close") or []
    adj_list = indicators.get("adjclose") or []
    adjcloses = (
        adj_list[0].get("adjclose")
        if adj_list and isinstance(adj_list[0], dict)
        else None
    )

    if (
        adjcloses is not None
        and len(adjcloses) == len(timestamps)
        and any(px is not None for px in adjcloses)
    ):
        raw_prices = adjcloses
    elif len(closes) == len(timestamps):
        raw_prices = closes
    else:
        raise ValueError(f"Misaligned Yahoo Finance price series for {ticker}")

    gmtoffset = int((result.get("meta") or {}).get("gmtoffset", 0) or 0)
    exchange_tz = timezone(timedelta(seconds=gmtoffset))

    series: dict[str, float] = {}
    for ts, px in zip(timestamps, raw_prices):
        if ts is None or px is None:
            continue
        price = float(px)
        if not math.isfinite(price) or price <= 0.0:
            continue
        date_str = datetime.fromtimestamp(int(ts), tz=exchange_tz).strftime("%Y-%m-%d")
        series[date_str] = price

    if not series:
        raise ValueError(f"No valid positive prices parsed for {ticker}")
    return series


def _fetch_live_idx_prices() -> tuple[list[str], list[str], np.ndarray]:
    """Fetch and inner-join 3-year daily trading dates across all IDX tickers."""
    per_ticker = {ticker: _fetch_ticker_series(ticker) for ticker in TICKERS}
    common_dates = sorted(
        set.intersection(*(set(series.keys()) for series in per_ticker.values()))
    )
    if len(common_dates) < MIN_LIVE_TRADING_DAYS:
        raise ValueError(
            f"Insufficient aligned IDX trading days: {len(common_dates)} < {MIN_LIVE_TRADING_DAYS}"
        )

    prices_matrix = np.array(
        [[per_ticker[ticker][date_str] for ticker in TICKERS] for date_str in common_dates],
        dtype=np.float64,
    )
    if not (np.all(np.isfinite(prices_matrix)) and np.all(prices_matrix > 0.0)):
        raise ValueError("Non-finite or non-positive price detected in live IDX matrix")

    return common_dates, list(TICKERS), prices_matrix


def _write_snapshot_csv(
    snapshot_csv: Path,
    dates: list[str],
    prices_matrix: np.ndarray,
) -> None:
    """Persist aligned IDX closing prices cleanly to CSV for reproducible offline runs."""
    snapshot_csv.parent.mkdir(parents=True, exist_ok=True)
    with snapshot_csv.open("w", encoding="utf-8", newline="") as handle:
        writer = csv.writer(handle)
        writer.writerow(["date", *TICKERS])
        for date_str, row in zip(dates, prices_matrix):
            writer.writerow([date_str, *(f"{float(val):.6f}" for val in row)])


def _read_snapshot_csv(snapshot_csv: Path) -> tuple[list[str], list[str], np.ndarray]:
    """Load and validate a cached IDX price snapshot CSV."""
    if not snapshot_csv.exists():
        raise FileNotFoundError(f"IDX price snapshot CSV not found: {snapshot_csv}")

    records: list[tuple[str, list[float]]] = []
    seen_dates: set[str] = set()

    with snapshot_csv.open("r", encoding="utf-8", newline="") as handle:
        reader = csv.DictReader(handle)
        fieldnames = reader.fieldnames or []
        missing_cols = [col for col in ("date", *TICKERS) if col not in fieldnames]
        if missing_cols:
            raise ValueError(f"IDX snapshot CSV missing required columns: {missing_cols}")

        for line_num, row in enumerate(reader, start=2):
            date_str = (row.get("date") or "").strip()
            try:
                datetime.strptime(date_str, "%Y-%m-%d")
            except ValueError as exc:
                raise ValueError(
                    f"Invalid trading date {date_str!r} at line {line_num} in {snapshot_csv}"
                ) from exc

            if date_str in seen_dates:
                raise ValueError(f"Duplicate trading date {date_str!r} in {snapshot_csv}")
            seen_dates.add(date_str)

            values: list[float] = []
            for ticker in TICKERS:
                raw_val = (row.get(ticker) or "").strip()
                try:
                    val = float(raw_val)
                except ValueError as exc:
                    raise ValueError(
                        f"Invalid price {raw_val!r} for {ticker} on {date_str}"
                    ) from exc
                if not math.isfinite(val) or val <= 0.0:
                    raise ValueError(
                        f"Non-finite or non-positive price {val} for {ticker} on {date_str}"
                    )
                values.append(val)
            records.append((date_str, values))

    if len(records) < MIN_CACHED_TRADING_DAYS:
        raise ValueError(
            f"IDX snapshot CSV has insufficient rows ({len(records)} < {MIN_CACHED_TRADING_DAYS})"
        )

    records.sort(key=lambda item: item[0])
    dates = [item[0] for item in records]
    prices_matrix = np.array([item[1] for item in records], dtype=np.float64)
    return dates, list(TICKERS), prices_matrix


def load_idx_prices(
    snapshot_csv: Path,
    allow_network: bool = True,
) -> tuple[list[str], list[str], np.ndarray, str]:
    """Load aligned 3-year daily IDX prices from Yahoo Finance or cached CSV fallback."""
    target_csv = Path(snapshot_csv)
    if allow_network:
        try:
            dates, tickers, prices_matrix = _fetch_live_idx_prices()
        except _NETWORK_EXCEPTIONS:
            dates, tickers, prices_matrix = _read_snapshot_csv(target_csv)
            return dates, tickers, prices_matrix, "cached_idx_snapshot"

        _write_snapshot_csv(target_csv, dates, prices_matrix)
        return dates, tickers, prices_matrix, "live_yahoo_idx"

    dates, tickers, prices_matrix = _read_snapshot_csv(target_csv)
    return dates, tickers, prices_matrix, "cached_idx_snapshot"
