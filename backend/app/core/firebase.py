"""Optional Firebase Admin support.

The API works without Firebase: it then uses the local login tokens.
When `FIREBASE_CREDENTIALS` points to a service account file, the API also
accepts Firebase ID tokens sent by the web app.
"""

import json
import logging
from functools import lru_cache
from pathlib import Path
from typing import Any

from app.core.config import BASE_DIR, settings

logger = logging.getLogger(__name__)


@lru_cache(maxsize=1)
def _firebase_app() -> Any | None:
    if not settings.firebase_credentials:
        return None
    try:
        import firebase_admin
        from firebase_admin import credentials
    except ImportError:
        logger.warning("firebase-admin is not installed: Firebase tokens are rejected.")
        return None

    try:
        if firebase_admin._apps:  # already initialized
            return firebase_admin.get_app()
        raw = settings.firebase_credentials.strip()
        if raw.startswith("{"):
            # Hosted platforms (Vercel) cannot ship the file: read the JSON itself.
            cred = credentials.Certificate(json.loads(raw))
        else:
            path = Path(raw)
            if not path.is_absolute():
                path = BASE_DIR / path
            cred = credentials.Certificate(str(path))
        return firebase_admin.initialize_app(cred)
    except Exception as error:  # noqa: BLE001 - startup must not crash
        logger.warning("Firebase initialization failed: %s", error)
        return None


def is_enabled() -> bool:
    return _firebase_app() is not None


def verify_firebase_token(token: str) -> dict[str, Any] | None:
    """Verify a Firebase ID token. Returns None when Firebase is not enabled."""
    if token.count(".") != 2:  # local tokens have two parts, JWTs have three
        return None
    if _firebase_app() is None:
        return None
    try:
        from firebase_admin import auth

        return auth.verify_id_token(token)
    except Exception as error:  # noqa: BLE001
        logger.info("Rejected Firebase token: %s", error)
        return None
