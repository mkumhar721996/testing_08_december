from sqlalchemy import (
    Column,
    DateTime,
    Index,
    Integer,
    MetaData,
    String,
    Table,
    Text,
    func,
)

metadata = MetaData()

defect_history = Table(
    "defect_history",
    metadata,
    Column("id", Integer, primary_key=True, autoincrement=True),
    Column("defect_id", Integer, nullable=False, index=True),
    Column("kind", String(16), nullable=False),
    Column("field", Text, nullable=False),
    Column("old_value", Text),
    Column("new_value", Text),
    Column("reason", Text),
    Column("actor_id", Integer, nullable=False),
    Column("actor_name", Text, nullable=False),
    Column("created_at", DateTime(timezone=True), nullable=False, server_default=func.now()),
    Index("ix_defect_history_defect_created", "defect_id", "created_at"),
)

# Stand-in status store until the defects table (STORY-023) owns the status column.
defect_status = Table(
    "defect_status",
    metadata,
    Column("defect_id", Integer, primary_key=True, autoincrement=False),
    Column("status", Text, nullable=False, server_default="Open"),
)
