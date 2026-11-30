"""Deals: CRUD, moves on the board, delete impact and delete (R3, R4.4)."""

from datetime import date

from sqlalchemy import Connection, case, delete, select, update

from ..constants import STAGE_CHANGE, STAGES
from ..db import activities, contacts, deals, organizations
from . import positions
from .common import check_link, count, field_error, get_row, insert_row, not_found
from .stage_rules import (
    expected_revenue,
    is_late,
    plan_create,
    plan_update,
    record_stage_change,
)

ORG_MISSING = "Choose an organization that exists."
CONTACT_MISSING = "Choose a contact that exists."
STAGE_ORDER = case({s: i for i, s in enumerate(STAGES)}, value=deals.c.stage)


def _select():
    return select(
        deals,
        organizations.c.name.label("organization_name"),
        contacts.c.name.label("contact_name"),
    ).select_from(
        deals.outerjoin(organizations, deals.c.organization_id == organizations.c.id).outerjoin(
            contacts, deals.c.contact_id == contacts.c.id
        )
    )


def shape(row, today: date) -> dict:
    d = dict(row._mapping)
    d["expected_revenue"] = expected_revenue(d["value"], d["probability"])
    d["is_late"] = is_late(d["stage"], d["close_date"], today)
    return d


def list_deals(
    conn: Connection,
    today: date,
    organization_id: int | None = None,
    contact_id: int | None = None,
) -> list[dict]:
    query = _select().order_by(STAGE_ORDER, deals.c.position, deals.c.id)
    if organization_id is not None:
        query = query.where(deals.c.organization_id == organization_id)
    if contact_id is not None:
        query = query.where(deals.c.contact_id == contact_id)
    return [shape(r, today) for r in conn.execute(query)]


def get_deal(conn: Connection, deal_id: int, today: date) -> dict:
    row = conn.execute(_select().where(deals.c.id == deal_id)).first()
    if row is None:
        not_found("Deal")
    return shape(row, today)


def _check_links(conn: Connection, data: dict) -> None:
    check_link(conn, organizations, data.get("organization_id"), "organization_id", ORG_MISSING)
    check_link(conn, contacts, data.get("contact_id"), "contact_id", CONTACT_MISSING)


def create_deal(conn: Connection, data: dict, today: date) -> dict:
    _check_links(conn, data)
    values = plan_create(data, today)
    values["position"] = positions.top_position(conn, values["stage"])  # new deals go to the top
    deal_id = insert_row(conn, deals, values)
    return get_deal(conn, deal_id, today)


def update_deal(conn: Connection, deal_id: int, changes: dict, today: date) -> dict:
    before = get_row(conn, deals, deal_id, "Deal")._mapping
    if "organization_id" in changes and changes["organization_id"] is None and before["organization_id"] is not None:
        field_error(
            "organization_id",
            "A deal with an organization can't have it cleared. Choose another one.",
        )
    _check_links(conn, changes)
    values, moved = plan_update(before, changes, today)
    if moved:
        values["position"] = positions.top_position(conn, moved[1], exclude_id=deal_id)
        record_stage_change(conn, deal_id, *moved)
    if values:
        conn.execute(update(deals).where(deals.c.id == deal_id).values(**values))
    return get_deal(conn, deal_id, today)


def move_deal(
    conn: Connection,
    deal_id: int,
    stage: str,
    before_id: int | None,
    after_id: int | None,
    today: date,
) -> dict:
    """Set stage and place in one call (R7.2), through the same stage rules."""
    before = get_row(conn, deals, deal_id, "Deal")._mapping
    values, moved = plan_update(before, {"stage": stage}, today)
    values["position"] = positions.place(conn, stage, deal_id, before_id=before_id, after_id=after_id)
    if moved:
        record_stage_change(conn, deal_id, *moved)
    conn.execute(update(deals).where(deals.c.id == deal_id).values(**values))
    return get_deal(conn, deal_id, today)


def delete_impact(conn: Connection, deal_id: int) -> dict:
    deal = get_row(conn, deals, deal_id, "Deal")
    return {
        "name": deal.name,
        "activities": count(
            conn,
            activities,
            activities.c.deal_id == deal_id,
            activities.c.type != STAGE_CHANGE,
        ),
        "stage_changes": count(
            conn,
            activities,
            activities.c.deal_id == deal_id,
            activities.c.type == STAGE_CHANGE,
        ),
    }


def delete_deal(conn: Connection, deal_id: int) -> None:
    """Delete the deal and the activities logged on it, stage changes included."""
    get_row(conn, deals, deal_id, "Deal")
    conn.execute(delete(activities).where(activities.c.deal_id == deal_id))
    conn.execute(delete(deals).where(deals.c.id == deal_id))
