"""Security primitives: Argon2id password hashing, JWT tokens, and API key hashing."""

import hashlib
import secrets
from datetime import UTC, datetime, timedelta
from typing import Any
from uuid import UUID

import jwt
from argon2 import PasswordHasher
from argon2.exceptions import VerifyMismatchError

from tracepulse.common.normalization import parse_duration_seconds
from tracepulse.core.constants import API_KEY_PREFIX
from tracepulse.core.exceptions import UnauthorizedError

_password_hasher = PasswordHasher()


def hash_password(password: str) -> str:
    """Hash a plaintext password using Argon2id."""
    return _password_hasher.hash(password)


def verify_password(password_hash: str, password: str) -> bool:
    """Verify a plaintext password against an Argon2id hash."""
    try:
        return _password_hasher.verify(password_hash, password)
    except VerifyMismatchError:
        return False


def hash_token(token: str) -> str:
    """Compute SHA-256 hex digest for refresh tokens or API keys."""
    return hashlib.sha256(token.encode("utf-8")).hexdigest()


def generate_api_key() -> tuple[str, str, str]:
    """Return `(raw_key, key_prefix, key_hash)` for a newly issued telemetry API key."""
    random_part = secrets.token_urlsafe(32)
    raw_key = f"{API_KEY_PREFIX}{random_part}"
    prefix = raw_key[:16]
    return raw_key, prefix, hash_token(raw_key)


def create_access_token(
    *,
    user_id: UUID,
    email: str,
    secret: str,
    ttl: str,
) -> tuple[str, int]:
    """Sign a short-lived JWT access token and return `(token, expires_in_seconds)`."""
    ttl_seconds = max(1, parse_duration_seconds(ttl))
    now = datetime.now(tz=UTC)
    payload: dict[str, Any] = {
        "sub": str(user_id),
        "email": email,
        "type": "access",
        "iat": int(now.timestamp()),
        "exp": int((now + timedelta(seconds=ttl_seconds)).timestamp()),
    }
    token = jwt.encode(payload, secret, algorithm="HS256")
    return token, ttl_seconds


def create_refresh_token(
    *,
    user_id: UUID,
    jti: UUID,
    family_id: UUID,
    secret: str,
    ttl: str,
) -> tuple[str, datetime]:
    """Sign a rotating JWT refresh token and return `(token, expires_at)`."""
    ttl_seconds = max(1, parse_duration_seconds(ttl))
    now = datetime.now(tz=UTC)
    expires_at = now + timedelta(seconds=ttl_seconds)
    payload: dict[str, Any] = {
        "sub": str(user_id),
        "jti": str(jti),
        "familyId": str(family_id),
        "type": "refresh",
        "iat": int(now.timestamp()),
        "exp": int(expires_at.timestamp()),
    }
    token = jwt.encode(payload, secret, algorithm="HS256")
    return token, expires_at


def decode_access_token(token: str, secret: str) -> dict[str, Any]:
    """Decode and validate an access JWT."""
    try:
        payload = jwt.decode(token, secret, algorithms=["HS256"])
    except jwt.PyJWTError as exc:
        raise UnauthorizedError("Invalid or expired access token", cause=exc) from exc

    if payload.get("type") != "access" or not payload.get("sub"):
        raise UnauthorizedError("Invalid access token payload")
    return payload


def decode_refresh_token(token: str, secret: str) -> dict[str, Any]:
    """Decode and validate a refresh JWT."""
    try:
        payload = jwt.decode(token, secret, algorithms=["HS256"])
    except jwt.PyJWTError as exc:
        raise UnauthorizedError("Invalid or expired refresh token", cause=exc) from exc

    if (
        payload.get("type") != "refresh"
        or not payload.get("sub")
        or not payload.get("jti")
        or not payload.get("familyId")
    ):
        raise UnauthorizedError("Invalid refresh token")
    return payload
