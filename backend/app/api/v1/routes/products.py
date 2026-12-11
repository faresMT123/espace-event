"""Product routes."""

from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy.orm import Session

from app.api.deps import get_current_user
from app.db.session import get_db
from app.models import User
from app.schemas.product import ProductCreate, ProductRead, ProductUpdate
from app.services.product_service import ProductService

router = APIRouter(tags=["products"])


def _not_found(error: LookupError) -> HTTPException:
    return HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail=str(error))


@router.get("/events/{event_id}/products", response_model=list[ProductRead])
def list_products(
    event_id: str,
    q: str | None = Query(default=None, max_length=120),
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
) -> list[ProductRead]:
    try:
        return ProductService.list(db, event_id, current_user.id, q)
    except LookupError as error:
        raise _not_found(error) from error


@router.post(
    "/events/{event_id}/products",
    response_model=ProductRead,
    status_code=status.HTTP_201_CREATED,
)
def create_product(
    event_id: str,
    payload: ProductCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
) -> ProductRead:
    try:
        return ProductService.create(db, event_id, current_user.id, payload)
    except LookupError as error:
        raise _not_found(error) from error


@router.patch("/products/{product_id}", response_model=ProductRead)
def update_product(
    product_id: str,
    payload: ProductUpdate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
) -> ProductRead:
    try:
        return ProductService.update(db, product_id, current_user.id, payload)
    except LookupError as error:
        raise _not_found(error) from error


@router.delete("/products/{product_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_product(
    product_id: str,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
) -> None:
    try:
        ProductService.delete(db, product_id, current_user.id)
    except LookupError as error:
        raise _not_found(error) from error
