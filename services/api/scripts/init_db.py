"""Create the database tables: `uv run python scripts/init_db.py` (idempotent)."""

import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent.parent))

from app.db import get_engine  # noqa: E402
from app.schema import create_schema  # noqa: E402

if __name__ == "__main__":
    create_schema(get_engine())
