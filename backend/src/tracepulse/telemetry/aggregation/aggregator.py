"""Polars-backed analytical aggregations for service latency and error rates."""

from typing import Any

import polars as pl


def compute_service_latency_rollups(spans: list[dict[str, Any]]) -> list[dict[str, Any]]:
    """Aggregate span durations and error rates per service using Polars."""
    if not spans:
        return []

    df = pl.DataFrame(spans)
    grouped = (
        df.group_by("service_name")
        .agg(
            pl.len().alias("span_count"),
            (pl.col("status_code") == "ERROR").sum().alias("error_count"),
            pl.col("duration_ms").quantile(0.50).alias("p50_latency_ms"),
            pl.col("duration_ms").quantile(0.95).alias("p95_latency_ms"),
            pl.col("duration_ms").quantile(0.99).alias("p99_latency_ms"),
        )
        .with_columns(
            (pl.col("error_count") / pl.col("span_count") * 100.0).round(2).alias("error_rate")
        )
        .sort("service_name")
    )
    return grouped.to_dicts()
