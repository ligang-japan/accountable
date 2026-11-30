"""Activities: one link, stage changes read-only, mark done, follow-up groups."""

from datetime import timedelta

import pytest

from backend.app.db import get_engine
from backend.app.services.timelines import follow_ups

from .conftest import TODAY


@pytest.fixture
def linked(api):
    org = api.org()
    person = api.contact(organization_id=org["id"])
    deal = api.deal(org["id"], contact_id=person["id"])
    return person, deal


def test_exactly_one_of_contact_or_deal(client, linked):
    person, deal = linked
    neither = client.post("/api/activities", json={"type": "Note", "description": "x"})
    both = client.post(
        "/api/activities",
        json={
            "type": "Note",
            "description": "x",
            "contact_id": person["id"],
            "deal_id": deal["id"],
        },
    )
    for r in (neither, both):
        assert r.status_code == 422
        assert r.json()["detail"][0]["msg"] == "Link the activity to one contact or one deal."
    assert client.post("/api/activities", json={"type": "Call", "description": "x", "deal_id": 999}).status_code == 422


def test_edit_cant_leave_two_links(client, api, linked):
    person, deal = linked
    a = api.activity(contact_id=person["id"])
    assert client.patch(f"/api/activities/{a['id']}", json={"deal_id": deal["id"]}).status_code == 422
    moved = client.patch(f"/api/activities/{a['id']}", json={"deal_id": deal["id"], "contact_id": None})
    assert moved.status_code == 200 and moved.json()["deal_id"] == deal["id"]


def test_create_defaults_and_fields(api, linked):
    person, _ = linked
    a = api.activity(
        contact_id=person["id"],
        type="Call",
        description="  Intro call  ",
        follow_up_date="2026-11-20",
    )
    assert a["description"] == "Intro call"
    assert a["done"] is False
    assert a["occurred_at"]
    assert a["contact_name"] == "Dana Whitfield" and a["organization_name"] == "Northwind Ltd"


def test_stage_change_cant_be_created_edited_or_deleted(client, api, linked):
    _, deal = linked
    r = client.post(
        "/api/activities",
        json={"type": "stage_change", "description": "x", "deal_id": deal["id"]},
    )
    assert r.status_code == 422
    assert "can't be logged by hand" in r.json()["detail"][0]["msg"]
    api.move(deal["id"], "Qualified")
    entry = api.timeline("deals", deal["id"])[0]
    assert entry["type"] == "stage_change"
    assert client.patch(f"/api/activities/{entry['id']}", json={"description": "edited"}).status_code == 409
    assert client.delete(f"/api/activities/{entry['id']}").status_code == 409
    assert api.timeline("deals", deal["id"])[0]["description"] == "Moved from New to Qualified"
    # Nor can an ordinary activity be turned into one
    a = api.activity(deal_id=deal["id"])
    assert client.patch(f"/api/activities/{a['id']}", json={"type": "stage_change"}).status_code == 422


def test_edit_delete_and_mark_done(client, api, linked):
    person, _ = linked
    a = api.activity(contact_id=person["id"], follow_up_date="2026-11-20")
    edited = client.patch(f"/api/activities/{a['id']}", json={"description": "New words", "type": "Email"}).json()
    assert edited["description"] == "New words" and edited["type"] == "Email"
    assert client.patch(f"/api/activities/{a['id']}", json={"done": True}).json()["done"] is True
    assert client.patch(f"/api/activities/{a['id']}", json={"description": " "}).status_code == 422
    assert client.delete(f"/api/activities/{a['id']}").status_code == 204
    assert api.timeline("contacts", person["id"]) == []


def test_follow_up_grouping(client, api, linked):
    person, deal = linked
    day = lambda n: (TODAY + timedelta(days=n)).isoformat()
    for n, text in [
        (-3, "late"),
        (-1, "late too"),
        (0, "today"),
        (1, "tomorrow"),
        (7, "week end"),
        (8, "later"),
        (30, "much later"),
    ]:
        api.activity(deal_id=deal["id"], description=text, follow_up_date=day(n))
    api.activity(
        contact_id=person["id"],
        description="done one",
        follow_up_date=day(-2),
        done=True,
    )
    api.activity(contact_id=person["id"], description="no follow-up")
    groups = client.get("/api/follow-ups", params={"today": TODAY.isoformat()}).json()
    assert [a["description"] for a in groups["overdue"]] == ["late", "late too"]
    assert [a["description"] for a in groups["today"]] == ["today"]
    assert [a["description"] for a in groups["next_7_days"]] == ["tomorrow", "week end"]
    assert [a["description"] for a in groups["later"]] == ["later", "much later"]
    assert groups["today"][0]["deal_name"] == "Fleet tracking"
    with get_engine().connect() as conn:
        assert len(follow_ups(conn, TODAY + timedelta(days=1))["overdue"]) == 3
