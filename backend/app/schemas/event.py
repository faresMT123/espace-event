"""Event schemas."""

from datetime import date, datetime

from pydantic import BaseModel, ConfigDict, Field


class EventBase(BaseModel):
    name: str = Field(min_length=1, max_length=160)
    location: str | None = Field(default=None, max_length=200)
    description: str | None = None
    event_date: date | None = None


class EventCreate(EventBase):
    pass


class EventUpdate(BaseModel):
    name: str | None = Field(default=None, min_length=1, max_length=160)
    location: str | None = Field(default=None, max_length=200)
    description: str | None = None
    event_date: date | None = None


class EventRead(EventBase):
    model_config = ConfigDict(from_attributes=True)

    id: str
    created_at: datetime
    guest_count: int = 0
    present_count: int = 0
    absent_count: int = 0
    product_count: int = 0
