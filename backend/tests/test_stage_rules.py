"""R3: probabilities, stage-change entries, close dates, late and expected revenue."""

from datetime import date

import pytest

from backend.app.services.stage_rules import expected_revenue, is_late

from .conftest import TODAY

USUAL = {
    "New": 10,
    "Qualified": 25,
    "Proposal": 50,
    "Negotiation": 75,
    "Won": 100,
    "Lost": 0,
}


def stage_changes(api, deal_id):
    return [e for e in api.timeline("deals", deal_id) if e["type"] == "stage_change"]


@pytest.mark.parametrize("stage", list(USUAL))
def test_new_deal_takes_the_usual_probability(api, stage):
    assert api.deal(api.org()["id"], stage=stage)["probability"] == USUAL[stage]


def test_new_deal_keeps_a_given_probability(api):
    assert api.deal(api.org()["id"], stage="Proposal", probability=60)["probability"] == 60


def test_hand_set_probability_kept_until_stage_changes(api):
    deal = api.deal(api.org()["id"], stage="Proposal")
    assert api.patch_deal(deal["id"], probability=65)["probability"] == 65
    assert api.patch_deal(deal["id"], name="Renamed", value=20_000)["probability"] == 65
    # A form that sends every field back unchanged keeps it too
    assert api.patch_deal(deal["id"], stage="Proposal", probability=65)["probability"] == 65
    assert api.patch_deal(deal["id"], stage="Negotiation")["probability"] == 75


def test_probability_typed_in_the_same_edit_as_a_stage_change_is_kept(api):
    deal = api.deal(api.org()["id"], stage="Proposal")
    assert api.patch_deal(deal["id"], stage="Negotiation", probability=80)["probability"] == 80


def test_probability_typed_with_a_stage_change_is_kept_even_if_it_equals_the_old_one(
    api,
):
    deal = api.deal(api.org()["id"], stage="Qualified")
    assert deal["probability"] == 25
    assert api.patch_deal(deal["id"], stage="Proposal", probability=25)["probability"] == 25


def test_clearing_probability_restores_the_usual(api):
    deal = api.deal(api.org()["id"], stage="Proposal", probability=60)
    assert api.patch_deal(deal["id"], probability=None)["probability"] == 50


@pytest.mark.parametrize("route", ["patch", "move"])
def test_each_stage_change_writes_an_entry(api, route):
    deal = api.deal(api.org()["id"], stage="Proposal")
    change = (
        (lambda s: api.patch_deal(deal["id"], stage=s)) if route == "patch" else (lambda s: api.move(deal["id"], s))
    )
    change("Negotiation")
    change("Negotiation")  # no change, no entry
    change("Won")
    entries = stage_changes(api, deal["id"])
    assert [e["description"] for e in entries] == [
        "Moved from Negotiation to Won",
        "Moved from Proposal to Negotiation",
    ]
    assert entries[0]["from_stage"] == "Negotiation" and entries[0]["to_stage"] == "Won"


@pytest.mark.parametrize("route", ["patch", "move"])
@pytest.mark.parametrize("closed", ["Won", "Lost"])
def test_moving_to_won_or_lost_sets_close_date_to_today(api, route, closed):
    deal = api.deal(api.org()["id"], stage="Negotiation", close_date="2027-01-15")
    moved = api.patch_deal(deal["id"], stage=closed) if route == "patch" else api.move(deal["id"], closed)
    assert moved["close_date"] == TODAY.isoformat()
    assert moved["probability"] == USUAL[closed]


def test_close_date_set_by_hand_in_the_same_edit_is_kept(api):
    """Concern 9."""
    deal = api.deal(api.org()["id"], stage="Negotiation", close_date="2027-01-15")
    assert api.patch_deal(deal["id"], stage="Won", close_date="2026-11-02")["close_date"] == "2026-11-02"


def test_close_date_sent_back_unchanged_counts_as_not_set(api):
    deal = api.deal(api.org()["id"], stage="Negotiation", close_date="2027-01-15")
    assert api.patch_deal(deal["id"], stage="Won", close_date="2027-01-15")["close_date"] == TODAY.isoformat()


def test_deal_with_no_close_date_gets_one_when_won(api):
    """Concern 10."""
    deal = api.deal(api.org()["id"], stage="Proposal")
    assert deal["close_date"] is None
    assert api.move(deal["id"], "Won")["close_date"] == TODAY.isoformat()


def test_close_date_editable_after_closing(api):
    deal = api.deal(api.org()["id"], stage="Won")
    assert api.patch_deal(deal["id"], close_date="2026-10-01")["close_date"] == "2026-10-01"


@pytest.mark.parametrize("route", ["patch", "move"])
def test_moving_back_to_open_keeps_close_date_and_may_be_late(api, route):
    deal = api.deal(api.org()["id"], stage="Won", close_date="2026-10-01")
    moved = api.patch_deal(deal["id"], stage="Negotiation") if route == "patch" else api.move(deal["id"], "Negotiation")
    assert moved["close_date"] == "2026-10-01"
    assert moved["probability"] == 75
    assert moved["is_late"] is True


def test_late_rule():
    d = date(2026, 11, 17)
    assert is_late("Proposal", d, TODAY)
    assert not is_late("Proposal", TODAY, TODAY)
    assert not is_late("Proposal", None, TODAY)
    assert not is_late("Won", d, TODAY)
    assert not is_late("Lost", d, TODAY)


def test_is_late_and_expected_revenue_in_responses(api):
    org = api.org()
    late = api.deal(org["id"], stage="Proposal", value=48_000, close_date="2026-11-10")
    assert late["is_late"] is True
    assert late["expected_revenue"] == 24_000
    assert api.deal(org["id"], stage="Proposal", close_date="2026-11-18")["is_late"] is False


def test_expected_revenue():
    assert expected_revenue(186_000, 10) == 18_600
    assert expected_revenue(12_345, 33) == 4073.85
