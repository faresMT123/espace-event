"""FastAPI entry point."""

from contextlib import asynccontextmanager

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.api.v1.router import api_router
from app.core.config import settings
from app.core.firebase import is_enabled as firebase_enabled
from app.db.base import Base
from app.db.migrations import (
    ensure_product_description_column,
    ensure_product_price_column,
    ensure_product_status_column,
)
from app.db.seed import seed_demo_data
from app.db.session import engine
from app import models  # noqa: F401  (register metadata before create_all)


@asynccontextmanager
async def lifespan(_: FastAPI):
    Base.metadata.create_all(bind=engine)
    ensure_product_status_column(engine)
    ensure_product_description_column(engine)
    ensure_product_price_column(engine)
    seed_demo_data()
    yield


app = FastAPI(title=settings.app_name, version=settings.version, lifespan=lifespan)

app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.cors_origins,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(api_router, prefix=settings.api_v1_prefix)


@app.get("/health", tags=["system"])
def health() -> dict[str, object]:
    return {
        "status": "ok",
        "version": settings.version,
        "firebase_auth": firebase_enabled(),
    }
