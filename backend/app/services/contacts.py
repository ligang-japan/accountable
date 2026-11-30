"""Contacts: CRUD, delete impact and delete (R4.3)."""

from sqlalchemy import Connection, delete, func, select, update

from ..db import activities, contacts, deals, organizations
from .common import check_link, count, get_row, insert_row, not_found

ORG_MISSING = "Choose an organization that exists."


def _select():
    return select(contacts, organizations.c.name.label("organization_name")).select_from(
        contacts.outerjoin(organizations, contacts.c.organization_id == organizations.c.id)
    )


def list_contacts(conn: Connection, status: str | None = None, organization_id: int | None = None) -> list[dict]:
    query = _select().order_by(func.lower(contacts.c.name))
    if status:
        query = query.where(contacts.c.status == status)
    if organization_id is not None:
        query = query.where(contacts.c.organization_id == organization_id)
    return [dict(r._mapping) for r in conn.execute(query)]


def get_contact(conn: Connection, contact_id: int) -> dict:
    row = conn.execute(_select().where(contacts.c.id == contact_id)).first()
    if row is None:
        not_found("Contact")
    return dict(row._mapping)


def create_contact(conn: Connection, data: dict) -> dict:
    check_link(conn, organizations, data.get("organization_id"), "organization_id", ORG_MISSING)
    contact_id = insert_row(conn, contacts, data)
    return get_contact(conn, contact_id)


def update_contact(conn: Connection, contact_id: int, changes: dict) -> dict:
    get_row(conn, contacts, contact_id, "Contact")
    check_link(
        conn,
        organizations,
        changes.get("organization_id"),
        "organization_id",
        ORG_MISSING,
    )
    if changes:
        conn.execute(update(contacts).where(contacts.c.id == contact_id).values(**changes))
    return get_contact(conn, contact_id)


def delete_impact(conn: Connection, contact_id: int) -> dict:
    contact = get_row(conn, contacts, contact_id, "Contact")
    return {
        "name": contact.name,
        "deals": count(conn, deals, deals.c.contact_id == contact_id),
        "activities": count(conn, activities, activities.c.contact_id == contact_id),
    }


def delete_contact(conn: Connection, contact_id: int) -> None:
    """Keep their deals with no main contact; delete activities logged on the contact."""
    get_row(conn, contacts, contact_id, "Contact")
    conn.execute(update(deals).where(deals.c.contact_id == contact_id).values(contact_id=None))
    conn.execute(delete(activities).where(activities.c.contact_id == contact_id))
    conn.execute(delete(contacts).where(contacts.c.id == contact_id))
