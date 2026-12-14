"""Guest routes (list, create under an event, update and delete by id)."""

from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy.orm import Session

from app.api.deps import get_current_user
from app.db.session import get_db
from app.models import User
from app.schemas.guest import (
    GuestCreate,
    GuestImportRequest,
    GuestImportResult,
    GuestRead,
    GuestUpdate,
)
from app.services.guest_service import GuestService

router = APIRouter(tags=["guests"])


def _not_found(error: LookupError) -> HTTPException:
    return HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail=str(error))


@router.get("/events/{event_id}/guests", response_model=list[GuestRead])
def list_guests(
    event_id: str,
    q: str | None = Query(default=None, max_length=120, description="Search name, company or role"),
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
) -> list[GuestRead]:
    try:
        return GuestService.list(db, event_id, current_user.id, q)
    except LookupError as error:
        raise _not_found(error) from error


@router.post(
    "/events/{event_id}/guests",
    response_model=GuestRead,
    status_code=status.HTTP_201_CREATED,
)
def create_guest(
    event_id: str,
    payload: GuestCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
) -> GuestRead:
    try:
        return GuestService.create(db, event_id, current_user.id, payload)
    except LookupError as error:
        raise _not_found(error) from error


@router.post(
    "/events/{event_id}/guests/import",
    response_model=GuestImportResult,
    status_code=status.HTTP_201_CREATED,
)
def import_guests(
    event_id: str,
    payload: GuestImportRequest,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
) -> GuestImportResult:
    try:
        imported_count = GuestService.import_rows(db, event_id, current_user.id, payload)
        return GuestImportResult(imported_count=imported_count)
    except LookupError as error:
        raise _not_found(error) from error


@router.patch("/guests/{guest_id}", response_model=GuestRead)
def update_guest(
    guest_id: str,
    payload: GuestUpdate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
) -> GuestRead:
    try:
        return GuestService.update(db, guest_id, current_user.id, payload)
    except LookupError as error:
        raise _not_found(error) from error


@router.delete("/guests/{guest_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_guest(
    guest_id: str,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
) -> None:
    try:
        GuestService.delete(db, guest_id, current_user.id)
    except LookupError as error:
        raise _not_found(error) from error
