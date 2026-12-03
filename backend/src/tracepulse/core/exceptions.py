"""Structured exception hierarchy for TracePulse API and background workers."""

from typing import Any


class TracePulseError(Exception):
    """Base exception for all TracePulse backend failures."""

    default_retryable: bool = False
    default_error_code: str = "TRACEPULSE_ERROR"
    status_code: int = 500

    def __init__(
        self,
        message: str,
        *,
        retryable: bool | None = None,
        error_code: str | None = None,
        status_code: int | None = None,
        details: dict[str, Any] | list[str] | None = None,
        cause: BaseException | None = None,
    ) -> None:
        super().__init__(message)
        self.message = message
        self.retryable = self.default_retryable if retryable is None else retryable
        self.error_code = error_code or self.default_error_code
        if status_code is not None:
            self.status_code = status_code
        self.details = details
        self.cause = cause
        if cause is not None:
            self.__cause__ = cause

    def __str__(self) -> str:
        return f"[{self.error_code}] {self.message}"


class ConfigurationError(TracePulseError):
    default_error_code = "CONFIGURATION_ERROR"
    status_code = 500


class BadRequestError(TracePulseError):
    default_error_code = "BAD_REQUEST"
    status_code = 400


class UnauthorizedError(TracePulseError):
    default_error_code = "UNAUTHORIZED"
    status_code = 401


class ForbiddenError(TracePulseError):
    default_error_code = "FORBIDDEN"
    status_code = 403


class NotFoundError(TracePulseError):
    default_error_code = "NOT_FOUND"
    status_code = 404


class ConflictError(TracePulseError):
    default_error_code = "CONFLICT"
    status_code = 409


class StorageError(TracePulseError):
    default_retryable = True
    default_error_code = "STORAGE_ERROR"
    status_code = 503


class MessagingError(TracePulseError):
    default_retryable = True
    default_error_code = "MESSAGING_ERROR"
    status_code = 503


class AIProcessingError(TracePulseError):
    default_retryable = True
    default_error_code = "AI_PROCESSING_ERROR"
    status_code = 502


class TelemetryValidationError(BadRequestError):
    default_error_code = "TELEMETRY_VALIDATION_ERROR"


def is_retryable_error(exc: BaseException) -> bool:
    """Return True when an error represents a transient, retryable failure."""
    if isinstance(exc, TracePulseError):
        return exc.retryable
    return False
