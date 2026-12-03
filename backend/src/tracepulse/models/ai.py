"""SQLAlchemy ORM models for AI investigation requests and background processing events."""

from datetime import datetime
from uuid import UUID

from sqlalchemy import DateTime, ForeignKey, Index, String, Text, Uuid
from sqlalchemy.orm import Mapped, mapped_column

from tracepulse.core.constants import InvestigationStatus, ProcessingStatus
from tracepulse.database.base import Base, JSONType, TimestampMixin, UUIDPrimaryKeyMixin


class AiInvestigationRequest(Base, UUIDPrimaryKeyMixin, TimestampMixin):
    __tablename__ = "ai_investigation_requests"
    __table_args__ = (
        Index("ix_ai_investigations_org_created", "organization_id", "created_at"),
        Index("ix_ai_investigations_user_created", "user_id", "created_at"),
        Index("ix_ai_investigations_status", "status"),
    )

    organization_id: Mapped[UUID] = mapped_column(
        Uuid(as_uuid=True),
        ForeignKey("organizations.id", ondelete="CASCADE"),
        nullable=False,
    )
    user_id: Mapped[UUID] = mapped_column(
        Uuid(as_uuid=True),
        ForeignKey("users.id", ondelete="CASCADE"),
        nullable=False,
    )
    incident_id: Mapped[UUID | None] = mapped_column(
        Uuid(as_uuid=True),
        ForeignKey("incidents.id", ondelete="SET NULL"),
        nullable=True,
    )
    question: Mapped[str] = mapped_column(Text, nullable=False)
    status: Mapped[str] = mapped_column(
        String(32),
        default=InvestigationStatus.PENDING.value,
        nullable=False,
    )
    correlation_id: Mapped[str | None] = mapped_column(String(128), nullable=True)
    answer_summary: Mapped[str | None] = mapped_column(Text, nullable=True)
    evidence_summary: Mapped[str | None] = mapped_column(Text, nullable=True)
    result_data: Mapped[dict[str, object] | None] = mapped_column(JSONType, nullable=True)
    error_message: Mapped[str | None] = mapped_column(Text, nullable=True)
    completed_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True), nullable=True)


class ProcessingEvent(Base, UUIDPrimaryKeyMixin, TimestampMixin):
    __tablename__ = "processing_events"
    __table_args__ = (
        Index("ix_processing_events_status_created", "status", "created_at"),
        Index("ix_processing_events_type", "event_type"),
    )

    event_type: Mapped[str] = mapped_column(String(64), nullable=False)
    status: Mapped[str] = mapped_column(
        String(32),
        default=ProcessingStatus.PENDING.value,
        nullable=False,
    )
    payload_reference: Mapped[str] = mapped_column(String(512), nullable=False)
    correlation_id: Mapped[str | None] = mapped_column(String(128), nullable=True)
    error_message: Mapped[str | None] = mapped_column(Text, nullable=True)
    processed_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True), nullable=True)
