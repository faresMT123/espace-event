"""Small forward-only database compatibility migrations."""

from sqlalchemy import Engine, inspect, text


def ensure_product_status_column(engine: Engine) -> None:
    columns = {column["name"] for column in inspect(engine).get_columns("products")}
    if "status" in columns:
        return
    with engine.begin() as connection:
        connection.execute(
            text(
                "ALTER TABLE products ADD COLUMN status "
                "VARCHAR(20) NOT NULL DEFAULT 'in_progress'"
            )
        )


def ensure_product_description_column(engine: Engine) -> None:
    columns = {column["name"] for column in inspect(engine).get_columns("products")}
    if "description" in columns:
        return
    with engine.begin() as connection:
        connection.execute(text("ALTER TABLE products ADD COLUMN description TEXT"))


def ensure_product_price_column(engine: Engine) -> None:
    columns = {column["name"] for column in inspect(engine).get_columns("products")}
    if "price" in columns:
        return
    with engine.begin() as connection:
        connection.execute(text("ALTER TABLE products ADD COLUMN price DOUBLE PRECISION"))
