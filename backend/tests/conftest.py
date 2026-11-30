from datetime import date

import pytest
from fastapi.testclient import TestClient

TODAY = date(2026, 11, 18)
T = {"today": TODAY.isoformat()}


@pytest.fixture
def db_file(tmp_path, monkeypatch):
    """A database of the test's own, never the real one."""
    path = tmp_path / "test.db"
    monkeypatch.setenv("ACCOUNTABLE_DB", str(path))
    return path


@pytest.fixture
def client(db_file):
    from backend.app.db import create_schema
    from backend.app.main import app

    create_schema()  # the file exists, so startup does not seed
    with TestClient(app) as c:
        yield c


class Api:
    """Small helpers for making hand-made data through the API, with a fixed today."""

    def __init__(self, client: TestClient):
        self.c = client

    def _ok(self, response, status=200):
        assert response.status_code == status, response.text
        return response.json() if response.content else None

    def org(self, name="Northwind Ltd", **kw):
        return self._ok(self.c.post("/api/organizations", json={"name": name, **kw}), 201)

    def contact(self, name="Dana Whitfield", **kw):
        return self._ok(self.c.post("/api/contacts", json={"name": name, **kw}), 201)

    def deal(self, organization_id, name="Fleet tracking", stage="New", value=10_000, **kw):
        body = {
            "name": name,
            "organization_id": organization_id,
            "stage": stage,
            "value": value,
            **kw,
        }
        return self._ok(self.c.post("/api/deals", json=body, params=T), 201)

    def get_deal(self, deal_id):
        return self._ok(self.c.get(f"/api/deals/{deal_id}", params=T))

    def patch_deal(self, deal_id, **kw):
        return self._ok(self.c.patch(f"/api/deals/{deal_id}", json=kw, params=T))

    def move(self, deal_id, stage, before_id=None, after_id=None):
        body = {"stage": stage, "before_id": before_id, "after_id": after_id}
        return self._ok(self.c.post(f"/api/deals/{deal_id}/move", json=body, params=T))

    def activity(self, **kw):
        body = {"type": "Note", "description": "Spoke about pricing", **kw}
        return self._ok(self.c.post("/api/activities", json=body), 201)

    def timeline(self, kind, record_id):
        return self._ok(self.c.get(f"/api/{kind}/{record_id}/timeline"))

    def column(self, stage):
        return [d["id"] for d in self._ok(self.c.get("/api/deals", params=T)) if d["stage"] == stage]


@pytest.fixture
def api(client):
    return Api(client)
