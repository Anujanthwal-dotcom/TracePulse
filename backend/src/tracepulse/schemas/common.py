"""Common Pydantic schemas, camelCase base model, pagination, and health responses."""

from pydantic import BaseModel, ConfigDict
from pydantic.alias_generators import to_camel


class CamelSchema(BaseModel):
    """Base schema supporting Python snake_case attributes and camelCase JSON."""

    model_config = ConfigDict(
        alias_generator=to_camel,
        populate_by_name=True,
        from_attributes=True,
    )


class PaginationMeta(CamelSchema):
    page: int
    limit: int
    total: int
    total_pages: int


class PaginatedResponse[T](CamelSchema):
    data: list[T]
    meta: PaginationMeta


class ApiErrorPayload(CamelSchema):
    status_code: int
    error: str
    message: str
    details: list[str] | None = None
    correlation_id: str | None = None
    timestamp: str
    path: str


class HealthCheckResponse(CamelSchema):
    status: str
    service: str
    timestamp: str


class ReadinessChecks(CamelSchema):
    postgres: str
    redis: str


class ReadinessCheckResponse(HealthCheckResponse):
    checks: ReadinessChecks
