"""R8 against a small hand-made dataset and a fixed today (18 Nov 2026)."""

from datetime import date

import pytest

from backend.app.services.dashboard import funnel_reach, month_keys

from .conftest import T


def get(client, today=T):
    r = client.get("/api/dashboard", params=today)
    assert r.status_code == 200, r.text
    return r.json()


@pytest.fixture
def sales(api):
    org = api.org()
    o = org["id"]
    api.deal(o, name="won nov a", stage="Won", value=30_000, close_date="2026-11-05")
    api.deal(o, name="won nov b", stage="Won", value=20_000, close_date="2026-11-10")
    api.deal(o, name="won oct", stage="Won", value=40_000, close_date="2026-10-15")
    api.deal(o, name="won dec 2025", stage="Won", value=10_000, close_date="2025-12-01")
    api.deal(o, name="won too old", stage="Won", value=99_000, close_date="2025-11-30")
    api.deal(o, name="lost sep", stage="Lost", value=15_000, close_date="2026-09-03")
    no_date = api.deal(o, name="won no date", stage="Won", value=7_000)
    api.patch_deal(no_date["id"], close_date=None)
    api.deal(o, name="open new", stage="New", value=10_000, close_date="2027-01-10")
    api.deal(
        o,
        name="open late",
        stage="Proposal",
        value=40_000,
        probability=60,
        close_date="2026-11-01",
    )
    api.deal(o, name="open undated", stage="Negotiation", value=20_000)
    return org


def test_month_keys_end_with_the_current_month():
    assert month_keys(date(2026, 11, 18)) == [
        "2025-12",
        "2026-01",
        "2026-02",
        "2026-03",
        "2026-04",
        "2026-05",
        "2026-06",
        "2026-07",
        "2026-08",
        "2026-09",
        "2026-10",
        "2026-11",
    ]
    assert month_keys(date(2027, 1, 1))[-2:] == ["2026-12", "2027-01"]


def test_twelve_months_by_close_date_with_empty_months_as_zero(client, sales):
    d = get(client)
    months = {m["month"]: m for m in d["months"]}
    assert len(d["months"]) == 12 and d["months"][-1]["month"] == "2026-11"
    assert months["2026-11"]["revenue_won"] == 50_000 and months["2026-11"]["deals_won"] == 2
    assert months["2026-10"]["revenue_won"] == 40_000
    assert months["2025-12"]["revenue_won"] == 10_000
    assert months["2026-09"]["value_lost"] == 15_000 and months["2026-09"]["deals_lost"] == 1
    assert months["2026-03"] == {
        "month": "2026-03",
        "revenue_won": 0,
        "deals_won": 0,
        "value_lost": 0,
        "deals_lost": 0,
    }
    # The deal from 13 months ago and the one with no close date are left out (concern 10)
    assert d["revenue_won_12m"] == 100_000
    assert d["value_lost_12m"] == 15_000


def test_this_month_and_change_from_last_month(client, sales):
    d = get(client)
    assert d["revenue_won_this_month"] == 50_000
    assert d["revenue_won_last_month"] == 40_000
    assert d["revenue_change_pct"] == 25
    assert d["deals_won_this_month"] == 2 and d["deals_won_last_month"] == 1


def test_open_pipeline_expected_revenue_late_and_split(client, sales):
    d = get(client)
    assert d["open_value"] == 70_000
    assert d["open_count"] == 3
    assert d["late_count"] == 1  # the undated deal is never late
    assert d["expected_revenue"] == 1_000 + 24_000 + 15_000
    split = {s["stage"]: s for s in d["open_by_stage"]}
    assert [s["stage"] for s in d["open_by_stage"]] == [
        "New",
        "Qualified",
        "Proposal",
        "Negotiation",
    ]
    assert split["New"]["value"] == 10_000 and split["Qualified"]["value"] == 0
    assert split["Proposal"] == {
        "stage": "Proposal",
        "value": 40_000,
        "count": 1,
        "expected": 24_000,
    }


def test_greeting_says_best_month_only_when_it_is(client, api, sales):
    assert get(client)["greeting_fact"] == {
        "kind": "best_month",
        "month_name": "November",
        "date": "2026-11-18",
    }
    api.deal(sales["id"], name="big oct", stage="Won", value=90_000, close_date="2026-10-02")
    assert get(client)["greeting_fact"]["kind"] == "date"


def test_greeting_is_the_date_with_no_wins_this_month(client, api):
    api.deal(api.org()["id"], stage="New")
    assert get(client)["greeting_fact"]["kind"] == "date"


def test_figures_follow_a_deal_marked_won(client, api, sales):
    before = get(client)
    deals = {d["name"]: d for d in client.get("/api/deals", params=T).json()}
    api.move(deals["open late"]["id"], "Won")
    after = get(client)
    assert after["revenue_won_this_month"] == before["revenue_won_this_month"] + 40_000
    assert after["deals_won_this_month"] == before["deals_won_this_month"] + 1
    assert after["open_value"] == before["open_value"] - 40_000
    assert after["late_count"] == 0


def test_funnel_reach_rule():
    assert funnel_reach("Won", []) == 5
    assert funnel_reach("Negotiation", [("New", "Negotiation")]) == 4  # skipped stages count
    assert funnel_reach("Lost", [("New", "Qualified"), ("Qualified", "Lost")]) == 2
    assert funnel_reach("Proposal", [("New", "Proposal"), ("Proposal", "Won"), ("Won", "Proposal")]) == 3
    assert funnel_reach("Qualified", []) == 2
    assert funnel_reach("Lost", []) == 0


def test_funnel_from_stage_history(client, api):
    o = api.org()["id"]
    a = api.deal(o, name="skipped", value=1_000)
    api.move(a["id"], "Negotiation")
    b = api.deal(o, name="lost", value=2_000)
    api.move(b["id"], "Qualified")
    api.move(b["id"], "Lost")
    c = api.deal(o, name="reopened", value=4_000)
    api.move(c["id"], "Proposal")
    api.move(c["id"], "Won")
    api.move(c["id"], "Proposal")
    d = api.deal(o, name="won", value=8_000)
    api.move(d["id"], "Won")
    api.deal(o, name="started qualified", stage="Qualified", value=16_000)
    result = get(client)
    assert result["funnel"] == [
        {"stage": "New", "value": 31_000, "count": 5},
        {"stage": "Qualified", "value": 31_000, "count": 5},
        {"stage": "Proposal", "value": 13_000, "count": 3},
        {"stage": "Negotiation", "value": 9_000, "count": 2},
        {"stage": "Won", "value": 8_000, "count": 1},
    ]
    assert result["won_share_of_entered"] == 26


def test_recent_activity_is_the_latest_ten_with_stage_changes(client, api):
    org = api.org()
    person = api.contact(organization_id=org["id"])
    deal = api.deal(org["id"])
    for i in range(12):
        api.activity(
            contact_id=person["id"],
            description=f"note {i}",
            occurred_at=f"2020-01-{i + 1:02d}T10:00:00",
        )
    api.move(deal["id"], "Qualified")
    recent = get(client)["recent_activity"]
    assert len(recent) == 10
    assert recent[0]["description"] == "Moved from New to Qualified"
    assert recent[0]["deal_name"] == "Fleet tracking"
    assert [r["description"] for r in recent[1:]] == [f"note {i}" for i in range(11, 2, -1)]


def test_follow_up_counts(client, api):
    person = api.contact()
    for due in ("2026-11-10", "2026-11-18", "2026-11-18", "2026-11-20", "2026-12-30"):
        api.activity(contact_id=person["id"], follow_up_date=due)
    assert get(client)["follow_up_counts"] == {
        "overdue": 1,
        "today": 2,
        "next_7_days": 1,
        "later": 1,
    }


def test_empty_database(client):
    d = get(client)
    assert d["open_value"] == 0 and d["revenue_change_pct"] is None and d["won_share_of_entered"] is None
    assert len(d["months"]) == 12 and d["recent_activity"] == []
