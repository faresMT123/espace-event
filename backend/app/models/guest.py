"""Guest of an event."""

from datetime import datetime
from enum import Enum
from uuid import uuid4

from sqlalchemy import DateTime, ForeignKey, JSON, String
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.db.base import Base
from app.models.user import utcnow


class GuestStatus(str, Enum):
    """Attendance. `None` means "not decided yet"."""

    present = "present"
    absent = "absent"


class Guest(Base):
    __tablename__ = "guests"

    id: Mapped[str] = mapped_column(String(36), primary_key=True, default=lambda: str(uuid4()))
    event_id: Mapped[str] = mapped_column(
        String(36), ForeignKey("events.id", ondelete="CASCADE"), index=True, nullable=False
    )
    last_name: Mapped[str | None] = mapped_column(String(120), nullable=True)
    first_name: Mapped[str | None] = mapped_column(String(120), nullable=True)
    email: Mapped[str | None] = mapped_column(String(255), nullable=True)
    phone: Mapped[str | None] = mapped_column(String(40), nullable=True)
    company: Mapped[str | None] = mapped_column(String(160), nullable=True)
    job_title: Mapped[str | None] = mapped_column(String(160), nullable=True)
    status: Mapped[str | None] = mapped_column(String(10), nullable=True)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utcnow)

    event = relationship("Event", back_populates="guests")
    import_data: Mapped["GuestImportData | None"] = relationship(
        back_populates="guest", cascade="all, delete-orphan", uselist=False
    )

    @property
    def source_data(self) -> list[dict[str, str | None]] | None:
        return self.import_data.cells if self.import_data else None


class GuestImportData(Base):
    __tablename__ = "guest_import_data"

    guest_id: Mapped[str] = mapped_column(
        String(36), ForeignKey("guests.id", ondelete="CASCADE"), primary_key=True
    )
    cells: Mapped[list[dict[str, str | None]]] = mapped_column(JSON, nullable=False)

    guest: Mapped[Guest] = relationship(back_populates="import_data")
