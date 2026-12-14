"""Product schemas."""

from datetime import datetime
from typing import Literal

from pydantic import BaseModel, ConfigDict, Field, field_validator

ProductStatusValue = Literal["delivered", "in_progress"]


class ProductBase(BaseModel):
    name: str = Field(min_length=1, max_length=160)
    quantity: int = Field(default=1, ge=0, le=1_000_000)
    company: str | None = Field(default=None, max_length=160)
    status: ProductStatusValue = "in_progress"

    @field_validator("company")
    @classmethod
    def strip_company(cls, value: str | None) -> str | None:
        if value is None:
            return None
        return value.strip() or None


class ProductCreate(ProductBase):
    pass


class ProductUpdate(BaseModel):
    name: str | None = Field(default=None, min_length=1, max_length=160)
    quantity: int | None = Field(default=None, ge=0, le=1_000_000)
    company: str | None = Field(default=None, max_length=160)
    status: ProductStatusValue = "in_progress"


class ProductRead(ProductBase):
    model_config = ConfigDict(from_attributes=True)

    id: str
    event_id: str
    created_at: datetime
