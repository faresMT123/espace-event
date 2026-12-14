"""Guest schemas. Every field except the id is optional."""

from datetime import datetime
from typing import Literal

from pydantic import BaseModel, ConfigDict, Field, field_validator

GuestStatusValue = Literal["present", "absent"]


def _clean(value: str | None) -> str | None:
    if value is None:
        return None
    value = value.strip()
    return value or None


class GuestBase(BaseModel):
    last_name: str | None = Field(default=None, max_length=120)
    first_name: str | None = Field(default=None, max_length=120)
    email: str | None = Field(default=None, max_length=255)
    phone: str | None = Field(default=None, max_length=40)
    company: str | None = Field(default=None, max_length=160)
    job_title: str | None = Field(default=None, max_length=160)
    status: GuestStatusValue | None = None

    @field_validator("last_name", "first_name", "email", "phone", "company", "job_title")
    @classmethod
    def strip_text(cls, value: str | None) -> str | None:
        return _clean(value)


class GuestCreate(GuestBase):
    pass


class GuestUpdate(BaseModel):
    last_name: str | None = Field(default=None, max_length=120)
    first_name: str | None = Field(default=None, max_length=120)
    email: str | None = Field(default=None, max_length=255)
    phone: str | None = Field(default=None, max_length=40)
    company: str | None = Field(default=None, max_length=160)
    job_title: str | None = Field(default=None, max_length=160)
    status: GuestStatusValue | None = None

    @field_validator("last_name", "first_name", "email", "phone", "company", "job_title")
    @classmethod
    def strip_text(cls, value: str | None) -> str | None:
        return _clean(value)


class GuestImportCell(BaseModel):
    header: str = Field(max_length=512)
    value: str | None = Field(default=None, max_length=32767)


class GuestRead(GuestBase):
    model_config = ConfigDict(from_attributes=True)

    id: str
    event_id: str
    created_at: datetime
    source_data: list[GuestImportCell] | None = None


class GuestImportRow(BaseModel):
    first_name: str | None = Field(default=None, max_length=120)
    last_name: str | None = Field(default=None, max_length=120)
    email: str | None = Field(default=None, max_length=255)
    phone: str | None = Field(default=None, max_length=40)
    company: str | None = Field(default=None, max_length=160)
    job_title: str | None = Field(default=None, max_length=160)
    source_data: list[GuestImportCell] = Field(min_length=1, max_length=100)


class GuestImportRequest(BaseModel):
    rows: list[GuestImportRow] = Field(min_length=1, max_length=2000)


class GuestImportResult(BaseModel):
    imported_count: int
