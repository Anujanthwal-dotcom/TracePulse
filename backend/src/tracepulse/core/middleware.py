"""FastAPI middleware and global exception handlers migrated from NestJS setup."""

import re
import time
from datetime import UTC, datetime
from uuid import uuid4

from fastapi import FastAPI, HTTPException, Request
from fastapi.exceptions import RequestValidationError
from fastapi.responses import JSONResponse
from starlette.middleware.base import BaseHTTPMiddleware, RequestResponseEndpoint
from starlette.responses import Response

from tracepulse.config.logging import get_correlation_id, get_logger, log_context
from tracepulse.core.constants import CORRELATION_ID_HEADER
from tracepulse.core.exceptions import TracePulseError
from tracepulse.schemas.common import ApiErrorPayload

logger = get_logger("tracepulse.http")
_SAFE_CORRELATION_ID_RE = re.compile(r"^[a-zA-Z0-9._-]{8,128}$")


class CorrelationAndLoggingMiddleware(BaseHTTPMiddleware):
    """Attach correlation IDs, log HTTP requests, and inject security headers."""

    async def dispatch(
        self,
        request: Request,
        call_next: RequestResponseEndpoint,
    ) -> Response:
        raw_corr = request.headers.get(CORRELATION_ID_HEADER, "").strip()
        correlation_id = raw_corr if _SAFE_CORRELATION_ID_RE.match(raw_corr) else str(uuid4())
        request.state.correlation_id = correlation_id
        started = time.perf_counter()

        with log_context(correlation_id=correlation_id):
            response = await call_next(request)
            duration_ms = round((time.perf_counter() - started) * 1000, 2)
            logger.info(
                "HTTP request",
                extra={
                    "method": request.method,
                    "path": request.url.path,
                    "status_code": response.status_code,
                    "duration_ms": duration_ms,
                },
            )
            response.headers[CORRELATION_ID_HEADER] = correlation_id
            response.headers.setdefault("X-Content-Type-Options", "nosniff")
            response.headers.setdefault("X-Frame-Options", "DENY")
            return response


def _build_error_response(
    request: Request,
    *,
    status_code: int,
    error: str,
    message: str,
    details: list[str] | None = None,
) -> JSONResponse:
    corr_id = getattr(request.state, "correlation_id", None) or get_correlation_id()
    payload = ApiErrorPayload(
        status_code=status_code,
        error=error,
        message=message,
        details=details,
        correlation_id=corr_id,
        timestamp=datetime.now(tz=UTC).isoformat(),
        path=request.url.path,
    )
    return JSONResponse(
        status_code=status_code,
        content=payload.model_dump(by_alias=True, exclude_none=True),
    )


def register_exception_handlers(app: FastAPI, *, is_production: bool) -> None:
    """Register uniform exception handlers across all API endpoints."""

    @app.exception_handler(TracePulseError)
    async def tracepulse_error_handler(request: Request, exc: TracePulseError) -> JSONResponse:
        details = exc.details if isinstance(exc.details, list) else None
        return _build_error_response(
            request,
            status_code=exc.status_code,
            error=exc.error_code,
            message=exc.message,
            details=details,
        )

    @app.exception_handler(RequestValidationError)
    async def validation_error_handler(
        request: Request,
        exc: RequestValidationError,
    ) -> JSONResponse:
        details = [
            f"{'.'.join(str(loc) for loc in err.get('loc', []))}: {err.get('msg', 'Invalid')}"
            for err in exc.errors()
        ]
        return _build_error_response(
            request,
            status_code=422,
            error="Validation Error",
            message="Validation failed",
            details=details,
        )

    @app.exception_handler(HTTPException)
    async def http_exception_handler(request: Request, exc: HTTPException) -> JSONResponse:
        return _build_error_response(
            request,
            status_code=exc.status_code,
            error="HTTP Error",
            message=str(exc.detail),
        )

    @app.exception_handler(Exception)
    async def unhandled_exception_handler(request: Request, exc: Exception) -> JSONResponse:
        logger.exception("Unhandled server exception", extra={"path": request.url.path})
        message = "Internal server error" if is_production else str(exc)
        return _build_error_response(
            request,
            status_code=500,
            error="Internal Server Error",
            message=message,
        )
