"""Create the Core API tables. Idempotent; run once before first use."""

from app.db import get_engine
from app.models import Base

if __name__ == "__main__":
    Base.metadata.create_all(get_engine())
