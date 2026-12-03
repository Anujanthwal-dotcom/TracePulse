"""Pagination calculation and envelope helpers."""

import math

from tracepulse.schemas.common import PaginatedResponse, PaginationMeta


def get_pagination_offset(page: int = 1, limit: int = 20) -> tuple[int, int]:
    safe_page = max(1, page)
    safe_limit = min(max(1, limit), 200)
    return (safe_page - 1) * safe_limit, safe_limit


def build_paginated_response[T](
    items: list[T],
    *,
    total: int,
    page: int,
    limit: int,
) -> PaginatedResponse[T]:
    safe_page = max(1, page)
    safe_limit = min(max(1, limit), 200)
    total_pages = max(1, math.ceil(total / safe_limit)) if total > 0 else 1
    return PaginatedResponse(
        data=items,
        meta=PaginationMeta(
            page=safe_page,
            limit=safe_limit,
            total=total,
            total_pages=total_pages,
        ),
    )
