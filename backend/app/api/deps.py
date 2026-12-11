"""Shared FastAPI dependencies: current user."""

from fastapi import Depends, HTTPException, status
from fastapi.security import HTTPAuthorizationCredentials, HTTPBearer
from sqlalchemy.orm import Session

from app.core.firebase import verify_firebase_token
from app.core.security import decode_access_token
from app.db.session import get_db
from app.models import User
from app.services.auth_service import get_or_create_firebase_user

bearer_scheme = HTTPBearer(auto_error=False)


def _unauthorized(detail: str = "Not authenticated.") -> HTTPException:
    return HTTPException(
        status_code=status.HTTP_401_UNAUTHORIZED,
        detail=detail,
        headers={"WWW-Authenticate": "Bearer"},
    )


def get_current_user(
    credentials: HTTPAuthorizationCredentials | None = Depends(bearer_scheme),
    db: Session = Depends(get_db),
) -> User:
    if credentials is None or not credentials.credentials:
        raise _unauthorized()

    token = credentials.credentials

    claims = verify_firebase_token(token)
    if claims is not None:
        email = claims.get("email")
        if not email:
            raise _unauthorized("Firebase token has no email.")
        return get_or_create_firebase_user(db, email, claims.get("name"))

    payload = decode_access_token(token)
    if payload is None:
        raise _unauthorized("Invalid or expired token.")

    user = db.get(User, payload.get("sub", ""))
    if user is None:
        raise _unauthorized("Unknown account.")
    return user
