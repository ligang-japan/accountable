from fastapi.testclient import TestClient
from sqlalchemy import func, insert, select

from backend.app.db import create_schema, deals, get_engine, organizations
from backend.app.main import app


def test_missing_database_is_created_and_seeded(db_file):
    assert not db_file.exists()
    with TestClient(app):
        pass
    assert db_file.exists()
    with get_engine().connect() as conn:
        assert conn.execute(select(func.count()).select_from(deals)).scalar_one() == 40


def test_existing_database_is_left_alone(db_file):
    create_schema()
    with get_engine().begin() as conn:
        conn.execute(insert(organizations).values(name="Mine"))
    with TestClient(app):
        pass
    with get_engine().connect() as conn:
        names = [r.name for r in conn.execute(select(organizations.c.name))]
    assert names == ["Mine"]
