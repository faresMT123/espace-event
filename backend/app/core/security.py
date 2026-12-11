"""Password hashing (PBKDF2-SHA256) and signed access tokens (HMAC-SHA256).

No third-party cryptography dependency: the standard library is enough for
this project and keeps the install small.
"""

import base64
import hashlib
import hmac
import json
import secrets
import time
from typing import Any

from app.core.config import settings

_PBKDF2_ROUNDS = 120_000


def hash_password(password: str) -> str:
    """Return a salted hash, stored as `pbkdf2_sha256$salt$hash`."""
    salt = secrets.token_bytes(16)
    digest = hashlib.pbkdf2_hmac("sha256", password.encode("utf-8"), salt, _PBKDF2_ROUNDS)
    return f"pbkdf2_sha256${salt.hex()}${digest.hex()}"


def verify_password(password: str, stored_hash: str | None) -> bool:
    """Check a plain password against a stored hash."""
    if not stored_hash:
        return False
    try:
        algorithm, salt_hex, digest_hex = stored_hash.split("$")
    except ValueError:
        return False
    if algorithm != "pbkdf2_sha256":
        return False
    digest = hashlib.pbkdf2_hmac(
        "sha256", password.encode("utf-8"), bytes.fromhex(salt_hex), _PBKDF2_ROUNDS
    )
    return hmac.compare_digest(digest.hex(), digest_hex)


def _b64_encode(raw: bytes) -> str:
    return base64.urlsafe_b64encode(raw).decode("ascii").rstrip("=")


def _b64_decode(value: str) -> bytes:
    padding = "=" * (-len(value) % 4)
    return base64.urlsafe_b64decode(value + padding)


def create_access_token(subject: str, extra: dict[str, Any] | None = None) -> str:
    """Build a signed token: `payload.signature` (two parts, not a JWT)."""
    payload: dict[str, Any] = {
        "sub": subject,
        "exp": int(time.time()) + settings.access_token_ttl_minutes * 60,
    }
    if extra:
        payload.update(extra)
    body = _b64_encode(json.dumps(payload, separators=(",", ":")).encode("utf-8"))
    signature = _b64_encode(
        hmac.new(settings.secret_key.encode("utf-8"), body.encode("ascii"), hashlib.sha256).digest()
    )
    return f"{body}.{signature}"


def decode_access_token(token: str) -> dict[str, Any] | None:
    """Return the token payload, or None when the token is invalid or expired."""
    if token.count(".") != 1:
        return None
    body, signature = token.split(".", 1)
    expected = _b64_encode(
        hmac.new(settings.secret_key.encode("utf-8"), body.encode("ascii"), hashlib.sha256).digest()
    )
    if not hmac.compare_digest(signature, expected):
        return None
    try:
        payload = json.loads(_b64_decode(body))
    except (ValueError, json.JSONDecodeError):
        return None
    if int(payload.get("exp", 0)) < int(time.time()):
        return None
    return payload
