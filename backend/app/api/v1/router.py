"""Aggregated v1 router."""

from fastapi import APIRouter

from app.api.v1.routes import auth, events, guests, products

api_router = APIRouter()
api_router.include_router(auth.router)
api_router.include_router(events.router)
api_router.include_router(guests.router)
api_router.include_router(products.router)
