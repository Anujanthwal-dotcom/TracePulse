"""String, slug, email, and duration normalization helpers."""

import re


def normalize_email(email: str) -> str:
    return email.strip().lower()


def normalize_identifier(value: str) -> str:
    cleaned = re.sub(r"[^a-z0-9]+", "-", value.strip().lower())
    return cleaned.strip("-")


def normalize_slug(value: str) -> str:
    return normalize_identifier(value)


def parse_duration_seconds(duration: str) -> int:
    match = re.fullmatch(r"(\d+)(ms|s|m|h|d)", duration.strip(), flags=re.IGNORECASE)
    if not match:
        raise ValueError(f"Invalid duration string: {duration}")
    amount = int(match.group(1))
    unit = match.group(2).lower()
    multipliers = {
        "ms": 0.001,
        "s": 1,
        "m": 60,
        "h": 3600,
        "d": 86400,
    }
    return max(1, int(amount * multipliers[unit]))
