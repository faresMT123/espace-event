"""Event queries, always scoped to the owner."""

from sqlalchemy import func, select
from sqlalchemy.orm import Session

from app.models import Event, Guest, Product
from app.schemas.event import EventCreate, EventRead, EventUpdate


def _to_read(db: Session, event: Event) -> EventRead:
    guest_total = db.scalar(
        select(func.count(Guest.id)).where(Guest.event_id == event.id)
    ) or 0
    present = db.scalar(
        select(func.count(Guest.id)).where(Guest.event_id == event.id, Guest.status == "present")
    ) or 0
    absent = db.scalar(
        select(func.count(Guest.id)).where(Guest.event_id == event.id, Guest.status == "absent")
    ) or 0
    products = db.scalar(
        select(func.count(Product.id)).where(Product.event_id == event.id)
    ) or 0
    return EventRead(
        id=event.id,
        name=event.name,
        location=event.location,
        description=event.description,
        event_date=event.event_date,
        created_at=event.created_at,
        guest_count=guest_total,
        present_count=present,
        absent_count=absent,
        product_count=products,
    )


class EventService:
    @staticmethod
    def list_for_owner(db: Session, owner_id: str) -> list[EventRead]:
        events = db.scalars(
            select(Event)
            .where(Event.owner_id == owner_id)
            .order_by(Event.event_date.is_(None), Event.event_date.desc(), Event.created_at.desc())
        ).all()
        return [_to_read(db, event) for event in events]

    @staticmethod
    def get_owned(db: Session, event_id: str, owner_id: str) -> Event:
        event = db.scalar(
            select(Event).where(Event.id == event_id, Event.owner_id == owner_id)
        )
        if event is None:
            raise LookupError("Event not found.")
        return event

    @staticmethod
    def read(db: Session, event_id: str, owner_id: str) -> EventRead:
        return _to_read(db, EventService.get_owned(db, event_id, owner_id))

    @staticmethod
    def create(db: Session, owner_id: str, payload: EventCreate) -> EventRead:
        event = Event(owner_id=owner_id, **payload.model_dump())
        db.add(event)
        db.commit()
        db.refresh(event)
        return _to_read(db, event)

    @staticmethod
    def update(db: Session, event_id: str, owner_id: str, payload: EventUpdate) -> EventRead:
        event = EventService.get_owned(db, event_id, owner_id)
        for field, value in payload.model_dump(exclude_unset=True).items():
            setattr(event, field, value)
        db.commit()
        db.refresh(event)
        return _to_read(db, event)

    @staticmethod
    def delete(db: Session, event_id: str, owner_id: str) -> None:
        event = EventService.get_owned(db, event_id, owner_id)
        db.delete(event)
        db.commit()
