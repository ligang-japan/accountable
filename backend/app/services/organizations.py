"""Organizations: CRUD, list aggregates, delete impact and delete (R4.2)."""

from sqlalchemy import Connection, delete, func, insert, select, update

from ..constants import OPEN_STAGES
from ..db import contacts, deals, organizations
from .common import count, get_row, not_found


def _select():
    contact_count = (
        select(func.count()).where(contacts.c.organization_id == organizations.c.id).scalar_subquery()
    )
    open_filter = (deals.c.organization_id == organizations.c.id, deals.c.stage.in_(OPEN_STAGES))
    open_deals = select(func.count()).where(*open_filter).scalar_subquery()
    open_value = select(func.coalesce(func.sum(deals.c.value), 0)).where(*open_filter).scalar_subquery()
    return select(
        organizations,
        contact_count.label("contact_count"),
        open_deals.label("open_deal_count"),
        open_value.label("open_value"),
    )


def list_organizations(conn: Connection) -> list[dict]:
    rows = conn.execute(_select().order_by(func.lower(organizations.c.name)))
    return [dict(r._mapping) for r in rows]


def get_organization(conn: Connection, org_id: int) -> dict:
    row = conn.execute(_select().where(organizations.c.id == org_id)).first()
    if row is None:
        not_found("Organization")
    return dict(row._mapping)


def create_organization(conn: Connection, data: dict) -> dict:
    org_id = conn.execute(insert(organizations).values(**data)).inserted_primary_key[0]
    return get_organization(conn, org_id)


def update_organization(conn: Connection, org_id: int, changes: dict) -> dict:
    get_row(conn, organizations, org_id, "Organization")
    if changes:
        conn.execute(update(organizations).where(organizations.c.id == org_id).values(**changes))
    return get_organization(conn, org_id)


def delete_impact(conn: Connection, org_id: int) -> dict:
    org = get_row(conn, organizations, org_id, "Organization")
    return {
        "name": org.name,
        "contacts": count(conn, contacts, contacts.c.organization_id == org_id),
        "deals": count(conn, deals, deals.c.organization_id == org_id),
    }


def delete_organization(conn: Connection, org_id: int) -> None:
    """Keep its contacts and deals, left with no organization."""
    get_row(conn, organizations, org_id, "Organization")
    conn.execute(update(contacts).where(contacts.c.organization_id == org_id).values(organization_id=None))
    conn.execute(update(deals).where(deals.c.organization_id == org_id).values(organization_id=None))
    conn.execute(delete(organizations).where(organizations.c.id == org_id))
