"""The API only answers requests addressed to this computer (no DNS rebinding)."""

import pytest
from fastapi.testclient import TestClient


@pytest.fixture
def app(db_file):
    from backend.app.db import create_schema
    from backend.app.main import app

    create_schema()  # a database of the test's own; startup does not seed it
    return app


def test_requests_for_another_host_are_refused(app):
    with TestClient(app, base_url="http://evil.example") as c:
        assert c.get("/api/health").status_code == 400


def test_requests_for_this_computer_are_answered(app):
    for host in ("http://127.0.0.1:8000", "http://localhost:8000"):
        with TestClient(app, base_url=host) as c:
            assert c.get("/api/health").status_code == 200
