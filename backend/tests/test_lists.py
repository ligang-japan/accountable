"""R5 lists and R2.1 record fields."""

import time

from .conftest import T


def test_organization_list_counts_and_open_value(client, api):
    org = api.org(name="Northwind Ltd", industry="Retail", website="northwind.com")
    api.org(name="Empty Co")
    api.contact(organization_id=org["id"])
    api.contact(name="Sam", organization_id=org["id"])
    api.deal(org["id"], stage="New", value=10_000)
    api.deal(org["id"], stage="Negotiation", value=5_000)
    api.deal(org["id"], stage="Won", value=99_000)
    api.deal(org["id"], stage="Lost", value=1_000)
    rows = {r["name"]: r for r in client.get("/api/organizations").json()}
    row = rows["Northwind Ltd"]
    assert row["contact_count"] == 2
    assert row["open_deal_count"] == 2
    assert row["open_value"] == 15_000
    assert row["industry"] == "Retail" and row["website"] == "northwind.com"
    assert rows["Empty Co"]["contact_count"] == 0 and rows["Empty Co"]["open_value"] == 0


def test_contact_list_filtered_by_status(client, api):
    org = api.org()
    api.contact(
        name="A",
        status="Lead",
        organization_id=org["id"],
        job_title="CFO",
        email="a@x.co",
        phone="1",
    )
    api.contact(name="B", status="Customer")
    api.contact(name="C", status="Customer")
    assert len(client.get("/api/contacts").json()) == 3
    assert [c["name"] for c in client.get("/api/contacts", params={"status": "Customer"}).json()] == ["B", "C"]
    lead = client.get("/api/contacts", params={"status": "Lead"}).json()[0]
    for field in ("name", "status", "organization_name", "job_title", "email", "phone"):
        assert field in lead
    assert lead["organization_name"] == "Northwind Ltd"


def test_deal_list_fields(client, api):
    org = api.org()
    person = api.contact(organization_id=org["id"])
    api.deal(
        org["id"],
        stage="Proposal",
        value=40_000,
        contact_id=person["id"],
        close_date="2026-11-01",
    )
    row = client.get("/api/deals", params=T).json()[0]
    for field in (
        "name",
        "organization_name",
        "contact_name",
        "stage",
        "value",
        "probability",
        "expected_revenue",
        "close_date",
        "is_late",
    ):
        assert field in row
    assert row["is_late"] is True
    assert row["expected_revenue"] == 20_000
    assert row["contact_name"] == "Dana Whitfield"


def test_lists_return_every_row_unpaginated(client, api):
    org = api.org()
    for i in range(120):
        api.contact(name=f"Person {i}")
    for i in range(110):
        api.deal(org["id"], name=f"Deal {i}")
    assert len(client.get("/api/contacts").json()) == 120
    assert len(client.get("/api/deals", params=T).json()) == 110


def test_records_have_id_and_timestamps_and_updated_at_changes(client, api):
    org = api.org()
    for record in (org, api.contact(), api.deal(org["id"])):
        assert {"id", "created_at", "updated_at"} <= record.keys()
    time.sleep(1.05)
    edited = client.patch(f"/api/organizations/{org['id']}", json={"notes": "Changed"}).json()
    assert edited["updated_at"] > org["updated_at"]
    assert edited["created_at"] == org["created_at"]
