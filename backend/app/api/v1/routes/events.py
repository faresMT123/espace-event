"""Event routes."""

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session

from app.api.deps import get_current_user
from app.db.session import get_db
from app.models import User
from app.schemas.event import EventCreate, EventRead, EventUpdate
from app.services.event_service import EventService

router = APIRouter(prefix="/events", tags=["events"])


def _not_found(error: LookupError) -> HTTPException:
    return HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail=str(error))


@router.get("", response_model=list[EventRead])
def list_events(
    db: Session = Depends(get_db), current_user: User = Depends(get_current_user)
) -> list[EventRead]:
    return EventService.list_for_owner(db, current_user.id)


@router.post("", response_model=EventRead, status_code=status.HTTP_201_CREATED)
def create_event(
    payload: EventCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
) -> EventRead:
    return EventService.create(db, current_user.id, payload)


@router.get("/{event_id}", response_model=EventRead)
def read_event(
    event_id: str,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
) -> EventRead:
    try:
        return EventService.read(db, event_id, current_user.id)
    except LookupError as error:
        raise _not_found(error) from error


@router.patch("/{event_id}", response_model=EventRead)
def update_event(
    event_id: str,
    payload: EventUpdate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
) -> EventRead:
    try:
        return EventService.update(db, event_id, current_user.id, payload)
    except LookupError as error:
        raise _not_found(error) from error


@router.delete("/{event_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_event(
    event_id: str,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
) -> None:
    try:
        EventService.delete(db, event_id, current_user.id)
    except LookupError as error:
        raise _not_found(error) from error
