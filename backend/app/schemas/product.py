"""Product schemas."""

from datetime import datetime
from typing import Literal

from pydantic import BaseModel, ConfigDict, Field, field_validator

ProductStatusValue = Literal["discussion", "in_progress", "production_done", "delivered"]


class ProductBase(BaseModel):
    name: str = Field(min_length=1, max_length=160)
    quantity: int = Field(default=1, ge=0, le=1_000_000)
    company: str | None = Field(default=None, max_length=160)
    description: str | None = Field(default=None, max_length=2000)
    price: float | None = Field(default=None, ge=0, le=1_000_000_000)
    status: ProductStatusValue = "discussion"

    @field_validator("company", "description")
    @classmethod
    def strip_optional_text(cls, value: str | None) -> str | None:
        if value is None:
            return None
        return value.strip() or None


class ProductCreate(ProductBase):
    pass


class ProductUpdate(BaseModel):
    name: str | None = Field(default=None, min_length=1, max_length=160)
    quantity: int | None = Field(default=None, ge=0, le=1_000_000)
    company: str | None = Field(default=None, max_length=160)
    description: str | None = Field(default=None, max_length=2000)
    price: float | None = Field(default=None, ge=0, le=1_000_000_000)
    status: ProductStatusValue | None = None

    @field_validator("company", "description")
    @classmethod
    def strip_optional_text(cls, value: str | None) -> str | None:
        if value is None:
            return None
        return value.strip() or None


class ProductRead(ProductBase):
    model_config = ConfigDict(from_attributes=True)

    id: str
    event_id: str
    created_at: datetime
