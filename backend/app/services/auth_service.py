"""Account creation and login."""

from sqlalchemy import select
from sqlalchemy.orm import Session

from app.core.security import verify_password
from app.models import User


class AuthError(Exception):
    """Raised when credentials are wrong or the email is already used."""


def get_by_email(db: Session, email: str) -> User | None:
    return db.scalar(select(User).where(User.email == email.lower()))


def authenticate(db: Session, email: str, password: str) -> User:
    user = get_by_email(db, email)
    if user is None or not verify_password(password, user.password_hash):
        raise AuthError("Wrong email or password.")
    return user


def get_or_create_firebase_user(db: Session, email: str, full_name: str | None = None) -> User:
    """Mirror a Firebase account in the local database."""
    user = get_by_email(db, email)
    if user is not None:
        return user
    user = User(email=email.lower(), full_name=full_name, auth_provider="firebase")
    db.add(user)
    db.commit()
    db.refresh(user)
    return user
