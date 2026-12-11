"""Demo data: one account, one event, a few guests and products.

Created only when the database is empty, so the app is usable at once.
Demo login: demo@espace.tn / demo1234
"""

from datetime import date, timedelta

from sqlalchemy import select

from app.core.config import settings
from app.core.security import hash_password
from app.db.session import SessionLocal
from app.models import Event, Guest, Product, User

DEMO_EMAIL = "demo@espace.tn"
DEMO_PASSWORD = "demo1234"


def seed_demo_data() -> None:
    if not settings.seed_demo:
        return

    db = SessionLocal()
    try:
        if db.scalar(select(User.id).limit(1)) is not None:
            return

        user = User(
            email=DEMO_EMAIL,
            full_name="Equipe Espace",
            password_hash=hash_password(DEMO_PASSWORD),
            auth_provider="local",
        )
        db.add(user)
        db.flush()

        event = Event(
            owner_id=user.id,
            name="Gala annuel 2026",
            location="Palais des Congrès, Tunis",
            description="Soirée de gala : accueil, dîner et remise des prix.",
            event_date=date.today() + timedelta(days=21),
        )
        db.add(event)
        db.flush()

        guests = [
            Guest(event_id=event.id, last_name="Ben Ali", first_name="Sami", email="sami.benali@example.com", phone="+216 20 112 233", company="Atlas Media", job_title="Directeur", status="present"),
            Guest(event_id=event.id, last_name="Trabelsi", first_name="Ines", email="ines.trabelsi@example.com", phone="+216 22 445 566", company="Nova Conseil", job_title="Consultante", status="present"),
            Guest(event_id=event.id, last_name="Haddad", first_name="Karim", email="karim.haddad@example.com", phone="+216 55 778 899", company="Atlas Media", job_title="Chef de projet", status="absent"),
            Guest(event_id=event.id, last_name="Moreau", first_name="Claire", email="claire.moreau@example.com", phone="+33 6 12 34 56 78", company="Lumiere SAS", job_title="Responsable achats", status=None),
        ]
        db.add_all(guests)

        products = [
            Product(event_id=event.id, name="Chaises dorées", quantity=120, company="Location Fête"),
            Product(event_id=event.id, name="Bouteilles d'eau 50cl", quantity=240, company="Aqua Plus"),
            Product(event_id=event.id, name="Centre de table", quantity=15, company="Fleurs & Co"),
        ]
        db.add_all(products)
        db.commit()
    finally:
        db.close()
