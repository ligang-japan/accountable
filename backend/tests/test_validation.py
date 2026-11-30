"""R2: trimming, required fields, formats and ranges, with a message per field."""

import pytest

from .conftest import T


def errors(response):
    assert response.status_code == 422, response.text
    return {e["loc"][-1]: e["msg"] for e in response.json()["detail"]}


@pytest.mark.parametrize(
    "path, body, field",
    [
        ("/api/organizations", {"name": "   "}, "name"),
        ("/api/organizations", {}, "name"),
        ("/api/contacts", {"name": "  "}, "name"),
        (
            "/api/deals",
            {"name": " ", "organization_id": 1, "stage": "New", "value": 1},
            "name",
        ),
        (
            "/api/activities",
            {"type": "Note", "description": "  ", "contact_id": 1},
            "description",
        ),
    ],
)
def test_required_text_blank_after_trimming_is_rejected(client, path, body, field):
    client.post("/api/organizations", json={"name": "Org"})
    client.post("/api/contacts", json={"name": "Person"})
    assert field in errors(client.post(path, json=body))


def test_text_is_trimmed_and_blank_optional_text_is_empty(api):
    org = api.org(name="  Northwind Ltd  ", website="   ", industry=" Retail ")
    assert org["name"] == "Northwind Ltd"
    assert org["website"] is None
    assert org["industry"] == "Retail"


def test_email_format(client, api):
    assert errors(client.post("/api/contacts", json={"name": "A", "email": "not-an-email"}))["email"] == (
        "Enter an email address like name@company.com."
    )
    assert api.contact(email=" a@b.co ")["email"] == "a@b.co"
    assert api.contact(email="")["email"] is None


def test_contact_status_enum_and_default(client, api):
    assert api.contact()["status"] == "Lead"
    assert "status" in errors(client.post("/api/contacts", json={"name": "A", "status": "Friend"}))
    contact = api.contact()
    assert "status" in errors(client.patch(f"/api/contacts/{contact['id']}", json={"status": None}))


def test_deal_stage_enum(client, api):
    org = api.org()
    body = {"name": "D", "organization_id": org["id"], "value": 1}
    assert "stage" in errors(client.post("/api/deals", json={**body, "stage": "Maybe"}))
    assert "stage" in errors(client.post("/api/deals", json=body))


@pytest.mark.parametrize("value", [-1, 1.5, "abc", None])
def test_deal_value_whole_and_not_negative(client, api, value):
    org = api.org()
    body = {"name": "D", "organization_id": org["id"], "stage": "New", "value": value}
    assert "value" in errors(client.post("/api/deals", json=body))


def test_deal_value_zero_and_whole_float_are_fine(api):
    org = api.org()
    assert api.deal(org["id"], value=0)["value"] == 0
    assert api.deal(org["id"], value=2500.0)["value"] == 2500


@pytest.mark.parametrize("probability", [-1, 101, 33.3])
def test_probability_range(client, api, probability):
    org = api.org()
    body = {
        "name": "D",
        "organization_id": org["id"],
        "stage": "New",
        "value": 1,
        "probability": probability,
    }
    assert errors(client.post("/api/deals", json=body))["probability"] == "Enter a whole percent from 0 to 100."


def test_deal_requires_an_organization_on_create(client):
    body = {"name": "D", "stage": "New", "value": 1}
    assert errors(client.post("/api/deals", json=body))["organization_id"] == "Choose an organization."
    assert "organization_id" in errors(client.post("/api/deals", json={**body, "organization_id": 999}))


def test_deal_that_lost_its_organization_can_be_saved_without_one(client, api):
    """Concern 8."""
    org = api.org()
    deal = api.deal(org["id"])
    client.delete(f"/api/organizations/{org['id']}")
    saved = api.patch_deal(deal["id"], name="Renamed", organization_id=None)
    assert saved["organization_id"] is None
    assert saved["name"] == "Renamed"


def test_deal_with_an_organization_cant_clear_it(client, api):
    org = api.org()
    deal = api.deal(org["id"])
    response = client.patch(f"/api/deals/{deal['id']}", json={"organization_id": None}, params=T)
    assert "organization_id" in errors(response)
    assert api.get_deal(deal["id"])["organization_id"] == org["id"]


def test_unknown_record_is_404(client):
    assert client.get("/api/organizations/999").status_code == 404
    assert client.patch("/api/contacts/999", json={"name": "x"}).status_code == 404
    assert client.delete("/api/deals/999").status_code == 404
