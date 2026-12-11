"""Application settings, read from environment variables."""

import os
from pathlib import Path

from dotenv import load_dotenv

BASE_DIR = Path(__file__).resolve().parents[2]

# Read backend/.env when the process starts (real environment variables win).
load_dotenv(BASE_DIR / ".env")


class Settings:
    """Plain settings object. Values come from the environment (or defaults)."""

    app_name: str = "Espace Evenement API"
    api_v1_prefix: str = "/api/v1"
    version: str = "1.0.0"

    database_url: str = os.getenv("DATABASE_URL", f"sqlite:///{(BASE_DIR / 'app.db').as_posix()}")
    secret_key: str = os.getenv("SECRET_KEY", "dev-secret-change-me")
    access_token_ttl_minutes: int = int(os.getenv("ACCESS_TOKEN_TTL_MINUTES", "10080"))

    cors_origins: list[str] = [
        origin.strip()
        for origin in os.getenv(
            "CORS_ORIGINS", "http://localhost:5173,http://127.0.0.1:5173"
        ).split(",")
        if origin.strip()
    ]

    firebase_credentials: str = os.getenv("FIREBASE_CREDENTIALS", "")

    # Demo account and sample data. Turn it off in production.
    seed_demo: bool = os.getenv("SEED_DEMO", "true").strip().lower() in {"1", "true", "yes"}

    @property
    def is_sqlite(self) -> bool:
        return self.database_url.startswith("sqlite")


settings = Settings()
