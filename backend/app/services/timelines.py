"""Timelines (R6.1–R6.3), recent activity (R8.6) and follow-ups (R8.7).

Every entry carries the names of what it is linked to, so a page can say so
when the entry belongs to another record.
"""

from datetime import date, timedelta

from sqlalchemy import Connection, func, or_, select

from ..constants import STAGE_CHANGE
from ..db import activities, contacts, deals, organizations

contact_org = organizations.alias("contact_org")
deal_org = organizations.alias("deal_org")


def entry_select():
    return (
        select(
            activities,
            contacts.c.name.label("contact_name"),
            deals.c.name.label("deal_name"),
            func.coalesce(deal_org.c.id, contact_org.c.id).label("organization_id"),
            func.coalesce(deal_org.c.name, contact_org.c.name).label("organization_name"),
        )
        .select_from(
            activities.outerjoin(contacts, activities.c.contact_id == contacts.c.id)
            .outerjoin(contact_org, contacts.c.organization_id == contact_org.c.id)
            .outerjoin(deals, activities.c.deal_id == deals.c.id)
            .outerjoin(deal_org, deals.c.organization_id == deal_org.c.id)
        )
        .order_by(activities.c.occurred_at.desc(), activities.c.id.desc())
    )


def _rows(conn: Connection, query) -> list[dict]:
    return [dict(r._mapping) for r in conn.execute(query)]


def deal_timeline(conn: Connection, deal_id: int) -> list[dict]:
    return _rows(conn, entry_select().where(activities.c.deal_id == deal_id))


def contact_timeline(conn: Connection, contact_id: int) -> list[dict]:
    """Activities on the contact, plus activities on deals where they are the main contact.

    Looked up at read time, so changing a deal's main contact moves them (concern 7).
    """
    their_deals = select(deals.c.id).where(deals.c.contact_id == contact_id)
    return _rows(
        conn,
        entry_select().where(
            or_(
                activities.c.contact_id == contact_id,
                (activities.c.deal_id.in_(their_deals)) & (activities.c.type != STAGE_CHANGE),
            )
        ),
    )


def organization_timeline(conn: Connection, org_id: int) -> list[dict]:
    """Activities on its contacts and its deals, plus its deals' stage changes."""
    its_contacts = select(contacts.c.id).where(contacts.c.organization_id == org_id)
    its_deals = select(deals.c.id).where(deals.c.organization_id == org_id)
    return _rows(
        conn,
        entry_select().where(
            or_(
                activities.c.contact_id.in_(its_contacts),
                activities.c.deal_id.in_(its_deals),
            )
        ),
    )


def recent_activity(conn: Connection, limit: int = 10) -> list[dict]:
    return _rows(conn, entry_select().limit(limit))


def follow_ups(conn: Connection, today: date) -> dict:
    """Follow-ups not done, grouped into Overdue / Today / Next 7 days / Later."""
    query = (
        entry_select()
        .where(activities.c.follow_up_date.is_not(None), activities.c.done.is_(False))
        .order_by(None)
        .order_by(activities.c.follow_up_date, activities.c.occurred_at, activities.c.id)
    )
    groups: dict[str, list[dict]] = {
        "overdue": [],
        "today": [],
        "next_7_days": [],
        "later": [],
    }
    week_end = today + timedelta(days=7)
    for entry in _rows(conn, query):
        due = entry["follow_up_date"]
        if due < today:
            groups["overdue"].append(entry)
        elif due == today:
            groups["today"].append(entry)
        elif due <= week_end:
            groups["next_7_days"].append(entry)
        else:
            groups["later"].append(entry)
    return groups
