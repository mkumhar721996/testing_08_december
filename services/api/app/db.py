from functools import lru_cache

from sqlalchemy import Engine, create_engine

from app.config import get_settings


@lru_cache
def get_engine() -> Engine:
    """Create the engine lazily so importing the app never needs a database."""
    return create_engine(get_settings().database_url, pool_pre_ping=True)


def init_schema(engine: Engine) -> None:
    """Create the history tables if missing; safe to re-run (no migration tool yet)."""
    from app.history.tables import metadata

    metadata.create_all(engine)
