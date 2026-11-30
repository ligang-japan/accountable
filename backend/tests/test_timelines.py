"""R6: what each record's timeline shows, newest first."""

from datetime import datetime

import pytest


def at(day, hour=10):
    return datetime(2026, 11, day, hour).isoformat()


@pytest.fixture
def world(api):
    org = api.org()
    other = api.org(name="Other Co")
    dana = api.contact(name="Dana", organization_id=org["id"])
    sam = api.contact(name="Sam", organization_id=org["id"])
    stray = api.contact(name="Stray")
    deal = api.deal(org["id"], name="Fleet", contact_id=dana["id"])
    other_deal = api.deal(other["id"], name="Elsewhere", contact_id=dana["id"])
    api.activity(contact_id=dana["id"], description="dana call", occurred_at=at(3))
    api.activity(contact_id=sam["id"], description="sam note", occurred_at=at(5))
    api.activity(contact_id=stray["id"], description="stray note", occurred_at=at(6))
    api.activity(deal_id=deal["id"], description="deal email", occurred_at=at(4))
    api.activity(deal_id=other_deal["id"], description="other deal note", occurred_at=at(2))
    api.move(deal["id"], "Qualified")  # stage change now, so newest
    return {"org": org, "dana": dana, "sam": sam, "deal": deal, "other_deal": other_deal}


def descriptions(entries):
    return [e["description"] for e in entries]


def test_deal_timeline_newest_first(api, world):
    assert descriptions(api.timeline("deals", world["deal"]["id"])) == [
        "Moved from New to Qualified",
        "deal email",
    ]


def test_organization_timeline_combines_contacts_deals_and_stage_changes(api, world):
    entries = api.timeline("organizations", world["org"]["id"])
    assert descriptions(entries) == [
        "Moved from New to Qualified",
        "sam note",
        "deal email",
        "dana call",
    ]
    deal_entry = entries[2]
    assert deal_entry["deal_name"] == "Fleet" and deal_entry["organization_name"] == "Northwind Ltd"
    contact_entry = entries[1]
    assert contact_entry["contact_name"] == "Sam"


def test_contact_timeline_includes_deals_where_they_are_main_contact(api, world):
    entries = api.timeline("contacts", world["dana"]["id"])
    assert descriptions(entries) == ["deal email", "dana call", "other deal note"]
    assert api.timeline("contacts", world["sam"]["id"])[0]["description"] == "sam note"


def test_deal_activities_move_when_the_main_contact_changes(api, world):
    api.patch_deal(world["deal"]["id"], contact_id=world["sam"]["id"])
    assert "deal email" not in descriptions(api.timeline("contacts", world["dana"]["id"]))
    assert descriptions(api.timeline("contacts", world["sam"]["id"])) == [
        "sam note",
        "deal email",
    ]


def test_missing_record_timeline_is_404(client):
    assert client.get("/api/deals/99/timeline").status_code == 404
