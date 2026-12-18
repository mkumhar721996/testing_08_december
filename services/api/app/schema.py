from datetime import UTC, datetime

from sqlalchemy import (
    BigInteger,
    Column,
    DateTime,
    Engine,
    ForeignKey,
    Index,
    Integer,
    MetaData,
    String,
    Table,
    Text,
    desc,
)

metadata = MetaData()

# Integer on SQLite (so autoincrement works in unit tests), BIGINT on PostgreSQL.
_id = BigInteger().with_variant(Integer, "sqlite")

users = Table(
    "users",
    metadata,
    Column("id", _id, primary_key=True),
    Column("name", String(200), nullable=False),
    Column("email", String(320), nullable=False, unique=True),
)

projects = Table(
    "projects",
    metadata,
    Column("id", _id, primary_key=True),
    Column("name", String(200), nullable=False),
)

project_members = Table(
    "project_members",
    metadata,
    Column("project_id", _id, ForeignKey("projects.id"), primary_key=True),
    Column("user_id", _id, ForeignKey("users.id"), primary_key=True),
)

defects = Table(
    "defects",
    metadata,
    Column("id", _id, primary_key=True),
    Column("project_id", _id, ForeignKey("projects.id"), nullable=False),
    Column("title", String(200), nullable=False),
    Column("description", Text, nullable=False),
    Column("severity", String(20), nullable=False),
    Column("priority", String(20), nullable=True),
    Column("status", String(40), nullable=False, default="Open", server_default="Open"),
    Column("reporter_id", _id, ForeignKey("users.id"), nullable=False),
    Column("assignee_id", _id, ForeignKey("users.id"), nullable=True),
    Column("steps_to_reproduce", Text, nullable=True),
    Column("environment", Text, nullable=True),
    Column("created_at", DateTime, nullable=False, default=lambda: datetime.now(UTC).replace(tzinfo=None)),
    Index("ix_defects_project_created", "project_id", desc("created_at"), desc("id")),
)

defect_attachments = Table(
    "defect_attachments",
    metadata,
    Column("id", _id, primary_key=True),
    Column("defect_id", _id, ForeignKey("defects.id"), nullable=False, index=True),
    Column("filename", String(255), nullable=False),
    Column("size_bytes", BigInteger, nullable=False),
    Column("content_type", String(100), nullable=False),
)


def create_schema(engine: Engine) -> None:
    """Create any missing tables; safe to run repeatedly."""
    metadata.create_all(engine, checkfirst=True)
