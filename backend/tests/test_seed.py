import itertools
from datetime import date, datetime, timedelta

from sqlalchemy import func, insert, select

from backend.app.constants import CONTACT_STATUSES, OPEN_STAGES, STAGES
from backend.app.db import (
    activities,
    contacts,
    create_schema,
    deals,
    get_engine,
    organizations,
)
from backend.app.seed import seed

TODAY = date(2026, 11, 18)
NOW = datetime(2026, 11, 18, 15, 30)


def _seeded(today=TODAY, now=NOW):
    engine = get_engine()
    create_schema(engine)
    with engine.begin() as conn:
        seed(conn, today=today, now=now)
    return engine


def _count(conn, table, *where):
    return conn.execute(select(func.count()).select_from(table).where(*where)).scalar_one()


def test_counts_and_spreads(db_file):
    engine = _seeded()
    with engine.connect() as conn:
        assert _count(conn, organizations) == 15
        assert _count(conn, contacts) == 40
        assert _count(conn, deals) == 40
        assert _count(conn, activities, activities.c.type != "stage_change") >= 100
        assert _count(conn, contacts, contacts.c.organization_id.is_(None)) == 3

        statuses = {r.status for r in conn.execute(select(contacts.c.status))}
        assert statuses == set(CONTACT_STATUSES)
        rows = conn.execute(select(deals)).all()
        assert {r.stage for r in rows} == set(STAGES)
        assert all(5_000 <= r.value <= 150_000 for r in rows)
        assert sum(r.stage == "Won" for r in rows) == 14
        assert sum(r.stage == "Lost" for r in rows) == 6
        late = [r for r in rows if r.stage in OPEN_STAGES and r.close_date < TODAY]
        assert len(late) == 4
        hand_set = [
            r
            for r in rows
            if r.probability
            != {
                "New": 10,
                "Qualified": 25,
                "Proposal": 50,
                "Negotiation": 75,
                "Won": 100,
                "Lost": 0,
            }[r.stage]
        ]
        assert len(hand_set) == 2
        for r in rows:
            if r.stage in ("Won", "Lost"):
                assert TODAY - timedelta(days=366) < r.close_date <= TODAY
            elif r.close_date >= TODAY:
                assert r.close_date <= TODAY + timedelta(days=125)

        # Every activity is in the past
        latest = conn.execute(select(func.max(activities.c.occurred_at))).scalar_one()
        assert latest <= NOW


def test_follow_ups_spread(db_file):
    engine = _seeded()
    with engine.connect() as conn:
        fus = conn.execute(select(activities).where(activities.c.follow_up_date.is_not(None))).all()
    open_fus = [f for f in fus if not f.done]
    assert sum(f.follow_up_date < TODAY for f in open_fus) == 4
    assert sum(f.follow_up_date == TODAY for f in open_fus) == 2
    assert sum(TODAY < f.follow_up_date <= TODAY + timedelta(days=7) for f in open_fus) == 5
    assert any(f.follow_up_date > TODAY + timedelta(days=7) for f in open_fus)
    assert any(f.done for f in fus)


def test_every_deal_has_a_history_ending_in_its_stage(db_file):
    engine = _seeded()
    with engine.connect() as conn:
        for deal in conn.execute(select(deals)).all():
            history = conn.execute(
                select(activities)
                .where(activities.c.deal_id == deal.id, activities.c.type == "stage_change")
                .order_by(activities.c.occurred_at)
            ).all()
            if deal.stage == "New":
                assert history == []
                continue
            assert history, deal.name
            assert history[0].from_stage == "New"
            assert history[-1].to_stage == deal.stage
            for a, b in itertools.pairwise(history):
                assert a.to_stage == b.from_stage
            assert all(h.description == f"Moved from {h.from_stage} to {h.to_stage}" for h in history)


def test_same_names_and_amounts_on_two_runs(db_file):
    engine = _seeded()
    with engine.connect() as conn:
        first = conn.execute(select(deals.c.name, deals.c.value).order_by(deals.c.id)).all()
        people = conn.execute(select(contacts.c.name).order_by(contacts.c.id)).all()
    _seeded(today=date(2027, 3, 1), now=datetime(2027, 3, 1, 8, 0))
    with engine.connect() as conn:
        assert conn.execute(select(deals.c.name, deals.c.value).order_by(deals.c.id)).all() == first
        assert conn.execute(select(contacts.c.name).order_by(contacts.c.id)).all() == people


def test_reseed_replaces_all_data(db_file):
    engine = _seeded()
    with engine.begin() as conn:
        conn.execute(insert(organizations).values(name="Extra Co"))
    _seeded()
    with engine.connect() as conn:
        assert _count(conn, organizations) == 15
        assert _count(conn, organizations, organizations.c.name == "Extra Co") == 0
