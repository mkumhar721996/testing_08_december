from functools import lru_cache

from sqlalchemy import Engine, create_engine

from app.config import get_settings


@lru_cache
def get_engine() -> Engine:
    """Create the engine lazily so importing the app never needs a database."""
    return create_engine(get_settings().database_url, pool_pre_ping=True)


def init_schema(engine: Engine | None = None) -> None:
    """Create the comments table; not called at import so the app needs no database."""
    from app.comments.models import create_tables

    create_tables(engine or get_engine())
