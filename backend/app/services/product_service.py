"""Product queries and mutations for one event."""

from sqlalchemy import or_, select
from sqlalchemy.orm import Session

from app.models import Product
from app.schemas.product import ProductCreate, ProductUpdate
from app.services.event_service import EventService


class ProductService:
    @staticmethod
    def list(db: Session, event_id: str, owner_id: str, search: str | None = None) -> list[Product]:
        EventService.get_owned(db, event_id, owner_id)
        statement = select(Product).where(Product.event_id == event_id)
        if search and search.strip():
            pattern = f"%{search.strip().lower()}%"
            statement = statement.where(
                or_(Product.name.ilike(pattern), Product.company.ilike(pattern))
            )
        return list(db.scalars(statement.order_by(Product.created_at.asc())).all())

    @staticmethod
    def get_owned(db: Session, product_id: str, owner_id: str) -> Product:
        product = db.get(Product, product_id)
        if product is None:
            raise LookupError("Product not found.")
        EventService.get_owned(db, product.event_id, owner_id)
        return product

    @staticmethod
    def create(db: Session, event_id: str, owner_id: str, payload: ProductCreate) -> Product:
        EventService.get_owned(db, event_id, owner_id)
        product = Product(event_id=event_id, **payload.model_dump())
        db.add(product)
        db.commit()
        db.refresh(product)
        return product

    @staticmethod
    def update(db: Session, product_id: str, owner_id: str, payload: ProductUpdate) -> Product:
        product = ProductService.get_owned(db, product_id, owner_id)
        for field, value in payload.model_dump(exclude_unset=True).items():
            setattr(product, field, value)
        db.commit()
        db.refresh(product)
        return product

    @staticmethod
    def delete(db: Session, product_id: str, owner_id: str) -> None:
        product = ProductService.get_owned(db, product_id, owner_id)
        db.delete(product)
        db.commit()
