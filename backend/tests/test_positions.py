"""Card order on the board (R7.2): midpoints, ends, empty columns, renumbering."""

import itertools

import pytest
from sqlalchemy import select

from backend.app.db import deals, get_engine
from backend.app.services.positions import MIN_GAP


@pytest.fixture
def column(api):
    """Four deals in New, shown top to bottom as a, b, c, d."""
    org = api.org()
    made = {}
    for name in ("d", "c", "b", "a"):  # each new deal goes to the top
        made[name] = api.deal(org["id"], name=name, stage="New")["id"]
    assert api.column("New") == [made[n] for n in "abcd"]
    return org, made


def names(api, stage, made):
    back = {v: k for k, v in made.items()}
    return "".join(back[i] for i in api.column(stage))


def test_new_deals_go_to_the_top(api, column):
    org, made = column
    made["e"] = api.deal(org["id"], name="e", stage="New")["id"]
    assert names(api, "New", made) == "eabcd"


def test_drop_between_two_cards(api, column):
    _, made = column
    api.move(made["d"], "New", after_id=made["a"], before_id=made["b"])
    assert names(api, "New", made) == "adbc"


def test_drop_with_only_the_card_below_named(api, column):
    _, made = column
    api.move(made["a"], "New", before_id=made["d"])
    assert names(api, "New", made) == "bcad"


def test_drop_with_only_the_card_above_named(api, column):
    _, made = column
    api.move(made["d"], "New", after_id=made["a"])
    assert names(api, "New", made) == "adbc"


def test_drop_at_top_and_bottom(api, column):
    _, made = column
    api.move(made["c"], "New", before_id=made["a"])
    assert names(api, "New", made) == "cabd"
    api.move(made["a"], "New", after_id=made["d"])
    assert names(api, "New", made) == "cbda"


def test_drop_into_another_column_and_an_empty_one(api, column):
    _org, made = column
    api.move(made["b"], "Proposal")  # empty column
    assert names(api, "Proposal", made) == "b"
    api.move(made["c"], "Proposal", after_id=made["b"])
    api.move(made["a"], "Proposal", after_id=made["b"], before_id=made["c"])
    assert names(api, "Proposal", made) == "bac"
    assert names(api, "New", made) == "d"
    assert api.get_deal(made["a"])["stage"] == "Proposal"


def test_drop_into_won_keeps_its_place(api, column):
    _org, made = column
    api.move(made["a"], "Won")
    api.move(made["b"], "Won", after_id=made["a"])
    assert names(api, "Won", made) == "ab"


def test_neighbour_from_another_column_is_refused(client, api, column):
    org, made = column
    other = api.deal(org["id"], name="x", stage="Won")
    r = client.post(f"/api/deals/{made['a']}/move", json={"stage": "New", "before_id": other["id"]})
    assert r.status_code == 422


def test_repeated_drops_into_the_same_gap_keep_the_order(api, column):
    """60 drops into the same gap halve it past 1e-6, which forces a renumber."""
    org, made = column
    order = [made["a"], made["b"]]
    for i in range(60):
        new_id = api.deal(org["id"], name=f"n{i}", stage="Qualified")["id"]
        api.move(new_id, "New", after_id=made["a"], before_id=order[1])
        order.insert(1, new_id)
    column_now = api.column("New")
    assert column_now[: len(order)] == order
    assert column_now[-2:] == [made["c"], made["d"]]
    with get_engine().connect() as conn:
        positions = [
            r.position
            for r in conn.execute(select(deals.c.position).where(deals.c.stage == "New").order_by(deals.c.position))
        ]
    gaps = [b - a for a, b in itertools.pairwise(positions)]
    assert min(gaps) > MIN_GAP / 4
    assert len(set(positions)) == len(positions)
