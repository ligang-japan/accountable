"""Activities: log, edit, delete, mark done. Stage changes are read-only (R4.5, concern 6)."""

from sqlalchemy import Connection, delete, update

from ..constants import STAGE_CHANGE
from ..db import activities, contacts, deals
from .common import check_link, field_error, get_row, insert_row
from .timelines import entry_select


def _check_one_link(contact_id: int | None, deal_id: int | None) -> None:
    """Concern 7: exactly one of contact or deal."""
    if (contact_id is None) == (deal_id is None):
        field_error(
            "deal_id" if deal_id is not None else "contact_id",
            "Link the activity to one contact or one deal.",
        )


def get_activity(conn: Connection, activity_id: int) -> dict:
    row = conn.execute(entry_select().where(activities.c.id == activity_id)).one()
    return dict(row._mapping)


def create_activity(conn: Connection, data: dict) -> dict:
    _check_one_link(data.get("contact_id"), data.get("deal_id"))
    check_link(
        conn,
        contacts,
        data.get("contact_id"),
        "contact_id",
        "Choose a contact that exists.",
    )
    check_link(conn, deals, data.get("deal_id"), "deal_id", "Choose a deal that exists.")
    activity_id = insert_row(conn, activities, data)
    return get_activity(conn, activity_id)


def _editable(conn: Connection, activity_id: int):
    row = get_row(conn, activities, activity_id, "Activity")
    if row.type == STAGE_CHANGE:
        field_error(
            "type",
            "Stage changes are added by the app and can't be changed by hand.",
            status=409,
        )
    return row


def update_activity(conn: Connection, activity_id: int, changes: dict) -> dict:
    row = _editable(conn, activity_id)
    contact_id = changes.get("contact_id", row.contact_id)
    deal_id = changes.get("deal_id", row.deal_id)
    _check_one_link(contact_id, deal_id)
    check_link(
        conn,
        contacts,
        changes.get("contact_id"),
        "contact_id",
        "Choose a contact that exists.",
    )
    check_link(conn, deals, changes.get("deal_id"), "deal_id", "Choose a deal that exists.")
    if changes:
        conn.execute(update(activities).where(activities.c.id == activity_id).values(**changes))
    return get_activity(conn, activity_id)


def delete_activity(conn: Connection, activity_id: int) -> None:
    _editable(conn, activity_id)
    conn.execute(delete(activities).where(activities.c.id == activity_id))
