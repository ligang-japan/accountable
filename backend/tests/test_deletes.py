"""R4: delete-impact counts, what happens to linked records, all-or-nothing."""

import pytest
from sqlalchemy import select, update

from backend.app.db import contacts, get_engine
from backend.app.services import contacts as contact_svc

from .conftest import T


@pytest.fixture
def world(api):
    org = api.org()
    other = api.org(name="Other Co")
    dana = api.contact(name="Dana", organization_id=org["id"])
    sam = api.contact(name="Sam", organization_id=org["id"])
    api.contact(name="Elsewhere", organization_id=other["id"])
    d1 = api.deal(org["id"], name="Deal one", contact_id=dana["id"])
    d2 = api.deal(org["id"], name="Deal two", contact_id=dana["id"])
    api.deal(other["id"], name="Other deal")
    api.activity(contact_id=dana["id"])
    api.activity(contact_id=dana["id"], description="Second")
    api.activity(contact_id=sam["id"])
    api.activity(deal_id=d1["id"])
    api.move(d1["id"], "Qualified")
    api.move(d1["id"], "Proposal")
    return {"org": org, "other": other, "dana": dana, "sam": sam, "d1": d1, "d2": d2}


def test_organization_delete_impact_and_delete(client, api, world):
    org = world["org"]
    impact = client.get(f"/api/organizations/{org['id']}/delete-impact").json()
    assert impact == {"name": "Northwind Ltd", "contacts": 2, "deals": 2}
    assert client.delete(f"/api/organizations/{org['id']}").status_code == 204
    assert client.get(f"/api/organizations/{org['id']}").status_code == 404
    dana = client.get(f"/api/contacts/{world['dana']['id']}").json()
    assert dana["organization_id"] is None and dana["organization_name"] is None
    deal = api.get_deal(world["d1"]["id"])
    assert deal["organization_id"] is None and deal["contact_id"] == world["dana"]["id"]
    assert len(client.get("/api/contacts").json()) == 3
    assert len(client.get("/api/deals", params=T).json()) == 3


def test_contact_delete_impact_and_delete(client, api, world):
    dana = world["dana"]
    impact = client.get(f"/api/contacts/{dana['id']}/delete-impact").json()
    assert impact == {"name": "Dana", "deals": 2, "activities": 2}
    assert client.delete(f"/api/contacts/{dana['id']}").status_code == 204
    for d in ("d1", "d2"):
        deal = api.get_deal(world[d]["id"])
        assert deal["contact_id"] is None and deal["contact_name"] is None
    # The deal's own activities stay; the contact's are gone; Sam's are untouched
    assert len(api.timeline("deals", world["d1"]["id"])) == 3
    assert len(api.timeline("contacts", world["sam"]["id"])) == 1
    org_timeline = api.timeline("organizations", world["org"]["id"])
    assert all(e["contact_id"] != dana["id"] for e in org_timeline)


def test_deal_delete_impact_and_delete(client, api, world):
    d1 = world["d1"]
    impact = client.get(f"/api/deals/{d1['id']}/delete-impact").json()
    assert impact == {"name": "Deal one", "activities": 1, "stage_changes": 2}
    assert client.delete(f"/api/deals/{d1['id']}").status_code == 204
    assert client.get(f"/api/deals/{d1['id']}", params=T).status_code == 404
    org_timeline = api.timeline("organizations", world["org"]["id"])
    assert all(e["deal_id"] != d1["id"] for e in org_timeline)
    assert client.get(f"/api/contacts/{world['dana']['id']}").status_code == 200


def test_delete_is_all_or_nothing(api, world, monkeypatch):
    """If any step fails, nothing is deleted or changed."""
    dana = world["dana"]

    def failing_delete(conn, contact_id):
        conn.execute(update(contacts).where(contacts.c.id == contact_id).values(name="half done"))
        raise RuntimeError("disk full")

    monkeypatch.setattr(contact_svc, "delete_contact", failing_delete)
    with pytest.raises(RuntimeError):
        api.c.delete(f"/api/contacts/{dana['id']}")
    with get_engine().connect() as conn:
        assert conn.execute(select(contacts.c.name).where(contacts.c.id == dana["id"])).scalar_one() == "Dana"
