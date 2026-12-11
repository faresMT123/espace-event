"""Pydantic schemas shared by the API."""

from app.schemas.auth import LoginRequest, TokenResponse, UserRead
from app.schemas.event import EventCreate, EventRead, EventUpdate
from app.schemas.guest import GuestCreate, GuestRead, GuestUpdate
from app.schemas.product import ProductCreate, ProductRead, ProductUpdate

__all__ = [
    "LoginRequest",
    "TokenResponse",
    "UserRead",
    "EventCreate",
    "EventRead",
    "EventUpdate",
    "GuestCreate",
    "GuestRead",
    "GuestUpdate",
    "ProductCreate",
    "ProductRead",
    "ProductUpdate",
]
