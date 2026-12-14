"""Guest queries and mutations for one event."""

from sqlalchemy import or_, select
from sqlalchemy.orm import Session, selectinload

from app.models import Guest, GuestImportData
from app.schemas.guest import GuestCreate, GuestImportRequest, GuestUpdate
from app.services.event_service import EventService


class GuestService:
    @staticmethod
    def list(db: Session, event_id: str, owner_id: str, search: str | None = None) -> list[Guest]:
        EventService.get_owned(db, event_id, owner_id)  # ownership check
        statement = (
            select(Guest)
            .options(selectinload(Guest.import_data))
            .where(Guest.event_id == event_id)
        )
        if search and search.strip():
            pattern = f"%{search.strip().lower()}%"
            statement = statement.where(
                or_(
                    Guest.last_name.ilike(pattern),
                    Guest.first_name.ilike(pattern),
                    Guest.company.ilike(pattern),
                    Guest.job_title.ilike(pattern),
                )
            )
        statement = statement.order_by(
            Guest.last_name.is_(None), Guest.last_name.asc(), Guest.first_name.asc()
        )
        return list(db.scalars(statement).all())

    @staticmethod
    def get_owned(db: Session, guest_id: str, owner_id: str) -> Guest:
        guest = db.get(Guest, guest_id)
        if guest is None:
            raise LookupError("Guest not found.")
        EventService.get_owned(db, guest.event_id, owner_id)
        return guest

    @staticmethod
    def create(db: Session, event_id: str, owner_id: str, payload: GuestCreate) -> Guest:
        EventService.get_owned(db, event_id, owner_id)
        guest = Guest(event_id=event_id, **payload.model_dump())
        db.add(guest)
        db.commit()
        db.refresh(guest)
        return guest

    @staticmethod
    def import_rows(
        db: Session, event_id: str, owner_id: str, payload: GuestImportRequest
    ) -> int:
        EventService.get_owned(db, event_id, owner_id)
        for row in payload.rows:
            guest = Guest(
                event_id=event_id,
                first_name=row.first_name,
                last_name=row.last_name,
                email=row.email,
                phone=row.phone,
                company=row.company,
                job_title=row.job_title,
                import_data=GuestImportData(
                    cells=[cell.model_dump() for cell in row.source_data]
                ),
            )
            db.add(guest)
        db.commit()
        return len(payload.rows)

    @staticmethod
    def update(db: Session, guest_id: str, owner_id: str, payload: GuestUpdate) -> Guest:
        guest = GuestService.get_owned(db, guest_id, owner_id)
        for field, value in payload.model_dump(exclude_unset=True).items():
            setattr(guest, field, value)
        db.commit()
        db.refresh(guest)
        return guest

    @staticmethod
    def delete(db: Session, guest_id: str, owner_id: str) -> None:
        guest = GuestService.get_owned(db, guest_id, owner_id)
        db.delete(guest)
        db.commit()
