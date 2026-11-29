"""Engine, tables and schema creation. SQLAlchemy Core, no raw SQL."""

from functools import lru_cache
from pathlib import Path

from sqlalchemy import (
    Boolean,
    CheckConstraint,
    Column,
    Date,
    DateTime,
    Engine,
    Float,
    ForeignKey,
    Index,
    Integer,
    MetaData,
    String,
    Table,
    Text,
    create_engine,
    event,
)

from .config import db_path
from .dates import now

metadata = MetaData()


def _timestamps():
    return [
        Column("created_at", DateTime, nullable=False, default=now),
        Column("updated_at", DateTime, nullable=False, default=now, onupdate=now),
    ]


organizations = Table(
    "organizations",
    metadata,
    Column("id", Integer, primary_key=True),
    Column("name", String, nullable=False),
    Column("website", String),
    Column("industry", String),
    Column("notes", Text),
    *_timestamps(),
)

contacts = Table(
    "contacts",
    metadata,
    Column("id", Integer, primary_key=True),
    Column("name", String, nullable=False),
    Column("email", String),
    Column("phone", String),
    Column("job_title", String),
    Column("organization_id", Integer, ForeignKey("organizations.id"), index=True),
    Column("status", String, nullable=False, default="Lead"),
    *_timestamps(),
)

deals = Table(
    "deals",
    metadata,
    Column("id", Integer, primary_key=True),
    Column("name", String, nullable=False),
    Column("organization_id", Integer, ForeignKey("organizations.id"), index=True),
    Column("contact_id", Integer, ForeignKey("contacts.id"), index=True),
    Column("stage", String, nullable=False),
    Column("value", Integer, nullable=False),
    Column("probability", Integer, nullable=False),
    Column("close_date", Date),
    Column("position", Float, nullable=False, default=0.0),
    *_timestamps(),
    Index("ix_deals_stage_position", "stage", "position"),
)

activities = Table(
    "activities",
    metadata,
    Column("id", Integer, primary_key=True),
    Column("type", String, nullable=False),
    Column("contact_id", Integer, ForeignKey("contacts.id"), index=True),
    Column("deal_id", Integer, ForeignKey("deals.id"), index=True),
    Column("description", Text, nullable=False),
    Column("occurred_at", DateTime, nullable=False),
    Column("follow_up_date", Date),
    Column("done", Boolean, nullable=False, default=False),
    Column("from_stage", String),
    Column("to_stage", String),
    *_timestamps(),
    CheckConstraint(
        "(contact_id IS NULL) != (deal_id IS NULL)", name="ck_activity_one_link"
    ),
    Index("ix_activities_follow_up", "follow_up_date", "done"),
)


@lru_cache(maxsize=None)
def _engine_for(path: str) -> Engine:
    Path(path).parent.mkdir(parents=True, exist_ok=True)
    engine = create_engine(f"sqlite:///{path}", connect_args={"check_same_thread": False})

    @event.listens_for(engine, "connect")
    def _pragmas(dbapi_conn, _record):
        cur = dbapi_conn.cursor()
        cur.execute("PRAGMA foreign_keys=ON")
        cur.execute("PRAGMA journal_mode=WAL")
        cur.execute("PRAGMA busy_timeout=5000")
        cur.close()

    return engine


def get_engine() -> Engine:
    return _engine_for(str(db_path()))


def create_schema(engine: Engine | None = None) -> None:
    metadata.create_all(engine or get_engine())


def ensure_database() -> bool:
    """Create the schema; if the file was new, fill it with sample data (R1.3).

    Returns True when the database was created and seeded.
    """
    is_new = not db_path().exists()
    engine = get_engine()
    create_schema(engine)
    if is_new:
        from .seed import seed

        with engine.begin() as conn:
            seed(conn)
    return is_new
